// Versões leves de uma malha, guardadas no mesmo índice: [de perto | jogo | longe | sombra]. Os vértices são os mesmos, só muda a faixa desenhada.
// Quem escolhe a faixa é cada desenho (onBeforeRender / onBeforeShadow), então câmera, espelho e sombra podem usar versões diferentes no mesmo quadro.
import * as THREE from 'three';

const { sqrt, abs, min, max, hypot } = Math;

/** Tira triângulos sem criar vértice: um vértice só some se a malha que sobra passa a menos de `erro` metros dele, com a mesma cor, normal, textura e osso.
 * g: geometria; I: índice de partida. angulo (cosseno da normal), cor, uv, osso: folgas; null = não importa. tam: peça solta menor que isso (m) sai inteira. */
export function reduz(g, I, { erro, angulo = null, cor = null, uv = null, osso = null, tam = 0, voltas = 3 }) {
  const at = g.attributes, P = at.position.array, nv = at.position.count, N = angulo !== null && at.normal?.array, C = cor !== null && at.color?.array, cs = C ? at.color.itemSize : 0, U = uv !== null && at.uv?.array, SI = osso !== null && at.skinIndex?.array, SW = SI && at.skinWeight.array;
  // junta os vértices que estão no mesmo lugar: a emenda anda junto
  const cl = new Int32Array(nv).fill(-1), T = Int32Array.from(I), nt = T.length / 3, vivo = new Uint8Array(nt).fill(1), casa = new Map();
  let nc = 0; for (const w of T) if (cl[w] < 0) { const k = Math.round(P[w * 3] * 2e4) * 4398046511 + Math.round(P[w * 3 + 1] * 2e4) * 131071 + Math.round(P[w * 3 + 2] * 2e4); let c = casa.get(k); if (c === undefined) { c = nc++; casa.set(k, c); } cl[w] = c; }
  const ref = new Int32Array(nc); for (const w of T) ref[cl[w]] = w;
  const viz = Array.from({ length: nc }, () => []); let sobra = 0;
  for (let t = 0; t < nt; t++) { const a = cl[T[t * 3]], b = cl[T[t * 3 + 1]], c = cl[T[t * 3 + 2]]; if (a === b || b === c || a === c) { vivo[t] = 0; continue; } viz[a].push(t); viz[b].push(t); viz[c].push(t); sobra++; }
  if (tam) { // peças soltas miúdas
    const pai = Int32Array.from({ length: nc }, (_, i) => i), raiz = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; };
    for (let t = 0; t < nt; t++) if (vivo[t]) { const a = raiz(cl[T[t * 3]]); pai[raiz(cl[T[t * 3 + 1]])] = a; pai[raiz(cl[T[t * 3 + 2]])] = raiz(a); }
    const cx = new Float32Array(nc * 6).fill(1e9); for (let c = 0; c < nc; c++) { const r = raiz(c) * 6, p = ref[c] * 3; for (let k = 0; k < 3; k++) { cx[r + k] = min(cx[r + k], P[p + k]); cx[r + 3 + k] = min(cx[r + 3 + k], -P[p + k]); } }
    for (let t = 0; t < nt; t++) if (vivo[t]) { const r = raiz(cl[T[t * 3]]) * 6; if (hypot(cx[r] + cx[r + 3], cx[r + 1] + cx[r + 4], cx[r + 2] + cx[r + 5]) < tam) { vivo[t] = 0; sobra--; } }
  }
  let nn = 0, ns = 0; const novo = w => { for (let k = 0; k < ns; k++) if (sai[k] === w) return vai[k]; return -1; };
  const acum = new Float32Array(nc), nb = new Int32Array(256), nq = new Int32Array(256), sai = new Int32Array(64), vai = new Int32Array(64), B = new Float64Array(3), pesos = new Float64Array(64);
  /** Ponto do triângulo mais perto de p; guarda o baricentro em B e devolve a distância ao quadrado. */
  const perto = (p, a, b, c) => {
    const ax = P[a], ay = P[a + 1], az = P[a + 2], e0 = P[b] - ax, e1 = P[b + 1] - ay, e2 = P[b + 2] - az, f0 = P[c] - ax, f1 = P[c + 1] - ay, f2 = P[c + 2] - az, d0 = P[p] - ax, d1 = P[p + 1] - ay, d2 = P[p + 2] - az;
    const ee = e0 * e0 + e1 * e1 + e2 * e2, ef = e0 * f0 + e1 * f1 + e2 * f2, ff = f0 * f0 + f1 * f1 + f2 * f2, de = d0 * e0 + d1 * e1 + d2 * e2, df = d0 * f0 + d1 * f1 + d2 * f2, D = ee * ff - ef * ef || 1e-20; let v = (ff * de - ef * df) / D, w = (ee * df - ef * de) / D;
    if (v < 0 || w < 0 || v + w > 1) { // fora: melhor das três beiras
      let m = Infinity, V = 0, W = 0; const tenta = (vv, ww) => { const x = d0 - e0 * vv - f0 * ww, y = d1 - e1 * vv - f1 * ww, z = d2 - e2 * vv - f2 * ww, q = x * x + y * y + z * z; if (q < m) { m = q; V = vv; W = ww; } };
      tenta(max(0, min(1, de / (ee || 1))), 0); tenta(0, max(0, min(1, df / (ff || 1)))); const k = max(0, min(1, (ff - ef + de - df) / (ee - 2 * ef + ff || 1))); tenta(k, 1 - k); v = V; w = W;
    }
    const x = d0 - e0 * v - f0 * w, y = d1 - e1 * v - f1 * w, z = d2 - e2 * v - f2 * w; B[0] = 1 - v - w; B[1] = v; B[2] = w; return x * x + y * y + z * z;
  };
  const iguais = (w, a, b, c) => { // atributos de w contra os do ponto novo
    if (N) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const q = (k ? k > 1 ? c : b : a) * 3; x += N[q] * B[k]; y += N[q + 1] * B[k]; z += N[q + 2] * B[k]; } if (N[w * 3] * x + N[w * 3 + 1] * y + N[w * 3 + 2] * z < angulo * (hypot(x, y, z) || 1)) return false; }
    if (C) for (let k = 0; k < cs; k++) if (abs(C[a * cs + k] * B[0] + C[b * cs + k] * B[1] + C[c * cs + k] * B[2] - C[w * cs + k]) > (k > 2 ? cor * 3 : cor)) return false;
    if (U) for (let k = 0; k < 2; k++) if (abs(U[a * 2 + k] * B[0] + U[b * 2 + k] * B[1] + U[c * 2 + k] * B[2] - U[w * 2 + k]) > uv) return false;
    if (SI) { pesos.fill(0); for (let k = 0; k < 4; k++) { pesos[SI[w * 4 + k]] -= SW[w * 4 + k]; pesos[SI[a * 4 + k]] += SW[a * 4 + k] * B[0]; pesos[SI[b * 4 + k]] += SW[b * 4 + k] * B[1]; pesos[SI[c * 4 + k]] += SW[c * 4 + k] * B[2]; } let s = 0; for (let k = 0; k < 64; k++) s += abs(pesos[k]); if (s > osso) return false; }
    return true;
  };
  const destinos = (L, a, b) => { ns = 0; for (const t of L) { let wa = -1, wb = -1; for (let k = 0; k < 3; k++) { const w = T[t * 3 + k]; if (cl[w] === a) wa = w; else if (cl[w] === b) wb = w; } if (wb >= 0) { let k = 0; while (k < ns && sai[k] !== wa) k++; if (k === ns) sai[ns++] = wa; vai[k] = wb; } } };
  for (let volta = 0; volta < voltas; volta++) {
    const lim = erro * (volta + 1) / voltas;
    for (let a = 0; a < nc; a++) {
      const L = viz[a]; let n = 0; for (const t of L) if (vivo[t]) L[n++] = t; L.length = n; if (n < 2 || n > 60) continue;
      nn = 0; for (const t of L) for (let k = 0; k < 3; k++) { const c = cl[T[t * 3 + k]]; if (c === a) continue; let i = 0; while (i < nn && nb[i] !== c) i++; if (i === nn) { nb[nn] = c; nq[nn++] = 1; } else nq[i]++; }
      let beira = 0, torto = false; for (let i = 0; i < nn; i++) if (nq[i] === 1) beira++; else if (nq[i] > 2) torto = true; if (torto || (beira && beira !== 2)) continue;
      const pa = ref[a] * 3; let melhor = lim, para = -1;
      for (let vz = 0; vz < nn; vz++) {
        const b = nb[vz]; if (beira && nq[vz] !== 1) continue; const pb = ref[b] * 3; let d = Infinity, ok = true, db = 0;
        if (beira) { let o = -1; for (let i = 0; i < nn; i++) if (nq[i] === 1 && nb[i] !== b) o = ref[nb[i]] * 3; const x = P[pb] - P[o], y = P[pb + 1] - P[o + 1], z = P[pb + 2] - P[o + 2], X = P[pa] - P[o], Y = P[pa + 1] - P[o + 1], Z = P[pa + 2] - P[o + 2], k = max(0, min(1, (x * X + y * Y + z * Z) / (x * x + y * y + z * z || 1))); db = hypot(X - x * k, Y - y * k, Z - z * k); if (db + acum[a] >= melhor) continue; }
        destinos(L, a, b); // cada vértice da emenda tem de ter para onde ir
        for (const t of L) { // a volta que sobra não pode virar nem ficar do avesso
          const i = t * 3, c0 = cl[T[i]], c1 = cl[T[i + 1]], c2 = cl[T[i + 2]]; if (c0 === b || c1 === b || c2 === b) continue; const s = c0 === a ? 0 : c1 === a ? 1 : 2, m = novo(T[i + s]); if (m < 0) { ok = false; break; }
          const u = T[i + (s + 1) % 3] * 3, v = T[i + (s + 2) % 3] * 3, ex = P[v] - P[u], ey = P[v + 1] - P[u + 1], ez = P[v + 2] - P[u + 2], ax = P[pa] - P[u], ay = P[pa + 1] - P[u + 1], az = P[pa + 2] - P[u + 2], bx = P[pb] - P[u], by = P[pb + 1] - P[u + 1], bz = P[pb + 2] - P[u + 2];
          const nx = ey * az - ez * ay, ny = ez * ax - ex * az, nz = ex * ay - ey * ax, mx = ey * bz - ez * by, my = ez * bx - ex * bz, mz = ex * by - ey * bx, ln = hypot(nx, ny, nz), lm = hypot(mx, my, mz); if (lm < 1e-9 || nx * mx + ny * my + nz * mz < (ln < 1e-9 ? -1 : .35) * ln * lm) { ok = false; break; }
          const q2 = perto(pa, m * 3, u, v); if (q2 < d) d = q2;
        }
        if (!ok || d === Infinity) continue; d = max(sqrt(d), db) + acum[a]; if (d >= melhor) continue;
        if (N || C || U || SI) for (let e = 0; e < ns; e++) { const w = sai[e], m = vai[e]; // cada lado da emenda é conferido com os próprios triângulos
          let dm = Infinity, x = 0, y = 0, b0 = 0, b1 = 0, b2 = 0;
          for (const t of L) { const i = t * 3; if (cl[T[i]] === b || cl[T[i + 1]] === b || cl[T[i + 2]] === b) continue; const s = T[i] === w ? 0 : T[i + 1] === w ? 1 : T[i + 2] === w ? 2 : -1; if (s < 0) continue; const u = T[i + (s + 1) % 3], v = T[i + (s + 2) % 3], q2 = perto(pa, m * 3, u * 3, v * 3); if (q2 < dm) { dm = q2; x = u; y = v; b0 = B[0]; b1 = B[1]; b2 = B[2]; } }
          if (dm === Infinity) continue; B[0] = b0; B[1] = b1; B[2] = b2; if (!iguais(w, m, x, y)) { ok = false; break; }
        }
        if (ok) { melhor = d; para = b; }
      }
      if (para < 0) continue;
      destinos(L, a, para);
      for (const t of L) { const i = t * 3; if (cl[T[i]] === para || cl[T[i + 1]] === para || cl[T[i + 2]] === para) { vivo[t] = 0; sobra--; continue; } for (let k = 0; k < 3; k++) { const w = T[i + k]; if (cl[w] === a) T[i + k] = novo(w); else acum[cl[w]] = max(acum[cl[w]], melhor); } viz[para].push(t); }
      acum[para] = max(acum[para], melhor); L.length = 0;
    }
  }
  const R = new Uint32Array(sobra * 3); let r = 0; for (let t = 0; t < nt; t++) if (vivo[t]) { R[r++] = T[t * 3]; R[r++] = T[t * 3 + 1]; R[r++] = T[t * 3 + 2]; } return R;
}

