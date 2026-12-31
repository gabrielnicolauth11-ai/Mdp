// O vento da Marina: fios de ar que correm, com a névoa vermelha dela misturada. Escudo na frente do corpo e a rajada que abre em meia-lua.
import * as THREE from 'three';
import { U } from './util.js';
const { PI } = Math, MIX = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
// fios: ruído bem esticado na direção em que o ar corre. x = ao longo do vento, y = atravessado
const FIOS = `uniform sampler2D uRuido;float n(vec2 p){return texture2D(uRuido,p).r;}
  float fios(vec2 p,float c){float q=n(vec2(p.x*.10,p.y*.22))-.5;p.y+=q*.55;float a=n(vec2(p.x*.055,p.y*1.15+c)),b=n(vec2(p.x*.09+c,p.y*2.6-c));float r=1.-abs(a*2.-1.)*3.4,s=1.-abs(b*2.-1.)*4.2;return max(r,0.)*.75+max(s,0.)*.45;}`;
export function materialEscudo() {
  const u = { uRuido: U.uRuido, t: { value: 0 }, f: { value: 0 }, p: { value: 0 } };
  return { u, geo: new THREE.SphereGeometry(1.5, 36, 20, 0, PI, .22, 1.9), mat: new THREE.ShaderMaterial({ ...MIX, uniforms: u,
    vertexShader: 'varying vec2 v;varying vec3 n0,q;uniform float t,f,p;void main(){v=uv;vec3 s=position*(1.+sin(uv.y*19.+uv.x*11.-t*9.)*.018+p*.10)*(.72+.28*f);vec4 w=modelViewMatrix*vec4(s,1.);n0=normalMatrix*normal;q=-w.xyz;gl_Position=projectionMatrix*w;}',
    fragmentShader: `varying vec2 v;varying vec3 n0,q;uniform float t,f,p;${FIOS}
      void main(){float b=1.-abs(dot(normalize(n0),normalize(q))),y=v.y,x=v.x;float inc=y*1.7+x*.42;
        float a=fios(vec2(x*5.-t*4.6,inc*1.5),.13),c=fios(vec2(x*4.+t*3.4,y*2.1-x*.35),.61)*.55,z=n(vec2(x*.5-t*.32,y*.45+t*.08));
        float ponta=smoothstep(0.,.16,x)*smoothstep(1.,.84,x)*smoothstep(0.,.20,y)*smoothstep(1.,.74,y);float L=(a+c)*(.30+.95*smoothstep(.30,.70,z));float borda=pow(b,2.6);
        vec3 ar=mix(vec3(.80,.86,1.25),vec3(1.5,.16,.26),smoothstep(.46,.66,n(vec2(x*.7-t*.5,y*.8+.4))));
        float d=(L*.50+borda*.40+.04)*ponta;vec3 k=ar*d*1.25+vec3(1.3,1.25,1.4)*pow(max(a-.55,0.),1.5)*ponta*1.5+vec3(1.7,1.4,1.5)*p*(borda*.6+a*.25)*ponta;gl_FragColor=vec4(k*f,clamp(d*.42,0.,.55)*f);}` }) };
}
export function materialRajada() {
  // três cascas em meia-lua, uma atrás da outra, e o ar varrendo o chão
  const P = [], V = [], I = [], NA = 30; for (let c = 0; c < 4; c++) { const o = P.length / 3; for (let i = 0; i <= NA; i++) for (const y of [0, 1]) { const a = -.82 + 1.64 * i / NA; P.push(Math.sin(a), y, Math.cos(a)); V.push(i / NA, y, c); } for (let i = 0; i < NA; i++) { const k = o + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('qual', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); const u = { uRuido: U.uRuido, k: { value: 1 }, s: { value: 0 } };
  return { u, geo: g, mat: new THREE.ShaderMaterial({ ...MIX, uniforms: u,
    vertexShader: `attribute vec3 qual;varying vec3 v;uniform float k;void main(){v=qual;float e=1.-(1.-k)*(1.-k),c=qual.z;vec3 p;
      if(c<2.5){float R=.7+e*7.2-c*.95*(.3+e),y=qual.y;p=vec3(position.x*R,-.75+y*(1.5+e*1.3-c*.25),position.z*R);p.xz*=1.+.10*sin(y*3.14);}else{float R=mix(.3,.9+e*7.4,qual.y);p=vec3(position.x*R,-.86,position.z*R);}
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 v;uniform float k,s;${FIOS}
      void main(){float x=v.x,y=v.y,c=v.z,lado=smoothstep(0.,.22,x)*smoothstep(1.,.78,x),vai=smoothstep(0.,.06,k)*pow(1.-k,1.25),d;vec3 cor;
        if(c<2.5){float a=fios(vec2(x*3.4+s+c*.7,y*1.5+x*.25+c*.37),c*.21),z=n(vec2(x*.8+s*.2+c*.3,y*.5+k*.5));float crista=exp(-pow((y-.42-.10*sin(x*9.+s*2.))*5.2,2.));
          d=(a*(.35+.9*smoothstep(.34,.66,z))+crista*(c<.5?.42:.16))*smoothstep(0.,.18,y)*smoothstep(1.,.62,y)*(1.-c*.24);cor=mix(vec3(.84,.90,1.3),vec3(1.7,.14,.24),smoothstep(.45,.64,n(vec2(x*1.1+c*.4,y*.6+s*.25))));d+=0.;}
        else{float a=fios(vec2(y*5.-k*9.,x*5.),.4);d=a*.55*smoothstep(.05,.5,y)*smoothstep(1.,.86,y);cor=vec3(.86,.86,1.2);}
        d*=lado*vai*1.35;gl_FragColor=vec4(cor*d+vec3(1.2)*pow(max(d-.55,0.),1.4),clamp(d*.42,0.,.6));}` }) };
}
