// Missão 4, "Carona do Lucas": a ponte no poeirão, o pátio da carreta, a pista de pouso e o porão do cargueiro. Lugares separados, só o que se vê existe.
// Ponte e pista não têm fim: o pedaço que está em volta anda junto, de módulo em módulo, sempre no mesmo desenho. O chão nunca pula.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { obra, tela, limites } from './shopping.js';
const PI = Math.PI, { min, max, sin, cos, abs } = Math;
export const PONTE = { x: 2000, z: 0 }, PATIO = { x: 3000, z: 0 }, PISTA = { x: 4000, z: 0 }, PORAO = { x: 5000, z: 0 };
export const MOD_PONTE = 96, MOD_PISTA = 120;
let sem = 91; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;

// ---------- peças soltas: tudo numa malha por material, cor no vértice ----------
const MATS = {}; const mat = k => MATS[k] ||= k === 'luz' ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: k === 'liso' ? .38 : .82, metalness: k === 'liso' ? .12 : 0, envMapIntensity: .7 });
export function peca(lista) {
  const g = new THREE.Group(), b = {}, Q = new THREE.Matrix4(), K = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(); g.userData.inteiro = true;
  for (const [m, geo, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = 1] of lista) { let q = geo.index ? geo.toNonIndexed() : geo; for (const a of Object.keys(q.attributes)) if (a !== 'position' && a !== 'normal') q.deleteAttribute(a); q.applyMatrix4(Q.compose(new THREE.Vector3(x, y, z), K.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); C.set(cor); const n = q.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([C.r * k, C.g * k, C.b * k], i * 3); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); (b[m] ||= []).push(q); }
  for (const m in b) { const q = new THREE.Mesh(mergeGeometries(b[m]), mat(m)); q.castShadow = q.receiveShadow = m !== 'luz'; g.add(q); } mat('luz').color.setScalar(2.2); return g;
}
const cx = (w, h, d) => new THREE.BoxGeometry(w, h, d), rolo = (r, h, r2 = r, n = 16) => new THREE.CylinderGeometry(r2, r, h, n);
const letra = (nome, cor, fundo) => { const t = tela(512, 128, (g, w, h) => { if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h); g.fillStyle = cor; g.font = '900 104px Impact,"Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, w / 2, h / 2 + 6, w - 24); }), m = new THREE.MeshBasicMaterial({ map: t, transparent: !fundo, side: THREE.DoubleSide, depthWrite: !!fundo }); m.color.setScalar(1.25); return m; };

/** A carreta da CLARÃO: uma estação de roubar tempo em cima de rodas. Frente em +z. pivo: tomba em volta das rodas da direita. */
export function criarCarreta() {
  const L = [], roda = (x, z) => { L.push(['fosco', rolo(.52, .36, .52, 18), '#0d0d12', x, .52, z, 0, 0, PI / 2], ['liso', rolo(.26, .38, .26, 12), '#c9ced8', x, .52, z, 0, 0, PI / 2]); };
  L.push(['liso', cx(2.6, .34, 11.6), '#1d2230', 0, 1.15, -1.6], ['liso', cx(2.5, 2.2, 6.4), '#0f5a3a', 0, 2.42, -3.9], ['liso', cx(2.56, .16, 6.46), '#39ff9a', 0, 3.1, -3.9], ['fosco', cx(2.3, .12, 6.2), '#0a2c20', 0, 3.56, -3.9]);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) L.push(['liso', cx(.06, 1.9, .10), '#0a3d28', s * 1.27, 2.42, -6.7 + i * .7]);
  L.push(['liso', cx(2.4, 2.3, 2.2), '#d9dde8', 0, 2.05, 6.0], ['liso', cx(2.3, .9, .10), '#0b0f1c', 0, 2.62, 7.10], ['liso', cx(2.45, .5, .7), '#aeb6c6', 0, 1.0, 7.2], ['liso', cx(2.2, .55, 1.4), '#0f5a3a', 0, 3.4, 5.7]); for (const s of [-1, 1]) L.push(['luz', cx(.42, .22, .06), '#fff3d0', s * .84, 1.12, 7.56, 0, 0, 0, 1.2], ['luz', cx(.30, .16, .06), '#ff2436', s * 1.0, 1.2, -7.42], ['liso', rolo(.09, 2.7), '#c9ced8', s * 1.26, 2.9, 4.75], ['liso', cx(.05, .9, .34), '#1d2230', s * 1.4, 2.5, 6.8]);
  for (const s of [-1, 1]) for (const z of [6.2, 3.7, 2.7, -4.6, -5.8]) roda(s * 1.1, z);
  // a antena que puxa: base, braço e três anéis
  L.push(['liso', rolo(.85, .7, .65, 20), '#2a3148', 0, 1.65, 1.0], ['liso', rolo(.20, 3.4, .16), '#c9ced8', 0, 3.4, 1.0]); for (const [y, r] of [[3.2, .95], [4.0, .74], [4.7, .52]]) L.push(['liso', new THREE.TorusGeometry(r, .09, 10, 30), '#7f8aa6', 0, y, 1.0, PI / 2], ['luz', new THREE.TorusGeometry(r * .82, .035, 8, 30), '#b45cff', 0, y, 1.0, PI / 2]); L.push(['luz', new THREE.SphereGeometry(.24, 14, 10), '#d59bff', 0, 5.3, 1.0]);
  const p = peca(L); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.2), criarCarreta.l ||= letra('CLARÃO', '#eafff4')); m.position.set(s * 1.30, 2.3, -3.9); m.rotation.y = s * PI / 2; p.add(m); }
  const g = new THREE.Group(), pivo = new THREE.Group(); g.name = 'carreta'; g.userData.inteiro = true; pivo.position.x = 1.3; p.position.x = -1.3; pivo.add(p); g.add(pivo); return { grupo: g, pivo };
}

