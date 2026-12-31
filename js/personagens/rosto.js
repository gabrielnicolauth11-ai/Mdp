// Cabeça esculpida: perfil por altura, traços por relevo, normais analíticas e pele pintada em textura (sobrancelha, bigode, pintinhas, blush).
import { THREE, PI, sin, cos, abs, max, min, hypot, exp, sqrt, V, mistura, lim, rampa, gauss, LADOS, suf, sorteio, unico, luzMinima, peleViva, tabela, superficie, tubo, esfera, texNormal, matPessoa as matGeral, matOlho, matLente, mescla, escurece } from './base.js';

const S0 = .07, S1 = .77; // faixas da altura: embaixo do queixo, rosto, topo do crânio
/** Traços de cada um. perfil: [y, meia largura, frente, trás, quadratura]. Alturas relativas ao centro da cabeça (linha dos olhos). */
/** Linha de nascimento do cabelo: [azimute, altura]. */
export const LINHA_ELA = [[0, .080], [.5, .073], [.85, .050], [1.12, .022], [1.35, .012], [1.62, .016], [1.95, -.024], [2.4, -.046], [PI, -.050]];
export const LINHA_ELE = [[0, .0715], [.22, .0730], [.46, .0745], [.66, .0670], [.80, .0550], [.98, .0380], [1.08, .0240], [1.16, .0060], [1.24, -.0100], [1.34, -.0160], [1.43, -.0060], [1.50, .0080], [1.62, .0170], [1.90, -.0200], [2.35, -.0520], [PI, -.0600]];
/** Altura do cabelo no azimute a: cúbica monótona, sem passar do ponto nos cantos da costeleta. */
export function naLinha(L, a) { let i = 0; while (i < L.length - 2 && a > L[i + 1][0]) i++; const d = j => (j < 0 || j > L.length - 2 ? 0 : (L[j + 1][1] - L[j][1]) / (L[j + 1][0] - L[j][0])), inc = j => { const p = d(j - 1), q = d(j); return p * q <= 0 ? 0 : 2 * p * q / (p + q); }, h = L[i + 1][0] - L[i][0], t = lim((a - L[i][0]) / h), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * L[i][1] + (t3 - 2 * t2 + t) * h * inc(i) + (3 * t2 - 2 * t3) * L[i + 1][1] + (t3 - t2) * h * inc(i + 1); }
export const TRACOS = {
  ela: {
    queixo: -.109, angulo: -.073, testa: .048, topo: .078, cranio: [.0815, .0990, .1010],
    perfil: [[-.113, .0385, .0770, .040, 2.05], [-.100, .0490, .0805, .052, 2.1], [-.083, .0598, .0826, .066, 2.12], [-.061, .0692, .0840, .078, 2.15], [-.037, .0748, .0846, .087, 2.15], [-.014, .0768, .0848, .093, 2.15], [.010, .0772, .0838, .098, 2.2], [.034, .0765, .0850, .099, 2.25], [.060, .0745, .0855, .097, 2.2], [.13, .0745, .0855, .097, 2.1]],
    nariz: [[-.0420, .000, .0070], [-.0385, .0034, .0074], [-.0350, .0090, .0078], [-.0312, .0142, .0076], [-.0272, .0152, .0068], [-.019, .0112, .0054], [-.008, .0076, .0047], [.005, .0046, .0046], [.018, .0016, .0058], [.030, 0, .0070]], asa: [.0084, .0050], orbita: .0118, arco: .0022,
    maca: [.0078, .0440, .0185, -.029, .0175], concavo: 0, sorriso: .0030, queixoBico: [.0036, .0165], olho: { x: .0325, y: -.001, r: .0180, abre: .54, baixo: .30, puxa: .17 }, boca: { y: -.0590, w: .0212, sup: .0066, inf: .0082, vol: .0044, curva: 7 },
    pele: '#cc8d63', labio: '#b85a60', corado: '#c8604a', cabelo: '#170d0a', iris: ['#7a4524', '#3f1f10', '#160805'], sobr: { y: .0245, sobe: .0046, x0: .0125, x1: .0555, gros: .0034, n: 210 },
  },
  ele: {
    queixo: -.127, angulo: -.088, testa: .050, topo: .081, cranio: [.0815, .1040, .1030],
    perfil: [[-.131, .039, .0755, .042, 2.25], [-.110, .0560, .0808, .056, 2.3], [-.088, .0660, .0845, .068, 2.3], [-.064, .0698, .0862, .079, 2.3], [-.040, .0735, .0872, .088, 2.3], [-.014, .0770, .0872, .096, 2.3], [.010, .0780, .0862, .100, 2.3], [.036, .0775, .0880, .101, 2.3], [.060, .0765, .0885, .099, 2.25], [.14, .0765, .0885, .099, 2.1]],
    nariz: [[-.0435, .000, .0100], [-.0400, .0095, .0104], [-.0355, .0185, .0102], [-.0300, .0204, .0090], [-.020, .0168, .0070], [-.008, .0128, .0060], [.006, .0084, .0056], [.020, .0036, .0070], [.032, 0, .0080]], asa: [.0118, .0078], orbita: .0125, arco: .0046,
    maca: [.0074, .0480, .016, -.028, .013], concavo: .0030, sorriso: .0060, queixoBico: [.0034, .0170], olho: { x: .0330, y: -.001, r: .0165, abre: .42, baixo: .30, puxa: .07 }, boca: { y: -.0655, w: .0285, sup: .0060, inf: .0080, vol: .0042, curva: 8 },
    pele: '#dca67f', labio: '#b9695c', corado: '#cf7a5c', cabelo: '#17100d', iris: ['#6e3f20', '#3a1e10', '#140805'], sobr: { y: .0215, sobe: .0022, x0: .0105, x1: .0560, gros: .0052, n: 300 },
  },
};
const LUT = 256, Y0 = -.14, Y1 = .15, luts = {};
function perfil(T, y) { // tabela pré-calculada: largura, frente, trás, quadratura
  const L = luts[T.queixo] ||= Array.from({ length: LUT + 1 }, (_, i) => [...tabela(T.perfil, Y0 + (Y1 - Y0) * i / LUT), ...tabela(T.nariz, lim(Y0 + (Y1 - Y0) * i / LUT, T.nariz[0][0], .03))]);
  const f = lim((y - Y0) / (Y1 - Y0)) * LUT, i = min(LUT - 1, f | 0), k = f - i, a = L[i], b = L[i + 1]; return a.map((q, j) => q + (b[j] - q) * k);
}
/** Linha da mandíbula: reta do queixo até o ângulo embaixo da orelha, sem onda no meio. */
const mandibula = (T, a) => { const t = lim((1 - cos(min(a, 1.35)) - .03) / .751), k = t * t * (3 - 2 * t); return mistura(T.queixo, T.angulo, mistura(t, k, .35)); };
/** Onde a pele de baixo do queixo encontra o pescoço: altura, largura, fundo e centro. */
const COLO = { ela: [-.140, .0457, .0465, -.013], ele: [-.146, .0640, .0600, -.0115] };
const sinalPot = (v, e) => (v < 0 ? -1 : 1) * abs(v) ** e;
/** Crânio e rosto sem os traços: a = azimute (0 frente), s = altura paramétrica. */
function base(T, a, s) {
  const aa = abs(a), yJ = mandibula(T, aa); let y, k = 1;
  if (s < S0) y = yJ; else if (s < S1) y = yJ + (T.testa - yJ) * (s - S0) / (S1 - S0); else { const f = min(1, (s - S1) / (1 - S1)) * PI / 2; y = T.testa + T.topo * sin(f); k = max(0, cos(f)) ** .94; }
  const [W, F, B, n, h, larg] = perfil(T, min(y, T.testa + .004)), e = 2 / mistura(n, 2.02, rampa(.030, .065, y)), ca = cos(a), sa = sin(a), x = (ca > 0 ? sinalPot(sa, e) : sa) * W, z = ca > 0 ? ca ** e * F : ca * B, d = y - yJ, ro = .015 + (T === TRACOS.ela ? .006 * rampa(.55, 1.25, aa) : 0), [cy, cx, cz, c0] = T === TRACOS.ela ? COLO.ela : COLO.ele, nx = sa * cx, nz = c0 + ca * cz, atras = rampa(.95, 1.75, aa), desce = atras * .97 * rampa(T === TRACOS.ela ? .004 : -.004, yJ, y) ** 1.35; // atrás da orelha não existe borda: o crânio afina e vira nuca
  if (d < ro) { const inset = ro * (1 - sqrt(max(0, 1 - (1 - d / ro) ** 2))); k *= max(.05, 1 - (1 - atras) * inset / hypot(x, z)); }
  if (s >= S0) return [mistura(x * k, nx, desce), y, mistura(z * k, nz, desce), h, larg];
  const q = s / S0, g = 1 - q, ax = mistura(x * k, nx, desce), az = mistura(z * k, nz, desce), m0 = g * g, m1 = 2 * q * g, m2 = q * q, mx = mistura(.16, .30, atras), my = mistura(.80, .55, atras), cy1 = cy + .030 * atras; // embaixo do queixo a pele vai pra trás e desce; atrás ela só escorre pro pescoço
  return [m0 * nx + m1 * mistura(nx, ax, mx) + m2 * ax, m0 * cy1 + m1 * mistura(cy1, yJ, my) + m2 * yJ, m0 * nz + m1 * mistura(nz, az, mx) + m2 * az, 0, .01];
}
/** Relevo dos traços na frente do rosto. semBoca: superfície de apoio dos lábios. */
function relevo(T, x, y, h, larg, semBoca) {
  const ax = abs(x), o = T.olho, dx = ax - o.x, dy = y - o.y, b = T.boca; let z = 0;
  z -= T.orbita * exp(-((dx / .0172) ** 2 + (dy / .0128) ** 2) * .62); z -= .0040 * gauss(ax - .0145, .0042) * gauss(y - .004, .009); // órbita e canto do olho
  z += T.arco * gauss(y - T.sobr.y + .002, .0072) * gauss(ax - .030, .021); // arco da sobrancelha
  z += T.maca[0] * gauss(ax - T.maca[1], T.maca[2]) * gauss(y - T.maca[3], T.maca[4]) - (T.concavo ?? .0018) * gauss(ax - .046, .014) * gauss(y + .058, .012); // maçã e côncavo da bochecha
  if (h > 0) z += h * exp(-((ax / larg) ** 2.3)); // dorso do nariz
  const ya = T.nariz[2][0]; z += T.asa[1] * gauss(ax - T.asa[0], .0040) * gauss(y - ya - .0006, .0048) - .0026 * gauss(ax - T.asa[0] - .0062, .0028) * gauss(y - ya - .001, .006); // asa e sulco
  z += .0042 * gauss(x, .024) * gauss(y - b.y, .018); z -= .0017 * gauss(x, .0026) * rampa(ya - .010, ya - .015, y) * rampa(b.y + .004, b.y + .009, y); z += .0010 * gauss(ax - .0052, .0024) * gauss(y - (b.y + .011), .005); // volume da boca e filtro
  const sulco = .016 + (ya - y) * .55; z -= T.sorriso * .42 * gauss(ax - sulco - .012, .0036) * rampa(ya + .004, ya - .008, y) * rampa(b.y - .010, b.y + .002, y); // sulco do sorriso
  z -= (T.concavo === 0 ? .0022 : .0034) * gauss(x, .019) * gauss(y - b.y + .0215, .0052); z += T.queixoBico[0] * gauss(x, T.queixoBico[1]) * gauss(y - T.queixo - .017, .0115); // dobra e ponta do queixo
  if (!semBoca && T !== TRACOS.ela) { const q = 1 - (x / (b.w * .74)) ** 2 - ((y - b.y - b.curva * .8 * x * x) / .0056) ** 2; if (q > 0) z -= .0075 * min(1, q * 1.6); }
  return z;
}
function cabeca(T, a, s, semBoca) {
  const p = base(T, a, s), f = rampa(.12, .45, cos(a)); if (f > 0 && s > S0 * .6) p[2] += relevo(T, p[0], p[1], p[3], p[4], semBoca) * f * (s < S0 ? 0 : 1);
  const t = gauss(p[1] - .036, .018) * gauss(abs(a) - 1.02, .26); p[0] *= 1 - .030 * t; return p; // têmporas
}
/** Azimute e altura paramétrica do ponto do rosto com aquele x,y. */
function acha(T, x, y) {
  let a = Math.asin(lim(x / .085, -.98, .98)), s = .5;
  for (let i = 0; i < 9; i++) {
    const yJ = mandibula(T, abs(a)); s = y <= T.testa ? S0 + max(0, y - yJ) / (T.testa - yJ) * (S1 - S0) : S1 + Math.asin(lim((y - T.testa) / T.topo)) / (PI / 2) * (1 - S1);
    const p = base(T, a, s); a = lim(a + (x - p[0]) / max(.025, .08 * cos(a)), -1.5, 1.5);
  } return [a, s];
}
/** Ponto na frente do rosto (coordenadas relativas ao centro da cabeça). */
export function naPele(T, x, y, sai = 0) { const [a, s] = acha(T, x, y), p = cabeca(T, a, s, true); return V(x, y, p[2] + sai); }