// ---------- faixas e escolha ----------
/** Folgas por nível. Em `jogo` o erro fica abaixo de um pixel na câmera do jogo; `longe` serve do fim da rua em diante e no espelho do asfalto. */
const JOGO = { erro: .002, angulo: .95, cor: .04, uv: .16, osso: .2, tam: .007, voltas: 2 }, LONGE = { gente: { erro: .009, angulo: .8, cor: .14, uv: .7, osso: .5, tam: .035, voltas: 2 }, carro: { erro: .018, angulo: .6, cor: .2, uv: .7, tam: .12, voltas: 2 } };
/** Altura do mundo que cabe na tela, em metros, na distância do modelo: é o que diz o tamanho dele em pixels. [entra, volta] */
const CORTE = { gente: [[3.9, 3.4], [24, 21]], carro: [[6, 5.2], [36, 32]] };
let forcado = null; // só para teste: prende todo mundo num nível
export const prendeNivel = n => { forcado = n; };

function nivelDe(m, cam) {
  const c = m.userData.folgas, a = m.matrixWorld.elements, b = cam.matrixWorld.elements, h = 2 * hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) / abs(cam.projectionMatrix.elements[5]);
  if (!(cam.layers.mask & 1)) return h > c[1][0] * .4 ? 2 : 1; // espelho: imagem pequena e borrada
  let n = m.userData.nv; if (n < 1 && h > c[0][0]) n = 1; if (n < 2 && h > c[1][0]) n = 2; if (n > 1 && h < c[1][1]) n = 1; if (n > 0 && h < c[0][1]) n = 0; return m.userData.nv = n;
}
const poe = (g, n) => { const f = g.userData.faixas[n]; g.drawRange.start = f[0]; g.drawRange.count = f[1]; };
function antesDeDesenhar(r, cena, cam, g) { const n = forcado ?? nivelDe(this, cam), v = this.userData.visto; if (cam.layers.mask & 1) { v.viu = true; v.nivel = n; } if (g.userData.faixas) poe(g, n); }
function antesDaSombra(r, o, cam, luz, g) { if (g.userData.faixas) poe(g, g.userData.faixas.length - 1); }
function depois(r, a, b, c, d) { const g = this.geometry; if (g.userData.faixas) poe(g, 0); } // a mesma geometria pode estar em outra malha (carros estacionados)

