// A passada do Gabriel: andar solto, corrida e sprint de velocista. O caminho do pé é que manda: apoiado, ele recua exatamente na
// velocidade do corpo (não patina), rola do calcanhar pra ponta, e a perna é resolvida por cima disso. Nada aqui cria objeto por quadro.
import { THREE, PI, sin, cos, abs, max, min, hypot, exp, mistura, lim, rampa, LADOS, suf } from './base.js';

const V2 = 2 * PI, SOLA = [.055, .125]; // do tornozelo até o calcanhar e até a ponta que rola
// pé no ar, em 1/4, 2/4 e 3/4 do voo: z (em passadas), altura do tornozelo, inclinação (ponta pra baixo = +)
const VOO = { anda: [[-.30, .08, .40], [.185, .150, .125], [.80, .30, -.16]], corre: [[-.62, -.10, .46], [.50, .50, .30], [1.65, 1.05, .10]], voa: [[-.56, .02, .50], [.66, .62, .46], [1.75, 1.0, .10]] };
//        toque do pé, saída, começo da rolagem, centro do apoio, altura do quadril
const PE_ = { anda: [-.32, .72, .50, -.025, .902], corre: [-.05, .95, .36, -.11, .885], voa: [.08, 1.05, .22, -.14, .880] };
const LADO = [1, -1], COXA = ['coxaE', 'coxaD'], JOELHO = ['joelhoE', 'joelhoD'], PE = ['peE', 'peD'], OMBRO = ['ombroE', 'ombroD'], COTOVELO = ['cotoveloE', 'cotoveloD'], MAO = ['maoE', 'maoD'], DEDOS = ['dedosE', 'dedosD'], PONTAS = ['pontasE', 'pontasD'];

