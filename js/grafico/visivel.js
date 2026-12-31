// O que a câmera não vê, não se desenha. Três cortes, todos feitos na CPU e refeitos em cada passe (câmera, espelho, cada sombra):
//  1. Frustum: caixa justa por prédio ou pedaço de rua, não pela malha inteira.
//  2. Oclusão: os prédios viram um "horizonte" em volta da câmera (uma coluna a cada meio grau). O que cabe todo atrás dele some.
//     Só some o que está coberto em TODAS as colunas que ocupa; na dúvida, desenha.
//  3. Distância: malhas simples para longe, sombra e espelho, com folga entre ligar e desligar para não piscar.
import * as THREE from 'three';
import { ESPELHAVEL, soltaProf } from './util.js';

// ---------- horizonte ----------
const NC = 720, PASSO = Math.PI * 2 / NC, KO = 10, COS = new Float64Array(NC + 1), SEN = new Float64Array(NC + 1);
for (let i = 0; i <= NC; i++) { COS[i] = Math.cos(i * PASSO) || 1e-12; SEN[i] = Math.sin(i * PASSO) || 1e-12; if (Math.abs(COS[i]) < 1e-9) COS[i] = 1e-9; if (Math.abs(SEN[i]) < 1e-9) SEN[i] = 1e-9; }
const mD = new Float32Array(NC * KO), mS = new Float32Array(NC * KO), mN = new Uint8Array(NC);
const tampas = []; // {x0,x1,z0,z1,h}: volumes maciços, do chão até h
const planos = new Float64Array(16), PV = new THREE.Matrix4(), FR = new THREE.Frustum(), dirv = new THREE.Vector3();
let cx = 0, cy = 0, cz = 0, colA = 0, colN = NC, ligado = true, comSimples = true, ang0 = 0, ang1 = 0;

// Faixa de ângulos que um retângulo ocupa visto do ponto (fora dele)
function faixa(x0, x1, z0, z1) {
  const m = Math.atan2((z0 + z1) / 2 - cz, (x0 + x1) / 2 - cx); let a = 0, b = 0;
  for (let i = 0; i < 4; i++) { let d = Math.atan2((i & 2 ? z1 : z0) - cz, (i & 1 ? x1 : x0) - cx) - m; if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; if (d < a) a = d; if (d > b) b = d; }
  ang0 = m + a; ang1 = m + b;
}
const naJanela = k => { let d = k - colA; d -= Math.floor(d / NC) * NC; return d < colN; };

