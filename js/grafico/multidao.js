// Modo Máximo: rua cheia. Gente na calçada e carros velhos no meio-fio, tudo instanciado: centenas de cópias em poucas chamadas de desenho.
// Quem anda é a placa de vídeo: cada pessoa dá a volta na quadra dela só com o relógio, e pula de lado se o carro chega perto.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, comMundo, sorteio } from './util.js';
import { criarCarro } from '../personagens.js';
import { Copias, versoes, registra, testes, sobe } from './visivel.js';

const rnd = sorteio(909), entre = (a, b) => a + rnd() * (b - a), um = l => l[rnd() * l.length | 0];
const CAMISAS = ['#e8433f', '#f2b134', '#2f7fb5', '#38a169', '#f4f1ea', '#7b4fa3', '#ff7a59', '#1f2a44', '#e06aa0', '#4fc3c7', '#d8d2c4', '#c2185b'], CALCAS = ['#24324f', '#3a3a40', '#6b5a45', '#1d1f26', '#7a869a', '#8b6f4e'], PELES = ['#8d5a3b', '#b97c55', '#d9a27a', '#6b4229', '#c98c63', '#e6b896'];

// parte: 0 tronco, 1/2 perna, 3/4 braço, 5 cabeça, 6 cabelo
function pessoa(ela) {
  const l = [], poe = (g, parte, x, y, z, e = [1, 1, 1], tom = 0) => { g = g.index ? g.toNonIndexed() : g; g.scale(...e).translate(x, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count; g.setAttribute('parte', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? tom : parte), 2)); l.push(g); };
  const cap = (r, h) => new THREE.CapsuleGeometry(r, h, 1, 5), bola = r => new THREE.SphereGeometry(r, 6, 4);
  poe(cap(.155, .34), 0, 0, 1.17, 0, [ela ? 1 : 1.18, 1, .72]);
  if (ela) poe(new THREE.CylinderGeometry(.15, .27, .42, 7, 1, true), 0, 0, .84, 0, [1, 1, .8]); else poe(cap(.14, .08), 1, 0, .88, 0, [1.1, 1, .75], -1);
  for (const s of [-1, 1]) { const p = s < 0 ? 1 : 2, b = s < 0 ? 3 : 4; poe(cap(.075, .30), p, s * .085, .66, 0, [1, 1, 1], ela ? 1 : 0); poe(cap(.058, .30), p, s * .085, .28, .01, [1, 1, 1], ela ? 1 : 0); poe(cap(.05, .1), p, s * .085, .055, .05, [1, .6, 1.5].map((q, i) => i === 1 ? .55 : q), 2); poe(cap(.052, .20), b, s * .235, 1.27, 0); poe(cap(.042, .2), b, s * .245, .99, .02, [1, 1, 1], 1); }
  poe(cap(.05, .06), 5, 0, 1.46, 0);
  // cabeça: crânio, maxilar e queixo; nariz, orelha, olho, sobrancelha e boca
  { const g = new THREE.SphereGeometry(1, 12, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const fr = z > 0 ? 1 : 0, baixo = Math.max(0, -y), larg = 1 - .42 * baixo ** 1.6 - .05 * (y > .4 ? y - .4 : 0); x = Math.sign(x) * Math.abs(x) ** (fr ? .84 : 1) * .082 * larg; z = fr ? z ** .72 * .094 * (1 - .10 * baixo) + baixo ** 3 * .016 - .010 * Math.exp(-(((y - .02) / .16) ** 2)) * Math.exp(-(((Math.abs(x) - .033) / .016) ** 2)) : z * .100 * (1 - .45 * baixo); p.setXYZ(i, x, y * .128, z); } g.computeVertexNormals(); poe(g, 5, 0, 1.600, .004); }
  { const n = new THREE.ConeGeometry(.0165, .046, 5); n.rotateX(-.30); poe(n, 5, 0, 1.588, .0955, [1, 1, 1]); }
  for (const s of [-1, 1]) { poe(new THREE.SphereGeometry(.020, 5, 4), 5, s * .083, 1.590, -.006, [.45, 1.25, .8]); poe(new THREE.SphereGeometry(.0105, 6, 4), 6, s * .0325, 1.604, .0850, [1.25, .85, .5], 2); poe(new THREE.BoxGeometry(.028, .0062, .006), 6, s * .033, 1.628, .0895, [1, 1, 1], 1); }
  poe(new THREE.BoxGeometry(.034, .0080, .006), 5, 0, 1.535, .0868, [1, 1, 1], 1);
  { const g = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, 1.95), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), lin = z > .15 ? .60 : z > -.2 ? .12 : -.36; p.setXYZ(i, x * (ela ? .097 : .091), Math.max(y, lin) * (y > .8 ? .152 : .146), z * (z > 0 ? .097 : .112)); } g.computeVertexNormals(); poe(g, 6, 0, 1.606, -.003); }
  if (ela) { const g = new THREE.CylinderGeometry(.092, .112, .27, 9, 2, true, Math.PI * .42, Math.PI * 1.16); poe(g, 6, 0, 1.500, -.004, [1, 1, .92]); }
  return mergeGeometries(l);
}
// A mesma pessoa com um quarto dos triângulos: para longe, para a sombra e para o espelho. Mesmas medidas, menos lados.
function pessoaSimples(ela) {
  const l = [], poe = (g, parte, x, y, z, e = [1, 1, 1], tom = 0) => { g = g.toNonIndexed(); g.scale(...e).translate(x, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count; g.setAttribute('parte', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2 ? tom : parte), 2)); l.push(g); };
  const tubo = (r, h, n = 4, tampa = false) => new THREE.CylinderGeometry(r * 1.05, r * 1.05, h + r * 1.5, n, 1, !tampa), bola = r => new THREE.SphereGeometry(r * 1.04, 5, 3);
  poe(new THREE.CapsuleGeometry(.158, .34, 1, 5), 0, 0, 1.17, 0, [ela ? 1 : 1.18, 1, .72]);
  if (ela) poe(new THREE.CylinderGeometry(.15, .275, .42, 5, 1, true), 0, 0, .84, 0, [1, 1, .8]); else poe(tubo(.14, .08, 5), 1, 0, .88, 0, [1.1, 1, .75], -1);
  for (const s of [-1, 1]) { const p = s < 0 ? 1 : 2, b = s < 0 ? 3 : 4; poe(tubo(.075, .30), p, s * .085, .66, 0, [1, 1, 1], ela ? 1 : 0); poe(tubo(.058, .30), p, s * .085, .28, .01, [1, 1, 1], ela ? 1 : 0); poe(tubo(.05, .1, 4, true), p, s * .085, .055, .05, [1, .55, 1.5], 2); poe(tubo(.052, .20), b, s * .235, 1.27, 0); poe(tubo(.042, .2), b, s * .245, .99, .02, [1, 1, 1], 1); }
  poe(tubo(.05, .06), 5, 0, 1.46, 0); poe(bola(.108), 5, 0, 1.60, .01, [.92, 1.12, 1]);
  poe(bola(.118), 6, 0, 1.635, -.02, [.98, 1, 1]); if (ela) poe(tubo(.085, .22, 4, true), 6, 0, 1.47, -.085, [1.15, 1, .6]);
  return mergeGeometries(l);
}
// Passada de gente: o tanto que a perna anda é exatamente o tanto que o corpo avança, então o pé não escorrega.
const ANDA = /* glsl */`
attribute vec2 parte;attribute vec4 iA,iB;uniform float uTempoG,uGente;uniform vec3 uCarro;
mat2 giraM(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
void anda(inout vec3 p,inout vec3 n){
  float r=iA.z,v=iB.x,fi=iB.z*40.,tt=uTempoG+.9*sin(uTempoG*.31+fi),av=abs(v),para=step(av,.01),mov=1.-para;
  float s=mod(iA.w+v*tt,8.*r),lado=floor(s/(2.*r)),f=mod(s,2.*r)-r,q=parte.x;
  float am=.24+.16*av,passada=3.44*sin(am),w=av*tt*6.2832/passada+fi,sw=sin(w);
  if(q>.5&&q<2.5&&parte.y>-.5){ // perna: joelho dobra quando o pé está no ar
    float fa=w+(q>1.5?3.1416:0.),dobra=(max(0.,-cos(fa))*.95*smoothstep(.2,1.2,av)+.06)*mov,kj=smoothstep(.54,.40,p.y);mat2 j=giraM(-dobra*kj);p.yz=j*(p.yz-vec2(.47,0.))+vec2(.47,0.);n.yz=j*n.yz;
    mat2 m=giraM(-(sin(fa)*am-.05)*mov);p.yz=m*(p.yz-vec2(.86,0.))+vec2(.86,0.);n.yz=m*n.yz;}
  else if(q>2.5&&q<4.5){ // braço contrário à perna, cotovelo meio dobrado
    float a=-sin(w+(q>3.5?0.:3.1416))*am*.85*mov,co=(.32+.22*av)*mov+.12;if(para>.5&&q>3.5&&iB.z>.4){a=.55+sin(uTempoG*.9+fi)*.05;co=1.65;}
    float kc=smoothstep(1.16,1.06,p.y);mat2 c2=giraM(co*kc);p.yz=c2*(p.yz-vec2(1.12,0.))+vec2(1.12,0.);n.yz=c2*n.yz;mat2 m=giraM(a);p.yz=m*(p.yz-vec2(1.40,0.))+vec2(1.40,0.);n.yz=m*n.yz;}
  float alto=smoothstep(.85,1.4,p.y);float tor=sw*.10*mov*alto+sin(uTempoG*.5+fi)*.06*para*alto;mat2 T2=giraM(tor);p.xz=T2*p.xz;n.xz=T2*n.xz; // ombro gira contra o quadril
  if(q>4.5){float olha=sin(uTempoG*.37+fi)*.45*smoothstep(.2,.8,sin(uTempoG*.23+fi*2.));mat2 H=giraM(olha);p.xz=H*p.xz;n.xz=H*n.xz;}
  p.x+=(cos(w)*.018*mov+sin(uTempoG*.7+fi)*.02*para)*smoothstep(.3,1.,p.y);p.z+=(p.y-.86)*.05*av*step(.86,p.y);
  p.y-=(1.-cos(am*sw))*.80*mov;p.y+=sin(uTempoG*1.3+fi)*.004*alto;p*=iB.y*step(iB.z,uGente);
  // volta na quadra com esquina redonda
  const float R=2.4;float dir=v<0.?-1.:1.,teta=0.;vec2 c=vec2(f,-r);if(f>r-R){float t=(f-r+R)/(2.*R);teta=t*1.5708;c=vec2(r-R,-r+R)+R*vec2(sin(teta),-cos(teta));}else if(f<R-r){float t=(f+r)/(2.*R)+.5;teta=t*1.5708-1.5708;c=vec2(-r+R,-r+R)+R*vec2(sin(teta),-cos(teta));}
  float gl=lado*1.5708,cg=cos(gl),sg=sin(gl);c=vec2(c.x*cg-c.y*sg,c.x*sg+c.y*cg);float ang=gl+teta;
  vec2 d=vec2(cos(ang),sin(ang))*dir;if(para>.5){float g=iB.z*37.;d=vec2(cos(g),sin(g));}
  c+=iA.xy;vec2 k=c-uCarro.xy;float dk=length(k),lon=mix(1.5,5.,uCarro.z),medo=1.-smoothstep(mix(.5,1.6,uCarro.z),lon,dk);
  if(medo>0.){vec2 o=k/max(dk,.01);c+=o*medo*medo*mix(.75,3.2,uCarro.z);p.y+=sin(medo*3.1416)*.35*uCarro.z;}
  mat2 G2=mat2(d.y,-d.x,d.x,d.y);p.xz=G2*p.xz;n.xz=G2*n.xz;p.xz+=c;p.y+=.06;}`;
