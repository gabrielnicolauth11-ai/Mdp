// Bolt, o cachorro: West Highland White Terrier velhinho, branco e peludo.
import { THREE, PI, sin, cos, abs, max, min, exp, V, mistura, lim, rampa, gauss, LADOS, suf, sorteio, curva, superficie, corpo, tubo, esfera, matGeral, matPelo, Montador, Esqueleto, entre, mescla } from './base.js';
import { vesteLeve } from './leve.js';

export function criarBolt() {
  const grupo = new THREE.Group(), E = new Esqueleto(), G = matGeral(), F = matPelo(), R = sorteio(9), CY = .345, CZ = .235; // centro da cabeça
  E.osso('raiz', null, 0, .19, 0); E.osso('pescoco', 'raiz', 0, .25, .13); E.osso('cabeca', 'pescoco', 0, .31, .19); E.osso('queixo', 'cabeca', 0, CY - .035, CZ + .05); E.osso('rabo', 'raiz', 0, .245, -.185);
  const PATAS = { FE: [.058, .115], FD: [-.058, .115], TE: [.060, -.125], TD: [-.060, -.125] };
  for (const [n, [x, z]] of Object.entries(PATAS)) { E.osso('perna' + n, 'raiz', x, .165, z); E.osso('pata' + n, 'perna' + n, x, .085, z); }
  for (const s of LADOS) { E.osso('orelha' + suf(s), 'cabeca', s * .050, CY + .062, CZ - .015); E.osso('palp' + suf(s), 'cabeca', s * .034, CY + .012, CZ + .070); }
  const M = new Montador(E), branco = '#fffaf0', sombra = '#d9cbb4', rosa = '#e9b3a4';
  // superfícies: devolvem ponto; os tufos nascem nelas
  const tronco = (u, v) => { const [z, rx, ry, cy] = curva([[.185, .004, .004, .262], [.18, .045, .055, .256], [.14, .078, .088, .232], [.06, .092, .098, .208], [-.04, .092, .092, .202], [-.13, .090, .092, .206], [-.185, .062, .066, .212], [-.205, .004, .004, .214]], v), a = u * 2 * PI; return [sin(a) * rx, cy + cos(a) * ry * (cos(a) < 0 ? 1.08 : 1), z]; };
  const cabeca = (u, v) => { const a = u * 2 * PI, t = v * PI, dy = -cos(t), dx = sin(a) * sin(t), dz = cos(a) * sin(t); return [dx * .098 * (1 + .06 * gauss(dy + .35, .3)), CY + dy * .084, CZ + dz * .078]; };
  const focinho = (u, v) => { const [z, r, cy] = curva([[.125, .002, -.016], [.122, .026, -.017], [.105, .038, -.020], [.07, .046, -.022], [.03, .05, -.02]], v), a = u * 2 * PI; return [sin(a) * r * 1.08, CY + cy + cos(a) * r * .86, CZ + z]; };
  const pescoco = (u, v) => { const [y, r, z] = curva([[.20, .070, .135], [.26, .074, .155], [.31, .072, .19]], v), a = u * 2 * PI; return [sin(a) * r, y, z + cos(a) * r]; };
  const pesoTronco = p => { const w = rampa(.10, .19, p.z) * rampa(.20, .27, p.y); return [['raiz', 1 - w], ['pescoco', w]]; }, pesoPesc = entre('cabeca', 'raiz', .32, .22);
  const tomPelo = (p, n) => mescla(branco, sombra, .55 * rampa(.2, -1, n.y) + .10);
  const base = (fn, nu, nv, peso, rep, tom = tomPelo) => M.por(superficie(nu, nv, fn, { fechaU: true, rep }), F, tom, { peso });
  base(tronco, 20, 14, pesoTronco, [3, 3]); base(cabeca, 20, 13, 'cabeca', [3, 2]); base(pescoco, 14, 4, pesoPesc, [3, 1]);
  base(focinho, 14, 7, 'cabeca', [2, 1], (p, n) => mescla(branco, '#cdbb9f', .35 * rampa(CZ + .06, CZ + .12, p.z) + .3 * rampa(.2, -1, n.y)));
  /** Espalha tufos: folhinhas dobradas com a normal da superfície, para o branco parecer fofo e não espetado. */
  function tufos(fn, n, { comp, larg, fluxo, peso, onde = () => true, levanta = .4 }) {
    const pos = [], nor = [], cor = [], uv = [], idx = []; let feitos = 0, tenta = 0; const eps = .004;
    while (feitos < n && tenta++ < n * 12) {
      const u = R(), v = R(.04, .96), p = V(...fn(u, v)); if (!onde(p)) continue;
      const du = V(...fn((u + eps) % 1, v)).sub(p), dv = V(...fn(u, v + eps)).sub(p), nn = du.cross(dv).normalize(); if (!nn.lengthSq()) continue; feitos++;
      const f = fluxo(p, nn).clone().add(V(R(-.3, .3), R(-.3, .3), R(-.3, .3))), tg = f.addScaledVector(nn, -f.dot(nn)).normalize(), lado = nn.clone().cross(tg).normalize(), c = comp * R(.7, 1.25), l = larg * R(.7, 1.2), i0 = pos.length / 3;
      const dir1 = tg.clone().addScaledVector(nn, levanta), dir2 = tg.clone().addScaledVector(nn, levanta * .25); p.addScaledVector(nn, -.004);
      const meio = p.clone().addScaledVector(dir1, c * .5), ponta = meio.clone().addScaledVector(dir2, c * .6);
      for (const [q, x, k] of [[p, -l * .6, .10], [p, l * .6, .10], [meio, -l * .55, .02], [meio, l * .55, .02], [ponta, 0, -.05]]) { pos.push(...q.clone().addScaledVector(lado, x).toArray()); nor.push(...nn.clone().addScaledVector(lado, x * 30).normalize().toArray()); const w = tomPelo(p, nn).multiplyScalar(1 - k); cor.push(w.r, w.g, w.b); uv.push(u * 3 + x * 8, v * 3); }
      idx.push(i0, i0 + 3, i0 + 1, i0, i0 + 2, i0 + 3, i0 + 2, i0 + 4, i0 + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    let i = 0; M.por(g, F, () => { const c = new THREE.Color(cor[i], cor[i + 1], cor[i + 2]); i += 3; return c; }, { peso });
  }
  tufos(tronco, 330, { comp: .058, larg: .017, peso: pesoTronco, fluxo: p => V(p.x * 4, -.9 - (p.y < .22 ? 1.2 : 0), -.6) });
  tufos(cabeca, 230, { comp: .044, larg: .014, peso: 'cabeca', levanta: .55, onde: p => !(p.z > CZ + .045 && abs(p.x) < .058 && p.y < CY + .035 && p.y > CY - .05), fluxo: (p, n) => V(n.x * 1.4 + p.x * 8, (p.y - CY) * 9 + .1, -.35) });
  tufos(focinho, 60, { comp: .030, larg: .010, peso: 'cabeca', levanta: .25, onde: p => p.z < CZ + .108 && p.y < CY - .012, fluxo: p => V(p.x * 14, -1, -.2) });
  tufos(pescoco, 70, { comp: .055, larg: .016, peso: pesoPesc, fluxo: p => V(p.x * 3, -1, .1) });
  // pernas e patinhas
  for (const [n, [x, z]] of Object.entries(PATAS)) {
    const tras = n[0] === 'T', peso = entre('perna' + n, 'pata' + n, .105, .065), g = [[0, .020, .022, z + .006], [.006, .032, .036, z + .008], [.028, .032, .035, z + .006], [.055, .028, .029, z], [.095, .033, tras ? .042 : .035, z - (tras ? .006 : 0)], [.14, .040, tras ? .058 : .044, z], [.19, .030, .04, z], [.21, .003, .003, z]].map(q => [...q, x]);
    M.por(corpo(g, 12, 11, { rep: [2, 2] }), F, p => mescla(branco, sombra, .25 + .3 * rampa(.05, 0, p.y)), { peso });
    const fn = (u, v) => { const [y, rx, rz, cz, cx] = curva(g, v * .9), a = u * 2 * PI; return [cx + sin(a) * rx, y, cz + cos(a) * rz]; }; tufos(fn, 36, { comp: .034, larg: .012, peso, onde: p => p.y > .035, fluxo: () => V(0, -1, -.1) });
    for (const k of [-1, 0, 1]) M.por(esfera(.0052, x + k * .012, .008, z + .043 - abs(k) * .004, 5, 4), G, '#4a3f3a', { acab: 'couro', peso: 'pata' + n });
  }
  // rabo em cenoura
  const pr = [[0, .225, -.175], [0, .262, -.200], [0, .305, -.212], [0, .348, -.208]].map(p => V(...p)), rr = t => .022 * (1 - t) ** .55 + .002; M.por(tubo(pr, rr, 8, 9, { rep: [2, 1] }), F, branco, { peso: 'rabo' });
  tufos((u, v) => { const p = new THREE.CatmullRomCurve3(pr).getPoint(v * .85), a = u * 2 * PI, r = rr(v * .85); return [p.x + sin(a) * r, p.y, p.z + cos(a) * r]; }, 46, { comp: .032, larg: .011, peso: 'rabo', levanta: .35, fluxo: () => V(0, 1, 0) });
  for (const s of LADOS) {
    const L = suf(s);
    // orelha: cone achatado em pé, rosa por dentro
    const orelha = (esc, sai) => superficie(12, 6, (u, v) => { const a = u * 2 * PI, r = (1 - v) ** .72 * esc; return [s * (.052 + v * .016) + sin(a) * r * .027, CY + .052 + v * .070 * (esc < 1 ? .86 : 1), CZ - .012 + cos(a) * r * .010 + sai]; }, { fechaU: true });
    M.por(orelha(1, 0), F, branco, { peso: 'orelha' + L }); M.por(orelha(.68, .0062), G, rosa, { acab: 'fosco', peso: 'orelha' + L });
    // olhos escuros e vivos + pálpebra
    const ex = s * .034, ey = CY + .012, ez = CZ + .070; M.por(esfera(.0170, ex, ey, ez, 12, 9), G, '#140c0a', { acab: 'brilho', peso: 'cabeca' }); M.por(esfera(.0046, ex + .0045, ey + .006, ez + .0148, 6, 5), G, '#ffffff', { acab: 'brilho', peso: 'cabeca' });
    M.por(new THREE.SphereGeometry(.0186, 10, 5, 0, 2 * PI, 0, PI / 2).rotateX(-.42).translate(ex, ey, ez), G, '#dccab2', { acab: 'fosco', peso: 'palp' + L });
    // sobrancelha peluda de velhinho
    tufos((u, v) => [ex + (u - .5) * .040, CY + .030 + v * .012, CZ + .076 - v * .008], 9, { comp: .026, larg: .009, peso: 'cabeca', levanta: .5, fluxo: () => V(s * .7, .55, .3) });
  }
  // nariz, boca, linguinha
  M.por(esfera(.0165, 0, 0, 0, 12, 8, [1.1, .9, .9]).translate(0, CY - .003, CZ + .122), G, '#17110f', { acab: 'couro', peso: 'cabeca' });
  for (const s of LADOS) M.por(tubo([[0, CY - .018, CZ + .128], [s * .006, CY - .034, CZ + .125], [s * .020, CY - .040, CZ + .114], [s * .036, CY - .030, CZ + .098]], .0022, 8, 4), G, '#2b1d18', { acab: 'fosco', peso: 'cabeca' });
  M.por(superficie(14, 6, (u, v) => { const a = u * 2 * PI, t = v * PI; return [sin(a) * sin(t) * .027, CY - .046 - cos(t) * .012, CZ + .082 + cos(a) * sin(t) * .030]; }, { fechaU: true }), F, '#efe4d2', { peso: 'queixo' });
  M.por(superficie(10, 6, (u, v) => { const a = u * 2 * PI, t = v * PI; return [sin(a) * sin(t) * .012, CY - .040 - cos(t) * .004 - rampa(.09, .13, .1 + cos(a) * sin(t) * .024) * .006, CZ + .104 + cos(a) * sin(t) * .022]; }, { fechaU: true }), G, '#e5828a', { acab: 'couro', peso: 'queixo' });
  // coleira vinho com medalha
  const col = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; col.push(V(sin(a) * .078, .262 - cos(a) * .014, .152 + cos(a) * .080)); }
  M.por(tubo(col, () => [.0085, .0085], 24, 6, { fechado: true }), G, '#7a1433', { acab: 'couro', peso: pesoPesc }); M.por(new THREE.CylinderGeometry(.015, .015, .005, 14).rotateX(PI / 2 - .2).translate(0, .224, .238), G, '#e2b25a', { acab: 'ouro', peso: pesoPesc });
  const esq = E.montar(grupo, M); grupo.name = 'bolt';

  // traje de passeio, feito só quando ele monta: óculos de piloto na moto, coletinho salva-vidas no jetski
  const trajes = {}; function traje(nome) {
    if (trajes[nome]) return trajes[nome]; const N = new Montador(E);
    if (nome === 'jetski') {
      const colete = (sai, z0, z1, cor, acab) => N.por(superficie(22, 6, (u, v) => { const z = mistura(z0, z1, v), k = lim((.18 - z) / .385), [x, y] = tronco(u, k), f = sai * (v === 0 || v === 1 ? .55 : 1), a = u * 2 * PI; return [x + sin(a) * f, y + cos(a) * f * (cos(a) < 0 ? .55 : 1), z]; }, { fechaU: true }), G, cor, { acab, peso: pesoTronco });
      colete(.040, -.125, .075, '#f26a1b', 'fosco'); for (const z of [-.085, .030]) colete(.045, z - .012, z + .012, '#1d2a3a', 'couro'); colete(.0435, -.040, -.018, '#f7f0dc', 'brilho'); N.por(tubo([[0, .330, .02], [0, .372, -.01], [0, .372, -.05], [0, .335, -.08]], [.008, .014], 6, 5), G, '#1d2a3a', { acab: 'couro', peso: 'raiz' }); // alça
    } else {
      for (const s of LADOS) { N.por(new THREE.TorusGeometry(.027, .0075, 6, 14).rotateX(-.55).rotateY(s * .30).translate(s * .033, CY + .058, CZ + .070), G, '#8a5a30', { acab: 'couro', peso: 'cabeca' }); N.por(esfera(1, 0, 0, 0, 10, 6, [.025, .025, .009]).rotateX(-.55).rotateY(s * .30).translate(s * .033, CY + .058, CZ + .070), G, '#f0a43a', { acab: 'brilho', peso: 'cabeca' }); }
      const fita = Array.from({ length: 13 }, (_, i) => { const a = mistura(.62, 2 * PI - .62, i / 12); return V(sin(a) * .094, CY + .050 - (1 - cos(a)) * .010, CZ - .004 + cos(a) * .080); }); N.por(tubo(fita, [.0045, .012], 16, 5), G, '#3a2418', { acab: 'couro', peso: 'cabeca' });
    }
    trajes[nome] = E.malha(grupo, esq, ...N.unir()[0]); trajes[nome].castShadow = false; return trajes[nome]; // a sombra do corpo já cobre
  }
  const o = E.o; let t = 0, fase = 0, pisca = 2, s = 0, latido = 0, mt = 0, salto = 0;
  function animar(dt, { vel = 0, acao = null } = {}) {
    dt = min(dt, .05); t += dt; vel = abs(vel); const anda = rampa(.05, .9, vel), corre = rampa(2, 6, vel); const monta = acao === 'moto', veste = monta ? (grupo.parent?.name === 'jetski' ? 'jetski' : 'moto') : ''; for (const n of ['jetski', 'moto']) if (veste === n) traje(n).visible = true; else if (trajes[n]) trajes[n].visible = false;
    if ((acao === 'sentado' || monta) && s === 0 && t < .1) s = 1; mt += ((monta ? 1 : 0) - mt) * (1 - exp(-dt * 10)); salto += ((acao === 'pulo' ? 1 : 0) - salto) * (1 - exp(-dt * 14));
    s += ((acao === 'sentado' || monta ? 1 : 0) - s) * (1 - exp(-dt * 8)); latido += ((acao === 'latir' ? 1 : 0) - latido) * (1 - exp(-dt * 14)); fase += dt * min(7 + vel * 1.9, 17) * anda;
    const passo = mistura(.42, .72, corre) * anda * (1 - s), au = max(0, sin(t * 11)) * latido;
    for (const n of Object.keys(PATAS)) { // trote: pares em diagonal
      const f = fase + (n === 'FE' || n === 'TD' ? 0 : PI), tr = n[0] === 'T'; o['perna' + n].rotation.set(-sin(f) * passo + s * (tr ? -1.0 : .45), 0, s * (tr ? (n === 'TE' ? .25 : -.25) : 0)); o['pata' + n].rotation.x = max(0, cos(f)) * passo * 1.5 + s * (tr ? .65 : 0);
    }
    // andar de velhinho: gingado lateral
    o.raiz.position.set(sin(fase) * .008 * anda, .19 + abs(sin(fase)) * .010 * anda + s * -.048 + sin(t * 2.4) * .0015, 0); o.raiz.rotation.set(-s * .45 - au * .05, sin(fase) * .06 * anda, sin(fase) * .07 * anda);
    o.pescoco.rotation.set(s * .20 + sin(t * 2.4) * .012 - au * .18, sin(t * .55) * .22 * (1 - anda), 0); o.cabeca.rotation.set(s * .16 + abs(sin(fase)) * .06 * anda - au * .22, sin(t * .55) * .2 * (1 - anda), sin(t * .37) ** 3 * .26 * (1 - anda) + sin(fase) * .04 * anda);
    o.queixo.rotation.x = .10 + .06 * sin(t * 7) + au * .55; o.rabo.rotation.set(-.05 + s * .35, 0, sin(t * (anda > .2 ? 11 : 7.5)) * (.28 + .12 * anda));
    if (mt > .01) { // na moto e no jetski: em pé nas patinhas da frente, focinho no vento
      const lado = veste === 'jetski' ? 0 : .62; o.raiz.rotation.x -= .22 * mt; o.raiz.rotation.y += lado * mt; o.raiz.position.y += .012 * mt; for (const n of ['FE', 'FD']) o['perna' + n].rotation.x += .18 * mt; o.cabeca.rotation.y = mistura(o.cabeca.rotation.y, lado * .35 + sin(t * .9) * .18, mt); o.cabeca.rotation.x += (.10 + sin(t * 13) * .02) * mt; o.queixo.rotation.x += .22 * mt;
    }
    if (salto > .01) { // pulo: patas esticadas
      for (const n of Object.keys(PATAS)) { o['perna' + n].rotation.x = mistura(o['perna' + n].rotation.x, n[0] === 'F' ? -1.15 : 1.05, salto); o['pata' + n].rotation.x = mistura(o['pata' + n].rotation.x, n[0] === 'F' ? .15 : .30, salto); } o.raiz.rotation.x -= .16 * salto; o.rabo.rotation.x -= .5 * salto; o.queixo.rotation.x += .25 * salto;
    }
    const vento = max(mt, salto) * (.45 + .14 * sin(t * 21)); o.orelhaE.rotation.x = o.orelhaD.rotation.x = -vento;
    const m = max(0, sin(t * .9)) ** 30 * .3; o.orelhaE.rotation.z = -m; o.orelhaD.rotation.z = m;
    pisca -= dt; if (pisca < -.22) pisca = 2 + Math.random() * 3; const p = -.50 + (pisca < 0 ? sin(-pisca / .22 * PI) * 1.45 : 0); o.palpE.rotation.x = o.palpD.rotation.x = p;
  }
  vesteLeve(grupo, { chave: 'bolt', bola: [.3, .9], sombra: { erro: .012, tam: .075 } }); animar(.016, {}); return { grupo, animar, altura: .45, soltar() { grupo.traverse(o => o.isMesh && o.geometry.dispose()); esq.dispose(); grupo.removeFromParent(); } };
}
