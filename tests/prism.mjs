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
const plugins=['prism','scene-loop'].map(id=>{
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
    return checks;
  `);
  console.log(result);
}finally{ws.close()}