/** Prepara as faixas de uma geometria (uma vez só). guarda: índices já prontos de um modelo igual. */
const comFaixas = new WeakSet(); // clone() divide o userData com o original: quem diz se já está pronta é a própria geometria
function faixasDe(g, guarda, longe) {
  if (comFaixas.has(g)) { guarda.shift(); return; } const I = g.index.array; let l = guarda.shift(); if (!l) { const j = reduz(g, I, JOGO); l = [j, reduz(g, j, longe)]; }
  comFaixas.add(g); g.userData = { ...g.userData, partes: l }; const f = [[0, I.length]], n = I.length + l[0].length + l[1].length, K = new (g.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(n); K.set(I); let o = I.length; for (const q of l) { K.set(q, o); f.push([o, q.length]); o += q.length; }
  g.setIndex(new THREE.BufferAttribute(K, 1)); g.userData.faixas = f; g.setDrawRange(...f[0]);
}
/** Sombra inteira do modelo numa malha só: junta as peças que projetam, simplifica pela forma e pendura no fim da geometria da peça que carrega. */
function sombraEm(dona, malhas, { erro, tam }) {
  const M = new THREE.Matrix4(), inv = dona.matrixWorld.clone().invert(), v = new THREE.Vector3(), pele = dona.isSkinnedMesh, pos = [], si = [], sw = [], idx = [];
  for (const m of malhas) { const g = m.geometry, f = g.userData.faixas, I = g.index.array, P = g.attributes.position, novo = new Map(); M.multiplyMatrices(inv, m.matrixWorld); const [a, n] = f ? f[2] : [0, I.length];
    for (let i = a; i < a + n; i++) { let k = novo.get(I[i]); if (k === undefined) { novo.set(I[i], k = pos.length / 3); v.fromBufferAttribute(P, I[i]); if (!pele) v.applyMatrix4(M); pos.push(v.x, v.y, v.z); if (pele) for (let q = 0; q < 4; q++) { si.push(g.attributes.skinIndex.array[I[i] * 4 + q]); sw.push(g.attributes.skinWeight.array[I[i] * 4 + q]); } } idx.push(k); } }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); if (pele) { s.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(si), 4)); s.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(sw), 4)); }
  const R = reduz(s, idx, { erro, tam, osso: pele ? .9 : null, voltas: 2 }), usa = new Map(), lista = []; for (let i = 0; i < R.length; i++) { let k = usa.get(R[i]); if (k === undefined) { usa.set(R[i], k = lista.length); lista.push(R[i]); } R[i] = k; }
  const g = dona.geometry, n0 = g.attributes.position.count, n = n0 + lista.length;
  for (const nome in g.attributes) { const A = g.attributes[nome], k = A.itemSize, B = new A.array.constructor(n * k), S = s.attributes[nome]?.array; B.set(A.array.subarray(0, n0 * k)); if (S) lista.forEach((w, i) => { for (let q = 0; q < k; q++) B[(n0 + i) * k + q] = S[w * k + q]; }); g.setAttribute(nome, new THREE.BufferAttribute(B, k, A.normalized)); }
  const I = g.index.array, K = new (n > 65535 ? Uint32Array : Uint16Array)(I.length + R.length); K.set(I); for (let i = 0; i < R.length; i++) K[I.length + i] = R[i] + n0; g.setIndex(new THREE.BufferAttribute(K, 1)); g.userData.faixas.push([I.length, R.length]);
}
const prontos = new Map(); // índices leves de modelos já feitos: o mesmo visual volta na hora
/**
 * Dá as versões leves a um modelo pronto. corte: 'gente' | 'carro'. sombra: { erro, tam } em metros. chave: nome do visual, para não refazer a conta.
 * bola: [altura do centro, raio] que contém o corpo em qualquer pose; com ela a câmera pula quem está fora da tela.
 * Devolve { viu, nivel }: se a câmera desenhou o modelo desde a última animação, e em que nível.
 */
