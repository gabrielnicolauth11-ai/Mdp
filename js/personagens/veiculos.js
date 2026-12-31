// Veículos do MDP 1.01: moto, jetski, viatura cômica e o carro velho do motorista raivoso. Desenhos inventados.
import { THREE, mergeGeometries, PI, sin, cos, abs, max, min, hypot, exp, V, mistura, lim, rampa, gauss, LADOS, tabela, superficie, tubo, esfera, espelha, unico, texCanvas, matGeral, Montador, mescla, escurece, sorteio } from './base.js';
import { vesteLeve } from './leve.js';
import { lataria, caixa, torno, juntar, rodaGeo, caixasDeRoda, usa, larga, pintura, RAIO } from './carros.js';

const cromo = { acab: 'cromo' }, couro = { acab: 'couro' }, fosco = { acab: 'fosco' }, borr = { acab: 'borracha' }, brilho = { acab: 'brilho' }, PRETO = '#17181b', PRATA = '#d5d9de';
const eixoX = g => g.rotateZ(-PI / 2), sinal = (v, e) => (v < 0 ? -1 : 1) * abs(v) ** e;
/** Casco ao longo de z: seções [z, meia largura, y de baixo, y de cima, quadratura]. x desloca o centro. */
function casco(sec, lados, passos, x = 0) {
  const z0 = sec[0][0], z1 = sec.at(-1)[0], g = superficie(lados, passos, (u, v) => { const z = mistura(z0, z1, v), [w, b, t, n = 2.4] = tabela(sec.map(s => (s.length > 4 ? s : [...s, 2.4])), z), a = u * 2 * PI; return [x + sinal(sin(a), 2 / n) * w, (b + t) / 2 + sinal(cos(a), 2 / n) * (t - b) / 2, z]; }, { fechaU: true });
  return g;
}
const espelhaX = (M, faz, mat, cor, op) => { for (const s of LADOS) M.por(faz(s), mat, cor, op); };

// ---------- luzes numa malha só: vermelho do vértice = 1ª luz, verde = 2ª, azul = 3ª ----------
/** l: [[cor apagada, cor acesa, força]...] */
const luzes = (chave, l) => unico('luz101' + chave, () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, side: THREE.DoubleSide }), c = q => new THREE.Color(q);
  m.onBeforeCompile = s => { l.forEach(([a, b, f], i) => { s.uniforms['uA' + i] = { value: c(a) }; s.uniforms['uB' + i] = { value: c(b).multiplyScalar(f) }; });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uA0, uA1, uA2, uB0, uB1, uB2;').replace('#include <color_fragment>', 'diffuseColor.rgb = uA0 * vColor.r + uA1 * vColor.g + uA2 * vColor.b;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += uB0 * vColor.r + uB1 * vColor.g + uB2 * vColor.b;'); };
  m.customProgramCacheKey = () => 'luz101'; return m;
});
const L1 = '#ff0000', L2 = '#00ff00', L3 = '#0000ff';
const prontas = {}, luzCarro = (freio, noite) => prontas[+freio + 2 * noite] ||= luzes('c' + +freio + +noite, [['#eef0ee', '#fff0c8', noite ? 3.2 : .25], ['#a3121e', '#ff1a1a', freio ? 3.4 : noite ? 1.2 : .12], ['#0c1418', '#59c8ff', noite ? .9 : .5]]);
const luzGiro = (a, b) => prontas[4 + a + 2 * b] ||= luzes('g' + +a + +b, [['#1d3f9e', '#2a62ff', a ? 4 : .25], ['#9e1d2a', '#ff2436', b ? 4 : .25], ['#000000', '#000000', 0]]);
const matVidro = () => unico('vidro101', () => new THREE.MeshStandardMaterial({ color: '#23404a', transparent: true, opacity: .32, roughness: .05, envMapIntensity: .8, side: THREE.DoubleSide, depthWrite: false }));

/** Parte comum: malhas, assentos, soltar. */
function monta(tipo, chave, faz) {
  const grupo = new THREE.Group(), p = usa(chave, faz); let solto = false; grupo.name = tipo; grupo.rotation.order = 'YXZ'; // rumo, depois empinada, depois inclinação
  const malha = (g, m, pai = grupo, sombra = true) => { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = sombra; pai.add(k); return k; };
  return { grupo, p, malha, soltar() { if (solto) return; solto = true; grupo.removeFromParent(); larga(chave); } };
}
/** Inclinação das motos: deita para dentro da curva; `inclina` (rad, mesmo sinal de grupo.rotation.z) manda se vier. */
function deitador(grupo, maximo) { let a = 0, e = 0; return (dt, vel, direcao, inclina, ar, freio) => { const q = inclina ?? -lim(direcao, -1, 1) * maximo * rampa(1, 14, abs(vel)); a += (q - a) * (1 - exp(-dt * 9)); grupo.rotation.z = a; e += ((ar ? -.10 : freio && vel > 2 ? .035 : 0) - e) * (1 - exp(-dt * 7)); return e; }; }