/** O cargueiro. Origem na ponta da rampa de trás, nariz em +z. */
export function criarAviao() {
  const perfil = [[.05, 36], [.9, 35.6], [1.7, 34.4], [2.35, 32.4], [2.75, 29.5], [2.9, 26], [2.9, 13], [2.8, 9], [2.45, 5.6]], casco = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 30).rotateX(PI / 2), L = []; casco.index && casco.computeVertexNormals();
  L.push(['liso', casco, '#c3c9da', 0, 4.35, 0], ['liso', cx(5.0, .3, 7.4), '#9aa2b8', 0, 1.55, 9.2], ['liso', cx(3.6, 1.6, 9), '#c3c9da', 0, 6.4, 1.2, .16], ['liso', cx(.42, 6.6, 3.4), '#0f5a3a', 0, 9.6, -1.6, -.22], ['liso', cx(11.5, .28, 2.3), '#c3c9da', 0, 12.6, -2.6]);
  L.push(['liso', cx(34, .42, 4.0), '#aeb5c9', 0, 7.0, 20], ['liso', cx(34, .10, .5), '#39ff9a', 0, 7.24, 18.4], ['fosco', cx(4.6, .16, 26), '#2a3148', 0, 1.95, 18]);
  for (const x of [-12.2, -7.2, 7.2, 12.2]) L.push(['liso', rolo(.62, 3.6, .48, 18), '#9aa2b8', x, 6.4, 21.4, PI / 2], ['liso', new THREE.SphereGeometry(.34, 12, 8), '#ffb300', x, 6.4, 23.3]);
  for (const [x, z] of [[-2.3, 15], [2.3, 15], [-2.3, 17], [2.3, 17], [-.4, 30], [.4, 30]]) L.push(['fosco', rolo(.62, .42, .62, 18), '#0d0d12', x, .62, z, 0, 0, PI / 2], ['liso', cx(.2, 1.6, .2), '#7f8aa6', x * .9, 1.5, z]);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) L.push(['liso', new THREE.CircleGeometry(.24, 14), '#0b0f1c', s * 2.915, 4.9, 14 + i * 2.6, 0, s * PI / 2]); L.push(['liso', cx(2.9, .8, .3), '#0b0f1c', 0, 5.5, 33.4, -.75]);
  // porão aceso: paredes por dentro, moldura e a rampa
  for (const s of [-1, 1]) L.push(['fosco', cx(.12, 3.9, 8), '#4a3a5e', s * 2.28, 3.9, 9.4], ['luz', cx(.10, 3.6, .12), '#39ff9a', s * 2.2, 3.8, 5.5], ['luz', cx(.08, .08, 7.6), '#ffb765', s * 2.15, 5.5, 9.4]); L.push(['fosco', cx(4.6, 4.2, .1), '#6a4a3a', 0, 3.8, 13.2], ['luz', cx(4.3, .12, .12), '#39ff9a', 0, 5.7, 5.4], ['luz', cx(3.4, .9, .05), '#ffb765', 0, 4.7, 13.1, 0, 0, 0, .35]);
  L.push(['liso', cx(4.3, .18, 6.0), '#6d7690', 0, .98, 2.85, -.312], ['luz', cx(.16, .05, 5.9), '#ffb300', -2.05, 1.09, 2.85, -.312], ['luz', cx(.16, .05, 5.9), '#ffb300', 2.05, 1.09, 2.85, -.312]); for (let i = 0; i < 6; i++) L.push(['fosco', cx(3.8, .05, .12), '#23283a', 0, .32 + i * .30, .7 + i * .93, -.312]);
  const p = peca(L), hel = []; for (const x of [-12.2, -7.2, 7.2, 12.2]) { const h = peca([['fosco', cx(4.2, .24, .05), '#1d2230'], ['fosco', cx(.24, 4.2, .05), '#1d2230']]), d = new THREE.Mesh(new THREE.CircleGeometry(2.1, 28), criarAviao.d ||= new THREE.MeshBasicMaterial({ color: '#cfd6ea', transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false })); h.position.set(x, 6.4, 23.45); h.add(d); p.add(h); hel.push(h); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.1), criarAviao.l ||= letra('CLARÃO', '#0f5a3a')); m.position.set(s * 2.96, 4.3, 23); m.rotation.y = s * PI / 2; p.add(m); }
  p.name = 'aviao'; return { grupo: p, gira(a) { hel.forEach((h, i) => { h.rotation.z = a * (i % 2 ? 1 : -1); }); } };
}
export const criarCaixote = () => peca([['fosco', cx(1.7, 1.5, 1.7), '#b8803c', 0, .75, 0], ...[-1, 1].flatMap(s => [['fosco', cx(1.78, .16, 1.78), '#7d5222', 0, .75 + s * .66, 0], ['fosco', cx(.16, 1.5, 1.78), '#7d5222', s * .82, .75, 0]]), ['liso', cx(1.2, .44, 1.80), '#0f5a3a', 0, .78, 0], ['luz', cx(1.0, .16, 1.82), '#39ff9a', 0, .78, 0, 0, 0, 0, .8], ['luz', cx(1.82, .10, .5), '#ffb300', 0, 1.38, 0, 0, 0, 0, .6]]);

