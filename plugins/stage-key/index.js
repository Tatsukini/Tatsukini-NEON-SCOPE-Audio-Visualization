// Copyright (C) 2026 Tatsukini
// SPDX-License-Identifier: AGPL-3.0-or-later
let reset;
export function activate(ctx){
  reset=()=>ctx.setStageOutput({});
  ctx.registerSettingsPanel({id:'key',label:'OBS · 独立舞台',mount({container}){
    container.innerHTML='<label><input type="checkbox"> 窗口置顶</label> <button class="mini-action">打开绿幕</button> <button class="mini-action">恢复原画</button>';
    const [start,stop]=container.querySelectorAll('button');
    start.onclick=()=>ctx.setStageOutput({green:true,top:container.querySelector('input').checked,open:true});
    stop.onclick=reset;
  }});
}
export function deactivate(){reset?.()}