// ---------- moto ----------
const RM = .31, EIXO = [.72, -.68], CASTER = .40;
function rodaMoto(w, cor) {
  const M = new Montador(), G = matGeral(), R = RM, ra = .225, n = 26;
  M.por(eixoX(torno([[ra, -w * .8], [R - .035, -w], [R - .010, -w * .62], [R, 0], [R - .010, w * .62], [R - .035, w], [ra, w * .8]], n)), G, '#18181a', borr);
  M.por(eixoX(torno([[ra + .008, -w * .84], [ra - .022, -w * .55], [ra - .022, w * .55], [ra + .008, w * .84]], n)), G, cor, brilho);
  for (let i = 0; i < 5; i++) for (const d of LADOS) M.por(tubo([[0, .035, d * .010], [d * .012, .12, d * .030], [0, ra - .015, d * .045]], t => [.010, mistura(.016, .011, t)], 3, 5).rotateX(i / 5 * 2 * PI), G, cor, brilho);
  M.por(eixoX(new THREE.CylinderGeometry(.045, .045, w * 1.9, 12)), G, '#3a3d41', cromo);
  for (const s of LADOS) M.por(eixoX(torno([[.150, 0], [.150, .006], [.085, .006], [.085, 0]], 20)).translate(s * (w * .92), 0, 0), G, '#a9aeb4', cromo);
  return M.unir()[0][0];
}
function pecasMoto() {
  const G = matGeral(), M = new Montador(), P = [], L = [];
  // tanque, carenagem, rabeta
  P.push(casco([[-.02, .07, .80, .84], [.02, .105, .77, .90], [.14, .135, .75, .985], [.27, .145, .76, 1.02], [.38, .12, .80, 1.00], [.45, .05, .86, .93]], 18, 12));
  P.push(casco([[-.76, .035, .945, .985], [-.70, .075, .925, .995], [-.52, .118, .82, .885], [-.30, .128, .76, .835], [-.10, .10, .72, .765], [-.02, .05, .72, .75]], 14, 11));
  for (const s of LADOS) { // carenagem lateral em lâmina, com entrada de ar
    const lamina = (u, v, sai = 0) => { const z = mistura(.50, -.02, u), topo = tabela([[-.02, .72], [.15, .80], [.35, .90], [.50, .95]], z)[0], pe = tabela([[-.02, .50], [.12, .40], [.32, .42], [.50, .70]], z)[0], x = tabela([[-.02, .135], [.15, .175], [.35, .185], [.50, .145]], z)[0]; return [s * (x + .035 * sin(PI * v) - .02 * v + sai), mistura(topo, pe, v), z - .04 * sin(PI * v) * (1 - u)]; };
    P.push(superficie(12, 8, (u, v) => lamina(u, v))); M.por(superficie(6, 3, (u, v) => lamina(mistura(.34, .74, u), mistura(.44, .44 + .22 * u + .03, v), .004)), G, '#0c0d0f', fosco); M.por(superficie(12, 1, (u, v) => lamina(mistura(.05, .97, u), .20 + .10 * u + v * .06, .004)), G, '#f3efe6', brilho); // friso claro
  }
  P.push(casco([[-.14, .06, .30, .36], [-.05, .13, .24, .42], [.18, .15, .23, .44], [.34, .10, .29, .46], [.42, .03, .38, .44]], 14, 8)); // quilha
  // farol e nariz ficam no quadro
  P.push(casco([[.40, .165, .86, 1.08, 2.6], [.52, .150, .83, 1.06, 2.6], [.62, .110, .82, .99, 2.4], [.685, .055, .85, .94], [.695, .01, .89, .90]], 16, 8));
  for (const s of LADOS) { L.push([esfera(1, 0, 0, 0, 12, 7, [.056, .017, .030]).rotateZ(s * .38).rotateY(s * .55).translate(s * .076, .930, .618), L1]); M.por(tubo([[s * .13, 1.02, .50], [s * .23, 1.075, .47]], .009, 2, 5), G, PRETO, couro); M.por(esfera(1, 0, 0, 0, 10, 6, [.060, .036, .018]).rotateZ(s * .15).translate(s * .275, 1.10, .465), G, PRETO, brilho); }
  L.push([superficie(8, 1, (u, v) => { const x = mistura(-.066, .066, u); return [x, .965 + v * .020, -.742 + abs(x) * .35 - v * .01]; }), L2]); L.push([new THREE.BoxGeometry(.13, .055, .006).rotateX(-.75).translate(0, 1.055, .425), L3]);
  // bancos em dois níveis
  M.por(casco([[-.30, .10, .76, .825, 3], [-.22, .145, .74, .825, 3], [-.05, .135, .72, .800, 3], [.05, .07, .73, .795, 3]], 14, 7), G, '#26221f', couro); M.por(casco([[-.64, .085, .87, .925, 3], [-.57, .130, .85, .940, 3], [-.36, .140, .81, .912, 3], [-.27, .11, .78, .880, 3]], 14, 6), G, '#26221f', couro);
  // motor, quadro, escape
  M.por(caixa(.31, .36, .03, 0, 0, 0, .02).rotateX(-.12).translate(0, .62, .345), G, '#0f1012', fosco); for (let i = 0; i < 6; i++) M.por(new THREE.BoxGeometry(.27, .006, .008).translate(0, .50 + i * .048, .378 - i * .005), G, '#3a3d41', cromo); // radiador
  M.por(caixa(.26, .24, .34, 0, .47, .06, .04), G, '#4a4e54', cromo); for (let i = 0; i < 5; i++) M.por(new THREE.BoxGeometry(.27 - i * .008, .014, .22).rotateX(.25).translate(0, .60 + i * .030, .13), G, '#6b7077', cromo);
  for (const s of LADOS) { M.por(eixoX(new THREE.CylinderGeometry(.085, .095, .03, 16)).translate(s * .145, .45, .02), G, '#8d9299', cromo); M.por(tubo([[s * .10, .90, .40], [s * .135, .72, .18], [s * .12, .58, -.12], [s * .11, .42, -.16]], .022, 8, 6), G, '#2b2d31', brilho); M.por(tubo([[s * .10, .44, -.14], [s * .11, .38, -.42], [s * .095, RM, EIXO[1]]], [.034, .020], 5, 6), G, '#a9aeb4', cromo); M.por(tubo([[s * .11, .62, -.14], [s * .10, .80, -.40], [s * .06, .90, -.62]], .014, 4, 5), G, '#2b2d31', brilho);
    for (const [z, y] of [[-.14, .395], [-.46, .475]]) { M.por(tubo([[s * .12, y + .02, z + .02], [s * .21, y, z], [s * .30, y, z]], .013, 3, 6), G, '#b8bcc1', cromo); M.por(eixoX(new THREE.CylinderGeometry(.018, .018, .09, 8)).translate(s * .265, y, z), G, PRETO, borr); } M.por(tubo([[s * .11, .66, -.22], [s * .20, .475, -.46]], .011, 2, 5), G, '#2b2d31', brilho); }
  M.por(tubo([[-.08, .56, .24], [-.10, .38, .30], [-.10, .27, .10], [-.13, .30, -.20], [-.17, .42, -.44]], .024, 12, 7), G, '#b9a27e', cromo); M.por(tubo([[-.17, .42, -.42], [-.185, .50, -.62], [-.195, .575, -.80]], t => (t < .06 ? .034 : t > .95 ? .040 : .050), 7, 12), G, '#c4c8cd', cromo); M.por(new THREE.CylinderGeometry(.032, .032, .01, 10).rotateX(PI / 2 - .4).translate(-.1955, .578, -.806), G, '#0b0b0c', fosco);
  for (const [a, b] of [[.485, .405], [.375, .215]]) M.por(tubo([[.075, a, -.10], [.075, b, -.68]], [.009, .006], 1, 4), G, '#3a3d41', cromo); M.por(eixoX(torno([[.10, -.006], [.10, .006], [.03, .006]], 14)).translate(.075, RM, EIXO[1]), G, '#8d9299', cromo);
  // para-lama de trás com placa
  M.por(superficie(6, 6, (u, v) => { const a = mistura(.25, 1.55, v), x = (u * 2 - 1) * .075; return [x, RM + cos(a) * (.365 - abs(x) * .25), EIXO[1] - sin(a) * (.365 - abs(x) * .25)]; }), G, PRETO, couro); M.por(new THREE.BoxGeometry(.17, .085, .008).rotateX(-.35).translate(0, .62, -1.02), G, '#f7f5ee', couro); M.por(new THREE.BoxGeometry(.172, .016, .010).rotateX(-.35).translate(0, .656, -1.033), G, '#7a1433', couro);
  // bagageiro e cestinho de vime do Bolt
  const cz = -.90, cy = .955, h = .175, vime = ['#b98a52', '#9c6f3c'], ponto = (a, y, f = 0) => { const k = 1 + (y - cy) / h * .10 + f; return [sinal(sin(a), .62) * .165 * k, y, cz + sinal(cos(a), .62) * .200 * k]; };
  for (const s of LADOS) M.por(tubo([[s * .07, .915, -.56], [s * .10, .945, -.72], [s * .10, .945, -1.06]], .011, 4, 5), G, PRATA, cromo); for (const z of [-.78, -1.02]) M.por(new THREE.BoxGeometry(.24, .014, .03).translate(0, .947, z), G, PRATA, cromo);
  M.por(superficie(36, 7, (u, v) => ponto(u * 2 * PI, cy + v * h, (Math.round(u * 36) + Math.round(v * 7)) % 2 ? .035 : 0), { fechaU: true }), G, (p, n, i) => vime[((i % 37) + ((i / 37) | 0)) % 2], fosco); M.por(superficie(20, 1, (u, v) => { const [x, y, z] = ponto(u * 2 * PI, cy + .006); return v ? [0, y, cz] : [x, y, z]; }, { fechaU: true }), G, '#7a532b', fosco);
  M.por(tubo(Array.from({ length: 20 }, (_, i) => ponto(i / 20 * 2 * PI, cy + h, .02)), .013, 30, 6, { fechado: true }), G, '#8a5c2e', fosco); M.por(superficie(20, 2, (u, v) => { const [x, y, z] = ponto(u * 2 * PI, cy + .10 + (v > .4 ? .0 : -.045)); return v === 1 ? [0, cy + .085, cz] : [x * .97, y, cz + (z - cz) * .97]; }, { fechaU: true }), G, '#c8324a', fosco); // almofada
  // conjunto que esterça: garfo, guidão, para-lama da frente (modelado no mundo, guardado no eixo da direção)
  const D = new Montador(); for (const s of LADOS) {
    D.por(tubo([[s * .095, RM, EIXO[0]], [s * .095, .60, .597]], .026, 2, 8), G, '#2b2d31', brilho); D.por(tubo([[s * .095, .58, .605], [s * .095, .97, .440]], .019, 2, 8), G, '#d9b25a', { acab: 'ouro' });
    D.por(tubo([[s * .09, .975, .438], [s * .17, 1.005, .428], [s * .33, .985, .375]], .012, 5, 6), G, PRETO, couro); D.por(tubo([[s * .215, .9995, .415], [s * .335, .985, .374]], .0185, 2, 8), G, '#101012', borr); D.por(tubo([[s * .20, .995, .455], [s * .33, .975, .420]], .0055, 2, 4), G, PRATA, cromo);
  }
  D.por(new THREE.BoxGeometry(.24, .03, .07).rotateX(CASTER).translate(0, .955, .448), G, '#2b2d31', brilho); D.por(superficie(8, 8, (u, v) => { const a = mistura(-1.05, .75, v), k = u * 2 - 1; return [k * .070, RM + cos(a) * (RM + .035 - .030 * k * k), EIXO[0] - sin(a) * (RM + .035 - .030 * k * k)]; }), G, PRETO, brilho);
  const dir = D.unir()[0][0].translate(0, -RM, -EIXO[0]).rotateX(CASTER);
  const bolha = superficie(12, 6, (u, v) => { const k = u * 2 - 1, y = mistura(1.02, 1.20, v), z = mistura(.585, .40, v ** .8) - k * k * .13; return [k * mistura(.125, .085, v ** 2), y - k * k * .03 * v, z]; });
  return { pint: juntar(P), det: M.unir()[0][0], luz: juntar(L), dir, bolha, roda: rodaMoto(.060, '#d9b25a'), rodaT: rodaMoto(.080, '#d9b25a') };
}
const PEGAS_MOTO = { piloto: { mao: [.275, .995, .385], pe: [.245, .415, -.10], tronco: .36 }, garupa: { mao: null, pe: [.245, .495, -.42], tronco: .20 } };
function criarMoto(cor) {
  const { grupo, p, malha, soltar } = monta('moto', 'moto101', pecasMoto), corpo_ = new THREE.Group(), col = new THREE.Group(), dir = new THREE.Group(), aF = new THREE.Group(), aT = new THREE.Group(); grupo.add(corpo_); // rodas e chassi numa mola visual
  malha(p.pint, pintura(cor, true), corpo_); malha(p.det, matGeral(), corpo_); const luz = malha(p.luz, luzCarro(false, false), corpo_, false); malha(p.bolha, matVidro(), corpo_, false).renderOrder = 3;
  col.position.set(0, RM, EIXO[0]); col.rotation.x = -CASTER; col.add(dir); dir.add(aF); aT.position.set(0, RM, EIXO[1]); corpo_.add(col, aT); malha(p.dir, matGeral(), dir); aF.rotation.x = CASTER; const rF = malha(p.roda, matGeral(), aF), rT = malha(p.rodaT, matGeral(), aT), deita = deitador(grupo, .52); let vira = 0;
  grupo.userData = { assentos: [V(0, .895, -.12), V(0, .985, -.47), V(0, 1.02, -.90)], pegas: PEGAS_MOTO };
  vesteLeve(grupo, { corte: 'carro', sombra: { erro: .012, tam: .14 } });
  return { grupo, pose: 'moto', assentos: grupo.userData.assentos.map(a => a.clone()), farois: LADOS.map(s => V(s * .078, .915, .66)), escape: V(-.195, .58, -.84), meiaLargura: .36, soltar,
    animar(dt, { vel = 0, direcao = 0, freio = false, noite = false, inclina, ar = false } = {}) {
      vira += (lim(direcao, -1, 1) - vira) * (1 - exp(-dt * 10)); dir.rotation.y = vira * .11; for (const r of [rF, rT]) r.rotation.x = (r.rotation.x + vel * dt / RM) % (2 * PI);
      deita(dt, vel, direcao, inclina, ar, freio); luz.material = luzCarro(!!freio, !!noite);
    } };
}

