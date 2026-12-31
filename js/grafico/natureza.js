// Palmeiras, árvores, tufos, mata do outro lado do rio, barcos e a ponte estaiada.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, Obra, comMundo, sorteio, espelha } from './util.js';
import { Copias, registra, testes } from './visivel.js';
import { folhaPalmeira, ramalhete, tufo, telha } from './texturas.js';

const rnd = sorteio(77), V = (x, y, z) => new THREE.Vector3(x, y, z);

// Folhagem: sem inverter normal no verso, balanço de vento e luz atravessando a folha
export function folhagem(map, vento, corte = .42) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: corte, side: THREE.DoubleSide, roughness: .72, envMapIntensity: .8, alphaToCoverage: true });
  comMundo(m, { vert: `{float k=${vento.toFixed(2)};vec3 o=vec3(instanceMatrix[3].xyz);transformed.x+=sin(uTempo*1.3+o.x*.3+position.y*.5+position.z)*k*.06*max(position.y-1.,0.)*.4;transformed.y+=sin(uTempo*1.9+o.z+position.x*2.)*k*.02*length(position.xz);if(uTemp>0.){float lv=uTemp*max(position.y-1.,0.);transformed.x+=lv*(.05+.045*sin(uTempo*3.7+o.x*.2+position.z)+.02*sin(uTempo*9.1+position.x*3.));transformed.y+=uTemp*.05*sin(uTempo*7.3+position.x*2.+o.z)*length(position.xz)*k;}}`, vcab: 'uniform float uTemp;',
    emissao: 'totalEmissiveRadiance+=diffuseColor.rgb*uSolCor*.11*pow(max(dot(normalize(vMundo-cameraPosition),uSolDir),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*luzLab(vMundo)*1.6;{vec3 vf=normalize(vMundo-cameraPosition);float cl=pow(clamp(dot(normalize(vf.xz+1e-5),normalize(uSolDir.xz+1e-5))*.5+.5,0.,1.),3.);totalEmissiveRadiance+=diffuseColor.rgb*uSolCor*vec3(.5,1.,.7)*cl*.055*smoothstep(1.,7.,vMundo.y);}' });
  const antes = m.onBeforeCompile; m.onBeforeCompile = s => { antes(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
  return m;
}
export function instancias(geo, mat, lista, cena, { sombra = true, recebe = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, lista.length), o = new THREE.Object3D();
  lista.forEach(([x, z, y = 0, s = 1, r = rnd() * 6.283], i) => { o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = sombra; im.receiveShadow = recebe; im.computeBoundingSphere(); cena.add(im); return im;
}

// Plantas que só entram no desenho quando aparecem. raio/base/topo dão a caixa de uma muda de tamanho 1, com folga para o vento.
export function plantas(cena, geo, mat, lista, raio, base, topo, op = {}) {
  const o = new THREE.Object3D(), l = lista.map(([x, z, y = 0, s = 1, r = rnd() * 6.283]) => { o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(s); o.updateMatrix(); return { m: o.matrix.clone(), c: new THREE.Box3(V(x - raio * s, y + base * s, z - raio * s), V(x + raio * s, y + topo * s, z + raio * s)) }; });
  return new Copias(cena, [{ geo, simples: op.simples, mat }], l, op);
}
export function geoPalmeira() {
  const curva = new THREE.QuadraticBezierCurve3(V(0, -.1, 0), V(.15, 4, 0), V(.9, 7.6, .2));
  const tr = new THREE.TubeGeometry(curva, 9, .17, 7); const p = tr.attributes.position, n = tr.attributes.normal; // engrossa o pé e marca anéis
  for (let i = 0; i < p.count; i++) { const a = Math.floor(i / 8), k = (a === 0 ? .14 : a === 1 ? .05 : 0) + (a % 2 ? .015 : -.015); p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i), p.getZ(i) + n.getZ(i) * k); }
  const pos = [], nor = [], uv = [], idx = [], topo = V(.9, 7.55, .2);
  for (let f = 0; f < 15; f++) {
    const a = f / 15 * 6.283 * 2.02 + rnd() * .3, cam = f % 3, L = 3.1 + rnd() * .7, el = [.95, .45, -.05][cam], cx = Math.cos(a), cz = Math.sin(a), k = pos.length / 3, S = 5;
    for (let s = 0; s <= S; s++) { const t = s / S, r = Math.sin(t * 1.35) * L * .92, y = Math.sin(el) * r - t * t * [1.5, 2.1, 2.3][cam] + t * .3, w = .72 * (1 - t * .25);
      for (const l of [-1, 0, 1]) { pos.push(topo.x + cx * r - cz * w * l, topo.y + y - Math.abs(l) * w * .42, topo.z + cz * r + cx * w * l); const q = V(-cz * l * .35 + cx * .25, .9, cx * l * .35 + cz * .25).normalize(); nor.push(q.x, q.y, q.z); uv.push(t, .5 + l * .5); } }
    for (let s = 0; s < S; s++) for (const c of [0, 1]) { const q = k + s * 3 + c; idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
  }
  const fo = new THREE.BufferGeometry(); fo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); fo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fo.setIndex(idx);
  // de longe, na sombra e no espelho: a mesma folha com três dobras em vez de cinco
  const fs = new THREE.BufferGeometry(), is = []; for (const k in fo.attributes) fs.setAttribute(k, fo.attributes[k]); for (let f = 0; f < 15; f++) for (const [a, b] of [[0, 1], [1, 3], [3, 5]]) for (const c of [0, 1]) { const q = f * 18 + a * 3 + c, w = f * 18 + b * 3 + c; is.push(q, w, q + 1, q + 1, w, w + 1); } fs.setIndex(is);
  return [tr, fo, fs];
}
export function geoArvore() {
  const o = new Obra(); o.cilindro('t', '#fff', 0, -.1, 0, .3, .2, 2.7, 7); o.barra('t', '#fff', [0, 2.2, 0], [1.2, 3.9, .3], .1); o.barra('t', '#fff', [0, 2.3, 0], [-1, 4, -.6], .1); o.barra('t', '#fff', [0, 2.4, 0], [.1, 4.2, 1], .09);
  const partes = [], c = V(0, 4.5, 0);
  const tufos = [[0, .5, 0, 1.05], [1.35, -.35, .5, .74], [-1.15, -.2, -.7, .8], [.1, -.5, -1.4, .62]];
  for (let i = 0; i < 38; i++) { const tf = tufos[i % 4], y = 1 - (i + .5) / 38 * 1.7, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, y, Math.sin(a) * r), g = new THREE.PlaneGeometry(2.4, 2.4); g.rotateZ(rnd() * 6.28); const m = new THREE.Matrix4().lookAt(d, V(0, 0, 0), V(0, 1, .01)); g.applyMatrix4(m);
    const p = V(d.x * 1.45 * tf[3] + tf[0], d.y * 1.05 * tf[3] + tf[1], d.z * 1.45 * tf[3] + tf[2]).add(c); g.translate(p.x, p.y, p.z); const P = g.attributes.position, N = g.attributes.normal; for (let k = 0; k < 4; k++) { const n = V(P.getX(k), P.getY(k), P.getZ(k)).sub(V(0, 3.8, 0)).normalize(); N.setXYZ(k, n.x, n.y, n.z); } partes.push(g); }
  return [o.geometria('t'), mergeGeometries(partes)];
}

