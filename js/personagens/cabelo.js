// Cabelos: mantos contínuos de mechas (dela) e cachos em espiral (dele). Tudo relativo ao centro da cabeça.
import { THREE, PI, sin, cos, abs, max, min, hypot, sqrt, acos, V, mistura, lim, rampa, gauss, LADOS, sorteio, superficie, tubo, esfera, matPessoa as matGeral, matCabelo, matPenteado, matCacheado, relevoCacho, MAPA_CACHO, mescla, escurece } from './base.js';
import { TRACOS, naRaiz, naLinha, sNaAltura, peleEm, LINHA_ELA, LINHA_ELE } from './rosto.js';

const CY = .035, CZ = -.004, POT = 2.25; // centro do crânio e quadratura do topo
/** Ponto sobre o crânio: azimute a, altura y e folga para fora. */
function sobre(T, a, y, f = 0) { const [rx, ry, rz] = T.cranio, k = y > CY ? max(0, 1 - ((y - CY) / (ry + f)) ** POT) ** (1 / POT) : 1 - .07 * rampa(-.02, -.10, y); return V(sin(a) * (rx + f) * k, y, CZ + cos(a) * (rz + f) * k); }
/** Ponto do crânio na direção d (do centro). */
function naDirecao(T, d, f = 0) { const [rx, ry, rz] = T.cranio, t = (hypot(d.x / (rx + f), d.z / (rz + f)) ** POT + abs(d.y / (ry + f)) ** POT) ** (-1 / POT); return V(d.x * t, CY + d.y * t, CZ + d.z * t); }
const direcao = (T, a, y) => { const p = sobre(T, a, y); return V(p.x, p.y - CY, p.z - CZ).normalize(); };
/** Caminha pelo crânio de d0 a d1. */
function geodesica(T, d0, d1, t, f) { const w = Math.acos(lim(d0.dot(d1), -1, 1)), s = sin(w) || 1; return naDirecao(T, w < .001 ? d0 : d0.clone().multiplyScalar(sin((1 - t) * w) / s).addScaledVector(d1, sin(t * w) / s), f); }
const sobe = (p, cy) => [p.x, p.y + cy, p.z];

/** Fio de cabelo: fita elíptica com normal calculada (lisa mesmo com 4 lados) e puxada para fora da cabeça, para o volume ler macio. */
function fio(pts, perfil, n, lados = 4, rep = [1, 2], cy = 0) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), pos = [], nor = [], uv = [], idx = [], p = V(), t = V(), nr = V(), lado = V(), fora = V(), q = V(); let ant = null;
  for (let j = 0; j <= n; j++) {
    const k = j / n; c.getPoint(k, p); c.getTangent(k, t); fora.set(p.x, max(0, p.y - cy - CY), p.z - CZ).normalize(); nr.copy(ant ? ant : fora); if (ant) nr.lerp(fora, .35); nr.addScaledVector(t, -nr.dot(t)); if (nr.lengthSq() < 1e-4) nr.set(-t.y, t.x, .01); nr.normalize(); ant = nr.clone(); lado.copy(t).cross(nr).normalize();
    const [l, e] = perfil(k); for (let i = 0; i <= lados; i++) { const a = i / lados * 2 * PI, ca = cos(a), sa = sin(a); pos.push(p.x + lado.x * ca * l + nr.x * sa * e, p.y + lado.y * ca * l + nr.y * sa * e, p.z + lado.z * ca * l + nr.z * sa * e); q.set(0, 0, 0).addScaledVector(lado, ca / l).addScaledVector(nr, sa / e).normalize().addScaledVector(fora, .35).normalize(); nor.push(q.x, q.y, q.z); uv.push(i / lados * rep[0], k * rep[1]); if (j < n && i < lados) { const o = j * (lados + 1) + i; idx.push(o, o + lados + 1, o + 1, o + 1, o + lados + 1, o + lados + 2); } }
  }
  const g = new THREE.BufferGeometry(); for (const [nome, l, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(l, k)); g.setIndex(idx); return g;
}
/** Grade com normal pela derivada da própria função: relevo liso com poucas faces. */
function lisa(nu, nv, fn, rep) {
  const g = superficie(nu, nv, fn, { rep }), N = g.attributes.normal, e = .5 / nu, h = .5 / nv, a = V(), b = V(), c = V();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; a.set(...fn(min(1, u + e), v)).sub(c.set(...fn(max(0, u - e), v))); b.set(...fn(u, min(1, v + h))).sub(c.set(...fn(u, max(0, v - h)))); a.cross(b); if (a.lengthSq() > 1e-14) { a.normalize(); N.setXYZ(j * (nu + 1) + i, a.x, a.y, a.z); } }
  return g;
}

