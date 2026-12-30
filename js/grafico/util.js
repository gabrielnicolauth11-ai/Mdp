// Base comum do gráfico: uniforms compartilhados, sorteio fixo e o "Obra", que junta milhares de peças em poucas malhas.
import * as THREE from 'three';

// Uniforms usados por vários shaders ao mesmo tempo (o mesmo objeto vai para todos).
export const U = {
  uTempo: { value: 0 },
  uNoite: { value: 0 },                          // força das luzes da cidade (0 dia .. 1 noite)
  uSolDir: { value: new THREE.Vector3(0, 1, 0) }, // direção do disco do sol ou da lua
  uSolCor: { value: new THREE.Color(1, 1, 1) },
  uRuido: { value: null },
  uCeu: { value: null },
  uNevoa: { value: new THREE.Color() },
  uNevoaD: { value: 0.002 },
  uEspelho: { value: null }, uEspelhoB: { value: null }, uMatriz: { value: new THREE.Matrix4() }, uTem: { value: 0 }, // reflexo planar, usado pelo rio e pelo asfalto molhado
  uMolhado: { value: 0 },
  uBaixa: { value: 0 },                          // neblina rasteira
  uAltura: { value: 800 },                       // altura do alvo em px, para o tamanho dos pontos
};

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
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo;uniform float uTempo,uNoite;uniform sampler2D uRuido;uniform vec3 uSolDir,uSolCor;${cab}`)
      .replace('#include <color_fragment>', (cor.includes('SEMCOR') ? '' : '#include <color_fragment>\n') + cor + (ao ? `\ndiffuseColor.rgb*=mix(${(1 - ao).toFixed(2)},1.,smoothstep(-.1,3.2,vMundo.y));` : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rug)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <aomap_fragment>', `reflectedLight.directSpecular/=1.+max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.b)/${teto.toFixed(2)};\n#include <aomap_fragment>`) // farol de frente não estoura no molhado
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emissao);
  };
  const chave = [ao, vert, cab, cor, emissao, rug, normal, vcab, teto].join('|');
  mat.customProgramCacheKey = () => chave;
  return mat;
}
