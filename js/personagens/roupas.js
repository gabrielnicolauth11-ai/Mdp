// Corpo e roupas: pele à mostra, peças por seções com barra e gola, mãos e calçados.
import { THREE, PI, sin, cos, abs, max, min, hypot, sqrt, V, mistura, lim, rampa, gauss, LADOS, suf, tabela, superficie, corpo, tubo, esfera, matPessoa as matGeral, matTecido, entre, mescla, escurece } from './base.js';
import { TRACOS } from './rosto.js';

/** Seções do corpo: [y, raio x, raio z, centro z] */
const CORPO = {
  ela: [[.80, .160, .118, .000], [.86, .160, .121, -.004], [.95, .140, .109, -.004], [1.02, .109, .084, 0], [1.05, .104, .080, 0], [1.10, .116, .087, .002], [1.16, .134, .093, .003], [1.205, .144, .090, 0], [1.24, .150, .078, -.004], [1.270, .153, .066, -.008], [1.296, .134, .058, -.010], [1.320, .084, .050, -.012], [1.342, .0555, .0500, -.013], [1.375, .0455, .0463, -.013], [1.47, .0440, .0450, -.008]],
  ele: [[.80, .154, .112, 0], [.86, .159, .117, -.002], [.93, .154, .114, -.002], [1.02, .143, .106, .002], [1.09, .144, .107, .003], [1.18, .166, .119, .002], [1.26, .186, .123, -.002], [1.310, .191, .111, -.006], [1.348, .173, .094, -.011], [1.378, .136, .079, -.014], [1.402, .092, .066, -.014], [1.425, .065, .0590, -.013], [1.46, .0625, .0600, -.011], [1.52, .0610, .0590, -.008]],
};
const raio = (tipo, y) => tabela(CORPO[tipo], y);
/** Veste o tronco: do y0 ao y1 (números ou funções do ângulo), com folga(y, a). a0 abre a peça na frente. */
function vestir(M, tipo, { y0, y1, folga = .008, cor, material = matTecido(), acab = null, peso, lados = 24, passos = 10, a0 = 0, forma, rep = [20, 12], borda = .005 }) {
  const f = typeof folga === 'function' ? folga : () => folga, Y0 = typeof y0 === 'function' ? y0 : () => y0, Y1 = typeof y1 === 'function' ? y1 : () => y1, nv = passos + 2;
  M.por(superficie(lados, nv, (u, v) => {
    const a = a0 ? mistura(a0, 2 * PI - a0, u) : u * 2 * PI, j = Math.round(v * nv), k = lim((j - 1) / passos), y = mistura(Y0(a), Y1(a), k), [rx, rz, cz] = raio(tipo, y), g = f(y, a) - (j === 0 || j === nv ? borda : 0), p = [sin(a) * (rx + g), y, cz + cos(a) * (rz + g)]; if (forma) forma(p, a, y, k); return p;
  }, { fechaU: !a0, rep }), material, cor, { acab, peso });
}
const pesoTronco = tipo => { const c = tipo === 'ela' ? 1.05 : 1.07; return p => { if (p.y > c - .075) return entre('coluna', 'raiz', c + .04, c - .06)(p); const q = tipo === 'ela' ? .90 : .93, h = rampa(q + .06, q - .10, p.y), e = rampa(-.045, .045, p.x); return [['raiz', 1 - h], ['coxaE', h * e], ['coxaD', h * (1 - e)]]; }; };
const busto = p => { if (p[2] > 0) p[2] += .012 * gauss(abs(p[0]) - .058, .030) * gauss(p[1] - 1.165, .032); };
/** Musculatura do tronco dele: peitoral com vão no meio e borda de baixo na frente; escápulas e sulco da coluna atrás. */
const musculo = (x, y, frente) => (frente ? .0160 * gauss(abs(x) - .072, .037) * (rampa(1.195, 1.235, y) * rampa(1.345, 1.285, y)) + .0030 * gauss(abs(x) - .034, .020) * gauss(y - 1.12, .05) : .0065 * gauss(abs(x) - .085, .034) * gauss(y - 1.265, .048) - .0050 * gauss(x, .014) * rampa(1.02, 1.12, y) * rampa(1.38, 1.30, y));
/** Sombra leve que assenta o tecido nos músculos: embaixo do peitoral, vão central, coluna. */
const relevoCor = p => (p.z > 0 ? 1 - .36 * gauss(p.y - 1.196, .013) * gauss(abs(p.x) - .078, .042) - .20 * gauss(p.x, .010) * rampa(1.10, 1.20, p.y) * rampa(1.36, 1.30, p.y) + .07 * gauss(p.y - 1.262, .028) * gauss(abs(p.x) - .078, .036) : 1 - .16 * gauss(p.x, .012) * rampa(1.02, 1.12, p.y) * rampa(1.38, 1.30, p.y));
const peito = p => { const f = p[2] > -.01; p[2] += (f ? 1 : -1) * musculo(p[0], p[1], f); };
const dobras = (p, a, y, y0, y1, f, n = 5) => { const k = f * rampa(y1, y0, y); p[0] += sin(a * n + 1) * k * sin(a); p[2] += sin(a * n + 1) * k * cos(a); };
/** Pescoço e colo até y0. */
function pescoco(M, m, tipo, y0) { const P = TRACOS[tipo].pele, lim_ = tipo === 'ela' ? [1.37, 1.31] : [1.44, 1.38], sombra = tipo === 'ela' ? [1.385, 1.425] : [1.435, 1.475]; vestir(M, tipo, { y0, y1: tipo === 'ela' ? 1.402 : 1.462, folga: 0, borda: 0, lados: 18, passos: tipo === 'ela' ? 10 : 6, material: matGeral(), acab: 'pele', forma: tipo === 'ela' ? (p, a, y) => { if (cos(a) > 0) p[2] += .0022 * gauss(abs(p[0]) - .040 - (y - 1.296) * -.1, .03) * gauss(y - 1.292 - abs(p[0]) * .05, .006); } : (p, a, y) => { if (y < 1.36 && cos(a) > 0) p[2] += .55 * musculo(p[0], y, true); if (cos(a) > 0) p[2] += .0045 * gauss(p[0], .010) * gauss(y - 1.462, .012); }, cor: p => escurece(P, 1 - .13 * rampa(...sombra, p.y) * rampa(-.03, .03, p.z)), peso: entre('pescoco', 'coluna', ...lim_) }); }

// ---------- braços e mãos ----------
const bracoTab = (m, ela) => (ela ? [[m.punho - .012, .0165, .021], [m.punho + .02, .0180, .0225], [m.punho + .10, .0260, .0285], [m.cotovelo - .02, .0285, .0295], [m.cotovelo + .03, .0280, .0295], [m.cotovelo + .12, .033, .036], [m.ombroY - .05, .0355, .038], [m.ombroY - .005, .035, .038], [m.ombroY + .018, .026, .030], [m.ombroY + .027, .002, .002]]
  : [[m.punho - .012, .0210, .0265], [m.punho + .02, .0228, .0282], [m.punho + .11, .0375, .0405], [m.punho + .165, .0415, .0445], [m.cotovelo - .02, .0395, .0420], [m.cotovelo + .03, .0385, .0410], [m.cotovelo + .11, .0505, .0560], [m.ombroY - .05, .0535, .0610], [m.ombroY - .010, .0510, .0580], [m.ombroY + .014, .040, .046], [m.ombroY + .029, .003, .003]]);
