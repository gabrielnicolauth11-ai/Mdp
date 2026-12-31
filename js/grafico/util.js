// Base comum do gráfico: uniforms compartilhados, sorteio fixo e o "Obra", que junta milhares de peças em poucas malhas.
import * as THREE from 'three';

// Uniforms usados por vários shaders ao mesmo tempo (o mesmo objeto vai para todos).
export const U = {
  uTempo: { value: 0 },
  uNoite: { value: 0 },                          // força das luzes da cidade (0 dia .. 1 noite)
  uSolDir: { value: new THREE.Vector3(0, 1, 0) }, // direção do disco do sol ou da lua
  uSolCor: { value: new THREE.Color(1, 1, 1) },
  uRuido: { value: null }, uNeveT: { value: null }, // uNeveT = neve pronta: RG inclinação, B altura, A manchas
  uCeu: { value: null },
  uNevoa: { value: new THREE.Color() },
  uNevoaD: { value: 0.002 },
  uEspelho: { value: null }, uEspelhoB: { value: null }, uMatriz: { value: new THREE.Matrix4() }, uTem: { value: 0 }, // reflexo planar, usado pelo rio e pelo asfalto molhado
  uMolhado: { value: 0 },
  uNeve: { value: 0 },                           // 0 sem neve .. 1 cidade branca
  uBaixa: { value: 0 },                          // neblina rasteira
  uAltura: { value: 800 },                       // altura do alvo em px, para o tamanho dos pontos
  uTemp: { value: 0 },                           // tempestade 0..1
  uJet: { value: new THREE.Vector4(0, 0, 0, 1) }, uJetV: { value: 0 }, // quem corre na água (x, z, rumo) e a velocidade 0..1: esteira
  uRacha: { value: 0 }, uFendaDir: { value: new THREE.Vector3(0, .24, -.97) }, // fenda no céu: força e direção vista da câmera
  uFlash: { value: new THREE.Color(0, 0, 0) },   // clarão do raio e do estalo
  uApagao: { value: 0 },                         // 0 cidade acesa .. 1 toda apagada, de leste para oeste
  uLab: { value: new THREE.Color(0, 0, 0) },     // luz do laboratório do canal neste instante
};
export const LAB = new THREE.Vector3(-250, 3.4, -311);

// Clima para TODO material padrão, sem mexer em nenhum deles: os três vetores são os mesmos objetos em todos os programas.
// CLIMA tinge a luz do céu; LUZF/DIRF somam uma luz que vem de cima (fenda, raio, estalo). Parado, custa duas contas por ponto.
export const CLIMA = new Float32Array([1, 1, 1]), LUZF = new Float32Array(3), DIRF = new Float32Array([0, 1, 0]);
for (const n of ['standard', 'physical']) Object.assign(THREE.ShaderLib[n].uniforms, { uClima: { value: CLIMA }, uLuzF: { value: LUZF }, uDirF: { value: DIRF } });
THREE.ShaderChunk.envmap_physical_pars_fragment = 'uniform vec3 uClima,uLuzF,uDirF;\n' + THREE.ShaderChunk.envmap_physical_pars_fragment
  .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return (PI*envMapColor.rgb*uClima+uLuzF*(.4+.6*max(dot(worldNormal,uDirF),0.)))*envMapIntensity;')
  .replace('return envMapColor.rgb * envMapIntensity;', 'return (envMapColor.rgb*uClima+uLuzF*.35*pow(max(dot(reflectVec,uDirF),0.),6.))*envMapIntensity;');

// Apagão: cada quarteirão (80 m) tem a sua hora de cair. A mesma conta existe aqui em JS, para as lâmpadas de verdade.
export const GLSL_ACESO = /* glsl */`
uniform float uApagao;
float aceso(vec3 p){if(uApagao<=0.)return 1.;vec2 c=vec2(clamp(floor(p.x/80.),-4.,3.),floor((p.z+40.)/80.));float T=.90*(3.-c.x)/7.+.06*fract(sin(dot(c,vec2(12.98,78.23)))*437.5);return 1.-smoothstep(T,T+.03,uApagao);}`;
export function aceso(x, z) { const k = U.uApagao.value; if (k <= 0) return 1; const c = Math.max(-4, Math.min(3, Math.floor(x / 80))), d = Math.floor((z + 40) / 80), h = Math.sin(c * 12.98 + d * 78.23) * 437.5, T = .90 * (3 - c) / 7 + .06 * (h - Math.floor(h)); return 1 - THREE.MathUtils.smoothstep(k, T, T + .03); }
// Luz do laboratório que bate em barranco, folha e madeira
const GLSL_LAB = `uniform vec3 uLab;vec3 luzLab(vec3 p){vec3 q=p-vec3(${LAB.x.toFixed(1)},${LAB.y.toFixed(1)},${LAB.z.toFixed(1)});return uLab*exp(-dot(q,q)*.0042);}`;

