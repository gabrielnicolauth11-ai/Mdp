// Partículas num só Points: cada tipo tem forma desenhada no shader. Mistura aditiva ou normal pelo alfa pré-multiplicado.
import * as THREE from 'three';
import { U } from './util.js';

const N = 720, TIPOS = {
  poeira:  { f: 0, vida: 1.1, tam: [.35, 1.3], v: 1.3, sobe: .5, g: -.1, cor: ['#cdb08a', '#b89a76'], a: .42 },
  fumaca:  { f: 0, vida: 1.6, tam: [.45, 2.3], v: .8, sobe: 1.0, g: -.5, cor: ['#e8e4e2', '#bdb8ba'], a: .4 },
  faisca:  { f: 1, vida: .55, tam: [.16, .04], v: 6.5, sobe: 3, g: 11, cor: ['#ffd070', '#ff8a30', '#fff0c0'], a: 1, luz: 7 },
  coracao: { f: 2, vida: 1.9, tam: [.18, .42], v: 1.5, sobe: 2.2, g: -.2, cor: ['#ff2f5e', '#ff7aa0', '#d3143f'], a: 1, luz: 1.5 },
  confete: { f: 3, vida: 3.2, tam: [.17, .15], v: 4.6, sobe: 6.5, g: 6, freio: 1.7, cor: ['#ffc233', '#ff4d6d', '#2ec4b6', '#5b7cff', '#ffffff', '#ff8a3c'], a: 1, luz: 1 },
  agua:    { f: 4, vida: .95, tam: [.09, .2], v: 1.4, sobe: 4.2, g: 9.8, cor: ['#dff4ff', '#a9d8ea'], a: .75 },
  respingo: { f: 4, vida: .85, tam: [.12, .34], v: 2.6, sobe: 4.6, g: 9.8, cor: ['#ffffff', '#e4f6ff', '#c3e6f2'], a: .85, junto: 'bruma' },
  bruma:   { f: 0, vida: .75, tam: [.5, 2.1], v: 1.6, sobe: 1.5, g: 2.4, cor: ['#ffffff', '#dff1f8'], a: .34 },
  turbo:   { f: 6, vida: .3, tam: [.5, .12], v: .55, sobe: .5, g: -1, cor: ['#ffb347', '#ff7a2a', '#6fb7ff'], a: 1, luz: 5 },
  caco:    { f: 1, vida: .8, tam: [.24, .05], v: 4.2, sobe: 4.4, g: 9, cor: ['#7a00ff', '#00a3ff', '#bfe6ff'], a: 1, luz: 6 },
  raiva:   { f: 5, vida: 1.7, tam: [.25, 1.15], v: .35, sobe: 1.1, g: -.15, cor: ['#ffffff'], a: 1, luz: 1 },
};
for (const T of Object.values(TIPOS)) T.tons = T.cor.map(c => new THREE.Color(c).multiplyScalar(T.luz || 1)); // cor pronta: ler '#rrggbb' a cada partícula pesa
// Balõezinhos de bronca: quatro desenhos numa tira só
function broncas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  ['#@!%', 'EI!!', 'AFF!', 'GRRR'].forEach((t, i) => { const X = i * 128; x.fillStyle = '#fff'; x.strokeStyle = '#1b1b22'; x.lineWidth = 6; x.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * 6.2832, r = k % 2 ? 1 : .86; x[k ? 'lineTo' : 'moveTo'](X + 64 + Math.cos(a) * 56 * r, 54 + Math.sin(a) * 44 * r); } x.closePath(); x.moveTo(X + 46, 90); x.lineTo(X + 36, 122); x.lineTo(X + 68, 94); x.stroke(); x.fill(); x.fillStyle = ['#d3143f', '#e8590c', '#7a2bd0', '#c2183f'][i]; x.font = '900 34px "Arial Black",Impact,sans-serif'; x.fillText(t, X + 64, 55, 92); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function criarParticulas(cena) {
  const g = new THREE.BufferGeometry(), at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(N * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const P = at('position', 3), C = at('cor', 4), X = at('extra', 3), V = new Float32Array(N * 3), vida = new Float32Array(N), max = new Float32Array(N), tipo = Array(N).fill(null); let prox = 0, vivas = 0;
  const luz = { value: new THREE.Color(1, 1, 1) };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uAltura: U.uAltura, uLuz: luz, uBronca: { value: broncas() } },
    vertexShader: 'attribute vec4 cor;attribute vec3 extra;varying vec4 vC;varying vec2 vE;uniform float uAltura;void main(){vC=cor;vE=extra.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(extra.x*uAltura*projectionMatrix[1][1]*.5/max(-p.z,.3),uAltura*.1);vC.a*=smoothstep(1.6,5.,-p.z);if(cor.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader: /* glsl */`varying vec4 vC;varying vec2 vE;uniform vec3 uLuz;uniform sampler2D uBronca;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float s=sin(vE.y),c=cos(vE.y);float f=vE.x,a=0.;vec3 k=vC.rgb;float solta=1.;
      if(f<.5){p=mat2(c,-s,s,c)*p;float r=length(p*vec2(1.,1.15))+.18*sin(atan(p.y,p.x)*5.+vE.y*3.);a=(1.-smoothstep(.05,1.,r));a*=a;k*=uLuz*(.75+.35*p.y);}
      else if(f<1.5){float r=length(p);a=(1.-smoothstep(.0,1.,r));k*=a;solta=0.;}
      else if(f<2.5){float t=.35*sin(vE.y);p=mat2(cos(t),-sin(t),sin(t),cos(t))*p*1.22;p.y=p.y*1.05+.1-abs(p.x)*.72;float r=length(p);a=(1.-smoothstep(.78,.86,r));k*=.8+.6*(1.-smoothstep(.0,.5,length(p-vec2(-.3,.3))));}
      else if(f<3.5){p=mat2(c,-s,s,c)*p;p.y/=max(abs(sin(vE.y*2.3)),.12);a=step(abs(p.x),.62)*step(abs(p.y),.55);k*=.7+.5*abs(sin(vE.y*2.3));}
      else if(f>5.5){p=mat2(c,-s,s,c)*p;float r=length(p*vec2(1.,1.2))+.16*sin(vE.y*9.+p.x*5.);a=1.-smoothstep(.1,1.,r);a*=a;k=mix(k,vec3(7.,6.,4.2),(1.-smoothstep(0.,.45,r))*.8);k*=a;solta=0.;}
      else if(f>4.5){vec2 b=(p+vec2(sin(vE.y*6.)*.03,0.))*.5+.5;float q=floor(mod(vE.y*7.,4.));vec4 z=texture2D(uBronca,vec2((clamp(b.x,.01,.99)+q)*.25,b.y));a=z.a;k=z.rgb;}
      else{float r=length(p*vec2(1.5,1.));a=(1.-smoothstep(.3,1.,r));k*=uLuz*(.7+.9*(1.-smoothstep(0.,.5,length(p-vec2(-.2,.3)))));}
      a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(k*(solta>.5?a:vC.a),a*solta);}` });
  const m = new THREE.Points(g, mat); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; cena.add(m); const ale = (a = 1) => (Math.random() - .5) * 2 * a;
  return {
    luz: luz.value,
    solta(nome, pos, n = 10) {
      const T = TIPOS[nome]; if (!T || !pos) return;
      if (T.junto) this.solta(T.junto, pos, Math.ceil(n * .35));
      for (let i = 0; i < Math.min(T.f === 5 ? 2 : n, 120); i++) {
        const k = prox; prox = (prox + 1) % N; if (vida[k] <= 0) vivas++; tipo[k] = T; vida[k] = max[k] = T.vida * (.65 + Math.random() * .6);
        P.setXYZ(k, pos.x + ale(.3), pos.y + ale(.15), pos.z + ale(.3)); const a = Math.random() * 6.283, v = T.v * (.35 + Math.random()); V[k * 3] = Math.cos(a) * v; V[k * 3 + 1] = T.sobe * (.5 + Math.random() * .8); V[k * 3 + 2] = Math.sin(a) * v;
        const c = T.tons[Math.random() * T.tons.length | 0]; C.setXYZW(k, c.r, c.g, c.b, T.a); X.setXYZ(k, T.tam[0], T.f, Math.random() * 6.28);
      }
    },
    anima(dt) {
      m.visible = vivas > 0; if (!vivas) return;
      for (let k = 0; k < N; k++) { if (vida[k] <= 0) continue; const T = tipo[k]; vida[k] -= dt; if (vida[k] <= 0) { vivas--; C.setW(k, 0); continue; }
        const t = 1 - vida[k] / max[k], j = k * 3, fr = Math.exp(-dt * (T.freio || (T.f === 0 ? 1.6 : .4))); V[j] *= fr; V[j + 2] *= fr; V[j + 1] = (V[j + 1] - T.g * dt) * (T.freio ? fr : 1); let y = P.getY(k) + V[j + 1] * dt; if (y < .06 && T.g > 0) { y = .06; V[j + 1] *= -.35; V[j] *= .6; V[j + 2] *= .6; }
        P.setXYZ(k, P.getX(k) + V[j] * dt + (T.f === 2 ? Math.sin(t * 9 + k) * dt * .5 : 0), y, P.getZ(k) + V[j + 2] * dt);
        X.setX(k, T.tam[0] + (T.tam[1] - T.tam[0]) * (T.f === 5 ? Math.min(1, t * 9) * (1 + .12 * Math.sin(Math.min(t * 9, 3.14))) : Math.sqrt(t))); if (T.f !== 5) X.setZ(k, X.getZ(k) + dt * (T.f === 3 ? 5 : T.f === 2 ? 3 : .5)); C.setW(k, T.a * Math.min(1, t * 12) * (1 - Math.pow(t, T.f === 0 ? 1 : 3))); }
      P.needsUpdate = C.needsUpdate = X.needsUpdate = true;
    },
  };
}