/** Touca de cabelo que nasce na linha da testa e fecha num ponto (coroa ou amarração). */
function touca(M, m, T, linha, op) {
  const { alvo, folga, nu = 40, nv = 8, cor, rep = [6, 1], peso = 'cabeca' } = op, cy = m.cab.y, ele = T === TRACOS.ele, az = [];
  for (let i = 0; i <= nu / 2; i++) az.push(i / (nu / 2) * PI); if (ele) { for (let i = az.length - 1; i > 0; i--) if (az[i] > 1.08 && az[i] < 1.52) az.splice(i, 1); az.push(1.10, 1.155, 1.182, 1.30, 1.418, 1.452, 1.52); az.sort((a, b) => a - b); } const A = [...az.slice(1).reverse().map(a => -a), ...az], nA = A.length - 1; // colunas extras nos cantos da costeleta
  M.por(superficie(nA, nv, (u, v) => {
    const a = A[Math.round(u * nA)], h = naLinha(linha, abs(a)) + (ele ? .0012 * sin(a * 23) * rampa(1.0, .8, abs(a)) : 0), p0 = direcao(T, a, max(h, CY)), abaixo = min(0, h - CY), f = folga(a, v) + (ele ? .0055 : 0) * rampa(0, .10, v) * rampa(.75, .30, v), q0 = geodesica(T, p0, alvo, v, f), q = op.extra ? geodesica(T, p0, alvo, v, f + op.extra(q0)) : q0, y = abaixo * (1 - rampa(0, .55, v)); if (y < 0) { const k = 1 - .07 * rampa(-.02, -.10, CY + y); q.x *= k; q.z = CZ + (q.z - CZ) * k; }
    q.y += y; const w = rampa(.22, 0, v); if (w) q.lerp(naRaiz(T, a, h), w); return sobe(q, cy);
  }, { fechaU: true, rep }), matCabelo(), cor, { peso });
}
const COROA = V(0, .93, -.37).normalize();
const pesoCadeia = cy => p => { const y = p.y - cy; if (y > -.08) { const w = rampa(.02, -.08, y) * rampa(.03, -.03, p.z); return [['cabeca', 1 - w], ['mecha1', w]]; } if (y > -.22) { const w = rampa(-.10, -.22, y), c = rampa(-.03, .03, p.z) * rampa(-.16, -.08, y); return [['cabeca', c], ['mecha1', (1 - w) * (1 - c)], ['mecha2', w * (1 - c)]]; } const w = rampa(-.25, -.36, y); return [['mecha2', 1 - w], ['mecha3', w]]; };