/** Prepara os cortes para uma câmera. */
function mira(cam) {
  const P = cam.position; cx = P.x; cy = P.y; cz = P.z; PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PV);
  for (let i = 0; i < 4; i++) { const p = FR.planes[i]; planos[i * 4] = p.normal.x; planos[i * 4 + 1] = p.normal.y; planos[i * 4 + 2] = p.normal.z; planos[i * 4 + 3] = p.constant; }
  // colunas que aparecem na tela (câmera muito inclinada: todas)
  const e = cam.matrixWorld.elements, pj = cam.projectionMatrix.elements, meio = Math.atan2(-e[10], -e[8]); let a = 0, b = 0, ingreme = false;
  for (let i = 0; i < 4; i++) { const vx = ((i & 1 ? 1 : -1) + pj[8]) / pj[0], vy = ((i & 2 ? 1 : -1) + pj[9]) / pj[5]; dirv.set(e[0] * vx + e[4] * vy - e[8], e[1] * vx + e[5] * vy - e[9], e[2] * vx + e[6] * vy - e[10]).normalize(); if (Math.abs(dirv.y) > .8) ingreme = true; let d = Math.atan2(dirv.z, dirv.x) - meio; if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; if (d < a) a = d; if (d > b) b = d; }
  if (Math.abs(e[9]) > .6) ingreme = true;
  if (ingreme) { colA = 0; colN = NC; } else { colA = Math.floor((meio + a) / PASSO) - 2; colN = Math.min(NC, Math.ceil((meio + b) / PASSO) + 3 - colA); }
  mN.fill(0); if (!ligado) return;
  for (let t = 0; t < tampas.length; t++) { const q = tampas[t], fx = Math.max(q.x0 - cx, 0, cx - q.x1), fz = Math.max(q.z0 - cz, 0, cz - q.z1); if (fx * fx + fz * fz < .5 || fx * fx + fz * fz > 78400) continue;
    faixa(q.x0, q.x1, q.z0, q.z1); const k1 = Math.floor(ang1 / PASSO);
    for (let k = Math.ceil(ang0 / PASSO); k < k1; k++) { if (!naJanela(k)) continue; const c = ((k % NC) + NC) % NC; let perto = 0, longe = 0, longeM = 1e9;
      for (let j = 0; j < 2; j++) { const ix = 1 / COS[c + j], iz = 1 / SEN[c + j], xa = (q.x0 - cx) * ix, xb = (q.x1 - cx) * ix, za = (q.z0 - cz) * iz, zb = (q.z1 - cz) * iz, en = Math.max(Math.min(xa, xb), Math.min(za, zb)), sa = Math.min(Math.max(xa, xb), Math.max(za, zb)); if (en > perto) perto = en; if (sa > longe) longe = sa; if (sa < longeM) longeM = sa; }
      const alt = q.h - cy, s = (alt >= 0 ? alt / perto : alt / Math.max(longeM * .985 - .2, .1)) - .003, d = longe * 1.012 + .15, o = c * KO, n = mN[c]; let i = 0;
      for (; i < n; i++) if (mD[o + i] <= d && mS[o + i] >= s) break; if (i < n) continue; // já tem uma tampa melhor nesta coluna
      if (n < KO) { mD[o + n] = d; mS[o + n] = s; mN[c]++; } } }
}
/** A caixa aparece? (falso só com certeza) */
function ve(x0, y0, z0, x1, y1, z1) {
  if (!ligado) return true;
  for (let i = 0; i < 16; i += 4) if (planos[i] * (planos[i] > 0 ? x1 : x0) + planos[i + 1] * (planos[i + 1] > 0 ? y1 : y0) + planos[i + 2] * (planos[i + 2] > 0 ? z1 : z0) + planos[i + 3] < 0) return false;
  const fx = Math.max(x0 - cx, 0, cx - x1), fz = Math.max(z0 - cz, 0, cz - z1), perto = Math.sqrt(fx * fx + fz * fz); if (perto < 6) return true;
  let s; if (y1 >= cy) s = (y1 - cy) / perto; else { const lx = Math.max(Math.abs(x0 - cx), Math.abs(x1 - cx)), lz = Math.max(Math.abs(z0 - cz), Math.abs(z1 - cz)); s = (y1 - cy) / Math.sqrt(lx * lx + lz * lz); }
  faixa(x0, x1, z0, z1); const k1 = Math.floor(ang1 / PASSO);
  for (let k = Math.floor(ang0 / PASSO); k <= k1; k++) { if (!naJanela(k)) continue; const c = ((k % NC) + NC) % NC, o = c * KO, n = mN[c]; let i = 0; for (; i < n; i++) if (mD[o + i] <= perto && mS[o + i] >= s) break; if (i === n) return true; }
  return false;
}

// ---------- luz: quem projeta sombra que alguém vê ----------
const luzP = new Float64Array(24); let luzSol = false, lx = 0, ly = 1, lz = 0, posL = new THREE.Vector3();
function miraLuz(luz) { luz.shadow.updateMatrices(luz); const f = luz.shadow.getFrustum(); for (let i = 0; i < 6; i++) { const p = f.planes[i]; luzP[i * 4] = p.normal.x; luzP[i * 4 + 1] = p.normal.y; luzP[i * 4 + 2] = p.normal.z; luzP[i * 4 + 3] = p.constant; }
  luzSol = luz.isDirectionalLight === true; posL.setFromMatrixPosition(luz.matrixWorld); if (luzSol) { dirv.setFromMatrixPosition(luz.target.matrixWorld); dirv.subVectors(posL, dirv).normalize(); lx = dirv.x; ly = Math.max(dirv.y, .05); lz = dirv.z; } }
/** A caixa faz sombra dentro do mapa desta luz, e essa sombra cai em algum lugar que a câmera vê? */
function projeta(x0, y0, z0, x1, y1, z1) {
  if (!ligado) return true;
  for (let i = 0; i < 24; i += 4) if (luzP[i] * (luzP[i] > 0 ? x1 : x0) + luzP[i + 1] * (luzP[i + 1] > 0 ? y1 : y0) + luzP[i + 2] * (luzP[i + 2] > 0 ? z1 : z0) + luzP[i + 3] < 0) return false;
  if (!luzSol) return true;
  const k = (y1 + 1) / ly, dx = -lx * k, dz = -lz * k, F = 2; // rastro da caixa até o chão, com 2 m de folga (a sombra pode valer por dois quadros)
  return ve(Math.min(x0, x0 + dx) - F, Math.min(y0, -1), Math.min(z0, z0 + dz) - F, Math.max(x1, x1 + dx) + F, y1 + F, Math.max(z1, z1 + dz) + F);
}