/** Ponto do crânio (sem traços) no azimute a e altura y: raiz do cabelo colada na pele. */
export function naRaiz(T, a, y, sai = .0006) { const yJ = mandibula(T, abs(a)), s = y <= T.testa ? S0 + max(0, y - yJ) / (T.testa - yJ) * (S1 - S0) : S1 + Math.asin(lim((y - T.testa) / T.topo)) / (PI / 2) * (1 - S1), p = cabeca(T, a, s, true), l = hypot(p[0], p[2]) || 1; return V(p[0] * (1 + sai / l), p[1], p[2] * (1 + sai / l)); }
export const sNaAltura = (T, a, y) => { const yJ = mandibula(T, abs(a)); return y <= T.testa ? S0 + max(0, y - yJ) / (T.testa - yJ) * (S1 - S0) : S1 + Math.asin(lim((y - T.testa) / T.topo)) / (PI / 2) * (1 - S1); };
export const peleEm = (T, a, s) => cabeca(T, a, s, true);
const FRENTE = .25; // densidade de colunas na frente
const deW = w => PI * (FRENTE * w + (1 - FRENTE) * w ** 3), paraW = a => { let w = a / PI; for (let i = 0; i < 12; i++) w -= (deW(w) - a) / (PI * (FRENTE + 3 * (1 - FRENTE) * w * w)); return w; };
function geoCabeca(tipo, ossos, cy) {
  return unico('cabeca' + tipo, () => {
    const T = TRACOS[tipo], NU = 42, qy = T.queixo, ys = [0, .0012, .0045, .011, .020, .029, .037, .044, .051, .058, .0645, .071, .076, .0800, .0835, .0865, .0895, .0930, .0975, .103, .109, .115, .121, .127, .133, .139, .145, .152, .160, .169].map(d => d + qy).filter(y => y < T.testa - .004);
    const ss = [0, .012, .024, .036, .048, .060, ...ys.map(y => S0 + (y - qy) / (T.testa - qy) * (S1 - S0)), S1, S1 + .045, S1 + .095, S1 + .15, S1 + .20, 1], NV = ss.length - 1, pos = [], nor = [], uv = [], cor = [], idx = [], si = [], sw = [];
    const P = (w, s) => { const p = cabeca(T, deW(w > 1 ? w - 2 : w < -1 ? w + 2 : w), lim(s)); return V(p[0], p[1], p[2]); }, c = new THREE.Color();
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const w = i / NU * 2 - 1, s = ss[j], p = P(w, s), e = .004, es = .0045; const du = P(w + e, s).sub(P(w - e, s)), dv = P(w, min(1, s + es)).sub(P(w, max(0, s - es))), n = du.cross(dv); if (j === NV) n.set(0, 1, 0); n.normalize();
      pos.push(p.x, p.y + cy, p.z); nor.push(n.x, n.y, n.z); uv.push(i / NU, s); // sombreado suave da forma
      const a = deW(w), fr = rampa(0, .5, cos(a)), sob = rampa(.012, -.006, p.y - mandibula(T, abs(a))) * rampa(0, .045, s) * rampa(1.7, .9, abs(a)) * .15, orb = gauss(abs(p.x) - T.olho.x, .013) * gauss(p.y - T.olho.y - .004, .010) * .24 * fr, nz = gauss(p.x, .012) * gauss(p.y - T.nariz[0][0] - .0005, .0030) * (tipo === 'ela' ? .15 : .28) * fr, dob = gauss(p.x, .016) * gauss(p.y - T.boca.y + .0215, .005) * .12 * fr;
      c.setRGB(1, 1, 1).multiplyScalar(1 - min(.55, sob + orb + nz + dob)); cor.push(c.r, c.g * (1 - (sob + orb) * .22), c.b * (1 - (sob + orb) * .32)); { const w = s >= S0 ? 1 : (s / S0) ** 1.2; si.push(ossos.indice.cabeca, ossos.indice.pescoco, 0, 0); sw.push(w, 1 - w, 0, 0); } // embaixo ela dobra junto com o pescoço: sem emenda
      if (i < NU && j < NV) { const k = j * (NU + 1) + i; idx.push(k, k + 1, k + NU + 2, k, k + NU + 2, k + NU + 1); }
    }
    const g = new THREE.BufferGeometry(); for (const [n, l, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', cor, 3], ['skinWeight', sw, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, k)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setIndex(idx); return g;
  });
}

const labioCima = (T, x) => T.boca.y + .0032 + 7.6 * x * x + T.boca.sup * .92; // borda do lábio de cima com a boca sorrindo
/** Pinta a pele num canvas: base, manchas de cor, pintinhas e pelos fio a fio. */
const telas = new Map(); // últimas peles pintadas: trocar só de roupa não repinta o rosto
function texPele(T, tipo, v) {
  const chave = [tipo, v.corCabelo, v.bigode].join(); let tela = telas.get(chave); if (tela) telas.delete(chave); else tela = pintaPele(T, tipo, v); telas.set(chave, tela); if (telas.size > 4) telas.delete(telas.keys().next().value);
  const t = new THREE.CanvasTexture(tela); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function pintaPele(T, tipo, v) {
  const N = 1024, tela = document.createElement('canvas'); tela.width = tela.height = N; const x = tela.getContext('2d'), R = sorteio(tipo === 'ela' ? 31 : 57), ela = tipo === 'ela';
  const px = (X, Y) => { const [a, s] = acha(T, X, Y); return [(paraW(a) * .5 + .5) * N, (1 - s) * N]; }, css = (c, al = 1) => { const q = new THREE.Color(c); return `rgba(${[q.r, q.g, q.b].map(k => Math.round(255 * (k <= .0031308 ? k * 12.92 : 1.055 * k ** (1 / 2.4) - .055))).join()},${al})`; };
  x.fillStyle = T.pele; x.fillRect(0, 0, N, N);
  const mancha = (X, Y, rx, ry, c, al) => { const [u, w] = px(X, Y), a = abs(px(X + rx * (X > 0 ? -1 : 1), Y)[0] - u), b = abs(px(X, Y - ry)[1] - w); x.save(); x.translate(u, w); x.scale(a, b); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, css(c, al)); g.addColorStop(.5, css(c, al * .55)); g.addColorStop(1, css(c, 0)); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  // variação de tom: testa mais dourada, centro mais corado, mandíbula mais fria
  mancha(0, .045, .055, .030, mescla(T.pele, '#ffe0b0', .35), .5); mancha(0, -.100, .040, .026, escurece(T.pele, .92), .5);
  for (const s of LADOS) {
    mancha(s * .046, -.027, .030, .023, T.corado, ela ? .26 : .22); mancha(s * .052, -.017, .020, .012, T.corado, ela ? .12 : .07);
    mancha(s * T.olho.x, T.olho.y - .013, .017, .007, mescla(T.pele, '#7a4038', .5), .28); mancha(s * T.olho.x, T.olho.y + .010, .021, .011, mescla(T.pele, ela ? '#8d4636' : '#8a5440', .6), ela ? .42 : .35);
    mancha(s * T.asa[0] * .62, T.nariz[1][0] + .0012, ela ? .0032 : .0040, ela ? .0019 : .0024, ela ? '#5a2a1e' : '#2f130d', ela ? .75 : .85); mancha(s * (T.asa[0] + .005), T.nariz[2][0], .0045, .008, mescla(T.pele, '#8a4030', .6), ela ? .24 : .38); // narina e sulco da asa
    mancha(s * .066, -.055, .026, .030, escurece(T.pele, .86), ela ? .10 : .5);
  }
  mancha(0, T.nariz[3][0], .012, .010, T.corado, ela ? .16 : .28); mancha(0, T.boca.y, T.boca.w * 1.05, ela ? .010 : .013, T.labio, .6); mancha(0, T.boca.y - .017, .018, .005, escurece(T.pele, .72), .38);
  for (let i = 0; i < 1600; i++) { x.fillStyle = css(i % 2 ? '#fff0dd' : '#7a3b26', R(.008, ela ? .022 : .036)); x.fillRect(R(0, N), R(0, N), R(1, 2.5), R(1, 2.5)); } // textura de pele
  if (!ela) for (const [X, Y, r] of [[.041, -.040, .0011], [-.050, -.018, .0009], [.057, -.062, .0010], [-.030, -.086, .0009], [.020, .047, .0008], [-.060, -.046, .0010], [.063, -.010, .0007], [-.022, -.030, .0006], [.030, -.078, .0007]]) mancha(X, Y, r * 1.7, r * 1.7, '#6a3b26', .55); // pintinhas
  const pelo = (X, Y, dx, dy, larg, c, al) => { const a = px(X, Y), b = px(X + dx, Y + dy), m = px(X + dx * .55, Y + dy * .30); x.strokeStyle = css(c, al); x.lineWidth = larg; x.lineCap = 'round'; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...m, ...b); x.stroke(); };
  // sobrancelhas fio a fio
  const S = T.sobr, corS = mescla(v.corCabelo, ela ? '#0b0707' : '#120907', ela ? .62 : .60), eixo = k => S.y + S.sobe * sin(PI * min(1, k * (ela ? .80 : .72))) ** 1.2 * 1.6 - (ela ? .0052 : .0050) * rampa(.62, 1, k), gros = k => S.gros * rampa(-.12, .20, k) * (1 - .78 * rampa(.45, 1, k));
  for (const s of LADOS) {
    for (let i = 0; i < 12; i++) { const k = i / 11; mancha(s * mistura(S.x0, S.x1, k), eixo(k), .0062, gros(k) * 1.5 + .0006, corS, ela ? .30 : .38); }
    for (let i = 0; i < S.n; i++) { const k = R() ** .9, q = R(-1, 1), X = mistura(S.x0, S.x1, k), l = R(.0035, .0062) * (1 - k * .25), ang = mistura(1.15, .12, rampa(0, .42, k)) - q * .5 * rampa(.1, .6, k) - (k > .6 ? .35 : 0); pelo(s * X, eixo(k) + q * gros(k), s * cos(ang) * l, sin(ang) * l * .8, R(1.4, 2.8), corS, R(.45, .9)); }
  }
  if (!ela) {
    const bg = v.bigode, yl = X => labioCima(T, X) + .0012, corB = mescla(v.corCabelo, '#1a0e09', .45);
    if (bg !== 'sem') for (const s of LADOS) for (let i = 0; i < (bg === 'barba' ? 300 : 165); i++) { const k = R() ** .85, X = .0010 + k * (bg === 'barba' ? .033 : .0205), Y = yl(X) + R(-.0004, (bg === 'barba' ? .0054 : .0044) * (1 - k * .5)) - (bg === 'barba' ? .016 * rampa(.75, 1, k) : 0), l = R(.003, .0055); pelo(s * X, Y, s * l * R(.6, 1), -l * R(.25, .7), R(.9, 1.7), corB, R(.22, .6)); }
    if (bg === 'barba') {
      for (const s of LADOS) { for (const [X, Y, a, b] of [[.010, -.110, .020, .020], [.030, -.104, .024, .020], [.050, -.084, .022, .024], [.064, -.060, .016, .028], [.070, -.030, .010, .026]]) mancha(s * X, Y, a, b, corB, .34);
        for (let i = 0; i < 1300; i++) { const k = R(), X = k * .068, topo = mistura(-.083, -.012, rampa(.35, 1, k)) - .010 * gauss(k - .42, .12), base_ = mandibula(T, k * 1.35) + .002, Y = mistura(base_, topo, R() ** 1.15); if (Y < base_) continue; pelo(s * X, Y, s * R(-.0008, .0014), -R(.0015, .0034), R(1, 2), corB, R(.30, .72) * (1 - .55 * rampa(.72, 1, k)) * rampa(topo + .002, topo - .012, Y)); } }
    } else for (let i = 0; i < 900; i++) { const s = R() < .5 ? 1 : -1, k = R(), X = k * .066, Y = mistura(mandibula(T, k * 1.35) + .003, mistura(-.084, -.030, rampa(.3, 1, k)), R()); const p = px(s * X, Y); x.fillStyle = css('#4a2f24', R(.05, .13)); x.fillRect(p[0], p[1], 2, 2); } // barba feita
  }
  // raiz do cabelo: penugem escura na linha da testa e têmporas
  const corR = mescla(v.corCabelo, '#120907', .3), linha = ela ? LINHA_ELA : LINHA_ELE;
  for (let i = 0; i < 380; i++) { const s = R() < .5 ? 1 : -1, a = R(0, .78), h = naLinha(linha, a) + .0010, X = sin(a) * .074 * (1 - .16 * rampa(.05, .09, h)); pelo(s * X, h + R(-.0045, .004), s * R(.0006, .003), R(.003, .006), R(.8, 1.8), corR, R(.10, .38)); }
  return tela;
}
const poros = (u, v) => { let s = 0; for (const [f, g, o] of [[9, 7, 0], [-13, 11, 2], [17, -15, 4], [23, 19, 1], [-29, 27, 3]]) s += sin(2 * PI * (f * u + g * v) + o + 2 * sin(2 * PI * (3 * u - 2 * v) + o)); return s * .2; };
export function matRosto(tipo, v) {
  const nm = unico('poros', () => { const t = texNormal('porosBase', 128, poros, .9).clone(); t.repeat.set(16, 9); t.needsUpdate = true; return t; });
  return peleViva(luzMinima(new THREE.MeshStandardMaterial({ map: texPele(TRACOS[tipo], tipo, v), vertexColors: true, roughness: .54, normalMap: nm, normalScale: new THREE.Vector2(.12, .12) }), .06));
}
export const geoRosto = geoCabeca;

/** Olhos, pálpebras, cílios, orelhas, lábios, fios do bigode, óculos. */
export function pecasRosto(M, m, tipo, v) {
  const T = TRACOS[tipo], G = matGeral(), cy = m.cab.y, ela = tipo === 'ela', o = T.olho, no = (x, y, sai) => { const p = naPele(T, x, y, sai); p.y += cy; return p; }, pele = { acab: 'pele', peso: 'cabeca' };
  const zo = olhoZ(T);
  for (const s of LADOS) {
    const L = suf(s), r = o.r, cx = s * o.x, centro = V(cx, cy + o.y, zo), olho = new THREE.SphereGeometry(r, 14, 9), P = olho.attributes.position, U = olho.attributes.uv;
    for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / r * .5 + .5 + s * .012, P.getY(i) / r * .5 + .5); M.por(olho.translate(...centro), matOlho(tipo, T.iris), '#ffffff', { peso: 'cabeca' });
    const LIM = 1.16, dir = (f, el, R) => V(sin(f) * cos(el), sin(el), cos(f) * cos(el)).multiplyScalar(R).add(centro), canto = f => o.puxa * (s * f / LIM) - .03, arco = f => max(0, 1 - (f / LIM) ** 2);
    const sup = f => canto(f) + o.abre * arco(f) ** .62 * (1 - .10 * s * f), inf = f => canto(f) - o.baixo * arco(f) ** .7;
    const sombra = mescla(T.pele, ela ? '#7d3d30' : '#8a5642', ela ? .42 : .22), palp = superficie(12, 5, (u, w) => { const f = mistura(-LIM, LIM, u), k = [0, .06, .30, .62, .85, 1][Math.round(w * 5)], el = mistura(sup(f), 1.30, k); return dir(f, el, r * (w === 0 ? 1.004 : 1.085 - .02 * (k > .6 ? 1 : 0))).toArray(); });
    M.por(palp, G, (p, n, i) => (i < 13 ? '#3a1c14' : mescla(sombra, T.pele, rampa(13 * 2, 13 * 5, i) * .8)), { acab: 'pele', peso: 'palpebra' + L });
    M.por(superficie(12, 4, (u, w) => { const f = mistura(LIM, -LIM, u), k = [0, .06, .35, .7, 1][Math.round(w * 4)]; return dir(f, mistura(inf(f), -1.25, k), r * (w === 0 ? 1.004 : 1.075)).toArray(); }), G, (p, n, i) => (i < 13 ? '#a8604e' : mescla(T.pele, '#9a5a48', .22)), pele);
    M.por(esfera(.0021, 0, 0, 0, 6, 4, [1.2, .8, .8]).translate(...dir(-s * LIM * .86, canto(-s * LIM) - .02, r * 1.0)), G, '#c06a5c', { acab: 'brilho', peso: 'cabeca' }); // carúncula
    const risco = []; for (let i = 0; i <= 8; i++) { const f = mistura(-LIM * .93, LIM * .93, i / 8); risco.push(dir(f, sup(f) + .01, r * 1.085)); }
    M.por(tubo(risco, t => (ela ? .0009 : .0005) * sin(PI * mistura(.12, .88, t)) + .0001, 9, 3), G, '#140907', { acab: 'fosco', peso: 'palpebra' + L });
    // cílios: lâminas finas, mais longas no canto de fora
    const pos = [], n = ela ? 15 : 9; for (let i = 0; i < n; i++) { const f = mistura(-LIM * .80, LIM * .92, i / (n - 1)), fora = .5 + .5 * s * f / LIM, b = dir(f, sup(f) + .01, r * 1.08), d = dir(f * 1.12, sup(f) + .35, 1).sub(centro).normalize(), c = (ela ? mistura(.0024, .0050, fora) : .0022) * (1 - .15 * (i % 2)), meio = b.clone().addScaledVector(d, c * .6).add(V(s * .0008 * fora, -.0004, .0008)), pt = b.clone().addScaledVector(d, c).add(V(s * .0022 * fora, c * .42, 0)), l = ela ? .00036 : .00030; pos.push(b.x - l, b.y, b.z, b.x + l, b.y, b.z, meio.x + l * .6, meio.y, meio.z, b.x - l, b.y, b.z, meio.x + l * .6, meio.y, meio.z, meio.x - l * .6, meio.y, meio.z, meio.x - l * .6, meio.y, meio.z, meio.x + l * .6, meio.y, meio.z, pt.x, pt.y, pt.z); }
    const cil = new THREE.BufferGeometry(); cil.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cil.computeVertexNormals(); M.por(cil, G, '#100806', { acab: 'fosco', peso: 'palpebra' + L });
    orelha(M, T, cy, s, ela);
  }
  labios(M, T, cy, ela, no);
  if (!ela && v.bigode !== 'sem') { // fios com volume
    const R = sorteio(5), pos = [], corB = mescla(v.corCabelo, '#1a0e09', .45); for (const s of LADOS) for (let i = 0; i < 34; i++) { const k = R() ** .9, X = .0014 + k * .0190, Y = labioCima(T, X) + .0016 + R(0, .0032 * (1 - k * .55)), a = no(s * X, Y, .0001), l = R(.0028, .0046), b = no(s * (X + l * .85), Y - l * .42, .0013), w = .00026; pos.push(a.x, a.y - w, a.z, a.x, a.y + w, a.z, b.x, b.y, b.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); for (let i = 0; i < g.attributes.normal.count; i++) g.attributes.normal.setXYZ(i, 0, .3, .95); M.por(g, G, corB, { acab: 'fosco', peso: 'cabeca' });
  }
  if (ela && v.oculos !== false) oculos(M, T, cy, zo);
}
const olhoZ = T => cabecaLisa(T, T.olho.x, T.olho.y) - T.olho.r * 1.10;
function cabecaLisa(T, x, y) { const [a, s] = acha(T, x, y); return base(T, a, s)[2]; }
export const centroOlho = (tipo, s) => { const T = TRACOS[tipo]; return V(s * T.olho.x, T.olho.y, olhoZ(T)); };

function orelha(M, T, cy, s, ela) { // hélice, anti-hélice, concha e lóbulo
  const k = ela ? .92 : 1.04, x0 = perfil(T, -.012)[0] - .002, NU = 14, NV = 7, anel = [0, .30, .52, .70, .84, .97, 1.06, .98], alto = [-.0045, -.0040, .0016, .0034, .0006, .0046, .0026, -.0085];
  const g = superficie(NU, NV, (u, w) => {
    const j = Math.round(w * NV), t = u * 2 * PI, ro = anel[j], up = cos(t), tr = sin(t), larg = .0165 * (up < 0 ? mistura(1, .62, -up) : 1), frente = tr < 0 ? 1 : 0; let h = alto[j]; if (frente) h = mistura(h, -.003 + (j > 3 ? -.002 : 0), rampa(0, -.75, tr)); if (up < -.75) h = min(h, .003);
    const atras = .0010 + ro * tr * larg, y = ro * up * .0295 - .0015, sai = h + atras * .42; return [s * (x0 + .004 + sai * k), cy - .013 + y * k, -.008 - atras * k - y * .16];
  }, { fechaU: true });
  const i = g.index.array; if (s > 0) for (let q = 0; q < i.length; q += 3) [i[q], i[q + 1]] = [i[q + 1], i[q]]; g.computeVertexNormals();
  M.por(g, matGeral(), (p, n, q) => { const j = (q / (NU + 1)) | 0; return mescla(T.pele, T.corado, .16 + (j < 2 ? .10 : 0)).multiplyScalar([.55, .62, .92, 1, .80, 1, 1, .8][j]); }, { acab: 'pele', peso: 'cabeca' });
  if (ela) M.por(esfera(.0062, s * (x0 + .0115), cy - .045, -.004, 9, 6), matGeral(), '#fbf3ea', { acab: 'brilho', peso: 'cabeca' });
}
function labios(M, T, cy, ela, no) {
  const G = matGeral(), b = T.boca, meio = k => b.y + b.curva * (k * b.w) ** 2 - .0012 * (1 - k * k), afina = k => (1 - abs(k) ** 2.4) ** .75, vermelho = new THREE.Color(T.labio), dentro = mescla(T.labio, '#4a1418', .55), borda = mescla(T.labio, T.pele, .45);
  const arcoCupido = k => 1 + .16 * gauss(abs(k) - .22, .10) - .20 * gauss(k, .09); const NU = 16;
  if (ela) { // boca fechada sorrindo
    const V_ = [0, .16, .42, .72, 1, 1, 1.30, 1.62, 1.88, 2]; // 0 borda de cima, 1 encontro, 2 borda de baixo
    M.por(superficie(NU, V_.length - 1, (u, w) => {
      const k = mistura(1, -1, u), q = V_[Math.round(w * (V_.length - 1))], a = afina(k), y = q <= 1 ? mistura(meio(k) + b.sup * a * arcoCupido(k), meio(k), q) : mistura(meio(k), meio(k) - b.inf * a, q - 1), vol = q <= 1 ? sin(PI * min(1, q * .86 + .02)) : sin(PI * min(1, (q - 1) * .84 + .16)), p = no(k * b.w * (1 + .06 * (1 - a)), y, -.0006 + b.vol * vol * (.25 + .75 * a) * (q > 1 ? 1.08 * (1 - .10 * gauss(k, .10)) : .92)); return [p.x, p.y, p.z];
    }), G, (p, n, i) => { const j = (i / (NU + 1)) | 0; return j === 0 || j === 9 ? borda : j === 4 || j === 5 ? dentro : mescla(vermelho, '#dc9088', j > 5 && j < 8 ? .10 : 0); }, { acab: 'pele', peso: 'sorriso' });
  }
  // boca aberta: lábio, dentes de cima, língua, lábio. Linhas repetidas marcam a troca de cor.
  const w = ela ? b.w * 1.06 : b.w * 1.10, curvaA = ela ? 9 : 9.5, abre = ela ? .0165 : .0150, ym = k => b.y + .0032 + curvaA * (k * w) ** 2, yb = k => ym(k) - abre * (1 - k * k) ** .62, dente = k => mistura(ym(k), yb(k), ela ? .50 : .74);
  const linhas = [[k => ym(k) + b.sup * .95 * afina(k) * arcoCupido(k), -.0006, borda], [k => ym(k) + b.sup * .50 * afina(k), b.vol * .80, vermelho], [k => ym(k) + .0004, b.vol * .45, dentro], [k => ym(k), .0002, '#c9b7a8'], [k => mistura(ym(k), dente(k), .45), .0012, '#e9dcc8'], [dente, .0010, '#dfd0ba'], [k => dente(k) - .0002, .0001, '#3a0f10'], [k => mistura(dente(k), yb(k), .55), .0002, '#6d2426'], [k => yb(k) + .0004, .0003, '#b5545a'], [yb, b.vol * .55, dentro], [k => yb(k) - b.inf * .45 * afina(k), b.vol * .95, vermelho], [k => yb(k) - b.inf * .95 * afina(k), -.0006, borda]], NL = linhas.length - 1;
  M.por(superficie(18, NL, (u, v) => { const k = mistura(1, -1, u), j = Math.round(v * NL), [fy, sai] = linhas[j], p = no(k * w * (j > 2 && j < 9 ? .955 : 1), fy(k), (ela ? .0011 : .0008) + sai * (j > 2 && j < 9 ? 1 : .3 + .7 * afina(k)) + (j === 4 || j === 5 ? .0006 * abs(sin(k * 9.4)) : 0)); return [p.x, p.y, p.z]; }), G, (p, n, i) => { const j = (i / 19) | 0, col = i % 19, c = new THREE.Color(linhas[j][2]); if (j >= 4 && j <= 5) c.multiplyScalar(1 - .16 * rampa(4, 9, abs(col - 9)) - (col % 2 === 0 ? .10 : 0)); return c; }, { acab: 'pele', peso: 'bocona' });
}
function oculos(M, T, cy, zo) {
  const G = matGeral(), arma = '#3a2320', op = { acab: 'brilho', peso: 'cabeca' }, y0 = cy + T.olho.y - .0015, zf = zo + T.olho.r + .0145, zx = x => zf - (abs(x) / .06) ** 2 * .0085;
  for (const s of LADOS) {
    const cx = s * .0345, arco = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI, q = 2 / 2.5, X = Math.sign(cos(a)) * abs(cos(a)) ** q * .0262, Y = Math.sign(sin(a)) * abs(sin(a)) ** q * .0222; arco.push(V(cx + X, y0 + Y - (Y < 0 ? .0012 : 0), zx(cx + X) - Y * .06)); }
    M.por(tubo(arco, .00125, 28, 4, { fechado: true }), G, arma, op); const lado = perfil(T, 0)[0];
    M.por(tubo([[s * .0605, y0 + .006, zx(.0605)], [s * (lado - .004), y0 + .0065, zx(.0605) - .012], [s * (lado + .003), y0 + .005, .018], [s * (lado + .001), y0 + .003, -.002]], .0012, 5, 4), G, arma, op);
    M.por(tubo([[s * .0095, y0 - .004, zx(.0095)], [s * .0088, y0 - .010, zf - .006]], .0010, 2, 4), G, '#d9b98a', op); // plaqueta
    M.por(superficie(14, 1, (u, v) => { const p = arco[Math.round((1 - u) * 28) % 28]; return v ? [p.x, p.y, p.z] : [cx, y0, zx(cx) + .0008]; }), matLente(), '#ffffff', { peso: 'cabeca' });
  }
  M.por(tubo([[-.0088, y0 + .004, zx(.009)], [0, y0 + .0072, zf + .0012], [.0088, y0 + .004, zx(.009)]], .0012, 6, 5), G, arma, op);
}
