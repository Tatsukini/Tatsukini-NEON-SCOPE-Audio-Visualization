import {fields,sample} from './motion-fx.js';
import {MODULE_DEFS} from './core.js';
const channel=()=>new BroadcastChannel('neon.motion.2');
const $=id=>document.getElementById(id);
export function studioHost(a){
  const ch=channel(),preview=document.createElement('canvas');
  preview.width=544;preview.height=306;
  const v=()=>a.visualizer;
  let origin=0;
  function scrub(t){
    if(a.audio.hasAudio)a.audio.seek(Math.min(t,a.audio.duration));
    else{v().studioTime=t;origin=performance.now()-t*1000}
    v()._needsRedraw=true;
  }
  let focus='',until=0,signature='';
  const send=()=>ch.postMessage({kind:'project',focus,
    targets:[['@stage','整个舞台'],['@background','背景层'],...a.state.modules.map((m,i)=>[m.id,(i+1)+' · '+(m.title||MODULE_DEFS[m.type]?.name||m.type)])],
    clips:a.state.animationCues.filter(c=>c.params?.studio)});
  a.openStudio=(id='')=>{
    focus=id;
    if(window.chrome?.webview)window.chrome.webview.postMessage({action:'open-motion'});
    else window.open('?motion=1','neonMotion','width=1100,height=800');
    send();
  };
  $('motionStudio').onclick=()=>a.openStudio();
  ch.onmessage=({data:d})=>{
    until=Date.now()+2800;
    if(d.kind==='hello')return send();
    if(d.kind==='ping')return;
    if(a.state.exporting)return ch.postMessage({error:'导出中，编辑已锁定'});
    if(d.kind==='play'){
      if(a.audio.hasAudio)return a._togglePlay();
      v().studioPlaying=!v().studioPlaying;scrub(v().studioTime||0);return;
    }
    if(d.kind==='seek'){scrub(+d.time);return}
    const list=a.state.animationCues;
    if(d.kind==='undo')a._undoAnimation();
    else if(d.kind==='redo')a._redoAnimation();
    else if(['save','delete'].includes(d.kind)){
      const c=d.clip;
      const index=list.findIndex(x=>x.id===c.id&&x.params?.studio);
      if(d.kind==='save'&&index<0&&list.length>=80)return ch.postMessage({error:'工程动作已达 80 个'});
      if(c.type!=='modfx'||!c.params?.studio||!Number.isFinite(c.time)||!Number.isFinite(c.duration))return;
      a._pushAnimationHistory();
      if(d.kind==='delete'){if(index>=0)list.splice(index,1);focus=''}
      else{if(index<0){c.track=list.length?Math.max(...list.map(x=>x.track||0))+1:0;list.push(c)}else list[index]=c;focus=c.id}
      a._normalizeCueTracks();a._renderAnimationCues();a._persist();
    }
    a.visualizer._needsRedraw=true;send();
  };
  setInterval(()=>{
    if(!a.visualizer)return;
    if(Date.now()>until||a.audio.hasAudio){
      if(v().studioTime!=null){v().studioPlaying=false;v().studioTime=null;v()._needsRedraw=true}
      if(Date.now()>until)return;
    }
    const length=a.audio.duration||Math.max(30,...a.state.animationCues.map(c=>c.time+c.duration));
    if(v().studioPlaying){v().studioTime=((performance.now()-origin)/1000)%length;v()._needsRedraw=true}
    const sig=JSON.stringify([a.state.modules.map(m=>[m.id,m.title]),a.state.animationCues.filter(c=>c.params?.studio)]);
    if(sig!==signature){signature=sig;send()}
    const g=preview.getContext('2d');g.drawImage(a.visualizer.canvas,0,0,544,306);
    const image=g.getImageData(0,0,544,306);
    ch.postMessage({kind:'frame',time:v().studioTime??a.audio.getTime(),duration:length,image});
  },100);
}
export function studioWindow(){
  document.title='NEON//SCOPE · 高级动画';
  document.body.innerHTML=`<style>
  body{display:block!important;overflow:auto!important;background:#0b0d15!important;color:#e9ecfc;font:14px "Microsoft YaHei UI",sans-serif;margin:0}
  #studio{padding:20px;max-width:1440px;margin:auto;display:grid;grid-template-columns:minmax(380px,1.55fr) minmax(320px,1fr);gap:16px}
  #studio header,#studio footer{grid-column:1/-1;display:flex;align-items:center;gap:9px}
  #studio header b{font-size:18px;letter-spacing:1px;margin-right:auto}
  #studio strong,#studio output{color:#73f0d5}
  #studio section{background:#141824;border:1px solid #293043;border-radius:12px;padding:16px;min-width:0}
  #studio button,#studio input,#studio select{width:auto;height:32px;background:#20283c;border:1px solid #353f58;border-radius:6px;color:#eee;padding:4px 8px;font:inherit;min-width:0}
  #studio button{cursor:pointer}#studio button:hover{border-color:#ff669b}
  #studio .primary{background:#ff588f;color:#190814;font-weight:bold}
  #studio .row{display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin:10px 0}
  #studio label{display:flex;justify-content:space-between;align-items:center;gap:5px;color:#c0c9df}
  #studio input[type=number]{width:84px}#studio input[type=range]{flex:1;accent-color:#ff6094;min-width:80px}
  #studio select{max-width:100%;flex:1}
  #studio canvas{display:block;width:100%;background:#090912;border-radius:6px}
  #studio #props{display:grid;gap:6px}#studio #props label{display:grid;grid-template-columns:98px 1fr 76px}
  #studio input[type=range]{appearance:auto!important;padding:0;height:22px}
  #studio input[type=color]{width:58px;padding:2px}
  #studio select,#studio input[type=number]{font:13px "Microsoft YaHei UI",sans-serif!important}
  #studio #props input{width:100%;box-sizing:border-box}
  #studio #keys{position:relative;background:#242e46;height:32px;margin:16px 8px}
  #studio #keys button{position:absolute;transform:translateX(-50%);color:#67f1d1;padding:0 5px}
  #studio small{color:#9eaac7}#studio #note{margin-left:auto;color:#ffb385}
  </style><main id="studio">
  <header><b>NEON <strong>//</strong> 高级动画</b><button id="undo">撤销</button><button id="redo">重做</button><button id="fresh">新动作</button><button id="remove">删除动作</button></header>
  <section><canvas width="544" height="306" id="screen"></canvas>
  <div class="row"><button id="play">播放 / 暂停</button><input id="seek" aria-label="音轨定位" type="range" min="0" step=".01"><output id="clock">0.00 s</output></div>
  <div class="row">动作<select id="clips"></select></div>
  <div class="row">目标<select id="target"></select><button id="now">从当前时间开始</button></div>
  <div class="row"><label>起点 s<input id="start" type="number" min="0" max="36000" step=".01"></label><label>时长 s<input id="span" type="number" min=".1" max="36000" step=".1"></label></div>
  <div class="row">预设<select id="preset"><option>空白</option><option>透视翻入</option><option>星尘爆发</option><option>低频呼吸</option><option>快速推镜</option><option>轨道环绕</option></select><button id="applyPreset">应用预设</button></div>
  <small>关键帧位置相对于动作起点。点击菱形编辑，调整参数后写入。相同目标重叠时后一个动作优先。</small>
  <div id="keys"></div>
  <div class="row"><label>位置 s<input id="at" type="number" step=".01" min="0"></label><button id="locate">读取插值</button><button id="drop">删帧</button><button class="primary" id="write">写入关键帧</button></div>
  <output id="note"></output></section>
  <section><div class="row">插值<select id="ease"><option value="smooth">缓入缓出</option><option value="linear">线性</option><option value="out">快速缓出</option><option value="hold">保持</option></select></div>
  <div id="props"></div>
  <div class="row">粒子<select id="mode"><option value="burst">爆发</option><option value="rise">上升</option><option value="orbit">环绕</option></select><input id="color" type="color" aria-label="粒子颜色"></div>
  <small>3D 透视需要 WebGL 2。粒子数量为 0 时不绘制。动画随工程保存。</small></section></main>`;
  const ch=channel(),send=(kind,data={})=>ch.postMessage({kind,...data});
  let clips=[],clip,time=0,ready=false;
  const controls={};
  for(const [k,[label,min,max,base]] of Object.entries(fields)){
    const row=document.createElement('label');
    row.innerHTML=label+'<input type="range"><input type="number">';
    const [bar,num]=row.querySelectorAll('input');
    for(const el of [bar,num])Object.assign(el,{min,max,value:base});
    bar.oninput=()=>num.value=bar.value;
    num.oninput=()=>bar.value=num.value;
    controls[k]={bar,num};$('props').append(row);
  }
  const read=id=>Math.min(36000,Math.max(0,+$(id).value||0));
  function display(t){
    $('at').value=t;
    for(const [k,{num,bar}] of Object.entries(controls))
      num.value=bar.value=sample(clip.keys[k],t,$('ease').value,fields[k][3]);
  }
  function load(c){
    clip=structuredClone(c||{id:'motion-'+crypto.randomUUID(),type:'modfx',time:+time.toFixed(2),duration:3,
      params:{studio:true,target:'@stage',mode:'burst',color:'#65f5eb',ease:'smooth'},keys:{}});
    $('clips').value=c?c.id:'';
    for(const k of ['target','ease','mode','color'])$(k).value=clip.params[k];
    $('start').value=clip.time;$('span').value=clip.duration;
    $('keys').replaceChildren();
    for(const {t} of clip.keys.dx||[]){
      const b=document.createElement('button');b.textContent='◆';b.title=t+' s';b.style.left=100*t/clip.duration+'%';
      b.onclick=()=>{display(t);send('seek',{time:clip.time+t})};$('keys').append(b);
    }
    display(c?Math.min(read('at'),clip.duration):0);
  }
  function save(){
    clip.time=read('start');clip.duration=Math.max(.1,read('span'));
    for(const k of ['target','ease','mode','color'])clip.params[k]=$(k).value;
    if(!clip.params.target)return $('note').textContent='请选择目标';
    if(clip.keys.dx.some(f=>f.t>clip.duration))return $('note').textContent='请先删除超出时长的关键帧';
    clip.value=$('target').selectedOptions[0].text;
    send('save',{clip});$('note').textContent='已提交 · '+clip.keys.dx.length+' 帧';
  }
  function key(t,values){
    for(const [k,[,lo,hi,base]] of Object.entries(fields)){
      const arr=(clip.keys[k]||[]).filter(f=>f.t!==t);
      arr.push({t,v:Math.max(lo,Math.min(hi,values[k]??base))});
      clip.keys[k]=arr.sort((a,b)=>a.t-b.t);
    }
  }
  $('write').onclick=()=>{
    if(read('at')>read('span'))return $('note').textContent='关键帧超出时长';
    key(read('at'),Object.fromEntries(Object.entries(controls).map(([k,c])=>[k,+c.num.value])));save();
  };
  $('drop').onclick=()=>{
    if(!(clip.keys.dx?.length>1))return $('note').textContent='至少保留一帧';
    for(const k in clip.keys)clip.keys[k]=clip.keys[k].filter(f=>f.t!==read('at'));
    save();
  };
  $('applyPreset').onclick=()=>{
    const n=$('preset').selectedIndex;
    const presets=[[{},{}],[{yaw:-78,dx:-460,alpha:0,trail:55},{}],[{dust:440,zoom:65,blur:60},{dust:120,zoom:110}],
      [{pulse:35},{pulse:35}],[{depth:-800,blur:90},{depth:160}],[{dust:240,pitch:35},{dust:240,roll:180,pitch:-35}]];
    if(n===5)$('mode').value='orbit';
    clip.keys={};key(0,presets[n][0]);key(Math.max(.1,read('span')),presets[n][1]);save();
  };
  $('fresh').onclick=()=>load();$('now').onclick=()=>$('start').value=time.toFixed(2);
  $('remove').onclick=()=>send('delete',{clip});
  $('clips').onchange=()=>load(clips.find(c=>c.id===$('clips').value));
  $('locate').onclick=()=>{display(read('at'));send('seek',{time:read('start')+read('at')})};
  for(const id of ['undo','redo','play'])$(id).onclick=()=>send(id);
  $('seek').oninput=()=>send('seek',{time:read('seek')});
  ch.onmessage=({data:d})=>{
    if(d.error)return $('note').textContent=d.error;
    if(d.kind==='frame'){
      time=d.time||0;$('clock').value=time.toFixed(2)+' s';
      if(document.activeElement!==$('seek')){$('seek').max=d.duration||1;$('seek').value=time}
      $('screen').getContext('2d').putImageData(d.image,0,0);return;
    }
    if(d.kind!=='project')return;
    ready=true;clips=d.clips;
    $('target').replaceChildren(...d.targets.map(([v,l])=>new Option(l,v)));
    $('clips').replaceChildren(new Option('新动作',''),...clips.map(c=>new Option(c.time.toFixed(2)+' s · '+c.value,c.id)));
    load(clips.find(c=>c.id===(d.focus||clip?.id)));
  };
  send('hello');setInterval(()=>send(ready?'ping':'hello'),1000);
}