export function criarNatureza(cena, mapa, extras) {
  const reboco = extras.normalReboco, r = {};
  const casca = new THREE.MeshStandardMaterial({ color: '#8d7760', roughness: .95, normalMap: reboco });
  // troncos numa malha só; copas instanciadas
  const [pt, pf, ps] = geoPalmeira(), palmas = [...mapa.PALMEIRAS.map(([x, z]) => [x, z, 0, .92 + rnd() * .3, rnd() * 6.283]), ...extras.palmeiras.map(q => [...q, rnd() * 6.283])];
  const [at, af] = geoArvore(), arv = [...mapa.ARVORES.map(([x, z]) => [x, z, 0, .95 + rnd() * .35, rnd() * 6.283]), ...extras.arvores.map(q => [...q, rnd() * 6.283])], ramo = ramalhete(), tr = new Obra(), O3 = new THREE.Object3D();
  for (const [g, l] of [[pt, palmas], [at, arv]]) for (const [x, z, y, s, a] of l) { O3.position.set(x, y, z); O3.rotation.y = a; O3.scale.setScalar(s); O3.updateMatrix(); tr.poe('t', g, '#fff', O3.matrix); }
  const troncos = r.troncos = espelha(new THREE.Mesh(tr.geometria('t'), casca)); troncos.castShadow = troncos.receiveShadow = true; cena.add(troncos);
  plantas(cena, pf, folhagem(folhaPalmeira(), 1), palmas, 5.4, 3.8, 11, { simples: ps, longe: 48, espelho: true }); plantas(cena, af, folhagem(ramo, .5), arv, 4, .8, 8);
  // arbustos: bolinhas de ramos
  const ab = []; for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(1.25, 1.25), a = i / 9 * 6.283, inc = i % 3 * .5; g.rotateX(-inc); g.translate(0, .1 + inc * .3, .3); g.rotateY(a); g.translate(0, .4, 0); const N = g.attributes.normal, P = g.attributes.position; for (let k = 0; k < 4; k++) { const n = V(P.getX(k), P.getY(k) + .25, P.getZ(k)).normalize(); N.setXYZ(k, n.x, n.y, n.z); } ab.push(g); }
  r.arbustos = plantas(cena, mergeGeometries(ab), folhagem(ramo, .2), extras.arbustos, 1.2, -.3, 1.6, { bloco: 12 });
  const tg = mergeGeometries([0, 1.05, 2.1].map(a => { const g = new THREE.PlaneGeometry(.62, .42); g.translate(0, .19, 0); g.rotateY(a); const N = g.attributes.normal; for (let k = 0; k < 4; k++) N.setXYZ(k, 0, 1, 0); return g; }));
  { const mt = folhagem(tufo(), .3); mt.color.set('#bcc8a0'); r.tufos = plantas(cena, tg, mt, extras.tufos, .5, -.2, .7, { sombra: false, bloco: 20 }); }

  // Mata: paredões de copa em camadas, com serra atrás. Do outro lado do rio e fechando a cidade.
  const O = new Obra(), faixa = (pts, alt, cor, y0 = -1) => { const b = O.balde('mata'), k = b.p.length / 3, c = new THREE.Color(cor); let L = 0;
    pts.forEach(([x, z], i) => { const h = alt(i / (pts.length - 1), i); if (i) L += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]); for (const [y, e, ny] of [[y0, .32, .1], [h * .62, .7, .35], [h, 1.18, .9]]) { b.p.push(x, y, z); const d = Math.hypot(x, z) || 1; b.n.push(-x / d * (1 - ny), ny, -z / d * (1 - ny)); b.u.push(L / 26, y / 26); b.c.push(c.r * e, c.g * e, c.b * e); } });
    for (let i = 0; i < pts.length - 1; i++) for (const q of [0, 1]) { const a = k + i * 3 + q; b.i.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); } };
  const linha = (n, x0, x1, z, curv = 0) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [x0 + (x1 - x0) * t, z + Math.sin(t * Math.PI) * curv]; });
  faixa(linha(260, -1240, 1240, -840, -110), t => 34 + 30 * Math.sin(t * 9 + 1) ** 2 + 15 * Math.sin(t * 22) + 5 * Math.sin(t * 71) + 2.5 * Math.sin(t * 190) + rnd() * 3, '#3f6a58');
  faixa(linha(230, -1150, 1150, -690, -60), (t, i) => 27 + 13 * Math.sin(t * 23) + 6 * Math.sin(t * 61) + rnd() * 7, '#35602f');
  faixa(linha(230, -880, 880, -640, -40), (t, i) => 13 + 5 * Math.sin(t * 40) + rnd() * 6.5, '#46752f');
  const anel = (r, a0, a1, n) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [Math.cos(a) * r, Math.sin(a) * r]; });
  faixa(anel(395, -.36, Math.PI + .36, 460), (t, i) => { const k = Math.min(1, Math.min(t, 1 - t) / .16); return 6 + 4 * Math.abs(Math.sin(t * 160)) + 1.5 * Math.abs(Math.sin(t * 260)) + (26 + 14 * Math.sin(t * 19) + 7 * Math.sin(t * 47) + 5 * Math.abs(Math.sin(t * 143))) * k * k * (3 - 2 * k); }, '#3a6a34');
  // margens de cá do rio, para leste e oeste, e o fecho lá longe: de jet ski não se vê a beira do mundo
  for (const s of [-1, 1]) { for (const [dz, base, cor] of [[16, 9, '#35602f'], [0, 4.5, '#4c7f35']]) faixa(Array.from({ length: 420 }, (_, i) => { const t = (i / 419) ** 1.7; return [s * (300 + t * 950), -136 + dz - Math.sin(t * 9) * 9 - t * 26]; }), t => { const k = Math.min(1, t * 26); const u = t * 950 + dz * 5; return .4 + k * (base + 4.2 * Math.abs(Math.sin(u * .11)) + 1.8 * Math.abs(Math.sin(u * .19 + 1)) + 3 * Math.sin(u * .021)) * (1 + t * .7); }, cor); faixa(Array.from({ length: 50 }, (_, i) => { const t = i / 49; return [s * (1250 - t * 380), -150 - t * 500]; }), t => 20 + 8 * Math.sin(t * 29) + rnd() * 6, '#3a6a4c'); }
  faixa(linha(90, -880, 880, -634, -40), t => .9 + .5 * Math.sin(t * 60), '#d8bd8c', -.6); // praia da outra margem
  const mm = comMundo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, envMapIntensity: .7 }), { cor: 'vec2 mu=vec2(vMundo.x+vMundo.z,vMundo.y*1.5);float mc=texture2D(uRuido,mu*.012).b*.6+texture2D(uRuido,mu*.005).r*.7;diffuseColor.rgb*=.35+mc*1.15;' });
  r.mata = espelha(new THREE.Mesh(O.geometria('mata'), mm)); cena.add(r.mata);

  r.rio = criarPonte(cena, reboco, extras.brilhos); r.barcos = criarBarcos(cena, extras.brilhos); return r;
}

