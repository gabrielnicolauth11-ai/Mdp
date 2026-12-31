// O canal proibido, a oeste: barranco de barro com mata fechada, palafitas, troncos, trapiche com geradores embalados e o laboratório que pulsa verde e violeta.
// O desenho do canal é uma função só (dentroDaTerra): a malha, as árvores e os colisores saem todos dela.
import { criarArmas } from './armas.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, Obra, comMundo, sorteio, espelha, LAB } from './util.js';
import { Copias, registra, testes } from './visivel.js';
import { folhagem, plantas, geoPalmeira, geoArvore } from './natureza.js';
import { folhaPalmeira, ramalhete } from './texturas.js';

// Meio do canal (x, z, meia largura), da boca de entrada até a saída para o rio
const EIXO = (() => { const P = [[-188, -290, 12], [-205, -292, 10], [-225, -296, 9.4], [-248, -298.5, 9.4], [-270, -299.5, 9.4], [-284, -297, 9.6], [-291, -288, 9.6], [-292, -276, 9.2], [-292, -262, 9.4], [-292, -246, 13]], l = [], c = (a, b, d, e, t) => .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 6; k++) l.push([0, 1, 2].map(j => c(a[j], b[j], d[j], e[j], k / 6))); } l.push(P[P.length - 1]); return l; })();
export const ROTA_CANAL = EIXO.map(([x, z]) => ({ x, z }));
const bloco = (x, z, x0, x1, z0, z1, r) => { const dx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, dz = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + r; return Math.min(Math.max(dx, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) - r; };
const onda = (x, z) => Math.sin(x * .31 + z * .17) * .7 + Math.sin(x * .13 - z * .29 + 2) * .8;
/** Metros para dentro da terra (negativo = água). */
export function dentroDaTerra(x, z) {
  let agua = 1e9; for (const [a, b, w] of EIXO) agua = Math.min(agua, Math.hypot(x - a, z - b) - w);
  const n = onda(x, z), terra = Math.max(-bloco(x, z, -352, -186, -374, -301.5, 14) + n, -bloco(x, z, -352, -300.8, -374, -256, 12) + n * .6, -bloco(x, z, -283.5, -212, -286.5, -262.5, 10) + n * .7);
  return Math.min(terra, agua, bloco(x, z, -262, -224, -313.5, -296, 3)); // o último é a enseada do trapiche
}

const TRONCOS = [[-218, -302.6, .5, 4.2], [-222, -286.9, -.6, 3.6], [-246, -289.6, 2.6, 3.4], [-277, -308.3, .9, 3.8], [-281.6, -288.5, -1.1, 3], [-300.6, -281, 1.9, 3.6], [-283.6, -268, .3, 3.2]]; // x, z, giro, comprimento: rente às margens, o meio fica livre
const BARCOS = [[-234.5, -305.4, 1.6, .56], [-272, -305.8, 1.45, .5]], TRAPICHE = [-246, -226, -313, -308.4];
export const COLISORES_CANAL = (() => {
  const l = [], P = 5, dentro = .35, junta = q => { const u = l[l.length - 1]; if (u && u.eixo === q.eixo && Math.abs(u.z0 - q.z0) < 1.1 && Math.abs(u.z1 - q.z1) < 1.1 && Math.abs(u.x1 - q.x0) < .01) { u.x1 = q.x1; u.z0 = Math.min(u.z0, q.z0); u.z1 = Math.max(u.z1, q.z1); } else l.push(q); };
  for (let x = -305; x < -180; x += P) { let z1 = null; for (let z = -374; z < -285; z += .5) { if (dentroDaTerra(x + P / 2, z) > dentro) z1 = z; else if (z1 !== null && z > -340) break; } if (z1 !== null && z1 > -331) junta({ x0: x, x1: x + P, z0: -374, z1, eixo: 'n' }); }
  for (let x = -290; x < -205; x += P) { let a = null, b = null; for (let z = -291; z < -255; z += .5) if (dentroDaTerra(x + P / 2, z) > dentro) { a ??= z; b = z; } if (a !== null) junta({ x0: x, x1: x + P, z0: a, z1: b, eixo: 'i' }); }
  l.forEach(q => { delete q.eixo; });
  l.push({ x0: TRAPICHE[0] - .3, x1: TRAPICHE[1] + .3, z0: TRAPICHE[2], z1: TRAPICHE[3] + .3 }, { x0: -258.5, x1: -249.5, z0: -316, z1: -308.6 }); // trapiche e o tanque do laboratório
  for (const [x, z, r, e] of BARCOS) { const s = Math.abs(Math.sin(r)), c = Math.abs(Math.cos(r)), w = (10 * s + 2.7 * c) * e, d = (10 * c + 2.7 * s) * e; l.push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d }); }
  for (const [x, z, r, c] of TRONCOS) { const w = Math.abs(Math.sin(r)) * c / 2 + .35, d = Math.abs(Math.cos(r)) * c / 2 + .35; l.push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d }); }
  return l;
})();