const pesoBraco = (m, L) => p => (p.y > m.punho + .06 ? entre('ombro' + L, 'cotovelo' + L, m.cotovelo + .045, m.cotovelo - .045)(p) : entre('cotovelo' + L, 'mao' + L, m.punho + .025, m.punho - .012)(p));
const recuo = (m, ela, y) => (ela ? .010 * rampa(-.03, .03, y - m.ombroY) : .024 * rampa(-.06, .02, y - m.ombroY));
/** Pele do braço do punho até ate. */
function braco(M, m, s, ela, ate) { const tab = bracoTab(m, ela), y0 = tab[0][0], y1 = ate ?? tab.at(-1)[0], n = Math.max(4, Math.round((y1 - y0) / (ela ? .045 : .034))), sec = []; for (let i = 0; i <= n; i++) { const y = mistura(y0, y1, i / n), [a, b] = tabela(tab, y); sec.push([y, a, b, -.008, s * (m.ombroX - recuo(m, ela, y))]); } M.por(corpo(sec, ela ? 10 : 14, n, { forma: ela ? null : (p, a, y) => { const f = cos(a), l = s * sin(a); p[2] += f > 0 ? .0060 * f * gauss(y - m.cotovelo - .10, .035) : .0050 * f * gauss(y - m.cotovelo - .115, .04); p[0] += s * .0050 * max(0, l) * gauss(y - m.cotovelo + .045, .030) - s * .0025 * gauss(l + .2, .3) * gauss(y - m.cotovelo - .10, .04); } }), matGeral(), p => mescla(m.pele, m.corado, .10 * gauss(p.y - m.cotovelo, .025)), { acab: 'pele', peso: pesoBraco(m, suf(s)) }); }
/** Lê a tabela com a quina amaciada: o ombro cai redondo, sem degrau. */
function redonda(tab, y, ponta) { const c = tabela(tab, y); if (ponta) return c; const p = tabela(tab, y - .020), q = tabela(tab, Math.min(y + .020, tab.at(-1)[0] - .004)); return c.map((v, i) => v * .4 + p[i] * .3 + q[i] * .3); }
/** Manga do ombro até y0, com barra. */
function manga(M, m, s, ela, { y0, y1: topo = null, folga = .007, boca = folga, cor, barra = null, altBarra = .018, material = matTecido(), acab = null }) {
  const tab = bracoTab(m, ela), y1 = topo ?? tab.at(-1)[0] + .004, n = Math.max(topo ? 2 : 6, Math.round((y1 - y0) / .034)), sec = []; for (let i = -1; i <= n; i++) { const k = max(0, i) / n, y = mistura(y0, y1, 1 - (1 - k) ** 1.25), [a, b] = redonda(tab, y, i === n), f = (i < 0 ? -.004 : 0) + mistura(boca, folga, rampa(0, .35, k)); sec.push([y, a + (i === n ? 0 : f), b + (i === n ? 0 : f), -.008, s * (m.ombroX - recuo(m, ela, y))]); }
  M.por(corpo(sec, 16, n + 1, { rep: [8, 40 * (y1 - y0)], forma: (p, a, y) => { const k = .0022 * gauss(y - m.cotovelo, .04) * sin(y * 210 + a * 2) * (y0 < m.cotovelo - .03 ? 1 : 0); p[0] += sin(a) * k; p[2] += cos(a) * k; } }), material, p => (barra && p.y < y0 + altBarra ? barra : typeof cor === 'function' ? cor(p) : escurece(cor, mistura(.90, 1.04, rampa(1.0, 1.35, p.y)))), { acab, peso: pesoBraco(m, suf(s)) });
}
/** Mão com palma, nós, quatro dedos articulados e polegar. */
function mao(M, m, s, ela) {
  const G = matGeral(), x = s * m.ombroX, y = m.punho, z = -.008, k = ela ? .90 : 1.06, op = { acab: 'pele', peso: 'mao' + suf(s) }, cor = p => mescla(m.pele, m.corado, .10 + .16 * rampa(y - .075 * k, y - .10 * k, p.y));
  M.por(superficie(10, 6, (u, v) => { const a = u * 2 * PI, t = v, yy = y + .012 - t * .096 * k, larg = tabela([[0, .0205], [.25, .0225], [.55, .0360], [.85, .0375], [.96, .034], [1, .004]], t)[0] * k, esp = tabela([[0, .0165], [.3, .0145], [.6, .0135], [.85, .0118], [.96, .0095], [1, .003]], t)[0] * k, no = .0022 * gauss(t - .86, .05) * abs(cos(u * 2 * PI * 1.0 + .3)) * (s * sin(a) > 0 ? abs(sin(cos(a) * 6.2)) : 0); return [x - sin(a) * (esp + no), yy, z + .002 + cos(a) * larg]; }, { fechaU: true }), G, cor, op);
  const L = suf(s), dobram = M.ossos?.indice['dedos' + L] !== undefined, no1 = entre('mao' + L, 'dedos' + L, y - .068, y - .080), no2 = entre('dedos' + L, 'pontas' + L, y - .096, y - .108), opD = dobram ? { acab: 'pele', peso: p => (p.y > y - .088 ? no1(p) : no2(p)) } : op; // quem tem osso no dedo fecha o punho
  for (let i = 0; i < 5; i++) {
    const pol = i === 4, f = (1.5 - i) * .0172 * k, comp = [.060, .067, .062, .050, 0][i] * k, r = [.0078, .0080, .0077, .0068, .0086][i] * k, dob = [.008, .011, .014, .018, 0][i] * k, y0 = y - .068 * k + abs(i - 1.2) * -.0008;
    const pts = pol ? [[x - s * .002, y - .018 * k, z + .022 * k], [x - s * .007, y - .036 * k, z + .042 * k], [x - s * .011, y - .058 * k, z + .053 * k], [x - s * .015, y - .076 * k, z + .053 * k]] : [[x, y0, z + .002 + f], [x + s * .001, y0 - comp * .36, z + .002 + f * 1.06], [x - s * dob * .45, y0 - comp * .72, z + .002 + f * 1.06], [x - s * dob * 1.35, y0 - comp, z + .002 + f * 1.0]];
    M.por(tubo(pts, t => r * (1 - .20 * t + .07 * gauss(t - .38, .07) + .05 * gauss(t - .72, .06)) * (t > .97 ? .72 : 1), 5, dobram ? 6 : 4), G, cor, pol ? op : opD); const p = pts[3]; M.por(esfera(r * .66, 0, 0, 0, 5, 3, [1, 1.05, 1]).translate(p[0], p[1], p[2]), G, cor, pol ? op : opD);
    if (!ela) continue; const un = esfera(1, 0, 0, 0, 6, 3, [.0016, ela ? .0070 : .0052, r * .66]); M.por((pol ? un.rotateY(-s * .5) : un.rotateZ(-s * .35)).translate(p[0] + s * r * (pol ? .55 : .72), p[1] + .0022, p[2] + (pol ? r * .35 : 0)), G, ela ? '#6d1230' : mescla(m.pele, '#ffd9cc', .5), { acab: ela ? 'brilho' : 'couro', peso: 'mao' + suf(s) });
  }
}

