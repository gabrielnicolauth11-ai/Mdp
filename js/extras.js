// Figurantes simples e objetos de coleta. Poucas malhas, geometrias compartilhadas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cor = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const em = (g, x, y, z, s = [1, 1, 1], r = [0, 0, 0]) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
const bola = (r, x, y, z, s) => em(new THREE.SphereGeometry(r, 16, 12), x, y, z, s);
const cap = (r, h, x, y, z, rot) => em(new THREE.CapsuleGeometry(r, h, 4, 12), x, y, z, [1, 1, 1], rot);
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 });

const TIPOS = {
  'Garçom': { roupa: '#f4f0e8', colete: '#1d1a20', calca: '#1d1a20', pele: '#9a6240', cabelo: '#17100d', bandeja: 1 },
  'Fiscal': { roupa: '#f2c230', colete: '#3b5b3a', calca: '#5b5140', pele: '#c98a5e', cabelo: '#5a5550', bone: '#3b5b3a', prancheta: 1 },
  'Mecânico': { roupa: '#2f5f8f', calca: '#2f5f8f', pele: '#7b4a30', cabelo: '#17100d', bone: '#c2183f' },
  'Seu Raimundo': { roupa: '#e8e2d2', calca: '#7a6a50', pele: '#8a5537', cabelo: '#d9d6d0', chapeu: '#d8b878' },
  'Bilheteiro': { roupa: '#a3123f', calca: '#2a1a24', pele: '#d9a37a', cabelo: '#3a2216' },
  'Lanterninha': { roupa: '#a3123f', calca: '#2a1a24', pele: '#8a5537', cabelo: '#17100d', bone: '#a3123f' },
  'Fã-clube': { roupa: '#ff8fb8', calca: '#4a5a8a', pele: '#b87a50', cabelo: '#2a1812', longo: 1, cartaz: 1 },
  'Fã mirim': { roupa: '#ffcf4a', calca: '#3f7f8f', pele: '#a86c46', cabelo: '#2a1812', longo: 1, escala: .66 },
};
export function criarFigurante(nome) {
  const t = TIPOS[nome] || TIPOS['Bilheteiro'], corpo = [], braco = [];
  for (const s of [-1, 1]) corpo.push(cor(cap(.075, .62, s * .1, .44, 0), t.calca), cor(bola(.085, s * .1, .05, .04, [1, .6, 1.5]), '#2a2024'), cor(bola(.036, s * .055, 1.60, .148), '#fff'), cor(bola(.022, s * .055, 1.60, .176), '#21130f'));
  corpo.push(cor(em(new THREE.CapsuleGeometry(.185, .36, 6, 18), 0, 1.12, 0, [1, 1, .72]), t.roupa), cor(cap(.06, .1, 0, 1.42, 0), t.pele), cor(bola(.17, 0, 1.6, 0, [.95, 1.1, .97]), t.pele), cor(bola(.03, 0, 1.56, .17), t.pele),
    cor(em(new THREE.TorusGeometry(.05, .011, 6, 12, Math.PI), 0, 1.525, .15, [1, .7, 1], [0, 0, Math.PI]), '#8a3030'), cor(em(new THREE.SphereGeometry(.182, 18, 10, 0, 6.3, 0, 1.55), 0, 1.63, -.02, [1, 1.06, 1.03], [-.3, 0, 0]), t.cabelo));
  if (t.colete) corpo.push(cor(em(new THREE.CapsuleGeometry(.192, .22, 6, 18), 0, 1.1, -.008, [1, 1, .73]), t.colete));
  if (t.longo) corpo.push(cor(em(new THREE.CapsuleGeometry(.13, .22, 6, 12), 0, 1.46, -.09, [1.15, 1, .6]), t.cabelo));
  if (t.bone) corpo.push(cor(em(new THREE.SphereGeometry(.19, 18, 8, 0, 6.3, 0, 1.35), 0, 1.66, 0), t.bone), cor(em(new THREE.CylinderGeometry(.12, .12, .018, 16), 0, 1.69, .15, [1, 1, 1.1]), t.bone));
  if (t.chapeu) corpo.push(cor(em(new THREE.CylinderGeometry(.3, .31, .02, 22), 0, 1.72, 0), t.chapeu), cor(em(new THREE.CylinderGeometry(.14, .17, .14, 18), 0, 1.79, 0), t.chapeu));
  corpo.push(cor(cap(.05, .42, -.25, 1.06, 0, [0, 0, -.12]), t.roupa), cor(bola(.052, -.285, .8, 0), t.pele));
  braco.push(cor(cap(.05, .2, 0, -.13, 0), t.roupa), cor(cap(.045, .2, 0, -.27, .12, [1.3, 0, 0]), t.pele), cor(bola(.052, 0, -.24, .27), t.pele));
  if (t.bandeja) braco.push(cor(em(new THREE.CylinderGeometry(.18, .18, .015, 22), 0, -.17, .3), '#d5d8dc'));
  if (t.prancheta) braco.push(cor(em(new THREE.BoxGeometry(.22, .3, .015), 0, -.12, .32, [1, 1, 1], [-.5, 0, 0]), '#8a5a30'), cor(em(new THREE.BoxGeometry(.18, .24, .018), 0, -.115, .322, [1, 1, 1], [-.5, 0, 0]), '#fffdf5'));
  if (t.cartaz) braco.push(cor(em(new THREE.BoxGeometry(.5, .34, .02), 0, .12, .34), '#fff6ec'), cor(bola(.07, 0, .12, .355, [1, .9, .2]), '#e8354f'));
  const grupo = new THREE.Group(), a = new THREE.Mesh(mergeGeometries(corpo), mat), b = new THREE.Mesh(mergeGeometries(braco), mat);
  b.position.set(.24, 1.28, 0); a.castShadow = b.castShadow = true; grupo.add(a, b); grupo.scale.setScalar(t.escala || 1); let fase = Math.random() * 6;
  return { grupo, falando: 0, animar(dt) { fase += dt; this.falando = Math.max(0, this.falando - dt); const f = this.falando > 0 ? 1 : .15; grupo.children[0].rotation.z = Math.sin(fase * 5) * .025 * f; b.rotation.x = -.15 - Math.abs(Math.sin(fase * 4)) * .5 * f; grupo.position.y = this.falando > 0 ? Math.abs(Math.sin(fase * 6)) * .02 : 0; }, soltar() { a.geometry.dispose(); b.geometry.dispose(); } };
}

