import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
const {chromium} = createRequire(import.meta.url)(process.env.NEON_PLAYWRIGHT || 'playwright-core');
const repos = process.env.NEON_ADDON_REPOS;
if (!repos) throw Error('Set NEON_ADDON_REPOS to the folder with all four addon checkouts');
const browser = await chromium.launch({executablePath:process.env.NEON_BROWSER,headless:true});
const server = spawn(process.execPath,['server.mjs','--no-open'],{env:{...process.env,PORT:'18768'},windowsHide:true});
const base = 'http://127.0.0.1:18768/';
try {
  await wait(1300);
  for (const stable of [false,true]) for (const bundled of [false,true]) {
    const channel = stable ? 'stable' : 'canary';
    const manager = 'Tatsukini_N-S_Addon_Manager-' + (stable?'R':'C');
    const api = 'Tatsukini-Neon-Addon-API' + (stable?'-R':'');
    const ctx = await browser.newContext({viewport:{width:1540,height:940}});
    let downloads=0;
    const errors=[];
    ctx.on('page', page=>page.on('pageerror',e=>errors.push(e.message)));
    await ctx.route('**/*',async route=>{
      const u = new URL(route.request().url());
      if(u.href.startsWith(base)){
        if (u.pathname !== '/js/core.js') return route.continue();
        let body = readFileSync('js/core.js','utf8');
        body=body.replace(/APP_CHANNEL = '[^']+'/, "APP_CHANNEL = '" + (stable?'Stable':'Canary') + "'");
        if(!bundled) body=body.replace('APP_ADDON_MANAGER_BUNDLED = true','APP_ADDON_MANAGER_BUNDLED = false');
        return route.fulfill({body,contentType:'text/javascript'});
      }
      if (u.hostname==='api.github.com' && [manager,api].some(repo=>u.pathname==='/repos/Tatsukini/'+repo+'/git/ref/heads/main')){
        downloads++;
        return route.fulfill({json:{object:{sha:'a'.repeat(40)}}});
      }
      if (u.hostname==='raw.githubusercontent.com'){
        const [,owner,repo,ref,file]=u.pathname.split('/');
        if (owner==='Tatsukini' && [manager,api].includes(repo) && ref==='a'.repeat(40) && ['plugin.json','index.js','icon.png'].includes(file))
          return route.fulfill({path:join(repos,repo,file)});
      }
      return route.abort();
    });
    const page=await ctx.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(base);
    await page.waitForFunction(()=>!!window.neonScope);
    assert.equal(await page.evaluate(()=>neonScope._currentChannel().id),channel);
    if(stable)assert.ok(await page.locator('#alphaNotice').isHidden());
    assert.equal(downloads,0);
    assert.equal(await page.evaluate(() => {
      const app = window.neonScope;
      const current = app.state.settings.updateChannel;
      app.state.settings.updateChannel = current === 'canary' ? 'stable' : 'canary';
      const target = app._addonManagerRepo();
      app.state.settings.updateChannel = current;
      return target;
    }), 'Tatsukini/'+manager);
    const panel=await ctx.newPage();
    panel.setDefaultTimeout(6000);
    await panel.goto(base+'?settings=1');
    await panel.click('[data-settings-tab="plugins"]');
    const install=panel.locator('[data-addon-manager-install]');
    if(!bundled){
      assert.match(await panel.innerText('#pluginList'),new RegExp(manager));
      assert.ok(await panel.locator('#pluginInstallGithub').isHidden());
      await install.click();
      await panel.click('#confirmModal .btn[data-confirm-cancel]');
      await install.click();
      await panel.click('#confirmModal [data-confirm-ok]');
      await panel.waitForSelector('#pluginInstallGithub');
    }
    assert.ok(await install.isHidden());
    assert.equal(downloads,bundled?0:2);
    await panel.fill('#pluginSourceInput','Tatsukini/'+api);
    await panel.click('#pluginInstallGithub');
    await panel.waitForFunction(()=>neonScope._pluginRecords().some(p=>p.id.startsWith('tatsukini-neon-addon-api')));
    await panel.close();
    await page.reload();
    await page.waitForFunction(()=>!!window.TatsukiniNeonAddon);
    const result=await page.evaluate(()=>{
      const a=window.TatsukiniNeonAddon;
      const r=[...neonScope._pluginRuntimes.values()];
      return [a.version,a.hostApiVersion,a.channel,a.hasTimeline(),a.hasAudioAnalysis(),a.hasCapability('scene.apply'),r.filter(x=>x.addons).length,neonScope._pluginManagerAvailable(),document.querySelectorAll('.am-head').length];
    });
    assert.deepEqual(result,[2,3,channel,true,true,true,bundled?0:1,true,bundled?0:1]);
    assert.equal(downloads,bundled?1:3);
    const cycle = await page.evaluate(async () => {
      const app = window.neonScope;
      const api = window.TatsukiniNeonAddon;
      const id = api.scope.split('@')[0];
      const record = app._pluginRecords().find(p=>p.id===id);
      api.register('qa', 42);
      await app._activatePlugin(record);
      const current = window.TatsukiniNeonAddon;
      const kept = current.get('qa');
      current.registerShader({id:'qa', fragment:'void main(){fragColor=vec4(1.0);}'});
      const {MODULE_DEFS} = await import('/js/core.js');
      const hasShader = !!MODULE_DEFS[id+':qa'];
      await app._togglePlugin(id);
      const cleaned = !window.TatsukiniNeonAddon && !MODULE_DEFS[id+':qa'];
      await app._togglePlugin(id);
      const reenabled = !!window.TatsukiniNeonAddon;
      await app._removePlugin(id);
      const removed = !window.TatsukiniNeonAddon && !app._pluginRuntimes.has(id);
      const manager = app._pluginRecords().find(p=>p.id.startsWith('tatsukini-n-s-addon-manager-'));
      if (manager) await app._removePlugin(manager.id);
      return [kept,hasShader,cleaned,reenabled,removed,app._pluginManagerAvailable(),document.querySelectorAll('.am-head').length];
    });
    assert.deepEqual(cycle,[42,true,true,true,true,bundled,0]);
    assert.deepEqual(errors,[]);
    console.log('PASS',channel,bundled?'bundled':'distribution',manager,api);
    await ctx.close();
  }
}finally{server.kill();await browser.close()}