/** Manto de cabelo solto: sai da risca, abraça o crânio e cai. op: comp, onda, a0 (azimute da frente), gomos, relevo, vira. */
function manto(M, m, T, cor, op) {
  const { comp, onda = 0, a0 = 1.75, gomos = 6, relevo = .006, vira = 0, NU = 26, NV = 15, largo = .118, ponta = .030, volume = .016 } = op, cy = m.cab.y, peso = op.peso || pesoCadeia(cy);
  for (const s of LADOS) M.por(lisa(NU, NV, (u_, v) => {
    const u = s > 0 ? u_ : 1 - u_, b = mistura(1.13, -.95, u ** .8), A = V(0, cos(b), sin(b)), az = mistura(a0, PI, u ** .85), B = V(s * sin(az), 0, cos(az)), gomo = (.5 - .5 * cos(2 * PI * (gomos * u + .15 * sin(u * 9)))) ** .75;
    const K = .36, f0 = mistura(.0040, volume, rampa(0, .7, v / K)) * mistura(1, .55, rampa(.10, 0, u) * rampa(1, .4, v / K)); if (v <= K) { const k = v / K, ff = mistura(f0 + relevo * gomo * rampa(.1, 1, k), .0032, rampa(.12, 0, u)), p = geodesica(T, A, B.normalize(), k, ff), w = rampa(.34, 0, u); if (w) p.lerp(sobre(T, s * az * k, mistura(naLinha(LINHA_ELA, az * k) + .001, .012, rampa(.75, 1, k)), ff), w); return sobe(p, cy); }
    const k = (v - K) / (1 - K), fim = comp - ponta * (1 - gomo) * -1 * (u > .06 ? 1 : 0) + (op.reto ? .002 : .02) * sin(u * 17), y0 = mistura(CY, .012, rampa(.34, 0, u)), y = mistura(y0, fim, k), p = sobre(T, s * az, y0, mistura(f0 + relevo * gomo, .0032, rampa(.12, 0, u) * rampa(.25, 0, k))), des = rampa(.0, -.17, y);
    const dx = s * mistura(largo, 0, u ** 1.1), dz = mistura(-.070, -.108, rampa(0, .6, u)) - .010 * rampa(-.2, -.4, y), r = relevo * 1.5 * gomo; let x = mistura(p.x, dx * (1 + r * 4), des), z = mistura(p.z, dz - r, des);
    const fase = y * 40 + u * 5, am = onda * rampa(.02, -.12, y); x += sin(fase) * am; z += cos(fase * .94) * am * .65; if (vira) { const q = rampa(.55, 1, k); const l = hypot(x, z); x -= x / l * vira * q; z -= z / l * vira * q; }
    const fecha = rampa(.86, 1, k) * .5 * (1 - gomo) * (op.reto ? 0 : 1); z += fecha * .012; return [x, y + cy, z];
  }, [2.2, 2]), matCabelo(), (p, n) => cor(p, n), { peso });
}
const tabelaLinear = (L, x) => { let i = 0; while (i < L.length - 2 && x > L[i + 1][0]) i++; const t = rampa(L[i][0], L[i + 1][0], x); return mistura(L[i][1], L[i + 1][1], t * .5 + .5 * lim((x - L[i][0]) / (L[i + 1][0] - L[i][0]))); };
/** Mecha grossa e lisa ao longo de pontos relativos à cabeça. */
function mecha(M, m, pts, larg, esp, cor, peso, n = 14, lados = 5) {
  const cy = m.cab.y; M.por(fio(pts.map(p => V(p[0], p[1] + cy, p[2])), t => { const f = sin(PI * min(1, mistura(.10, 1, t))) ** .55 * (1 - .8 * t ** 4); return [larg * f + .0008, esp * f + .0006]; }, n, lados, [1, 2], cy), matCabelo(), cor, { peso });
}
export function cabeloEla(M, m, v) {
  const T = TRACOS.ela, cy = m.cab.y, G = matGeral(), peso = pesoCadeia(cy), claro = mescla(v.corCabelo, new THREE.Color(v.corCabelo).getHSL({}).l < .06 ? '#39435c' : '#a8653c', .11), R = sorteio(12), est = v.cabelo;
  const tom = (k = 0) => (p, n) => mescla(v.corCabelo, claro, lim(k + .35 * rampa(-.12, -.42, p.y - cy) + .10 * sin(p.x * 160 + p.z * 90))).multiplyScalar(n.z < -.2 || abs(n.x) > .3 || n.y > .2 ? 1 : .82);
  const frente = (onda, fim, larg = .030) => { for (const s of LADOS) for (let i = 0; i < 3; i++) { // três mechas por lado, de trás da orelha para a frente do ombro
    const alvoX = [.070, .093, .113][i], fase = i * .35, L = larg * [1, .92, .74][i], f = fim + [.0, .022, .050][i], p = []; for (let j = 0; j <= 13; j++) { const t = j / 13, y = mistura(.034, f, t), x = tabelaLinear([[0, .066], [.18, .095], [.36, .104], [.50, .112], [.64, mistura(.106, alvoX, .5)], [.80, alvoX], [1, alvoX * .97]], t) + (i - 1) * .006 * rampa(.2, .5, t), z = tabelaLinear([[0, -.045], [.20, -.042], [.34, -.022], [.46, .024], [.58, .062], [.70, .088], [.84, .104], [1, .106]], t) - i * .010, am = onda * rampa(.18, .55, t) * (1 + .2 * t), w = y * 39 + fase; p.push([s * (x + sin(w) * am), y, z + cos(w) * am * .55]); }
    mecha(M, m, p, L, .0135 - i * .0015, tom(.02 + i * .06), peso, 22, 4); } };
  const fiozinho = (k = 1) => { for (const s of LADOS) mecha(M, m, [[s * .060, .066, .052], [s * .0775, .036, .046], [s * .0800, .000, .046], [s * .0835, -.036, .044], [s * .0785, -.066 * k, .050], [s * .0815, -.092 * k, .047]], .0036, .0022, tom(.18), 'cabeca', 12, 5); };
  if (est === 'ondulado' || est === 'liso') {
    const on = est === 'ondulado'; touca(M, m, T, LINHA_ELA, { alvo: COROA, folga: (a, t) => mistura(-.0045, .0008, rampa(0, .2, t)) - .0035 * rampa(.22, .45, t), nu: 40, nv: 4, cor: escurece(v.corCabelo, .7) });
    manto(M, m, T, tom(), on ? { comp: -.445, onda: .0125, gomos: 5, relevo: .0080, NU: 20, NV: 23 } : { comp: -.475, onda: 0, gomos: 11, relevo: .0028, ponta: .006, a0: 1.62, largo: .112, reto: true });
    if (on) { frente(.0125, -.425); presilha(M, m, T, tom, G); } else { frente(.0010, -.450, .026); }
  } else if (est === 'chanel') {
    touca(M, m, T, LINHA_ELA, { alvo: COROA, folga: (a, t) => mistura(-.0045, .0008, rampa(0, .2, t)) - .0035 * rampa(.22, .45, t), nu: 40, nv: 4, cor: escurece(v.corCabelo, .7) });
    manto(M, m, T, tom(), { comp: -.108, gomos: 9, relevo: .0028, a0: 1.17, largo: .104, ponta: .004, volume: .021, vira: .020, reto: true, peso: p => { const w = rampa(-.01, -.10, p.y - cy) * .5; return [['cabeca', 1 - w], ['mecha1', w]]; } });
  } else {
    const rabo = est === 'rabo', alvo = V(0, rabo ? .42 : .62, rabo ? -.90 : -.78).normalize(), no = naDirecao(T, alvo, .008);
    touca(M, m, T, LINHA_ELA, { alvo, folga: (a, t) => mistura(-.005, .0095, rampa(0, .35, t)) + .0020 * abs(sin(a * 13)) * rampa(.05, .4, t) - .004 * rampa(.8, 1, t), nu: 54, nv: 8, cor: tom(), rep: [6, 1] }); fiozinho(.8);
    if (rabo) {
      M.por(new THREE.TorusGeometry(.019, .0075, 7, 16).rotateX(-.75).translate(no.x, no.y + cy + .004, no.z - .006), G, '#7a1433', { acab: 'couro', peso: 'cabeca' });
      const pr = p => { const y = p.y - cy; if (y > -.02) return [['cabeca', 1 - rampa(.06, -.02, y) * .6], ['mecha1', rampa(.06, -.02, y) * .6]]; if (y > -.18) { const w = rampa(-.04, -.18, y); return [['cabeca', .4 * (1 - w)], ['mecha1', .6 * (1 - w)], ['mecha2', w]]; } const w = rampa(-.2, -.32, y); return [['mecha2', 1 - w], ['mecha3', w]]; };
      for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, r = i ? .017 : 0, x = sin(a) * r, z = cos(a) * r, f = R(0, 1.2), on = q => sin(q * 13 + f) * .008; mecha(M, m, [[no.x + x * .5, no.y, no.z + .004], [x * 1.0, no.y + .018 + z * .4, no.z - .030 + z], [x * 1.7 + on(.3), no.y - .045, no.z - .058 + z * 1.3], [x * 2.0 + on(.5), no.y - .130, no.z - .056 + z * 1.4], [x * 1.9 + on(.7), no.y - .220, no.z - .044 + z * 1.3], [x * 1.5 + on(.85), no.y - .300, no.z - .038 + z], [x * .8 + on(1), no.y - R(.35, .39), no.z - .040 + z * .6]], .021, .013, tom(i % 3 * .10), pr, 13, 6); }
    } else {
      const c = naDirecao(T, alvo, .034), eixo = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), alvo);
      M.por(superficie(26, 13, (u, w) => { const a = u * 2 * PI, t = mistura(.06, .96, w) * PI, r = .046 + .0062 * (abs(sin(a * 2 + t * 4.2)) ** .6 - .5) * sin(t), p = V(sin(a) * sin(t) * r, -cos(t) * r * .80, cos(a) * sin(t) * r).applyQuaternion(eixo).add(c); return sobe(p, cy); }, { fechaU: true, rep: [3, 2] }), matCabelo(), tom(.06), { peso: 'cabeca' });
      M.por(new THREE.TorusGeometry(.036, .0055, 6, 20).rotateX(PI / 2).applyQuaternion(eixo).translate(...sobe(naDirecao(T, alvo, .010), cy)), G, '#e2b25a', { acab: 'ouro', peso: 'cabeca' });
    }
  }
}
function presilha(M, m, T, tom, G) { // meio preso: duas torcidas até a presilha dourada com pérolas
  const cy = m.cab.y, y = .052, z = sobre(T, PI, y, .026).z;
  for (const s of LADOS) for (const f of [0, PI]) { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = mistura(1.52, 2.94, t), p = sobre(T, s * a, mistura(.050, y, t), mistura(-.004, .024, rampa(0, .35, t))); pts.push([p.x + sin(t * 15 + f) * .0035, p.y + cos(t * 15 + f) * .0065, p.z]); } mecha(M, m, pts, .0088, .0075, tom(.10), 'cabeca', 14, 5); }
  const arco = [-1, -.5, 0, .5, 1].map(k => V(k * .036, cy + y - k * k * .004, z - .003 + k * k * .007)); M.por(tubo(arco, t => [.0075 * sin(PI * mistura(.18, .82, t)), .0035], 10, 6), G, '#e2b25a', { acab: 'ouro', peso: 'cabeca' });
  for (const k of [-.72, -.36, 0, .36, .72]) M.por(esfera(.0052, k * .036, cy + y - k * k * .004, z - .008 + k * k * .007, 6, 4), G, '#fbf3ea', { acab: 'brilho', peso: 'cabeca' });
}