// ---------- calças, saias e pernas ----------
/** Calça numa peça por perna: cada metade segue o quadril até o gancho e fecha no tubo da perna, sem emenda. */
function calca(M, m, tipo, { cor, cos: topo, barra = .075, folga = .006, boca = null, joelho = null, material = matTecido(), acab = null, corBarra = null, passos = 15, gancho = .815, rep = [14, 24] }) {
  const ela = tipo === 'ela', perna = ela ? [[.07, .034, .040, -.004], [.16, .035, .040, -.008], [.27, .045, .050, -.012], [.36, .048, .053, -.010], [.485, .052, .056, .004], [.60, .062, .066, .002], [.72, .073, .080, 0], [.80, .078, .098, -.002], [.86, .080, .110, -.003]]
    : [[.07, .046, .054, -.002], [.16, .046, .054, -.006], [.30, .054, .062, -.008], [.42, .056, .063, 0], [.505, .060, .066, .004], [.62, .069, .078, .002], [.74, .078, .092, -.001], [.80, .079, .102, -.002], [.86, .080, .110, -.003]], cz = m.coxaX;
  const FORA = .64, nu = 18, nv = passos, topoY = topo, yOf = v => { const k = lim(v); return k > .62 ? mistura(gancho + .012, topoY, (k - .62) / .38) : mistura(barra, gancho + .012, k / .62); };
  for (const s of LADOS) {
    const L = suf(s), anel = (t, y) => { // t: 0 frente no meio, FORA costas no meio, depois a parte interna
      const [qx, qz, qc] = raio(tipo, max(y, .80)), fq = folga * (y > topoY - .02 ? .6 : 1), meia = t <= FORA ? (() => { const a = t / FORA * PI; return [sin(a) * (qx + fq), qc + cos(a) * (qz + fq)]; })() : [0, mistura(qc - qz - fq, qc + qz + fq, (t - FORA) / (1 - FORA))];
      if (y >= gancho) return meia; const [px, pz, pc] = tabela(perna, y), larg = boca == null ? folga : mistura(boca, joelho ?? folga, rampa(barra, m.joelho, y)), g = y > m.joelho ? mistura(folga, joelho ?? folga, rampa(gancho, m.joelho, y)) : larg, a = t <= FORA ? mistura(-.62, PI + .62, t / FORA) : mistura(PI + .62, 2 * PI - .62, (t - FORA) / (1 - FORA)), c = [cz * mistura(.93, 1, rampa(.7, .4, y)) + sin(a) * (px + g), pc + cos(a) * (pz + g)], k = rampa(gancho, gancho - .085, y); return [mistura(meia[0], c[0], k), mistura(meia[1], c[1], k)];
    };
    const g = superficie(nu, nv + 1, (u, v) => { const t = s > 0 ? u : 1 - u, j = Math.round(v * (nv + 1)), y = j === 0 ? barra : yOf((j - 1) / nv); let [x, z] = anel(t, y); if (j === 0) { x = cz + (x - cz) * .88; z *= .88; } if (y < gancho - .05 && !ela) { const q = .0025 * sin(y * 90 + t * 9) * (rampa(.30, .12, y) + gauss(y - m.joelho, .05)); x += q; z += q; } return [s * x, y, z]; }, { fechaU: true, rep, soVisiveis: true, filtro: (i, j) => { const t = s > 0 ? (i + .5) / nu : 1 - (i + .5) / nu; return !(t > FORA && j >= 1 && yOf((j - .5) / nv) > gancho); } });
    const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) if (abs(P.getX(i)) < .006 && P.getY(i) > gancho - .045) { const l = hypot(N.getY(i), N.getZ(i)) || 1; N.setXYZ(i, 0, N.getY(i) / l, N.getZ(i) / l); } // emenda do meio
    M.por(g, material, p => (corBarra && p.y < barra + .012 ? corBarra : typeof cor === 'function' ? cor(p) : escurece(cor, mistura(.92, 1.02, rampa(.05, .3, p.y)) * (1 - .34 * gauss(p.x, .012) * .5 * rampa(gancho + .06, gancho - .02, p.y)))), { acab, peso: p => {
      if (p.y < .66) return p.y > .28 ? entre('coxa' + L, 'joelho' + L, m.joelho + .05, m.joelho - .05)(p) : entre('joelho' + L, 'pe' + L, .11, .04)(p); const h = rampa(m.quadril + .06, m.quadril - .10, p.y) * (1 - .5 * rampa(.065, 0, abs(p.x)) * rampa(gancho - .15, gancho - .03, p.y)), dentro = mistura(rampa(-.045, .045, s * p.x), 1, rampa(gancho - .08, gancho - .20, p.y)), O = suf(-s); return [['raiz', 1 - h], ['coxa' + L, h * dentro], ['coxa' + O, h * (1 - dentro)]]; } });
  }
}
/** Pele da perna até ate. */
function perna(M, m, s, tipo, ate) {
  const ela = tipo === 'ela', L = suf(s), tab = ela ? [[.055, .027, .034, -.006], [.095, .0245, .029, -.006], [.16, .0285, .0325, -.008], [.27, .0405, .045, -.013], [.34, .0435, .0475, -.012], [.43, .0405, .043, -.002], [.485, .0435, .0465, .004], [.55, .0475, .050, .002], [.62, .056, .058, 0], [.80, .068, .080, 0]] : [[.055, .034, .043, -.006], [.095, .031, .036, -.006], [.18, .037, .042, -.010], [.30, .051, .056, -.014], [.37, .053, .057, -.012], [.45, .048, .050, 0], [.505, .051, .055, .006], [.58, .055, .060, .002], [.70, .066, .074, 0], [.80, .072, .086, 0]], n = Math.round((ate - .055) / .05), sec = []; for (let i = 0; i <= n; i++) { const y = mistura(.055, ate, i / n), [a, b, c] = tabela(tab, y); sec.push([y, a, b, c, s * m.coxaX]); }
  M.por(corpo(sec, 11, n, { forma: (p, a, y) => { if (cos(a) > .3) p[2] += .0035 * gauss(y - m.joelho - .004, .018) * gauss(p[0] - s * m.coxaX, .018); } }), matGeral(), p => mescla(m.pele, m.corado, .16 * gauss(p.y - m.joelho, .022) * rampa(0, .03, p.z)), { acab: 'pele', peso: p => (p.y > .30 ? entre('coxa' + L, 'joelho' + L, m.joelho + .045, m.joelho - .045)(p) : entre('joelho' + L, 'pe' + L, .12, .07)(p)) });
}
const pesoSaia = p => {
  const e = rampa(-.055, .055, p.x); if (p.y > .99) { const w = rampa(1.0, 1.07, p.y); return [['raiz', 1 - w], ['coluna', w]]; }
  if (p.y > .56) { const h = rampa(.97, .82, p.y); return [['raiz', 1 - h], ['coxaE', h * e], ['coxaD', h * (1 - e)]]; }
  const j = rampa(.55, .43, p.y) * .92; return [['coxaE', e * (1 - j)], ['coxaD', (1 - e) * (1 - j)], ['joelhoE', e * j], ['joelhoD', (1 - e) * j]];
};

// ---------- calçados ----------
/** Tênis de verdade: solado em duas camadas, biqueira, cabedal que sobe até o tornozelo, língua, cadarço e detalhe lateral. */
function tenis(M, m, s, c, k = 1) {
  const G = matGeral(), cx = s * m.coxaX, op = { acab: 'fosco', peso: 'pe' + suf(s) }, nu = 12, fora = a => { const z = cos(a), x = sin(a), dentro = -s * x > 0; return [cx + x * (.0405 + .0050 * z - (dentro && z < .2 && z > -.7 ? .006 * cos((z + .25) * 3) : 0)) * k + s * .004 * z, .038 + (z > 0 ? z * .100 * (1 - .10 * abs(x) ** 3) : z * .098) * k]; };
  M.por(superficie(nu, 6, (u, v) => { const a = u * 2 * PI, [x, z] = fora(a), j = Math.round(v * 6), [f, y] = [[.01, .001], [.97, .0005], [1.05, .008], [1.045, .0165], [1.05, .0175], [1.03, .0285], [.95, .029]][j], bico = .006 * rampa(.09, .14, z) * k; return [cx + (x - cx) * f, y + bico * (j < 3 ? 1 : .8), .038 + (z - .038) * mistura(1, f, .55)]; }, { fechaU: true }), G, (p, n, i) => (((i / (nu + 1)) | 0) < 3 ? c.sola2 || escurece(c.sola, .72) : c.sola), op);
  M.por(superficie(nu, 7, (u, v) => {
    const a = u * 2 * PI, [x, z] = fora(a), w = v, h = 1 - cos(w * PI / 2), bx = cx + sin(a) * .0300 * k, bz = -.010 + cos(a) * (cos(a) > 0 ? .046 : .042) * k, alto = (.090 + .012 * rampa(-.2, -1, cos(a)) - .010 * rampa(.1, 1, cos(a))) * (k > 1 ? 1.06 : 1); return [mistura(x, bx, h * .96), .026 + (alto - .026) * sin(w * PI / 2) ** (cos(a) > .2 ? 1.15 : .85) + .004 * rampa(.10, .14, z) * (1 - w), mistura(z, bz, h)];
  }, { fechaU: true }), G, (p, n, i) => { const j = (i / (nu + 1)) | 0; return p.z > .100 && p.y < .062 ? c.bico || c.cor : p.z < -.036 && p.y < .066 ? c.detalhe : j >= 7 ? c.detalhe : c.cor; }, op);
  M.por(tubo([[cx, .060, .080], [cx, .077, .055], [cx, .088, .038], [cx, .092, .033]], t => [.0040, .0195 * k], 4, 5), G, escurece(c.cor, .95), op); // língua
  if (c.cadarco) { for (let i = 0; i < 3; i++) { const z = .074 - i * .019, y = .0700 + i * .0118; M.por(tubo([-1, -.4, .4, 1].map(q => V(cx + q * .0215 * k, y - q * q * .0065, z - q * q * .003)), .0024, 4, 3), G, c.cadarco, op); } }
  if (c.faixa) for (const l of LADOS) for (const q of [0, 1]) M.por(tubo([[0, .032, .022], [0, .050, .008], [0, .066, -.008]].map(([, y, z]) => { const r = mistura(.0445, .0345, (y - .03) / .04) * k; return V(cx + l * (r + .0005) + s * .002, y, z - q * .017); }), [.0016, .0044], 2, 4), G, c.faixa, op);
}
function descalco(M, m, s) { // pé no tatame
  const G = matGeral(), cx = s * m.coxaX, op = { acab: 'pele', peso: 'pe' + suf(s) }, nu = 16; M.por(superficie(nu, 8, (u, v) => { const a = u * 2 * PI, z = cos(a), x = sin(a), h = 1 - cos(v * PI / 2), ox = cx + x * (.033 + .008 * z) + s * .003 * z, oz = .032 + (z > 0 ? z * .078 : z * .085); return [mistura(ox, cx + x * .032, h), .004 + .080 * sin(v * PI / 2) ** (z > .2 ? 1.3 : .8), mistura(oz, -.006 + z * .038, h)]; }, { fechaU: true }), G, m.pele, op);
  for (let i = 0; i < 5; i++) { const x = cx + s * (i - 1.7) * .0150, z = .113 - abs(i - .6) * .0060 - i * .0012, r = i ? .0078 - i * .0004 : .0110; M.por(esfera(r, x, r * .95, z, 7, 5, [1, .85, 1.45].map((q, j) => (j === 2 ? q : q))).translate(0, 0, -z * .45 * 0), G, mescla(m.pele, m.corado, .25), op); }
}