export function criarLugares4(cena) {
  const lugar = {}; const faz = (nome, base, op, monta) => { let pronto = null; Object.defineProperty(lugar, nome, { enumerable: true, get() { if (pronto) return pronto; const o = obra(cena, base, nome); monta(o); pronto = Object.assign(o, { base, raio: 420, dist: 4.4, fora: true, aberto: true, ...op, lim: limites(base, ...op.lim) }); pronto.dentro = pronto.fora ? (x, z) => { for (const c of o.COL) if (!c.baixo && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return true; return false; } : o.dentro(pronto.lim); pronto.anda_ = z => { const m = op.mod; if (m) o.grupo.position.z = Math.floor((z - base.z) / m) * m + base.z; }; return pronto; } }); };

  // ---------- a ponte ----------
  faz('ponte', PONTE, { lim: [-6.6, 6.6, -20, 9e5], mod: MOD_PONTE, luzes: [[6, 8, 24], [0, 7, 0]] }, o => {
    const M = MOD_PONTE; for (let k = -1; k < 4; k++) { const z0 = k * M, zc = z0 + M / 2;
      o.cx('fosco', '#4a4a58', 0, -.25, zc, 15.2, .5, M); o.cx('fosco', '#6b6679', 0, -1.3, zc, 16.6, 1.6, M);
      for (const s of [-1, 1]) { o.cx('fosco', '#d9d2e4', s * 7.75, .45, zc, .4, .9, M); o.cx('liso', '#8f97b4', s * 7.75, 1.12, zc, .12, .12, M); o.cx('luz', '#ffb300', s * 7.05, .03, zc, .14, .03, M, 0, .22); for (let i = 0; i < 4; i++) { const z = z0 + 12 + i * 24; o.rolo('liso', '#3a3f58', s * 8.0, 4, z, .10, 8, .07, 8); o.cx('liso', '#3a3f58', s * 7.0, 7.95, z, 2.1, .12, .16); o.cx('luz', '#ffd39a', s * 6.2, 7.86, z, .9, .08, .3, 0, 1); o.lampada(s * 6.2, 7.0, z, '#ffb870', 2.6); } }
      for (let i = 0; i < 12; i++) o.cx('liso', '#f3ecff', 0, .012, z0 + 4 + i * 8, .18, .02, 4); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) o.cx('liso', '#d9d2e4', s * 3.4, .012, z0 + 6 + i * 12, .13, .02, 4.4);
      for (let i = 0; i < 4; i++) o.cx('fosco', '#2f2f3c', 0, .008, z0 + i * 24, 15, .02, .22);
      // torre estaiada no meio do módulo
      const T = 84; for (const s of [-1, 1]) { o.poe('fosco', new THREE.BoxGeometry(1.5, 46, 2), '#e8e0f2', s * 6.6, 21, z0 + T, 0, 0, s * .085); o.cx('fosco', '#cfc6dd', s * 9.2, -5, z0 + T, 2.6, 9, 3); } o.cx('fosco', '#e8e0f2', 0, 15.4, z0 + T, 15, 1.8, 1.9); o.cx('fosco', '#e8e0f2', 0, 40, z0 + T, 7, 3, 2.2); o.cx('luz', '#ff4030', 0, 46, z0 + T, .8, .8, .8);
      for (let i = 1; i < 6; i++) for (const s of [-1, 1]) for (const l of [-1, 1]) { const a = new THREE.Vector3(l * 4.4, 41 - i * 1.2, z0 + T), b = new THREE.Vector3(l * 7.9, .8, z0 + T + s * i * 8), d = b.clone().sub(a), g = new THREE.CylinderGeometry(.07, .07, d.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); o.poe('liso', g, '#fff2df', (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }
      // a outra margem: mata baixa e uma luz ou outra
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const h = 9 + rnd() * 12; o.cx('fosco', i % 2 ? '#1c1f4a' : '#23205a', s * (250 + rnd() * 40), h / 2 - 18, z0 + i * 11 + 5, 26, h, 14); if (i % 3 === 0) o.cx('luz', '#ffb870', s * 236, -8 + rnd() * 4, z0 + i * 11, .5, .5, .8); } }
    o.poe('liso', new THREE.PlaneGeometry(900, MOD_PONTE * 5).rotateX(-PI / 2), '#161650', 0, -18, MOD_PONTE * 1.5); o.fecha([.055, .05, .12]); o.malhas.fosco.material.roughness = .72;
  });

  // ---------- o pátio ----------
  faz('patio', PATIO, { lim: [-29, 29, -29, 29], raio: 200, luzes: [[14, 9, 14], [0, 8, 0]] }, o => {
    const g = new THREE.PlaneGeometry(64, 64, 32, 32).rotateX(-PI / 2).toNonIndexed(); o.poe('fosco', g, '#ffffff', 0, 0, 0); { const t = g.attributes.color, P = g.attributes.position, c = new THREE.Color(); for (let i = 0; i < P.count; i += 6) { const a = (Math.floor(P.getX(i) / 8) + Math.floor(P.getZ(i) / 8)) & 1; c.set(a ? '#6f6a80' : '#777189').multiplyScalar(.9 + rnd() * .16); for (let k = 0; k < 6; k++) t.setXYZ(i + k, c.r, c.g, c.b); } }
    o.poe('fosco', new THREE.PlaneGeometry(700, 700).rotateX(-PI / 2), '#2a2348', 0, -.06, 0); const COR = ['#c2183f', '#1f5fb8', '#0f7a4a', '#d98a1e', '#7a3fae', '#d9dde8']; let i = 0;
    for (const [x, z, ry] of [[-24, -32, 0], [-10, -32, 0], [4, -32, 0], [18, -32, 0], [-32, -20, 1], [-32, -6, 1], [-32, 8, 1], [32, -22, 1], [32, -8, 1], [32, 6, 1], [32, 20, 1], [-20, 32, 0], [-6, 32, 0], [20, 32, 0]]) for (let n = 0; n < (i % 3 ? 1 : 2); n++) { const w = ry ? 2.6 : 12.2, d = ry ? 12.2 : 2.6, c = COR[(i + n * 2) % 6]; o.cx('liso', c, x, 1.35 + n * 2.7, z, w, 2.66, d); for (let k = 0; k < 12; k++) { const q = -5.6 + k * 1.02; o.cx('liso', new THREE.Color(c).multiplyScalar(.7), ry ? x - Math.sign(x) * 1.33 : x + q, 1.35 + n * 2.7, ry ? z + q : z - Math.sign(z) * 1.33, ry ? .06 : .16, 2.4, ry ? .16 : .06); } if (n === 0) i++; }
    for (const [x, z] of [[-26, -26], [26, -26], [-26, 26], [26, 26]]) { o.rolo('liso', '#3a3f58', x, 5, z, .16, 10, .10, 10); for (const s of [-1, 1]) o.cx('luz', '#dfe6ff', x + s * .7, 9.9, z, 1.1, .3, .5); o.lampada(x * .92, 8.2, z * .92, '#b9c6ff', 6.5); o.lampada(x * .55, 6, z * .55, '#a9b8ff', 3.2); }
    for (let k = 0; k < 34; k++) { const a = k / 34 * 6.283, r = 120 + rnd() * 50, h = 9 + rnd() * 12; o.poe('fosco', new THREE.BoxGeometry(30, h, 14), k % 2 ? '#1c1846' : '#231c55', sin(a) * r, h / 2 - 1, cos(a) * r, 0, a); }
    for (let k = 0; k < 40; k++) { const a = rnd() * 6.283, r = 6 + rnd() * 22; o.poe('fosco', new THREE.CircleGeometry(.6 + rnd() * 1.8, 28).scale(1, .5, 1).rotateX(-PI / 2), '#3d3350', sin(a) * r, .012 + k * .0004, cos(a) * r, 0, rnd() * 3); }
    o.fecha([.05, .05, .13]);
  });

  // ---------- a pista ----------
  faz('pista', PISTA, { lim: [-20, 20, -20, 9e5], mod: MOD_PISTA, luzes: [[-20, 9, 30], [0, 8, 0]] }, o => {
    const M = MOD_PISTA; for (let k = -1; k < 4; k++) { const z0 = k * M, zc = z0 + M / 2;
      o.cx('fosco', '#5b5668', 0, -.2, zc, 44, .4, M); for (let i = 0; i < 4; i++) o.cx('liso', '#f3ecff', 0, .012, z0 + 8 + i * 30, .9, .02, 15); for (const s of [-1, 1]) { o.cx('liso', '#f3ecff', s * 20.4, .012, zc, .8, .02, M); for (let i = 0; i < 6; i++) { o.rolo('liso', '#2a3148', s * 21.4, .16, z0 + 10 + i * 20, .10, .32, .08, 8); o.cx('luz', '#ffe9b8', s * 21.4, .40, z0 + 10 + i * 20, .3, .18, .3); o.lampada(s * 21, .8, z0 + 10 + i * 20, '#ffcf8a', 1.3); } for (let i = 0; i < 3; i++) o.cx('liso', '#f3ecff', s * 7, .012, z0 + 20 + i * 40, .5, .02, 9); }
      o.cx('luz', '#39ff9a', 0, .03, z0, 40, .02, .18, 0, .3);
      for (const s of [-1, 1]) { o.cx('fosco', '#4a3f6e', s * 130, -.25, zc, 216, .4, M); for (let i = 0; i < 12; i++) { const h = 8 + rnd() * 9; o.cx('fosco', i % 2 ? '#2c2560' : '#342a6c', s * (150 + rnd() * 26), h / 2, z0 + i * 10 + 5, 22, h, 12); } }
      o.cx('liso', '#8f97b4', 48, 5, z0 + 60, 26, 10, 34); o.poe('liso', new THREE.CylinderGeometry(13, 13, 34, 20, 1, false, -PI / 2, PI).rotateX(PI / 2).scale(1, .36, 1), '#c3c9da', 48, 10, z0 + 60); o.cx('luz', '#ffc98a', 34.9, 3.8, z0 + 60, .1, 7, 22, 0, .30); o.cx('luz', '#39ff9a', 34.8, 8.6, z0 + 60, .1, .3, 26); o.lampada(32, 4, z0 + 60, '#ffb870', 5);
      o.rolo('liso', '#5a6280', -46, 9, z0 + 30, .5, 18, .4, 12); o.rolo('liso', '#d9dde8', -46, 19, z0 + 30, 2.2, 3, 3, 14); o.rolo('luz', '#7ab8ff', -46, 19.4, z0 + 30, 2.75, 1.1, 2.9, 14, 0, 0, .5); }
    o.fecha([.07, .06, .13]);
  });

  // ---------- o porão ----------
  faz('porao', PORAO, { lim: [-4.5, 4.5, -12.4, 12.4], raio: 60, dist: 3.9, fora: false, aberto: false, anda: [4.6, 7.4], luzes: [[0, 4.6, 0], [0, 4.4, 5]] }, o => {
    o.cx('fosco', '#4a5068', 0, -.1, 0, 10, .2, 27); for (let i = 0; i < 26; i++) o.cx('liso', '#5d6480', 0, .008, -12.5 + i, 9.6, .02, .08); for (const x of [-3, 0, 3]) for (const s of [-1, 1]) o.cx('liso', '#ffb300', x + s * 1.2, .014, 0, .08, .02, 25);
    const seg = 9, R = 5; for (const s of [-1, 1]) { o.cx('fosco', '#7c84a4', s * 4.95, 1.2, 0, .14, 2.4, 27); for (let i = 0; i < seg; i++) { const a = (i + .5) / seg * PI / 2; o.poe('fosco', new THREE.BoxGeometry(.14, R * PI / 2 / seg + .06, 27), '#737b9c', s * cos(a) * R, 2.4 + sin(a) * R * .62, 0, 0, 0, s * (a * .86)); } o.bate(s * 5.1, 0, .4, 27).fina = true; }
    for (let i = 0; i < 9; i++) { const z = -12 + i * 3; for (const s of [-1, 1]) { o.cx('liso', '#c3c9da', s * 4.78, 1.4, z, .22, 2.8, .26); o.poe('liso', new THREE.BoxGeometry(3.6, .2, .24), '#c3c9da', s * 3.2, 4.1, z, 0, 0, -s * .72); } o.cx('liso', '#c3c9da', 0, 5.32, z, 4.2, .22, .26); if (i % 2) { o.cx('luz', '#ffd9a0', 0, 5.16, z, 1.6, .06, .3); o.lampada(0, 4.6, z, '#ffc88a', 3.4); } else { o.cx('luz', '#ff3b4f', -4.6, 2.9, z, .08, .14, .4); o.lampada(-4.2, 2.8, z, '#ff4a5a', .9); } }
    o.fina('#5d6480', 0, -13, 10, 5.6, '+z'); o.fina('#6a7190', 0, 13, 10, 5.6, '-z'); for (const [z, c] of [[-12.9, '#39ff9a'], [12.9, '#ffb300']]) { o.cx('luz', c, 0, 4.3, z, 3, .1, .06); o.lampada(0, 3.8, z * .95, c, 1.4); } o.cx('liso', '#2a3148', 0, 1.1, 12.9, 1.3, 2.2, .1);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { o.cx('fosco', '#c2183f', s * 4.55, .55, -9 + i * 6, .5, .1, 2.2); o.cx('fosco', '#8a1230', s * 4.78, 1.05, -9 + i * 6, .08, .9, 2.2); }
    o.fecha([.05, .05, .11]);
  });
  return lugar;
}
