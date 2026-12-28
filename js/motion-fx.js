// Positions and particle age are sampled from project time, including after a seek.
export const fields = {
  dx:['水平位移',-2400,2400,0],dy:['垂直位移',-1500,1500,0],depth:['Z 轴深度',-1200,800,0],
  zoom:['缩放 %',1,300,100],pitch:['X 轴旋转',-180,180,0],yaw:['Y 轴旋转',-180,180,0],
  roll:['Z 轴旋转',-720,720,0],alpha:['不透明度 %',0,100,100],pulse:['低频放大 %',0,100,0],
  blur:['缩放模糊',0,100,0],trail:['方向模糊',-100,100,0],dust:['粒子数量',0,450,0],
  speed:['粒子速度 %',0,300,100],radius:['粒子半径',1,16,3]
};
export function sample(keys,t,ease,base) {
  if(!Array.isArray(keys)||!keys.length) return base;
  let a=keys[0];
  if(t<=a.t)return +a.v;
  for(let i=1;i<keys.length;i++){
    const b=keys[i];
    if(t<=b.t){
      let p=(t-a.t)/Math.max(.00001,b.t-a.t);
      if(ease==='smooth')p=p*p*(3-2*p);
      if(ease==='hold')p=p>=1?1:0;
      if(ease==='out')p=1-(1-p)**3;
      return +a.v+(b.v-a.v)*p;
    }
    a=b;
  }
  return +a.v;
}
export function motions(cues,time){
  const active=new Map();
  for(const c of cues||[]){
    if(c.type!=='modfx'||!c.params?.studio)continue;
    const t=time-c.time;
    if(t<0||(c.duration>0&&t>c.duration))continue;
    const p={t,mode:c.params.mode,color:/^#[\da-f]{6}$/i.test(c.params.color)?c.params.color:'#72faff'};
    for(const [k,[,lo,hi,base]] of Object.entries(fields)){
      const v=sample(c.keys?.[k],t,c.params.ease,base);
      p[k]=Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):base;
    }
    active.set(c.params.target,p);
  }
  return active;
}

let gl,program,tex;
function setup(){
  gl=document.createElement('canvas').getContext('webgl2',{premultipliedAlpha:true,antialias:true});
  if(!gl)throw Error('WebGL 2');
  gl.canvas.onwebglcontextlost=()=>{gl=null;program=null};
  program=gl.createProgram();
  function shader(kind,src){
    const sh=gl.createShader(kind);
    gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+src);
    gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);gl.deleteShader(sh);
  }
  shader(gl.VERTEX_SHADER,`
    uniform vec2 size,center,offset;
    uniform vec3 angle;
    uniform float zoom,depth;
    out vec2 uv;
    mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      uv=vec2(gl_VertexID&1,gl_VertexID>>1);
      vec3 p=vec3((uv-.5)*size*zoom,0.);
      p.yz=rotate(angle.x)*p.yz;
      p.xz=rotate(angle.y)*p.xz;
      p.xy=rotate(angle.z)*p.xy;
      float w=1.-(p.z+depth)/1800.;
      gl_Position=vec4(((center+offset-vec2(960,540))*w+p.xy)/vec2(960,-540),0.,w);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    uniform sampler2D imageTex;
    uniform vec2 blur;
    in vec2 uv;
    out vec4 color;
    void main(){
      color=texture(imageTex,uv);
      if(length(blur)>0.){
        for(int i=1;i<=8;i++){
          vec2 s=uv+((.5-uv)*blur.x+vec2(blur.y,0.))*float(i)/8.;
          if(s.x>=0.&&s.x<=1.)color+=texture(imageTex,s);
        }
        color/=9.;
      }
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
}
function particles(g,p,w,h,bass){
  const rand=i=>((Math.imul(i,2654435761)>>>0)/4294967296);
  g.save();g.globalCompositeOperation='lighter';g.fillStyle=p.color;
  for(let i=1;i<=p.dust;i++){
    const age=(rand(i*17)+p.t*p.speed*.003)%1;
    const z=1/(1.8-age),a=rand(i*31)*6.283+p.t*.15;
    let x=rand(i*7),y=1-age;
    if(p.mode==='burst'){x=.5+Math.cos(a)*age*.44*z;y=.5+Math.sin(a)*age*.44*z}
    if(p.mode==='orbit'){x=.5+Math.cos(a+age*6.28)*.39*z;y=.5+Math.sin(a+age*6.28)*.28*z}
    g.globalAlpha=Math.sin(age*Math.PI)*.8;
    g.beginPath();g.arc(x*w,y*h,p.radius*z*(1+bass),0,Math.PI*2);g.fill();
  }
  g.restore();
}
let failed=false;
export function paintMotion(ctx,layer,box,p,frame){
  const {x,y,w,h}=box,cx=x+w/2,cy=y+h/2;
  const bass=Math.min(1,Math.max(0,frame.low||0));
  const zoom=p.zoom*.01*(1+bass*p.pulse*.01);
  if(p.dust){
    const g=layer.getContext('2d');g.save();g.setTransform(layer.width/w,0,0,layer.height/h,0,0);
    particles(g,p,w,h,bass);g.restore();
  }
  ctx.save();ctx.globalAlpha=p.alpha/100;
  try{
    if(failed)throw Error();
    if(!gl)setup();
    const width=Math.min(4096,Math.round(1920*Math.hypot(ctx.getTransform().a,ctx.getTransform().b)));
    const height=Math.round(width*9/16);
    if(gl.canvas.width!==width){gl.canvas.width=width;gl.canvas.height=height}
    gl.viewport(0,0,width,height);gl.useProgram(program);
    const u=k=>gl.getUniformLocation(program,k);
    gl.uniform2f(u('size'),w,h);gl.uniform2f(u('center'),cx,cy);
    gl.uniform2f(u('offset'),p.dx,p.dy);gl.uniform1f(u('depth'),p.depth);
    gl.uniform1f(u('zoom'),zoom);gl.uniform2f(u('blur'),p.blur*.003,p.trail*.001);
    gl.uniform3f(u('angle'),p.pitch*Math.PI/180,p.yaw*Math.PI/180,p.roll*Math.PI/180);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
    gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    ctx.drawImage(gl.canvas,0,0,1920,1080);
  }catch(e){
    if(!failed)console.warn('Motion 2D fallback',e);
    failed=true;
    ctx.translate(cx+p.dx,cy+p.dy);ctx.rotate(p.roll*Math.PI/180);ctx.scale(zoom,zoom);
    ctx.drawImage(layer,-w/2,-h/2,w,h);
  }finally{ctx.restore()}
}