// Alvo HDR de 4 bytes por ponto (R11F_G11F_B10F, sem alfa), metade da memória do RGBA16F. Se o aparelho não deixar desenhar nele, volta sozinho para o RGBA16F.
let leve = null;
export function hdrLeve(renderer) {
  if (!leve && !renderer) return { type: THREE.HalfFloatType };
  if (!leve) { leve = { type: THREE.HalfFloatType };
    try { const gl = renderer.getContext(), t = gl.createTexture(), f = gl.createFramebuffer(), tA = gl.getParameter(gl.TEXTURE_BINDING_2D), fA = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.getExtension('EXT_color_buffer_float'); while (gl.getError()) { /* limpa erros velhos */ if (gl.isContextLost()) break; }
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, 4, 4, 0, gl.RGB, gl.HALF_FLOAT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError(); gl.bindFramebuffer(gl.FRAMEBUFFER, fA); gl.bindTexture(gl.TEXTURE_2D, tA); gl.deleteFramebuffer(f); gl.deleteTexture(t);
      if (ok) leve = { type: THREE.HalfFloatType, format: 'RGB', internalFormat: 'R11F_G11F_B10F' }; } catch { /* fica no RGBA16F */ } }
  return leve;
}

/** Avisa a placa que a profundidade deste alvo não será lida depois: ela nem chega a ser copiada para a memória. */
const PROF = []; export function soltaProf(renderer, rt) { const gl = renderer.getContext(), era = renderer.getRenderTarget(); if (!rt || !gl.invalidateFramebuffer) return; PROF[0] = gl.DEPTH_ATTACHMENT; renderer.setRenderTarget(rt); gl.invalidateFramebuffer(gl.FRAMEBUFFER, PROF); renderer.setRenderTarget(era); }

export function sorteio(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export const ESPELHAVEL = 1; // camada que entra no reflexo do rio
export const espelha = o => { o.traverse(q => q.layers.enable(ESPELHAVEL)); return o; };

// Lê o céu assado: azimute em u, altura (raiz) em v.
export const GLSL_CEU = /* glsl */`
uniform sampler2D uCeu;
vec4 lerCeu(vec3 d){ float e=asin(clamp(d.y,0.,1.))/1.570796; return texture2D(uCeu, vec2(atan(d.z,d.x)/6.283185+.5, sqrt(e)*.996+.002)); }`;

const UM = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), corT = new THREE.Color();
const q = new THREE.Quaternion(), e = new THREE.Euler(), esc = new THREE.Vector3(), pos = new THREE.Vector3();
const cil = {};