// ---------- jetski ----------
const CASCO = [[-1.42, .50, .20, .40], [-1.38, .54, .06, .43], [-1.10, .575, -.02, .46], [-.40, .59, -.06, .48], [.30, .575, -.07, .52], [.80, .47, -.03, .58], [1.15, .31, .08, .63], [1.38, .13, .25, .655], [1.48, .015, .45, .62]];
function pecasJetski() {
  const G = matGeral(), M = new Montador(), P = [], L = [];
  // casco em V, borda de borracha, convés
  const cs = (z, u) => { const [w, b, t] = tabela(CASCO, z), k = u * 2 - 1, a = abs(k); return [k * w, a > .78 ? mistura(mistura(b, t, .42), t, (a - .78) / .22) : mistura(b, mistura(b, t, .42), (a / .78) ** 1.15), a > .78 ? (.90 + .10 * (a - .78) / .22) : a / .78 * .90]; };
  P.push(superficie(18, 22, (u, v) => { const z = mistura(-1.42, 1.48, v), [, y] = cs(z, u), w = tabela(CASCO, z)[0], a = abs(u * 2 - 1), x = Math.sign(u * 2 - 1) * w * (a > .78 ? mistura(.90, 1, (a - .78) / .22) : a / .78 * .90); return [x, y, z]; }));
  const beira = []; for (let i = 0; i <= 16; i++) { const z = mistura(-1.42, 1.48, i / 16), [w, , t] = tabela(CASCO, z); beira.push(V(w + .004, t, z)); } M.por(tubo([...beira, ...beira.slice(0, -1).map(p => V(-p.x, p.y, p.z)).reverse()], [.024, .030], 44, 6), G, PRETO, borr);
  M.por(superficie(14, 1, (u, v) => { const k = u * 2 - 1, [w, b, t] = tabela(CASCO, -1.42); return v ? [k * w, t, -1.42] : [k * w * .9, mistura(b, t, .42) - (1 - abs(k)) * .1, -1.42]; }), G, '#e9ecef', brilho);
  // convés com valas para os pés
  M.por(superficie(20, 16, (u, v) => { const z = mistura(-1.41, .72, v), [w, , t] = tabela(CASCO, z), k = u * 2 - 1, a = abs(k), vala = rampa(.34, .46, a) * rampa(.97, .84, a) * rampa(-1.05, -.85, z) * rampa(.52, .30, z); return [k * w, t + .01 - vala * .13, z]; }), G, (p) => (p.y < .42 && abs(p.x) > .18 && p.z > -.95 ? '#2c3036' : '#e9ecef'), couro);
  P.push(superficie(16, 9, (u, v) => { const z = mistura(.55, 1.47, v), [w, , t] = tabela(CASCO, z), k = u * 2 - 1, sobe = .085 * (1 - k * k) ** .7 * rampa(1.50, 1.10, z); return [k * w * .985, t + .012 + sobe, z]; }));
  // plataforma da frente: almofada do Bolt e arco de proteção
  M.por(casco([[.50, .15, .60, .665, 3], [.56, .20, .60, .690, 3], [.98, .185, .62, .705, 3], [1.06, .13, .64, .69, 3]], 14, 6), G, '#c8324a', fosco); M.por(tubo([[.235, .60, .66], [.235, .80, .84], [.17, .86, 1.03], [0, .875, 1.09], [-.17, .86, 1.03], [-.235, .80, .84], [-.235, .60, .66]], .014, 20, 6), G, PRATA, cromo);
  // corpo central: carenagem do guidão e banco comprido em dois níveis
  P.push(casco([[-1.12, .10, .44, .62, 3], [-1.02, .17, .42, .70, 3], [-.60, .185, .40, .74, 3], [-.10, .17, .40, .70, 3], [.12, .175, .40, .74, 3], [.30, .185, .42, .90, 2.8], [.42, .16, .44, .93, 2.6], [.52, .08, .48, .78]], 18, 16));
  M.por(casco([[-1.08, .09, .66, .74, 3], [-1.00, .150, .66, .80, 3], [-.62, .165, .66, .80, 3], [-.42, .160, .66, .765, 3], [-.32, .155, .64, .725, 3], [.02, .135, .64, .715, 3], [.12, .08, .66, .73, 3]], 16, 14), G, '#26221f', couro);
  for (const z of [-.95, -.80]) M.por(tubo([[-.168, .76, z], [0, .806, z], [.168, .76, z]], .005, 6, 4), G, '#c8324a', fosco); M.por(tubo([[-.12, .72, -1.10], [-.10, .83, -1.17], [.10, .83, -1.17], [.12, .72, -1.10]], .013, 8, 6), G, PRATA, cromo);
  for (const s of LADOS) { // faixas do casco, saídas e luzes
    M.por(superficie(20, 1, (u, v) => { const z = mistura(-1.30, 1.10, u), [w, b, t] = tabela(CASCO, z), y = mistura(mistura(b, t, .42), t, mistura(.30, .30 + .42 * (1 - u) + .06, v)), q = (y - mistura(b, t, .42)) / (t - mistura(b, t, .42)); return [s * (w * mistura(.90, 1, q) + .004), y, z]; }), G, '#f3efe6', brilho);
    M.por(tubo([[s * .186, .58, .28], [s * .19, .62, .05], [s * .178, .56, -.30]], [.004, .016], 6, 4), G, '#f3efe6', brilho);
    L.push([esfera(1, s * .20, .628, 1.215, 8, 5, [.045, .016, .040]), L1]); L.push([new THREE.BoxGeometry(.10, .03, .02).translate(s * .36, .36, -1.428), L2]);
    M.por(caixa(.18, .05, .10, s * .30, .285, -1.45, .012), G, '#3a3d41', couro);
  }
  M.por(new THREE.CylinderGeometry(.085, .10, .14, 14, 1, true).rotateX(PI / 2).translate(0, .20, -1.46), G, '#3a3d41', cromo); M.por(new THREE.CylinderGeometry(.08, .08, .01, 14).rotateX(PI / 2).translate(0, .20, -1.42), G, '#08090a', fosco); L.push([new THREE.BoxGeometry(.15, .06, .008).rotateX(-1.0).translate(0, .945, .325), L3]);
  const D = new Montador(); D.por(casco([[-.05, .05, -.02, .05, 3], [.0, .07, -.03, .075, 3], [.08, .05, -.03, .055, 3]], 10, 3), G, PRETO, couro); for (const s of LADOS) { D.por(tubo([[s * .03, .03, .02], [s * .14, .065, .005], [s * .32, .055, -.055]], .013, 5, 6), G, '#3a3d41', cromo); D.por(tubo([[s * .20, .064, -.012], [s * .335, .054, -.060]], .019, 2, 8), G, '#101012', borr); D.por(tubo([[s * .19, .05, .035], [s * .31, .045, -.005]], .005, 2, 4), G, PRATA, cromo); }
  return { pint: juntar(P), det: M.unir()[0][0], luz: juntar(L), dir: D.unir()[0][0] };
}
const PEGAS_JET = { piloto: { mao: [.275, .985, .375], pe: [.30, .445, -.02], tronco: .30 }, garupa: { mao: null, pe: [.30, .435, -.42], tronco: .18 } };
function criarJetski(cor) {
  const { grupo, p, malha, soltar } = monta('jetski', 'jetski101', pecasJetski); malha(p.pint, pintura(cor, true)); malha(p.det, matGeral()); const luz = malha(p.luz, luzCarro(false, false), grupo, false), dir = malha(p.dir, matGeral()), deita = deitador(grupo, .38); dir.position.set(0, .93, .435); let vira = 0;
  grupo.userData = { assentos: [V(0, .825, -.12), V(0, .895, -.50), V(0, .735, .74)], pegas: PEGAS_JET };
  vesteLeve(grupo, { corte: 'carro', sombra: { erro: .012, tam: .14 } });
  return { grupo, pose: 'moto', assentos: grupo.userData.assentos.map(a => a.clone()), farois: LADOS.map(s => V(s * .20, .63, 1.26)), escape: V(0, .1, -1.55), meiaLargura: .60, soltar,
    animar(dt, { vel = 0, direcao = 0, freio = false, noite = false, inclina, ar = false } = {}) { vira += (lim(direcao, -1, 1) - vira) * (1 - exp(-dt * 10)); dir.rotation.y = vira * .14; deita(dt, vel, direcao, inclina, ar, freio); luz.material = luzCarro(!!freio, !!noite); } };
}