export function criarMultidao(cena, mapa) {
  const un = { uTempoG: { value: 0 }, uGente: { value: 1 }, uCarro: { value: new THREE.Vector3(0, 0, 0) } };
  const patch = depth => s => { Object.assign(s.uniforms, un, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (depth ? '' : 'attribute vec3 iC,iD,iE;varying vec3 vTom;') + ANDA);
    if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 nG=vec3(0.,1.,0.);anda(transformed,nG);');
    else { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 pG=position;vec3 objectNormal=normal;anda(pG,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=pG;float qP=parte.x;vTom=qP<.5?iC:qP<2.5?(parte.y>1.5?vec3(.05):parte.y>.5?iE:iD):qP<4.5?(parte.y>.5?iE:iC):qP<5.5?(parte.y>.5?iE*vec3(.62,.38,.38):iE):parte.y>1.5?vec3(.012,.009,.008):mix(vec3(.018,.012,.01),vec3(.20,.10,.04),fract(iB.z*7.3)*step(.45,fract(iB.z*3.1)));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTom;').replace('#include <color_fragment>', 'diffuseColor.rgb=vTom;'); } };
  const quadras = [-120, -40, 40, 120].flatMap(x => [-80, 0, 80].map(z => [x, z]));
  const mats = new THREE.MeshStandardMaterial({ roughness: .78, side: THREE.DoubleSide }), matS = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); mats.onBeforeCompile = patch(false); mats.customProgramCacheKey = () => 'gente'; matS.onBeforeCompile = patch(true); matS.customProgramCacheKey = () => 'genteS';
  // Todos os dados ficam aqui; a cada passe a CPU acha onde cada um está (mesma conta do shader) e manda só quem aparece.
  const PORQ = 18, CAMPOS = 17, turmas = [], perto2 = 26; let visivel = true;
  for (const ela of [false, true]) {
    const N = PORQ * quadras.length, F = new Float32Array(N * CAMPOS), c = new THREE.Color(), cor = (k, h) => { c.set(h); F[k] = c.r; F[k + 1] = c.g; F[k + 2] = c.b; }; let k = 0;
    for (const [x, z] of quadras) for (let i = 0; i < PORQ; i++, k += CAMPOS) { const parado = rnd() < .22, vai = rnd() < .5 ? -1 : 1, r = parado ? entre(28, 28.6) : vai > 0 ? entre(29.4, 30.2) : entre(30.8, 31.7); // cada sentido na sua mão, ninguém atravessa ninguém
      F[k] = x; F[k + 1] = z; F[k + 2] = r; F[k + 3] = rnd() * 8 * r; F[k + 4] = parado ? 0 : entre(.85, 1.45) * vai; F[k + 5] = entre(.9, 1.06) * (ela ? .97 : 1.04); F[k + 6] = rnd(); cor(k + 8, um(CAMISAS)); cor(k + 11, um(CALCAS)); cor(k + 14, um(PELES)); }
    const cria = (b, liga) => { const g = new THREE.InstancedBufferGeometry(), A = new THREE.InstancedInterleavedBuffer(new Float32Array(N * CAMPOS), CAMPOS).setUsage(THREE.DynamicDrawUsage); for (const n in b.attributes) g.setAttribute(n, b.attributes[n]); let o = 0; for (const [n, q] of [['iA', 4], ['iB', 4], ['iC', 3], ['iD', 3], ['iE', 3]]) { g.setAttribute(n, new THREE.InterleavedBufferAttribute(A, q, o)); o += q; }
      g.instanceCount = 0; const m = new THREE.Mesh(g, mats); m.customDepthMaterial = matS; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.visible = false; liga?.(m); cena.add(m); return { m, g, A, f: { start: 0, count: 0 }, n: 0 }; };
    const cheia = pessoa(ela), leve = pessoaSimples(ela); turmas.push({ N, F, nivel: new Uint8Array(N), perto: cria(cheia), longe: cria(leve), esp: cria(leve, m => m.layers.set(1)), som: cria(leve, m => { m.castShadow = true; }), som2: cria(leve, m => { m.castShadow = true; }) });
  }
  const guarda = (d, F, k, tam) => { const V = d.A.array, o = d.n++ * CAMPOS; for (let i = 0; i < CAMPOS; i++) V[o + i] = F[k + i]; V[o + 5] *= tam; }, manda = d => { d.g.instanceCount = d.n; d.m.visible = d.n > 0; if (d.n) sobe(d.A, d.f, d.n * CAMPOS); };
  function gentePasse(modo) {
    const [X, Z] = testes.olho(), tg = un.uTempoG.value, tudo = !testes.ligado || !testes.simples, cx = un.uCarro.value.x, cz = un.uCarro.value.y, G = un.uGente.value;
    for (const T of turmas) { const { F, N, nivel, perto, longe, esp } = T, som = modo === 3 ? T.som2 : T.som; if (modo < 2) perto.m.visible = longe.m.visible = esp.m.visible = false; else T.som.m.visible = T.som2.m.visible = false; if (!visivel) continue; perto.n = longe.n = esp.n = som.n = 0;
      for (let i = 0, k = 0; i < N; i++, k += CAMPOS) { if (F[k + 6] > G) continue; const r = F[k + 2], v = F[k + 4]; const t = tg + .9 * Math.sin(tg * .31 + F[k + 6] * 40); let s = (F[k + 3] + v * t) % (8 * r); if (s < 0) s += 8 * r; const l = Math.floor(s / (2 * r)), f = s - l * 2 * r - r; let x = F[k] + (l === 0 ? f : l === 1 ? r : l === 2 ? -f : -r), z = F[k + 1] + (l === 0 ? -r : l === 1 ? f : l === 2 ? r : -f);
        const d = Math.hypot(x - X, z - Z), lim = i % PORQ < 9 ? 120 : 64, tam = Math.min(1, (lim - d) / 6); if (tam <= 0) continue; // quem está longe demais encolhe até sumir, um de cada vez
        const e = Math.abs(x - cx) + Math.abs(z - cz) < 9 ? 3.9 : 1.5; if (!(modo > 1 ? testes.projeta : testes.ve)(x - e, 0, z - e, x + e, 2.4, z + e)) continue;
        if (modo === 1) { if (d < 62) guarda(esp, F, k, tam); } else if (modo > 1) { if (d < 62) guarda(som, F, k, tam); } else { if (nivel[i] ? d < perto2 - 2 : d > perto2 + 2) nivel[i] ^= 1; guarda(nivel[i] && !tudo ? longe : perto, F, k, tam); } }
      if (modo === 0) { manda(perto); manda(longe); } else manda(modo === 1 ? esp : som); }
  }
  registra({ passe: gentePasse, semSombra() { for (const T of turmas) T.som.m.visible = T.som2.m.visible = false; } });

  // ---------- carros estacionados: mesma forma do trânsito, tinta comida de ferrugem, risco e poeira ----------
  const L = mapa.ESTACIONADOS.map((v, i) => ({ ...v, cor: i % 8 })), partes = [], molde = criarCarro('sedan', '#ffffff'), T = new THREE.Object3D(); molde.grupo.updateMatrixWorld(true);
  const tinta = comMundo(new THREE.MeshStandardMaterial({ roughness: .36, metalness: .25, side: THREE.DoubleSide }), {
    cor: `{vec3 w=vMundo;float a=texture2D(uRuido,w.xy*.21+w.z*.13).r,b=texture2D(uRuido,w.zy*.83+w.x*.31).g,c2=texture2D(uRuido,(w.xz+w.y)*1.9).b;float baixo=1.-smoothstep(.3,.95,w.y);
      float fk=a*.40+b*.38+c2*.22+baixo*.10;ferr=smoothstep(.62,.655,fk);float borda=smoothstep(.605,.62,fk)*(1.-ferr);
      diffuseColor.rgb*=.82+.3*b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.6,.56),borda*.35);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.105,.03),vec3(.10,.04,.02),c2),ferr);
      risc=smoothstep(.70,.735,texture2D(uRuido,vec2(dot(w.xz,vec2(.21,.17))+w.y*.4,w.y*7.+w.x*1.3)).b)*(1.-ferr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7),risc*.6);
      float po=smoothstep(.45,1.,normalize(vNormal).y)*.0+baixo*.45;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.26,.19),po*(.4+.6*b));}`,
    cab: 'float ferr=0.,risc=0.;', rug: 'roughnessFactor=mix(roughnessFactor,.95,max(ferr,risc*.5));' });
  const CORES = ['#d9d4c7', '#3c6e8f', '#c98a2b', '#8f2f2a', '#5f7f5a', '#e9e4d8', '#2f3440', '#b5651d'].map(c => new THREE.Color(c));
  molde.grupo.traverse(q => { if (!q.isMesh) return; const pintada = q === molde.grupo.children[0]; if (pintada) tinta.vertexColors = !!q.geometry.attributes.color; const w = versoes(q.geometry, .10); partes.push({ geo: w.perto, simples: w.longe, sombra: w.sombra, mat: pintada ? tinta : q.material, local: q.matrixWorld.clone(), pintada }); });
  // sombra do carro parado: uma forma só, sem cor
  const gs = mergeGeometries((partes.some(p => p.sombra) ? partes.filter(p => p.sombra) : partes).map(p => { const o = p.sombra || p.simples || p.geo, g = new THREE.BufferGeometry(); g.setAttribute('position', o.attributes.position.clone()); g.setIndex(o.index ? [...o.index.array] : [...Array(o.attributes.position.count).keys()]); return g.applyMatrix4(p.local); }));
  const frota = new Copias(cena, partes, L.map(v => { T.position.set(v.x, 0, v.z); T.rotation.y = v.h; T.updateMatrix(); return { m: T.matrix.clone(), cor: CORES[v.cor], c: new THREE.Box3(new THREE.Vector3(v.x - 2.3, 0, v.z - 2.3), new THREE.Vector3(v.x + 2.3, 1.6, v.z + 2.3)) }; }), { longe: 30, limite: 90, geoSombra: gs, matSombra: new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), espelho: true });

  // ---------- garoa fina da noite ----------
  const NG = 900, gg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); gg.index = pl.index; gg.setAttribute('position', pl.attributes.position); gg.setAttribute('sem', new THREE.InstancedBufferAttribute(new Float32Array(NG * 3).map(() => rnd()), 3)); gg.instanceCount = NG;
  const garoa = new THREE.Mesh(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U },
    vertexShader: 'attribute vec3 sem;uniform float uTempo;varying float a;varying vec2 q;void main(){vec3 S=vec3(26.,11.,26.),o=sem*S+vec3(uTempo*.9,-uTempo*(8.5+sem.x*3.),uTempo*.3);o=mod(o-cameraPosition,S)-S*.5+cameraPosition;vec4 p=viewMatrix*vec4(o,1.);float d=-p.z;p.x+=position.x*.011+position.y*.03;p.y+=position.y*.42;a=smoothstep(1.2,3.5,d)*(1.-smoothstep(8.,13.,d));q=position.xy;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying float a;varying vec2 q;void main(){gl_FragColor=vec4(vec3(.62,.74,.9)*a*(1.-abs(q.x)*2.)*(1.-q.y*q.y*4.)*.20,1.);}' })); garoa.frustumCulled = false; garoa.renderOrder = 8; cena.add(garoa);
  return {
    mostra(v) { visivel = frota.visible = v; }, povo(v) { visivel = v; },
    hora(h, noite) { un.uGente.value = { dia: 1, tarde: 1, noite: .8, madrugada: .3 }[h] ?? 1; garoa.visible = noite >= 1; },
    anima(foco, camera, dt, emCarro = 1, ritmo = 1) { un.uTempoG.value += dt * ritmo; un.uCarro.value.set(foco.x, foco.z, emCarro); },
  };
}