// ---------- malhas grandes: um só buffer, triângulos arrumados por prédio e por lado; cada passe escolhe os trechos ----------
let predios = null; const fatias = [], CEL = 40;
function celula(x, z) { for (let i = 0; i < predios.length; i++) { const p = predios[i]; if (Math.abs(x - p.x) < p.w / 2 + 2.6 && Math.abs(z - p.z) < p.d / 2 + 2.6) return i; } return 1000 + Math.floor((x + 1000) / CEL) + 100 * Math.floor((z + 1000) / CEL); }
const LADOS = 8; // 0 cima, 1 +x, 2 +z, 3 -x, 4 -z, 5 +x (repetido, para -z e +x também ficarem juntos), 6 baixo, 7 o resto
function ladoDe(nx, ny, nz) { return nx > .9995 ? 1 : nx < -.9995 ? 3 : nz > .9995 ? 2 : nz < -.9995 ? 4 : ny > .9995 ? 0 : ny < -.9995 ? 6 : 7; }
// tri(i, a, b, c) preenche os três cantos do triângulo i. Devolve a ordem nova e os trechos.
function arruma(n, tri, { lados, uma, grade }) {
  const C = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < n; i++) { tri(i, a, b, c); const mx = (a.x + b.x + c.x) / 3, mz = (a.z + b.z + c.z) / 3, k = uma ? 0 : grade ? Math.floor(mx / grade) * 1000 + Math.floor(mz / grade) : celula(mx, mz);
    let q = C.get(k); if (!q) C.set(k, q = { c: new THREE.Box3(), l: Array.from({ length: LADOS }, () => []), b: Array.from({ length: LADOS }, () => new THREE.Box3()) });
    w.copy(b).sub(a).cross(u.copy(c).sub(a)).normalize(); const l = lados ? ladoDe(w.x, w.y, w.z) : 7; q.l[l].push(i); q.c.expandByPoint(a).expandByPoint(b).expandByPoint(c); q.b[l].expandByPoint(a).expandByPoint(b).expandByPoint(c); }
  const cel = [...C.values()], centro = new THREE.Vector3(); for (const q of cel) { q.c.getCenter(centro); q.z = Math.round(centro.z / 80); q.x = Math.round((centro.x + 40) / 80); q.o = q.z * 1000 + (q.z & 1 ? -q.x : q.x) * 4 + (centro.z > q.z * 80 ? 1 : 0); } cel.sort((p, q) => p.o - q.o);
  const ordem = [], caixas = [], tre = []; // tre: [célula, lado, início, quantidade, limite]
  cel.forEach((q, ci) => { caixas.push(q.c.min.x, q.c.min.y, q.c.min.z, q.c.max.x, q.c.max.y, q.c.max.z); q.l[5] = q.l[1]; q.b[5] = q.b[1]; let tot = 0; for (const l of q.l) tot += l.length; if (tot < 70) { q.l[7] = q.l.flatMap((l, i) => i === 5 ? [] : l); for (let i = 0; i < 7; i++) q.l[i] = []; }
    for (let l = 0; l < LADOS; l++) if (q.l[l].length) { const B = q.b[l]; tre.push(ci, l, ordem.length * 3, q.l[l].length * 3, l === 0 ? B.min.y : l === 6 ? B.max.y : l === 1 || l === 5 ? B.min.x : l === 3 ? B.max.x : l === 2 ? B.min.z : B.max.z); for (const i of q.l[l]) ordem.push(i); } });
  return { ordem, caixas: Float32Array.from(caixas), tre: Float32Array.from(tre) };
}
class Fatiada {
  constructor(malha, d, { ponte = 260, espelho = null, sombra = false } = {}) {
    this.malha = malha; this.caixas = d.caixas; this.tre = d.tre; this.ponte = ponte * 3; this.nt = d.tre.length / 5; this.sombra = sombra; this.visto = new Uint8Array(d.caixas.length / 6); this.norte = espelho; this.liga = new Uint8Array(this.nt);
    this.pool = Array.from({ length: this.nt }, () => ({ start: 0, count: 0, materialIndex: 0 })); this.grupos = malha.geometry.groups; this.perto = 1e9; if (!Array.isArray(malha.material)) malha.material = [malha.material]; malha.frustumCulled = false; this.tudo(); fatias.push(this);
  }
  tudo() { const g = this.grupos; g.length = 0; const p = this.pool[0]; p.start = 0; p.count = Infinity; g.push(p); }
  escolhe(modo) { // 0 câmera, 1 espelho, 2 sombra do sol, 3 sombra de lâmpada
    const B = this.caixas, V = this.visto, t = this.tre, L = this.liga, g = this.grupos; if (!ligado) return this.tudo();
    for (let i = 0; i < V.length; i++) { const k = i * 6; V[i] = modo === 1 && this.norte !== null && (B[k + 2] + B[k + 5]) / 2 > this.norte ? 0 : (modo > 1 ? projeta : ve)(B[k], B[k + 1], B[k + 2], B[k + 3], B[k + 4], B[k + 5]) ? 1 : 0; }
    let ox = cx, oy = cy, oz = cz, sg = 1; if (modo > 1) { sg = -1; if (luzSol) { ox = lx * 1e6; oy = ly * 1e6; oz = lz * 1e6; } else { ox = posL.x; oy = posL.y; oz = posL.z; } }
    let ant = -1, zm = false, zM = false;
    for (let i = 0; i < this.nt; i++) { const k = i * 5, c = t[k], l = t[k + 1], q = t[k + 4]; if (c !== ant) { ant = c; zm = zM = false; } if (!V[c]) { L[i] = 0; continue; }
      if (sg > 0) { const s = l === 7 ? true : l === 0 ? oy > q : l === 6 ? oy < q : l === 1 || l === 5 ? ox > q : l === 3 ? ox < q : l === 2 ? oz > q : oz < q; if (l === 2) zM = s; if (l === 4) zm = s; L[i] = s ? 1 : 0; }
      else { // na sombra valem as costas: os lados virados para longe da luz. O limite é a face mais fácil de ver, então a conta certa pede a caixa da célula
        const b = c * 6; L[i] = l === 7 ? 1 : l === 0 ? oy < B[b + 4] : l === 6 ? oy > B[b + 1] : l === 1 || l === 5 ? ox < B[b + 3] : l === 3 ? ox > B[b] : l === 2 ? oz < B[b + 5] : oz > B[b + 2]; if (l === 2) zM = L[i]; if (l === 4) zm = L[i]; }
      if (l === 5 && L[i]) { if (zm && !zM) { for (let j = i - 1; j >= 0 && t[j * 5] === c; j--) if (t[j * 5 + 1] === 1) { L[j] = 0; break; } } else L[i] = 0; } }
    const vao = modo === 1 ? this.ponte * 4 : this.ponte; let n = 0, fim = -1e9, u = null; for (let i = 0; i < this.nt; i++) { if (!L[i]) continue; const s = t[i * 5 + 2], q = t[i * 5 + 3]; if (u && s - fim <= vao) u.count = s + q - u.start; else { u = this.pool[n]; u.start = s; u.count = q; g[n++] = u; } fim = s + q; } g.length = n;
  }
}
/** Reorganiza uma malha parada da cidade para poder desenhar só os pedaços que aparecem. */
export function fatiar(malha, op = {}) {
  const g = malha.geometry, P = g.attributes.position, I = g.index.array; const d = arruma(I.length / 3, (i, a, b, c) => { a.fromBufferAttribute(P, I[i * 3]); b.fromBufferAttribute(P, I[i * 3 + 1]); c.fromBufferAttribute(P, I[i * 3 + 2]); }, { lados: op.lados ?? true, uma: op.uma, grade: op.grade });
  const N = new (P.count > 65535 ? Uint32Array : Uint16Array)(d.ordem.length * 3); d.ordem.forEach((t, i) => { N[i * 3] = I[t * 3]; N[i * 3 + 1] = I[t * 3 + 1]; N[i * 3 + 2] = I[t * 3 + 2]; }); g.setIndex(new THREE.BufferAttribute(N, 1)); return new Fatiada(malha, d, op);
}

