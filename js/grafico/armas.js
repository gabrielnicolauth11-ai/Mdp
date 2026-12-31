// A carga da CLARÃO: um engradado aberto no trapiche, com fuzis de choque dentro, mais quatro encostados. Desenho inventado, de nenhuma marca.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const ARMAS = { x: -242.2, y: .74, z: -309.5 };
export function criarArmas(cena) {
  const grupo = new THREE.Group(); grupo.name = 'armas'; grupo.position.set(ARMAS.x, ARMAS.y, ARMAS.z); const L = { s: [], l: [] }, C = new THREE.Color();
  const poe = (b, g, cor, m) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.applyMatrix4(m); C.set(cor); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); L[b].push(g); };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  const cx = (b, cor, w, h, d, m, r = 0) => poe(b, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), cor, m), tubo = (b, cor, r, h, m, n = 12) => poe(b, new THREE.CylinderGeometry(r, r, h, n), cor, m);
  /** Fuzil de choque deitado no eixo x, cano para +x. */
  function fuzil(base) {
    const e = (x, y, z, rx, ry, rz) => base.clone().multiply(M(x, y, z, rx, ry, rz)), PR = '#4a4e5c', CZ = '#8b91a3', VD = '#2f7a5c', D = PI / 2;
    cx('s', PR, .40, .105, .062, e(0, 0, 0), .014); cx('s', CZ, .36, .03, .050, e(.02, .062, 0), .008); cx('s', VD, .30, .078, .070, e(.33, .004, 0), .016); for (let i = 0; i < 5; i++) cx('s', PR, .018, .05, .074, e(.23 + i * .048, .006, 0)); // corpo, trilho e guarda-mão com frestas
    tubo('s', CZ, .015, .30, e(.61, .012, 0, 0, 0, D)); tubo('s', PR, .025, .085, e(.75, .012, 0, 0, 0, D)); tubo('s', PR, .010, .22, e(.55, -.028, 0, 0, 0, D), 8); // cano, boca e bipé fechado
    cx('s', PR, .045, .135, .040, e(-.075, -.108, 0, 0, 0, -.32), .012); cx('s', CZ, .070, .19, .036, e(.085, -.135, 0, 0, 0, .16), .010); cx('s', PR, .085, .010, .014, e(.0, -.078, 0)); cx('s', PR, .010, .040, .014, e(.042, -.060, 0)); // punho, carregador e guarda-mato
    tubo('s', CZ, .017, .16, e(-.27, .010, 0, 0, 0, D)); cx('s', VD, .17, .115, .046, e(-.40, -.018, 0, 0, 0, .05), .018); cx('s', PR, .018, .135, .050, e(-.490, -.020, 0, 0, 0, .05), .006); // coronha
    tubo('s', PR, .025, .17, e(.02, .108, 0, 0, 0, D)); tubo('s', CZ, .030, .03, e(.11, .108, 0, 0, 0, D)); cx('s', PR, .03, .03, .02, e(-.03, .082, 0)); cx('s', PR, .03, .03, .02, e(.07, .082, 0)); tubo('l', '#0d5a3a', .021, .004, e(.127, .108, 0, 0, 0, D)); // mira
    for (const s of [-1, 1]) { cx('l', '#39ff9a', .15, .012, .003, e(-.03, .012, s * .0325)); cx('l', '#39ff9a', .012, .10, .003, e(.085, -.13, s * .0195, 0, 0, .16)); } // o verde da CLARÃO: é carga de choque
  }
  const PI = Math.PI, MAD = '#a9784e', MD2 = '#8a5f3e', W = 2.0, D = .86, H = .50;
  // engradado aberto, inclinado pra quem olha do canal
  const K = M(.15, .16, 0, .30, .04, 0), k = (...a) => K.clone().multiply(M(...a)); for (const z of [-1, 1]) cx('s', '#6b472e', W * .9, .15, .10, M(.15, .07, z * .26, 0, .04)); cx('s', MD2, W, .05, D, k(0, 0, 0)); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { cx('s', i % 2 ? MAD : MD2, W, .145, .035, k(0, .09 + i * .16, s * D / 2)); cx('s', i % 2 ? MD2 : MAD, .035, .145, D, k(s * W / 2, .09 + i * .16, 0)); } for (const q of [-1, 1]) cx('s', '#6b472e', .07, H + .06, .07, k(s * (W / 2 + .01), H / 2, q * (D / 2 + .01))); }
  let sem = 5; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647; cx('s', '#c9a25a', W - .1, .20, D - .1, k(0, .12, 0)); for (let i = 0; i < 90; i++) cx('s', ['#e0bd72', '#c9a25a', '#b88d47'][i % 3], .16 + rnd() * .16, .008, .010, k((rnd() - .5) * (W - .3), .225 + rnd() * .03, (rnd() - .5) * (D - .2), rnd() * .4, rnd() * 6.3, (rnd() - .5) * .4)); // palha
  for (let i = 0; i < 4; i++) { cx('s', MD2, .06, .10, D - .08, k(-.42 + (i % 2) * .84, .26, 0)); } for (let i = 0; i < 4; i++) fuzil(k(-.12 + (i % 2) * .05, .345, -.29 + i * .195, PI / 2 * .92, i % 2 ? PI : 0, 0)); // quatro deitados de lado, um pra cada lado
  // tampa encostada, com o nome de mentira
  const TP = M(-1.55, .50, .02, -.24, .34, .06), tp = (...a) => TP.clone().multiply(M(...a)); for (let i = 0; i < 5; i++) cx('s', i % 2 ? MAD : MD2, 1.20, .185, .035, tp(0, -.38 + i * .19, 0)); for (const s of [-1, 1]) cx('s', '#6b472e', .08, .94, .03, tp(s * .50, 0, .03));
  // cavalete com mais quatro em pé
  const RX = 1.95; cx('s', '#4a3324', 1.25, .06, .30, M(RX, .05, -.28)); cx('s', '#4a3324', 1.25, .06, .05, M(RX, .78, -.42)); for (const s of [-1, 1]) cx('s', '#4a3324', .06, .95, .06, M(RX + s * .6, .46, -.44)); for (let i = 0; i < 4; i++) fuzil(M(RX - .42 + i * .28, .58, -.27, 0, PI / 2 * 0 + (i % 2 ? .12 : -.08), PI / 2, 'XYZ').multiply(M(0, 0, 0, 0, 0, 0)).multiply(M(0, 0, 0, PI / 2 * .0, 0, 0)));
  // caixas de carga verde
  for (const [x, z, r] of [[1.42, .22, .2], [1.98, .28, -.15]]) { cx('s', '#2a3a34', .46, .24, .28, M(x, .13, z, 0, r), .02); cx('s', '#16201c', .48, .03, .30, M(x, .24, z, 0, r), .01); cx('l', '#39ff9a', .20, .05, .004, M(x + Math.sin(r) * .143, .13, z + Math.cos(r) * .143, 0, r)); }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .22 }); mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.74,.68,.80);'); }; mat.customProgramCacheKey = () => 'armas';
  const luz = new THREE.MeshBasicMaterial({ vertexColors: true }); luz.color.setScalar(2.6); const malhas = [new THREE.Mesh(mergeGeometries(L.s), mat), new THREE.Mesh(mergeGeometries(L.l), luz)]; malhas[0].castShadow = malhas[0].receiveShadow = true;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#0f3d2c'; g.font = '900 128px Impact,"Arial Black",sans-serif'; g.textAlign = 'center'; g.fillText('CLARÃO', 256, 128, 400); g.font = '900 54px Impact,"Arial Black",sans-serif'; g.fillStyle = '#7a1024'; g.fillText('GERADOR - FRÁGIL', 256, 208, 400);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const placa = new THREE.Mesh(new THREE.PlaneGeometry(1.02, .51), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); placa.applyMatrix4(TP.clone().multiply(M(0, 0, .05))); malhas.push(placa);
  for (const m of malhas) { m.updateMatrix(); m.matrixAutoUpdate = false; grupo.add(m); } cena.add(grupo); grupo.updateMatrixWorld(true); return grupo;
}