// ---------- carros simples: viatura e o carro velho ----------
const F_VIATURA = { eixos: [1.22, -1.20], arco: .39, linhas: [[-2.02, .68, .72, .75, .38], [-1.94, .80, .86, .91, .30], [-1.7, .87, .93, .98, .25], [-1.20, .89, .95, 1.0, .22], [-.4, .88, .93, .97, .20], [.5, .88, .92, .97, .20], [1.0, .89, .92, .99, .20], [1.45, .88, .89, .96, .24], [1.80, .83, .84, .89, .30], [1.96, .76, .76, .79, .35], [2.03, .66, .64, .66, .41]] };
const F_VELHO = { eixos: [1.16, -1.14], arco: .385, ys: [.28, .60, .92], xs: [.94, .99, 1, .985, .95, .82, .42, 0], linhas: [[-1.98, .74, .76, .79, .36], [-1.93, .80, .84, .87, .30], [-1.6, .83, .87, .90, .26], [-1.14, .845, .88, .91, .24], [-.3, .845, .885, .915, .23], [.6, .845, .885, .92, .23], [1.16, .84, .88, .925, .24], [1.6, .82, .865, .905, .27], [1.88, .79, .84, .87, .31], [1.94, .73, .75, .77, .36]] };
/** Cabine baixa de polígonos: vidros escuros e chapa separados. sec: [z, meia largura, y da cintura, altura]. */
function cabineSimples(sec, zs, inclina, chapaZ) {
  const K = [0, .55, .62, .70, .85, 1], nu = 10, nv = zs.length - 1, ponto = (z, k) => { const [w, y, h] = tabela(sec, z), a = min(1, k / .62), r = max(0, (k - .62) / .38), d = inclina * min(1, h / .5); return k <= .62 ? [w - a * d, y + h * a * .90] : [(w - d) * cos(r * PI / 2) ** .7, y + h * (.90 + .10 * sin(r * PI / 2) ** .8)]; };
  const vidro = (i, j) => { const q = i < 5 ? i : 9 - i; return j === 0 || j === nv - 1 || (q === 0 && !chapaZ.includes(j)); }, faz = filtro => superficie(nu, nv, (u, v) => { const i = Math.round(u * nu), z = zs[Math.round(v * nv)], [x, y] = ponto(z, K[i <= 5 ? i : 10 - i]); return [i <= 5 ? x : -x, y, z]; }, { filtro });
  return { chapa: faz((i, j) => !vidro(i, j)), vidro: faz(vidro), ponto };
}
/** Amassados: empurra os vértices perto do golpe. golpes: [x, y, z, raio, dx, dy, dz]. */
function amassa(g, golpes) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) for (const [x, y, z, r, dx, dy, dz] of golpes) { const k = gauss(hypot(P.getX(i) - x, P.getY(i) - y, P.getZ(i) - z), r); if (k > .02) P.setXYZ(i, P.getX(i) + dx * k, P.getY(i) + dy * k, P.getZ(i) + dz * k); } return g; }
const eixoDe = bit => mergeGeometries([rodaGeo(false).translate(bit, 0, 0), rodaGeo(true).translate(-bit, 0, 0)]);
const matPatrulha = () => unico('matPatrulha', () => new THREE.MeshStandardMaterial({ roughness: .45, map: texCanvas('patrulha', 512, 256, (x, w, h) => {
  x.fillStyle = '#1f4fa8'; x.fillRect(0, 0, w, h); x.fillStyle = '#f6c62c'; x.fillRect(0, 150, w, 12); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 92px Arial, sans-serif'; x.fillText('PATRULHA', w / 2, 86, w - 36); x.font = 'italic bold 44px Arial, sans-serif'; x.fillText('quase sempre alerta', w / 2, 208, w - 60);
}) }));
function pecasViatura() {
  const G = matGeral(), M = new Montador(), F = F_VIATURA, L = lataria(F, 6, [], 10), P = [...L.pecas], Z = [], T = [];
  const C = cabineSimples([[-1.52, .755, .965, .02], [-1.12, .75, .965, .42], [-.70, .75, .965, .55], [.0, .75, .965, .575], [.36, .75, .96, .53], [.98, .755, .96, .02]], [-1.52, -1.22, -1.08, -.62, -.10, -.02, .38, .46, .98], .115, [1, 4, 6]); P.push(C.chapa); M.por(C.vidro, G, '#12171d', { acab: 'vidro' });
  for (const s of LADOS) {
    P.push(tubo([[s * .735, .94, .97], [s * .70, 1.24, .66], [s * .635, 1.46, .40]], .026, 3, 4), tubo([[s * .735, .95, -1.50], [s * .69, 1.20, -1.30], [s * .635, 1.44, -1.08]], .032, 3, 4));
    Z.push([caixa(.24, .12, .06, s * .57, .72, 1.99, .03), L1], [caixa(.20, .15, .06, s * .62, .78, -1.99, .03), L2]); M.por(esfera(.075, s * .92, 1.03, .62, 6, 4, [1, .9, .6]), G, PRATA, couro);
    T.push(superficie(8, 2, (u, v) => { const z = s > 0 ? mistura(.62, -.74, u) : mistura(-.74, .62, u), y = mistura(.50, .885, v); return [s * (L.largura(z, y) + .006), y, z]; }));
    for (const z of [.10, -.60]) { const q = L.largura(z, .90); M.por(new THREE.BoxGeometry(.03, .022, .12).translate(s * (q + .004), .905, z), G, PRATA, cromo); }
  }
  const remendo = (s, za, zb, ya, yb, tom) => M.por(superficie(4, 3, (u, v) => { const z = mistura(za, zb, u) + (v - .5) * .06, y = mistura(ya, yb, v); return [s * (L.largura(z, y) + .007), y, z]; }), G, tom, fosco); remendo(1, 1.66, 1.88, .56, .80, '#8b9296'); remendo(-1, -1.60, -1.86, .55, .84, '#a9764f'); for (const q of [-.045, .045]) remendo(1, -1.62 + q, -1.80 + q, .62 + q * 2, .67 + q * 2, '#e8b98c'); // massa, ferrugem e esparadrapo
  // para-choque da frente torto e preso com fita; de trás inteiro
  M.por(tubo([[-.88, .40, 1.72], [-.80, .41, 1.95], [-.4, .42, 2.09], [0, .43, 2.11], [.4, .41, 2.09], [.80, .33, 1.99], [.90, .28, 1.78]], () => [.090, .030], 8, 5), G, '#c9cdd2', couro); M.por(new THREE.BoxGeometry(.05, .24, .012).rotateX(-.1).translate(.42, .43, 2.115), G, '#b7a98a', fosco); M.por(new THREE.BoxGeometry(.05, .24, .012).rotateZ(.7).translate(.42, .44, 2.12), G, '#b7a98a', fosco);
  M.por(tubo([[-.88, .42, -1.74], [-.78, .42, -1.96], [0, .42, -2.08], [.78, .42, -1.96], [.88, .42, -1.74]], () => [.090, .030], 6, 5), G, '#c9cdd2', couro); M.por(caixa(.62, .13, .04, 0, .70, 2.03, .03), G, '#17181a', couro); M.por(new THREE.BoxGeometry(.40, .11, .015).translate(0, .66, -2.045), G, '#eceae2', couro);
  M.por(tubo([[.52, 1.42, -1.0], [.54, 1.75, -1.12], [.56, 2.0, -1.28]], .006, 3, 3), G, PRETO, couro); M.por(esfera(.045, .56, 2.02, -1.29, 6, 4), G, '#f6c62c', brilho); // antena com bolinha
  M.por(caixa(1.02, .05, .17, 0, 1.565, -.12, .02), G, '#1b1c1f', couro); // barra do giroflex e corneta
  M.por(tubo([[0, 1.60, .05], [0, 1.61, .10], [0, 1.615, .22]], t => .035 + .055 * t ** 2, 3, 8), G, '#d9b25a', { acab: 'ouro' }); caixasDeRoda(M, F, 7);
  const golpes = [[.84, .74, 1.82, .24, -.17, .02, -.12], [-.74, .98, 1.55, .20, .03, -.13, 0], [-.88, .66, -1.70, .22, .15, 0, .08], [.25, .93, -1.85, .22, 0, -.09, .08]], bate = g => amassa(g, golpes); const pint = bate(juntar(P)); pint.computeVertexNormals(); const det = bate(M.unir()[0][0]);
  M.grupos.clear(); T.push(superficie(8, 4, (u, v) => { const x = mistura(-.36, .36, u), z = mistura(1.72, 1.24, v); let a = .5, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (L.meia(z, m)[0] > abs(x)) a = m; else b = m; } return [x, L.meia(z, a)[1] + .008, z]; })); // capô
  const txt = bate(mergeGeometries(T));
  const giro = LADOS.map((s, i) => [caixa(.42, .11, .15, s * .27, 1.63, -.12, .03), i ? L1 : L2]);
  return { pint, det, luz: bate(juntar(Z)), txt, giro: juntar(giro).translate(0, 0, .12).rotateZ(-.05).translate(0, .01, -.12), eixo: eixoDe(.78) };
}
function criarViatura(cor) {
  const { grupo, p, malha, soltar } = monta('viatura', 'viatura101', pecasViatura); malha(p.pint, pintura(cor, false)); malha(p.det, matGeral()); const luz = malha(p.luz, luzCarro(false, false), grupo, false); malha(p.txt, matPatrulha(), grupo, false);
  const giro = malha(p.giro, luzGiro(false, false), grupo, false), rodas = F_VIATURA.eixos.map((z, i) => { const k = malha(p.eixo, matGeral()); k.position.set(0, RAIO, z); return k; }); let t = Math.random() * 2; grupo.userData.assentos = [V(.33, .60, .02), V(-.33, .60, .02), V(0, .60, -.75)];
  vesteLeve(grupo, { corte: 'carro', sombra: { erro: .02, tam: .4 } });
  return { grupo, pose: 'sentado', assentos: grupo.userData.assentos.map(a => a.clone()), farois: LADOS.map(s => V(s * .57, .72, 2.04)), meiaLargura: .89, soltar,
    animar(dt, { vel = 0, freio = false, noite = false } = {}) { t += dt; for (const r of rodas) r.rotation.x = (r.rotation.x + vel * dt / RAIO) % (2 * PI); luz.material = luzCarro(!!freio, !!noite); const pisca = i => { const f = (t * 2.2 + i * .5) % 1; return f < .5 && (f * 8) % 1 < .62; }; giro.material = luzGiro(pisca(0), pisca(1)); } };
}
/** Fumaça do escapamento: uma malha instanciada que nasce atrás do carro e se desfaz. */
const matFumaca = () => unico('fumaca101', () => {
  const m = new THREE.MeshStandardMaterial({ color: '#57534d', transparent: true, opacity: .8, roughness: 1, depthWrite: false });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float borda = abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.a *= borda * borda * borda;\n#include <opaque_fragment>'); }; // some na borda, sem contorno
  m.customProgramCacheKey = () => 'fumaca101'; return m;
});
function pecasRaivoso(cor) {
  const G = matGeral(), M = new Montador(), F = F_VELHO, L = lataria(F, 6, [], 5), Z = [], ferrugem = '#8a4a22', R = sorteio(41), tinta = p => mescla(cor, '#d8cdb4', .10 + .16 * rampa(.80, .95, p.y)).lerp(new THREE.Color(ferrugem), .75 * rampa(.40, .27, p.y));
  for (const g of L.pecas) M.por(g, G, tinta, { acab: 'pele' });
  const C = cabineSimples([[-1.42, .77, .895, .02], [-1.22, .765, .895, .46], [-.70, .765, .895, .54], [.10, .765, .895, .545], [.34, .765, .895, .52], [.74, .77, .895, .02]], [-1.42, -1.26, -1.14, -.52, -.42, .28, .36, .74], .075, [1, 3, 5]); M.por(C.chapa, G, tinta, { acab: 'pele' }); M.por(C.vidro, G, '#161b1f', { acab: 'vidro' });
  M.por(superficie(1, 1, (u, v) => [.776 - v * .060, .925 + v * .40, mistura(.20, -.36, u)]), G, '#050505', fosco); // janela do motorista aberta
  for (const s of LADOS) {
    M.por(tubo([[s * .755, .88, .73], [s * .725, 1.16, .52], [s * .69, 1.375, .35]], .024, 2, 4), G, tinta, { acab: 'pele' }); M.por(tubo([[s * .755, .88, -1.41], [s * .725, 1.16, -1.30], [s * .69, 1.36, -1.20]], .028, 2, 4), G, tinta, { acab: 'pele' });
    if (s > 0) { M.por(new THREE.TorusGeometry(.095, .018, 5, 14).translate(.56, .70, 1.95), G, PRATA, cromo); Z.push([esfera(.09, 0, 0, 0, 12, 6, [1, 1, .4]).translate(.56, .70, 1.95), L1]); }
    else { M.por(new THREE.CylinderGeometry(.095, .095, .02, 14).rotateX(PI / 2).translate(-.56, .70, 1.945), G, '#0b0b0c', fosco); const mola = []; for (let i = 0; i < 9; i++) mola.push([-.56 + cos(i * 2.1) * .028, .70 - i * .016 + sin(i * 2.1) * .028, 1.95 + i * .026]); M.por(tubo(mola, .007, 18, 3), G, PRATA, cromo); Z.push([esfera(.085, 0, 0, 0, 12, 6, [1, 1, .45]).rotateX(.7).translate(-.56, .55, 2.19), L1]); } // farol pulou na mola
    Z.push([caixa(.16, .10, .05, s * .62, .70, -1.97, .02), L2]);
  }
  M.por(caixa(.70, .16, .04, 0, .70, 1.945, .03), G, '#17181a', couro); for (let i = -3; i <= 3; i++) if (i !== 1) M.por(new THREE.BoxGeometry(.012, .14, .02).rotateZ(i === 2 ? .3 : 0).translate(i * .085, .70, 1.968), G, PRATA, cromo);
  M.por(tubo([[-.85, .47, 1.72], [-.72, .46, 1.97], [0, .43, 2.05], [.72, .38, 2.00], [.88, .34, 1.78]], () => [.055, .026], 6, 5), G, '#a9aeb4', cromo); M.por(tubo([[-.84, .24, -1.76], [-.70, .30, -1.97], [0, .40, -2.04], [.70, .47, -1.97], [.84, .48, -1.74]], () => [.055, .026], 6, 5), G, '#a9aeb4', cromo); // para-choques tortos
  const porta = superficie(6, 3, (u, v) => { const z = mistura(.48, -.42, u), y = mistura(.32, .86, v); return [-(L.largura(z, y) + .006), y, z]; }); M.por(porta, G, '#8f9a8c', fosco); // porta de outro carro
  for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, z = R(-1.7, 1.6), y = max(R(.48, .80), F.eixos.some(e => abs(z - e) < .56) ? .79 : 0), a = R(.06, .13), b = R(.03, .07); M.por(superficie(7, 1, (u, v) => { const t = u * 2 * PI, k = v * (1 + .3 * sin(t * 3 + i)), zz = z + cos(t) * a * k, yy = y + sin(t) * b * k; return [s * (L.largura(zz, yy) + .008), yy, zz]; }), G, i % 3 ? ferrugem : '#6b3517', fosco); }
  M.por(new THREE.BoxGeometry(.36, .012, .05).rotateY(.5).translate(-.25, .925, 1.25), G, '#b7a98a', fosco); M.por(new THREE.BoxGeometry(.36, .012, .05).rotateY(-.6).translate(-.25, .928, 1.25), G, '#b7a98a', fosco); // fita no capô
  M.por(tubo([[-.40, .30, -1.80], [-.42, .28, -2.05], [-.42, .20, -2.16]], .032, 3, 7), G, '#5a5048', couro); M.por(tubo([[.62, .92, .98], [.63, 1.30, .92], [.56, 1.46, .90], [.70, 1.46, .90], [.63, 1.32, .92]], .005, 6, 3), G, PRATA, cromo); caixasDeRoda(M, F, 6);
  // motorista pendurado na janela: careca, bigode, vermelho de raiva
  const pele = '#d9795a', cy = 1.255, cx = .93, cz = -.10, B = { acab: 'pele' }; M.por(tubo([[.62, .92, -.10], [.78, .98, -.10], [.88, 1.10, -.10]], t => [.13, .17 - .05 * t], 4, 8), G, '#efe7d2', fosco); M.por(esfera(1, cx, cy, cz, 11, 8, [.098, .118, .108]), G, (p) => mescla(pele, '#c9372b', .7 * rampa(cy - .02, cy + .10, p.y)), B); M.por(esfera(.024, cx, cy - .005, cz + .112, 7, 5), G, '#d2553f', B);
  for (const s of LADOS) { M.por(esfera(.021, cx + s * .038, cy + .022, cz + .092, 6, 4), G, '#ffffff', brilho); M.por(esfera(.010, cx + s * .034, cy + .020, cz + .110, 5, 3), G, '#14100e', brilho); M.por(new THREE.BoxGeometry(.050, .014, .016).rotateZ(s * .45).translate(cx + s * .040, cy + .050, cz + .104), G, '#2a1a12', fosco); M.por(tubo([[cx, cy - .030, cz + .112], [cx + s * .035, cy - .034, cz + .105], [cx + s * .062, cy - .055, cz + .080]], t => .013 * (1 - .7 * t), 3, 5), G, '#2a1a12', fosco); M.por(esfera(.022, cx + s * .098, cy, cz, 6, 4, [.5, 1, .8]), G, pele, B); }
  M.por(esfera(1, cx, cy - .062, cz + .088, 6, 4, [.032, .020, .02]), G, '#4a1015', fosco); M.por(tubo(Array.from({ length: 9 }, (_, i) => { const a = PI * .55 + i / 8 * PI * .9; return [cx + sin(a) * .100, cy + .01, cz + cos(a) * .110]; }), [.026, .010], 8, 5), G, '#3a261a', fosco);
  // braço que sacode o punho
  const A = new Montador(); A.por(tubo([[0, 0, 0], [.13, .03, .05], [.19, .10, .08]], .042, 3, 7), G, '#efe7d2', fosco); A.por(tubo([[.18, .09, .078], [.20, .20, .10], [.19, .30, .12]], .030, 3, 7), G, pele, B); A.por(esfera(.047, .19, .335, .125, 7, 5, [1, .95, 1.05]), G, pele, B); for (let i = 0; i < 4; i++) A.por(esfera(.015, .165 + i * .017, .355, .162, 4, 3), G, '#c9624a', B);
  return { det: amassa(M.unir()[0][0], [[-.82, .75, 1.45, .28, .14, -.04, 0], [.80, .62, -1.2, .22, -.05, 0, 0], [0, .92, 1.6, .20, 0, .07, 0], [-.84, .7, -1.5, .2, .09, 0, 0]]), luz: juntar(Z), braco: A.unir()[0][0], eixo: eixoDe(.735), fumaca: new THREE.SphereGeometry(.16, 7, 4) };
}
function criarRaivoso(cor) {
  const { grupo, p, malha, soltar } = monta('raivoso', 'raivoso101' + cor, () => pecasRaivoso(cor)); const chassi = new THREE.Group(); grupo.add(chassi); malha(p.det, matGeral(), chassi); const luz = malha(p.luz, luzCarro(false, false), chassi, false), braco = malha(p.braco, matGeral(), chassi); braco.position.set(.84, 1.03, .02);
  const rodas = F_VELHO.eixos.map(z => { const k = malha(p.eixo, matGeral()); k.position.set(0, RAIO, z); return k; }), N = 5, fum = new THREE.InstancedMesh(p.fumaca, matFumaca(), N), O = new THREE.Object3D(); fum.frustumCulled = false; fum.renderOrder = 4; grupo.add(fum); let t = Math.random() * 9; grupo.userData.assentos = [V(.33, .55, 0), V(-.33, .55, 0), V(0, .55, -.75)];
  vesteLeve(grupo, { corte: 'carro', sombra: { erro: .02, tam: .4 } });
  return { grupo, pose: 'sentado', assentos: grupo.userData.assentos.map(a => a.clone()), farois: LADOS.map(s => V(s * .56, s > 0 ? .70 : .55, s > 0 ? 2.0 : 2.23)), escape: V(-.42, .20, -2.18), meiaLargura: .87, soltar() { soltar(); fum.dispose(); },
    animar(dt, { vel = 0, freio = false, noite = false } = {}) {
      t += dt; for (const r of rodas) r.rotation.x = (r.rotation.x + vel * dt / RAIO) % (2 * PI); luz.material = luzCarro(!!freio, !!noite); chassi.position.y = abs(sin(t * 23)) * .008; chassi.rotation.z = sin(t * 17) * .006 + .012; braco.rotation.set(sin(t * 13) * .28, 0, sin(t * 13 + .6) * .22 - .05);
      for (let i = 0; i < N; i++) { const f = (t * .75 + i / N) % 1, v = lim(abs(vel) / 12); O.position.set(-.42 + sin(i * 9 + t) * .10 * f, .24 + f * (.75 - .25 * v), -2.2 - f * mistura(.5, 2.4, v)); O.rotation.set(i, i * 2 + t * .4, 0); O.scale.setScalar((.35 + 1.9 * f) * min(1, (1 - f) * 2.5)); O.updateMatrix(); fum.setMatrixAt(i, O.matrix); } fum.instanceMatrix.needsUpdate = true;
    } };
}
/** Tipos daqui, com a cor padrão de cada um. */
export const VEICULOS = { moto: [criarMoto, '#c2183f'], jetski: [criarJetski, '#12b5c9'], viatura: [criarViatura, '#f4f4f0'], raivoso: [criarRaivoso, '#b5642a'] };
