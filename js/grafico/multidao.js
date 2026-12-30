// Modo Máximo: rua cheia. Gente na calçada e carros velhos no meio-fio, tudo instanciado: centenas de cópias em poucas chamadas de desenho.
// Quem anda é a placa de vídeo: cada pessoa dá a volta na quadra dela só com o relógio, e pula de lado se o carro chega perto.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, espelha, comMundo, sorteio } from './util.js';
import { criarCarro } from '../personagens.js';

const rnd = sorteio(909), entre = (a, b) => a + rnd() * (b - a), um = l => l[rnd() * l.length | 0];
const CAMISAS = ['#e8433f', '#f2b134', '#2f7fb5', '#38a169', '#f4f1ea', '#7b4fa3', '#ff7a59', '#1f2a44', '#e06aa0', '#4fc3c7', '#d8d2c4', '#c2185b'], CALCAS = ['#24324f', '#3a3a40', '#6b5a45', '#1d1f26', '#7a869a', '#8b6f4e'], PELES = ['#8d5a3b', '#b97c55', '#d9a27a', '#6b4229', '#c98c63', '#e6b896'];

// parte: 0 tronco, 1/2 perna, 3/4 braço, 5 cabeça, 6 cabelo
function pessoa(ela) {
  const l = [], poe = (g, parte, x, y, z, e = [1, 1, 1], tom = 0) => { g = g.index ? g.toNonIndexed() : g; g.scale(...e).translate(x, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count; g.setAttribute('parte', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? tom : parte), 2)); l.push(g); };
  const cap = (r, h) => new THREE.CapsuleGeometry(r, h, 1, 6), bola = r => new THREE.SphereGeometry(r, 7, 5);
  poe(cap(.155, .34), 0, 0, 1.17, 0, [ela ? 1 : 1.18, 1, .72]);
  if (ela) poe(new THREE.CylinderGeometry(.15, .27, .42, 7, 1, true), 0, 0, .84, 0, [1, 1, .8]); else poe(cap(.14, .08), 1, 0, .88, 0, [1.1, 1, .75], -1);
  for (const s of [-1, 1]) { const p = s < 0 ? 1 : 2, b = s < 0 ? 3 : 4; poe(cap(.075, .30), p, s * .085, .66, 0, [1, 1, 1], ela ? 1 : 0); poe(cap(.058, .30), p, s * .085, .28, .01, [1, 1, 1], ela ? 1 : 0); poe(cap(.05, .1), p, s * .085, .055, .05, [1, .6, 1.5].map((q, i) => i === 1 ? .55 : q), 2); poe(cap(.052, .20), b, s * .235, 1.27, 0); poe(cap(.042, .2), b, s * .245, .99, .02, [1, 1, 1], 1); }
  poe(cap(.05, .06), 5, 0, 1.46, 0); poe(bola(.108), 5, 0, 1.60, .01, [.92, 1.12, 1]);
  poe(bola(.118), 6, 0, 1.635, -.02, [.98, 1, 1]); if (ela) poe(cap(.085, .22), 6, 0, 1.47, -.085, [1.15, 1, .6]);
  return mergeGeometries(l);
}
const ANDA = /* glsl */`
attribute vec2 parte;attribute vec4 iA,iB;uniform float uTempo,uGente;uniform vec3 uCarro;
mat2 giraM(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
void anda(inout vec3 p,inout vec3 n){
  float r=iA.z,v=iB.x,s=mod(iA.w+v*uTempo,8.*r),lado=floor(s/(2.*r)),f=mod(s,2.*r)-r,para=step(abs(v),.01);
  float w=uTempo*abs(v)*4.4/iB.y+iB.z*40.,q=parte.x;
  if(q>.5&&q<2.5&&parte.y>-.5){mat2 m=giraM(sin(w+(q>1.5?3.1416:0.))*.52*(1.-para));p.yz=m*(p.yz-vec2(.86,0.))+vec2(.86,0.);n.yz=m*n.yz;}
  else if(q>2.5&&q<4.5){float a=sin(w+(q>3.5?0.:3.1416))*.45*(1.-para);if(para>.5&&q>3.5&&iB.z>.4)a=-1.15+sin(uTempo*1.7+iB.z*30.)*.08;mat2 m=giraM(a);p.yz=m*(p.yz-vec2(1.40,0.))+vec2(1.40,0.);n.yz=m*n.yz;}
  p.y+=abs(sin(w))*.035*(1.-para)+sin(uTempo*1.3+iB.z*20.)*.006*step(.9,p.y);p*=iB.y*step(iB.z,uGente);
  float ang=(lado+smoothstep(r-.7,r,f))*1.5708;vec2 c=lado<.5?vec2(f,-r):lado<1.5?vec2(r,f):lado<2.5?vec2(-f,r):vec2(-r,-f);
  vec2 d=vec2(cos(ang),sin(ang))*(v<0.?-1.:1.);if(para>.5){float g=iB.z*37.;d=vec2(cos(g),sin(g));}
  mat2 R=mat2(d.y,-d.x,d.x,d.y);p.xz=R*p.xz;n.xz=R*n.xz;c+=iA.xy;
  vec2 k=c-uCarro.xy;float dk=length(k),medo=1.-smoothstep(1.6,5.,dk);c+=k/max(dk,.01)*medo*medo*3.2;p.y+=sin(medo*3.1416)*.35*uCarro.z;
  p.xz+=c;p.y+=.06;}`;
