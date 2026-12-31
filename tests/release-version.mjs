import assert from 'node:assert/strict';
import {updatesMixin} from '../js/app/updates.js';
const u=updatesMixin({});
for (const c of ['Canary','Stable']) {
  const tag='V0.2.0_'+c+'_0101';
  for(const old of ['V0.1.4_Stable_1228_01','V0.1.4_Alpha_Canary_1231_01'])
    assert.equal(u._compareAppVersions(tag,old),1);
  assert.equal(u._compareAppVersions(tag,tag+'_01'),-1);
  assert.equal(u._compareAppVersions(tag,tag.replace('0101','0102')),-1);
}
assert.equal(u._compareAppVersions('V0.2.0_Stable_0101','V0.2.0_Canary_0101'),0);
