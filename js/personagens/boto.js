// O Boto: um boto-cor-de-rosa de verdade, galanteador, de chapéu de palha e corrente de ouro, pilotando jet ski sentado.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, ram = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const ROSA = new THREE.Color('#f07fa6'), DORSO = new THREE.Color('#c9527f'), BARRIGA = new THREE.Color('#ffd0de'), C = new THREE.Color();
const pinta = (g, f) => { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), r = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const k = f(V(p.getX(i), p.getY(i), p.getZ(i)), V(n.getX(i), n.getY(i), n.getZ(i))); C.set(k); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a); return g; };
/** Tubo com seção que muda: pts [x,y,z,raio lateral,raio frontal]. */
function tubo(pts, nu = 22, nv = 40) {
  const cur = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))), P = [], ix = [], raio = (t, q) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, f | 0), k = f - i; const a = pts[Math.max(0, i - 1)][q], b = pts[i][q], d = pts[i + 1][q], e = pts[Math.min(pts.length - 1, i + 2)][q]; return Math.max(.002, .5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k)); };
  for (let j = 0; j <= nv; j++) { const t = j / nv, c = cur.getPoint(t), d = cur.getTangent(t), X = V(1, 0, 0), Y = new THREE.Vector3().crossVectors(d, X).normalize(); X.crossVectors(Y, d).normalize(); for (let i = 0; i < nu; i++) { const a = i / nu * Math.PI * 2, p = c.clone().addScaledVector(X, Math.cos(a) * raio(t, 3)).addScaledVector(Y, Math.sin(a) * raio(t, 4)); P.push(p.x, p.y, p.z); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; ix.push(a, b, a + nu, b, b + nu, a + nu); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const bola = (r, x, y, z, s = [1, 1, 1], a = 24, b = 16) => { const g = new THREE.SphereGeometry(r, a, b); g.scale(...s); g.translate(x, y, z); return g; };

export function criarBoto() {
  const grupo = new THREE.Group(); grupo.name = 'Boto';
  const couro = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .8, clearcoatRoughness: .22, side: THREE.DoubleSide }), palha = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), ouro = new THREE.MeshStandardMaterial({ color: '#ffc23d', roughness: .28, metalness: .85, emissive: '#6b3c00', emissiveIntensity: .8 });
  const pele = (p, n) => { const costas = ram(.1, -.75, n.z) * .8 + ram(.4, 1, n.y) * .3, frente = ram(.25, .85, n.z) * ram(-.1, .15, p.y); return C.copy(ROSA).lerp(DORSO, Math.min(1, costas)).lerp(BARRIGA, frente * .9).clone(); };
  // corpo sentado: o rabo escorre para trás pelo banco, o peito sobe
  const corpo = tubo([[0, .02, -1.02, .04, .03], [0, .035, -.78, .085, .07], [0, .07, -.5, .15, .13], [0, .15, -.2, .225, .2], [0, .36, -.02, .262, .235], [0, .62, .02, .262, .235], [0, .84, .02, .215, .2], [0, 1.0, .05, .17, .17]], 26, 44);
  // nadadeira do rabo, deitada, em meia-lua
  const fl = new THREE.Shape(); fl.moveTo(0, .1); fl.quadraticCurveTo(.2, .06, .4, -.16); fl.quadraticCurveTo(.2, -.1, 0, -.05); fl.quadraticCurveTo(-.2, -.1, -.4, -.16); fl.quadraticCurveTo(-.2, .06, 0, .1); const rabo = new THREE.ExtrudeGeometry(fl, { depth: .02, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 2, curveSegments: 10 }); rabo.rotateX(Math.PI / 2); rabo.translate(0, .035, -1.06);
  const crista = bola(.09, 0, .55, -.24, [.35, 1.7, .8]);
  const malha = (g, m, pai, somb = true) => { const k = new THREE.Mesh(g, m); k.castShadow = somb; k.receiveShadow = true; pai.add(k); return k; };
  const tronco = new THREE.Group(); grupo.add(tronco); const raboG = new THREE.Group(); raboG.position.set(0, 0, -.5); tronco.add(raboG);
  malha(mergeGeometries([corpo, crista].map(g => pinta(g, pele))), couro, tronco); rabo.translate(0, 0, .5); malha(pinta(rabo, p => C.copy(DORSO).lerp(ROSA, .35).clone()), couro, raboG);
  const corrente = new THREE.TorusGeometry(.205, .013, 8, 40); corrente.rotateX(1.95); corrente.scale(1, 1, 1.12); corrente.translate(0, .86, .07); const med = new THREE.CylinderGeometry(.042, .042, .012, 20); med.rotateX(Math.PI / 2 - .2); med.translate(0, .735, .272); malha(mergeGeometries([corrente.toNonIndexed(), med.toNonIndexed()]), ouro, tronco);
  // nadadeiras: vão do ombro até o guidão
  const bracos = [1, -1].map(s => { const b = new THREE.Group(); b.position.set(s * .2, .7, .08); const g = tubo([[s * -.05, .05, -.02, .01, .01], [0, 0, 0, .06, .085], [s * .1, -.2, .1, .045, .1], [s * .11, -.42, .28, .034, .085], [s * .08, -.54, .42, .022, .05], [s * .06, -.57, .47, .006, .012]], 14, 20); malha(pinta(g, (p, n) => C.copy(ROSA).lerp(DORSO, .25 + .3 * ram(.3, 1, n.y)).clone()), couro, b); tronco.add(b); return b; });
  // cabeça: melão alto, bico comprido, bochecha
  const cab = new THREE.Group(); cab.position.set(0, 1.0, .05); tronco.add(cab);
  const cor = (p, n) => C.copy(ROSA).lerp(DORSO, ram(.2, 1, n.y) * .55 + ram(0, -.9, n.z) * .3).lerp(BARRIGA, ram(-.1, -.8, n.y) * .8).clone();
  const cranio = tubo([[0, .12, -.215, .012, .012], [0, .125, -.17, .13, .125], [0, .14, -.06, .2, .19], [0, .15, .05, .205, .2], [0, .15, .15, .168, .172], [0, .118, .225, .112, .108], [0, .088, .3, .072, .058], [0, .076, .42, .052, .036], [0, .078, .56, .041, .028], [0, .086, .68, .03, .021], [0, .09, .725, .005, .005]], 30, 60);
  malha(pinta(cranio, cor), couro, cab);
  const queixo = new THREE.Group(); queixo.position.set(0, .04, .12); cab.add(queixo); malha(pinta(tubo([[0, .02, -.06, .09, .05], [0, .012, .06, .098, .05], [0, .012, .17, .07, .034], [0, .012, .3, .05, .024], [0, .02, .44, .04, .02], [0, .028, .55, .028, .016], [0, .032, .59, .004, .004]], 18, 28), (p, n) => C.copy(BARRIGA).lerp(ROSA, ram(-.2, .6, n.y) * .8).clone()), couro, queixo);
  // olhos com pálpebra pesada de quem se acha, sobrancelha e brilho
  const olhos = []; for (const s of [1, -1]) { const o = new THREE.Group(); o.position.set(s * .163, .165, .125); o.rotation.y = s * .68; cab.add(o); const g = mergeGeometries([pinta(bola(.05, 0, 0, 0, [1, 1, .6], 20, 14), () => '#fffaf2'), pinta(bola(.031, -s * .006, -.002, .0165, [1, 1, .55], 18, 12), () => '#7a4a1e'), pinta(bola(.018, -s * .006, -.002, .0285, [1, 1, .5], 14, 10), () => '#120608'), pinta(bola(.0075, .008, .012, .036, [1, 1, .6], 8, 6), () => '#ffffff')]); malha(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .12, clearcoat: 1 }), o, false);
    const pal = malha(pinta(new THREE.SphereGeometry(.0565, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), () => C.copy(DORSO).lerp(ROSA, .5).clone()), couro, o, false); pal.scale.z = .78; const sob = malha(pinta(tubo([[-.05, .06, .02, .008, .006], [0, .078, .026, .012, .009], [.05, .062, .018, .006, .005]], 8, 10), () => '#5e1f38'), palha, o, false); olhos.push({ pal, sob, s }); }
  // chapéu de palha com fita, meio de lado
  const chap = new THREE.Group(); chap.position.set(.01, .3, -.02); chap.rotation.set(-.1, 0, -.14); cab.add(chap); const aba = new THREE.LatheGeometry([[.0, .0], [.15, 0], [.2, -.004], [.27, -.012], [.325, .004], [.328, .014], [.27, .002], [.2, .01], [.16, .016]].map(p => new THREE.Vector2(...p)), 40), copa = new THREE.LatheGeometry([[.166, .0], [.163, .05], [.152, .125], [.125, .152], [.07, .146], [0, .138]].map(p => new THREE.Vector2(...p)), 36), fita = new THREE.LatheGeometry([[.169, .008], [.172, .03], [.168, .054]].map(p => new THREE.Vector2(...p)), 36); const trama = p => C.set('#e9cf95').offsetHSL(0, 0, Math.sin(Math.atan2(p.z, p.x) * 46) * .025 + Math.sin(p.y * 260 + Math.hypot(p.x, p.z) * 210) * .03).clone();
  malha(mergeGeometries([pinta(aba, trama), pinta(copa, trama), pinta(fita, () => '#7a1433')]), palha, chap);
  let t = Math.random() * 9, f = 0, pisca = 2, aceno = 0;
  const eu = { grupo, falando: 0, altura: 1.4, cabeca: cab,
    animar(dt, { vel = 0, inclina = 0, ar = false, gesto } = {}) {
      dt = Math.min(dt, .1); t += dt; eu.falando = Math.max(0, eu.falando - dt); f += ((eu.falando > 0 ? 1 : 0) - f) * (1 - Math.exp(-dt * 9)); aceno += ((gesto === 'acenar' || eu.falando > .3 && Math.abs(vel) < 6 ? 1 : 0) - aceno) * (1 - Math.exp(-dt * 6));
      const rap = Math.min(1, Math.abs(vel) / 24); tronco.rotation.set(.05 + rap * .16 + Math.sin(t * 1.9) * .012, 0, inclina * -.22); cab.rotation.set(-.06 - rap * .12 + Math.sin(t * 2.3) * .03 - f * .08, Math.sin(t * .8) * .16 * (1 - rap) + aceno * .3, .06 + Math.sin(t * 1.3) * .04 + f * Math.sin(t * 6) * .05);
      const s = Math.abs(Math.sin(t * 11)) * .55 + Math.abs(Math.sin(t * 6.7 + 1)) * .45; queixo.rotation.x = .02 + f * s * .2 + (ar ? .22 : 0); raboG.rotation.x = Math.sin(t * (3 + rap * 6)) * (.08 + rap * .1) - .05; raboG.rotation.y = Math.sin(t * 2.1) * .1;
      bracos[0].rotation.set(-1.5 * aceno, 0, aceno * (1.25 + Math.sin(t * 9) * .3)); bracos[1].rotation.set(Math.sin(t * 7) * .02, 0, 0); chap.rotation.x = -.1 - rap * .08 + (ar ? -.25 : 0); chap.position.y = .305 + (ar ? .05 : 0);
      pisca -= dt; if (pisca < -.14) pisca = 1.8 + Math.random() * 3; const fecha = pisca < 0 ? 1 : .0; for (const o of olhos) { o.pal.rotation.x = -.42 + fecha * 1.1 + f * .1; o.sob.position.y = f * .012 * (1 + Math.sin(t * 5 + o.s)); o.sob.rotation.z = o.s * (.1 + aceno * .15); }
    },
    soltar() { grupo.traverse(q => q.isMesh && q.geometry.dispose()); grupo.removeFromParent(); } };
  return eu;
}