export function criarCanal(cena, { reboco, brilhos, barco }) {
  const rnd = sorteio(2025), malhas = [], poe = (g, m, { sombra = true, espelho = true } = {}) => { const q = new THREE.Mesh(g, m); q.castShadow = sombra; q.receiveShadow = true; if (espelho) espelha(q); cena.add(q); malhas.push(q); return q; };
  const altura = (x, z) => { const s = dentroDaTerra(x, z), S = THREE.MathUtils.smoothstep; return -1.5 + 3 * S(s, -1.6, 1.9) + 1.5 * S(s, 2, 14) + (s > .5 ? .22 * Math.sin(x * .9) * Math.sin(z * .8 + 1) : 0); };

  // ---------- terra: barranco alto de barro vermelho, capim em cima ----------
  { const X0 = -352, Z0 = -374, NX = 86, NZ = 62, dx = 170 / NX, dz = 122 / NZ, p = [], c = [], idx = [], H = [], barro = new THREE.Color('#a4502c'), umido = new THREE.Color('#3b1a2c'), capim = new THREE.Color('#3f7a34'), q = new THREE.Color();
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = X0 + i * dx, z = Z0 + j * dz, y = altura(x, z); H.push(y); p.push(x, y, z); q.copy(umido).lerp(barro, THREE.MathUtils.smoothstep(y, -.3, .6)).lerp(capim, THREE.MathUtils.smoothstep(y, 1.1, 1.75)); c.push(q.r, q.g, q.b); }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, d = a + NX + 1, e = d + 1; if (Math.max(H[a], H[b], H[d], H[e]) < -.6) continue; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    poe(g, comMundo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), { cor: 'float t1=texture2D(uRuido,vMundo.xz*.06).r,t2=texture2D(uRuido,vec2(vMundo.x+vMundo.z,vMundo.y*2.6)*.11).g;diffuseColor.rgb*=(.55+.9*t1)*(.7+.6*t2);diffuseColor.rgb*=mix(.45,1.,smoothstep(-.25,.35,vMundo.y));', rug: 'roughnessFactor=mix(.25,roughnessFactor,smoothstep(-.2,.35,vMundo.y));', emissao: 'totalEmissiveRadiance+=diffuseColor.rgb*luzLab(vMundo)*1.5;' }), { sombra: false, espelho: false }); }

  // ---------- mata: árvore alta, açaizeiro e moita na beira ----------
  const longeDasCoisas = (x, z) => bloco(x, z, -264, -222, -330, -296, 1) > 0 && CASAS.every(c => Math.hypot(c[0] - x, c[1] - z) > 5.5), arv = [], pal = [], moi = [];
  const CASAS = [[-213, -307, -.25, '#0a6cff'], [-221.5, -309.5, .1, '#8a35ff'], [-286, -311, .3, '#00b3c8'], [-262, -284.6, Math.PI + .05, '#c22fb0'], [-240, -284, Math.PI - .08, '#3a4bff']];
  for (let i = 0; i < 4200 && arv.length < 190; i++) { const x = -345 + rnd() * 158, z = -368 + rnd() * 112, s = dentroDaTerra(x, z); if (s < 1.6 || !longeDasCoisas(x, z) || (s > 14 && rnd() < .6)) continue; if (arv.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.4)) continue; arv.push([x, z, altura(x, z) - .25, 1.15 + rnd() * .95 + Math.min(s, 12) * .035]); }
  for (let i = 0; i < 1600 && pal.length < 44; i++) { const x = -345 + rnd() * 158, z = -345 + rnd() * 89, s = dentroDaTerra(x, z); if (s < .9 || s > 7 || !longeDasCoisas(x, z) || pal.some(q => Math.hypot(q[0] - x, q[1] - z) < 5)) continue; pal.push([x, z, altura(x, z) - .1, .85 + rnd() * .6]); }
  for (let i = 0; i < 6000 && moi.length < 330; i++) { const x = -345 + rnd() * 158, z = -345 + rnd() * 89, s = dentroDaTerra(x, z); if (s < .15 || s > 3.4 || bloco(x, z, -262, -224, -318, -296, 1) < 0) continue; moi.push([x, z, altura(x, z) - .1, 1 + rnd() * 1.3]); }
  for (let i = 0; i < 26; i++) arv.push([-300 - i * 2.6 - rnd() * 2, -141 - rnd() * 7 - i * .15, -.2, 1 + rnd() * .8]); // tapa o começo da mata da margem de cá
  const casca = new THREE.MeshStandardMaterial({ color: '#7d6655', roughness: .95, normalMap: reboco }), ramo = ramalhete(), [at, af] = geoArvore(), [pt, pf, ps] = geoPalmeira(), fa = folhagem(ramo, .5), fp = folhagem(folhaPalmeira(), 1), fm = folhagem(ramo, .2); for (const m of [fa, fp, fm]) { m.color.setRGB(.55, 1.15, .95); m.envMapIntensity = 1.25; }
  const afs = new THREE.BufferGeometry(); { for (const k in af.attributes) afs.setAttribute(k, af.attributes[k]); const ix = []; for (let i = 0; i < 38; i += 2) for (const q of [0, 2, 1, 2, 3, 1]) ix.push(i * 4 + q); afs.setIndex(ix); } // de longe e no espelho: metade dos ramos
  const ats = new THREE.CylinderGeometry(.2, .3, 2.7, 4, 1, true).translate(0, 1.25, 0);
  const O3 = new THREE.Object3D(), copa = (l, r, topo) => l.map(([x, z, y, s]) => { O3.position.set(x, y, z); O3.rotation.y = rnd() * 6.283; O3.scale.setScalar(s); O3.updateMatrix(); return { m: O3.matrix.clone(), c: new THREE.Box3(new THREE.Vector3(x - r * s, y - .3, z - r * s), new THREE.Vector3(x + r * s, y + topo * s, z + r * s)) }; });
  new Copias(cena, [{ geo: at, simples: ats, mat: casca }, { geo: af, simples: afs, mat: fa }], copa(arv, 4, 8), { espelho: true, bloco: 14, longe: 70, limite: 420 });
  new Copias(cena, [{ geo: pt, mat: casca }, { geo: pf, simples: ps, mat: fp }], copa(pal, 5.4, 11), { espelho: true, longe: 45, limite: 380 });
  { const ab = []; for (let i = 0; i < 8; i++) { const g = new THREE.PlaneGeometry(1.5, 1.35), a = i / 8 * 6.283, inc = i % 3 * .5; g.rotateX(-inc); g.translate(0, .1 + inc * .3, .35); g.rotateY(a); g.translate(0, .4, 0); const N = g.attributes.normal, P = g.attributes.position; for (let k = 0; k < 4; k++) { const n = new THREE.Vector3(P.getX(k), P.getY(k) + .3, P.getZ(k)).normalize(); N.setXYZ(k, n.x, n.y, n.z); } ab.push(g); } plantas(cena, mergeGeometries(ab), fm, moi, 1.3, -.3, 1.7, { bloco: 16, sombra: false, limite: 170 }); }

  // ---------- madeira, palafitas, trapiche, casco do laboratório: tudo numa malha ----------
  const o = new Obra(), mad = '#7a4c33', madE = '#4a2c28', caixote = (x, y, z, ry, s = 1) => o.em(x, y, z, ry, () => { // gerador embalado: engradado fechado, lona, cintas e uma etiqueta azul
    const w = 1.7 * s, h = 1.15 * s, d = 1.1 * s; o.caixa('s', '#8f6a4a', 0, 0, 0, w, .12, d); o.caixa('s', rnd() < .5 ? '#31246e' : '#24407a', 0, .12, 0, w * .96, h, d * .94); for (const k of [-.3, .3]) o.caixa('s', '#d9c9ff', k * w, .1, 0, .07, h + .05, d); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.caixa('s', '#a37a55', a * w / 2, 0, b * d / 2, .09, h + .16, .09); o.caixa('s', '#a37a55', 0, h + .1, d / 2, w, .08, .08); o.caixa('s', '#a37a55', 0, h + .1, -d / 2, w, .08, .08); o.caixa('l', '#00a3ff', 0, h * .5, d * .48, .34, .2, .02); });
  for (const [x, z, r, cor] of CASAS) o.em(x, 0, z, r, () => { // palafita: estacas na água, varanda para o canal, telhado de duas águas
    for (const a of [-2.3, 0, 2.3]) for (const b of [-2, .4, 2.9]) o.cilindro('s', madE, a, -1.6, b, .11, .09, 3.1, 5); o.caixa('s', mad, 0, 1.4, .5, 5.4, .16, 5.6); o.caixa('s', cor, 0, 1.55, -.4, 4.6, 2.3, 3.4);
    for (let i = 0; i < 7; i++) o.caixa('s', '#ffffff', -2.1 + i * .7, 1.55, 1.32, .05, 2.3, .03); o.caixa('s', '#2a1746', -.9, 1.56, 1.33, .85, 1.75, .05); o.caixa('l', '#ffb35a', .95, 2.35, 1.34, 1.05, .8, .05); o.caixa('s', '#fff', .95, 2.35, 1.38, .06, .8, .03);
    for (const l of [-1, 1]) o.caixa('s', l > 0 ? '#5b3fa8' : '#6b4cc0', 0, 4.12, -.1 + l * 1.12, 5.5, .1, 2.6, l * .48); for (const a of [-2.55, 2.55]) { o.caixa('s', mad, a, 1.55, 3.1, .1, 2.2, .1); o.barra('s', mad, [a, 2.3, 3.1], [a, 2.3, 1.2], .035); } o.barra('s', mad, [-2.55, 2.3, 3.1], [2.55, 2.3, 3.1], .035);
    ['#ff1e2d', '#39ff14', '#ffffff', '#00a3ff'].forEach((c, i) => o.caixa('s', c, -1.7 + i * 1.05, 2.42, 3.1, .6, .62 + (i % 2) * .2, .03)); });
  { const [x0, x1, z0, z1] = TRAPICHE, cx = (x0 + x1) / 2; for (let x = x0; x <= x1 + .1; x += (x1 - x0) / 7) for (const z of [z0 + .3, z1 - .15]) o.cilindro('s', madE, x, -1.7, z, .16, .14, z > z0 + 1 && x > -244.5 && x < -238 ? 2.3 : 2.9, 6); for (let i = 0; i < 26; i++) o.caixa('s', i % 3 ? mad : '#8a593c', x0 + .4 + i * .77, .62, (z0 + z1) / 2, .7, .1, z1 - z0); o.caixa('s', mad, cx, .5, z1, x1 - x0, .16, .14); o.caixa('s', mad, x1 - 2, .62, z0 - 3, 2, .12, 7);
    [[-244.4, -311.4, 0], [-242.3, -311.6, .1], [-240.2, -311.4, -.06], [-243.3, -311.5, .05, 1.22], [-236.6, -311.3, .3], [-234.2, -311.5, 0], [-231.8, -311.2, -.2], [-233.1, -311.4, .08, 1.22], [-229, -311.6, .1], [-238.2, -311.6, .05]].forEach(([x, z, r, y]) => caixote(x, .72 + (y || 0), z, r));
    for (const [x, z] of [[-245.2, -308.9], [-236, -308.9], [-227, -308.9]]) { o.cilindro('s', '#2a1a4a', x, .7, z, .07, .05, 3.2, 6); o.caixa('s', '#2a1a4a', x, 3.85, z + .25, .3, .1, .7); o.caixa('l', '#7fd8ff', x, 3.79, z + .4, .24, .05, .36); brilhos.push([x, 3.7, z + .4, '#4fc3ff', 5, 0]); } }
  // cordão de lampadinhas por cima do canal, azul e violeta
  for (const [a, b] of [[[-222, 5.6, -304.6], [-219, 5.4, -285]], [[-262, 5.4, -286.6], [-267, 6, -310.5]]]) { let ant = null; for (let i = 0; i <= 14; i++) { const t = i / 14, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.1, a[2] + (b[2] - a[2]) * t]; if (ant) o.barra('s', '#1a1030', ant, p, .018); if (i && i < 14) { const c = i % 2 ? '#00a3ff' : '#9a3dff'; o.esfera('l', c, p[0], p[1] - .12, p[2], .085, .11, .085, 6); brilhos.push([p[0], p[1] - .12, p[2], c, 1.5, 0]); } ant = p; } for (const p of [a, b]) o.cilindro('s', madE, p[0], -1, p[2], .12, .08, p[1] + 1.05, 6); }
  for (const [x, z, r, c] of TRONCOS) { const s = Math.sin(r), k = Math.cos(r), h = .5 + rnd() * .8, A = [x - s * c / 2, -.75, z - k * c / 2], B = [x + s * c / 2, h, z + k * c / 2]; o.barra('s', '#6b4636', A, B, .3); o.barra('s', '#5a3930', [x, (h - .75) / 2, z], [x + k * .9, h + .75, z - s * .9], .11); o.barra('s', '#5a3930', [x + s * c * .3, h * .7, z + k * c * .3], [x + s * c * .3 - k * .7, h + .5, z + k * c * .3 + s * .7], .07); }

  // ---------- laboratório: galpão escuro sobre estacas, tanque de vidro, bobina no teto ----------
  const az = '#251b52', az2 = '#392a7c', fe = '#5e58a0';
  o.em(-250, 0, -318.5, 0, () => {
    for (let i = 0; i < 6; i++) for (const z of [-3.6, 0, 4]) o.cilindro('s', '#3c3560', -7 + i * 2.8, -1.6, z, .24, .24, 3.4, 7); o.caixa('s', '#3b3470', 0, 1.7, .6, 16.4, .3, 10); o.caixa('s', az, 0, 2, -.4, 15, 4.6, 7);
    for (let i = 0; i < 30; i++) o.caixa('s', i % 2 ? az2 : az, -7.25 + i * .5, 2, 3.13, .24, 4.6, .1); o.caixa('s', '#141030', 0, 6.6, -.4, 15.8, .3, 7.8); o.caixa('s', fe, 0, 6.45, 3.45, 15.8, .16, .12);
    for (const x of [-5.6, -.4, 2.2]) { o.caixa('v', '#ffffff', x, 4, 3.2, 1.9, 1.15, .08); for (const k of [-.95, -.32, .32, .95]) o.caixa('s', '#141030', x + k, 3.95, 3.27, .09, 1.25, .06); o.caixa('s', fe, x, 5.16, 3.28, 2.2, .1, .3); }
    o.caixa('s', '#141030', 5.6, 2, 3.2, 2.7, 3.4, .12); o.caixa('v', '#fff', 5.6, 5.5, 3.25, 2.7, .1, .08); for (const x of [4.2, 7]) o.caixa('v', '#fff', x, 2, 3.25, .09, 3.6, .08); // porta com a fresta acesa
    for (let i = 0; i < 9; i++) o.barra('s', fe, [-8.1 + i * 2.02, 2, 5.5], [-8.1 + i * 2.02, 3, 5.5], .035); for (const y of [2.5, 3]) o.barra('s', fe, [-8.1, y, 5.5], [8.1, y, 5.5], .035);
    // bobina: anéis empilhados e a esfera que concentra a luz
    o.cilindro('s', '#6b4bd0', 3.6, 6.8, -1, 1.1, .8, .8, 12); o.cilindro('s', '#2a2060', 3.6, 7.5, -1, .42, .34, 5.4, 10); for (let i = 0; i < 6; i++) o.cilindro('s', i % 2 ? '#c99a5a' : '#8f7bff', 3.6, 7.8 + i * .82, -1, .95 - i * .07, .95 - i * .07, .24, 14); o.esfera('v', '#ffffff', 3.6, 13.4, -1, .85, .85, .85, 14); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .6; o.barra('s', fe, [3.6 + Math.cos(a) * 2.2, 6.8, -1 + Math.sin(a) * 1.9], [3.6 + Math.cos(a) * .4, 11.8, -1 + Math.sin(a) * .4], .05); }
    for (const [x, h] of [[-6, 3.2], [-4.6, 2.3]]) { o.cilindro('s', '#4d447e', x, 6.8, -1.6, .42, .42, h, 10); o.cilindro('s', '#141030', x, 6.8 + h, -1.6, .55, .3, .35, 10); }
    // canos que descem para o rio
    for (const [x, c] of [[-7.6, '#7a4bff'], [-7.1, '#2c6cff'], [7.6, '#7a4bff']]) { o.barra('s', c, [x, 5.6, 3.3], [x, 5.6, 6], .16); o.barra('s', c, [x, 5.7, 6], [x, -1, 6.6], .16); } });
  // tanque na frente do galpão, em cima de uma base na água
  const TX = -254, TZ = -312; o.cilindro('s', '#2f2860', TX, -1.6, TZ, 2.9, 2.9, 2.9, 16); o.cilindro('s', '#6f64c4', TX, 1.3, TZ, 2.6, 2.3, .5, 16); for (const y of [3.7, 5.8]) o.cilindro('s', '#7d70da', TX, y, TZ, 2.06, 2.06, .16, 16); o.cilindro('s', '#2f2860', TX, 7.6, TZ, 2.3, 1.2, 1, 16); o.cilindro('s', '#8f7bff', TX, 8.6, TZ, .3, .3, 1.4, 8); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; o.barra('s', '#5147a0', [TX + Math.cos(a) * 2.1, 1.6, TZ + Math.sin(a) * 2.1], [TX + Math.cos(a) * 2.1, 7.7, TZ + Math.sin(a) * 2.1], .07); }
  o.barra('s', '#7a4bff', [TX, 9.7, TZ], [TX + 2, 10.4, TZ - 4], .14); o.barra('s', '#7a4bff', [TX + 2, 10.4, TZ - 4], [-246.4, 9, -319.5], .14); o.cilindro('v', '#ffffff', TX, 1.8, TZ, 1.85, 1.85, 5.9, 18);
  poe(o.geometria('s'), comMundo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, normalMap: reboco, normalScale: new THREE.Vector2(.5, .5) }), { ao: .25, cor: 'diffuseColor.rgb*=.72+.5*texture2D(uRuido,(vMundo.xy+vMundo.zy)*.09).r;', emissao: 'totalEmissiveRadiance+=diffuseColor.rgb*luzLab(vMundo)*1.5;' }));
  // luzes comuns (janela, lampadinha, etiqueta) caem no apagão; o laboratório tem energia própria e não cai
  const luz = comMundo(new THREE.MeshBasicMaterial({ vertexColors: true }), { cor: 'diffuseColor.rgb*=mix(.06,.8+2.2*uNoite,aceso(vMundo));' }); poe(o.geometria('l'), luz, { sombra: false });
  poe(o.geometria('v'), new THREE.ShaderMaterial({ uniforms: { uTempo: U.uTempo, uRuido: U.uRuido, uLab: U.uLab }, vertexShader: 'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: /* glsl */`varying vec3 w,n;uniform float uTempo;uniform sampler2D uRuido;uniform vec3 uLab;void main(){vec3 V=normalize(cameraPosition-w);float f=max(dot(normalize(n),V),0.);vec2 q=vec2(atan(w.z+312.,w.x+254.)*.35+w.x*.02,w.y*.11);
      float a=texture2D(uRuido,q*1.3+vec2(uTempo*.03,-uTempo*.11)).r,b=texture2D(uRuido,q*2.7+vec2(-uTempo*.05,-uTempo*.19)+a*.3).g;float veio=pow(clamp(1.-abs(a+b-1.)*3.,0.,1.),2.);
      vec3 verde=vec3(.045,1.,.012),vio=vec3(.24,.0,1.);float p=.5+.5*sin(uTempo*1.9);vec3 c=mix(vio,verde,smoothstep(.25,.75,a*.7+p*.3))*(.5+.6*p)+mix(verde,vec3(.6,1.,.7),.5)*veio*(1.+p);gl_FragColor=vec4(c*(.35+.75*f)*1.25,1.);}` }), { sombra: false });
  // brilho no ar em volta do que pulsa
  { const H = [[TX, 4.7, TZ + .6, 13], [-246.4, 13.4, -319.5, 9], [-252, 4.6, -315, 11], [-244.4, 3.8, -315, 6]], g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('hh', new THREE.InstancedBufferAttribute(new Float32Array(H.flat()), 4)); g.instanceCount = H.length;
    const m = espelha(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U }, vertexShader: 'attribute vec4 hh;varying vec2 q;varying float d;void main(){vec4 p=viewMatrix*vec4(hh.xyz,1.);d=-p.z;p.z+=1.6;p.xy+=position.xy*hh.w;q=position.xy*2.;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 q;varying float d;uniform vec3 uLab;uniform float uNevoaD;void main(){float r=length(q);float a=max(1.-r,0.);gl_FragColor=vec4(uLab*(a*a*a*.34+a*a*.05)*smoothstep(2.,8.,d),1.);}' }))); m.frustumCulled = false; m.renderOrder = 6.2; cena.add(m); malhas.push(m); }

  // ---------- dois barcos regionais encostados, com carga na proa ----------
  const ob = new Obra(); for (const [x, y, z, r] of [[-.9, 1.42, 5.6, .1], [.95, 1.42, 5.7, -.1], [0, 1.42, 7.6, 1.5], [0, 6.42, -4.6, .2], [0, 6.42, -6.6, -.1]]) ob.em(x, y, z, r, () => { ob.caixa('b', '#8f6a4a', 0, 0, 0, 1.7, .14, 1.3); ob.caixa('b', '#31246e', 0, .14, 0, 1.62, 1.3, 1.22); for (const k of [-.5, .5]) ob.caixa('b', '#d9c9ff', k, .12, 0, .08, 1.35, 1.26); ob.caixa('b', '#00a3ff', 0, .7, .62, .4, .24, .02); });
  const gb = ob.geometria('b'), G = barco.geo, limpa = q => { const r = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) r.setAttribute(k, q.attributes[k]); r.setIndex(q.index); return r; };
  const frota = espelha(new THREE.InstancedMesh(mergeGeometries([limpa(G), limpa(gb)]), barco.mat, BARCOS.length)); frota.castShadow = frota.receiveShadow = true; frota.frustumCulled = false; cena.add(frota); malhas.push(frota); for (const [x, z, , s] of BARCOS) brilhos.push([x, 7 * s, z + 1, '#ffd9a0', 5 * s, 0]);

  // Fora da vista ou longe demais, o canal inteiro sai do desenho de uma vez
  let era = null; registra({ passe(m) { if (m > 1) return; const [X, Z] = testes.olho(), v = Math.hypot(X + 262, Z + 300) < 430 && testes.ve(-352, -2, -374, -184, 24, -255); era = malhas.map(q => q.visible); if (!v) malhas.forEach(q => { q.visible = false; }); }, depois() { if (era) { malhas.forEach((q, i) => { q.visible = era[i]; }); era = null; } } });
  malhas.push(criarArmas(cena));
  const T = new THREE.Object3D(), verde = new THREE.Color(.045, 1, .012), vio = new THREE.Color(.26, .0, 1.15);
  return { malhas, anima(t, camera) {
    const p = .5 + .5 * Math.sin(t * 1.9), perto = Math.hypot(camera.position.x + 250, camera.position.z + 311) < 430; if (!perto) { U.uLab.value.setRGB(0, 0, 0); return; }
    U.uLab.value.copy(vio).lerp(verde, p).multiplyScalar(.75 + .9 * p); const k = U.uTemp.value;
    BARCOS.forEach(([x, z, r, s], i) => { T.position.set(x, -.25 + Math.sin(t * .9 + i * 2) * (.05 + .1 * k), z); T.rotation.set(Math.sin(t * .7 + i) * .012, r, Math.sin(t * .8 + i * 1.7) * (.02 + .04 * k), 'YXZ'); T.scale.setScalar(s); T.updateMatrix(); frota.setMatrixAt(i, T.matrix); }); frota.instanceMatrix.needsUpdate = true; } };
}
