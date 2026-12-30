// Copyright (C) 2026 Tatsukini
// SPDX-License-Identifier: AGPL-3.0-or-later
export function activate(ctx){
  ctx.registerShader({
    id:'ribbons',name:'频谱极光',code:'GLSL · AURORA',w:480,h:270,
    uniforms:{uSpeed:{label:'流速',type:'float',min:0,max:4,step:.1,default:1}},
    fragment:`void main(){
      vec2 p=gl_FragCoord.xy/uResolution;
      float a=uSpectrum[int(clamp(p.x*63.,0.,63.))];
      float t=uSpeed*uTime;
      vec3 c=vec3(.02,.025,.09);
      for(int i=0;i<5;i++){
        float x=float(i)*.38;
        float d=p.y-.46-.16*sin(6.*p.x+t+x)-.12*cos(9.*p.x-t*.6+x)-.16*a;
        c+=mix(vec3(.12,.9,.76),vec3(.62,.21,.99),p.x)*(.18+uBass)*exp(-abs(d)*24.);
      }
      fragColor=vec4(c,1.);
    }`
  });
}
