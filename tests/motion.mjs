// Isolated Edge profile only. Pass --fake-camera with simulated capture devices.
const CDP = 9334;
const list = await fetch(`http://127.0.0.1:${CDP}/json/list`).then((r) => r.json());
const page = list.find((x) => x.type === 'page' && x.url.includes('8643'));
if (!page) { console.log('NO PAGE'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pend = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
});
const send = (method, params = {}) => new Promise((res, rej) => {
  seq += 1; const id = seq;
  pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expr, timeout = 30000) => {
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, timeout, expression: `(async () => { ${expr} })()` });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed');
  return r.result.value;
};
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
await send('Runtime.enable');

import {readFileSync} from 'node:fs';
const plugins=['prism','scene-loop','ledfx'].map(id=>{
  const read=f=>readFileSync(new URL('../plugins/'+id+'/'+f,import.meta.url),'utf8');
  const manifest=JSON.parse(read('plugin.json'));
  return {...manifest,manifest,source:'local:'+id,enabled:true,code:read('index.js')};
});
try{
  await send('Page.reload',{ignoreCache:true});
  await new Promise(r=>setTimeout(r,2400));
  const result=await evaluate(`
    const app=window.neonScope, v=app.visualizer;
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const checks=[];
    function check(name,value){if(!value) throw Error(name);checks.push(name)}
    const el=id=>document.getElementById(id);
    el('alphaNoticeBtn').click();
    for(const record of ${JSON.stringify(plugins)}){
      app._validatePluginManifest(record.manifest,record.name);
      await app._activatePlugin(record);
      check(record.id+' '+record.lastError,app._pluginRuntimes.has(record.id));
    }
    const {motions,paintMotion,sample}=await import('/js/motion-fx.js');
    check('curve',sample([{t:0,v:0},{t:2,v:4}],1,'smooth',0)===2);
    const surface=document.createElement('canvas'),layer=document.createElement('canvas');
    surface.width=1920;surface.height=1080;layer.width=200;layer.height=200;
    layer.getContext('2d').fillRect(0,0,200,200);
    const out=surface.getContext('2d');
    const effect=motions([{type:'modfx',time:0,duration:2,params:{studio:true,target:'a'},keys:{yaw:[{t:0,v:70}]}}],1).get('a');
    paintMotion(out,layer,{x:860,y:440,w:200,h:200},effect,{});
    check('perspective',out.getImageData(960,540,1,1).data[3]===255&&!out.getImageData(880,540,1,1).data[3]);
    const editor=document.createElement('iframe');editor.src='/?motion=1';document.body.append(editor);
    await wait(1100);
    const e=id=>editor.contentDocument.getElementById(id);
    check('studio',e('target')?.options.length>0);
    e('preset').selectedIndex=2;e('applyPreset').click();await wait(400);
    check('write',app.state.animationCues.some(c=>c.params.studio&&c.keys.dust.length===2));
    const tools=(await import('/js/studio-tools.js')).sceneTools(app);
    check('scene motion keys',tools.capture('Motion').cues.some(c=>c.keys.dust?.length===2));
    check('background target',e('target').options[1].value==='@background');
    e('undo').click();await wait(150);
    check('undo',!app.state.animationCues.some(c=>c.params.studio));
    e('redo').click();await wait(150);check('redo',app.state.animationCues.some(c=>c.params.studio));
    e('remove').click();await wait(150);editor.remove();
    const lights=document.createElement('div'),requests=[];
    app._pluginNetFetch=async(r,u,o)=>{requests.push([u,o]);return Response.json({status:'success',scenes:{a:{name:'Studio'}}})};
    app._pluginSettingsPanels.get('tatsukini-neon-ledfx')[0].mount({container:lights});
    check('no connection',!requests.length);
    lights.querySelector('input').value='http://localhost:8888';
    lights.querySelector('button').click();await wait(50);
    lights.querySelectorAll('select')[app.audio.playing?0:1].value='a';
    lights.querySelectorAll('button')[1].click();await wait(50);
    check('LedFx mock',requests.length===2&&JSON.parse(requests[1][1].body).id==='a');
    lights.querySelectorAll('button')[2].click();
    const {drawVisualModule}=await import('/js/modules.js');
    const canvas=document.createElement('canvas');canvas.width=500;canvas.height=300;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const body={x:0,y:0,w:500,h:300,accent:'#42d7ff'};
    const freq=new Float32Array(1024).fill(.85,0,40);
    const env={pass:'content',states:new Map(),frame:{freq,binCount:1024,sampleRate:48000,low:.65,time:1},settings:{sensitivity:100},cardBody:body};
    function paint(type,options){
      g.clearRect(0,0,500,300);
      drawVisualModule(g,{type,id:'test',options},body.accent,env);
    }
    const alpha=(x,y)=>g.getImageData(x,y,1,1).data[3];
    for(const proStyle of ['bars','led','lumi','outline']){
      for(const proMirror of ['bass','treble']){
        paint('proSpectrum',{proStyle,proMirror,proSmooth:0,proGrid:false,proReflection:30});
        const left=alpha(14,210),middle=alpha(246,210);
        check(proStyle+proMirror,(proMirror==='bass'?middle:left)>0 && left===alpha(485,210));
      }
    }
    paint('tatsukini-neon-prism:bloom',{});
    check('shader compiled',alpha(250,150)===255&&alpha(5,5)===255);

    const levels=[];
    for(const proWeight of ['flat','A','C']){
      paint('proSpectrum',{proWeight,proTint:'xy',proLow:80,proHigh:12000,proGrid:false,proSmooth:0});
      const energy=g.getImageData(16,20,1,255).data.filter((v,i)=>i%4===3&&v>0).length;
      levels.push(energy);
      check('weighted '+proWeight+' '+energy,energy>0);
    }
    check('bass attenuation '+levels.join(),levels[1]<levels[2]&&levels[2]<levels[0]);
    const mount=app._pluginSettingsPanels.get('tatsukini-neon-scene-loop')[0].mount;
    const container=document.createElement('div');
    const analysis={bpm:120,beatOffset:.25};
    let t=0,play=true,errors=[];
    Object.defineProperties(app.audio,{playing:{get:()=>play},hasAudio:{get:()=>true},getTime:{value:()=>t}});
    app._pluginAnalyzeAudio=async()=>analysis;app._pluginCachedAnalysis=()=>analysis;
    mount({container,toast:m=>errors.push(m)});
    const [add,start,stop,restore]=container.querySelectorAll('button');
    const {createModule}=await import('/js/core.js');
    const layout=type=>{app.state.modules=[createModule(type,10,10,400,250)]};
    layout('proSpectrum'); add.click();layout('particleWave');add.click();layout('radialSpectrum');
    start.click();await wait(50);
    const current=()=>app.state.modules[0].type;
    check('start '+errors.join(),current()==='proSpectrum');
    const tick=time=>{t=time;app._emitPluginHook('renderer:frame:after',{})};
    tick(4.24);check('offset',current()==='proSpectrum');
    tick(4.25);check('beat',current()==='particleWave');
    play=false;tick(9);check('pause',current()==='particleWave');
    play=true;tick(9);check('wrap',current()==='proSpectrum');
    stop.click();restore.click();check('restore',current()==='radialSpectrum');
    container.querySelector('select').value='seconds';t=0;start.click();await wait(30);
    tick(8);check('seconds',current()==='particleWave');
    app.state.exporting=true;tick(16);check('export stop',current()==='particleWave'&&stop.disabled);
    app.state.exporting=false;
    container.querySelector('[data-film]').checked=true;start.click();await wait(80);
    app.state.exporting=true;
    check('sequence '+errors.join(),v.sequence?.(8).scene.modules[0].type==='particleWave'&&v.sequence(0).scene.modules[0].type==='proSpectrum');
    check('transition',v.sequence(8).fade===1&&v.sequence(9).fade===0);
    const studio={type:'modfx',id:'origin',time:0,duration:10,params:{studio:true,target:'@stage'},keys:{dx:[{t:0,v:42}]}};
    const originalCues=app.state.animationCues;
    app.state.animationCues=[studio];
    const captured=tools.inspect(tools.capture('film'));
    app.state.animationCues=[{...studio,keys:{}},{...studio,id:'conflict',keys:{dx:[{t:0,v:99}]}}];
    const sequence=v.sequence,render=v._renderScene;
    try{
      v.sequence=()=>({scene:captured});
      v._renderScene=()=>check('film scene wins once',v.state.animationCues.length===1&&motions(v.state.animationCues,1).get('@stage').dx===42);
      v._draw({time:1},0);
      check('film restores global',v.state===app.state&&app.state.animationCues.length===2);
    }finally{v.sequence=sequence;v._renderScene=render;app.state.animationCues=originalCues}
    v.setExportMode(true,1280,720,30);await wait(120);
    check('project retained',app.state.modules[0].type==='particleWave');
    v.setExportMode(false);app.state.exporting=false;stop.click();
    return checks;
  `);
  console.log(result);
}finally{ws.close()}
