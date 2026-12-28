export function activate({scenes,storage,audio,stage,hooks,registerSettingsPanel}) {
  let queue=storage.get('queue',[]), run=null, backup=null, pending=false;
  let render=()=>{}, message='先添加两个布局，再开始播放。';
  const update=text=>{message=text;render()};
  function replace(items) {
    if(run||pending) throw Error('请先停止轮播');
    storage.set('queue',items);
    queue=items;
    update('已保存到本机');
  }
  function show(index) {
    scenes.apply(queue[index]);
    run.index=index;
    update('轮播中 · '+(index+1)+' / '+queue.length+' · '+queue[index].name);
  }
  hooks.on('renderer:frame:after',()=>{
    if(!run) return;
    if(stage.exporting || audio.getAnalysis()!==run.analysis) {
      run=null;
      update('导出或音轨变化，轮播已停止');
      return;
    }
    if(!audio.playing) return;
    const slot=Math.max(0,Math.floor((audio.time-run.offset)/run.interval));
    const next=slot%queue.length;
    if(next!==run.index) {
      try { show(next) } catch(e){run=null; update(e.message)}
    }
  });
  registerSettingsPanel({id:'loop',label:'本地场景轮播',mount({container,toast}){
    container.innerHTML=`<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
      <input aria-label="场景名" placeholder="场景名" maxlength="64" size="12">
      <button class="mini-action">加入当前布局</button>
      <select aria-label="切换间隔"><option value="beats">每隔拍数</option><option value="seconds">每隔秒数</option></select>
      <input aria-label="间隔" type="number" min="1" max="256" value="8" style="width:65px">
      <button class="mini-action">开始轮播</button><button class="mini-action">停止</button>
      <button class="mini-action">恢复开始前布局</button></div>
      <p role="status"></p><small>按音轨时间循环，替换布局、配色及动作。请先保存工程。导出不含自动切换。</small><ol></ol>`;
    const [name,count]=container.querySelectorAll('input');
    const mode=container.querySelector('select');
    const [add,start,stop,restore]=container.querySelectorAll('button');
    const list=container.querySelector('ol');
    const handle=fn=>async()=>{try{await fn()}catch(e){toast(e.message,'error')}};
    render=()=>{
      container.querySelector('p').textContent=message;
      add.disabled=start.disabled=mode.disabled=count.disabled=!!run||pending;
      start.disabled ||= queue.length<2;
      stop.disabled=!run;
      restore.disabled=!backup||pending||!!run;
      list.replaceChildren();
      queue.forEach((scene,i)=>{
        const row=document.createElement('li');
        row.textContent=(run?.index===i?'▶ ':'')+scene.name+' ';
        const remove=document.createElement('button');
        remove.className='mini-action'; remove.textContent='移除';remove.disabled=!!run||pending;
        remove.onclick=handle(()=>replace(queue.filter((_,k)=>k!==i)));
        row.append(remove);list.append(row);
      });
    };
    add.onclick=handle(()=>{
      replace([...queue,scenes.capture(name.value.trim()||'场景 '+(queue.length+1))]);
      name.value='';
    });
    start.onclick=handle(async()=>{
      const step=Number(count.value);
      if(!Number.isInteger(step)||step<1||step>256) throw Error('请输入 1 到 256 的整数');
      if(!audio.hasAudio||stage.exporting) throw Error('请先加载音频并结束导出');
      queue.forEach(s=>scenes.inspect(s));
      pending=true;update('正在准备轮播…');
      try{
        const beats=mode.value==='beats';
        const analysis=await audio.analyze();
        if(audio.getAnalysis()!==analysis) throw Error('音轨已变化，请重试');
        if(beats&&!(analysis.bpm>0)) throw Error('未识别到 BPM，请按秒切换');
        const interval=beats?step*60/analysis.bpm:step;
        const offset=beats?analysis.beatOffset||0:0;
        backup=scenes.capture('开始前布局');
        run={analysis,interval,offset,index:-1};
        show(Math.max(0,Math.floor((audio.time-offset)/interval))%queue.length);
      }catch(e){run=null;update(e.message);throw e}
      finally{pending=false;render()}
    });
    stop.onclick=()=>{run=null;update('已停止，保留当前布局')};
    restore.onclick=handle(()=>{scenes.apply(backup);backup=null;update('已恢复开始前布局')});
    render();
  }});
}
