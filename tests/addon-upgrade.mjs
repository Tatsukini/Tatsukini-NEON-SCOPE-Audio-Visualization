import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
const {chromium}=createRequire(import.meta.url)(process.env.NEON_PLAYWRIGHT || 'playwright-core');
const legacy=process.env.NEON_LEGACY_REPOS, current=process.env.NEON_ADDON_REPOS;
assert.ok(legacy && current,'Set NEON_LEGACY_REPOS and NEON_ADDON_REPOS');
const mgr='Tatsukini_N-S_Addon_Manager-R', api='Tatsukini-Neon-Addon-API-R';
const id=name=>JSON.parse(readFileSync(join(current,name,'plugin.json'),'utf8')).id;
const browser=await chromium.launch({executablePath:process.env.NEON_BROWSER,headless:true});
const server=spawn(process.execPath,['server.mjs','--no-open'],{env:{...process.env,PORT:'18777'},windowsHide:true});
const base='http://127.0.0.1:18777/';
let failures=0;
function check(value,name){console.log(value?'PASS':'FAIL',name);if(!value)failures++}
try{
 await wait(1200);
 for(const order of [[mgr,api],[api,mgr]]){
  const ctx=await browser.newContext(), versions=new Map([[api,legacy],[mgr,legacy]]);
  let offline=false,bad='',errors=[];
  await ctx.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.href.startsWith(base)){
    if(u.pathname!=='/js/core.js')return r.continue();
    return r.fulfill({contentType:'text/javascript',body:readFileSync('js/core.js','utf8').replace("APP_CHANNEL = 'Alpha_Canary'","APP_CHANNEL = 'Stable'").replace('APP_ADDON_MANAGER_BUNDLED = true','APP_ADDON_MANAGER_BUNDLED = false')});
   }
   if(offline)return r.abort();
   const parts=u.pathname.split('/');
   if(u.hostname==='api.github.com' && versions.has(parts[3]))return r.fulfill({json:{object:{sha:'b'.repeat(40)}}});
   if(u.hostname==='raw.githubusercontent.com' && versions.has(parts[2]) && ['plugin.json','index.js'].includes(parts[4])){
    const repo=parts[2],file=parts[4];
    let body=readFileSync(join(versions.get(repo),repo,file),'utf8');
    if(repo===bad)body=file==='index.js'?'export function activate(){throw Error("QA failure")}':JSON.stringify({...JSON.parse(body),version:'9.9.9'});
    return r.fulfill({body});
   }
   return r.abort();
  });
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  await page.goto(base);await page.waitForFunction(()=>window.neonScope);
  await page.evaluate(async repos=>{
   const n=neonScope;const confirm=n._showConfirm;n._showConfirm=async()=>true;
   try{for(const repo of repos)await n._installPluginSource('github','Tatsukini/'+repo)}
   finally{n._showConfirm=confirm}
   window.TatsukiniNeonAddon.register('migration',42);
  },[mgr,api]);
  const inspect=()=>page.evaluate(()=>{let a=window.TatsukiniNeonAddon,n=neonScope;
   return {versions:n._pluginRecords().map(r=>[r.id,r.version,r.enabled,r.lastError||'']).sort(),api:a?.hasTimeline?.(),kept:a?.get('migration'),manager:n._pluginManagerAvailable(),panels:document.querySelectorAll('.am-head').length}});
  const update=name=>page.evaluate(k=>neonScope._applyPluginUpdates([k]),id(name));
  console.log('order',order,'initial',await inspect());
  bad=api;await update(api);bad='';
  check((await inspect()).kept===42,'broken first upgrade keeps legacy registry');
  for(const repo of order){versions.set(repo,current);await update(repo);let s=await inspect();
   check(s.manager&&s.versions.some(([k,v,en,err])=>k===id(repo)&&v===JSON.parse(readFileSync(join(current,repo,'plugin.json'),'utf8')).version&&en&&!err),'update '+repo);
   check(s.kept===42,'registry across '+repo);
   if(repo===mgr)check((await page.locator('.am-hint[role=status]').count())===(order[0]===mgr?1:0),'warn only for active legacy API')}
  let good=await inspect();console.log('after',good);
  check(good.api&&good.panels===1,'one manager and API 3 methods');
  for(const repo of order){
   bad=repo;await update(repo);let s=await inspect();bad='';
   check(s.manager&&s.api&&JSON.stringify(s.versions)===JSON.stringify(good.versions),'failed activation rollback '+repo);
  }
  versions.set(api,legacy);await update(api);versions.set(api,current);
  check((await inspect()).api,'no automatic downgrade');
  await page.evaluate(()=>{const orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='neon-scope.plugins.v1')throw Error('QA quota');return orig.call(this,k,v)};window.undoQuota=()=>{Storage.prototype.setItem=orig}});
  await update(api);await page.evaluate(()=>window.undoQuota());
  check((await inspect()).kept===42&&await page.evaluate(()=>neonScope.dom.pluginStatus.textContent.includes('失败')),'storage failure reported and registry retained');
  offline=true;await page.reload();await page.waitForFunction(()=>!!window.neonScope);await wait(1500);
  let reboot=await inspect();console.log('offline',reboot);
  check(reboot.api&&reboot.manager&&reboot.panels===1,'offline restart');
  if(reboot.api){
   const panel=await ctx.newPage();panel.setDefaultTimeout(6000);
   await panel.goto(base+'?settings=1');await panel.click('[data-settings-tab="plugins"]');
   let row=panel.locator('[data-plugin-action="toggle"][data-plugin-id="'+id(api)+'"]');
   await row.click();
   await page.waitForFunction(()=>!window.TatsukiniNeonAddon);
   await row.click();
   await page.waitForFunction(()=>window.TatsukiniNeonAddon?.hasTimeline?.());
   check((await inspect()).api,'manager panel disable and enable across windows');
   await panel.close();
   await page.keyboard.press('Control+Comma');await page.click('[data-settings-tab="plugins"]');
   const apiRow=page.locator('.am-row').filter({hasText:'Addon-API-R'});
   await apiRow.getByText('停用',{exact:true}).click();await page.waitForFunction(()=>!window.TatsukiniNeonAddon);
   await apiRow.getByText('启用',{exact:true}).click();await page.waitForFunction(()=>window.TatsukiniNeonAddon?.hasTimeline?.());
   check((await inspect()).api,'Manager R panel actual clicks');
  }
  check(errors.length===0,'no page errors '+errors.join(','));
  await ctx.close()
 }
}finally{server.kill();await browser.close()}
assert.equal(failures,0);
