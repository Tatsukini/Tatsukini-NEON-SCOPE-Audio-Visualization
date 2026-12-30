import assert from 'node:assert/strict';
import {marketSourceAllowed, collectAuthorSources, aggregateLocalMarket} from '../js/market.js';
const author='Tatsukini';
for(const channel of ['canary','stable']){
  const stable=channel==='stable';
  for(const [repo,allowed] of [
    ['Tatsukini_N-S_Addon_Manager-C',!stable],['Tatsukini_N-S_Addon_Manager-R',stable],
    ['Tatsukini-Neon-Addon-API',!stable],['Tatsukini-Neon-Addon-API-R',stable],
    ['Tatsukini-Neon-Prism',true]])
    assert.equal(marketSourceAllowed('github:'+author+'/'+repo,channel),allowed);
}
const repos=['Tatsukini-Neon-Scope-Atlas','Tatsukini-NEON-SCOPE-Audio-Visualization','Tatsukini-Neon-Prism'];
const old=globalThis.fetch;
try{
  globalThis.fetch=async url=>Response.json(
    url.includes('/users/') ? repos.map(name=>({name,full_name:author+'/'+name})) :
    url.includes('registry.npmjs') ? {objects:[{package:{name:'other'}}]} :
    url.includes('/releases?') ? [{tag_name:'v1.0.1'},{tag_name:'v2.0.0',prerelease:true}] :
    [{name:'v2.0.0'},{name:'v1.1.0-beta'},{name:'v1.0.0'}]);
  const sources=await collectAuthorSources(author);
  assert.deepEqual(sources.map(s=>s.name),['Tatsukini-Neon-Prism']);
  const [entry]=await aggregateLocalMarket(sources);
  assert.equal(entry.latestVersion,'1.0.1');
  assert.deepEqual(entry.versions.map(v=>v.tag),['v1.0.1','v1.0.0']);
}finally{globalThis.fetch=old}
console.log('PASS channel market, app exclusion, stable release selection');
