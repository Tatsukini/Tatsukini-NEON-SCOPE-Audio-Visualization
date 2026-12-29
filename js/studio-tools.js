import { migrateModule } from './plugin-compat.js';
import { MODULE_DEFS, isHexColor, uid } from './core.js';

export function setStage(app,owner,{green=false,top=false,open=false}={}){
  if(open) app._openStageWindow();
  app._stageOwner=green||top?owner:null;
  const v=app.visualizer;
  v.greenOutput=!!green;
  if(!green) v.stageLayer=null;
  v._needsRedraw=true;
  if(app._isNative) window.chrome.webview.postMessage({action:'stage-topmost',enabled:!!top});
}

const colors=['themeBg','themeWindow','themeText','themeChart'];
const actions=['flash','text','subtitle','tint','fade','effect','color','modfx'];
import {fields} from './motion-fx.js';
const safeId=/^[\w:-]{1,128}$/;
function validate(app,input){
  const text=JSON.stringify(input);
  if(!text||text.length>524288) throw Error('场景为空或超过 512 KB');
  const data=JSON.parse(text,(key,value)=>{
    if(['__proto__','constructor','prototype'].includes(key)||
      typeof value==='string'&&(/[<>]/.test(value)||value.length>512)||
      typeof value==='number'&&(!Number.isFinite(value)||Math.abs(value)>1e7))
      throw Error('场景包含不支持的字段');
    return value;
  });
  if(data?.format!=='neon-scene/1'||typeof data.name!=='string'||!data.name.trim()||
    !Array.isArray(data.modules)||!data.modules.length||data.modules.length>80||
    !Array.isArray(data.cues)||data.cues.length>80) throw Error('无效的 neon-scene/1 数据');
  const theme={themeChartFollow:'custom'};
  for(const k of colors){
    if(typeof data.theme?.[k]!=='string'||!isHexColor(data.theme[k])) throw Error('场景配色无效');
    theme[k]=data.theme[k];
  }
  data.modules=data.modules.map(migrateModule);
  for(const m of data.modules){
    if(typeof m?.type!=='string'||!Object.hasOwn(MODULE_DEFS,m.type)||typeof m.id!=='string'||!safeId.test(m.id))
      throw Error('场景模块无效或尚未安装');
  }
  const modules=app._sanitizeModules(data.modules);
  const cues=data.cues.map(c=>{
    if(!actions.includes(c?.type)||!Number.isFinite(c.time)||c.time<0||c.time>36000||
      !Number.isFinite(c.duration)||c.duration<0||c.duration>36000) throw Error('场景动作无效');
    const params={};
    for(const [k,v] of Object.entries(c.params||{})){
      if(!safeId.test(k)||!['number','string','boolean'].includes(typeof v)) throw Error('只支持简单动作参数');
      params[k]=v;
    }
    const keys={};
    if(c.type==='modfx'&&params.studio){
      // Runtime IDs are regenerated on import. Keep the original identity across captures.
      const source=params.studioSourceId || c.id;
      if(typeof source==='string' && safeId.test(source))params.studioSourceId=source;
      for(const [k,frames] of Object.entries(c.keys||{})){
        if(!Object.hasOwn(fields,k)||!Array.isArray(frames)||frames.length>512||
          frames.some(f=>!Number.isFinite(f?.t)||f.t<0||!Number.isFinite(f?.v)))
          throw Error('高级动画关键帧无效');
        keys[k]=frames.map(({t,v})=>({t,v})).sort((a,b)=>a.t-b.t);
      }
    }
    return {id:uid('cue'),type:c.type,time:c.time,duration:c.duration,value:String(c.value??''),params,keys};
  });
  return {format:'neon-scene/1',name:data.name.slice(0,64),modules,theme,cues};
}
export function sceneCues(local,project,time){
  const sources=new Set(), targets=new Set();
  const scene=local.filter(c=>{
    if(c.type!=='modfx'||!c.params?.studio)return true;
    const source=c.params.studioSourceId||c.id;
    if(source && sources.has(source))return false;
    if(source)sources.add(source);
    const t=time-c.time;
    if(t>=0 && (!c.duration||t<=c.duration))targets.add(c.params.target);
    return true;
  });
  const global=(project||[]).filter(c=>c.type==='modfx'&&c.params?.studio&&
    !sources.has(c.params.studioSourceId||c.id)&&!targets.has(c.params.target));
  return [...global,...scene];
}

export function sceneTools(app,record){
  return {
    inspect:data=>validate(app,data),
    capture(name){
      const {modules,settings,animationCues}=app.state;
      if(animationCues.some(c=>!c.params?.studio&&Object.keys(c.keys||{}).length)) throw Error('场景 v1 暂不支持旧版动作关键帧，请使用工程存档');
      return validate(app,{format:'neon-scene/1',name,modules,
        theme:Object.fromEntries(colors.map(k=>[k,settings[k]])),cues:animationCues});
    },
    async github(repo,ref='main'){
      if(record) app._requirePluginPermission(record,'network','scenes.github');
      if(!/^[\w-]+\/[\w.-]+$/.test(repo)||!/^[-\w.]+$/.test(ref)) throw Error('请输入 owner/repo 和分支或标签');
      return validate(app,JSON.parse(await app._fetchGithubFile(...repo.split('/'),ref,'scene.json')));
    },
    apply(input){
      if(app.state.exporting) throw Error('导出中不能切换场景');
      const data=validate(app,input);
      app._applyLayout(data);
      Object.assign(app.state.settings,data.theme);
      app.state.animationCues=data.cues;
      app._applyThemePalette({silent:true});
      app._renderAnimationCues();
      app._syncSettingsUI();
      app.visualizer._needsRedraw=true;
      app._persist();
    }
  };
}
