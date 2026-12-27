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
const plugins=['stage-key','scene-market','aurora'].map(id=>{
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
    const {sceneTools,setStage}=await import('/js/studio-tools.js');
    const scenes=sceneTools(app);
    const panel=document.querySelector('[data-plugin-panel="tatsukini-neon-scene-market:gallery"]');
    check('gallery',panel?.querySelector('canvas'));
    const button=panel.querySelector('canvas').parentNode.querySelector('button');
    const toast=app._toast.bind(app);app._toast=(msg,type)=>{if(type==='error')window.lastError=msg;toast(msg,type)};
    button.click();
    check('apply '+button.textContent+' '+window.lastError,app.state.modules[0].type==='particleWave');
    const scene=scenes.capture('test');
    let bad=false;
    try{scenes.apply({...scene,format:'invalid'})}catch{bad=true}
    check('reject',bad);
    const originalFetch=app._fetchGithubFile;
    app._fetchGithubFile=async(owner,repo,ref,path)=>{
      if(path!=='scene.json'||owner!=='user'||repo!=='demo') throw Error('repo');
      return JSON.stringify(scene);
    };
    scenes.apply(await scenes.github('user/demo'));
    const market=app._marketCard({kind:'scene',name:'Test',version:'main',sources:[{source:'github:user/demo'}]});
    await market.querySelector('button').onclick();
    check('market installer',market.querySelector('button').textContent==='已安装场景');
    check('github fixture',app.state.modules[0].type==='particleWave');
    app._fetchGithubFile=originalFetch;
    const {createModule}=await import('/js/core.js');
    const shader=createModule('tatsukini-neon-aurora:ribbons',10,10,400,250);
    app.state.modules.push(shader);
    app.visualizer.syncOverlay();
    const {shaderModule}=await import('/js/spectral-fx.js');
    const c=document.createElement('canvas'),g=c.getContext('2d');
    const sample=shaderModule({fragment:'void main(){fragColor=vec4(1.,0.,0.,1.);}'});
    sample.draw(g,shader,{x:0,y:0,w:100,h:100},{});
    check('WebGL shader',g.getImageData(50,50,1,1).data[0]===255);
    let err='';
    g.fillText=t=>err=t;
    shaderModule({fragment:'broken'}).draw(g,shader,{x:0,y:0,w:100,h:100},{});
    check('GLSL error fallback',err.includes('GLSL'));
    setStage(app,'stage-key',{green:true});await wait(400);
    check('green layer',v.stageLayer?.width);
    setStage(app,'stage-key',{});
    check('reset',!v.stageLayer);
    const mode=name=>document.querySelector('#bgMode [data-mode="'+name+'"]').click();
    mode('video');
    if(${process.argv.includes('--fake-camera')}){
      el('cameraStart').click();await wait(1200);
      check('camera '+el('motionStatus').textContent,app.motion.preview()?.videoWidth);
      const track=app.motion.preview().srcObject.getTracks()[0];
      mode('color');check('camera stopped',track.readyState==='ended');
    }
    v.setExportMode(true,640,360,24);
    const stream=v.canvas.captureStream(24),rec=new MediaRecorder(stream,{mimeType:'video/webm'});
    const parts=[];
    rec.ondataavailable=e=>parts.push(e.data);
    const done=new Promise(r=>rec.onstop=r);
    rec.start();await wait(1100);rec.stop();await done;
    stream.getTracks().forEach(t=>t.stop());
    v.setExportMode(false);
    const dt=new DataTransfer();
    dt.items.add(new File(parts,'preview.webm',{type:'video/webm'}));
    mode('video');el('movieFile').files=dt.files;el('movieFile').dispatchEvent(new Event('change'));
    await wait(950);
    check('record and replay '+el('motionStatus').textContent,app.motion.preview()?.videoWidth===640);
    el('movieMirror').click();check('mirror',app.state.settings.movieMirror===el('movieMirror').checked);
    mode('milk');await wait(1100);
    check('milk '+el('motionStatus').textContent,app.motion.preview()&&!el('motionStatus').textContent);
    const milk=new DataTransfer();
    milk.items.add(new File(['fDecay=0.91\\nnWaveMode=4\\nper_frame_1=window.invalid=true'],'test.milk'));
    el('milkFile').files=milk.files;el('milkFile').dispatchEvent(new Event('change'));
    await wait(350);
    check('milk parameters',app.state.settings.milkValues.decay===.91&&app.state.settings.milkValues.wave_mode===4&&!window.invalid);
    el('milkStyle').value='current';el('milkStyle').dispatchEvent(new Event('change'));
    v.setExportMode(true,3840,2160,30);
    await wait(800);
    check('4K '+[v.canvas.width,app.motion.preview()?.width,el('motionStatus').textContent],v.canvas.width===3840&&app.motion.preview().width===1920&&!el('motionStatus').textContent);
    v.setExportMode(false);mode('plasma');
    check('restore',!app.motion.preview());
    return checks;
  `,60000);
  console.log(result);
}finally{ws.close()}