/** Tira plana que segue pontos do tronco: pts = [[ângulo, y, folga]...]; a largura corre na superfície. */
function tira(M, tipo, pts, larg, esp, cor, peso, n = 24) {
  const pt = ([a, y, f]) => { const [rx, rz, cz] = raio(tipo, y); const z = cz + cos(a) * (rz + f); return V(sin(a) * (rx + f), y, z + (z > -.01 ? musculo(sin(a) * (rx + f), y, true) : 0)); };
  const curva_ = new THREE.CatmullRomCurve3(pts.map(pt)), foras = new THREE.CatmullRomCurve3(pts.map(([a, y]) => V(sin(a), y > 1.33 ? .75 : .15, cos(a))));
  M.por(superficie(6, n, (u, v) => { const p = curva_.getPoint(v), t = curva_.getTangent(v), f = foras.getPoint(v).normalize(), l = t.clone().cross(f).normalize(), a = u * 2 * PI; return p.addScaledVector(l, sin(a) * larg).addScaledVector(f, cos(a) * esp).toArray(); }, { fechaU: true, rep: [2, 14] }), matTecido(), cor, { peso });
}
// ---------- roupas ----------
const TENIS_ELA = { cor: '#fbf8f3', bico: '#f4ede4', sola: '#f6f0e6', sola2: '#c9a27c', detalhe: '#e3a0a6', cadarco: '#ffffff', faixa: '#e3a0a6' }, TENIS_ELE = { cor: '#f7f7f5', bico: '#ecebe6', sola: '#ffffff', sola2: '#8d8a84', detalhe: '#22345c', cadarco: '#ffffff', faixa: '#22345c' };
function fitaCintura(M, y, cor, extra = .004, material = matTecido(), acab = null) { vestir(M, 'ela', { y0: y - .015, y1: y + .015, folga: extra + .009, cor, material, acab, passos: 2, lados: 24, peso: entre('coluna', 'raiz', 1.08, 1.0) }); }
function laco(M, y, z, cor, k = 1, material = matTecido(), acab = null) { const peso = entre('coluna', 'raiz', 1.08, 1.0); for (const s of LADOS) { M.por(tubo([[s * .003, y, z], [s * .026 * k, y + .019, z + .007], [s * .048 * k, y + .011, z - .002], [s * .044 * k, y - .009, z - .004], [s * .022 * k, y - .011, z + .004], [s * .003, y - .001, z + .002]], t => [.0035, .0045 + .007 * sin(PI * t)], 9, 5), material, cor, { peso, acab }); M.por(tubo([[s * .003, y - .002, z + .004], [s * .014, y - .042, z + .024], [s * .022, y - .092, z + .048]], t => [.0022, .004 + .008 * t], 5, 5), material, cor, { peso, acab }); } M.por(esfera(.0095, 0, y, z + .004, 8, 6, [1, 1.1, .7]), material, cor, { peso, acab }); }
function alcas(M, cor, larg = .0075, material = matTecido(), x = .088) { for (const s of LADOS) M.por(tubo([[s * x, 1.205, .081], [s * (x + .003), 1.250, .066], [s * (x + .005), 1.292, .040], [s * (x + .005), 1.313, -.006], [s * (x + .004), 1.294, -.052], [s * x, 1.248, -.076], [s * (x - .004), 1.190, -.090]], () => [.0030, larg], 10, 4), material, cor, { peso: 'coluna' }); }
const ROUPA_ELA = {
  vestido(M, m, c) { // branco, corpete de alcinha, lacinho, peplum e saia reta
    const T = matTecido(), pw = pesoSaia; pescoco(M, m, 'ela', 1.15); const saia = [[.405, .128, .098, 0], [.400, .137, .108, 0], [.47, .139, .110, .002], [.60, .147, .114, .004], [.74, .158, .119, .002], [.86, .162, .123, -.004], [.95, .143, .112, -.004], [1.02, .112, .087, 0], [1.05, .108, .084, 0]];
    M.por(corpo(saia, 20, 11, { rep: [18, 27], forma: (p, a, y) => { const k = rampa(.95, .5, y) * .0028; p[0] += sin(a * 6) * k * sin(a); p[2] += sin(a * 6) * k * cos(a); } }), T, p => escurece(c, mistura(.93, 1, rampa(.38, .55, p.y))), { peso: pw });
    vestir(M, 'ela', { y0: 1.04, y1: a => 1.222 + (cos(a) > 0 ? .009 * gauss(abs(sin(a) * .15) - .062, .034) - .005 : -.026), folga: .005, cor: c, passos: 7, lados: 24, forma: busto, peso: entre('coluna', 'raiz', 1.07, 1.0) });
    M.por(superficie(36, 3, (u, v) => { const a = u * 2 * PI, t = 1 - v, onda = sin(a * 9) * .013 * t ** 1.4, r = t ** .8; return [sin(a) * (mistura(.110, .192, r) + onda), mistura(1.045, .915, t) + cos(a * 9) * .004 * t + .012 * t * cos(a) ** 2, cos(a) * (mistura(.087, .162, r) + onda)]; }, { fechaU: true, rep: [24, 4] }), T, p => escurece(c, .93 + .07 * rampa(1.04, .94, p.y)), { peso: p => { const w = rampa(1.0, 1.06, p.y), h = rampa(1.0, .90, p.y) * .45, e = rampa(-.06, .06, p.x); return [['raiz', (1 - w) * (1 - h)], ['coluna', w], ['coxaE', (1 - w) * h * e], ['coxaD', (1 - w) * h * (1 - e)]]; } });
    const fita = mescla(c, '#dcc3a2', .35); fitaCintura(M, 1.047, fita); laco(M, 1.047, .097, fita); alcas(M, c); return { braco: null, perna: .60, tenis: TENIS_ELA };
  },
  festa(M, m, c) { // cetim: corpete transpassado, saia godê com pregas e faixa
    const G = matGeral(), op = { material: G, acab: 'pele' }; pescoco(M, m, 'ela', 1.17);
    vestir(M, 'ela', { y0: 1.03, y1: a => 1.262 - .050 * gauss(sin(a) * .15, .042) * (cos(a) > 0 ? 1 : .8), folga: .006, cor: p => escurece(c, .92 + .10 * sin(p.y * 160 + p.x * 60 * Math.sign(p.x))), passos: 11, lados: 30, forma: (p, a, y) => { busto(p); const k = .0016 * sin(y * 190 + abs(p[0]) * 90); p[2] += k * cos(a); p[0] += k * sin(a); }, peso: entre('coluna', 'raiz', 1.07, 1.0), ...op }); alcas(M, c, .0150, G, .092);
    M.por(superficie(55, 7, (u, v) => { const a = u * 2 * PI, t = 1 - v, prega = sin(a * 11) * .017 * t ** 1.2 + sin(a * 5 + 1) * .008 * t, r = t ** .82; return [sin(a) * (mistura(.110, .272, r) + prega), mistura(1.045, .415, t) + .010 * t * cos(a * 11), cos(a) * (mistura(.086, .246, r) + prega)]; }, { fechaU: true }), G, (p, n) => escurece(c, .80 + .22 * sin(Math.atan2(p.x, p.z) * 11) * rampa(1.0, .7, p.y) + .1), { acab: 'pele', peso: pesoSaia });
    fitaCintura(M, 1.047, escurece(c, .72), .004, G, 'couro'); for (const s of LADOS) M.por(tubo([[s * .004, 1.05, -.092], [s * .038, 1.078, -.110], [s * .052, 1.045, -.104], [s * .004, 1.045, -.096]], t => [.004, .005 + .010 * sin(PI * t)], 10, 6), G, escurece(c, .78), { acab: 'couro', peso: 'coluna' });
    return { perna: .60, tenis: { cor: '#e8cfa8', bico: '#e8cfa8', sola: '#d4b483', sola2: '#8a6a43', detalhe: '#d9ba86' } };
  },
  jeans(M, m, c) { // camiseta e calça jeans
    pescoco(M, m, 'ela', 1.24); camiseta(M, 'ela', c, { y0: .955 }); for (const s of LADOS) manga(M, m, s, true, { y0: 1.170, folga: .006, boca: .010, cor: c });
    jeans(M, m, 'ela', '#3f5f8a'); return { braco: 1.19, perna: .11, tenis: TENIS_ELA };
  },
  macacao(M, m, c) { // jardineira sobre camiseta
    const cor = mescla(c, '#4a6d99', new THREE.Color(c).getHSL({}).l > .75 ? .85 : 0), blusa = '#f3ead9', T = matTecido(), costura = '#d8a860'; pescoco(M, m, 'ela', 1.24); camiseta(M, 'ela', blusa, { y0: 1.055, solta: .002 }); for (const s of LADOS) manga(M, m, s, true, { y0: 1.170, folga: .006, boca: .010, cor: blusa });
    calca(M, m, 'ela', { cor: jeansTom(cor), cos: 1.065, barra: .125, folga: .012, joelho: .017, boca: .019, corBarra: mescla(cor, '#ffffff', .22) });
    M.por(superficie(14, 8, (u, v) => { const y = mistura(1.045, 1.205, v), a = mistura(-1, 1, u) * mistura(.98, .62, v), [rx, rz, cz] = raio('ela', y), p = [sin(a) * (rx + .018), y, cz + cos(a) * (rz + .018)]; busto(p); return p; }, { rep: [9, 6] }), T, cor, { peso: 'coluna' });
    M.por(superficie(8, 4, (u, v) => { const y = mistura(1.085, 1.150, v), a = mistura(-.34, .34, u), [rx, rz, cz] = raio('ela', y), p = [sin(a) * (rx + .021), y, cz + cos(a) * (rz + .021)]; busto(p); return p; }, { rep: [4, 3] }), T, escurece(cor, .86), { peso: 'coluna' });
    for (const s of LADOS) { M.por(tubo([[s * .076, 1.190, .097], [s * .086, 1.250, .078], [s * .088, 1.300, .044], [s * .080, 1.322, -.006], [s * .066, 1.300, -.056], [s * .045, 1.220, -.092], [s * .030, 1.120, -.100], [s * .030, 1.055, -.096]], () => [.0035, .0125], 16, 5), T, cor, { peso: 'coluna' }); M.por(esfera(.0085, s * .076, 1.190, .104, 9, 6, [1, 1, .5]), matGeral(), '#e2b25a', { acab: 'ouro', peso: 'coluna' }); M.por(tubo([[s * .058, 1.092, .108], [s * .036, 1.092, .1135], [0, 1.092, .115]], .0012, 4, 4), matGeral(), costura, { acab: 'fosco', peso: 'coluna' }); }
    return { braco: 1.19, perna: .16, tenis: { ...TENIS_ELA, cor: '#f6e9d2', detalhe: '#b5473c', faixa: '#b5473c' } };
  },
  esporte(M, m, c) { // jaqueta de treino com zíper e legging
    const esc = '#23232b', T = matTecido(), listra = new THREE.Color(c).getHSL({}).l > .6 ? '#c2185b' : '#ffffff'; pescoco(M, m, 'ela', 1.29);
    vestir(M, 'ela', { y0: .935, y1: a => 1.348 + .006 * cos(a), folga: y => .011 + .006 * gauss(y - 1.0, .04) - .004 * rampa(1.30, 1.345, y) + .006 * rampa(1.33, 1.35, y), cor: p => (p.y < .957 || p.y > 1.332 ? esc : c), passos: 13, lados: 24, forma: (p, a, y) => { busto(p); dobras(p, a, y, .95, 1.12, .0030, 7); }, peso: pesoTronco('ela') });
    M.por(tubo([.945, 1.0, 1.06, 1.12, 1.18, 1.24, 1.29, 1.335].map(y => { const [, rz, cz] = raio('ela', y); return V(0, y, rz + cz + .0125 + .003 * gauss(y - 1.0, .04)); }), [.0045, .0016], 14, 4), matGeral(), '#dfe3e8', { acab: 'cromo', peso: pesoTronco('ela') });
    for (const s of LADOS) { manga(M, m, s, true, { y0: m.punho + .012, folga: .009, boca: .004, cor: p => (abs(p.z + .008) < .0125 && s * p.x > m.ombroX ? listra : c), barra: esc, altBarra: .022 }); }
    calca(M, m, 'ela', { cor: p => (abs(p.x) > .076 && abs(p.z + .002) < .010 && p.y < .90 ? listra : esc), cos: 1.03, barra: .105, folga: .0025, rep: [16, 30] }); return { braco: .90, perna: .13, tenis: { cor: c, bico: '#ffffff', sola: '#ffffff', sola2: '#c2185b', detalhe: '#c2185b', cadarco: '#ffffff', faixa: '#c2185b' } };
  },
};
ROUPA_ELA.jaquetao = (M, m, c) => { // a jaqueta dele nela: larga, comprida, manga dobrada, por cima do jeans rasgado
  const T = matTecido(), G = matGeral(), esc = escurece(c, .70), pt = pesoTronco('ela'); pescoco(M, m, 'ela', 1.24); camiseta(M, 'ela', '#fbf7f0', { y0: .955 });
  M.por(superficie(26, 14, (u, v) => { const y = mistura(.815, 1.332, v), ab = mistura(.46, .26, v), a = mistura(ab, 2 * PI - ab, u), [rx, rz, cz] = raio('ela', max(y, .87)), g = .026 + .012 * rampa(1.10, .85, y) - .012 * rampa(1.28, 1.332, y), p = [sin(a) * (rx + g), y, cz + cos(a) * (rz + g)]; busto(p); dobras(p, a, y, .84, 1.10, .0052); return p; }, { rep: [18, 17] }), T, p => (p.y < .845 ? esc : escurece(c, mistura(.86, 1.06, rampa(.9, 1.3, p.y)))), { peso: pt });
  for (const s of LADOS) { manga(M, m, s, true, { y0: m.punho + .046, folga: .017, boca: .014, cor: c, barra: escurece(c, 1.25), altBarra: .030 }); M.por(tubo(Array.from({ length: 8 }, (_, i) => { const y = mistura(.825, 1.31, i / 7), a = mistura(.46, .26, i / 7), [rx, rz, cz] = raio('ela', max(y, .87)), p = [s * sin(a) * (rx + .028), y, cz + cos(a) * (rz + .030)]; busto(p); return V(...p); }), [.0048, .0040], 14, 5), G, '#cfd5dc', { acab: 'cromo', peso: pt }); }
  jeans(M, m, 'ela', '#2c3f63'); return { braco: .98, perna: .11, tenis: TENIS_ELA };
};
const jeansTom = cor => p => mescla(cor, '#ffffff', .035 * gauss(p.y - .60, .10) * rampa(.02, .06, p.z) + .05 * sin(p.y * 70 + p.x * 40) * gauss(p.y - .80, .06)).multiplyScalar(mistura(.82, 1, rampa(.05, .30, p.y)));
function jeans(M, m, tipo, cor) {
  const ela = tipo === 'ela', topo = ela ? 1.005 : 1.00; calca(M, m, tipo, { cor: jeansTom(cor), cos: topo, barra: .082, folga: ela ? .004 : .008, joelho: ela ? .004 : .008, boca: ela ? .006 : .010, corBarra: escurece(cor, .7) });
}
function camiseta(M, tipo, cor, { y0, gola = null, solta = .010 }) {
  const ela = tipo === 'ela', topo = ela ? 1.326 : 1.416; vestir(M, tipo, { y0, y1: a => topo - (ela ? .046 : .028) * gauss(sin(a) * .1, .05) * (cos(a) > 0 ? 1 : .15), folga: y => solta + (ela ? .007 : .004) * gauss(y - 1.03, .05) + (ela ? .004 : .010) * rampa(1.0, .93, y) - (solta - .004) * rampa(topo - .06, topo, y), cor: p => escurece(cor, mistura(.88, 1.02, rampa(y0, y0 + .25, p.y)) * (ela ? 1 : relevoCor(p))), passos: ela ? 10 : 14, lados: 22, forma: (p, a, y) => { (ela ? busto : peito)(p); dobras(p, a, y, y0, y0 + .20, .0040); }, peso: pesoTronco(tipo) });
  const pts = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, y = topo - (ela ? .046 : .028) * gauss(sin(a) * .1, .05) * (cos(a) > 0 ? 1 : .15), [rx, rz, cz] = raio(tipo, y); pts.push(V(sin(a) * (rx + .0035), y, cz + cos(a) * (rz + .0035))); } M.por(tubo(pts, [.0048, .0032], 24, 5, { fechado: true }), matTecido(), gola || escurece(cor, .90), { peso: 'coluna' });
}
/** Gola de camisa virada, aberta na frente. */
function gola(M, cor, { abre = .20, alt = 0, bico = .030, folga = 0, aba = .0900, material = matTecido() } = {}) {
  M.por(superficie(28, 5, (u, v) => { const a = mistura(abre, 2 * PI - abre, u), fr = gauss(min(a, 2 * PI - a), .50), r = [[0, .0665, 1.413], [.35, .0680, 1.443], [.55, .0735, 1.441], [1, aba + .006, 1.402]], [rr, y] = tabela(r, v); return [sin(a) * (rr + folga) * 1.02, y + alt - fr * (.016 + bico * v * v), -.012 + cos(a) * ((rr + folga) * .95) + fr * v * .012]; }, { rep: [14, 2] }), material, cor, { peso: 'coluna' });
}
const frenteEle = (y, f) => { const [, rz, cz] = raio('ele', y); return rz + cz + f; };
const ROUPA_ELE = {
  camisa(M, m, c) { // camisa social por dentro da calça de terno, manga comprida, sapato branco
    const T = matTecido(), G = matGeral(), calcaCor = '#23262f'; pescoco(M, m, 'ele', 1.36);
    vestir(M, 'ele', { y0: .955, y1: a => 1.420 - .040 * gauss(sin(a) * .1, .026) * (cos(a) > 0 ? 1 : 0), folga: y => .0075 + .009 * gauss(y - 1.02, .05) - .003 * rampa(1.36, 1.42, y), cor: p => escurece(c, mistura(.88, 1.03, rampa(1.0, 1.35, p.y)) * relevoCor(p)), passos: 15, lados: 24, rep: [21, 17], forma: (p, a, y) => { peito(p); dobras(p, a, y, .96, 1.18, .0042); }, peso: pesoTronco('ele') }); gola(M, c, { abre: .30, bico: .034 });
    M.por(tubo([1.372, 1.32, 1.25, 1.18, 1.11, 1.04, .985].map(y => V(0, y, frenteEle(y, .0100))), () => [.0018, .0135], 10, 5), T, escurece(c, .93), { peso: pesoTronco('ele') }); for (const y of [1.315, 1.245, 1.175, 1.105, 1.035]) M.por(esfera(.0044, 0, y, frenteEle(y, .0125), 7, 4, [1, 1, .5]), G, '#e7e2d6', { acab: 'couro', peso: pesoTronco('ele') });
    for (const s of LADOS) manga(M, m, s, false, { y0: m.punho + .010, folga: .0085, boca: .0070, cor: c, barra: escurece(c, .95), altBarra: .034 });
    calca(M, m, 'ele', { cor: calcaCor, cos: 1.000, folga: .009, joelho: .010, boca: .010 }); const pc = entre('coluna', 'raiz', 1.08, .99);
    vestir(M, 'ele', { y0: .968, y1: 1.000, folga: .0185, cor: '#15120f', material: G, acab: 'couro', passos: 2, lados: 24, peso: pc }); M.por(caixinha(.040, .030, .006, 0, .984, frenteEle(.984, .021)), G, '#cfd3d8', { acab: 'cromo', peso: pc });
    return { braco: .87, tenis: { cor: '#f5f4f0', bico: '#eceae4', sola: '#ffffff', sola2: '#b9b6ae', detalhe: '#e2dfd7', cadarco: '#ffffff' } };
  },
  polo(M, m, c) {
    const T = matTecido(), branco = '#f7f4ee'; pescoco(M, m, 'ele', 1.38); vestir(M, 'ele', { y0: .905, y1: a => 1.420 - .026 * gauss(sin(a) * .1, .022) * (cos(a) > 0 ? 1 : 0), folga: y => .0065 + .006 * gauss(y - 1.0, .05) + .009 * rampa(1.0, .93, y) - .003 * rampa(1.36, 1.42, y), cor: p => escurece(c, mistura(.85, 1.06, rampa(1.0, 1.35, p.y)) * relevoCor(p)), passos: 15, lados: 24, rep: [21, 17], forma: (p, a, y) => { peito(p); dobras(p, a, y, .95, 1.14, .0034); }, peso: pesoTronco('ele') }); gola(M, branco);
    M.por(tubo([1.382, 1.35, 1.31, 1.27].map(y => V(0, y, frenteEle(y, .0085))), () => [.0022, .0125], 6, 6), T, escurece(c, .90), { peso: 'coluna' }); for (const y of [1.352, 1.312]) M.por(esfera(.0050, 0, y, frenteEle(y, .0115), 8, 5, [1, 1, .5]), matGeral(), branco, { acab: 'couro', peso: 'coluna' });
    for (const s of LADOS) manga(M, m, s, false, { y0: 1.170, folga: .006, boca: .012, cor: c, barra: branco }); calca(M, m, 'ele', { cor: '#c9a980', cos: .985, folga: .007, joelho: .009, boca: .010 }); return { braco: 1.20, tenis: TENIS_ELE };
  },
  terno(M, m, c) {
    const T = matTecido(), camisa = '#fbfaf6', G = matGeral(); pescoco(M, m, 'ele', 1.40); vestir(M, 'ele', { y0: 1.09, y1: 1.424, folga: .003, cor: camisa, passos: 6, lados: 18, forma: peito, peso: pesoTronco('ele') }); gola(M, camisa, { abre: .16, bico: .030, folga: -.003, aba: .0765 });
    const v = a => 1.415 - .285 * gauss(min(a, 2 * PI - a), .30); vestir(M, 'ele', { y0: a => .820 + .035 * gauss(min(a, 2 * PI - a), .16), y1: v, folga: y => .0150 + .010 * rampa(.98, .84, y) - .005 * rampa(1.36, 1.42, y), cor: p => escurece(c, mistura(.86, 1.05, rampa(.9, 1.35, p.y))), passos: 12, lados: 28, forma: (p, a, y) => { peito(p); if (y < 1.12 && cos(a) > .8) p[2] += .003 * (p[0] > 0 ? 1 : 0); }, peso: pesoTronco('ele') });
    for (const s of LADOS) { // lapelas, bolsos
      const L = (k, w) => { const y = mistura(1.402, 1.135, k), ang = max(.02, .30 * sqrt(max(0, -2 * Math.log(min(1, (1.415 - y) / .285)))) - .035), larg = w * mistura(.30, .20, k) * sin(PI * mistura(.22, 1, k)) ** .6 * 1.05, a = ang + larg, [rx, rz, cz] = raio('ele', y + (w ? -.004 : 0)); const x = s * sin(a) * (rx + .0195 + w * .001); return [x, y, cz + cos(a) * (rz + .0195 + w * .002) + (y < 1.40 ? .001 : 0) + musculo(x, y, true)]; };
      M.por(superficie(4, 12, (u, k) => L(k, s > 0 ? u : 1 - u), { rep: [2, 8] }), T, escurece(c, 1.18), { peso: 'coluna' }); M.por(caixinha(.058, .012, .006, s * .108, .945, frenteEle(.945, .023) - .028, s * .62), T, escurece(c, .82), { peso: pesoTronco('ele') });
      manga(M, m, s, false, { y0: m.punho + .018, folga: .0105, boca: .0085, cor: c }); manga(M, m, s, false, { y0: m.punho + .004, folga: .004, boca: .0045, cor: camisa, y1: m.punho + .06 });
    }
    M.por(superficie(18, 3, (u, k) => { const a = mistura(.80, 2 * PI - .80, u), rr = [.092, .096, .109, .120][Math.round(k * 3)], y = [1.408, 1.432, 1.426, 1.392][Math.round(k * 3)]; return [sin(a) * rr * 1.03, y - .012 * gauss(min(a, 2 * PI - a) - .8, .4), -.013 + cos(a) * rr]; }, { rep: [10, 2] }), T, escurece(c, 1.12), { peso: 'coluna' });
    M.por(tubo([1.385, 1.33, 1.27, 1.20, 1.14].map(y => V(0, y, frenteEle(y, .0078))), () => [.0125, .0016], 6, 4), T, escurece(camisa, .94), { peso: 'coluna' }); for (const y of [1.36, 1.30, 1.24, 1.18]) M.por(esfera(.0042, 0, y, frenteEle(y, .0098), 6, 4, [1, 1, .5]), G, '#e4ded2', { acab: 'couro', peso: 'coluna' });
    for (const y of [1.128, 1.050]) M.por(esfera(.0085, .010, y, frenteEle(y, .0185), 10, 6, [1, 1, .45]), G, '#14141a', { acab: 'couro', peso: pesoTronco('ele') }); M.por(caixinha(.030, .012, .003, .092, 1.262, frenteEle(1.262, .0265 + musculo(.092, 1.262, true)) - .012, .36), T, camisa, { peso: 'coluna' });
    calca(M, m, 'ele', { cor: escurece(c, .95), cos: .985, folga: .008, joelho: .009, boca: .010 }); return { braco: .87, tenis: { cor: '#2b1a12', bico: '#332016', sola: '#1c120c', sola2: '#120b08', detalhe: '#2b1a12', cadarco: '#1a100b' } };
  },
  jaqueta(M, m, c) { // jaqueta azul aberta por cima da camiseta branca, jeans, e os óculos escuros na testa
    const T = matTecido(), G = matGeral(), esc = escurece(c, .72), pt = pesoTronco('ele'); pescoco(M, m, 'ele', 1.36); camiseta(M, 'ele', '#f7f4ee', { y0: .93, solta: .004 });
    M.por(superficie(26, 13, (u, v) => { const y = mistura(.905, 1.414, v), ab = mistura(.40, .20, v), a = mistura(ab, 2 * PI - ab, u), [rx, rz, cz] = raio('ele', y), g = .019 + .007 * gauss(y - 1.0, .06) - .008 * rampa(1.37, 1.414, y), p = [sin(a) * (rx + g), y, cz + cos(a) * (rz + g)]; peito(p); dobras(p, a, y, .93, 1.16, .0040); return p; }, { rep: [21, 17] }), T, (p, n) => (p.y < .935 ? esc : escurece(c, mistura(.86, 1.06, rampa(.95, 1.35, p.y)) * relevoCor(p))), { peso: pt });
    for (const s of LADOS) { M.por(tubo(Array.from({ length: 9 }, (_, i) => { const y = mistura(.915, 1.395, i / 8), a = mistura(.40, .20, i / 8), [rx, rz, cz] = raio('ele', y); return V(s * sin(a) * (rx + .021), y, cz + cos(a) * (rz + .022) + (y > 1.12 ? .012 : 0)); }), [.0052, .0042], 16, 5), G, '#cfd5dc', { acab: 'cromo', peso: pt }); manga(M, m, s, false, { y0: m.punho + .010, folga: .0125, boca: .0070, cor: c, barra: esc, altBarra: .028 }); }
    gola(M, c, { abre: .34, bico: .020, folga: .004, aba: .0860 }); jeans(M, m, 'ele', '#33507a');
    { const y = m.cab.y + .078, z = .094; for (const s of LADOS) { M.por(esfera(1, 0, 0, 0, 14, 8, [.034, .023, .010]).rotateX(-.62).translate(s * .036, y, z), G, '#101018', { acab: 'brilho', peso: 'cabeca' }); M.por(tubo([[s * .066, y, z - .008], [s * .092, y - .014, z - .055], [s * .098, y - .036, z - .115]], .0028, 8, 5), G, '#15151c', { acab: 'brilho', peso: 'cabeca' }); } M.por(tubo([[-.010, y + .004, z + .006], [.010, y + .004, z + .006]], .0030, 3, 5), G, '#c9a24a', { acab: 'ouro', peso: 'cabeca' }); }
    return { braco: .87, tenis: TENIS_ELE };
  },
  bermuda(M, m, c) { pescoco(M, m, 'ele', 1.36); camiseta(M, 'ele', c, { y0: .895 }); for (const s of LADOS) manga(M, m, s, false, { y0: 1.155, folga: .007, boca: .014, cor: c }); calca(M, m, 'ele', { cor: p => escurece('#5b6b4a', mistura(.90, 1.04, rampa(.5, .8, p.y))), cos: .985, barra: .520, folga: .011, joelho: .020, boca: .020, passos: 13, corBarra: escurece('#5b6b4a', .8) }); return { braco: 1.19, perna: .58, tenis: TENIS_ELE }; },
  linho(M, m, c) { // camisa de linho aberta por cima da camiseta
    const cam = new THREE.Color(c).getHSL({}).l > .8 ? '#26282e' : '#f7f4ee', T = matTecido(); pescoco(M, m, 'ele', 1.36); camiseta(M, 'ele', cam, { y0: .925, solta: .006 });
    const ab = (y) => .24 + .16 * rampa(1.30, .95, y); vestir(M, 'ele', { a0: .0001, y0: a => .862 + .022 * gauss(sin(a), .3), y1: 1.418, folga: y => .0165 + .022 * rampa(1.03, .90, y) - .008 * rampa(1.36, 1.42, y), cor: p => escurece(c, mistura(.88, 1.03, rampa(.9, 1.3, p.y))), passos: 11, lados: 26, forma: (p, a, y) => { const A = min(a, 2 * PI - a), novo = A + ab(y) * (1 - A / PI) ** 1.5, s = a < PI ? 1 : -1, [rx, rz, cz] = raio('ele', y), f = hypot(p[0] / (sin(a) || 1), 0) - rx || .016, g = .0165 + .022 * rampa(1.03, .90, y) - .008 * rampa(1.36, 1.42, y); p[0] = s * sin(novo) * (rx + g); p[2] = cz + cos(novo) * (rz + g) + .006 * gauss(A, .12); peito(p); dobras(p, a, y, .9, 1.2, .0045, 6); }, peso: pesoTronco('ele') });
    gola(M, escurece(c, 1.02), { abre: .42, bico: .040, folga: .004 }); for (const s of LADOS) { manga(M, m, s, false, { y0: 1.075, folga: .010, boca: .016, cor: c, barra: escurece(c, .92), altBarra: .030 }); for (const y of [1.33, 1.24, 1.15, 1.06, .97]) { const a = ab(y) + .05, [rx, rz, cz] = raio('ele', y), g = .020 + .022 * rampa(1.03, .90, y); if (s > 0) M.por(esfera(.0045, sin(a) * (rx + g), y, cz + cos(a) * (rz + g) + .006, 6, 4, [1, 1, .6]), matGeral(), '#efe3cc', { acab: 'couro', peso: pesoTronco('ele') }); } }
    calca(M, m, 'ele', { cor: '#3d4654', cos: .985, folga: .007, joelho: .009, boca: .010 }); return { braco: 1.11, tenis: TENIS_ELE };
  },
  quimono(M, m, c) { // branco, gola grossa cruzada, calça larga; a cor escolhida é a da faixa
    const br = '#f6f4ee', T = matTecido(), pw = pesoTronco('ele'); pescoco(M, m, 'ele', 1.20); const V_ = a => 1.418 - .205 * gauss(min(a, 2 * PI - a), .30);
    vestir(M, 'ele', { y0: a => .745 + .014 * sin(a * 3), y1: V_, folga: y => .014 + .026 * rampa(1.0, .76, y) - .006 * rampa(1.36, 1.42, y) - .006 * gauss(y - 1.03, .025), cor: p => escurece(br, mistura(.86, .97, rampa(.76, 1.2, p.y)) * (1 - .34 * gauss(p.y - 1.000, .012) - .22 * gauss(p.y - 1.062, .009))), passos: 11, lados: 24, rep: [30, 26], forma: (p, a, y) => { peito(p); dobras(p, a, y, .8, 1.25, .0050, 7); }, peso: p => { if (p.y > .99) return entre('coluna', 'raiz', 1.10, .99)(p); const h = rampa(.99, .82, p.y) * .85, e = rampa(-.07, .07, p.x); return [['raiz', 1 - h], ['coxaE', h * e], ['coxaD', h * (1 - e)]]; } });
    for (const s of LADOS) { const g = y => .0215 + .026 * rampa(1.0, .76, y) - .010 * rampa(1.33, 1.41, y); tira(M, 'ele', [[PI, 1.422], [2.3, 1.421], [1.5, 1.414], [.95, 1.388], [.62, 1.330], [.38, 1.255], [.08, 1.170], [-.24, 1.085], [-.46, 1.010], [-.50, .930], [-.50, .850], [-.50, .765]].map(([a, y]) => [s * a, y, g(y) + (s < 0 && a < .2 ? .005 : 0)]), .0190, .0055, escurece(br, s > 0 ? .95 : 1), pw);
      manga(M, m, s, false, { y0: m.punho + .055, folga: .017, boca: .030, cor: br }); }
    const pf = entre('coluna', 'raiz', 1.10, .99), z = frenteEle(1.03, .036), costura = mescla(c, '#4a443c', .72), dobra = mescla(c, '#4a443c', .38); // faixa: duas voltas, nó cruzado e pontas com ponteira preta
    vestir(M, 'ele', { y0: 1.006, y1: 1.040, folga: .024, cor: dobra, passos: 2, lados: 24, peso: pf }); vestir(M, 'ele', { y0: 1.016, y1: 1.056, folga: .029, cor: p => (abs(p.y - 1.036) < .004 ? costura : c), passos: 6, lados: 24, peso: pf });
    M.por(tubo([[-.026, 1.050, z - .004], [-.010, 1.040, z + .010], [.010, 1.030, z + .012], [.026, 1.018, z - .002]], t => [.0085, .0170], 6, 7), T, c, { peso: pf }); M.por(tubo([[.024, 1.052, z - .006], [.008, 1.040, z + .003], [-.012, 1.024, z + .004], [-.026, 1.012, z - .004]], t => [.0070, .0160], 5, 6), T, dobra, { peso: pf });
    for (const s of LADOS) { const pts = [[s * .010, 1.022, z + .006], [s * .040, .980, z + .018], [s * .060, .920, z + .024], [s * .068, .850, z + .026], [s * .070, .800, z + .026]];
      M.por(tubo(pts, () => [.0040, .0185], 8, 6), T, s > 0 ? c : escurece(c, .93), { peso: pw }); M.por(tubo(pts.map(([x, y, q]) => [x, y, q + .0036]), () => [.0012, .0022], 8, 3), T, costura, { peso: pw }); M.por(tubo([[s * .0665, .862, z + .0262], [s * .0702, .796, z + .0268]], () => [.0052, .0195], 2, 6), T, '#17171b', { peso: pw }); }
    calca(M, m, 'ele', { cor: escurece(br, .97), cos: .985, barra: .130, folga: .012, joelho: .024, boca: .034 }); return { braco: .95, perna: .20 };
  },
};
const caixinha = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z);

