// Copyright (C) 2026 Tatsukini
// SPDX-License-Identifier: AGPL-3.0-or-later
export function activate({registerShader}) {
  registerShader({
    id:'bloom', name:'棱镜万花筒', code:'GLSL · PRISM', w:480, h:360,
    uniforms:{
      uFolds:{label:'花瓣数',type:'float',min:3,max:16,step:1,default:8},
      uSpin:{label:'旋转速度',type:'float',min:-2,max:2,step:.05,default:.15},
      uGain:{label:'频谱响应',type:'float',min:0,max:2,step:.1,default:1},
      uHue:{label:'色相',type:'float',min:0,max:360,step:5,default:190}
    },
    fragment:`void main(){
      vec2 p=(2.*gl_FragCoord.xy-uResolution)/min(uResolution.x,uResolution.y);
      float r=length(p), t=uTime*uSpin;
      float angle=atan(p.y,p.x+0.00001)+t;
      float fold=acos(clamp(cos(angle*round(uFolds)),-1.,1.))/3.141593;
      float k=fold*63.;
      int i=int(clamp(floor(k),0.,63.));
      float energy=mix(uSpectrum[i],uSpectrum[min(i+1,63)],fract(k))*uGain;
      float pulse=clamp(uBass*uGain,0.,1.);
      vec3 color=vec3(.008,.012,.045);
      for(int j=0;j<4;j++){
        float layer=float(j);
        float edge=.19+.155*layer+.09*pulse+.13*energy
          +(.075+.02*layer)*cos(3.141593*fold+layer*.85+sin(t*2.));
        float d=abs(r-edge);
        vec3 dye=.55+.45*cos(vec3(0.,-2.094,2.094)+uHue*.0174533+layer*.65+fold*.8);
        color+=dye*(exp(-d*115.)+.26*exp(-d*19.))*(.69+energy);
      }
      color+=vec3(.18,.65,.98)*exp(-10.*r)*(.5+pulse);
      fragColor=vec4(color,1.);
    }`
  });
}
