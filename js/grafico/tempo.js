// Tempestade contínua (0 a 1), chuva de vento e raio. Nada aqui troca de material nem de textura: só números mudam.
import { nitido } from './nitido.js';
import * as THREE from 'three';
import { U, sorteio, espelha, CLIMA, LUZF, DIRF } from './util.js';

const L = h => new THREE.Color(h), lerp = (a, b, k) => a + (b - a) * k;
// Para onde cada hora caminha quando o temporal fecha: violeta fundo, luz fria e fraca, cidade acesa
const TEMPORAL = {
  luzCor: L('#7d86ff'), luzF: .75, nevoa: L('#4312b8'), nevoaF: .42, nevoaD: .0042, noite: 1, janelas: .95, exposicao: 1.34, bloom: .5, raios: 0, feixe: .6, agua: L('#04021c'), aguaRaso: L('#1c0f58'),
  lift: [.006, .003, .026], gamma: [1.06, 1.05, 1.12], gain: [1, 1, 1.08], satur: 1.2, contraste: 1.14, vinheta: .42, vibra: .45, tomS: [.86, .92, 1.28], tomL: [.98, 1, 1.06], halo: L('#7a00ff'), clima: [.34, .26, .56],
};
const CORES = ['luzCor', 'nevoa', 'agua', 'aguaRaso', 'halo'], NUMS = ['luzF', 'nevoaF', 'nevoaD', 'noite', 'janelas', 'exposicao', 'bloom', 'raios', 'feixe', 'satur', 'contraste', 'vinheta', 'vibra'], TRIOS = ['lift', 'gamma', 'gain', 'tomS', 'tomL'], PADRAO = { tomS: [.86, 1.02, 1.12], tomL: [1.035, 1, .94], vibra: 0 };
const mista = {}; for (const c of CORES) mista[c] = new THREE.Color(); for (const c of TRIOS) mista[c] = [0, 0, 0];
/** Paleta da hora p já com k de temporal. Devolve sempre o mesmo objeto. */
export function mistura(p, k) {
  for (const n in p) if (!(n in mista) || typeof p[n] !== 'object') mista[n] = p[n];
  mista.disco = p.disco; mista.luz = p.luz; mista.discoCor = p.discoCor;
  for (const c of CORES) mista[c].copy(p[c]).lerp(TEMPORAL[c], k);
  // de dia o céu clareia tudo: a tempestade não deixa a madrugada mais clara do que já é
  for (const n of NUMS) { const a = p[n] ?? PADRAO[n] ?? 0; mista[n] = lerp(a, TEMPORAL[n], k); } mista.janelas = Math.max(p.janelas, mista.janelas);
  for (const n of TRIOS) { const a = p[n] || PADRAO[n]; for (let i = 0; i < 3; i++) mista[n][i] = lerp(a[i], TEMPORAL[n][i], k); }
  const fraco = p.noite >= 1 ? [.8, .8, .95] : TEMPORAL.clima; for (let i = 0; i < 3; i++) CLIMA[i] = lerp(1, fraco[i], k);
  U.uMolhado.value = Math.max(p.molhado, k); return mista;
}

