// Session media never goes into an archive. Only numeric MilkDrop parameters are imported.
const ranges = {
  zoom:[0.8,1.3], rot:[-1,1], warp:[0,4], wave_r:[0,1], wave_g:[0,1],
  wave_b:[0,1], wave_a:[0,2], wave_mode:[0,7], decay:[0,1], wave_scale:[0,6]
};
function numeric(input) {
  const values = {};
  for (const [k,[lo,hi]] of Object.entries(ranges)) {
    const v = input?.[k];
    if (Number.isFinite(v)) values[k] = Math.min(hi, Math.max(lo,v));
  }
  return values;
}
function preset(s) {
  const current = s.milkStyle === 'current';
  const styles={
    ember:{zoom:1.035,rot:.012,warp:.52,wave_mode:5,wave_r:1,wave_g:.32,wave_b:.08,decay:.95},
    lagoon:{zoom:1.006,rot:-.009,warp:1.35,wave_mode:3,wave_r:.07,wave_g:1,wave_b:.82,decay:.98},
    iris:{zoom:.993,rot:.015,warp:.36,wave_mode:7,wave_r:.7,wave_g:.2,wave_b:1,wave_scale:2.1}
  };
  const custom = styles[s.milkStyle] || (s.milkStyle === 'custom' ? numeric(s.milkValues) : {});
  const layers = () => Array.from({length:4},()=>({baseVals:{enabled:0}}));
  return {
    baseVals:{zoom:1.012,decay:.967,warp:current ? .8 : .2,rot:current ? .008 : -.003,
      wave_mode:current?4:0,wave_r:current ? .2 : .9,wave_g:.65,wave_b:1,wave_a:1,
      wave_scale:1.6,wave_thick:1,...custom},
    shapes:layers(),waves:layers(),warp:'',comp:'',pixel_eqs:'',
    init_eqs:a=>a, frame_eqs:a=>{
      a.rot += .003*Math.sin(a.time*.65);
      a.zoom += .002*Math.min(4,a.bass);
      return a;
    }
  };
}
export function bindMotion(app) {
  const el = id=>document.getElementById(id);
  const bridge = new BroadcastChannel('neon-studio-tools-v1');
  app.studioBridge=bridge;
  bridge.onmessage=({data})=>{
    if(app._standaloneSettings || !['background','plugins'].includes(data)) return;
    app._openModal('settings');
    app._switchSettingsTab(data);
    app._syncSettingsUI();
  };
  if(app._standaloneSettings){
    for(const [tab,id] of [['background','bgMode'],['plugins','pluginAddonPanels']]){
      const link=document.createElement('button');
      link.className='mini-action';
      link.textContent=tab==='background'?'在主舞台设置视频 / 摄像头 / MilkDrop':'在主舞台打开插件控制面板';
      link.onclick=()=>{bridge.postMessage(tab);app._closeModal('settings')};
      el(id).before(link);
    }
  }
  const settings = ()=>app.state.settings;
  const status = text=>{el('motionStatus').textContent=text};
  const invalidate = ()=>{app.visualizer._needsRedraw=true;app._persist()};
  let movie,url,serial=0,canvas,player,key,failed=false;
  function stop() {
    serial++;
    movie?.pause();
    movie?.srcObject?.getTracks().forEach(t=>t.stop());
    if (url) URL.revokeObjectURL(url);
    movie=url=null;
    status('请选择视频或启动摄像头');
    app.visualizer._needsRedraw=true;
  }
  function updateMovie(){
    if (!movie) return;
    movie.loop = settings().movieLoop !== false;
    movie.muted = settings().movieMuted !== false;
  }
  async function start(file) {
    stop();
    const request=serial;
    const video=movie=document.createElement('video');
    video.playsInline=true;
    updateMovie();
    status('正在连接…');
    try {
      if (file) video.src=url=URL.createObjectURL(file);
      else {
        const stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
        if (request!==serial) {stream.getTracks().forEach(t=>t.stop());return}
        video.srcObject=stream;
        stream.getVideoTracks()[0].onended=()=>{if(request===serial) stop()};
      }
      await video.play();
      if (request===serial) status(file?.name || '摄像头已开启');
    } catch(e) {
      if(request!==serial) return;
      stop();
      status((file?'视频无法播放':'无法启动摄像头')+' · '+e.message);
    }
  }
  el('pickMovie').onclick=()=>el('movieFile').click();
  el('movieFile').onchange=e=>{
    const file=e.target.files[0];e.target.value='';
    if(file) start(file);
  };
  el('cameraStart').onclick=()=>start();
  el('sourceStop').onclick=stop;
  window.addEventListener('pagehide',stop);
  el('loadMilk').onclick=()=>el('milkFile').click();
  el('milkFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file) return;
    try {
      if(file.size>1048576) throw Error('文件超过 1 MB');
      const aliases={fdecay:'decay',nwavemode:'wave_mode',fwavealpha:'wave_a',fwavescale:'wave_scale'};
      const raw=Object.create(null);
      for(const line of (await file.text()).toLowerCase().split('\n')){
        const [name,value]=line.split('=').map(v=>v.trim());
        if(value) raw[aliases[name]||name]=Number(value);
      }
      const values=numeric(raw);
      if(!Object.keys(values).length) throw Error('没有支持的数值参数');
      Object.assign(settings(),{milkValues:values,milkStyle:'custom'});
      el('milkStyle').value='custom';
      key=null;failed=false;invalidate();status('已导入数值 · 已忽略脚本');
    } catch(err){status(err.message)}
  };
  const defaults={movieMuted:true,movieLoop:true,movieMirror:false,movieFit:false,milkStyle:'halo',milkQuality:'0.5'};
  for(const id in defaults) {
    const input=el(id),prop=input.type==='checkbox'?'checked':'value';
    input.onchange=()=>{
      settings()[id]=input[prop];
      if(id==='milkStyle') status('');
      updateMovie();failed=false;invalidate();
    };
  }
  function sync(){
    const s=settings(),mode=s.bgMode;
    el('motionSource').hidden=app._standaloneSettings||!['video','milk'].includes(mode);
    el('videoControls').hidden=mode!=='video';
    el('milkControls').hidden=mode!=='milk';
    if(mode!=='video' && movie) stop();
    if(mode!=='milk' && canvas){
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
      player=canvas=key=null;
    }
    failed=false;
    status(mode==='video'?(movie?'视频源已连接':'请选择视频或启动摄像头'):'');
    for(const id in defaults) {
      const input=el(id);
      input[input.type==='checkbox'?'checked':'value']=s[id]??defaults[id];
    }
    updateMovie();
    app.visualizer._needsRedraw=true;
  }
  const audioLevels={timeByteArray:new Uint8Array(1024),timeByteArrayL:new Uint8Array(1024),timeByteArrayR:new Uint8Array(1024)};
  function draw(g,w,h,f,dt){
    const s=settings();
    if(s.bgMode==='video'){
      if(!movie?.videoWidth || movie.readyState<2) return true;
      const ratio=(s.movieFit?Math.min:Math.max)(w/movie.videoWidth,h/movie.videoHeight);
      const x=movie.videoWidth*ratio,y=movie.videoHeight*ratio;
      g.save();
      g.translate(w/2,h/2);
      if(s.movieMirror) g.scale(-1,1);
      g.drawImage(movie,-x/2,-y/2,x,y);
      g.restore();
      return true;
    }
    if(s.bgMode!=='milk'||failed) return false;
    try{
      const scale=[.25,.5,1].includes(+s.milkQuality)?+s.milkQuality:.5;
      const width=Math.max(32,Math.round(g.canvas.width*scale)),height=Math.max(32,Math.round(g.canvas.height*scale));
      if(!player){
        canvas=document.createElement('canvas');
        canvas.width=width;canvas.height=height;
        if(!canvas.getContext('webgl2')) throw Error('需要 WebGL 2');
        player=window.butterchurn.default.createVisualizer(null,canvas,{width,height,pixelRatio:1});
      }
      if(canvas.width!==width||canvas.height!==height){
        canvas.width=width;canvas.height=height;
        player.setRendererSize(width,height);
      }
      const next=JSON.stringify([s.milkStyle,s.milkValues]);
      if(key!==next){player.loadPreset(preset(s),0);key=next}
      const byte=v=>Math.max(0,Math.min(255,128+127*(v||0)));
      for(let i=0;i<1024;i++){
        audioLevels.timeByteArrayL[i]=byte(f.tdL?.[i]);
        audioLevels.timeByteArrayR[i]=byte(f.tdR?.[i]);
        audioLevels.timeByteArray[i]=(audioLevels.timeByteArrayL[i]+audioLevels.timeByteArrayR[i])>>1;
      }
      player.render({audioLevels,elapsedTime:dt||1/60});
      g.drawImage(canvas,0,0,w,h);
      return true;
    }catch(e){failed=true;status('MilkDrop 不可用 · '+e.message);return false}
  }
  app.motion=app.visualizer.motion={sync,draw,active:()=>!!movie||settings().bgMode==='milk'&&!failed,
    preview:()=>movie?.readyState>=2?movie:canvas};
  sync();
}