/** Molde de sombra da cidade parada: só posições, sem miudezas, fatiado do mesmo jeito. As malhas de verdade param de projetar. */
export function moldeSombra(cena, malhas, minimo = .09) {
  const p = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), u = new THREE.Vector3();
  for (const m of malhas) { m.castShadow = false; const P = m.geometry.attributes.position, I = m.geometry.index.array; for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]); c.fromBufferAttribute(P, I[i + 2]); if (u.copy(b).sub(a).cross(c.clone().sub(a)).length() * .5 >= minimo) p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); } }
  const d = arruma(p.length / 9, (i, a, b, c) => { a.fromArray(p, i * 9); b.fromArray(p, i * 9 + 3); c.fromArray(p, i * 9 + 6); }, { lados: true }), v = new Float32Array(d.ordem.length * 9); d.ordem.forEach((t, i) => { for (let k = 0; k < 9; k++) v[i * 9 + k] = p[t * 9 + k]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.name = 'molde'; m.castShadow = true; m.visible = false; m.matrixAutoUpdate = false; cena.add(m); return new Fatiada(m, d, { ponte: 500, sombra: true });
}

// ---------- malha simples: junta vértices vizinhos (mesma cor, mesmo osso, mesmo lado) e joga fora o que virou ponto. Usa os vértices originais. ----------
const simples = new WeakMap();
export function simplifica(g, lado) {
  let r = simples.get(g); if (r !== undefined) return r; simples.set(g, null); const P = g.attributes.position; if (!P || g.userData.faixas || g.isInstancedBufferGeometry || P.isInterleavedBufferAttribute || g.groups.length || Object.keys(g.morphAttributes).length) return null;
  const n = P.count, N = g.attributes.normal, C = g.attributes.color, S = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index?.array, nt = I ? I.length : n, onde = new Map(), repr = new Uint32Array(n), cel = new Uint32Array(n), cels = new Map(), pt = P.array, pl = P.itemSize, k = 1 / lado; g.boundingBox || g.computeBoundingBox(); const b0 = g.boundingBox.min;
  for (let i = 0; i < n; i++) { const x = Math.floor((pt[i * pl] - b0.x) * k), y = Math.floor((pt[i * pl + 1] - b0.y) * k), z = Math.floor((pt[i * pl + 2] - b0.z) * k); let ch = x + y * 1024 + z * 1048576, e = 0; let id = cels.get(ch); if (id === undefined) cels.set(ch, id = cels.size);
    if (S) { let m = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, m)) m = j; e = S.getComponent(i, m); id = id * 64 + e; } cel[i] = id;
    let q = e; if (N) { const a = N.getX(i), b = N.getY(i), c = N.getZ(i), A = Math.abs(a), B = Math.abs(b), D = Math.abs(c); q = q * 8 + (A >= B && A >= D ? (a > 0 ? 0 : 1) : B >= D ? (b > 0 ? 2 : 3) : c > 0 ? 4 : 5); } if (C) q = q * 512 + ((C.getX(i) * 7.9 | 0) & 7) * 64 + ((C.getY(i) * 7.9 | 0) & 7) * 8 + ((C.getZ(i) * 7.9 | 0) & 7);
    ch = ch * 1 + q * 1073741824; const o = onde.get(ch); if (o === undefined) { onde.set(ch, i); repr[i] = i; } else repr[i] = o; }
  const l = []; for (let i = 0; i < nt; i += 3) { const a = I ? I[i] : i, b = I ? I[i + 1] : i + 1, c = I ? I[i + 2] : i + 2; if (cel[a] === cel[b] || cel[b] === cel[c] || cel[a] === cel[c]) continue; l.push(repr[a], repr[b], repr[c]); }
  if (l.length > nt * .8 || l.length < 36) return null; r = new THREE.BufferGeometry(); for (const q in g.attributes) r.setAttribute(q, g.attributes[q]); r.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(l, 1) : new THREE.Uint16BufferAttribute(l, 1)); g.boundingSphere || g.computeBoundingSphere(); g.boundingBox || g.computeBoundingBox(); r.boundingSphere = g.boundingSphere; r.boundingBox = g.boundingBox;
  g.addEventListener('dispose', () => { r.dispose(); simples.delete(g); }); simples.set(g, r); return r;
}

