import assert from 'node:assert/strict';
import {autosaveMixin} from '../js/app/autosave.js';
const base=process.env.NEON_TEST_ORIGIN||'http://127.0.0.1:17321/';
globalThis.location={href:base};
const bytes=new Uint8Array(4096).fill(37);
const app={...autosaveMixin({}),_isNative:true,state:{settings:{autoSave:true,savePath:process.env.NEON_TEST_FOLDER||'test'}},
  _projectSignature:()=> 'test',_buildArchivePackage:async()=>({bytes}),_toast(){}};
if(process.env.NEON_TEST_FOLDER){
  assert.ok(process.env.NEON_TEST_ORIGIN);
  await app._autoSaveTick();
  assert.equal(app._lastAutoSaveError,'');
  const got=await fetch(new URL('/api/autosave'+app._autosaveQuery(),base));
  assert.deepEqual(new Uint8Array(await got.arrayBuffer()),bytes);
  console.log('PASS native write failure, fallback and recovery read');
}
for(const failBoth of [false,true]){
  let calls=0;
  globalThis.fetch=async(url,opts)=>{
    calls++;
    assert.equal(opts.body,bytes);
    assert.equal(url.searchParams.has('recovery'),calls===2);
    return calls===1||failBoth?Response.json({message:'disk full',recoverable:true},{status:500}):Response.json({ok:true,path:'backup'});
  };
  app._autoSaveDirty=true;app._autoSaveSignature='';
  await app._autoSaveTick();
  assert.equal(calls,2);
  assert.equal(app._autoSaveDirty,failBoth);
  assert.equal(app._lastAutoSaveError.includes('disk full'),failBoth);
}
console.log('PASS disk full retry, both failed retain dirty state');