const G = {};
const geo = {
  brigadeiro: () => mergeGeometries([cor(bola(.34, 0, .06, 0), '#3a1c10'), cor(em(new THREE.CylinderGeometry(.36, .26, .24, 18, 1, true), 0, -.18, 0), '#e8b23a'), ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, y = 1 - (i + .5) / 11, q = Math.sqrt(Math.max(0, 1 - y * y)); return cor(em(new THREE.CapsuleGeometry(.022, .07, 2, 6), Math.cos(a) * q * .34, .06 + y * .34, Math.sin(a) * q * .34, [1, 1, 1], [a, a, 0]), i % 3 ? '#6b3a20' : '#f2d9b8'); })]),
  tucuma: () => mergeGeometries([[0, 0, 0], [.3, .05, .1], [-.28, .03, .12], [.05, .3, .05], [0, .02, -.3]].map(p => cor(bola(.2, ...p, [1, 1.12, 1]), p[0] > .1 ? '#e8701a' : '#f0952a'))),
  osso: () => mergeGeometries([cor(cap(.09, .5, 0, 0, 0, [0, 0, 1.57]), '#f6efdd'), ...[-1, 1].flatMap(x => [-1, 1].map(y => cor(bola(.15, x * .34, y * .11, 0), '#f6efdd')))]),
  controle: () => mergeGeometries([cor(em(new THREE.CapsuleGeometry(.14, .55, 4, 12), 0, 0, 0, [1, 1, .5]), '#1c1a22'), ...Array.from({ length: 9 }, (_, i) => cor(bola(.035, (i % 3 - 1) * .08, .22 - Math.floor(i / 3) * .13, .07), i ? '#cfd3da' : '#ff3560'))]),
  massa: () => mergeGeometries([cor(em(new THREE.CylinderGeometry(.42, .28, .14, 26), 0, -.1, 0), '#fffaf0'), ...Array.from({ length: 7 }, (_, i) => cor(em(new THREE.TorusGeometry(.12 + i * .028, .035, 6, 18), Math.sin(i) * .05, .02 + (i % 3) * .05, Math.cos(i * 2) * .05, [1, 1, 1], [1.4 + Math.sin(i) * .3, i, 0]), '#f3d68a')), ...[0, 1, 2, 3].map(i => cor(bola(.05, Math.cos(i * 1.6) * .16, .14, Math.sin(i * 1.6) * .16, [1.3, .6, 1]), '#b5493a'))]),
  petisco: () => mergeGeometries([cor(cap(.1, .5, 0, 0, 0, [0, 0, 1.57]), '#e8c08a'), ...[-1, 1].flatMap(x => [-1, 1].map(y => cor(bola(.14, x * .33, y * .1, 0), '#e8c08a')))]),
  cacho: () => mergeGeometries([cor(cap(.025, .5, 0, .35, 0), '#3f8a1e'), ...[[0, 0, 0], [.2, .08, .08], [-.2, .06, .05], [.1, -.2, .1], [-.12, -.2, -.06], [.03, .1, -.2], [0, -.38, 0], [.16, .24, -.05], [-.14, .24, .06]].map(p => cor(bola(.14, ...p), p[0] > 0 ? '#b8661a' : '#96480f'))]),
  ingrediente: () => mergeGeometries([cor(em(new THREE.CylinderGeometry(.42, .42, .3, 24, 1, false, 0, 5.2), 0, 0, 0), '#ffc94d'), cor(bola(.08, .1, .16, .1, [1, .3, 1]), '#d99a24'), cor(bola(.06, -.18, .16, -.05, [1, .3, 1]), '#d99a24'), cor(em(new THREE.CylinderGeometry(.05, .05, .7, 8), .1, .32, -.12, [1, 1, 1], [0, 0, 1.2]), '#f3dda0'), cor(em(new THREE.CylinderGeometry(.05, .05, .7, 8), .06, .38, .02, [1, 1, 1], [0, .4, 1.3]), '#f3dda0')]),
  ingresso: () => mergeGeometries([cor(em(new THREE.BoxGeometry(.9, .48, .03), 0, 0, 0), '#ffcf4a'), cor(em(new THREE.BoxGeometry(.62, .34, .04), -.08, 0, 0), '#c2183f'), cor(em(new THREE.BoxGeometry(.02, .48, .045), .3, 0, 0), '#fff6ec')]),
  lanterna: () => mergeGeometries([cor(bola(.32, 0, 0, 0, [1, 1.2, 1]), '#ffd9a0'), cor(em(new THREE.CylinderGeometry(.16, .16, .07, 14), 0, .38, 0), '#7a2a1c'), cor(em(new THREE.CylinderGeometry(.16, .16, .07, 14), 0, -.38, 0), '#7a2a1c')]),
};
const matItem = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, envMapIntensity: .45, emissive: '#5a2c08', emissiveIntensity: .35 });
export const matAceso = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.6, 1.9, 1.1) });
export function criarItem(tipo) { G[tipo] ||= geo[tipo](); const m = new THREE.Mesh(G[tipo], matItem); m.castShadow = true; return m; }
/** Tudo que existe aqui, para o ensaio geral montar antes do jogo começar. */
export const ITENS = Object.keys(geo), FIGURANTES = Object.keys(TIPOS);