/** Geometrias { perto, longe, sombra } de uma peça. Se ela já traz versões leves no índice (userData.faixas, de personagens/leve.js), usa essas; senão, simplifica aqui. */
export function versoes(g, lado) {
  const f = g.userData.faixas; if (!f) { const s = simplifica(g, lado); return { perto: g, longe: s, sombra: null }; }
  const corta = q => { const r = new THREE.BufferGeometry(); for (const n in g.attributes) r.setAttribute(n, g.attributes[n]); r.setIndex(new THREE.BufferAttribute(g.index.array.slice(q[0], q[0] + q[1]), 1)); return r; };
  return { perto: corta(f[Math.min(1, f.length - 1)]), longe: f[2] ? corta(f[2]) : null, sombra: f[3] ? corta(f[3]) : null };
}

// ---------- cópias paradas (carros velhos, palmeiras, árvores, arbustos, tufos) ----------
const copias = [];
export class Copias {
  /** partes: [{ geo, simples, mat, local?, pintada? }]; lista: [{ m: Matrix4, c: Box3, cor? }] */
  constructor(cena, partes, lista, { longe = 40, limite = 1e9, sombra = true, geoSombra = null, matSombra = null, espelho = false, bloco = 0 } = {}) {
    if (bloco) { const ch = q => Math.floor((q.c.min.x + 1000) / bloco) * 1000 + Math.floor((q.c.min.z + 1000) / bloco); lista = [...lista].sort((a, b) => ch(a) - ch(b)); lista.forEach(q => { q.b = ch(q); }); }
    const n = lista.length, M = new THREE.Matrix4(), semSimples = partes.every(p => !p.simples); this.visible = true; this.castShadow = sombra; this.longe = semSimples ? 1e9 : longe; this.limite = limite; 
    const B = []; lista.forEach((q, i) => { const u = B[B.length - 1]; if (bloco && u && u.b === q.b) { u.c.union(q.c); u.n++; } else B.push({ b: q.b, c: q.c.clone(), i, n: 1 }); }); // miudezas vizinhas são testadas juntas
    this.n = B.length; this.nivel = new Uint8Array(this.n); this.caixas = new Float32Array(this.n * 6); this.ini = Int32Array.from(B, q => q.i); this.qtd = Int32Array.from(B, q => q.n); B.forEach((q, i) => { q.c.min.toArray(this.caixas, i * 6); q.c.max.toArray(this.caixas, i * 6 + 3); });
    const cria = (l, liga) => ({ l: l.map(([geo, mat, local, pintada]) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(n, 1)), fonte = new Float32Array(n * 16), cor = pintada ? new Float32Array(n * 3) : null; lista.forEach((q, i) => { M.copy(q.m); if (local) M.multiply(local); M.toArray(fonte, i * 16); if (cor) q.cor.toArray(cor, i * 3); }); if (cor) im.instanceColor = new THREE.InstancedBufferAttribute(cor.slice(), 3); im.instanceMatrix.array.set(fonte); im.count = 0; im.visible = false; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = false; liga?.(im); cena.add(im); return { im, fonte, cor, fm: { start: 0, count: 0 }, fc: { start: 0, count: 0 } }; }), ids: new Int32Array(n).fill(-1), novo: new Int32Array(n), n: 0, k: 0 });
    const T = s => partes.map(p => [s && p.simples || p.geo, p.mat, p.local, p.pintada]);
    this.perto = cria(T(false)); this.lonj = semSimples ? null : cria(T(true)); this.esp = espelho ? cria(T(true), im => im.layers.set(ESPELHAVEL)) : null;
    this.som = !sombra ? null : cria(geoSombra ? [[geoSombra, matSombra]] : T(true), im => { im.castShadow = true; });
    this.som2 = !sombra ? null : cria(geoSombra ? [[geoSombra, matSombra]] : T(true), im => { im.castShadow = true; }); copias.push(this); // sol e lâmpadas têm listas separadas: o three só sobe cada buffer uma vez por quadro
  }
  poe(s) { // manda para a placa só quando a lista muda
    let mudou = s.k !== s.n; for (let i = 0; !mudou && i < s.k; i++) if (s.novo[i] !== s.ids[i]) mudou = true; const k = s.n = s.k;
    if (mudou) for (const p of s.l) { const A = p.im.instanceMatrix.array, F = p.fonte; for (let i = 0; i < k; i++) { const q = s.novo[i] * 16; for (let j = 0; j < 16; j++) A[i * 16 + j] = F[q + j]; } p.im.count = k; if (k) { sobe(p.im.instanceMatrix, p.fm, k * 16); if (p.cor) { const B = p.im.instanceColor.array; for (let i = 0; i < k * 3; i++) B[i] = p.cor[s.novo[i / 3 | 0] * 3 + i % 3]; sobe(p.im.instanceColor, p.fc, k * 3); } } }
    if (mudou) for (let i = 0; i < k; i++) s.ids[i] = s.novo[i]; for (const p of s.l) p.im.visible = k > 0;
  }
  some(s) { if (s) for (const p of s.l) p.im.visible = false; }
  escolhe(modo) {
    const B = this.caixas, A = this.perto, Z = this.lonj, E = this.esp, S = modo === 3 ? this.som2 : this.som; if (modo < 2) { this.some(A); this.some(Z); this.some(E); }
    if (!this.visible) { if (modo > 1) this.some(S); return; } if (modo === 1 && !E || modo > 1 && (!S || !this.castShadow)) { if (modo > 1) this.some(S); return; }
    A.k = 0; if (Z) Z.k = 0; const X = modo === 1 ? E : S; if (modo) X.k = 0;
    for (let i = 0; i < this.n; i++) { const k = i * 6, dx = (B[k] + B[k + 3]) / 2 - olhoX, dz = (B[k + 2] + B[k + 5]) / 2 - olhoZ, d = Math.sqrt(dx * dx + dz * dz); if (ligado && comSimples && d > this.limite) continue; if (!(modo > 1 ? projeta : ve)(B[k], B[k + 1], B[k + 2], B[k + 3], B[k + 4], B[k + 5])) continue;
      const a = this.ini[i], z = a + this.qtd[i]; if (modo) { for (let j = a; j < z; j++) X.novo[X.k++] = j; continue; } const v = this.nivel[i]; if (v ? d < this.longe - 3 : d > this.longe + 3) this.nivel[i] = v ? 0 : 1; const s = this.nivel[i] && Z && comSimples ? Z : A; for (let j = a; j < z; j++) s.novo[s.k++] = j; }
    if (modo) this.poe(X); else { this.poe(A); if (Z) this.poe(Z); }
  }
}
/** Marca um trecho do começo do buffer para subir. */
export function sobe(attr, faixa, n) { faixa.count = n; attr.updateRanges.length = 0; attr.updateRanges.push(faixa); attr.needsUpdate = true; }

