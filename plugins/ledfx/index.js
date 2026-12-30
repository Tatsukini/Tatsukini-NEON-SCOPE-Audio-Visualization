// Copyright (C) 2026 Tatsukini
// SPDX-License-Identifier: AGPL-3.0-or-later
export function activate({audio,stage,net,hooks,registerSettingsPanel}){
  let active=null,last=false,busy=false,status=()=>{};
  async function trigger(id){
    if(!id||busy||stage.exporting||!active)return;
    const session=active;
    busy=true;
    try{
      const res=await net.fetch(session.url,{method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id,action:'activate'}),redirect:'error',credentials:'omit',timeout:3500});
      if(!res.ok||(await res.json()).status!=='success')throw Error('切换失败');
      if(session===active)status('已激活 '+id);
    }catch(e){
      if(session===active){active=null;status('已断开 · '+e.message)}
    }finally{busy=false}
  }
  hooks.on('renderer:frame:after',()=>{
    if(!active||busy||stage.exporting||last===audio.playing)return;
    last=audio.playing;trigger(last?active.play:active.pause);
  });
  registerSettingsPanel({id:'lights',label:'LedFx 灯光联动',mount({container}){
    container.innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap">
    <input aria-label="LedFx 地址" placeholder="http://主机:8888">
    <button class="mini-action">读取场景</button>
    <label>播放<select></select></label><label>暂停<select></select></label>
    <button class="mini-action">启用联动</button><button class="mini-action">断开</button></div>
    <small>仅连接可信的 LedFx 实例。启用会立即调用对应场景。断开不改变当前灯光。导出中不发送指令。</small><p></p>`;
    const address=container.querySelector('input');
    const [load,enable,off]=container.querySelectorAll('button');
    const [play,pause]=container.querySelectorAll('select');
    let url='',generation=0;
    status=text=>container.querySelector('p').textContent=text;
    const reset=()=>{generation++;active=null;url='';enable.disabled=true;status('未连接')};
    address.oninput=off.onclick=reset;enable.disabled=true;
    status(active?'联动中 · '+active.url:'未连接');
    load.onclick=async()=>{
      reset();const ticket=generation;
      try{
        const u=new URL(address.value.trim());
        if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('请仅输入协议、主机和端口');
        const endpoint=u.origin+'/api/scenes';
        const r=await net.fetch(endpoint,{credentials:'omit',redirect:'error',timeout:3500});
        if(!r.ok)throw Error('HTTP '+r.status);
        const data=await r.json();
        if(ticket!==generation)return;
        const entries=Object.entries(data.scenes||{});
        if(!entries.length)throw Error('没有可用场景');
        for(const s of [play,pause])s.replaceChildren(new Option('保持不变',''),...entries.map(([id,v])=>new Option(v.name||id,id)));
        url=endpoint;enable.disabled=false;status('已读取场景，尚未启用');
      }catch(e){if(ticket===generation)status(e.message)}
    };
    enable.onclick=()=>{
      if(!url||(!play.value&&!pause.value))return status('请选择场景');
      active={url,play:play.value,pause:pause.value};
      last=audio.playing;status('联动中');trigger(last?active.play:active.pause);
    };
  }});
}
