// Marina e Gabriel: medidas, esqueleto, catálogo de visual e animação procedural.
import { THREE, PI, sin, cos, abs, max, min, hypot, exp, V, mistura, lim, rampa, LADOS, suf, Montador, Esqueleto } from './base.js';
import { TRACOS, centroOlho, naPele, pecasRosto, matRosto, geoRosto } from './rosto.js';
import { cabeloEla, cabeloEle } from './cabelo.js';
import { vesteEla, vesteEle } from './roupas.js';
import { alcanca } from './ik.js';
import { vesteLeve } from './leve.js';
import { criarPassada } from './passada.js';

const MEDIDAS = {
  ela: { quadril: .90, coxaX: .076, joelho: .485, tornozelo: .085, cintura: 1.05, ombroX: .146, ombroY: 1.278, cotovelo: 1.045, punho: .825, pescoco: 1.355, cab: { y: 1.513 }, pele: TRACOS.ela.pele, corado: TRACOS.ela.corado },
  ele: { quadril: .93, coxaX: .088, joelho: .505, tornozelo: .090, cintura: 1.07, ombroX: .190, ombroY: 1.328, cotovelo: 1.085, punho: .845, pescoco: 1.415, cab: { y: 1.578 }, pele: TRACOS.ele.pele, corado: TRACOS.ele.corado },
};
const i = (id, nome) => ({ id, nome });
const CORES_CABELO = [i('#3a2016', 'Castanho'), i('#6b3f22', 'Castanho médio'), i('#b98544', 'Loiro mel'), i('#7a2416', 'Ruivo'), i('#6d1230', 'Vinho'), i('#24406e', 'Azul noite')];
/** O primeiro de cada lista é o padrão. */
export const CATALOGO_PESSOAS = {
  ela: {
    cabelo: [i('ondulado', 'Ondulado meio preso'), i('liso', 'Liso solto'), i('chanel', 'Chanel'), i('rabo', 'Rabo de cavalo'), i('coque', 'Coque')],
    corCabelo: [i('#0c0a0b', 'Preto'), ...CORES_CABELO],
    roupa: [i('vestido', 'Vestido branco'), i('festa', 'Vestido de festa'), i('jeans', 'Jeans e camiseta'), i('macacao', 'Jardineira'), i('esporte', 'Esportivo'), i('jaquetao', 'Jaqueta do Gabriel')],
    corRoupa: [i('#fbf7f0', 'Branco'), i('#7a1433', 'Vinho'), i('#e9a3b4', 'Rosa'), i('#b3262e', 'Vermelho'), i('#1e6f63', 'Esmeralda'), i('#4a6d99', 'Azul jeans'), i('#7d5ba6', 'Lilás'), i('#e0a526', 'Amarelo'), i('#1b1b22', 'Preto')],
  },
  ele: {
    cabelo: [i('cacheado', 'Social cacheado'), i('social', 'Social liso'), i('degrade', 'Curto degradê'), i('raspado', 'Raspado'), i('liso', 'Liso de lado')],
    corCabelo: [i('#5c4230', 'Castanho'), i('#7a583c', 'Castanho claro'), i('#1a1210', 'Quase preto'), ...CORES_CABELO],
    bigode: [i('bigode', 'Bigode'), i('sem', 'Sem nada'), i('barba', 'Barba curta')],
    roupa: [i('camisa', 'Camisa social'), i('polo', 'Polo e calça'), i('terno', 'Terno'), i('bermuda', 'Camiseta e bermuda'), i('linho', 'Camisa de linho'), i('quimono', 'Quimono'), i('jaqueta', 'Jaqueta e óculos')],
    corRoupa: [i('#1f3158', 'Marinho'), i('#f3f0e8', 'Branco'), i('#7a1433', 'Vinho'), i('#1e6f63', 'Verde'), i('#a9c3cf', 'Azul claro'), i('#3d3f45', 'Grafite'), i('#b3262e', 'Vermelho'), i('#17171b', 'Preto'), i('#c9a980', 'Areia')],
  },
};
function completa(tipo, visual) { // só aceita opções que existem; cor ausente = cor original da peça
  const C = CATALOGO_PESSOAS[tipo], v = { ...visual }; for (const k of Object.keys(C)) if (!/^cor/.test(k) && !C[k].some(q => q.id === v[k])) v[k] = C[k][0].id; if (/^#(17100d|170d0a)$/i.test(v.corCabelo)) v.corCabelo = null; /* padrões antigos guardados no aparelho */ const hex = /^#[0-9a-f]{6}$/i; if (!hex.test(v.corCabelo)) v.corCabelo = C.corCabelo[0].id; if (!hex.test(v.corRoupa)) v.corRoupa = null; return v;
}

function esqueletoPessoa(m, tipo) {
  const E = new Esqueleto(), c = m.cab, T = TRACOS[tipo];
  E.osso('raiz', null, 0, m.quadril, 0); E.osso('coluna', 'raiz', 0, m.cintura - .02, 0); E.osso('pescoco', 'coluna', 0, m.pescoco - .02, -.012); E.osso('cabeca', 'pescoco', 0, c.y - .092, -.010);
  for (const s of LADOS) {
    const L = suf(s), o = centroOlho(tipo, s);
    E.osso('ombro' + L, 'coluna', s * m.ombroX, m.ombroY, -.008); E.osso('cotovelo' + L, 'ombro' + L, s * m.ombroX, m.cotovelo, -.008); E.osso('mao' + L, 'cotovelo' + L, s * m.ombroX, m.punho, -.008);
    E.osso('coxa' + L, 'raiz', s * m.coxaX, m.quadril - .01, 0); E.osso('joelho' + L, 'coxa' + L, s * m.coxaX, m.joelho, 0); E.osso('pe' + L, 'joelho' + L, s * m.coxaX, m.tornozelo, 0); E.osso('palpebra' + L, 'cabeca', o.x, o.y + c.y, o.z);
  }
  const b = naPele(T, 0, T.boca.y); E.osso('sorriso', 'cabeca', 0, b.y + c.y, b.z); E.osso('bocona', 'cabeca', 0, b.y + c.y + .001, b.z);
  if (tipo === 'ele') for (const s of LADOS) { const L = suf(s); E.osso('dedos' + L, 'mao' + L, s * m.ombroX, m.punho - .074, -.006); E.osso('pontas' + L, 'dedos' + L, s * m.ombroX, m.punho - .102, -.006); }
  if (tipo === 'ela') { E.osso('mecha1', 'cabeca', 0, c.y - .01, -.085); E.osso('mecha2', 'mecha1', 0, c.y - .17, -.100); E.osso('mecha3', 'mecha2', 0, c.y - .30, -.112); }
  return E;
}

const doLado = n => ({ E: n + 'E', D: n + 'D' }), OMBRO = doLado('ombro'), COTOVELO = doLado('cotovelo'), MAO = doLado('mao'), COXA = doLado('coxa'), JOELHO = doLado('joelho'), PE = doLado('pe'), PALPEBRA = doLado('palpebra');
const JUNTAS = ['raiz', 'coluna', 'pescoco', 'cabeca', 'ombroE', 'ombroD', 'cotoveloE', 'cotoveloD', 'maoE', 'maoD', 'coxaE', 'coxaD', 'joelhoE', 'joelhoD', 'peE', 'peD'];

/** Cria a Marina ('ela') ou o Gabriel ('ele'). visual: chaves do CATALOGO; o que faltar usa o padrão. */
export function criarPessoa(tipo, visual = {}) {
  const m = MEDIDAS[tipo], ela = tipo === 'ela', grupo = new THREE.Group(), E = esqueletoPessoa(m, tipo), M = new Montador(E), v = completa(tipo, visual);
  pecasRosto(M, m, tipo, v); if (ela) { cabeloEla(M, m, v); vesteEla(M, m, v); } else { cabeloEle(M, m, v); vesteEle(M, m, v); }
  const esq = E.montar(grupo, M), pele = matRosto(tipo, v), cara = E.malha(grupo, esq, geoRosto(tipo, E, m.cab.y), pele); grupo.name = tipo;
  const o = E.o; o.cabeca.scale.setScalar(ela ? 1.07 : 1.06); const atual = {}, alvo = {}; for (const n of JUNTAS) { atual[n] = [0, 0, 0]; alvo[n] = [0, 0, 0]; }
  const por = (n, x = 0, y = 0, z = 0) => { alvo[n][0] = x; alvo[n][1] = y; alvo[n][2] = z; };
  const coxaC = m.quadril - .01 - m.joelho, canela = m.joelho - m.tornozelo;
  let t = ela ? 0 : 1.7, fase = 0, acaoAntes = null, pisca = 1.5, alturaS = m.quadril, zS = 0, vento = 0, giro = 0, rumo = null, riso = 0, corre = 0; const antes = V(0, 0, 0); let temAntes = false;
  const hum = { x1: 0, z1: 0, x2: 0, z2: 0 };

  // onde está sentado: o carro publica em userData os assentos, o volante e as pegas
  const guardadas = new Map(), una = (chave, faz) => { if (!guardadas.has(chave)) guardadas.set(chave, faz()); return guardadas.get(chave); };
  const banco_ = { D: null, nome: '', frente: ela }, noBanco = () => { const D = grupo.parent?.userData, a = D?.assentos?.[0]; banco_.D = D; banco_.nome = grupo.parent?.name || ''; banco_.frente = a ? grupo.position.distanceToSquared(a) < .02 : ela; return banco_; }; // sem carro: ela pilota, ele vai atrás
  const PALMA = V(0, m.punho - m.cotovelo - .062, .006), TORNOZELO = V(0, m.tornozelo - m.joelho, 0), usaAngulos = r => { for (const n in r) if (n !== 'erro') { const a = r[n]; por(n, a[0], a[1], a[2]); } };
  const pegar = (alvo, s, ossos, pose, altura, chute) => alcanca(E, { ossos, pose, altura, membro: ['ombro' + suf(s), 'cotovelo' + suf(s)], ponta: PALMA, alvo, chute, dobra: [-2.3, -.12] });
  /** Montado: piloto no guidão, garupa segurando de leve na cintura de quem pilota. Resolve uma vez por veículo e lugar. */
  function poseMoto({ D, nome, frente }) {
    const ch = frente ? 'motoF' + nome : 'motoT' + nome; return guardadas.get(ch) || una(ch, () => {
      const pg = D?.pegas || { piloto: { mao: [.275, 1.0, .385], pe: [.25, .42, -.10], tronco: .36 }, garupa: { pe: [.25, .49, -.42], tronco: .20 } }, a0 = D?.assentos?.[0] || V(0, .895, -.12), eu = D?.assentos ? grupo.position.clone() : V(0, frente ? .895 : .985, frente ? -.12 : -.47), q = frente ? pg.piloto : pg.garupa;
      const pose = { raiz: [q.tronco * .45, 0, 0], coluna: [q.tronco * .60, 0, 0] }, r = { ...pose }, cintura = ela ? [.150, .165, .060] : [.118, .170, .050];
      for (const s of LADOS) {
        const L = suf(s), mao = frente ? V(s * q.mao[0], q.mao[1] - .004, q.mao[2]) : V(a0.x + s * cintura[0], a0.y + cintura[1], a0.z + cintura[2]);
        Object.assign(r, pegar(mao.sub(eu), s, ['raiz', 'coluna'], pose, 0, frente ? [-1.0, s * -.25, s * .22, -.55] : [-.95, s * -.15, s * .10, -.50]));
        Object.assign(r, alcanca(E, { ossos: ['raiz'], pose, altura: 0, membro: ['coxa' + L, 'joelho' + L], ponta: TORNOZELO, alvo: V(s * q.pe[0], q.pe[1] + m.tornozelo + .014, q.pe[2] - .055).sub(eu), chute: [-1.25, 0, s * (frente ? .26 : .36), 1.35], dobra: [.15, 2.5] }));
        r['pe' + L] = [lim(-(pose.raiz[0] + r['coxa' + L][0] + r['joelho' + L][0]) + .06, -.9, .9), 0, 0]; r['mao' + L] = frente ? [-.10, 0, s * -.15] : [-.05, s * .5, s * -.35];
      }
      delete r.erro; return r;
    });
  }
  const cruzados = () => una('cruzados', () => { const r = {}, y = ela ? 1.135 : 1.185, z = ela ? .140 : .162; for (const s of LADOS) Object.assign(r, pegar(V(s * (ela ? -.085 : -.115), y + (s > 0 ? .030 : -.015), z + (s > 0 ? .032 : 0)), s, ['raiz', 'coluna'], {}, m.quadril, [-.45, s * -.95, s * .10, -1.75])); return r; });
  const passada = ela ? null : criarPassada(m, o, alvo), DE_CIMA = new Set(['coluna', 'pescoco', 'cabeca', 'ombroE', 'ombroD', 'cotoveloE', 'cotoveloD', 'maoE', 'maoD']); let xS = 0;
  let raiva = 0, berro = 0, primeira = true, serio = 0, fala01 = 0; const eu = { falando: 0, mao: o.maoD };

  let punho = false, desde = 9, acaoDe = null; // desde: há quanto tempo a pessoa está nesta reação
  function animar(dt, { vel = 0, acao = null, gesto = null, ar = false, soco = null, colo = false, dorme = 0, chao = null } = {}) {
    dt = min(dt, .05); t += dt; vel = abs(vel); const montado = acao === 'moto', sentado = acao === 'sentado' || montado, cara = sentado && gesto ? gesto : acao, anda = sentado ? 0 : rampa(.05, 1.3, vel), k1 = rampa(2.6, 6.2, vel); corre += (k1 - corre) * (1 - exp(-dt * 6));
    if (acao !== acaoDe) { acaoDe = acao; desde = 0; } else desde += dt;
    for (const n of JUNTAS) por(n);
    let altura = m.quadril, z = 0, alegria = .0, fecha = 0, reclina = 0; const resp = sin(t * 1.9);
    // base: parado respirando, peso trocando de perna
    por('coluna', .015 + resp * .012, sin(t * .5) * .04, sin(t * .7) * .015); por('cabeca', -.02 + sin(t * .8) * .025, sin(t * .43) * .16 * (1 - anda), sin(t * .6) * .03);
    for (const s of LADOS) { const L = suf(s); por(OMBRO[L], .04 + resp * .012, 0, s * (ela ? .20 : .15)); por(COTOVELO[L], -.26, 0, s * -.02); }
    if (ela) por('coxaD', -.05, 0, -.02), por('joelhoD', .10);
    const nosPes = !ela && !sentado && (!acao || acao === 'caco' || acao === 'serio' || (anda > .3 && acao !== 'sorrateiro' && acao !== 'pulo' && acao !== 'voa')); let q0 = null; if (!ela && !nosPes) passada.fora(dt, vel);
    if (nosPes) { // o Gabriel: parado, andando, correndo e no Poder (passada.js)
      q0 = passada.passo(dt, vel, t, grupo, !acao); altura = q0.altura; z = q0.z;
    } else if (anda > 0 && !acao || (acao && !sentado && anda > .3 && acao !== 'sorrateiro' && acao !== 'pulo' && acao !== 'voa')) { // andar e correr
      const A = mistura(ela ? .44 : .50, ela ? .72 : .80, corre), ritmo = mistura(vel * PI / (2 * A * .78), 9.2 + vel * .62, corre); fase += dt * ritmo;
      const K = mistura(.85, 1.75, corre); let apoio = 0;
      for (const s of LADOS) {
        const L = suf(s), f = fase + (s > 0 ? 0 : PI), c = A * sin(f) + mistura(.02, .16, corre), j = K * max(0, cos(f)) ** 1.25 + mistura(.08, .28, corre) + .10 * max(0, -cos(f)); // c = coxa para a frente
        por(COXA[L], -c * anda, 0, s * .01); por(JOELHO[L], j * anda); por(PE[L], lim((c - j) * .75 + .22 * max(0, -sin(f)) * anda, -.55, .75) * anda);
        const b = sin(f + PI), B = mistura(.42, .78, corre); por(OMBRO[L], -b * B * anda + .04, 0, s * mistura(.17, .22, corre)); por(COTOVELO[L], -mistura(.32, 1.5, corre * anda) - max(0, b) * .25, 0, s * -.12 * corre);
        apoio = max(apoio, coxaC * cos(c * anda) + canela * cos((c - j) * anda));
      }
      altura = m.tornozelo + .01 + apoio + corre * .045 * abs(sin(fase + .4));
      por('raiz', mistura(.03, .10, corre) * anda, sin(fase) * -.10 * anda, cos(fase) * .025); por('coluna', mistura(.02, .13, corre) * anda, sin(fase) * .20 * anda, 0); por('cabeca', -mistura(.03, .18, corre) * anda, -sin(fase) * .09 * anda, 0);
    } else if (montado) {
      altura = ar ? .035 : 0; usaAngulos(poseMoto(noBanco())); const tr = alvo.raiz[0] + alvo.coluna[0]; alvo.coluna[0] += resp * .004;
      por('cabeca', -tr * .72 + sin(t * .8) * .02, sin(t * .43) * (ela ? .10 : .22), sin(t * .9) * .03); if (ar) alegria = 1.1;
    } else if (sentado) {
      const banco = noBanco(); altura = 0; reclina = rampa(.50, .34, grupo.position.y) * (grupo.position.y > .15 ? 1 : 0); /* banco baixo: deita o tronco e estica a perna */ por('raiz', -.10 - .16 * reclina); por('coluna', .02 - .04 * reclina + resp * .012); por('cabeca', .06 + .17 * reclina + sin(t * .8) * .03, sin(t * .43) * .22 + (ela ? 0 : .12), sin(t * .9) * .03);
      for (const s of LADOS) {
        const L = suf(s); por(COXA[L], -1.56 + .04 * reclina, 0, s * (ela ? .02 : .12)); por(JOELHO[L], .88 - .26 * reclina); por(PE[L], .12);
        if (ela && banco.frente) { por(OMBRO[L], -.93 + .10 * reclina + sin(t * 1.3 + s) * .03, 0, s * .16); por(COTOVELO[L], -.52, 0, s * -.36); por(MAO[L], .10, s * .5, 0); } // mãos no volante
        else { por(OMBRO[L], -.24, 0, s * .16); por(COTOVELO[L], -1.10, 0, s * -.16); por(MAO[L], .05, s * 1.1, 0); } // mãos no colo
      }
      if (!ela && banco.frente && banco.D?.volante) { usaAngulos(guardadas.get(banco.nome) || una(banco.nome, () => { const w = banco.D.volante, pose = { raiz: [...alvo.raiz], coluna: [.02 - .04 * reclina, 0, 0] }, r = {}; for (const s of LADOS) { Object.assign(r, pegar(V(w.x + s * .15, w.y + .05, w.z - .02).sub(grupo.position), s, ['raiz', 'coluna'], pose, 0, [-.95, s * -.2, s * .15, -.7])); r['mao' + suf(s)] = [.05, s * .4, 0]; } return r; })); }
    } else if (acao === 'cocega') {
      z = .20; alegria = 1; fecha = .25; por('raiz', .10); por('coluna', .30 + sin(t * 9) * .03, sin(t * 7) * .08, 0); por('cabeca', -.28, sin(t * 3) * .08, sin(t * 5) * .08); por('coxaE', -.42); por('joelhoE', .36); por('coxaD', .16); por('joelhoD', .18); por('peD', -.12);
      altura = m.quadril - .035; for (const s of LADOS) { const L = suf(s), f = t * 17 + s; por(OMBRO[L], -1.08 + sin(f) * .16, 0, s * (.05 + .08 * sin(f * .7))); por(COTOVELO[L], -.42 + cos(f) * .22, 0, s * -.22); por(MAO[L], -.15 + sin(f * 1.4) * .35, 0, s * .2 * cos(f)); }
    } else if (acao === 'agachado') { // de joelhos, mãos no chão à frente: coçar o Bolt
      altura = m.quadril * .51; z = -.05; alegria = 1; por('raiz', .10, 0, 0); por('coluna', .62 + sin(t * 9) * .03, 0, sin(t * 9) * .03); por('cabeca', .12, sin(t * 2) * .10, sin(t * 3) * .05);
      for (const s of LADOS) { const L = suf(s), f = t * 13 + (s > 0 ? 0 : PI); por(COXA[L], -.42, 0, s * .10); por(JOELHO[L], 1.88); por(PE[L], .55); por(OMBRO[L], -1.02 + sin(f) * .16, 0, s * -.04); por(COTOVELO[L], -.34 - cos(f) * .18, 0, 0); }
    } else if (acao === 'rindo') { // rir de verdade: três ou quatro risadas que balançam o ombro, mão na barriga, e vai passando até sobrar o sorriso
      const r = exp(-desde * .55), v = max(0, sin(desde * 1.9)) * .35, k = min(1, r + v * .4), h = sin(t * 10.5) * .5 + .5; alegria = .80 + .40 * k; fecha = .15 + .70 * k; altura = m.quadril - .010 - h * .006 * k;
      por('raiz', .02); por('coluna', .05 + .13 * k + h * .022 * k, .06, 0); por('cabeca', -.05 - .12 * k * (1 - h * .4), -.05, .02); por('coxaE', -.05, 0, .06); por('joelhoE', .09); por('coxaD', -.10, 0, -.07); por('joelhoD', .16);
      por('ombroD', -.38 - h * .02 * k, 0, -.04); por('cotoveloD', -1.52, 0, .58); por('maoD', 0, 0, .1); por('ombroE', .05 - h * .02 * k, 0, .17); por('cotoveloE', -.34, 0, -.02);
    } else if (acao === 'danca') {
      alegria = .9; const b = t * 6.2, h = sin(b), d = abs(cos(b)); altura = m.quadril - .035 + d * .02; por('raiz', .02, h * .22, h * .09); por('coluna', .03, -h * .30, -h * .13); por('cabeca', -.05 + d * .07, h * .15, h * .12);
      for (const s of LADOS) { const L = suf(s), q = sin(b + (s > 0 ? 0 : PI)), alto = .5 + .5 * sin(b / 4 + s); por(OMBRO[L], -.7 - alto * 1.25 + q * .18, 0, s * (.45 + .2 * alto)); por(COTOVELO[L], -1.05 - q * .32, 0, s * -.30); por(MAO[L], q * .3, 0, s * .2 * q); por(COXA[L], -.13 - max(0, q) * .30, 0, s * .06 - h * .09); por(JOELHO[L], .24 + max(0, q) * .55); por(PE[L], -.10 - max(0, q) * .22, 0, 0); }
    } else if (acao === 'pulo') { // salto de corrida: um joelho na frente, a outra perna esticada pra trás, braços dobrados e trocados com as pernas
      alegria = .2; const f = sin(t * 5) * .04; por('raiz', .16); por('coluna', .16, .22, 0); por('cabeca', -.20, -.16, 0); por('coxaE', -1.30, 0, .06); por('joelhoE', 1.45); por('peE', .20); por('coxaD', .52, 0, -.04); por('joelhoD', .62); por('peD', .60);
      por('ombroD', -1.02 + f, 0, -.12); por('cotoveloD', -1.42, 0, .18); por('ombroE', .72 - f, 0, .22); por('cotoveloE', -1.18, 0, 0);
    } else if (acao === 'voa') { // arremessado: corpo solto, braço e perna abertos
      alegria = 1; por('raiz', .10); por('coluna', .06, sin(t * 3) * .05, 0); por('cabeca', -.14); por('coxaE', -1.05, 0, .10); por('joelhoE', 1.35); por('peE', .35); por('coxaD', -.35, 0, -.08); por('joelhoD', 1.15); por('peD', .55);
      for (const s of LADOS) { const L = suf(s); por(OMBRO[L], -.35 + sin(t * 14 + s) * .08, 0, s * 2.15); por(COTOVELO[L], -.40, 0, s * .15); }
    } else if (acao === 'brava') { // braços cruzados, calada, batendo o pé
      usaAngulos(cruzados()); alegria = -.2; por('raiz', 0, 0, .03); por('coluna', -.03 + resp * .010, 0, -.03); por('cabeca', .10, .24 + sin(t * .5) * .04, -.05); por('maoE', 0, 0, -.30); por('maoD', 0, 0, .30);
      por('coxaE', -.02, 0, .10); por('coxaD', -.16, .25, -.12); por('joelhoD', .14); por('peD', .02 - max(0, sin(t * 8)) * .20 * rampa(.35, .75, sin(t * .9)));
    } else if (acao === 'grito') { // falar alto como gente: em pé, peito aberto, uma mão que marca a frase e depois desce. Nada de corpo jogado pra frente nem de tremer
      const e = exp(-desde * .85), bate = max(0, sin(desde * 5.2)) * e, sobe = rampa(0, .22, desde) * (.35 + .65 * e); por('raiz', .01); por('coluna', .035 + bate * .035, -.07 * sobe, 0); por('cabeca', -.05 + bate * .06, .07 * sobe, 0);
      por('coxaE', -.05, 0, .09); por('joelhoE', .08); por('coxaD', -.07, 0, -.09); por('joelhoD', .11);
      por('ombroD', -.62 * sobe + bate * .16, 0, -.15 - .16 * sobe); por('cotoveloD', -.28 - 1.02 * sobe + bate * .28, 0, -.10 * sobe); por('maoD', -.20 * sobe, 0, 0); por('ombroE', .05 - .22 * sobe, 0, .17 + .10 * sobe); por('cotoveloE', -.30 - .42 * sobe, 0, .05 * sobe);
    } else if (acao === 'comemora') { // vibra uma vez, de punho fechado, e relaxa com o sorriso na cara. Não fica repetindo
      const c = desde, puxa = rampa(.08, .30, c) * (1 - rampa(.62, 1.05, c)), arma = rampa(0, .12, c) * (1 - rampa(.14, .32, c)), fica = rampa(0, .15, c) * (1 - rampa(1.1, 1.9, c) * .82); alegria = .75 + .35 * fica; altura = m.quadril - .006 - puxa * .030;
      por('raiz', .01); por('coluna', .02 + puxa * .11, -.06 * fica, 0); por('cabeca', -.05 + puxa * .06, .06 * fica, 0); for (const s of LADOS) { const L = suf(s); por(COXA[L], -.05 - puxa * .12, 0, s * .08); por(JOELHO[L], .08 + puxa * .22); por(PE[L], -.03 - puxa * .10); }
      if (ela) { por('ombroD', -.70 * fica + arma * -.15 + puxa * .20, 0, -.12); por('cotoveloD', -.30 - 1.60 * fica, 0, .28 * fica); por('ombroE', .04, 0, .18); por('cotoveloE', -.34, 0, 0); }
      else { por('ombroD', -.78 * fica - arma * .30 + puxa * .62, 0, -.14 - .06 * fica); por('cotoveloD', -.30 - 1.48 * fica, 0, .16 * fica); por('ombroE', .05, 0, .18); por('cotoveloE', -.34 - .30 * puxa, 0, 0); }
    } else if (acao === 'sorrateiro') { // agachada de espiã: quadril baixo, coluna firme, passo comprido que assenta do calcanhar pra ponta. Parada, um pé na frente e a cabeça vigiando
      const k = rampa(.05, .7, vel), S = .74, D = .60; fase += dt * vel * D / S * 2 * PI; const u0 = fase / (2 * PI), rp = .24, H = (coxaC + canela) * .775 + m.tornozelo + cos(fase * 2) * .010 * k; altura = H; alegria = 0; z = -.03;
      por('raiz', rp, sin(fase) * -.10 * k, 0); por('coluna', .20 + resp * .010, sin(fase) * .13 * k + .10 * (1 - k), 0); por('cabeca', -.40, sin(t * 1.15) * .62 * (1 - .55 * k), sin(t * 1.15) * -.05);
      for (const s of LADOS) {
        const L = suf(s), ph = (((u0 + (s > 0 ? 0 : .5)) % 1) + 1) % 1, no = ph >= D, q = no ? (ph - D) / (1 - D) : ph / D, qs = q * q * (3 - 2 * q), za = no ? mistura(-S / 2, S / 2, qs) : S * (.5 - q), ya = no ? sin(PI * q) * .115 : .035 * rampa(.72, 1, q), pa = no ? mistura(.42, -.12, qs) : mistura(-.12 * (1 - rampa(0, .2, q)), .42, rampa(.68, 1, q));
        const zf = mistura(s > 0 ? .20 : -.24, za, k) + .02, yf = m.tornozelo + ya * k + (s > 0 ? 0 : .055 * (1 - k)), p1 = mistura(s > 0 ? 0 : .40, pa, k), b = H - .01 - yf, d = min(hypot(b, zf), (coxaC + canela) * .995), dobra = PI - Math.acos(lim((coxaC * coxaC + canela * canela - d * d) / (2 * coxaC * canela), -1, 1)), cx = Math.atan2(zf, b) + Math.acos(lim((coxaC * coxaC + d * d - canela * canela) / (2 * coxaC * d), -1, 1));
        por(COXA[L], -cx - rp, 0, s * .045); por(JOELHO[L], dobra); por(PE[L], lim(p1 + cx - dobra, -1, 1.1));
        // braço da frente baixo, pronto; o de trás acompanha rente ao corpo
        const b1 = sin(fase + (s > 0 ? PI : 0)) * .17 * k; if (s > 0) { por(OMBRO[L], -.42 + b1, 0, .16); por(COTOVELO[L], -1.12 - b1 * .5, 0, -.24); por(MAO[L], .28, .30, 0); } else { por(OMBRO[L], .18 + b1, 0, -.20); por(COTOVELO[L], -.62, 0, .06); por(MAO[L], -.08, -.35, 0); }
      }
      if (gesto === 'mente') { por('ombroD', -1.42, .10, -.30); por('cotoveloD', -2.12, 0, .42); por('maoD', -.20, 0, .10); por('cabeca', -.30, .10, .10); } // dois dedos na têmpora, lendo
    } else if (acao === 'acenar') {
      alegria = .8; por('coluna', 0, -.05, .05); por('cabeca', -.05, 0, -.10); por('ombroD', -.25, 0, -2.42); por('cotoveloD', -.25, 0, sin(t * 8.5) * .38 - .22); por('maoD', 0, PI / 2 * .85, sin(t * 8.5 - .5) * .22);
    }
    if (chao) { // sentado no chão, uma perna esticada, uma mão atrás segurando o corpo e a outra na barriga. chao.e: 0 sentado, 1 quase de pé
      const e = chao.e || 0, r = sin(t * 3.1), tr = e * sin(t * 34) * .03; altura = .17 + .26 * e; z = 0; por('coluna', -.16 + .75 * e + r * .025 + tr, .06, 0); por('cabeca', -.06 - .45 * e, -.08, tr); por('coxaE', -2.05 + .25 * e, 0, .14); por('joelhoE', 1.72 + .25 * e, 0, 0); por('peE', .05, 0, 0); por('coxaD', -1.50 - .35 * e, 0, -.16); por('joelhoD', .22 + 1.3 * e, 0, 0); por('peD', -.05, 0, 0);
      por('ombroE', .78 - .9 * e, 0, .30); por('cotoveloE', -.10 - .5 * e, 0, 0); por('maoE', -.9, 0, 0); por('ombroD', -.42 - .55 * e, 0, -.06); por('cotoveloD', -1.42 + .9 * e + r * .03, 0, .52 - .4 * e); por('maoD', 0, 0, 0); alegria = 0;
    }
    if (dorme) { altura = m.quadril; z = 0; const r = sin(t * 1.5); por('coluna', .02 + r * .02, 0, 0); por('cabeca', .10, .34, .06); for (const s of LADOS) { const L = suf(s); por(COXA[L], 0, 0, s * .01); por(JOELHO[L], .03); por(PE[L], .5); } for (const s of LADOS) { const L = suf(s); por(OMBRO[L], .02, 0, s * .03); por(COTOVELO[L], -.10, 0, s * -.04); } alegria = 0; } // deitado, uma mão na barriga
    if (colo && !ela) { // levando ela no colo: os dois braços na frente, tronco um pouco pra trás
      for (const s of LADOS) { const L = suf(s); por(OMBRO[L], -.62, 0, s * (s > 0 ? .20 : .10)); por(COTOVELO[L], -1.02, 0, s * -.30); por(MAO[L], -.10, 0, s * -.25); } alvo.coluna[0] = -.06 - .05 * corre; alvo.coluna[1] *= .2; por('cabeca', .10, -.18, 0); alegria = 0;
    } else if (colo) { // no colo: deitada, joelho dobrado por cima do braço dele, uma mão no pescoço dele
      const b = sin(t * (4 + corre * 10)) * .05; altura = m.quadril; z = 0; por('coluna', .34, 0, 0); por('cabeca', .22, .55, 0); por('coxaE', -.98 + b, 0, .04); por('coxaD', -1.10 - b, 0, -.04); por('joelhoE', 1.28 + b * 2, 0, 0); por('joelhoD', 1.42 - b * 2, 0, 0); por('peE', .35, 0, 0); por('peD', .35, 0, 0); por('ombroE', -1.55, 0, .75); por('cotoveloE', -1.05, 0, -.20); por('ombroD', -.55, 0, .20); por('cotoveloD', -1.35, 0, .55); alegria = 0;
    }
    if (soco) { // soco: { l: 1 esquerda, -1 direita, u: 0 a 1 }. Arma, estica com o tronco girando, e volta pra guarda
      const u = soco.u, vai = rampa(.10, .34, u) * (1 - rampa(.62, 1, u)), arma = rampa(0, .10, u) * (1 - rampa(.10, .28, u)), s = soco.l, L = suf(s), O = suf(-s);
      por('ombro' + L, mistura(-.55, -1.52 - (soco.alto || 0), vai) + arma * .5, 0, s * mistura(.30, -.10, vai)); por('cotovelo' + L, mistura(-1.95, -.06, vai) - arma * .3, 0, 0); por('mao' + L, 0, 0, 0); por('ombro' + O, -.72, 0, -s * .22); por('cotovelo' + O, -2.05, 0, s * .35); alvo.coluna[0] = .16 + vai * .14; alvo.coluna[1] = -s * (vai * .62 - arma * .45); alvo.cabeca[1] = s * vai * .45; alegria = 0;
    }
    if (cara === 'caco' && !sentado) { por('ombroD', -.62 + sin(t * 1.1) * .02, .10, ela ? -.12 : -.18); por('cotoveloD', -1.55 + sin(t * 1.4) * .03, 0, ela ? .22 : .12); por('maoD', -.25, 0, 0); por('cabeca', .16, -.16, 0); }
    if (cara === 'caco' && sentado) { por('ombroD', ela ? -.86 : -.72, .10, ela ? -.16 : -.78); por('cotoveloD', (ela ? -1.62 : -1.72) + sin(t * 1.4) * .03, 0, ela ? .30 : -.10); por('maoD', -.25, 0, 0); por('cabeca', .05, ela ? -.22 : -.20, 0); }
    if (cara === 'rindo' && sentado) { alegria = 1.25; fecha = .9; } else if (cara === 'comemora' && sentado) alegria = 1.1;
    raiva += ((cara === 'brava' ? 1 : cara === 'grito' ? .8 : 0) - raiva) * (1 - exp(-dt * 10)); berro += ((cara === 'grito' ? 1 : 0) - berro) * (1 - exp(-dt * 16));
    let novaPose = primeira; primeira = false; if (sentado !== (acaoAntes === 'sentado' || acaoAntes === 'moto') || (sentado && acao !== acaoAntes)) { alturaS = altura; novaPose = true; for (const n of JUNTAS) atual[n] = [...alvo[n]]; } acaoAntes = acao;
    const s1 = 1 - exp(-dt * (soco ? 46 : anda > .3 ? 26 : acao && !sentado && acao !== 'pulo' && acao !== 'voa' ? 8.5 : 13)), sP = q0 ? mistura(s1, 1, q0.solto) : s1, sB = q0 ? mistura(s1, 1, q0.soltoB) : s1; alturaS += (altura - alturaS) * mistura(1 - exp(-dt * 22), 1, q0 ? q0.solto : 0); zS += (z - zS) * mistura(1 - exp(-dt * 7), 1, q0 ? q0.solto : 0); xS += ((q0 ? q0.x : 0) - xS) * (q0 ? sP : sentado ? 1 : s1);
    for (const n of JUNTAS) { const a = atual[n], q = alvo[n], sj = q0 ? (DE_CIMA.has(n) ? sB : sP) : s1; let mexeu = false; for (let i = 0; i < 3; i++) { const d = q[i] - a[i]; if (d > 1e-5 || d < -1e-5) { a[i] += d * sj; mexeu = true; } } if (mexeu || novaPose) o[n].rotation.set(a[0], a[1], a[2]); }
    o.raiz.position.set(xS, alturaS, zS);
    // rosto: piscar, sorriso, risada
    pisca -= dt; if (pisca < -.16) pisca = 1.6 + Math.random() * 3.2; const pis = pisca < 0 ? sin(-pisca / .16 * PI) : 0; riso += (alegria - riso) * (1 - exp(-dt * 9));
    const fechado = soco || acao === 'comemora' || acao === 'pulo'; if (o.dedosE && (fechado || punho)) { punho = !!fechado; for (const s of LADOS) { const L = suf(s), k = fechado ? 1.72 : 0; o['dedos' + L].rotation.z = -s * k; o['pontas' + L].rotation.z = -s * k * 1.12; } }
    const pal = max(pis, dorme > .5 ? 1 : 0, fecha * min(1, max(0, riso)), raiva * .26); for (const s of LADOS) o[PALPEBRA[suf(s)]].rotation.set(pal * .80, 0, s * .30 * raiva);
    const abre = ela ? riso : max(.66, riso), fala = riso > .3 ? 1 + .16 * sin(t * 15) : 1; o.bocona.scale.set(max(.001, ela ? min(1, abre * 1.3) : .84 + .16 * abre), max(.001, abre * fala * (ela ? .95 : 1)), abre < .05 ? .001 : 1);
    if (ela) { const f = max(.001, 1 - max(0, riso) * 1.6); o.sorriso.scale.set(f, f, f < .1 ? .001 : 1); }
    if (raiva > .02 || berro > .02) { // bico fechado na bronca; boca aberta no grito
      const b = berro * (1.25 + .10 * sin(t * 30)), r = raiva * (1 - berro); if (ela) { o.sorriso.scale.set(max(.001, mistura(o.sorriso.scale.x, .70, r) * (1 - berro)), max(.001, mistura(o.sorriso.scale.y, .50, r) * (1 - berro)), berro > .5 ? .001 : 1); if (berro > .05) o.bocona.scale.set(max(.001, .80 * berro), max(.001, b * 1.15), 1); }
      else o.bocona.scale.set(mistura(mistura(o.bocona.scale.x, .62, r), .74, berro), mistura(mistura(o.bocona.scale.y, .16, r), b * 1.2, berro), 1);
    }
    // sério: boca fechada, sem sorriso de foto. Falando: a boca acompanha as sílabas
    serio += ((cara === 'serio' || cara === 'caco' ? 1 : 0) - serio) * (1 - exp(-dt * 8)); eu.falando = max(0, eu.falando - dt); fala01 += ((eu.falando > 0 ? 1 : 0) - fala01) * (1 - exp(-dt * 14));
    if (serio > .02) { if (ela) o.sorriso.scale.x = mistura(o.sorriso.scale.x, .72, serio * (1 - fala01)); else o.bocona.scale.set(mistura(o.bocona.scale.x, .66, serio), mistura(o.bocona.scale.y, .13, serio), 1); }
    if (fala01 > .02) { const sil = abs(sin(t * 12.4)) * .55 + abs(sin(t * 7.7 + 1)) * .45, y = mistura(.12, berro > .3 ? 1.25 : .82, sil); o.bocona.scale.set(mistura(o.bocona.scale.x, .72 + .12 * sin(t * 9), fala01), max(.001, mistura(o.bocona.scale.y, y, fala01)), 1); if (ela) { const f = max(.001, o.sorriso.scale.x * (1 - fala01)); o.sorriso.scale.set(f, f, f < .1 ? .001 : 1); } }
    // cabelo com inércia: vento da corrida (ou do carro) e giros
    if (ela) {
      const e = grupo.matrixWorld.elements, vx = (e[12] - antes.x) / max(dt, .004), vz = (e[14] - antes.z) / max(dt, .004); antes.set(e[12], 0, e[14]); const h = Math.atan2(e[8], e[10]);
      const vv = temAntes ? min(16, hypot(vx, vz)) : 0, gg = rumo === null ? 0 : lim(Math.atan2(sin(h - rumo), cos(h - rumo)) / max(dt, .004), -5, 5); temAntes = true; rumo = h;
      vento += ((sentado ? vv * .035 : vel * .055) - vento) * (1 - exp(-dt * 4)); giro += (gg * .07 - giro) * (1 - exp(-dt * 6));
      const q = min(1, vento * 3); hum.x1 = vento * .55 - atual.coluna[0] * .55 - atual.cabeca[0] * .8 + sin(t * 1.5) * .012 + abs(sin(fase)) * .05 * anda; hum.x2 = vento * .7 + sin(t * 1.9 + 1) * .02 + sin(t * 11) * .07 * q * (sentado ? 1 : .2) + sin(fase * 2 - 1) * .07 * anda; hum.z1 = -giro * .8 + sin(fase) * .06 * anda + sin(t * 1.1) * .012 - atual.cabeca[2] * .7; hum.z2 = -giro + sin(fase - .8) * .09 * anda + sin(t * 9) * .05 * q * (sentado ? 1 : .2);
      o.mecha1.rotation.set(max(-.05, hum.x1), -atual.cabeca[1] * .6, hum.z1); o.mecha2.rotation.set(max(-.06, hum.x2), 0, hum.z2); o.mecha3.rotation.set(max(-.05, hum.x2 * 1.1), 0, hum.z2 * 1.1);
    }
  }
  vesteLeve(grupo, { chave: tipo + JSON.stringify(v), bola: [.95, 1.6] }); animar(.016, {});
  return Object.assign(eu, { grupo, animar, altura: ela ? 1.70 : 1.75, soltar() { grupo.traverse(q => q.isMesh && q !== cara && q.geometry.dispose()); pele.map.dispose(); pele.dispose(); esq.dispose(); grupo.removeFromParent(); } });
}