// ---------- grupos soltos (carro, trânsito, gente, NPC) ----------
let olhoX = 0, olhoZ = 0; const grupos = [], extras = [], cx3 = new THREE.Box3(), mInv = new THREE.Matrix4(), mR = new THREE.Matrix4();
const LONGE_G = 42; let fila = [];
/** Refaz a lista de grupos da cena. Chamado de tempos em tempos; barato. */
export function confereGrupos(cena) {
  grupos.length = 0; for (const g of cena.children) { if (!g.isGroup || g.userData.inteiro) continue; /* inteiro: espalhado pelo mapa, a posição do grupo não diz nada */ let v = g.userData.vis; if (!v) v = g.userData.vis = { g, m: [], raio: 0, alto: 0, baixo: 0, luz: false, longe: false, era: false, geo: [] };
    v.m.length = 0; v.luz = false; v.raio = 1; v.alto = 1; v.baixo = -.5; g.updateWorldMatrix(true, false); mInv.copy(g.matrixWorld).invert(); let solto = false; const e = g.matrixWorld.getMaxScaleOnAxis();
    g.traverse(m => { if (m.isLight) v.luz = true; if (m.isPoints || m.isInstancedMesh || m.isSprite) solto = true; if (!m.isMesh) return; v.m.push(m); const q = m.geometry; if (!q.boundingBox) q.computeBoundingBox(); cx3.copy(q.boundingBox).applyMatrix4(mR.multiplyMatrices(mInv, m.matrixWorld)); if (cx3.isEmpty()) return; v.raio = Math.max(v.raio, Math.hypot(Math.max(-cx3.min.x, cx3.max.x), Math.max(-cx3.min.z, cx3.max.z))); v.alto = Math.max(v.alto, cx3.max.y); v.baixo = Math.min(v.baixo, cx3.min.y);
      if (!m.isInstancedMesh && !m.material.transparent && !simples.has(q) && (q.index || q.attributes.position).count > 1200) fila.push(m); });
    v.raio = (v.raio + (solto ? 3.5 : .7)) * e; v.alto = (v.alto + (solto ? 4 : .6)) * e; v.baixo *= e; if (!(v.raio < 60)) v.luz = true; v.geo.length = v.m.length; grupos.push(v); }
}
/** Prepara as malhas simples pendentes: uma por vez (1 ou 2 ms), ou todas de uma vez durante a tela de carregar. */
export function preparaSimples(todas) { do { const m = fila.pop(); if (!m) return; if (!simples.has(m.geometry)) simplifica(m.geometry, m.isSkinnedMesh ? .045 : .07); } while (todas); }
const testaG = (v, f) => { const p = v.g.position; return f(p.x - v.raio, p.y + v.baixo, p.z - v.raio, p.x + v.raio, p.y + v.alto, p.z + v.raio); };
const troca = v => { if (!comSimples) return; for (let i = 0; i < v.m.length; i++) { const m = v.m[i]; v.geo[i] = m.geometry; const s = simples.get(m.geometry); if (s) m.geometry = s; } v.trocado = true; }, destroca = v => { if (v.trocado) { for (let i = 0; i < v.m.length; i++) m1(v, i); v.trocado = false; } }, m1 = (v, i) => { v.m[i].geometry = v.geo[i]; };