export class Obra {
  constructor() { this.baldes = {}; this.base = new THREE.Matrix4(); }
  balde(n) { return this.baldes[n] || (this.baldes[n] = { p: [], n: [], u: [], c: [], d: [], i: [] }); }
  // Desenha dentro de um sistema local (posição + giro em Y)
  em(x, y, z, ry, fn) {
    const antes = this.base.clone();
    this.base.multiply(M.compose(pos.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), esc.set(1, 1, 1)));
    fn(); this.base.copy(antes);
  }
  poe(nome, geo, cor, m, uvE) {
    const b = this.balde(nome), P = geo.attributes.position, NN = geo.attributes.normal, T = geo.attributes.uv, k = b.p.length / 3;
    m = new THREE.Matrix4().multiplyMatrices(this.base, m); N.getNormalMatrix(m); corT.set(cor);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); b.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(NN, i).applyMatrix3(N).normalize(); b.n.push(v.x, v.y, v.z);
      const s = uvE ? uvE(i) : null; b.u.push(T.getX(i) * (s ? s[0] : 1), T.getY(i) * (s ? s[1] : 1));
      b.c.push(corT.r, corT.g, corT.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) b.i.push(k + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(k + i);
  }
  // x,z = centro; y = base. rx/ry/rz opcionais
  caixa(nome, cor, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const f = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    this.poe(nome, UM, cor, new THREE.Matrix4().compose(pos.set(x, y + h / 2, z), q.setFromEuler(e.set(rx, ry, rz)), esc.set(w, h, d)), i => f[i >> 2]);
  }
  cilindro(nome, cor, x, y, z, r0, r1, h, seg = 10, rx = 0, rz = 0) {
    const ch = [r0, r1, h, seg].join(); const g = cil[ch] || (cil[ch] = new THREE.CylinderGeometry(r1, r0, h, seg));
    this.poe(nome, g, cor, new THREE.Matrix4().compose(pos.set(x, y + h / 2, z), q.setFromEuler(e.set(rx, 0, rz)), esc.set(1, 1, 1)));
  }
  esfera(nome, cor, x, y, z, rx, ry = rx, rz = rx, seg = 12) {
    const g = cil['e' + seg] || (cil['e' + seg] = new THREE.SphereGeometry(1, seg < 8 ? 5 : seg, seg < 8 ? 3 : Math.max(6, seg * .7 | 0)));
    this.poe(nome, g, cor, new THREE.Matrix4().compose(pos.set(x, y, z), q.identity(), esc.set(rx, ry, rz)));
  }
  // Barra fina entre dois pontos
  barra(nome, cor, a, b, r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), L = dir.length();
    const g = cil.barra || (cil.barra = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true));
    this.poe(nome, g, cor, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()), new THREE.Vector3(r, L, r)));
  }
  // Quadrilátero a,b,c,d anti-horário a partir de baixo-esquerda. uv = [u0,v0,u1,v1]; dado = semente do prédio
  quad(nome, cor, a, b, c, d, uv = [0, 0, 1, 1], dado = null) {
    const B = this.balde(nome), k = B.p.length / 3; corT.set(cor);
    const pts = [a, b, c, d].map(t => new THREE.Vector3(...t).applyMatrix4(this.base));
    const n = pts[1].clone().sub(pts[0]).cross(pts[3].clone().sub(pts[0])).normalize();
    const uvs = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    pts.forEach((t, i) => { B.p.push(t.x, t.y, t.z); B.n.push(n.x, n.y, n.z); B.u.push(...uvs[i]); B.c.push(corT.r, corT.g, corT.b); if (dado !== null) B.d.push(dado); });
    B.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // Quadro virado para +Z local, centro x, base y
  quadro(nome, cor, x, y, z, w, h, uv) { this.quad(nome, cor, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], uv); }
  geometria(nome) {
    const b = this.baldes[nome]; if (!b) return null; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    if (b.d.length) g.setAttribute('dado', new THREE.Float32BufferAttribute(b.d, 1));
    g.setIndex(b.i); return g;
  }
}

// Corta uma malha grande em 3x3 pedaços que dividem os mesmos vértices, para a câmera e a sombra pularem o que não veem.
export function fatia(g, cx = [-60, 60], cz = [-62, 34]) {
  const P = g.attributes.position.array, I = g.index.array, idx = Array.from({ length: 9 }, () => []);
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, x = P[a], z = P[a + 2]; idx[(x < cx[0] ? 0 : x < cx[1] ? 1 : 2) + 3 * (z < cz[0] ? 0 : z < cz[1] ? 1 : 2)].push(I[i], I[i + 1], I[i + 2]); }
  return idx.map((ix, k) => {
    if (!ix.length) return null; const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(ix);
    const b = new THREE.Box3(), v = new THREE.Vector3(); for (const i of ix) b.expandByPoint(v.fromArray(P, i * 3)); q.boundingBox = b; q.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); q.norte = k < 3; return q;
  }).filter(Boolean);
}

// Sombra barata do que não se mexe: um molde só de posições, em ladrilhos grandes e sem as miudezas.
// Ele só fica visível enquanto o mapa de sombra é desenhado; as malhas de verdade param de projetar.
export function moldeSombra(renderer, cena, malhas, lado = 170, minimo = .09) {
  const T = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const m of malhas) { m.castShadow = false; const g = m.geometry, P = g.attributes.position, I = g.index.array; m.updateMatrixWorld();
    for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]); c.fromBufferAttribute(P, I[i + 2]); const k = Math.floor((a.x + b.x + c.x) / 3 / lado) + ',' + Math.floor((a.z + b.z + c.z) / 3 / lado); const v = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]; if (b.sub(a).cross(c.sub(a)).length() * .5 < minimo) continue; let l = T.get(k); if (!l) T.set(k, l = []); for (const q of v) l.push(q); } }
  const mat = new THREE.MeshBasicMaterial(), moldes = [...T.values()].map(l => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.visible = false; m.matrixAutoUpdate = false; cena.add(m); return m; });
  const S = renderer.shadowMap, antes = S.render; S.render = (...q) => { if (q[1] !== cena) return antes.apply(S, q); for (const m of moldes) m.visible = true; antes.apply(S, q); for (const m of moldes) m.visible = false; };
  return moldes;
}