function criarPonte(cena, reboco, brilhos) {
  const o = new Obra(), A = V(210, 0, -116), B = V(-185, 0, -600), L = A.distanceTo(B), ry = Math.atan2(B.x - A.x, B.z - A.z), alto = s => 8 + 17 * Math.sin(Math.min(1, s / L) * Math.PI) ** .8;
  const mundo = new THREE.Matrix4().makeRotationY(ry).setPosition(A), acende = (x, y, z, cor, t, f = 0) => { const p = V(x, y, z).applyMatrix4(mundo); brilhos.push([p.x, p.y, p.z, cor, t, f]); };
  o.em(A.x, 0, A.z, ry, () => {
    const n = 26, cc = '#e9e3d6'; o.caixa('p', '#cfc7b8', 0, 0, -8, 20, 7.6, 26);
    for (let i = 0; i < n; i++) { const s0 = i * L / n, s1 = (i + 1) * L / n, y0 = alto(s0), y1 = alto(s1), sm = (s0 + s1) / 2, ym = (y0 + y1) / 2, inc = -Math.atan2(y1 - y0, s1 - s0), c = L / n + .4;
      o.caixa('p', '#58585c', 0, ym - .1, sm, 15, .2, c, inc); o.caixa('p', cc, 0, ym - 1.7, sm, 16.4, 1.6, c, inc); o.caixa('p', '#b9b1a3', 0, ym - 3.1, sm, 8, 1.5, c, inc); for (const l of [-1, 1]) o.caixa('p', '#fffaf0', l * 8, ym, sm, .35, 1.05, c, inc);
      for (const l of [-1, 1]) for (let k = 0; k < 2; k++) { const s = s0 + (k + .5) * L / n / 2, y = alto(s); acende(l * 8.1, y + 1.6, s, '#ffb765', 4.2); }
      if (i % 2 === 0 && [200, 410].every(p => Math.abs(p - s0) > 34)) for (const l of [-4.5, 4.5]) o.cilindro('p', '#c4bcae', l, -4, s0, 1.25, 1.1, y0 + 1.2, 9); }
    for (const zp of [200, 410]) { const yp = alto(zp);
      for (const l of [-1, 1]) { const g = new THREE.BoxGeometry(1, 1, 1), a = V(l * 13.5, -5, zp), b = V(l * 2.6, 74, zp), d = b.clone().sub(a), len = d.length(); o.poe('p', g, '#f4eee1', new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(3, len, 4.4))); }
      o.caixa('p', '#f4eee1', 0, yp - 5.4, zp, 24, 2.6, 3.6); o.caixa('p', '#fbf6ea', 0, 58, zp, 8.6, 38, 3.8); o.caixa('p', '#fbf6ea', 0, 96, zp, 3.4, 5, 2.4); o.caixa('p', '#b9b1a3', 0, -3, zp, 34, 4.4, 14); acende(0, 103, zp, '#ff4030', 7, 1);
      for (let i = 0; i < 9; i++) for (const l of [-1, 1]) for (const s of [-1, 1]) { const zq = zp + s * (15 + i * 10.4), a = [l * 3.4, 62 + i * 3.6, zp + s * 1.5], b = [l * 8, alto(zq) + .4, zq]; o.barra('p', '#fff7e6', a, b, .19);
        for (let k = 1; k < 5; k++) acende(a[0] + (b[0] - a[0]) * k / 5, a[1] + (b[1] - a[1]) * k / 5, a[2] + (b[2] - a[2]) * k / 5, zp === 200 ? '#2fe0cf' : '#ff6a5c', 1.9); } }
  });
  const m = comMundo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, normalMap: reboco }), { emissao: 'totalEmissiveRadiance+=aceso(vMundo)*diffuseColor.rgb*uNoite*uNoite*mix(vec3(.05,.9,.85),vec3(1.3,.32,.22),(1.-smoothstep(-330.,-235.,vMundo.z)))*(.2+.75*smoothstep(20.,40.,vMundo.y)*(1.-smoothstep(40.,135.,vMundo.y)));' });
  const ponte = espelha(new THREE.Mesh(o.geometria('p'), m)); cena.add(ponte); return { ponte };
}