/** Cortes extras de outros módulos: { passe(modo), depois?() }. modo: 0 câmera, 1 espelho, 2 sombra do sol, 3 sombra de lâmpada. */
export const registra = q => { extras.push(q); return q; };
/** Desenha sem cortar nada: só na tela de carregar, pra tudo subir pra placa antes da missão. */
export const semCortes = v => { ligado = !v; };
export const testes = { ve, projeta, get ligado() { return ligado; }, get simples() { return comSimples; }, olho: () => [olhoX, olhoZ] };
export function poeTampas(mapa) {
  predios = [...mapa.PREDIOS.filter(p => p.tipo === 'predio'), ...mapa.FUNDO]; const i = .15;
  for (const p of mapa.PREDIOS) { if (p.tipo === 'predio') tampas.push({ x0: p.x - p.w / 2 + i, x1: p.x + p.w / 2 - i, z0: p.z - p.d / 2 + i, z1: p.z + p.d / 2 - i, h: p.h - i });
    if (p.tipo === 'shopping') { const z = p.z - 3 * p.frente; tampas.push({ x0: p.x - 25.6, x1: p.x + 25.6, z0: z - 19.6, z1: z + 19.6, h: 10.9 }); } // só o corpo maciço
    if (p.tipo === 'teatro') { const z = p.z - 5 * p.frente; tampas.push({ x0: p.x - 14.8, x1: p.x + 14.8, z0: z - 14.8, z1: z + 14.8, h: 11 }); } }
}