/**
 * Cabelo curto esculpido: UMA superfície contínua, com espessura sobre a pele e fios seguindo o penteado.
 * Os fios nascem na risca lateral (um segmento, no mapa plano do couro cabeludo) e correm para longe dela, caindo para trás.
 * A borda não termina reta: o alfa por vértice deixa só alguns fios passarem, e a pele aparece entre eles.
 */
function esculpido(M, m, T, v, op) {
  const { topo = .0125, frente = .0065, lado = .0050, sulco = .0022, tras = .45, cheio = 2, bordaF = .0055, bordaL = .021, fade = null, brilho = .13, comprido = 0, pele = 0, cacho = 0 } = op, cy = m.cab.y, NU = cacho ? 88 : 76, NV = cacho ? 30 : 26, R = cacho ? relevoCacho() : null;
  const az = []; for (let i = 0; i <= NU / 2; i++) az.push(i / (NU / 2) * PI); for (let i = az.length - 1; i > 0; i--) if (az[i] > 1.08 && az[i] < 1.52) az.splice(i, 1); az.push(1.10, 1.155, 1.19, 1.30, 1.42, 1.455, 1.52); az.sort((a, b) => a - b); const A = [...az.slice(1).reverse().map(a => -a), ...az], nu = A.length - 1, nv = NV;
  const RA = [.038, .092], RB = [.031, -.026], comp = hypot(RB[0] - RA[0], RB[1] - RA[1]), ex = (RB[0] - RA[0]) / comp, ez = (RB[1] - RA[1]) / comp, r0 = .062; // risca: da testa ao redemoinho
  const dir = (p, o) => o.set(p[0], p[1] - .015, p[2] + .004).normalize(), d = V(), d0 = V();
  /** Coordenadas do penteado: fio (através), dist (ao longo), lado (+ = lado comprido). */
  const pente = q => { const th = acos(lim(q.y, -1, 1)), l = hypot(q.x, q.z) || 1e-6, X = q.x / l * th * .095 - RA[0], Z = q.z / l * th * .095 - RA[1], s = X * ex + Z * ez, w = X * -ez + Z * ex, sc = lim(s, 0, comp), dist = hypot(s - sc, w), lad = (w * (ez < 0 ? -1 : 1)); return { px: q.x / l * th * .095, pz: q.z / l * th * .095, fio: sc + (s > comp ? 1 : s < 0 ? -1 : 0) * r0 * Math.asin(lim(abs(s - sc) / (dist || 1))) - tras * dist, dist, lad }; };
  const ponto = (a, t, liso = false) => { // liso: sem o volume dos cachos (a normal fina vem da textura)
    a = a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; const yL = naLinha(LINHA_ELE, abs(a)) - cacho * (.0075 * gauss(a + .30, .085) + .0095 * gauss(a + .02, .075) + .0060 * gauss(a - .27, .07)), s0 = sNaAltura(T, a, yL), s = mistura(s0, 1, t), p = peleEm(T, a, s), q = dir(p, d).clone(), e = acos(lim(q.dot(dir(peleEm(T, a, s0), d0)), -1, 1)) * .098, c = pente(q), alto = rampa(.018, .088, p[1]), fr = rampa(-.01, .075, p[2]);
    const cx = c.lad > 0 ? mistura(.55, 1, rampa(0, .040, c.lad)) : mistura(.55, .80, rampa(0, .022, -c.lad)), risca = gauss(c.dist, .0032) * rampa(.004, .016, e) * rampa(-.045, -.01, p[2]);
    let h = .0008 + lado * rampa(0, bordaL, e) * mistura(rampa(-.055, .045, p[1]), 1, alto) + alto * rampa(0, .027, e) * (topo * cx + frente * fr * cx + comprido * rampa(.02, .08, c.lad)) - risca * sulco;
    h += alto * rampa(.006, .02, e) * .0006 * (sin(c.fio * 190 + 1.6 * sin(c.dist * 32)) + .6 * sin(c.fio * 330 + 2 * sin(c.dist * 21 + 1)));
    if (R && !liso) h += (R.em(c.px, c.pz) * 1.25 - .0035 * alto) * cacho * rampa(.001, .016, e);
    const n = V(q.x, q.y * mistura(.25, 1, alto), q.z).normalize(); return { x: p[0] + n.x * h, y: p[1] + n.y * h, z: p[2] + n.z * h, e, c, alto, risca, fr };
  };
  const pos = [], nor = [], uv = [], idx = [], alfa = [], tom = [], claro = mescla(v.corCabelo, '#ead2b0', brilho), escuro = escurece(v.corCabelo, .52), du = V(), dv = V(), tt = j => (j / nv) ** 1.25;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = A[i], t = tt(j), o = ponto(a, t), g = .012, k = .012, a1 = ponto(a + g, t, true), a0 = ponto(a - g, t, true), b1 = ponto(a, min(1, t + k), true), b0 = ponto(a, max(0, t - k), true); pos.push(o.x, o.y + cy, o.z);
    du.set(a1.x - a0.x, a1.y - a0.y, a1.z - a0.z); dv.set(b1.x - b0.x, b1.y - b0.y, b1.z - b0.z); du.cross(dv); if (j === nv || du.lengthSq() < 1e-16) du.set(0, 1, 0); du.normalize(); nor.push(du.x, du.y, du.z);
    if (R) uv.push(o.c.px / MAPA_CACHO + .5, o.c.pz / MAPA_CACHO + .5); else uv.push(o.c.fio / .060, o.c.dist / .11); const larg = mistura(bordaL, bordaF, rampa(1.12, .85, abs(a))); const borda = larg * (1 + .30 * sin(a * 37) + .25 * sin(a * 61 + 1)); let f = lim(.22 + .78 * o.e / borda, 0, cheio); if (fade) f = min(f, rampa(fade[0], fade[1], o.y + .0025 * sin(a * 43)) * 1.02); alfa.push(f >= 1 ? 2.2 : .5 / (.89 - .5 * f)); // f = fração dos fios que aparece
    const luz = .5 + .5 * sin(o.c.fio * 210 + 2.2 * sin(o.c.dist * 26)); tom.push(mescla(T.pele, mescla(escuro, v.corCabelo, .30 + .55 * rampa(0, larg * 1.3, o.e) * mistura(.70, 1, o.alto)), mistura(.55, 1, min(1, f * (abs(a) < .9 ? 3 : 1))) * (1 - pele * mistura(1, .4, o.alto))).lerp(claro, o.alto * (.25 + .55 * luz)).multiplyScalar(mistura(.92, .74, o.alto) * (1 - (sulco ? .40 : 0) * o.risca)));
    if (j < nv && i < nu) { const q = j * (nu + 1) + i; idx.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); }
  }
  const g = new THREE.BufferGeometry(); for (const [nome, l, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(l, k)); g.setIndex(idx);
  M.por(g, R ? matCacheado() : matPenteado(), (p, n, i) => tom[i], { peso: 'cabeca', alfa });
}
export function cabeloEle(M, m, v) {
  esculpido(M, m, TRACOS.ele, v, {
    cacheado: { topo: .0125, frente: .0055, lado: .0040, sulco: 0, cacho: 1, brilho: .08, bordaL: .013 },
    social: {},
    degrade: { topo: .0075, frente: .0045, lado: .0022, sulco: 0, tras: .25, fade: [-.062, .046] },
    raspado: { topo: .0012, frente: 0, lado: .0008, sulco: 0, cheio: 1, pele: .30, brilho: .04 },
    liso: { topo: .0175, frente: .0100, lado: .0080, sulco: .0040, tras: .20, comprido: .006, bordaL: .014 },
  }[v.cabelo] || {});
}
