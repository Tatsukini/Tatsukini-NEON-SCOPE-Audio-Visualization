// Copyright (C) 2026 Tatsukini
// SPDX-License-Identifier: AGPL-3.0-or-later
export function activate({scenes,registerSettingsPanel,storage}){
  const list=()=>storage.get('scenes',[]);
  const save=items=>storage.set('scenes',items);
  function store(scene){
    save([scene,...list().filter(s=>s.name!==scene.name)]);
  }
  scenes.registerInstaller(async(repo,ref)=>store(await scenes.github(repo,ref)));
  const demo={format:'neon-scene/1',name:'潮汐 · 粒子与环',cues:[],
    theme:{themeBg:'#071427',themeWindow:'#17243a',themeText:'#ebfaff',themeChart:'#62e7d6'},
    modules:[{type:'particleWave',id:'tide',x:110,y:270,w:990,h:540},
      {type:'radialSpectrum',id:'moon',x:1150,y:270,w:540,h:540}]};
  scenes.inspect(demo);
  function mount({container,toast}){
    container.innerHTML=`<div style="display:flex;gap:6px;flex-wrap:wrap">
      <input placeholder="owner/repo" aria-label="GitHub 仓库"><input value="main" size="6" aria-label="分支或标签">
      <button class="mini-action">从 GitHub 安装</button>
      <button class="mini-action">导入 JSON</button><input type="file" accept=".json" hidden>
      <input placeholder="场景名称" aria-label="导出场景名称"><button class="mini-action">导出当前场景</button></div>
      <small>应用会替换布局、主题与动作，请先保存工程。</small>
      <section style="display:flex;gap:12px;flex-wrap:wrap;margin-top:12px"></section>`;
    const [repo,ref,file,name]=container.querySelectorAll('input');
    const [remote,local,download]=container.querySelectorAll('button');
    const shelf=container.querySelector('section');
    const run=fn=>async()=>{try{await fn()}catch(e){toast(e.message,'error')}};
    function render(){
      shelf.replaceChildren();
      [demo,...list()].forEach((scene,index)=>{
        const card=document.createElement('div');
        const preview=document.createElement('canvas');
        preview.width=160;preview.height=90;
        const g=preview.getContext('2d');
        g.fillStyle=scene.theme.themeBg;g.fillRect(0,0,160,90);
        for(const m of scene.modules){
          if(m.hidden) continue;
          g.fillStyle=scene.theme.themeWindow;g.strokeStyle=scene.theme.themeChart;
          g.fillRect(m.x/12,m.y/12,m.w/12,m.h/12);
          g.strokeRect(m.x/12,m.y/12,m.w/12,m.h/12);
        }
        const apply=document.createElement('button');
        apply.className='mini-action';apply.textContent='应用 · '+scene.name;
        apply.onclick=run(()=>scenes.apply(scene));
        card.append(preview,document.createElement('br'),apply);
        if(index){
          const remove=document.createElement('button');
          remove.className='mini-action';remove.textContent='移除';
          remove.onclick=run(()=>{const items=list();items.splice(index-1,1);save(items);render()});
          card.append(remove);
        }
        shelf.append(card);
      });
    }
    function install(data){
      const scene=scenes.inspect(data);
      store(scene);
      render();toast('已安装 · '+scene.name,'success');
    }
    remote.onclick=run(async()=>install(await scenes.github(repo.value.trim(),ref.value.trim())));
    local.onclick=()=>file.click();
    file.onchange=run(async()=>{
      const f=file.files[0];file.value='';
      if(!f) return;
      if(f.size>524288) throw Error('场景超过 512 KB');
      install(JSON.parse(await f.text()));
    });
    download.onclick=run(()=>{
      const scene=scenes.capture(name.value.trim()||'我的场景');
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify(scene,null,2)],{type:'application/json'}));
      a.download='scene.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
    });
    render();
  }
  registerSettingsPanel({id:'gallery',label:'场景市场',mount});
}