/** Liga os cortes aos passes de desenho da cena. */
export function ligaCortes(renderer, cena, camera) {
  const api = { liga(v, s = v) { ligado = v; comSimples = s; }, get ligado() { return ligado; }, fatias, copias, grupos, soRio: false };
  let quadro = 0, molde = null; const um = [null], S = renderer.shadowMap, antes = S.render;
  const passe = modo => { for (const f of fatias) if (!f.sombra) f.escolhe(modo); for (const c of copias) c.escolhe(modo); for (const e of extras) e.passe(modo);
    for (const v of grupos) { v.era = v.g.visible; if (!v.era) continue; if (api.soRio && !v.luz && v.g.position.z > -128) { v.g.visible = false; continue; } if (!v.luz && !testaG(v, ve)) { v.g.visible = false; continue; } if (modo === 1) { if (ligado) troca(v); continue; }
      const d = Math.hypot(v.g.position.x - olhoX, v.g.position.z - olhoZ); v.longe = v.longe ? d > LONGE_G - 3 : d > LONGE_G + 3; if (v.longe && ligado) troca(v); } };
  cena.onBeforeRender = (r, c, cam) => { if (quadro < 2 && cam === camera) quadro++; const guarda = ligado; if (quadro < 2) ligado = false; // o primeiro quadro desenha tudo, para nada subir à placa no meio do jogo
    if (cam === camera || cam.layers.mask === 1 << ESPELHAVEL) { olhoX = cam.position.x; olhoZ = cam.position.z; mira(cam); passe(cam === camera ? 0 : 1); } ligado = guarda; };
  cena.onAfterRender = () => { for (const v of grupos) { destroca(v); v.g.visible = v.era; } for (const e of extras) e.depois?.(); };
  for (const f of fatias) if (f.sombra) molde = f;
  S.render = (luzes, c, cam) => {
    if (c !== cena) return antes.call(S, luzes, c, cam); if (S.autoUpdate === false && S.needsUpdate === false) return;
    const guarda = ligado, vis = guardaV; if (quadro < 2 || cam !== camera) ligado = false; for (let i = 0; i < grupos.length; i++) vis[i] = grupos[i].g.visible;
    for (const l of luzes) { const s = l.shadow; if (s.autoUpdate === false && !s.needsUpdate) continue; if (s.map === null) s.camera.updateProjectionMatrix(); miraLuz(l); const md = luzSol ? 2 : 3; molde.malha.visible = true; molde.escolhe(md); for (const q of copias) { q.some(luzSol ? q.som2 : q.som); q.escolhe(md); } for (const e of extras) e.passe(md);
      for (const v of grupos) { if (!v.era) continue; const t = !(api.soRio && v.g.position.z > -128) && testaG(v, projeta); v.g.visible = t; if (t && !v.trocado && ligado) { troca(v); v.sombraT = true; } }
      um[0] = l; S.needsUpdate = true; antes.call(S, um, c, cam); soltaProf(renderer, s.map); for (const v of grupos) if (v.sombraT) { destroca(v); v.sombraT = false; } }
    molde.malha.visible = false; for (const q of copias) { q.some(q.som); q.some(q.som2); } for (const e of extras) e.semSombra?.(); for (let i = 0; i < grupos.length; i++) grupos[i].g.visible = vis[i]; S.needsUpdate = false; ligado = guarda;
  };
  return api;
}
const guardaV = [];
