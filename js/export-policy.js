export function videoFps(value) {
  const n=Number(value);
  return [24,30,60,120].includes(n)?n:60;
}
export function videoPlan(es,seconds){
  const fps=videoFps(es.fps);
  const uhd=es.quality===2160;
  const heavy = uhd && (fps >= 60 || es.hdr === true);
  // Empirical wall time for the reference machine, not a throughput guarantee.
  const factor=(uhd?15:5.5)*fps/60*(es.hdr?1.6:1);
  const audio=es.fakeHires?96000*24*2:1000*(es.fakeDolby?Math.max(es.audioBitrate,448):es.audioBitrate);
  return {heavy, confirm:heavy&&seconds>3, seconds:Math.ceil(seconds*factor),
    bytes:Math.ceil((es.bitrate*1e6+audio)*seconds/8)};
}
