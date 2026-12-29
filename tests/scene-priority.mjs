import assert from 'node:assert/strict';
import {sceneTools,sceneCues} from '../js/studio-tools.js';
import {motions} from '../js/motion-fx.js';
const cue=(id,target,v)=>({id,type:'modfx',time:1,duration:2,params:{studio:true,target},keys:{dx:[{t:0,v}]}});
const local=cue('captured','@stage',42);
const tools=sceneTools({_sanitizeModules:m=>m,state:{
  modules:[{id:'wave',type:'particleWave'}],animationCues:[local],
  settings:{themeBg:'#000000',themeWindow:'#000000',themeText:'#ffffff',themeChart:'#ffffff'}
}});
const scene=tools.inspect(tools.capture('test'));
assert.notEqual(scene.cues[0].id,local.id);
assert.equal(scene.cues[0].params.studioSourceId,local.id);
const foreign=cue('foreign','@stage',99);
foreign.duration=0;
const project=[{...local,keys:{}},foreign,cue('other','wave',23)];
const original=JSON.stringify(project);
const active=sceneCues([...scene.cues,...scene.cues],project,2);
assert.equal(active.length,2);
assert.equal(motions(active,2).get('@stage').dx,42);
assert.equal(motions(active,2).get('wave').dx,23);
assert.equal(motions(sceneCues(scene.cues,project,4),4).get('@stage').dx,99);
assert.equal(sceneCues([],project,2).length,3);
assert.equal(JSON.stringify(project),original);
console.log('PASS scene source, priority, cross-scene and restoration');
