import assert from 'node:assert/strict';
import {checkCompatibility, checkManagerSource, managerFor} from '../js/plugin-compat.js';
import {pluginsMixin} from '../js/app/plugins.js';
import {APP_CHANNEL_KIND} from '../js/core.js';

for (const channel of ['stable', 'canary']) {
  const {id, repo} = managerFor(channel);
  const other = channel === 'stable' ? 'canary' : 'stable';
  const manifest = {id, entry:'index.js', apiVersion:3};
  const source = 'github:' + repo;
  assert.ok(checkManagerSource(manifest, source, channel));
  assert.throws(() => checkManagerSource(manifest, source, other));
  assert.throws(() => checkManagerSource(manifest, 'local:' + repo, channel));
  assert.throws(() => checkManagerSource(manifest, source.replace('Tatsukini/', 'fork/'), channel));
  assert.throws(() => checkManagerSource({...manifest, id:'other'}, source, channel));
  for (const component of [id, 'tatsukini-neon-addon-api' + (channel === 'stable' ? '-r' : '')]) {
    checkCompatibility({id:component}, channel);
    assert.throws(() => checkCompatibility({id:component}, other));
  }
  assert.throws(() => checkCompatibility({compatibility:{channels:[other]}}, channel));
}
const channel = APP_CHANNEL_KIND;
const {repo,id} = managerFor(channel);
let records = [], downloads = 0;
const app = {
  ...pluginsMixin({APP_CHANNEL_KIND:channel, APP_ADDON_MANAGER_BUNDLED:false, PLUGIN_PREFIX:'tatsukini-neon-'}),
  dom:{pluginSourceInput:{value:'keep'}},
  _pluginRecords:()=>records, _restorePluginModulesFromStorage(){},
  _renderPluginManager(){}, _emitPluginHook(){},
  async _installPlugin(kind, target) {
    downloads++;
    assert.equal(kind,'github');
    assert.equal(target,repo);
    records = [{id, source:'github:'+repo, manifest:{id,entry:'index.js'}, code:'ok'}];
  },
};
await app._loadEnabledPlugins();
assert.equal(downloads,0);
assert.equal(app._pluginManagerAvailable(),false);
await Promise.all([app._installAddonManager(),app._installAddonManager()]);
assert.equal(downloads,1);
assert.equal(app.dom.pluginSourceInput.value,'keep');
assert.ok(app._pluginManagerAvailable());
records[0].enabled = false;
assert.equal(app._pluginManagerAvailable(),false);
records[0].enabled = true;
records[0].source = 'local:other';
assert.equal(app._pluginManagerAvailable(),false);
app._fetchGithubPlugin = async () => ({manifest:{id:'changed'}});
await assert.rejects(app._fetchPluginUpdate({id, source:'github:'+repo}), /ID/);
app._fetchGithubPlugin = async () => ({manifest:{id,permissions:['modules','storage','network']}});
const update = await app._fetchPluginUpdate({id,source:'github:'+repo,manifest:{permissions:['storage']}});
assert.deepEqual(update.addedPermissions,['network']);
console.log('PASS manager origin, channel, offline startup, concurrent install and update identity');