export function criarTempo(cena, solta, maximo) {
  const rnd = sorteio(31);
  // ---------- chuva: riscos em volta da câmera, tombados pelo vento ----------
  const NG = maximo ? 1500 : 650, g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1);
  g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('sem', new THREE.InstancedBufferAttribute(new Float32Array(NG * 3).map(() => rnd()), 3)); g.instanceCount = 0;
  const chuva = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U },
    vertexShader: /* glsl */`attribute vec3 sem;uniform float uTempo,uTemp;uniform vec3 uFlash;varying float a;varying vec2 q;varying vec3 c;
      void main(){vec3 S=vec3(34.,16.,34.);float ve=17.+sem.x*7.;vec3 v=vec3(-6.5,-ve,2.2);vec3 o=mod(sem*S+vec3(-6.5,-17.,2.2)*uTempo-vec3(0.,sem.x*7.*uTempo,0.)-cameraPosition,S)-S*.5+cameraPosition;
        vec3 d=normalize(v),olho=normalize(cameraPosition-o),la=normalize(cross(d,olho));float z=length(o-cameraPosition),lon=.55+sem.z*.55;vec3 p=o+d*position.y*lon+la*position.x*(.007+z*.0011);
        a=smoothstep(1.4,4.,z)*(1.-smoothstep(11.,17.,z))*smoothstep(-.3,.2,o.y)*(.55+.45*uTemp);q=position.xy;c=mix(vec3(.22,.50,1.),vec3(.62,.36,1.),sem.y)*.36+uFlash*.5;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: 'varying float a;varying vec2 q;varying vec3 c;void main(){gl_FragColor=vec4(c*a*(1.-abs(q.x)*2.)*(1.-q.y*q.y*4.),1.);}',
  }));
  chuva.frustumCulled = false; chuva.renderOrder = 8.5; chuva.visible = false; cena.add(chuva);
  // ---------- neve: flocos moles girando devagar em volta da câmera ----------
  const NF = maximo ? 1300 : 600, gn = new THREE.InstancedBufferGeometry(); gn.index = pl.index; gn.setAttribute('position', pl.attributes.position); gn.setAttribute('sem', new THREE.InstancedBufferAttribute(new Float32Array(NF * 3).map(() => rnd()), 3)); gn.instanceCount = 0;
  const tN = { value: 0 }, caixa = { value: new THREE.Vector4(0, 0, 0, 0) }, neve = new THREE.Mesh(gn, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, tN, caixa },
    vertexShader: /* glsl */`attribute vec3 sem;uniform float tN;uniform vec4 caixa;varying float a;varying vec2 q;void main(){vec3 S=vec3(30.,13.,30.);float ve=1.1+sem.x*1.1;vec3 o=mod(sem*S+vec3(-.9*tN+sin(tN*.8+sem.y*40.)*.7,-ve*tN,.5*tN+cos(tN*.7+sem.z*40.)*.7)-cameraPosition,S)-S*.5+cameraPosition;vec4 p=viewMatrix*vec4(o,1.);float z=-p.z;p.xy+=position.xy*(.035+.05*sem.y)*(1.+z*.03);q=position.xy*2.;a=smoothstep(.6,2.2,z)*(1.-smoothstep(10.,15.,z))*step(0.,o.y)*(.6+.4*sem.z);if(caixa.z>0.&&abs(o.x-caixa.x)<caixa.z&&abs(o.z-caixa.y)<caixa.w)a=0.;gl_Position=projectionMatrix*p;if(a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: 'varying float a;varying vec2 q;uniform vec3 uNevoa;void main(){float r=dot(q,q);gl_FragColor=vec4(vec3(.72,.78,1.)+uNevoa*.3,a*(1.-smoothstep(.15,1.,r)));}' }));
  neve.frustumCulled = false; neve.renderOrder = 8.4; neve.visible = false; cena.add(neve);
  // Cortina de chuva e spray do vento correndo rente à água: cartões largos e moles
  const NB = maximo ? 10 : 8, gb = new THREE.InstancedBufferGeometry(); gb.index = pl.index; gb.setAttribute('position', pl.attributes.position); gb.setAttribute('uv', pl.attributes.uv); gb.setAttribute('sem', new THREE.InstancedBufferAttribute(new Float32Array(NB * 3).map(() => rnd()), 3)); gb.instanceCount = NB;
  const spray = new THREE.Mesh(gb, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U },
    vertexShader: 'attribute vec3 sem;uniform float uTempo,uTemp;varying vec2 v;varying float a,s;void main(){vec2 S=vec2(150.);vec2 c=mod(sem.xy*S+vec2(-uTempo*9.,uTempo*3.)-cameraPosition.xz,S)-S*.5;float L=length(c);vec4 p=viewMatrix*vec4(c.x+cameraPosition.x,1.6+sem.z*2.4,c.y+cameraPosition.z,1.);p.xy+=position.xy*vec2(34.+sem.z*20.,5.+sem.z*5.);v=uv;s=sem.z;a=uTemp*smoothstep(14.,30.,-p.z)*(1.-smoothstep(52.,75.,L));gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec2 v;varying float a,s;uniform sampler2D uRuido;uniform float uTempo;uniform vec3 uNevoa,uFlash;void main(){vec2 q=v*2.-1.;float f=max(1.-q.x*q.x,0.)*max(1.-q.y*q.y,0.);float n=texture2D(uRuido,v*vec2(.7,.13)+vec2(s*7.+uTempo*.05,s*3.)).r;gl_FragColor=vec4(uNevoa*1.5+uFlash*.35,f*f*smoothstep(.34,.75,n)*a*.46);}',
  }));
  spray.frustumCulled = false; spray.renderOrder = 5.5; spray.visible = false; cena.add(spray);

  // ---------- raio: três desenhos prontos, em duas malhas que se revezam ----------
  const ALT = 210, faixas = [], A = [], B = [], C = [];
  const traco = (x, y, z, X, Y, Z, w, t) => { for (const [s, l] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]]) { A.push(x, y, z); B.push(X, Y, Z); C.push(s, l, w, t); } };
  // cada raio nasce de uma reta partida ao meio várias vezes: tronco cheio de quinas finas e galhos que nascem dele e morrem no ar
  const quebra = (p, q, n, f) => { let l = [p, q]; for (let k = 0; k < n; k++) { const o = [l[0]]; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * f * (.5 + .5 * Math.min(1, k / 4)); o.push([(a[0] + b[0]) / 2 + (rnd() - .5) * d, (a[1] + b[1]) / 2 + (rnd() - .5) * d * .35, (a[2] + b[2]) / 2 + (rnd() - .5) * d], b); } l = o; } return l; };
  for (let v = 0; v < 3; v++) {
    const ini = A.length / 3, risca = (l, w0, w1) => { for (let i = 1; i < l.length; i++) { const k = i / l.length; traco(...l[i - 1], ...l[i], w0 + (w1 - w0) * k, Math.max(0, l[i - 1][1]) / ALT); } };
    const tronco = quebra([(rnd() - .5) * 70, ALT, (rnd() - .5) * 70], [0, 0, 0], 7, .42); for (const q of tronco) q[1] = Math.max(0, q[1]); risca(tronco, .82, 1);
    for (let g = 0; g < 11; g++) { const i = 6 + (rnd() * 96 | 0), o = tronco[i], c = 14 + rnd() * 46 * (o[1] / ALT + .25), an = rnd() * 6.283, fim = [o[0] + Math.cos(an) * c * .75, Math.max(3, o[1] - c * (.5 + rnd() * .7)), o[2] + Math.sin(an) * c * .75], l = quebra(o, fim, 5, .46); risca(l, .42, .05); if (rnd() < .7) { const m = l[8 + (rnd() * 14 | 0)], c2 = c * .4, a2 = an + (rnd() < .5 ? 1 : -1); risca(quebra(m, [m[0] + Math.cos(a2) * c2, Math.max(2, m[1] - c2 * .8), m[2] + Math.sin(a2) * c2], 4, .46), .22, .03); } }
    faixas.push([ini, A.length / 3 - ini, tronco[0]]);
  }
  const at = { a: new THREE.Float32BufferAttribute(A, 3), b: new THREE.Float32BufferAttribute(B, 3), c: new THREE.Float32BufferAttribute(C, 4) };
  const raios = [0, 1].map(() => {
    const q = new THREE.BufferGeometry(); q.setAttribute('position', at.a); q.setAttribute('ate', at.b); q.setAttribute('ex', at.c); const uL = { value: new THREE.Vector2(0, 0) }, uC = { value: new THREE.Color(.10, .40, 2.3) }, uD = { value: 0 }; // uD: 1 = o da Marina, um fio grosso de névoa vermelha no lugar do risco branco
    const m = espelha(new THREE.Mesh(q, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uL, uC, uD },
      vertexShader: 'attribute vec3 ate;attribute vec4 ex;uniform vec2 uL;uniform float uD;varying float x,w,t;void main(){vec3 a=(modelMatrix*vec4(position,1.)).xyz,b=(modelMatrix*vec4(ate,1.)).xyz,p=mix(a,b,ex.x);vec3 d=normalize(b-a),l=normalize(cross(d,cameraPosition-p)+1e-5);float z=length(cameraPosition-p);x=ex.y;w=ex.z;t=ex.w;p+=l*ex.y*(.26+z*.0105)*(.30+.70*ex.z)*(1.+uD*2.1)+d*(ex.x*2.-1.)*(.02+z*.0006);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(1.-ex.w>uL.y)gl_Position=vec4(2.,2.,2.,1.);}',
      fragmentShader: 'varying float x,w,t;uniform vec2 uL;uniform vec3 uC;uniform float uD;void main(){float a=abs(x),b=1.-a;vec3 c=(vec3(2.2,2.7,3.6)+uC)*exp(-a*a*230.)+uC*1.5*exp(-a*a*30.)+uC*.42*b*b*b;if(uD>.5)c=vec3(3.2,.55,.50)*exp(-a*a*60.)*step(.3,w)+uC*.85*exp(-a*a*9.)+uC*.30*b*b;gl_FragColor=vec4(c*uL.x*(.18+.82*w),1.);}',
    }))); m.frustumCulled = false; m.renderOrder = 6.4; m.visible = false; cena.add(m); nitido(m, { corte: .5, forca: .6 }); return { m, uL, uC, uD, t: 9, x: 0, z: 0 };
  });
  let vez = 0; const p3 = new THREE.Vector3();
  return {
    malhas: [chuva, spray, neve, ...raios.map(r => r.m)],
    chove(k) { chuva.visible = k > .12; spray.visible = k > .3; g.instanceCount = Math.round(NG * Math.max(0, Math.min(1, (k - .1) / .9))); },
    raio(x, z, cor) {
      const r = raios[vez = 1 - vez], f = faixas[Math.random() * 3 | 0]; r.m.geometry.setDrawRange(f[0], f[1]); r.m.position.set(x, z < -146 ? -.2 : 0, z); r.m.rotation.y = Math.random() * 6.283; r.m.scale.set(1, 1, 1); if (cor?.isVector3) { /* cor aqui é o ponto do céu de onde ele sai */ const a = r.m.rotation.y, [tx, , tz] = f[2], k = .6; r.m.scale.set(k, cor.y / ALT, k); x = cor.x - (Math.cos(a) * tx + Math.sin(a) * tz) * k; z = cor.z - (Math.cos(a) * tz - Math.sin(a) * tx) * k; r.m.position.set(x, -.2, z); cor = null; } r.t = 0; r.uD.value = cor && cor[0] > 1.5 && cor[1] < .5 ? 1 : 0; if (cor) r.uC.value.setRGB(...cor); else r.uC.value.setRGB(.10, .40, 2.3); r.x = x; r.z = z; r.m.visible = true;
      p3.set(x, .5, z); if (!r.uD.value) solta('caco', p3, 16); solta(z < -146 ? 'respingo' : 'fumaca', p3, 14);
    },
    /** devolve a força do clarão do raio neste instante, já com a distância */
    /** k: quanta neve cai. O relógio dela é próprio, para poder ficar quase parada quando o Gabriel corre. */
    abrigo(x, z, w, d) { caixa.value.set(x, z, w, d); },
    neva(k) { neve.visible = k > .02; gn.instanceCount = Math.round(NF * Math.min(1, k)); }, tempoDaNeve(dt) { tN.value += dt; },
    anima(dt, camera) {
      let luz = 0; for (const r of raios) { if (!r.m.visible) continue; r.t += dt; const q = r.t, k = Math.min(1.15, Math.min(1, q / .035) * Math.exp(-q * 9) + (q > .15 ? .85 * Math.exp(-(q - .15) * 15) : 0) + (q > .30 ? .70 * Math.exp(-(q - .30) * 7) : 0)); /* o raio de verdade pisca: três descargas pelo mesmo caminho */ if (r.uD.value) { const s = Math.min(1, q / .10) * (q < .30 ? 1 : Math.exp(-(q - .30) * 4.5)); r.uL.value.set(s * 1.25, q / .14); if (q > 1.4) r.m.visible = false; luz = Math.max(luz, s * .16); continue; } r.uL.value.set(k * 1.5, q / .05); if (q > .95) r.m.visible = false; luz = Math.max(luz, k * (.45 + .55 * Math.exp(-Math.hypot(r.x - camera.position.x, r.z - camera.position.z) / 220))); }
      return luz;
    },
  };
}
/** Luz de cima para todos os materiais: fenda (violeta), raio e estalo (azul quase branco). */
export function luzDoCeu(racha, raio, estalo, verde = 0) {
  const f = U.uFlash.value.setRGB(.22 * raio + .24 * estalo, .32 * raio + .20 * estalo + .16 * verde, 1.05 * raio + 1.15 * estalo), d = U.uFendaDir.value;
  LUZF[0] = racha * .16 + f.r * .8; LUZF[1] = racha * .02 + f.g * .8; LUZF[2] = racha * .62 + f.b * .8; DIRF[0] = d.x * .8; DIRF[1] = .6; DIRF[2] = d.z * .8;
}
