import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {exportUiMixin} from '../js/app/export-ui.js';
import {videoPlan} from '../js/export-policy.js';
const app={...exportUiMixin({formatShortTime:String,humanBytes:String,EXPORT_QUALITIES:{2160:{}},EXPORT_CONTAINER_CODECS:{mp4:['h264'],mkv:['h265']},EXPORT_CONTAINER_AUDIO:{mp4:['aac'],mkv:['aac']},EXPORT_SAMPLE_RATES:[48000,96000],clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}),
 exportSettings:{quality:2160,format:'mp4',fps:100,hdr:true,fakeHires:true,fakeDolby:true,bitDepth:'32f'}};
const s=app._normalizeExportSettings();
assert.deepEqual([s.format,s.codec,s.fps,s.audioCodec,s.fakeDolby,s.bitDepth,s.sampleRate],['mkv','h265',60,'flac',false,'24',96000]);
assert.ok(videoPlan(s,10).confirm&&!videoPlan(s,3).confirm);
const sdr = {...s, hdr: false};
assert.equal(videoPlan(sdr, 3).confirm, false);
assert.equal(videoPlan(sdr, 3.01).confirm, true);
assert.equal(videoPlan(sdr, 10).seconds, 150);
assert.equal(videoPlan({...sdr, fps: 120}, 10).confirm, true);
assert.equal(videoPlan({...sdr, fps: 30}, 97).confirm, false);
assert.equal(videoPlan({...s, fps: 30}, 10).confirm, true);
assert.equal(videoPlan({...sdr, quality: 1080}, 97).confirm, false);
// Two short clips cross the aggregate threshold. Cancel before recording starts.
let confirmations = 0;
const batch = {
  ...app, exportSettings: {...sdr, batchSegments: '0-2;5-7'},
  audio: {hasAudio: true, duration: 97}, state: {exporting: false},
  _showConfirm: async (_, options) => {
    assert.equal(options.note || '', '');
    confirmations++;
    return false;
  },
};
await batch._startExport();
assert.equal(confirmations, 1);
assert.equal(batch.state.exporting, false);
const dir=mkdtempSync(join(tmpdir(),'neon-check-'));
console.log('PASS legacy settings and 4K guard',dir);
const run=(exe,args)=>execFileSync(exe,args,{windowsHide:true});
const uhd=process.env.NEON_TEST_4K==='1';
const input=join(dir,'test.webm');
run('ffmpeg',['-v','error','-f','lavfi','-i',uhd?'testsrc2=s=3840x2160:r=30:d=1':'testsrc2=s=320x180:r=30:d=1','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','1','-c:v','libvpx','-deadline','realtime','-threads','4','-c:a','libopus',input]);
const base=process.env.NEON_TEST_ORIGIN||'http://127.0.0.1:18743/';
const child=process.env.NEON_TEST_ORIGIN?null:spawn(process.execPath,['server.mjs','--no-open'],{env:{...process.env,PORT:'18743'},windowsHide:true});
try{
 if(child)await wait(1800);
 for(const hdr of uhd?[true]:[false,true]){
 const response=await fetch(new URL(hdr?'api/hdr-transcode':'api/convert',base),{method:'POST',body:readFileSync(input),headers:{'Content-Type':'video/webm','X-Container':'mp4','X-Codec':'h264','X-Encoder':'software','X-Preset':'ultrafast','X-Fps':uhd?'120':'100','X-Audio-Channels':'6',...(hdr?{'X-Audio-Codec':'flac'}:{'X-Audio-Codec':'aac','X-Audio-Lossless':'1'})}});
 if(!response.ok)throw Error((await response.text()).slice(-900));
 const file=join(dir,hdr?'hdr.mkv':'sdr.mkv');writeFileSync(file,Buffer.from(await response.arrayBuffer()));
 const {streams,format}=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]));
 const [v,a]=streams;
 console.log(v.codec_name,v.r_frame_rate,v.color_transfer,a.codec_name,a.sample_fmt,a.sample_rate,a.bits_per_raw_sample);
 assert.match(format.format_name,/matroska/);
 assert.equal(v.r_frame_rate,uhd?'120/1':'60/1');
 if(uhd)assert.deepEqual([v.width,v.height],[3840,2160]);
 if(hdr)assert.equal(v.color_transfer,'smpte2084');
 assert.deepEqual([a.codec_name,a.sample_fmt,a.sample_rate,a.bits_per_raw_sample,a.channels],['flac','s32','96000','24',2]);
 }
}finally{child?.kill()}
