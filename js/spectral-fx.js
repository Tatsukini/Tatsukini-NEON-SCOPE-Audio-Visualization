// Project a grid onto the module plane. No GPU required.
export function particleWave(g,mod,b,f) {
  const n=Math.max(16,Math.min(96,+mod.options?.density||52));
  const amp=Math.min(1,Math.max(.05,(+mod.options?.heightPct||46)/100));
  const rows=Math.ceil(n*.52),t=f.time||0;
  g.save();
  g.beginPath();g.rect(b.x,b.y,b.w,b.h);g.clip();
  const tint=g.createLinearGradient(0,b.y,0,b.y+b.h);
  tint.addColorStop(0,'#fff');tint.addColorStop(.54,b.accent);tint.addColorStop(1,'#755bff');
  g.fillStyle=tint;
  for(let j=0;j<rows;j++){
    const z=j/(rows-1),p=1/(2-z);
    g.globalAlpha=.26+.74*z;
    g.beginPath();
    for(let i=0;i<n;i++){
      const u=i/(n-1),a=f.freq?.[Math.floor(Math.pow(u,2)*((f.freq?.length||1)-1)*.65)]||0;
      const wave=Math.sin(11*u+6*z-2*t)*.24+Math.cos(8*z-3*t+u*5)*.15;
      const x=b.x+b.w*(.5+(u-.5)*p*.98);
      const y=b.y+b.h*(.34+.45*z*z-p*amp*(wave+a*.84+.2*(f.beatPulse||0)));
      const r=Math.max(.7,b.w/n*.12)*p*(1+a);
      g.moveTo(x+r,y);g.arc(x,y,r,0,2*Math.PI);
    }
    g.fill();
  }
  g.restore();
}

// One shared GL context, bounded program cache. Only trusted installed plugins supply GLSL.
let gl;
const programs=new Map();
function compile(source) {
  if(programs.has(source)) return programs.get(source);
  const program=gl.createProgram();
  try {
    function attach(type,code){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);gl.compileShader(shader);
      gl.attachShader(program,shader);gl.deleteShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    }
    attach(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}');
    attach(gl.FRAGMENT_SHADER,source);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    if(programs.size>=8){
      const first=programs.keys().next().value;gl.deleteProgram(programs.get(first));programs.delete(first);
    }
    programs.set(source,program);
    return program;
  } catch(e){gl.deleteProgram(program);throw e}
}
export function shaderModule(spec){
  if(typeof spec.fragment!=='string'||spec.fragment.length>65536) throw Error('GLSL 源码无效');
  const options=Object.entries(spec.uniforms||{}).slice(0,16).map(([key,v])=>{
    if(!/^u[A-Z]\w{0,32}$/.test(key)||['uTime','uBass','uResolution','uSpectrum'].includes(key)
      ||v.type!=='float'||![v.min,v.max,v.default,v.step].every(Number.isFinite)
      ||v.step<=0||v.min>=v.max||v.default<v.min||v.default>v.max) throw Error('无效 uniform '+key);
    return {key,label:String(v.label||key),type:'range',min:v.min,max:v.max,step:v.step,default:v.default};
  });
  const source=['#version 300 es','precision highp float;',
    'uniform float uTime,uBass,uSpectrum[64]; uniform vec2 uResolution; out vec4 fragColor;',
    ...options.map(o=>'uniform float '+o.key+';'),spec.fragment].join('\n');
  const bins=new Float32Array(64);
  let error;
  return {...spec,options,draw(g,m,b,f){
    try{
      if(error) throw error;
      if(!gl){
        gl=document.createElement('canvas').getContext('webgl2',{alpha:true,antialias:false});
        if(!gl) throw Error('需要 WebGL 2');
        gl.canvas.onwebglcontextlost=()=>{programs.clear();gl=null};
      }
      const scale=Math.hypot(g.getTransform().a,g.getTransform().b)||1;
      const w=Math.min(4096,Math.max(1,Math.round(b.w*scale))),h=Math.min(4096,Math.max(1,Math.round(b.h*scale)));
      if(gl.canvas.width!==w||gl.canvas.height!==h){gl.canvas.width=w;gl.canvas.height=h}
      const program=compile(source),loc=name=>gl.getUniformLocation(program,name);
      gl.viewport(0,0,w,h);gl.useProgram(program);
      gl.uniform1f(loc('uTime'),f.time||0);gl.uniform1f(loc('uBass'),f.low||0);
      gl.uniform2f(loc('uResolution'),w,h);
      for(let i=0;i<64;i++) bins[i]=f.freq?.[Math.floor((i/64)**2*f.freq.length)]||0;
      gl.uniform1fv(loc('uSpectrum[0]'),bins);
      for(const o of options){
        const value=Number(m.options?.[o.key]??o.default);
        gl.uniform1f(loc(o.key),Number.isFinite(value)?Math.max(o.min,Math.min(o.max,value)):o.default);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
      g.drawImage(gl.canvas,b.x,b.y,b.w,b.h);
    }catch(e){
      error=e;g.fillStyle='#ff859d';g.font='13px monospace';
      g.fillText('GLSL · '+e.message.slice(0,100),b.x+6,b.y+24,b.w-12);
    }
  }};
}