export function vesteLeve(grupo, { corte = 'gente', sombra = { erro: .014, tam: .06 }, chave = null, bola = null } = {}) {
  grupo.updateMatrixWorld(true); const visto = { viu: true, nivel: 1 }, malhas = []; grupo.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.geometry.index) malhas.push(m); });
  const guarda = [...(chave && prontos.get(chave) || [])]; let dona = null;
  for (const m of malhas) { const g = m.geometry; if (g.index.count > 120) faixasDe(g, guarda, LONGE[corte]); m.userData.folgas = CORTE[corte]; m.userData.nv = 1; m.userData.visto = visto; m.onBeforeRender = antesDeDesenhar; m.onAfterRender = depois; if (bola && m.isSkinnedMesh) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, bola[0], 0), bola[1]); m.frustumCulled = true; } if (m.castShadow && g.userData.faixas && (!dona || g.index.count > dona.geometry.index.count)) dona = m; }
  if (chave && !prontos.has(chave)) { prontos.set(chave, malhas.filter(m => m.geometry.userData.partes).map(m => m.geometry.userData.partes)); if (prontos.size > 24) prontos.delete(prontos.keys().next().value); }
  if (dona) { const l = malhas.filter(m => m.castShadow); if (dona.geometry.userData.faixas.length < 4) sombraEm(dona, l, sombra); for (const m of l) m.castShadow = m === dona; dona.onBeforeShadow = antesDaSombra; dona.onAfterShadow = depois; }
  return visto;
}
/** Anima inteiro quem está perto; quem está longe, um quadro sim, um não; quem está fora da tela, um a cada quatro (o tempo pulado não se perde). */
export function comFolga(visto, animar) {
  let junta = 0, n = 9; return function (dt, op) { junta += dt; if (++n < (visto.viu ? (visto.nivel > 1 ? 2 : 1) : 4)) return; n = 0; visto.viu = false; const d = junta; junta = 0; animar.call(this, d, op); };
}