export function vesteEla(M, m, v) {
  const c = v.corRoupa || PADRAO_ROUPA[v.roupa] || '#fbf7f0', r = ROUPA_ELA[v.roupa](M, m, c), G = matGeral();
  for (const s of LADOS) { braco(M, m, s, true, r.braco ?? undefined); mao(M, m, s, true); perna(M, m, s, 'ela', r.perna); tenis(M, m, s, r.tenis, .92); }
  const alto = v.roupa === 'esporte' ? .012 : 0; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, y = 1.336 + alto * 2 - .024 * (.5 + .5 * cos(a)) ** 1.5, [rx, rz, cz] = raio('ela', y); M.por(esfera(.0064, sin(a) * (rx + .003 + alto), y + .004, cz + cos(a) * (rz + .003 + alto), 6, 3), G, '#fbf3ea', { acab: 'brilho', peso: 'coluna' }); }
}
export const PADRAO_ROUPA = { vestido: '#fbf7f0', jaqueta: '#1f4a9c', jaquetao: '#1f4a9c', festa: '#7a1433', jeans: '#fbf7f0', macacao: '#4a6d99', esporte: '#e9a3b4', camisa: '#fbfaf6', polo: '#1f3158', terno: '#1d2a4a', bermuda: '#e8e4da', linho: '#a9c3cf', quimono: '#fffdf6' };
export function vesteEle(M, m, v) {
  const c = v.corRoupa || PADRAO_ROUPA[v.roupa] || '#1f3158', r = ROUPA_ELE[v.roupa](M, m, c); for (const s of LADOS) { braco(M, m, s, false, r.braco); mao(M, m, s, false); if (r.perna) perna(M, m, s, 'ele', r.perna); if (r.tenis) tenis(M, m, s, r.tenis, 1.10); else descalco(M, m, s); }
  relogio(M, m, v.roupa === 'terno' ? .006 : v.roupa === 'quimono' ? 0 : 0);
}
function relogio(M, m, sai) { // pulso esquerdo: pulseira de couro, caixa de aço, mostrador azul
  const G = matGeral(), x = m.ombroX + sai, y = m.punho + (sai ? .006 : .026), op = { peso: 'cotoveloE' }, g = sai;
  M.por(corpo([[y - .009, .0215 + g, .0270 + g], [y - .009, .0246 + g, .0305 + g], [y + .009, .0250 + g, .0310 + g], [y + .009, .0218 + g, .0275 + g]].map(q => [...q, -.008, m.ombroX]), 16, 4), G, '#4a2b1b', { acab: 'couro', ...op });
  const disco = (r, h, s) => new THREE.CylinderGeometry(r, r, h, 20).rotateZ(-PI / 2).translate(x + .0245 + s, y, -.008); M.por(disco(.0190, .008, .002), G, '#dfe3e8', { acab: 'cromo', ...op }); M.por(disco(.0158, .002, .0068), G, '#14233f', { acab: 'brilho', ...op }); M.por(disco(.0030, .006, .002).translate(0, 0, .0195), G, '#dfe3e8', { acab: 'cromo', ...op });
  M.por(new THREE.BoxGeometry(.001, .010, .0015).translate(x + .0326, y + .0042, -.008), G, '#ffffff', { acab: 'fosco', ...op }); M.por(new THREE.BoxGeometry(.001, .0015, .0085).translate(x + .0326, y, -.0045), G, '#ffffff', { acab: 'fosco', ...op }); for (let i = 0; i < 4; i++) M.por(new THREE.BoxGeometry(.001, .0030, .0012).translate(0, .0125, 0).rotateX(i * PI / 2).translate(x + .0326, y, -.008), G, '#e8edf5', { acab: 'fosco', ...op });
}