function criarBarcos(cena, brilhos) {
  const o = new Obra(); // "recreio" regional: casco de madeira, dois conveses abertos, redes coloridas
  const casco = new THREE.Shape(); casco.moveTo(-2.6, -9); casco.lineTo(2.6, -9); casco.lineTo(2.7, 3); casco.quadraticCurveTo(2.2, 8, 0, 11.5); casco.quadraticCurveTo(-2.2, 8, -2.7, 3); casco.lineTo(-2.6, -9);
  const g = (h, e = 1) => { const q = new THREE.ExtrudeGeometry(casco, { depth: h, bevelEnabled: false, curveSegments: 5 }); q.rotateX(-Math.PI / 2); q.scale(e, 1, -e); q.index || q.setIndex([...Array(q.attributes.position.count).keys()]); const i = q.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 2]; i[k + 2] = t; } q.computeVertexNormals(); return q; }, M = (y) => new THREE.Matrix4().makeTranslation(0, y, 0);
  o.poe('b', g(1.1, .96), '#8c1f2b', M(-.5)); o.poe('b', g(.75), '#ffffff', M(.6)); o.poe('b', g(.16, 1.03), '#1f7fa8', M(1.25));
  for (const [y, z0, z1] of [[1.4, -8.4, 5], [3.9, -8.4, 3]]) { o.caixa('b', '#fbf6ea', 0, y + 2.3, (z0 + z1) / 2, 5.5, .2, z1 - z0 + .8); for (let z = z0; z <= z1; z += (z1 - z0) / 6) for (const l of [-2.4, 2.4]) o.caixa('b', '#fff', l, y, z, .14, 2.3, .14); for (const l of [-2.45, 2.45]) { o.caixa('b', y > 2 ? '#1f7fa8' : '#e2a21c', l, y, (z0 + z1) / 2, .08, .7, z1 - z0); } o.caixa('b', '#efe6d2', 0, y, z0 + 2, 3.6, 2.2, 3.4);
    ['#e84a5f', '#f7b32b', '#2ec4b6', '#6a4c93'].forEach((c, i) => o.caixa('b', c, (i % 2 - .5) * 2, y + .9, z0 + 5.5 + i * 1.5, 1.7, .3, .5)); }
  o.caixa('b', '#fff', 0, 6.4, 1, 3, 1.6, 2.6); o.caixa('b', '#17323c', 0, 6.9, 2.32, 2.7, .8, .06); o.caixa('b', '#e84a5f', 0, 8, .8, 3.5, .15, 3.4); o.cilindro('b', '#eee', 0, 8, -3, .08, .05, 3, 5);
  const mat = comMundo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), { emissao: 'totalEmissiveRadiance+=diffuseColor.rgb*luzLab(vMundo)*.9;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.3)*uNoite*uNoite*.55*smoothstep(1.2,3.,vMundo.y)*step(vMundo.y,5.9);' });
  const B = [[-100, -228, 1.2, 1.15], [20, -184, -1.9, 1], [-230, -250, 1.7, 1.3], [95, -322, 1.5, 1.35], [-20, -400, -1.4, 1.5], [-150, -172, 1.45, .55], [70, -178, -1.7, .5]]; // COLISORES_AGUA em mapa.js usa estes números
  const im = new THREE.InstancedMesh(o.geometria('b'), mat, B.length), T = new THREE.Object3D(); im.frustumCulled = false; espelha(im); cena.add(im);
  B.forEach(([x, z, r, s]) => { const c = Math.sin(r), k = Math.cos(r); brilhos.push([x, 8.6 * s, z, '#ffd9a0', 6 * s, 0], [x + c * 9 * s, 2.6 * s, z + k * 9 * s, '#fff0cc', 7 * s, 0], [x + k * 2.6 * s, 4.4 * s, z - c * 2.6 * s, '#ff3a2c', 3 * s, 0], [x - k * 2.6 * s, 4.4 * s, z + c * 2.6 * s, '#35ff8a', 3 * s, 0]); });
  let era = true, lig = false; registra({ passe(m) { if (m > 1) return; lig = true; era = im.visible; if (era && testes.ligado) im.visible = B.some(([x, z, , s]) => testes.ve(x - 13 * s, -1, z - 13 * s, x + 13 * s, 12 * s, z + 13 * s)); }, depois() { if (lig) { im.visible = era; lig = false; } } });
  return { malha: im, geo: im.geometry, mat, anima(t) { B.forEach(([x, z, r, s], i) => { T.position.set(x + Math.sin(t * .06 + i) * .8, -.25 + Math.sin(t * .9 + i * 2) * (.09 + .2 * U.uTemp.value), z); T.rotation.set(Math.sin(t * .7 + i) * (.012 + .03 * U.uTemp.value), r, Math.sin(t * .8 + i * 1.7) * (.022 + .05 * U.uTemp.value), 'YXZ'); T.scale.setScalar(s); T.updateMatrix(); im.setMatrixAt(i, T.matrix); }); im.instanceMatrix.needsUpdate = true; } };
}
