// Ferramentas comuns dos modelos: matemática, superfícies, texturas procedurais, materiais, montador e esqueleto.
import { MAXIMO } from '../aparelho.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const { PI, sin, cos, abs, max, min, hypot, exp, floor, sqrt, acos } = Math;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const mistura = (a, b, t) => a + (b - a) * t;
export const lim = (v, a = 0, b = 1) => max(a, min(b, v));
export const rampa = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const gauss = (d, s) => exp(-(d * d) / (2 * s * s));
export const LADOS = [1, -1]; // +1 = esquerda (sufixo E), -1 = direita (sufixo D)
export const suf = s => (s > 0 ? 'E' : 'D');

/** Sorteio com semente: os modelos saem sempre iguais. */
export function sorteio(semente) { let s = semente; return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); }; }

/** Interpola (Catmull-Rom) uma lista de vetores numéricos em t de 0 a 1. */
export function curva(lista, t) {
  const n = lista.length - 1, f = lim(t) * n, i = min(floor(f), n - 1), k = f - i;
  const p = j => lista[lim(j, 0, n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  return b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k * k * k));
}
/** Lê uma tabela [[x, v1, v2...]] ordenada por x, com transição suave. */
export function tabela(linhas, x) {
  let i = 0; while (i < linhas.length - 2 && x > linhas[i + 1][0]) i++;
  const n = linhas.length, a = linhas[i], b = linhas[i + 1], h = b[0] - a[0], t = lim((x - a[0]) / h);
  const incl = (j, q) => { const o = linhas[max(0, j - 1)], u = linhas[min(n - 1, j + 1)]; return (u[q] - o[q]) / (u[0] - o[0]); };
  const t2 = t * t, t3 = t2 * t, r = [];
  for (let q = 1; q < a.length; q++) r.push((2 * t3 - 3 * t2 + 1) * a[q] + (t3 - 2 * t2 + t) * h * incl(i, q) + (3 * t2 - 2 * t3) * b[q] + (t3 - t2) * h * incl(i + 1, q));
  return r;
}