export function criarMultidao(cena, mapa) {
  const un = { uTempo: U.uTempo, uGente: { value: 1 }, uCarro: { value: new THREE.Vector3(0, 0, 0) } }, grupo = [];
  const patch = depth => s => { Object.assign(s.uniforms, un, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (depth ? '' : 'attribute vec3 iC,iD,iE;varying vec3 vTom;') + ANDA);
    if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 nG=vec3(0.,1.,0.);anda(transformed,nG);');
    else { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 pG=position;vec3 objectNormal=normal;anda(pG,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=pG;float qP=parte.x;vTom=qP<.5?iC:qP<2.5?(parte.y>1.5?vec3(.05):parte.y>.5?iE:iD):qP<4.5?(parte.y>.5?iE:iC):qP<5.5?iE:mix(vec3(.018,.012,.01),vec3(.16,.08,.035),fract(iB.z*7.3)*step(.6,fract(iB.z*3.1)));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTom;').replace('#include <color_fragment>', 'diffuseColor.rgb=vTom;'); } };
  const quadras = [-120, -40, 40, 120].flatMap(x => [-80, 0, 80].map(z => [x, z]));
  // Uma malha por quadra: a câmera pula as quadras que não vê, e as longe não gastam sombra nem espelho
  const mats = new THREE.MeshStandardMaterial({ roughness: .78 }), matS = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); mats.onBeforeCompile = patch(false); mats.customProgramCacheKey = () => 'gente'; matS.onBeforeCompile = patch(true); matS.customProgramCacheKey = () => 'genteS';
  for (const ela of [false, true]) { const b = pessoa(ela), N = 18;
    for (const [x, z] of quadras) {
      const g = new THREE.InstancedBufferGeometry(); for (const k in b.attributes) g.setAttribute(k, b.attributes[k]); g.instanceCount = N;
      const A = [], B = [], C = [], D = [], E = [], c = new THREE.Color(), cor = (l, h) => { c.set(h); l.push(c.r, c.g, c.b); };
      for (let i = 0; i < N; i++) { const r = entre(28.9, 31.6), parado = rnd() < .22; A.push(x, z, r, rnd() * 8 * r); B.push(parado ? 0 : entre(.75, 1.5) * (rnd() < .5 ? -1 : 1), entre(.9, 1.06) * (ela ? .97 : 1.04), rnd(), 0); cor(C, um(CAMISAS)); cor(D, um(CALCAS)); cor(E, um(PELES)); }
      for (const [n, l, k] of [['iA', A, 4], ['iB', B, 4], ['iC', C, 3], ['iD', D, 3], ['iE', E, 3]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(l), k));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 1, z), 46); const m = new THREE.Mesh(g, mats); m.customDepthMaterial = matS; m.castShadow = m.receiveShadow = true; m.userData.q = [x, z]; cena.add(espelha(m)); grupo.push(m);
    } }

  // ---------- carros estacionados: mesma forma do trânsito, tinta comida de ferrugem, risco e poeira ----------
  const L = mapa.ESTACIONADOS.map((v, i) => ({ ...v, cor: i % 8 })), MAXV = Math.max(L.length, 1), partes = [], molde = criarCarro('sedan', '#ffffff'), T = new THREE.Object3D(), M = new THREE.Matrix4(), corI = new THREE.Color(); molde.grupo.updateMatrixWorld(true);
  const tinta = comMundo(new THREE.MeshStandardMaterial({ roughness: .36, metalness: .25, side: THREE.DoubleSide }), {
    cor: `{vec3 w=vMundo;float a=texture2D(uRuido,w.xy*.21+w.z*.13).r,b=texture2D(uRuido,w.zy*.83+w.x*.31).g,c2=texture2D(uRuido,(w.xz+w.y)*1.9).b;float baixo=1.-smoothstep(.3,.95,w.y);
      float fk=a*.40+b*.38+c2*.22+baixo*.10;ferr=smoothstep(.62,.655,fk);float borda=smoothstep(.605,.62,fk)*(1.-ferr);
      diffuseColor.rgb*=.82+.3*b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.6,.56),borda*.35);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.105,.03),vec3(.10,.04,.02),c2),ferr);
      risc=smoothstep(.70,.735,texture2D(uRuido,vec2(dot(w.xz,vec2(.21,.17))+w.y*.4,w.y*7.+w.x*1.3)).b)*(1.-ferr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7),risc*.6);
      float po=smoothstep(.45,1.,normalize(vNormal).y)*.0+baixo*.45;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.26,.19),po*(.4+.6*b));}`,
    cab: 'float ferr=0.,risc=0.;', rug: 'roughnessFactor=mix(roughnessFactor,.95,max(ferr,risc*.5));' });
  molde.grupo.traverse(q => { if (!q.isMesh) return; const pintada = q === molde.grupo.children[0], im = new THREE.InstancedMesh(q.geometry, pintada ? tinta : q.material, MAXV); im.count = 0; if (pintada) tinta.vertexColors = !!q.geometry.attributes.color;
    partes.push({ im, local: q.matrixWorld.clone(), pintada }); L.forEach((v, i) => { if (pintada) im.setColorAt(i, corI.set(['#d9d4c7', '#3c6e8f', '#c98a2b', '#8f2f2a', '#5f7f5a', '#e9e4d8', '#2f3440', '#b5651d'][i % 8])); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; cena.add(espelha(im)); });

  // ---------- garoa fina da noite ----------
  const NG = 900, gg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); gg.index = pl.index; gg.setAttribute('position', pl.attributes.position); gg.setAttribute('sem', new THREE.InstancedBufferAttribute(new Float32Array(NG * 3).map(() => rnd()), 3)); gg.instanceCount = NG;
  const garoa = new THREE.Mesh(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U },
    vertexShader: 'attribute vec3 sem;uniform float uTempo;varying float a;varying vec2 q;void main(){vec3 S=vec3(26.,11.,26.),o=sem*S+vec3(uTempo*.9,-uTempo*(8.5+sem.x*3.),uTempo*.3);o=mod(o-cameraPosition,S)-S*.5+cameraPosition;vec4 p=viewMatrix*vec4(o,1.);float d=-p.z;p.x+=position.x*.011+position.y*.03;p.y+=position.y*.42;a=smoothstep(1.2,3.5,d)*(1.-smoothstep(8.,13.,d));q=position.xy;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying float a;varying vec2 q;void main(){gl_FragColor=vec4(vec3(.62,.74,.9)*a*(1.-abs(q.x)*2.)*(1.-q.y*q.y*4.)*.20,1.);}' })); garoa.frustumCulled = false; garoa.renderOrder = 8; cena.add(garoa);
  // Só entram na conta os carros perto e à frente da câmera
  const CORES = ['#d9d4c7', '#3c6e8f', '#c98a2b', '#8f2f2a', '#5f7f5a', '#e9e4d8', '#2f3440', '#b5651d'].map(c => new THREE.Color(c)), fr = new THREE.Vector3(), ult = new THREE.Vector3(1e5, 0, 0); let prox = 0, t = 0;
  function escolhe(cam) {
    cam.getWorldDirection(fr); const P = cam.position, perto = L.map(v => { const dx = v.x - P.x, dz = v.z - P.z, d = Math.hypot(dx, dz); return { v, d, f: dx * fr.x + dz * fr.z }; }).filter(q => q.d < 85 && (q.f > -8 || q.d < 14)).sort((a, b) => a.d - b.d).slice(0, 14);
    perto.forEach(({ v }, i) => { T.position.set(v.x, 0, v.z); T.rotation.y = v.h; T.updateMatrix(); for (const q of partes) { q.im.setMatrixAt(i, M.multiplyMatrices(T.matrix, q.local)); if (q.pintada) q.im.setColorAt(i, CORES[v.cor]); } });
    for (const { im, pintada } of partes) { im.count = perto.length; im.visible = perto.length > 0; im.instanceMatrix.needsUpdate = true; if (pintada) im.instanceColor.needsUpdate = true; }
    for (const m of grupo) { const [x, z] = m.userData.q, d = Math.max(0, Math.max(Math.abs(P.x - x), Math.abs(P.z - z)) - 31); m.visible = d < 95; m.castShadow = d < 26; d < 34 ? m.layers.enable(1) : m.layers.disable(1); }
  }
  return {
    hora(h, noite) { un.uGente.value = { dia: 1, tarde: 1, noite: .8, madrugada: .3 }[h] ?? 1; garoa.visible = noite >= 1; },
    anima(foco, camera, dt, emCarro = 1) { un.uCarro.value.set(foco.x, foco.z, emCarro); t += dt; if (t > prox || ult.distanceToSquared(camera.position) > 60) { prox = t + .2; ult.copy(camera.position); escolhe(camera); } },
  };
}