// Neve: gruda no que olha pra cima, falha em manchas, e fica rala onde o pneu passa
const NEVE = /* glsl */`
if(uNeve>0.){float cimaN=abs(normalize(cross(dFdx(vMundo),dFdy(vMundo))).y);if(cimaN>.55){vec3 vN=cameraPosition-vMundo;float dN=length(vN);
  // relevo: a altura empurra a leitura na direção do olho (uma leitura a mais, e a neve ganha fundo)
  vec4 gN=texture2D(uNeveT,vMundo.xz*.027);vec2 pN=vMundo.xz*.16;float hN=texture2D(uNeveT,pN).b;pN+=vN.xz/max(abs(vN.y),dN*.3)*(hN-.55)*.026*(1.-smoothstep(9.,22.,dN));vec4 tN=texture2D(uNeveT,pN);
  float ex=abs(mod(vMundo.x+40.,80.)-40.),ez=abs(mod(vMundo.z+160.,80.)-40.),viaN=min(ex,ez),naP=1.-smoothstep(.1,.4,vMundo.y),pistaN=(1.-smoothstep(5.,7.2,viaN))*naP;
  float uT=abs(viaN-3.1),sulco=1.-smoothstep(.5,1.25,uT),trilhaN=pistaN*(sulco*.62+.14);
  float nv=uNeve*smoothstep(.55,.86,cimaN)*smoothstep(.0,.30,gN.a*.5+tN.b*.4+tN.a*.14-trilhaN*.5+.12);
  float beirada=sulco*(1.-sulco)*4.*pistaN;vec2 eixo=ex<ez?vec2(sign(mod(vMundo.x+40.,80.)-40.),0.):vec2(0.,sign(mod(vMundo.z+160.,80.)-40.));
  nvN=(tN.rg*2.-1.)*(1.-smoothstep(24.,60.,dN)*.7)*.62+(gN.rg*2.-1.)*.42+eixo*sign(viaN-3.1)*beirada*-.34;
  // o fundo do relevo guarda o azul do céu; a crista fica branca
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.50,.57,.92),vec3(.93,.95,1.),smoothstep(.18,.78,tN.b*.7+gN.b*.3))*(1.-.10*sulco*pistaN),nv*.95);nvG=nv;}}`;
// Relevo fofo e brilho de cristal
const NEVE_N = 'if(nvG>.05)normal=normalize(normal+(viewMatrix*vec4(nvN.x,0.,nvN.y,0.)).xyz*nvG);\n';
const NEVE_B = 'if(nvG>.05){float dB=length(cameraPosition-vMundo),lB=nvG*(1.-smoothstep(5.,17.,dB));if(lB>.01){vec2 cB=floor(vMundo.xz*46.);float hB=fract(sin(dot(cB,vec2(12.98,78.23)))*43758.5),oB=fract(hB*7.13+dot(normalize(cameraPosition-vMundo),vec3(3.1,5.7,4.3)));totalEmissiveRadiance+=vec3(.7,.82,1.)*step(.985,hB)*smoothstep(.86,1.,oB)*lB*1.5;}}\n';
// Escurece o pé de tudo (AO assado) e devolve a posição de mundo ao fragment shader.
export function comMundo(mat, { ao = 0, vert = '', cab = '', cor = '', emissao = '', rug = '', normal = '' , vcab = '', uniforms = {}, teto = 2.5 } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo;uniform float uTempo;${vcab}`)
      .replace('#include <project_vertex>', `${vert}\nvec4 mW=vec4(transformed,1.);
#ifdef USE_INSTANCING
mW=instanceMatrix*mW;
#endif
vMundo=(modelMatrix*mW).xyz;\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo;uniform float uTempo,uNoite;uniform sampler2D uRuido;uniform vec3 uSolDir,uSolCor;uniform float uNeve;uniform sampler2D uNeveT;float nvG=0.;vec2 nvN=vec2(0.);\n#define SO_DE_FRENTE\n${GLSL_ACESO}${GLSL_LAB}${cab}`)
      .replace('#include <color_fragment>', (cor.includes('SEMCOR') ? '' : '#include <color_fragment>\n') + cor + (ao ? `\ndiffuseColor.rgb*=mix(${(1 - ao).toFixed(2)},1.,smoothstep(-.1,3.2,vMundo.y));` : '') + (mat.isMeshStandardMaterial && !mat.transparent ? NEVE : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rug + (mat.isMeshStandardMaterial && !mat.transparent ? '\nroughnessFactor=mix(roughnessFactor,.82,nvG);' : ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal + (mat.isMeshStandardMaterial && !mat.transparent ? NEVE_N : ''))
      .replace('#include <aomap_fragment>', `reflectedLight.directSpecular/=1.+max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.b)/${teto.toFixed(2)};\n#include <aomap_fragment>`) // farol de frente não estoura no molhado
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emissao + (mat.isMeshStandardMaterial && !mat.transparent ? NEVE_B : ''));
  };
  const chave = [ao, vert, cab, cor, emissao, rug, normal, vcab, teto].join('|');
  mat.customProgramCacheKey = () => chave;
  return mat;
}