// ---------- superfícies ----------
/** Grade nu x nv de fn(u,v)->[x,y,z]. Normais lisas, inclusive na emenda (fechaU) e nos polos. filtro(i,j) escolhe as faces. */
export function superficie(nu, nv, fn, { fechaU = false, filtro = null, soVisiveis = false, rep = [1, 1] } = {}) {
  const L = nu + 1, pos = [], uv = [], todas = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...fn(fechaU && i === nu ? 0 : i / nu, j / nv)); uv.push(i / nu * rep[0], j / nv * rep[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * L + i, q = [a, a + 1, a + 1 + L, a, a + 1 + L, a + L]; todas.push(...q); if (!filtro || filtro(i, j)) idx.push(...q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(soVisiveis ? idx : todas); g.computeVertexNormals();
  const N = g.attributes.normal, junta = lista => {
    const s = V(0, 0, 0); lista.forEach(k => s.add(V(N.getX(k), N.getY(k), N.getZ(k)))); s.normalize(); lista.forEach(k => N.setXYZ(k, s.x, s.y, s.z));
  };
  if (fechaU) for (let j = 0; j <= nv; j++) junta([j * L, j * L + nu]);
  for (const j of [0, nv]) { const k = j * L, m = k + (nu >> 1); if (hypot(pos[k * 3] - pos[m * 3], pos[k * 3 + 1] - pos[m * 3 + 1], pos[k * 3 + 2] - pos[m * 3 + 2]) < 1e-5) junta([...Array(L).keys()].map(i => k + i)); }
  g.setIndex(idx); return g;
}
/** Corpo vertical por seções [y, raioX, raioZ, centroZ, centroX], de baixo para cima. forma(p, ang, y) ajusta o ponto. */
export function corpo(secoes, lados, passos, { forma, rep } = {}) {
  return superficie(lados, passos, (u, v) => {
    const [y, rx, rz, cz = 0, cx = 0] = curva(secoes, v), a = u * 2 * PI, p = [cx + rx * sin(a), y, cz + rz * cos(a)];
    if (forma) forma(p, a, y); return p;
  }, { fechaU: true, rep });
}
/** Tubo por pontos, com raio variável e seção achatável. raio(t) -> r ou [r1, r2]. */
export function tubo(pontos, raio, passos = 10, lados = 6, { fechado = false, rep = [1, 1] } = {}) {
  const c = new THREE.CatmullRomCurve3(pontos.map(p => (p.isVector3 ? p : V(...p))), fechado, 'centripetal'), F = c.computeFrenetFrames(passos, fechado);
  const eixos = F.normals.map((n, i) => [c.getPointAt(i / passos), n, F.binormals[i]]);
  return superficie(lados, passos, (u, v) => {
    const [p, n, b] = eixos[Math.round(v * passos)], r = typeof raio === 'function' ? raio(v) : raio, [r1, r2] = Array.isArray(r) ? r : [r, r], a = u * 2 * PI, s = cos(a) * r1, t = sin(a) * r2;
    return [p.x + n.x * s + b.x * t, p.y + n.y * s + b.y * t, p.z + n.z * s + b.z * t];
  }, { fechaU: true, rep });
}
export const esfera = (r, x = 0, y = 0, z = 0, a = 10, b = 7, esc = [1, 1, 1]) => new THREE.SphereGeometry(r, a, b).scale(...esc).translate(x, y, z);
export const espelha = g => { // espelha em X sem virar a face do avesso
  const c = g.clone().scale(-1, 1, 1), i = c.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; return c;
};

// ---------- texturas ----------
// Paleta de acabamentos: uma textura mínima dá aspereza (G) e metal (B), assim tudo cabe num material só.
export const ACAB = { fosco: 0, pele: 1, brilho: 2, cromo: 3, ouro: 4, borracha: 5, couro: 6, vidro: 7 };
export const memo = new Map();
export const unico = (chave, faz) => { if (!memo.has(chave)) memo.set(chave, faz()); return memo.get(chave); };
export const texAcab = () => unico('texAcab', () => {
  const d = new Uint8Array([[.85, 0], [.52, 0], [.16, 0], [.12, 1], [.28, .9], [.9, 0], [.45, 0], [.05, .35]].flatMap(([r, m]) => [0, r * 255, m * 255, 255]));
  const t = new THREE.DataTexture(d, 8, 1); t.needsUpdate = true; return t;
});
/** Normal map repetível a partir de uma função de altura h(u,v). */
export function texNormal(chave, n, altura, forca) {
  return unico('n' + chave, () => {
    const h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), le = (x, y) => h[((y + n) % n) * n + (x + n) % n];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = altura(x / n, y / n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = V((le(x - 1, y) - le(x + 1, y)) * forca, (le(x, y - 1) - le(x, y + 1)) * forca, 1).normalize(), k = (y * n + x) * 4;
      d[k] = (v.x * .5 + .5) * 255; d[k + 1] = (v.y * .5 + .5) * 255; d[k + 2] = (v.z * .5 + .5) * 255; d[k + 3] = 255;
    }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  });
}
export const fios = (u, v) => { let s = 0; for (const [f, a, o] of [[5, .5, 0], [13, .35, 1.3], [29, .25, 4.1], [47, .15, 2.2]]) s += a * sin(2 * PI * (f * u + .12 * sin(2 * PI * v + o)) + o); return s; };
export const trama = (u, v) => sin(2 * PI * 16 * u) * .5 + sin(2 * PI * 16 * v) * .5;
export const pelagem = (u, v) => { let s = 0; for (const [f, g, o] of [[7, 2, 0], [11, -3, 2], [17, 4, 5], [23, -2, 1]]) s += sin(2 * PI * (f * u + g * v) + o + 1.5 * sin(2 * PI * 3 * v + o)); return s * .3; };
export function texCanvas(chave, w, h, pinta) {
  return unico('c' + chave, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
}
export const texOlho = (chave, tons) => texCanvas('olho' + chave, 256, 256, (x, w) => {
  const m = w / 2, circ = (cx, cy, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const b = x.createRadialGradient(m, m, w * .2, m, m, w * .5); b.addColorStop(0, '#f6efe8'); b.addColorStop(.7, '#e9dcd2'); b.addColorStop(1, '#c79f92'); x.fillStyle = b; x.fillRect(0, 0, w, w);
  const R = w * .268, g = x.createRadialGradient(m, m, R * .3, m, m, R); g.addColorStop(0, tons[1]); g.addColorStop(.45, tons[0]); g.addColorStop(.8, tons[1]); g.addColorStop(1, tons[2]);
  circ(m, m, R * 1.05, 'rgba(40,20,14,.45)'); circ(m, m, R, g);
  for (let i = 0; i < 90; i++) { const a = i * 2.39996, l = .62 + .3 * sin(i * 7.3) ** 2; x.strokeStyle = i % 3 ? 'rgba(20,8,4,.30)' : 'rgba(214,150,90,.26)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(m + cos(a) * R * .42, m + sin(a) * R * .42); x.lineTo(m + cos(a) * R * l, m + sin(a) * R * l); x.stroke(); }
  const luz = x.createRadialGradient(m + R * .25, m + R * .55, 0, m + R * .1, m + R * .45, R * .75); luz.addColorStop(0, 'rgba(214,140,80,.45)'); luz.addColorStop(1, 'rgba(214,140,80,0)'); circ(m, m, R * .94, luz); // luz que atravessa a íris por baixo
  circ(m, m, R * .43, '#070303');
  const s = x.createLinearGradient(0, m - R * 1.25, 0, m + R * .1); s.addColorStop(0, 'rgba(25,10,8,.80)'); s.addColorStop(1, 'rgba(25,10,8,0)'); x.fillStyle = s; x.fillRect(0, 0, w, m + R * .1); // sombra da pálpebra
  x.save(); x.translate(m - R * .36, m - R * .40); x.rotate(-.5); x.scale(1, .72); circ(0, 0, R * .21, '#ffffff'); x.restore(); circ(m + R * .40, m + R * .34, R * .075, 'rgba(255,255,255,.7)');
});

// ---------- materiais ----------
export const matGeral = () => unico('geral', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, roughnessMap: texAcab(), metalnessMap: texAcab(), side: THREE.DoubleSide }));
/** Luz mínima: devolve um pouco da própria cor, para pele e olhos seguirem legíveis no escuro. */
/** Modo Máximo: a luz entra na pele e sai avermelhada na virada da sombra (e atravessa orelha e nariz contra a luz). */
export const peleViva = (mat, onde = '1.') => { if (!MAXIMO) return mat; const antes = mat.onBeforeCompile, ch = mat.customProgramCacheKey(); mat.onBeforeCompile = (s, r) => { antes.call(mat, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `{float nl=dot(geometryNormal,directLight.direction);float md=${onde};vec3 env=pow(vec3(clamp((nl+.42)/1.42,0.,1.)),vec3(1.25,2.1,2.7));env=mix(vec3(max(nl,0.)),env,md);float tras=md*pow(clamp(dot(geometryViewDir,-normalize(directLight.direction+geometryNormal*.35)),0.,1.),5.)*.35;reflectedLight.directDiffuse+=directLight.color*(env+tras*vec3(1.,.28,.14))*BRDF_Lambert(material.diffuseColor);}`)); }; mat.customProgramCacheKey = () => ch + 'viva'; return mat; };
export const luzMinima = (mat, k) => { mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(3)};`); }; mat.customProgramCacheKey = () => 'min' + k; return mat; };
export const matPessoa = () => unico('pessoa', () => peleViva(luzMinima(matGeral().clone(), .06), 'step(abs(vRoughnessMapUv.x-.1875),.05)'));
export const matTecido = () => unico('tecido', () => luzMinima(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, normalMap: texNormal('trama', 128, trama, 1.1), normalScale: new THREE.Vector2(.16, .16), side: THREE.DoubleSide }), .03));
export const matCabelo = () => unico('cabelo', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .44, normalMap: texNormal('fios', 256, fios, 2.6), normalScale: new THREE.Vector2(.09, .09), side: THREE.DoubleSide }));
/** Fios penteados: u atravessa os fios, v corre ao longo deles. Devolve cor (reflexo por fio, alfa = "sorte" do fio) e normal. */
const texPenteado = () => unico('penteado', () => {
  const W = 512, H = 64, L = 8, R = sorteio(97), fino = Array.from({ length: L }, () => Float32Array.from({ length: W }, () => R())), grosso = Array.from({ length: L }, () => { const o = [R(0, 6), R(0, 6), R(0, 6)]; return Float32Array.from({ length: W }, (_, x) => .5 + (sin(x / W * 2 * PI * 9 + o[0]) + sin(x / W * 2 * PI * 17 + o[1]) + sin(x / W * 2 * PI * 31 + o[2])) / 6); });
  const le = (T, x, y) => { const f = y / H * L, a = floor(f), k = f - a, q = k * k * (3 - 2 * k), X = (x + W) % W; return mistura(T[a % L][X], T[(a + 1) % L][X], q); }, alt = (x, y) => { const Y = (y + H) % H; return le(fino, x, Y) * .30 + le(fino, x + 1, Y) * .25 + le(grosso, x, Y) * .9; };
  const cor = new Uint8Array(W * H * 4), nor = new Uint8Array(W * H * 4), n = V();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = (y * W + x) * 4, g = .66 + .16 * le(fino, x, y) + .20 * le(grosso, x, y); cor[k] = cor[k + 1] = cor[k + 2] = min(1, g) * 255; cor[k + 3] = (.25 + .75 * (.6 * le(fino, x, y) + .4 * le(grosso, x + 40, y))) * 255;
    n.set((alt(x - 1, y) - alt(x + 1, y)) * 1.5, 0, 1).normalize(); nor[k] = (n.x * .5 + .5) * 255; nor[k + 1] = 127; nor[k + 2] = (n.z * .5 + .5) * 255; nor[k + 3] = 255;
  }
  return [cor, nor].map(d => { const t = new THREE.DataTexture(d, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
});
export const matPenteado = () => unico('matPenteado', () => luzMinima(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .50, map: texPenteado()[0], normalMap: texPenteado()[1], normalScale: new THREE.Vector2(.55, .55), alphaTest: .5, side: THREE.DoubleSide }), .07));
/** Lado, em metros, do quadrado que o mapa de cachos cobre (couro cabeludo aberto num plano, topo no centro). */
export const MAPA_CACHO = .46;
const RISCA = { a: [.038, .092], b: [.031, -.026], r: .062 }; // risca lateral no mapa plano: da testa ao redemoinho
/** Sentido do penteado no mapa plano: f corre através dos fios (dá a volta na risca), d ao longo deles. */
export function noPente(X, Z, tras) {
  const { a, b, r } = RISCA, L = hypot(b[0] - a[0], b[1] - a[1]), ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L, x = X - a[0], z = Z - a[1], s = x * ex + z * ez, w = x * ez - z * ex, sc = lim(s, 0, L), d = hypot(s - sc, w), dir = w > 0, th = Math.asin(lim(abs(s - sc) / (d || 1))); // w > 0: lado comprido
  const vira = s > L ? (dir ? th : PI - th) : dir ? 0 : PI, f = s > L ? L + r * vira : s < 0 ? (dir ? -r * th : 2 * L + r * PI + r * th) : dir ? s : 2 * L + r * PI - s; return { f: f - tras * cos(vira) * d, d };
}
/** Relevo do social cacheado no mapa plano: mechas curtas em S com a ponta enrolada, deitadas umas sobre as outras no sentido do pente (vence a mais alta). Nos lados, fio reto e curto. */
export const relevoCacho = () => unico('relevoCacho', () => {
  const N = 640, H = new Float32Array(N * N), S = new Float32Array(N * N), T = new Float32Array(N * N).fill(1), R = sorteio(137), PF = .0125, PD = .0215, cel = new Map(), ruido = Float32Array.from({ length: 256 }, () => R()), le = x => { const f = x - floor(x / 256) * 256, a = f | 0, k = f - a; return ruido[a & 255] * (1 - k) + ruido[(a + 1) & 255] * k; };
  const mecha = (i, j) => { const k = i * 64 + j; let c = cel.get(k); if (!c) { c = { f: (i + R(-.25, .25)) * PF, d: (j + (i & 1) * .5 + R(-.22, .22)) * PD - .012, L: R(.038, .050), W: R(.0074, .0098), A: R(.0036, .0058), fa: R(0, 6.28), on: R(1.25, 1.8), g: (R() < .60 ? 1 : -1) * R(.013, .024), h: R(0, .0014), r: R(0, 256), t: R(.86, 1.10) }; cel.set(k, c); } return c; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = ((x + .5) / N - .5) * MAPA_CACHO, Z = ((y + .5) / N - .5) * MAPA_CACHO, r = hypot(X, Z), an = Math.atan2(X, Z); if (r > .235) continue; const w = 1 - rampa(.094, .116, r + .005 * sin(an * 9)), fr = r * 330;
    const reto = le(an * 200 + 4 * sin(r * 50)) * .5 + le(an * 90 + 40 + 3 * sin(r * 38)) * .5; let h = .0006 * reto, s = reto, tt = .5;
    if (w > 0) {
      const { f, d } = noPente(X, Z, .40), I = Math.round(f / PF), J = Math.round(d / PD); let m = -1;
      for (let i = I - 3; i <= I + 3; i++) for (let j = J - 2; j <= J + 1; j++) { if (j < -1) continue; const c = mecha(i + 8, j + 8), a = (d - c.d + PD * 8) / c.L, F = f - c.f + PF * 8; if (a < 0 || a > 1) continue;
        const e = F - c.A * sin(c.fa + a * c.on * 6.28) - c.g * a * a * a, la = c.W * (.55 + .45 * rampa(0, .25, a)) * (1 - a ** 4) + 1e-5, u = e / la; if (abs(u) > 1) continue;
        const g = (.0018 + .0040 * rampa(0, .35, a) + c.h) * (1 - u * u) ** .6 * (1 - .35 * a ** 3) + .0010 * a; if (g > m) { m = g; const q = u * la; s = le(c.r + q * 900) * .6 + le(c.r + 77 + q * 2100) * .4; tt = c.t * (.62 + .50 * gauss(a - .52, .24)) * (1 - .30 * u ** 4); } }
      h = mistura(.0006 * reto, max(m, 0) * 1.15 + .00085 * s, w); s = mistura(reto, s, w); tt = mistura(.80, m < 0 ? .45 : tt, w);
    } else tt = .80;
    const o = y * N + x; H[o] = h; S[o] = s; T[o] = tt;
  }
  return { N, H, S, T, em: (X, Z) => { const x = (X / MAPA_CACHO + .5) * N - .5, y = (Z / MAPA_CACHO + .5) * N - .5, a = lim(x | 0, 6, N - 8), b = lim(y | 0, 6, N - 8); let t = 0; for (let j = -4; j <= 5; j += 3) for (let i = -4; i <= 5; i += 3) t += H[(b + j) * N + a + i]; return t / 16; } }; // média: só o volume, sem os fios
});
export const matCacheado = () => unico('matCacheado', () => {
  const { N, H, S, T } = relevoCacho(), passo = MAPA_CACHO / N, cor = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4), n = V();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x, k = o * 4, xa = max(0, x - 1), xb = min(N - 1, x + 1), ya = max(0, y - 1), yb = min(N - 1, y + 1), h = H[o]; n.set((H[y * N + xa] - H[y * N + xb]) / (2 * passo) * .95, (H[ya * N + x] - H[yb * N + x]) / (2 * passo) * .95, 1).normalize();
    nor[k] = (n.x * .5 + .5) * 255; nor[k + 1] = (n.y * .5 + .5) * 255; nor[k + 2] = (n.z * .5 + .5) * 255; nor[k + 3] = 255; const r = hypot(x / N - .5, y / N - .5) * MAPA_CACHO, w = 1 - rampa(.088, .112, r), c = T[o] * (.74 + .48 * S[o]); cor[k] = cor[k + 1] = cor[k + 2] = min(1, c) * 255; cor[k + 3] = (.25 + .75 * lim(.35 * S[o] + .65 * mistura(S[o], rampa(.0005, .0060, h), w))) * 255; }
  const [m, nm] = [cor, nor].map(d => { const t = new THREE.DataTexture(d, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
  return luzMinima(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .60, map: m, normalMap: nm, normalScale: new THREE.Vector2(1, 1), alphaTest: .5, side: THREE.DoubleSide }), .07);
});
export const matPelo = () => unico('pelo', () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, normalMap: texNormal('pelagem', 256, pelagem, 2.5), normalScale: new THREE.Vector2(.4, .4), side: THREE.DoubleSide });
  // tufos usam a normal do corpo dos dois lados da folha: não vira a normal no verso
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; return m;
});
export const matOlho = (chave, tons) => unico('olho' + chave, () => luzMinima(new THREE.MeshStandardMaterial({ map: texOlho(chave, tons), roughness: .12 }), .06));
export const matLente = () => unico('lente', () => new THREE.MeshStandardMaterial({ color: '#dff1ff', transparent: true, opacity: .13, roughness: .04, metalness: .2, depthWrite: false }));

// ---------- montador ----------
/** Junta peças por material. Cada peça leva cor por vértice, acabamento e (se houver) pesos de osso. */
export class Montador {
  constructor(ossos = null) { this.grupos = new Map(); this.ossos = ossos; }
  /** alfa: opacidade por vértice (só em material com alphaTest). cor: '#hex' ou (p, n) => Color/'#hex'. acab: nome em ACAB (só no material geral). peso: osso ou p => [[osso, peso]...] */
  por(geo, material, cor, { acab = null, peso = null, alfa = null } = {}) {
    const g = new THREE.BufferGeometry(), P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, n = P.count, c = new THREE.Color();
    g.setAttribute('position', P); g.setAttribute('normal', N);
    const uv = new Float32Array(n * 2), cores = new Float32Array(n * 3), p = V(), nn = V();
    const si = this.ossos && new Uint16Array(n * 4), sw = this.ossos && new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(P, i); nn.fromBufferAttribute(N, i);
      if (acab) { uv[i * 2] = (ACAB[acab] + .5) / 8; uv[i * 2 + 1] = .5; } else if (U) { uv[i * 2] = U.getX(i); uv[i * 2 + 1] = U.getY(i); }
      c.set(typeof cor === 'function' ? cor(p, nn, i) : cor); cores[i * 3] = c.r; cores[i * 3 + 1] = c.g; cores[i * 3 + 2] = c.b;
      if (this.ossos) { const w = typeof peso === 'function' ? peso(p) : [[peso, 1]]; w.forEach(([o, v], k) => { si[i * 4 + k] = this.ossos.indice[o]; sw[i * 4 + k] = v; }); }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', alfa ? new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? alfa[i >> 2] : cores[(i >> 2) * 3 + i % 4])), 4) : new THREE.BufferAttribute(cores, 3));
    if (this.ossos) { g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
    g.setIndex(geo.index ? [...geo.index.array] : [...Array(n).keys()]);
    if (!this.grupos.has(material)) this.grupos.set(material, []); this.grupos.get(material).push(g); return this;
  }
  /** Devolve [[geometria, material]...] já unidas. */
  unir() { return [...this.grupos].map(([m, l]) => [mergeGeometries(l), m]); }
}
export class Esqueleto {
  constructor() { this.lista = []; this.indice = {}; this.o = {}; this.base = {}; }
  /** Osso com posição absoluta na pose de montagem. */
  osso(nome, pai, x, y, z) {
    const b = new THREE.Bone(), p = pai ? this.base[pai] : V(0, 0, 0); b.name = nome; this.base[nome] = V(x, y, z); b.position.set(x - p.x, y - p.y, z - p.z);
    if (pai) this.o[pai].add(b); this.indice[nome] = this.lista.length; this.lista.push(b); this.o[nome] = b; return b;
  }
  montar(grupo, montador) {
    const raiz = this.lista[0]; grupo.add(raiz); grupo.updateMatrixWorld(true); const esq = new THREE.Skeleton(this.lista);
    for (const [g, m] of montador.unir()) { this.malha(grupo, esq, g, m); }
    return esq;
  }
  malha(grupo, esq, g, m) { const s = new THREE.SkinnedMesh(g, m); s.bind(esq, new THREE.Matrix4()); s.castShadow = !m.transparent; s.receiveShadow = !m.transparent; s.frustumCulled = false; grupo.add(s); return s; }
}
export const entre = (alto, baixo, y0, y1) => p => { const w = rampa(y0, y1, p.y); return [[alto, 1 - w], [baixo, w]]; }; // acima de y0 é "alto", abaixo de y1 é "baixo"
export const escurece = (cor, k) => new THREE.Color(cor).multiplyScalar(k);
export const mescla = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), lim(t));
export { THREE, mergeGeometries };