export function criarPassada(m, o, alvo) {
  const por = (n, x, y, z) => { const a = alvo[n]; a[0] = x; a[1] = y; a[2] = z; };
  const L1 = m.quadril - .01 - m.joelho, L2 = m.joelho - m.tornozelo, ALC = (L1 + L2) * .9975, h = m.tornozelo;
  const qr = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), F = new Float64Array(6), K = new Float64Array(5);
  let fase = 0, corre = 0, voa = 0, w = 0, velA = 0, ace = 0, inc = 0, incV = 0, freia = 0, lado = 1, rumo = null, curva = 0, punho = 0, zE = 0, zD = 0;
  const est = { altura: m.quadril, x: 0, z: 0, solto: 0, soltoB: 0 };
  let wa = 1, wc = 0, wv = 0; const tri = (a, b, c) => a * wa + b * wc + c * wv;
  const rola = (q, i) => { const t0 = tri(PE_.anda[0], PE_.corre[0], PE_.voa[0]), t1 = tri(PE_.anda[1], PE_.corre[1], PE_.voa[1]), r = tri(PE_.anda[2], PE_.corre[2], PE_.voa[2]), k = max(0, (q - r) / (1 - r)); return t0 * (1 - rampa(0, .22, q)) + t1 * k * k * (1.6 - .6 * k); };
  const alturaPe = p => (p < 0 ? h * cos(p) - SOLA[0] * sin(p) : h * cos(p) + SOLA[1] * sin(p)), avanco = p => (p < 0 ? -SOLA[0] + h * sin(p) + SOLA[0] * cos(p) : SOLA[1] + h * sin(p) - SOLA[1] * cos(p));
  const curvaK = (u, m0, m1) => { const x = min(3.9999, u * 4), i = x | 0, k = x - i, a = K[i], b = K[i + 1], ma = i ? (b - K[i - 1]) / 2 : m0, mb = i < 3 ? (K[i + 2] - a) / 2 : m1, k2 = k * k, k3 = k2 * k; return a * (2 * k3 - 3 * k2 + 1) + ma * (k3 - 2 * k2 + k) + b * (3 * k2 - 2 * k3) + mb * (k3 - k2); };
  /** Fora da passada (sentado, dançando...): esquece aceleração e curva, e abre a mão. */
  function fora(dt, vel) { velA = vel; rumo = null; ace = inc = incV = freia = curva = w = 0; est.solto = est.soltoB = 0; est.x = 0; if (punho) { punho = punho < .01 ? 0 : punho * exp(-dt * 10); dedos(punho); } }
  function dedos(k) { for (let i = 0; i < 2; i++) { o[DEDOS[i]].rotation.z = -LADO[i] * k; o[PONTAS[i]].rotation.z = -LADO[i] * k * 1.12; } }

  function passo(dt, vel, t, grupo, livre) {
    const sv = k => 1 - exp(-dt * k);
    // o que o corpo está sentindo: aceleração, freada e curva
    if (dt > .004) {
      const a = lim((vel - velA) / dt, -45, 45); velA = vel; ace += (a - ace) * sv(abs(a) > abs(ace) || a * ace < 0 ? 26 : 5.5);
      const r = grupo.rotation.y, g = rumo === null ? 0 : lim(Math.atan2(sin(r - rumo), cos(r - rumo)) / dt, -5, 5); rumo = r; const teto = mistura(.25, .33, voa); curva += (lim(Math.atan(vel * g / 9.8) * .62, -teto, teto) * rampa(1.5, 4, vel) - curva) * sv(7);
      const f = rampa(-5, -16, a) * (1 - rampa(2.5, 6, vel)); if (f > .3 && freia < .15) lado = zE >= zD ? 1 : -1; freia += (f - freia) * sv(f > freia ? 30 : ace > 3 ? 14 : 2.6);
      const passos = 2; for (let i = 0; i < passos; i++) { const d = dt / passos; incV += ((lim(ace * .0125, -.40, .36) - inc) * 170 - incV * 19) * d; inc += incV * d; }
    }
    corre += (rampa(2.7, 4.2, vel) - corre) * sv(9); voa += (rampa(9, 19, vel) - voa) * sv(7); w += (rampa(.04, .8, vel) * (1 - .92 * freia) - w) * sv(18);
    wv = voa; wc = corre * (1 - voa); wa = 1 - wv - wc;
    const S = tri(min(.72 + .05 * max(0, vel - 1.4), .30 + .30 * vel, .82), lim(.76 + .02 * (vel - 4.6), .7, .84), .90), D = tri(lim(0.57 - .08 * (vel - 1.4), .43, .60), lim(.29 - .024 * (vel - 4.6), .20, .34), .108);
    if (w < .03) fase = D - .5; fase += dt * vel * D / S; fase -= Math.floor(fase);
    const cs = cos(V2 * fase), ap = cos(V2 * (fase - D / 2)), duplo = cos(2 * V2 * (fase - D / 2)), par = 1 - w, sw0 = sin(t * .62), sw = sw0 / Math.sqrt(.12 + sw0 * sw0), resp = sin(t * 1.75);

    // tronco: quadril e ombro em sentidos opostos, inclinação da corrida, da arrancada, da freada e da curva
    const dorso = tri(.035, .20, .50) * w, inclina = dorso + inc, giraQ = -cs * tri(.13, .17, .20) * w, cai = ap * tri(.055, .045, .04) * w + sw * .078 * par;
    const rx = inclina * .50 - .02 * par, ry = giraQ + sw * -.04 * par, rz = cai - curva * .85, cx = inclina * .48 + .012 + .014 * resp * par + duplo * .02 * wc * w, cy = -giraQ * tri(2.0, 2.1, 2.3) + sw * .05 * par, cz = -cai * 1.25 - curva * .12;
    por('raiz', rx, ry, rz); por('coluna', cx, cy, cz);
    por('cabeca', -(rx + cx) * .86 - .015 + sin(t * .8) * .018 * par, -(ry + cy) * .92 + lim(curva * .7, -.3, .3) + sin(t * .43) * .16 * par, -(rz + cz) * .85 + sin(t * .6) * .02 * par);
    est.x = ap * tri(.026, .012, .008) * w + sw * .050 * par + curva * .45; est.z = inc * .20 - .02 * freia; let alt = mistura(.931 + .002 * resp, tri(PE_.anda[4], PE_.corre[4], PE_.voa[4]) + duplo * tri(.018, -.040, -.036), w) - .075 * freia + .01;

    // pés: onde cada um está agora
    const r0 = rola(0), r1 = rola(1), zc = tri(PE_.anda[3], PE_.corre[3], PE_.voa[3]), z0 = zc - S / 2 + avanco(r1), z1 = zc + S / 2 + avanco(r0), y0 = alturaPe(r1), y1 = alturaPe(r0), sai = -min(S * (1 - D) / D / 4, tri(.16, .30, .34));
    qr.setFromEuler(eu.set(rx, ry, rz)); const e = K;
    for (let i = 0; i < 2; i++) {
      const s = LADO[i], ph = (fase + i * .5) % 1; let z, y, p;
      if (ph < D) { const q = ph / D; p = rola(q); z = zc + S * (.5 - q) + avanco(p); y = alturaPe(p); }
      else {
        const q = (ph - D) / (1 - D), A = VOO.anda, C = VOO.corre, W = VOO.voa;
        e[0] = z0; e[4] = z1; for (let j = 0; j < 3; j++) e[j + 1] = S * tri(A[0][j], C[0][j], W[0][j]); z = curvaK(q, sai, sai * .55);
        e[0] = y0; e[4] = y1; for (let j = 0; j < 3; j++) e[j + 1] = tri(A[1][j], C[1][j], W[1][j]); y = curvaK(q, (e[1] - e[0]) * 1.1, (e[4] - e[3]) * .7);
        e[0] = r1; e[4] = r0; for (let j = 0; j < 3; j++) e[j + 1] = tri(A[2][j], C[2][j], W[2][j]); p = curvaK(q, e[1] - e[0], (e[4] - e[3]) * .8);
      }
      if (i) zD = z; else zE = z;
      const zp = (s > 0 ? -.015 : .045) + (s === lado ? .40 : -.17) * freia, pp = s === lado ? -.16 * freia : .30 * freia;
      F[i] = mistura(s * .118, s * tri(.072, .042, .034), w) - curva * .45; F[i + 2] = mistura(alturaPe(pp) + .05 * freia * (1 - freia) * (s === lado ? 1 : 0), y, w); F[i + 4] = mistura(zp, z, w); K[0] = 0; if (i) punhoPe2 = mistura(pp, p, w); else punhoPe1 = mistura(pp, p, w);
    }
    // quadril: nunca mais alto do que as pernas alcançam
    const lad = m.coxaX * cos(ry), dz = -m.coxaX * sin(ry), dy = m.coxaX * sin(rz);
    for (let i = 0; i < 2; i++) { const s = LADO[i], a = F[i] - est.x - s * lad, c = F[i + 4] - est.z - s * dz, u = (fase + i * .5) % 1, teto = (u > D ? .06 * w * sin(PI * (u - D) / (1 - D)) : 0) + F[i + 2] + Math.sqrt(max(.04, ALC * ALC - a * a - c * c)) + .01 - s * dy, k = max(0, .016 - abs(alt - teto)) / .016; alt = min(alt, teto) - k * k * .004; }
    est.altura = alt;
    for (let i = 0; i < 2; i++) {
      const s = LADO[i], a = F[i] - est.x - s * lad, b = alt - .01 + s * dy - F[i + 2], c = F[i + 4] - est.z - s * dz, v = hypot(a, b), d = lim(hypot(v, c), .19, ALC);
      const dobra = PI - Math.acos(lim((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), coxa = Math.atan2(c, v) + Math.acos(lim((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), rolo = Math.atan2(a, b), pp = i ? punhoPe2 : punhoPe1;
      qa.copy(qr).invert().multiply(qb.setFromAxisAngle(Z, rolo)).multiply(qb.setFromAxisAngle(X, -coxa)); eu.setFromQuaternion(qa); por(COXA[i], eu.x, eu.y, eu.z); por(JOELHO[i], dobra, 0, 0); por(PE[i], lim(pp + coxa - dobra, -1.0, 1.15), s * mistura(.20, .07, w), -rolo * .7);

      // braços: o ombro puxa, o cotovelo chega depois e a mão por último
      const u = V2 * ((fase + i * .5) % 1 - .03), fr = -cos(u), fe = -cos(u - tri(.75, .35, .25)), fm = -cos(u - 1.3), fp = max(0, fr), tz = max(0, -fr), solta = freia * par, amp = min(1, .55 + vel * .2);
      const ox = tri(-(.05 + .40 * amp * fr), .16 - .72 * fr, .14 - 1.12 * fr), oy = -s * tri(.06 * fp, .34 * fp, .38 * fp), oz = s * tri(.105 + .02 * tz, .22 + .16 * tz, .27 + .20 * tz), cv = -tri(.27 + .17 * (1 + fe), 1.66 + .26 * fe, 1.72 + .42 * fe);
      por(OMBRO[i], mistura(.03 + .012 * resp + s * sw * .02, ox, w) - inc * .35 * (1 - corre) - .30 * solta, mistura(-s * .12, oy, w), mistura(s * (.125 + .008 * resp), oz, w) + s * .32 * solta - rz * .3 * par);
      por(COTOVELO[i], mistura(-.24, cv, w) - .35 * solta, 0, s * mistura(-.03, tri(-.04, -.10, -.10), w)); por(MAO[i], mistura(-.04, tri(-.10 * fm - .03, -.06, -.04), w), mistura(-s * .15, tri(-s * .15, 0, 0), w), -s * mistura(.06, tri(.06, .08, .04), w));
    }
    punho += (mistura(.36, tri(.44, 1.32, 1.42), w) - punho) * sv(9); dedos(punho);
    est.solto += (1 - est.solto) * sv(10); if (est.solto > .995) est.solto = 1; if (livre) { est.soltoB += (1 - est.soltoB) * sv(10); if (est.soltoB > .995) est.soltoB = 1; } else est.soltoB = 0;
    return est;
  }
  let punhoPe1 = 0, punhoPe2 = 0;
  return { passo, fora, est };
}
