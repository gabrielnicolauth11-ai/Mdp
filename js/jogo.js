// Nome do jogo. O <title>, a meta de busca e o carregamento do index.html repetem estes dois textos.
const TITULO = 'MDP 1', SUBTITULO = 'Missão da Pitomba', VERSAO = '1.05';
import * as THREE from 'three';
import { VIAS_X, VIAS_Z, LARG, LIM, LUGARES, COLISORES, PREDIOS, PRACA, AGUA_Z, RAMPAS, RAMPAS_AGUA, LIM_AGUA, COLISORES_AGUA } from './mapa.js';
import { criarGrafico } from './grafico.js';
import { criarPessoa, criarBolt, criarCarro, CATALOGO } from './personagens.js';
import { matGeral } from './personagens/base.js';
import { PAPO } from './papo.js';
import { MISSOES, CARTA } from './missoes.js';
import { criarItem, matAceso, ITENS, FIGURANTES } from './extras.js';
import { criarNpc, NPCS } from './npcs.js';
import { BICOS } from './bicos.js';
import { criarControles } from './controles.js';
import { criarSom } from './som.js';
import { criarDesempenho } from './desempenho.js';
import { CAIU } from './aparelho.js';
import { criarSalvos } from './salvar.js';
import { criarCamarim, limpaVisual } from './camarim.js';

const $ = id => document.getElementById(id);
document.title = TITULO; document.querySelectorAll('.letreiro').forEach(l => l.setAttribute('aria-label', TITULO + ': ' + SUBTITULO)); document.querySelectorAll('.sub').forEach(q => { q.textContent = SUBTITULO; });
const V3 = THREE.Vector3, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), lim = (v, a, b) => Math.max(a, Math.min(b, v));
const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const suave = (dt, k) => 1 - Math.exp(-dt * k);
// Mexer na página custa layout e pintura mesmo quando o valor é igual: estes três só escrevem quando muda de verdade.
const texto = (id, v) => { const e = $(id); if (e._txt !== v || e.firstChild?.data !== v) { e._txt = v; e.textContent = v; } };
const some = (id, v) => { const e = $(id); if (e.hidden !== !!v) e.hidden = !!v; };
const largura = (id, v) => { v = Math.round(lim(v, 0, 1) * 200) / 2 + '%'; const e = $(id); if (e._larg !== v) { e._larg = v; e.style.width = v; } };
/** Recomeça a animação da classe `on` no quadro seguinte, sem forçar a página a recalcular tudo no meio do quadro. */
const religar = []; const reanima = e => { e.classList.remove('on'); if (!religar.includes(e)) religar.push(e); };
/** Faz depois que o quadro já foi entregue, para não atrasar a imagem. */
const depois = f => setTimeout(f, 0);

// Um material dividido entre malha comum, com ossos e repetida obriga o Three a rever o programa dele a cada troca, umas 17 vezes por quadro.
// Aqui cada tipo de malha ganha a sua cópia (mesma aparência, mesmos programas), na sombra e no material geral dos modelos.
{ const prof = () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), ossos = prof(), varias = prof(), cores = prof(), por = (T, qual) => Object.defineProperty(T.prototype, 'customDepthMaterial', { configurable: true, get() { return this.material.alphaTest > 0 ? undefined : qual(this); }, set(v) { Object.defineProperty(this, 'customDepthMaterial', { value: v, writable: true, configurable: true }); } });
  por(THREE.SkinnedMesh, () => ossos); por(THREE.InstancedMesh, o => o.instanceColor ? cores : varias); }
const geral = { ossos: matGeral().clone(), varias: matGeral().clone(), cores: matGeral().clone() };
const separa = raiz => { raiz.traverse(o => { if (o.material === matGeral()) { if (o.isSkinnedMesh) o.material = geral.ossos; else if (o.isInstancedMesh) o.material = o.instanceColor ? geral.cores : geral.varias; } }); return raiz; };

const grafico = criarGrafico($('tela')), { cena, camera } = grafico;
const controles = criarControles($('controles')), som = criarSom(), desempenho = criarDesempenho(grafico, economia => economia ? aviso('Celular em 30 quadros', 'Deve ser a economia de bateria. Desliga ela pro jogo ficar liso', 5) : aviso('Tá pesado', 'Se travar, troca o gráfico na pausa', 4));

// ---------- estado ----------
const estado = {
  rodando: false, modo: 'carro', quem: 'ela', veic: 'carro', treta: 0, driftPts: 0, saltos: 0, bicos: 0, missao: -1, feitas: 0, puladas: [], t: 0, livre: true,
  ela: { x: -120, z: 112, h: Math.PI, vel: 0 }, ele: { x: -118, z: 112, h: Math.PI, vel: 0 }, bolt: { x: -121, z: 111, h: 0, vel: 0 },
  carro: { x: -52, z: -116.6, h: Math.PI / 2, vel: 0, dir: 0, lado: 0 }, camH: 2.75, camV: .16, acaoEla: null, acaoEle: null,
};
const salvos = criarSalvos(MISSOES.length); let salvo = salvos.abre(salvos.atual), jogado = salvo?.tempo || 0, comecou = false; estado.feitas = salvo?.feitas || 0; estado.puladas = salvo?.puladas || []; estado.quem = salvo?.quem || 'ela'; estado.bicos = salvo?.bicos || 0; let quemLivre = estado.quem; // comecou: só grava depois que ela entra no jogo
const visual = { ela: {}, ele: {}, carro: { tipo: 'conversivel', cor: '#c2183f' } };
for (const k in visual) Object.assign(visual[k], salvo?.visual?.[k]);
limpaVisual(visual, CATALOGO);
const escuro = () => grafico.hora === 'noite' || grafico.hora === 'madrugada';
// ac: arranque; max: m/s; pega: aderência na curva; sobe: segundos até o pedal valer inteiro; tom: motor. eletrico: zumbido no lugar do motor
const FICHA = {
  conversivel: { ac: 1.15, max: 30, pega: 1, sobe: 0, tom: 1 }, esportivo: { ac: 1.55, max: 36, pega: 1.12, sobe: .4, tom: 1.3 }, hatch: { ac: 1.05, max: 28, pega: 1.06, sobe: 0, tom: 1.14 },
  eletrico: { ac: 1.5, max: 32, pega: 1.06, sobe: .5, tom: 1, eletrico: true }, picape: { ac: 1, max: 28, pega: .95, sobe: 0, tom: .8 },
  moto: { ac: 1.5, max: 35, pega: 1.22, sobe: .3, tom: 1.7, pulo: 6.4 }, jetski: { ac: 1.2, max: 28, pega: .8, sobe: .3, tom: 1.5, pulo: 4.6, agua: true },
};
const KMH = 5.6; // m/s para o velocímetro: um pouco exagerado de propósito
const ficha = () => FICHA[estado.veic === 'carro' ? visual.carro.tipo : estado.veic] || FICHA.conversivel;
// quem a pessoa controla e quem acompanha
const eu = () => estado[estado.quem], par = () => estado[estado.quem === 'ela' ? 'ele' : 'ela'], mEu = () => estado.quem === 'ela' ? ela : ele, mPar = () => estado.quem === 'ela' ? ele : ela, naAgua = () => estado.veic === 'jetski';
let ela = criarPessoa('ela', visual.ela), ele = criarPessoa('ele', visual.ele), carro = criarCarro(visual.carro.tipo, visual.carro.cor, visual.carro); const bolt = criarBolt();
cena.add(ela.grupo, ele.grupo, bolt.grupo, carro.grupo);
const luzRosto = new THREE.PointLight('#ffd9b8', 0, 9, 1.4); cena.add(luzRosto); // luz de preenchimento à noite, sempre existe
const jogador = () => estado.modo === 'carro' ? estado.carro : eu();

// ---------- trânsito e perseguidores ----------
const transito = [], perseguidores = [];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], VIZINHOS = [[0, 0], ...DIRS];
function novoCarroTransito(i) {
  const c = criarCarro('sedan', ['#f2efe6', '#2f6f8f', '#e0a526', '#3d3f45', '#7a9a6b', '#a33b2e'][i % 6]);
  cena.add(c.grupo);
  const d = DIRS[i % 4], ix = i % 5, iz = (i * 2 + 1) % 4;
  const o = { c, d, ix, iz, x: VIAS_X[ix], z: VIAS_Z[iz], h: Math.atan2(d[0], d[1]), vel: 0 };
  escolheRumo(o); o.x += o.d[0] * 25 - o.d[1] * 3.4; o.z += o.d[1] * 25 + o.d[0] * 3.4; return o;
}
function escolheRumo(o) {
  const op = DIRS.filter(d => VIAS_X[o.ix + d[0]] !== undefined && VIAS_Z[o.iz + d[1]] !== undefined && !(d[0] === -o.d[0] && d[1] === -o.d[1]));
  o.d = op[Math.floor(Math.random() * op.length)] || [-o.d[0], -o.d[1]]; o.ix += o.d[0]; o.iz += o.d[1];
}
for (let i = 0; i < 8; i++) transito.push(novoCarroTransito(i));
function andaTransito(o, dt) {
  const ax = VIAS_X[o.ix] - o.d[1] * 3.4, az = VIAS_Z[o.iz] + o.d[0] * 3.4;
  const falta = (ax - o.x) * o.d[0] + (az - o.z) * o.d[1]; if (falta < 7) escolheRumo(o);
  const alvo = Math.atan2(ax - o.x, az - o.z); o.h += angDif(alvo, o.h) * suave(dt, 3.5);
  let max = falta < 18 ? 5 : 9.5;
  const J = jogador(); for (let i = -1; i < transito.length; i++) { const q = i < 0 ? J : transito[i]; if (q === o || q.y > 1) continue; const dx = q.x - o.x, dz = q.z - o.z, f = dx * Math.sin(o.h) + dz * Math.cos(o.h), l = Math.abs(dx * Math.cos(o.h) - dz * Math.sin(o.h)); if (f > 0 && f < 10 && l < 2.2) max = 0; }
  if (max === 0) { o.presa = (o.presa || 0) + dt; if (o.presa > 5) max = 4; if (o.presa > 8) o.presa = 0; } else o.presa = 0;
  o.vel += lim(max - o.vel, -14 * dt, 5 * dt); o.x += Math.sin(o.h) * o.vel * dt; o.z += Math.cos(o.h) * o.vel * dt;
  const longe = dist(o, jogador()); o.c.grupo.visible = longe < 125; poe(o.c, o); if (longe < 125) o.c.animar(dt, { vel: o.vel, direcao: 0, freio: max === 0, noite: escuro() });
}
/** Fujão: a cada esquina escolhe a rua que mais afasta de quem persegue. */
function fogeRumo(f) { const p = jogador(), op = DIRS.filter(d => VIAS_X[f.ix + d[0]] !== undefined && VIAS_Z[f.iz + d[1]] !== undefined && !(d[0] === -f.d[0] && d[1] === -f.d[1] && (f.d[0] || f.d[1]))); f.d = op.map(d => ({ d, n: Math.hypot(VIAS_X[f.ix + d[0]] - p.x, VIAS_Z[f.iz + d[1]] - p.z) + Math.random() * 45 })).sort((a, b) => b.n - a.n)[0].d; f.ix += f.d[0]; f.iz += f.d[1]; }
function andaFugitivo(f, dt) {
  const p = jogador(), d = dist(f, p); let ax, az, max = f.base * (1 - (f.lento || 0)) * (d > 75 ? .45 : d > 45 ? .75 : d < 14 ? 1.08 : 1);
  if (f.agua) { if (!f.alvo || dist(f, f.alvo) < 12) { let m = -1; for (let i = 0; i < 6; i++) { const q = { x: lim(f.x + (Math.random() - .5) * 190, -270, 270), z: lim(f.z + (Math.random() - .5) * 150, -315, -165) }, n = dist(q, p); if (n > m && dist(q, f) > 30) { m = n; f.alvo = q; } } f.alvo ||= { x: 0, z: -230 }; } ax = f.alvo.x; az = f.alvo.z; }
  else { ax = VIAS_X[f.ix]; az = VIAS_Z[f.iz]; const falta = (ax - f.x) * f.d[0] + (az - f.z) * f.d[1]; if (falta < 6) fogeRumo(f); else if (falta < 16) max *= .72; }
  f.h += lim(angDif(Math.atan2(ax - f.x, az - f.z), f.h), -3.4 * dt, 3.4 * dt); f.vel += lim(max - f.vel, -16 * dt, 9 * dt); f.x += Math.sin(f.h) * f.vel * dt; f.z += Math.cos(f.h) * f.vel * dt; colide(f, 1.1);
  poe(f.c, f); f.c.animar(dt, { vel: f.vel, direcao: 0, freio: false, noite: escuro(), inclina: 0 }); if (Math.random() < dt * 5) grafico.particula(f.agua ? 'respingo' : 'fumaca', new V3(f.x - Math.sin(f.h) * 2, .5, f.z - Math.cos(f.h) * 2), 1);
  if (f.marca) { f.marca.x = f.x; f.marca.z = f.z; f.marca.m.position.set(f.x, 3.4, f.z); }
}
const maisPerto = (l, v) => { let a = 0; for (let i = 1; i < l.length; i++) if (Math.abs(l[i] - v) < Math.abs(l[a] - v)) a = i; return a; };
function andaPerseguidor(o, dt) {
  const p = jogador(), d = dist(o, p); let ax = p.x, az = p.z; o.agua = naAgua();
  const naX = Math.abs(o.x - VIAS_X[maisPerto(VIAS_X, o.x)]) < 8, naZ = Math.abs(o.z - VIAS_Z[maisPerto(VIAS_Z, o.z)]) < 8;
  const reto = o.agua || d < 16 || (naX && Math.abs(p.x - o.x) < 9) || (naZ && Math.abs(p.z - o.z) < 9);
  if (!reto) { // segue a malha até o cruzamento que mais aproxima
    if (!o.no || Math.hypot(o.no[0] - o.x, o.no[1] - o.z) < 9) {
      const ix = maisPerto(VIAS_X, o.x), iz = maisPerto(VIAS_Z, o.z); let m = 1e9;
      for (const [a, b] of VIZINHOS) { const x = VIAS_X[ix + a], z = VIAS_Z[iz + b]; if (x === undefined || z === undefined || Math.hypot(x - o.x, z - o.z) < 9) continue; if (!naX && a === 0 && b !== 0) continue; if (!naZ && b === 0 && a !== 0) continue; const c = Math.hypot(x - p.x, z - p.z); if (c < m) { m = c; o.no = [x, z]; } }
    }
    if (o.no) [ax, az] = o.no;
  } else o.no = null;
  const dif = angDif(Math.atan2(ax - o.x, az - o.z), o.h); o.h += lim(dif, -2.3 * dt, 2.3 * dt);
  o.tonto = Math.max(0, (o.tonto || 0) - dt); if (d < 4.2 && !o.tonto) o.tonto = 3.5; const max = o.tonto > 1 ? 3 : Math.abs(dif) > .7 ? 8 : o.max; o.vel += lim(max - o.vel, -20 * dt, 9 * dt);
  o.x += Math.sin(o.h) * o.vel * dt; o.z += Math.cos(o.h) * o.vel * dt; colide(o, 1.3);
  for (const q of perseguidores) if (q !== o) { const e = dist(o, q); if (e < 4 && e > .01) { o.x += (o.x - q.x) / e * (4 - e) * .5; o.z += (o.z - q.z) / e * (4 - e) * .5; } }
  poe(o.c, o); o.c.animar(dt, { vel: o.vel, direcao: dif, freio: false, noite: escuro() });
}
const poe = (m, o) => { m.grupo.position.set(o.x, o.y || 0, o.z); m.grupo.rotation.y = o.h; };
const matMancha = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 4, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,.62)'); d.addColorStop(.55, 'rgba(0,0,0,.36)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); })();
const geoMancha = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), MAXM = 26, manchas = new THREE.InstancedMesh(geoMancha, matMancha, MAXM), objM = new THREE.Object3D(); manchas.frustumCulled = false; manchas.renderOrder = 1; cena.add(manchas);
function mancha() { // sombra de contato de todo mundo numa chamada só
  nMancha = 0; const p = umaMancha, seco = !naAgua();
  if (seco) p(estado.carro, 2.5, 5); if (fugitivo && !fugitivo.agua) p(fugitivo, 2.4, 4.8); for (const o of transito) if (o.c.grupo.visible) p(o, 2.4, 4.8); if (seco) for (const o of perseguidores) p(o, 2.4, 4.8); for (const o of npcs) p(o, .95, .95); for (const o of figuras) p(o, .95, .95); if (estado.modo === 'pe') { p(estado.ela, .95, .95); p(estado.ele, .95, .95); p(estado.bolt, .6, .8); }
  manchas.count = nMancha; manchas.instanceMatrix.needsUpdate = true;
}
let nMancha = 0; function umaMancha(o, l, c) { if (nMancha >= MAXM) return; objM.position.set(o.x, .03, o.z); objM.rotation.y = o.h; objM.scale.set(l, 1, c); objM.updateMatrix(); manchas.setMatrixAt(nMancha++, objM.matrix); }

// ---------- física ----------
function colide(o, r) { // empurra o círculo para fora dos prédios e do limite; devolve a força do impacto
  let bateu = false; const agua = o.agua ?? (o === estado.carro && naAgua()), L = agua ? LIM_AGUA : LIM;
  for (const c of agua ? COLISORES_AGUA : COLISORES) {
    if (o.x <= c.x0 - r || o.x >= c.x1 + r || o.z <= c.z0 - r || o.z >= c.z1 + r || (c.baixo && o.y > .9)) continue;
    const px = lim(o.x, c.x0, c.x1), pz = lim(o.z, c.z0, c.z1), dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
    if (d >= r) continue; bateu = true;
    if (d > .001) { o.x = px + dx / d * r; o.z = pz + dz / d * r; }
    else { const l = [[o.x - c.x0, -1, 0], [c.x1 - o.x, 1, 0], [o.z - c.z0, 0, -1], [c.z1 - o.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; o.x += l[1] * (l[0] + r); o.z += l[2] * (l[0] + r); }
  }
  const x = lim(o.x, L.x0, L.x1), z = lim(o.z, L.z0, L.z1); if (x !== o.x || z !== o.z) { o.x = x; o.z = z; bateu = true; }
  return bateu;
}
let ultBatida = 0, raspando = false; const pontaCarro = { x: 0, z: 0, y: 0, agua: false }, naTras = new V3(), semEixo = { x: 0, y: 0 }, eixoCarro = { x: 0, y: 0 };
/** Altura do chão num ponto: 0, ou a rampa. */
function chao(x, z) {
  for (const p of naAgua() ? RAMPAS_AGUA : RAMPAS) { const dx = x - p.x, dz = z - p.z, f = dx * Math.sin(p.h) + dz * Math.cos(p.h), l = dx * Math.cos(p.h) - dz * Math.sin(p.h); if (Math.abs(l) < p.larg / 2 + .5 && Math.abs(f) < p.comp / 2) return p.alt * (f / p.comp + .5); }
  return 0;
}
/** Pulo, rampa, queda. Serve para veículo e gente. Devolve true se está no ar. */
function salta(o, dt, forca, pode = true) {
  const g = chao(o.x, o.z), sobe = lim((g - (o.piso || 0)) / Math.max(dt, .001), -20, 8.5); o.y ||= 0; o.vy ||= 0;
  if (pode && forca && controles.consumir('pulo') && o.y <= g + .05) { o.vy = forca; o.y = g + .06; som.efeito('pulo'); }
  o.vy -= 17 * dt; o.y += o.vy * dt;
  if (o.y <= g) { if (o.ar > .35) { const f = Math.min(1, -o.vy / 9); som.efeito('pouso'); if (o === estado.carro) { tremor = Math.max(tremor, f * .35); grafico.particula(naAgua() ? 'respingo' : 'poeira', new V3(o.x, g + .3, o.z), 12 + 14 * f | 0); if (o.daRampa) { estado.saltos++; destaca(`Salto de ${o.ar.toFixed(1).replace('.', ',')} s!`); turbina(.7); if (o.ar > .8 && Math.random() < .5) papo('pulo', true); } } } o.y = g; o.vy = g > (o.piso || 0) ? sobe : Math.max(0, o.vy); o.ar = 0; o.daRampa = g > .4; }
  else o.ar = (o.ar || 0) + dt;
  o.piso = g; return o.ar > 0;
}
function turbina(seg) { estado.carro.turbo = Math.max(estado.carro.turbo || 0, seg); som.efeito('turbo'); }
let fimPop = 0; function destaca(t) { texto('pop', t); some('pop', false); reanima($('pop')); fimPop = estado.t + 1.5; }
let chaoAndado = 0;
function batida(v) { if (estado.t - ultBatida < .8 || v < 4) return; ultBatida = estado.t; som.efeito('batida'); tremor = Math.min(.5, v * .03); const c = estado.carro; grafico.particula('faisca', new V3(c.x + Math.sin(c.h) * 2, .7, c.z + Math.cos(c.h) * 2), 10); estado.batidas++; if (v > 9) papo(estado.quem === 'ele' || estado.veic !== 'carro' ? 'batidaNeutra' : 'batida', true); }
function dirige(dt) {
  const c = estado.carro, F = ficha(), agua = !!F.agua, e = eixoCarro, mao = !parado && controles.segurando('freio'), facil = controles.facil; e.x = parado ? 0 : controles.eixo.x; e.y = parado ? 0 : controles.eixo.y;
  if (facil && !parado && j.parando && !(e.y > 0)) { e.y = c.vel > .4 ? -1 : 0; if (c.vel <= .8) c.vel = Math.min(c.vel, .3); } // a missão pede pra parar: soltou o acelerador, ele freia
  const ar = salta(c, dt, F.pulo || 5.4, !parado), v = c.vel, ab = Math.abs(v), turbo = c.turbo > 0; if (turbo) c.turbo -= dt;
  const max = F.max * (turbo ? 1.22 : 1);
  c.pe = e.y > 0 ? Math.min(1, (c.pe ?? 0) + dt / (F.sobe || .01)) : 0; // veículo forte solta a força aos poucos
  if (!ar) {
    if (e.y > 0) c.vel += (v < 0 ? 24 : (12.5 * (1 + (F.ac - 1) * (F.ac > 1 ? c.pe : 1)) + (turbo ? 14 : 0)) * Math.max(-.3, 1 - v / max)) * e.y * dt; else if (e.y < 0) c.vel += (v > .5 ? -26 : v > -8 ? -7 : 0) * -e.y * dt;
    if (turbo && e.y >= 0 && v > 2) c.vel += 5 * dt; if (v > max) c.vel -= (v - max) * 1.2 * dt;
    c.vel -= c.vel * (e.y ? .05 : agua ? .7 : .5) * dt; if (parado) c.vel *= Math.exp(-4 * dt);
  }
  c.dir += (e.x - c.dir) * suave(dt, !facil ? 8 : e.x ? 4.2 : 11); // seta: toque curto corrige de leve, segurar fecha a curva, soltar endireita as rodas na hora
  c.rv ??= c.h;
  // drift: segura o botão numa curva. O nariz vira mais que o caminho; soltar endireita e devolve um turbo.
  if (!c.drift && mao && !ar && v > 8 && Math.abs(e.x) > .22) { c.drift = Math.sign(e.x); c.dPts = 0; c.dT = 0; som.efeito('drift'); }
  if (c.drift && (!mao || ab < 5.5 || v < 0)) { if (c.dPts > 45) { const pts = Math.round(c.dPts); estado.driftPts += pts; destaca('Drift ' + pts + '!'); turbina(lim(c.dPts / 260, .5, 1.8)); if (pts > 160 && Math.random() < .5) papo('drift', true); } c.drift = 0; }
  if (!c.drift && mao && !ar) c.vel -= Math.sign(v) * Math.min(ab, 13 * dt); // reto, o mesmo botão freia
  const k = lim(ab / 7, 0, 1);
  if (c.drift) { c.h -= (c.drift * .62 + c.dir * 1.25) * k * dt * (1.55 - ab * .014); c.vel -= (e.y > 0 ? 1.6 : 5) * dt; c.dT += dt; }
  else { const giro = c.dir * k * (1.8 - ab * .029) * (F.pega + (.88 - F.pega) * lim((ab - 14) / 18, 0, 1)) * (ar ? .35 : 1) * (facil ? 1.12 : 1); c.h -= giro * dt * Math.sign(c.vel || 1); }
  let dif = angDif(c.h, c.rv); if (!ar) c.rv += dif * suave(dt, c.drift ? 1.75 : agua ? 3.4 : 10 * F.pega); dif = angDif(c.h, c.rv); if (Math.abs(dif) > .95) { c.rv = c.h - Math.sign(dif) * .95; dif = Math.sign(dif) * .95; }
  c.lado = ab * Math.sin(dif); if (c.drift) c.dPts += Math.abs(c.lado) * dt * 9;
  const x0 = c.x, z0 = c.z; c.x += Math.sin(c.rv) * c.vel * dt; c.z += Math.cos(c.rv) * c.vel * dt;
  let bat = false; const curto = estado.veic !== 'carro', alt = c.y || 0;
  for (let i = 0; i < 2; i++) { const s = curto ? (i ? -.6 : .8) : i ? -1.2 : 1.2, q = pontaCarro; q.x = c.x + Math.sin(c.h) * s; q.z = c.z + Math.cos(c.h) * s; q.y = alt; q.agua = agua; const ox = q.x, oz = q.z; if (colide(q, curto ? .7 : 1.05)) { c.x += q.x - ox; c.z += q.z - oz; bat = true; } }
  if (bat) { // perde só a parte da velocidade que ia contra a parede, uma vez por impacto
    const passo = ab * dt || 1, perda = lim(1 - Math.hypot(c.x - x0, c.z - z0) / passo, 0, 1);
    if (!raspando) { batida(ab * (.25 + perda)); c.vel *= 1 - .6 * perda; if (perda > .35) c.drift = 0; } raspando = true; c.vel *= Math.exp(-(.5 + 5 * perda) * dt); c.rv += angDif(c.h, c.rv) * suave(dt, 8);
  } else raspando = false;
  const nT = agua ? 0 : transito.length, nP = perseguidores.length, nO = nT + nP + (agua && fugitivo ? 1 : 0);
  for (let i = 0; i < nO; i++) { const o = i < nT ? transito[i] : i < nT + nP ? perseguidores[i - nT] : fugitivo; const d = dist(o, c); if (d < 3 && d > .01 && alt < 1.25) { const nx = (c.x - o.x) / d, nz = (c.z - o.z) / d; c.x += nx * (3 - d) * .6; c.z += nz * (3 - d) * .6; o.x -= nx * (3 - d) * .4; o.z -= nz * (3 - d) * .4; const imp = Math.abs(c.vel - o.vel * Math.cos(c.h - o.h)); batida(imp); if (imp > 3) { c.vel *= .8; o.vel *= .5; } if (imp > 9 && transito.includes(o)) apronta(.45); } }
  // efeitos
  const tras = (l, a) => naTras.set(c.x - Math.sin(c.h) * 1.5 + Math.cos(c.h) * l, a + alt, c.z - Math.cos(c.h) * 1.5 - Math.sin(c.h) * l);
  if (agua) { if (!ar && ab > 5 && Math.random() < dt * (10 + ab)) grafico.particula('respingo', tras((Math.random() - .5) * 1.4, .25), 2); }
  else if (!ar && ab > 7 && Math.abs(c.lado) > 2.2) { if (Math.random() < dt * 34) grafico.particula('fumaca', tras((Math.random() - .5) * 1.6, .2), 1); const fr = lim(Math.abs(c.lado) / 9, .25, 1); if (grafico.marcaPneu && (c.marca = (c.marca || 0) + ab * dt) > .7) { c.marca = 0; for (let l = curto ? 0 : .75, k = curto ? 1 : 2; k--; l = -l) { const q = tras(l, 0); grafico.marcaPneu(q.x, q.z, c.rv, fr); } } }
  if (turbo && Math.random() < dt * 30) grafico.particula(agua ? 'respingo' : 'turbo', tras((Math.random() - .5) * .7, .4), 1);
  const frente = chao(c.x + Math.sin(c.h), c.z + Math.cos(c.h)), re = chao(c.x - Math.sin(c.h), c.z - Math.cos(c.h)); c.pit = (c.pit || 0) + ((ar ? lim(-c.vy * .045, -.35, .3) : -Math.atan2(frente - re, 2) - (agua ? lim(ab / 28, 0, 1) * .1 : 0)) - (c.pit || 0)) * suave(dt, 9);
  poe(carro, c); carro.grupo.rotation.order = 'YXZ'; carro.grupo.rotation.x = c.pit; const inclina = curto ? c.dir * k * (.28 + ab * .008) : 0; carro.grupo.rotation.z = curto ? 0 : -c.dir * lim(ab / 25, 0, 1) * .05;
  if (agua) carro.grupo.position.y = alt + Math.sin(estado.t * 2.1 + c.x * .1) * .06 - .02;
  carro.animar(dt, { vel: c.vel, direcao: c.drift ? angDif(c.h, c.rv) * .8 : -c.dir, freio: e.y < 0 || (mao && !c.drift), noite: escuro(), inclina, ar });
}
function anda(dt) {
  const p = eu(), e = parado ? semEixo : controles.eixo, m = Math.min(1, Math.hypot(e.x, e.y));
  const max = controles.segurando('correr') ? 7 : 4.6; p.vel += (m * max - p.vel) * suave(dt, 9);
  if (m > .1) { const s = Math.sin(estado.camH), c = Math.cos(estado.camH), dx = s * e.y - c * e.x, dz = c * e.y + s * e.x; p.h += angDif(Math.atan2(dx, dz), p.h) * suave(dt, 12); }
  p.x += Math.sin(p.h) * p.vel * dt; p.z += Math.cos(p.h) * p.vel * dt; colide(p, .4); chaoAndado += p.vel * dt; if (chaoAndado > (p.vel > 5.5 ? 1.25 : .82)) { chaoAndado = 0; som.efeito('passo'); }
  if (!(p.y > .8)) foraDoCarro(p); p.noAr = salta(p, dt, 5, !parado);
}
function segue(o, alvo, longe, max, dt) {
  const d = dist(o, alvo); if (d > 45) { o.x = alvo.x - Math.sin(alvo.h) * 3; o.z = alvo.z - Math.cos(alvo.h) * 3; }
  const v = d > longe ? Math.min(max, (d - longe) * 2.2 + .8) : 0; o.vel += (v - o.vel) * suave(dt, 6);
  if (d > .3) o.h += angDif(Math.atan2(alvo.x - o.x, alvo.z - o.z), o.h) * suave(dt, 7);
  o.x += Math.sin(o.h) * o.vel * dt; o.z += Math.cos(o.h) * o.vel * dt; colide(o, .35);
  foraDoCarro(o);
}
function foraDoCarro(o) { // caixa do carro, com folga
  const c = estado.carro, dx = o.x - c.x, dz = o.z - c.z, sn = Math.sin(c.h), cs = Math.cos(c.h); let f = dx * sn + dz * cs, l = dx * cs - dz * sn;
  if (Math.abs(f) > 2.4 || Math.abs(l) > 1.25) return;
  if (2.4 - Math.abs(f) < 1.25 - Math.abs(l)) f = 2.4 * (Math.sign(f) || 1); else l = 1.25 * (Math.sign(l) || 1);
  o.x = c.x + f * sn + l * cs; o.z = c.z + f * cs - l * sn;
}
function sentar() { [mEu(), mPar(), bolt].forEach((q, i) => { carro.grupo.add(q.grupo); q.grupo.position.copy(carro.assentos[i]); q.grupo.rotation.set(0, 0, 0); }); }
const poseVeic = () => carro.pose === 'moto' ? 'moto' : 'sentado';
function entra() { estado.modo = 'carro'; sentar(); controles.modo('carro'); estado.camH = estado.carro.h; }
function sai() {
  const c = estado.carro; c.vel = 0; c.drift = 0; c.turbo = 0; c.y = 0; carro.grupo.rotation.x = 0; estado.modo = 'pe'; controles.modo('pe');
  [[eu(), mEu(), 2.3, 0], [par(), mPar(), -2.3, 0], [estado.bolt, bolt, 2.3, -2]].forEach(([o, m, l, f]) => { o.x = c.x + Math.cos(c.h) * l + Math.sin(c.h) * f; o.z = c.z - Math.sin(c.h) * l + Math.cos(c.h) * f; o.h = c.h; o.vel = o.y = o.vy = 0; colide(o, .4); cena.add(m.grupo); poe(m, o); });
}

/** Troca o veículo inteiro ('carro' | 'moto' | 'jetski'). onde: {x,z,h}. */
const PIER = { x: -56, z: -120, h: Math.PI / 2 }, NAGUA = { x: -56, z: -188, h: Math.PI };
function trocaVeiculo(tipo, onde) {
  const saiDaAgua = naAgua() && tipo !== 'jetski'; if (tipo !== estado.veic) {
    const v = carro; [ela, ele, bolt].forEach(p => cena.add(p.grupo)); cena.remove(v.grupo); estado.veic = tipo; carro = tipo === 'carro' ? criarCarro(visual.carro.tipo, visual.carro.cor, visual.carro) : criarCarro(tipo, visual.carro.cor, {}); cena.add(carro.grupo); v.soltar?.();
  }
  const o = onde || (tipo === 'jetski' ? NAGUA : saiDaAgua ? PIER : null), c = estado.carro; Object.assign(c, { vel: 0, lado: 0, dir: 0, y: 0, vy: 0, drift: 0, turbo: 0, pit: 0, piso: 0 }); if (o) Object.assign(c, { x: o.x, z: o.z, h: o.h || 0 }); c.rv = c.h; colide(c, 1.3); poe(carro, c); carro.grupo.rotation.x = 0;
  if (tipo === 'jetski' || estado.modo === 'carro') entra(); $('radio').hidden = true;
}
function trocaQuem(q) { if (estado.quem === q) return; const c = estado.modo === 'carro'; estado.quem = q; if (c) sentar(); else estado.camH = eu().h; document.body.dataset.quem = q; }

// ---------- câmera ----------
const camFoco = new V3(), camAlvo = new V3(); // reaproveitados: a câmera roda a cada quadro
const dentroDePredio = (x, z) => { for (const c of COLISORES) if (!c.baixo && x > c.x0 - .4 && x < c.x1 + .4 && z > c.z0 - .4 && z < c.z1 + .4) return true; return false; };
let tremor = 0; const olhar = new V3(0, 1, 0); let cenaCam = null;
function moveCamera(dt) {
  const p = jogador(), car = estado.modo === 'carro', cm = controles.cam, rap = car ? lim(p.vel / ficha().max, 0, 1.25) : 0; // rap: 0 parado, 1 na máxima, mais no turbo
  estado.camH -= cm.dx * .006; estado.camV = lim(estado.camV + cm.dy * .004, .06, 1.1); if (cm.dx || cm.dy) ultCam = estado.t; cm.dx = cm.dy = 0;
  if (car && estado.t - ultCam > 1.2) { estado.camH += angDif((p.drift ? p.rv + angDif(p.h, p.rv) * .35 : p.h) + (p.vel < -2 ? Math.PI : 0), estado.camH) * suave(dt, 3.2); estado.camV += (.25 - rap * .1 - estado.camV) * suave(dt, 1.5); }
  else if (!car && p.vel > 1 && estado.t - ultCam > 1.6) estado.camH += angDif(p.h, estado.camH) * suave(dt, .9);
  const retrato = camera.aspect < 1, d = (car ? (estado.veic === 'carro' ? 6.9 : 5.6) - rap * .7 + (p.turbo > 0 ? .9 : 0) : 4.4) * (retrato ? 1.32 : 1.12), alt = (car ? 1.5 - rap * .25 : 1.45) + (p.y || 0) * .7;
  let h = estado.camH, vv = estado.camV, dd = d, foco = camFoco.set(p.x, alt, p.z);
  if (cenaCam) { h = p.h + cenaCam.h + Math.sin((estado.t - cenaCam.t) * .25) * .3; vv = cenaCam.v; dd = cenaCam.d; if (cenaCam.baixo) foco.y -= cenaCam.baixo; if (!car) { foco.x += Math.sin(p.h) * .5; foco.z += Math.cos(p.h) * .5; } }
  // não deixa a câmera entrar em prédio
  for (let k = 1; k <= 8; k++) { const q = dd * k / 8, x = foco.x - Math.sin(h) * Math.cos(vv) * q, z = foco.z - Math.cos(h) * Math.cos(vv) * q; if (dentroDePredio(x, z)) { dd = Math.max(1.6, dd * (k - 1) / 8); break; } }
  const alvo = camAlvo.set(foco.x - Math.sin(h) * Math.cos(vv) * dd, foco.y + Math.sin(vv) * dd + .3, foco.z - Math.cos(h) * Math.cos(vv) * dd);
  if (camera.position.distanceTo(alvo) > 40) { camera.position.copy(alvo); olhar.copy(foco); } else { camera.position.lerp(alvo, suave(dt, car ? 9 : 11)); olhar.lerp(foco, suave(dt, 14)); }
  carro.grupo.visible = !(cenaCam && !car && camera.position.distanceTo(carro.grupo.position) < 5.5); tremor *= Math.exp(-6 * dt); if (car && rap > .72 && !(p.y > .1)) tremor = Math.max(tremor, (rap - .72) * .09); if (tremor > .01) { camera.position.x += (Math.random() - .5) * tremor; camera.position.y += (Math.random() - .5) * tremor; }
  luzRosto.position.lerpVectors(camera.position, olhar, .45); luzRosto.position.y += .5; const lr = escuro() ? (car ? 3 : 7) : 0; luzRosto.intensity += (lr - luzRosto.intensity) * suave(dt, 3);
  camera.lookAt(olhar); const fov = (retrato ? 57 : 48) + (car && !cenaCam ? rap ** 1.6 * 12 + (p.turbo > 0 ? 5 : 0) : 0);
  // ângulo aberto demais estica o que está perto da borda
  if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * suave(dt, 4); camera.updateProjectionMatrix(); }
}
let ultCam = -9;

// ---------- marcadores ----------
const geoAnel = new THREE.CylinderGeometry(1, 1, 5, 28, 1, true);
function criaMarcador(x, z, raio, cor = '#ffcf4a', forca = .75) {
  const m = new THREE.Mesh(geoAnel, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(cor) }, f: { value: forca } }, vertexShader: 'varying float a;void main(){a=1.-uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float a;uniform vec3 c;uniform float f;void main(){gl_FragColor=vec4(c,a*a*f);}' }));
  m.scale.set(raio, 1, raio); m.position.set(x, 2.5, z); cena.add(m); const o = { x, z, raio, cor, m }; marcas.push(o); return o;
}
const acesas = []; let deitaBolt = false;
const marcas = []; const tiraMarca = o => { const i = marcas.indexOf(o); if (i >= 0) { marcas.splice(i, 1); cena.remove(o.m); o.m.material.dispose(); } };
const geoCor = (() => { const s = new THREE.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(-1, .1, -.6, .75, 0, .35); s.bezierCurveTo(.6, .75, 1, .1, 0, -.5); return new THREE.ExtrudeGeometry(s, { depth: .22, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 }); })();
const matCor = new THREE.MeshStandardMaterial({ color: '#ff3560', emissive: '#c4123c', emissiveIntensity: .7, roughness: .3 });
const itens = [];

// ---------- missões ----------
class Falha extends Error {}
let falhaPendente = null;
let esperas = [], crono = null, parado = false, vigia = null, rodada = 0;
const espera = tick => new Promise((ok, erro) => { if (falhaPendente) { const m = falhaPendente; falhaPendente = null; return erro(new Falha(m)); } esperas.push({ tick, ok, erro }); });
function limpaMissao() { j.parando = false; ofertas = []; tiraFiguras(); npcs.splice(0).forEach(n => dispensa(n.m)); cones.splice(0).forEach(m => { cena.remove(m); m.geometry.dispose(); }); tiraFugitivo(); gritos = null; if (estado.veic !== 'carro') trocaVeiculo('carro'); estado.sorrateiro = false; filaPapo = []; deitaBolt = false; acesas.splice(0).forEach(m => cena.remove(m)); proxima = null; falhaPendente = null; $('preto').classList.remove('on'); esperas = []; crono = null; vigia = null; parado = false; cenaCam = null; estado.acaoEla = estado.acaoEle = null;[...marcas].forEach(tiraMarca); itens.splice(0).forEach(i => cena.remove(i.m)); tiraPerseguidores(); tretaPresa = tretaLivre = 0; estado.treta = 0; fechaFala(); $('objetivo').hidden = $('barra').hidden = $('crono').hidden = $('mini').hidden = $('escolha').hidden = true; }
// Quem sai de cena fica guardado e volta depois: montar uma pessoa do zero no meio do jogo dava um engasgo.
const camarins = new Map(); const elenco = nome => { const l = camarins.get(nome), m = l?.pop() || criarNpc(nome); if (!m.nomeNoElenco) separa(m.grupo); m.nomeNoElenco = nome; return m; };
const dispensa = m => { cena.remove(m.grupo); const l = camarins.get(m.nomeNoElenco) || []; if (l.length < 2) { l.push(m); camarins.set(m.nomeNoElenco, l); } else m.soltar?.(); };
let figuras = [], fugitivo = null, gritos = null; const npcs = [], cones = [];
function tiraFugitivo() { if (!fugitivo) return; cena.remove(fugitivo.c.grupo); fugitivo.c.soltar?.(); const i = marcas.indexOf(fugitivo.marca); if (i >= 0) tiraMarca(fugitivo.marca); fugitivo = null; }
/** Cria perseguidores atrás dela, na mesma rua (ou no rio). */
function soltaPerseguidores(n, tipo, max) {
  const c = jogador(), agua = naAgua(); for (let i = 0; i < n; i++) {
    const k = criarCarro(agua ? 'jetski' : tipo, agua ? '#f4f4f0' : '#f4f4f0'); cena.add(k.grupo); const at = 34 + i * 9 + perseguidores.length * 6; let nx, nz;
    if (agua) { nx = c.x - Math.sin(c.h) * at + i * 6; nz = lim(c.z - Math.cos(c.h) * at, LIM_AGUA.z0 + 5, LIM_AGUA.z1 - 5); }
    else { const iz = maisPerto(VIAS_Z, c.z), ix = maisPerto(VIAS_X, c.x), emX = Math.abs(c.z - VIAS_Z[iz]) <= Math.abs(c.x - VIAS_X[ix]); if (emX) { nz = VIAS_Z[iz]; const l = Math.sin(c.h) >= 0 ? -1 : 1; nx = c.x + l * at; if (Math.abs(nx) > 166) nx = c.x - l * at; } else { nx = VIAS_X[ix]; const l = Math.cos(c.h) >= 0 ? -1 : 1; nz = c.z + l * at; if (nz > 126 || nz < -126) nz = c.z - l * at; } }
    perseguidores.push({ c: k, tipo, x: nx, z: nz, h: Math.atan2(c.x - nx, c.z - nz), vel: 8, max, agua, ini: [nx, nz] });
  }
}
const tiraPerseguidores = () => { perseguidores.splice(0).forEach(p => { cena.remove(p.c.grupo); p.c.soltar?.(); }); som.sirene(false); gritos = null; };
// ---------- treta: a polícia no rolê livre ----------
let tretaLivre = 0, tretaPresa = 0;
const maisProximo = () => { const p = jogador(); let m = Infinity; for (const o of perseguidores) m = Math.min(m, dist(o, p)); return m; };
function apronta(q) { if (!estado.livre || naAgua()) return; const antes = Math.floor(estado.treta); estado.treta = Math.min(4, estado.treta + q); tretaLivre = 0; if (Math.floor(estado.treta) > antes) { som.sirene(true); soltaPerseguidores(1, 'viatura', 13 + estado.treta * 1.1); papo('policia', true); } }
function cuidaTreta(dt) {
  if (!estado.livre) return; const n = Math.floor(estado.treta); if (!perseguidores.length) { if (estado.treta > 0) estado.treta = Math.max(0, estado.treta - dt * .03); return; }
  const p = jogador(), d = maisProximo(); tretaLivre = d > 46 ? tretaLivre + dt : 0; tretaPresa = d < 5.5 && Math.abs(p.vel) < 4 ? tretaPresa + dt : Math.max(0, tretaPresa - dt);
  j.barra(tretaPresa > .4 ? 'Acelera, tão te pegando!' : d > 46 ? 'Sumindo do radar...' : 'Patrulha na cola: ' + Math.round(d) + ' m', tretaPresa > .4 ? tretaPresa / 3 : tretaLivre / 5);
  if (tretaLivre > 5) { tiraPerseguidores(); estado.treta = Math.max(0, n - 1); if (estado.treta >= 1) { soltaPerseguidores(Math.floor(estado.treta), 'viatura', 13.5); som.sirene(true); tretaLivre = 0; destaca('Treta caiu!'); } else { estado.treta = 0; j.barra(null); destaca('Despistou!'); som.efeito('vitoria'); } }
  else if (tretaPresa > 3) { tretaPresa = 0; estado.treta = 0; tiraPerseguidores(); j.barra(null); som.efeito('falha'); aviso('Multa!', MULTAS[Math.floor(Math.random() * MULTAS.length)], 4); }
}
const MULTAS = ['Pena: ouvir três piadas do Gabriel sem revirar o olho.', 'Pena: lavar a tigela do Bolt com carinho.', 'O policial aceitou o pedido de desculpas do Bolt.', 'Pena: dividir a sobremesa. Pra Marina, a mais dura de todas.', 'O bloquinho de multa acabou. Liberados, mas com cara feia.'];
function tiraFiguras() { figuras.forEach(f => dispensa(f.m)); figuras = []; }
function chamaFigurante(nome) { // aparece perto de quem joga e olha pra ela
  const fixo = npcs.find(q => q.nome === nome); if (fixo && dist(fixo, jogador()) < 16) return fixo; let f = figuras.find(q => q.nome === nome); const p = jogador();
  if (!f || dist(f, p) > 14) { if (f) { dispensa(f.m); figuras = figuras.filter(q => q !== f); }
    const car = estado.modo === 'carro', a = p.h + (car ? -1.35 : .95) + figuras.length * (car ? -.5 : .55), r = car ? 3.1 : 2.3; f = { nome, m: elenco(nome), x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r, h: 0 }; colide(f, .45); f.h = Math.atan2(p.x - f.x, p.z - f.z); figuras.push(f); cena.add(f.m.grupo); poe(f.m, f); }
  return f;
}
function falhar(motivo) { const es = esperas; falhaPendente = es.length || motivo === 'troca' ? null : motivo; esperas = []; es.forEach(e => e.erro(new Falha(motivo))); }
const ponto = p => typeof p === 'string' ? LUGARES[p] : p;
let ultAviso = -9;
function podePegar(op) { // o que é a pé avisa em vez de ignorar
  if (!op.aPe || estado.modo === 'pe') return true; if (estado.t - ultAviso > 5) { ultAviso = estado.t; aviso('Sai do carro', 'Essa parte é a pé', 1.8); } return false;
}
function chamaCarro() { // traz o carro para perto, num lugar livre
  const p = eu(), c = estado.carro; for (const d of [3.6, 5, 7]) for (let k = 0; k < 8; k++) { const a = estado.camH + 1.6 + k * .785, q = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }, x = q.x, z = q.z; if (colide(q, 2.6) || transito.some(o => dist(o, { x, z }) < 5)) continue; const naX = VIAS_Z.some(v => Math.abs(v - z) < 7); Object.assign(c, { x, z, h: naX ? Math.PI / 2 : 0, vel: 0, lado: 0, dir: 0 }); c.rv = c.h; poe(carro, c); som.efeito('buzina'); grafico.particula('poeira', new V3(x, .4, z), 14); return; }
}
const NOMES = { ela: 'Marina, a Pitomba', ele: 'Gabriel', bolt: 'Bolt, o cachorro' };
let fala = null;
function abreFala(quem, dito, dur) { texto('quem', NOMES[quem] || quem); texto('dito', dito); $('fala').dataset.q = NOMES[quem] ? quem : 'outro'; $('fala').hidden = false; fala = { fim: estado.t + dur }; depois(() => (quem === 'bolt' ? som.efeito('latido') : som.voz(quem, dito))); } // montar a voz cria dezenas de nós de áudio
function fechaFala() { $('fala').hidden = true; fala = null; }

const j = {
  /** Fala na tela; a promessa termina quando some. Não trava os controles. */
  falar(quem, texto) { const q = j._falar(quem, texto); q.catch(() => {}); return q; },
  async _falar(quem, texto) { filaPapo = []; abreFala(quem, texto, 1.3 + texto.length * .05); if (!NOMES[quem] && !perseguidores.length && Math.abs(jogador().vel) < 5) chamaFigurante(quem).m.falando = 1.3 + texto.length * .05; const f = fala; await espera(() => fala !== f || estado.t >= f.fim); if (fala === f) fechaFala(); },
  /** Texto do objetivo no topo. */
  objetivo(texto) { $('objetivo').textContent = texto; $('objetivo').hidden = !texto; if (texto) som.efeito('toque'); },
  /** Vai até um lugar ('cinema' ou {x,z}). op: {tempo: segundos (falha se acabar), raio=7, aPe, deCarro} */
  async irAte(lugar, op = {}) {
    const p = ponto(lugar), m = criaMarcador(p.x, p.z, op.raio || 7);
    if (op.tempo) j.cronometro(op.tempo);
    await espera(() => { const o = jogador(); return dist(o, m) < m.raio && podePegar(op); }); // deCarro é só sugestão: a pé também vale
    tiraMarca(m); if (op.tempo) crono = null; som.efeito('moeda'); j.objetivo('');
  },
  /** Cronômetro solto: falha ao zerar. cronometro(0) desliga. */
  cronometro(s) { crono = s ? { resta: s } : null; },
  /** Coleta corações em pontos [{x,z}...], em qualquer ordem. op: {tempo, aPe, deCarro} */
  async coletar(pontos, op = {}) {
    if (op.tempo) j.cronometro(op.tempo);
    const meus = pontos.map(p => { const g = ITENS.includes(op.tipo) ? criarItem(op.tipo) : new THREE.Mesh(geoCor, matCor); g.position.set(p.x, 1.3, p.z); g.scale.setScalar(1.25); cena.add(g); const i = { ...p, m: g, raio: 3.8 }; itens.push(i); return i; }); let n = 0;
    const nome = op.nome || 'Corações'; j.barra(nome + ': 0 de ' + meus.length, 0);
    await espera(() => { const o = jogador(); for (const i of meus) if (!i.ok && dist(o, i) < i.raio && podePegar(op)) { i.ok = true; n++; if (op.tipo === 'lanterna') { i.m.material = matAceso; i.m.position.y = 1.9; acesas.push(i.m); } else cena.remove(i.m); itens.splice(itens.indexOf(i), 1); som.efeito('moeda'); grafico.particula('coracao', new V3(i.x, 1.5, i.z), 10); j.barra(`${nome}: ${n} de ${meus.length}`, n / meus.length); } return n === meus.length; });
    if (op.tempo) crono = null; j.barra(null); j.objetivo('');
  },
  /** Fuga de carro: n perseguidores. Escapa ficando longe por uns segundos. Falha se for alcançado parado. */
  async _fugir(n = 2, op = {}) {
    const c = jogador(); som.sirene(op.tipo !== 'raivoso'); soltaPerseguidores(n, op.tipo || 'perseguidor', op.vel || 15); gritos = op.gritos?.length ? { l: [...op.gritos], q: op.nome || (op.tipo === 'raivoso' ? 'Raivoso' : op.tipo === 'viatura' ? 'Policial' : 'Fiscal'), t: estado.t + 3 } : null;
    let livre = 0, preso = 0, visto = false, desde = estado.t; const precisa = Math.min(5, op.segundos || 5);
    await espera(dt => { const d = maisProximo(); const ja = estado.t - desde; if (d < 45 || ja > 9) visto = true; if (ja > 15) perseguidores.forEach(p => { p.max = Math.max(7.5, p.max - .25 * dt); });
      if (visto && d > 36) livre += dt; if (ja > 55) livre = precisa; preso = d < 5.5 && Math.abs(jogador().vel) < 5 ? preso + dt : Math.max(0, preso - dt); j.barra(preso > .4 ? 'Acelera, tão te pegando!' : d > 36 ? 'Sumindo do radar...' : 'Foge! Distância: ' + Math.round(d) + ' m', livre / precisa); if (preso > 3) { preso = 0; aviso('Quase!', 'Acelera e dobra na esquina', 2.2); som.efeito('falha'); perseguidores.forEach(p => { [p.x, p.z] = p.agua ? [lim(c.x - Math.sin(c.h) * 55, -290, 290), lim(c.z - Math.cos(c.h) * 55, -320, -155)] : Math.hypot(p.ini[0] - c.x, p.ini[1] - c.z) > 40 ? p.ini : [c.x > 0 ? -160 : 160, c.z > 0 ? -40 : 40]; p.no = null; p.max = Math.max(8, p.max - 1.5); p.vel = 4; }); } return livre >= precisa; });
    tiraPerseguidores(); j.barra(null); j.objetivo('');
  },
  fugir(n, op) { return j._fugir(n, op); },
  /** Polícia por nível de treta (1 a 5), até sumir do radar. */
  async despistar(op = {}) { const n = lim(op.nivel || 2, 1, 5); $('treta').dataset.fixo = n; try { await j._fugir(Math.min(4, Math.ceil(n * .8)), { tipo: 'viatura', vel: 13 + n * .7, gritos: op.gritos || ['Encosta aí, por gentileza!', 'Eu só tenho mais uma folha de multa!', 'Isso é falta de educação no trânsito!'], ...op }); } finally { delete $('treta').dataset.fixo; } },
  /** Persegue alguém que foge pelas ruas ou pelo rio. Ficar a menos de 9 m por 3 s vence. */
  async alcancar(op = {}) {
    const p = jogador(), agua = naAgua(), k = criarCarro(agua ? 'jetski' : op.tipo || 'raivoso', op.cor || '#6a7a3a'); cena.add(k.grupo); let ix = maisPerto(VIAS_X, p.x), iz = maisPerto(VIAS_Z, p.z);
    const f = fugitivo = { c: k, agua, base: op.vel || 13, vel: 6, h: p.h, x: p.x + Math.sin(p.h) * 30, z: p.z + Math.cos(p.h) * 30, ix, iz, d: [0, 0] };
    if (agua) f.alvo = null; else { const l = VIAS_X.flatMap((x, a) => VIAS_Z.map((z, b) => ({ x, z, a, b }))).filter(q => dist(q, p) > 22).sort((a, b) => dist(a, p) - dist(b, p))[0]; Object.assign(f, { x: l.x, z: l.z, ix: l.a, iz: l.b }); fogeRumo(f); f.h = Math.atan2(f.d[0], f.d[1]); }
    f.marca = criaMarcador(f.x, f.z, 1.6, '#ff5f3a'); if (op.tempo) j.cronometro(op.tempo); gritos = op.gritos?.length ? { l: [...op.gritos], q: op.nome || 'Fujão', t: estado.t + 4 } : null; let perto = 0; const t0 = estado.t;
    await espera(dt => { const d = dist(f, jogador()); f.lento = lim((estado.t - t0 - 35) / 40, 0, .5); perto = d < 9 ? perto + dt : Math.max(0, perto - dt * .4); j.barra(d < 9 ? 'Cola nele!' : `${op.nome || 'Fujão'}: ${Math.round(d)} m`, perto / 3); return perto >= 3; });
    if (op.tempo) crono = null; tiraFugitivo(); gritos = null; som.efeito('moeda'); j.barra(null); j.objetivo('');
  },
  /** Soma pontos de drift. */
  async drift(pontos = 200, op = {}) { const a = estado.driftPts; if (op.tempo) j.cronometro(op.tempo); await espera(() => { const v = estado.driftPts - a + (estado.carro.drift ? estado.carro.dPts : 0); j.barra(`Drift: ${Math.round(Math.min(v, pontos))} de ${pontos}`, v / pontos); return estado.driftPts - a >= pontos; }); if (op.tempo) crono = null; j.barra(null); j.objetivo(''); },
  /** Dá n saltos em rampa. */
  async saltar(n = 1, op = {}) { const a = estado.saltos, m = (naAgua() ? RAMPAS_AGUA : RAMPAS).map(q => criaMarcador(q.x - Math.sin(q.h) * 7, q.z - Math.cos(q.h) * 7, 2.4, '#4ad0ff')); if (op.tempo) j.cronometro(op.tempo); await espera(() => { const v = estado.saltos - a; j.barra(`Saltos: ${v} de ${n}`, v / n); return v >= n; }); if (op.tempo) crono = null; m.forEach(tiraMarca); j.barra(null); j.objetivo(''); },
  /** A pé: pega o item sem ficar no cone de visão dos guardas. Ser visto devolve ao ponto de partida. */
  async furtivo(alvo, op = {}) {
    const a0 = { ...lugarDe(eu()) }, it = ITENS.includes(op.item) ? criarItem(op.item) : new THREE.Mesh(geoCor, matCor); it.position.set(alvo.x, 1.2, alvo.z); it.scale.setScalar(1.2); cena.add(it); const marca = { x: alvo.x, z: alvo.z, m: it }; itens.push(marca);
    const gs = (op.guardas || []).map((g, i) => { const n = { nome: op.nome || 'Garçom', m: elenco(op.nome || 'Garçom'), x: g.x, z: g.z, h: g.h || 0, h0: g.h || 0, giro: g.giro ?? .9, f: i * 1.7, parado: true }; cena.add(n.m.grupo); poe(n.m, n); npcs.push(n); const q = new THREE.Mesh(new THREE.CircleGeometry(8.5, 20, Math.PI / 2 - .42, .84).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd23d', transparent: true, opacity: .28, depthWrite: false })); q.position.y = .07; cena.add(q); cones.push(q); n.cone = q; return n; });
    let visto = 0; estado.sorrateiro = true; { const p = eu(); p.h = a0.h = estado.camH = Math.atan2(alvo.x - p.x, alvo.z - p.z); } // começa olhando pro alvo e pros guardas
    try { await espera(dt => {
      const p = eu(); let ve = false; for (const g of gs) { g.f += dt; g.h = g.h0 + Math.sin(g.f * .7) * g.giro; g.cone.position.x = g.x; g.cone.position.z = g.z; g.cone.rotation.y = g.h; const d = dist(g, p); if (d < 8.5 && Math.abs(angDif(Math.atan2(p.x - g.x, p.z - g.z), g.h)) < .42) ve = true; }
      visto = ve ? visto + dt * (p.vel > 5 ? 1.7 : 1) : Math.max(0, visto - dt * .6); gs.forEach(g => g.cone.material.color.set(ve ? '#ff4a3a' : '#ffd23d')); j.barra(visto > 0 ? 'Tão te vendo!' : 'Na encolha, sem entrar no amarelo', visto / .9);
      if (visto > .9) { visto = 0; som.efeito('falha'); aviso('Te viram!', 'Volta e tenta de novo, na encolha', 2); Object.assign(p, a0, { vel: 0 }); estado.camH = a0.h; }
      return estado.modo === 'pe' && dist(p, alvo) < 1.9; }); }
    finally { estado.sorrateiro = false; cena.remove(it); const i = itens.indexOf(marca); if (i >= 0) itens.splice(i, 1); }
    gs.forEach(g => { cena.remove(g.cone); g.cone.geometry.dispose(); cones.splice(cones.indexOf(g.cone), 1); }); som.efeito('moeda'); j.barra(null); j.objetivo('');
  },
  /** Deixa um personagem parado num lugar até a missão acabar. */
  npc(nome, o) { const n = { nome, m: elenco(nome), x: o.x, z: o.z, h: o.h || 0, y: o.y || 0 }; if (o.z > LIM_AGUA.z1) colide(n, .45); cena.add(n.m.grupo); poe(n.m, n); npcs.push(n); return n; },
  /** Troca de veículo com fade: 'carro' | 'moto' | 'jetski'. */
  async veiculo(tipo, onde) { await j.fade(() => { trocaVeiculo(tipo, onde); if (tipo !== 'carro' && estado.modo !== 'carro') entra(); }); },
  /** Toca rápido para encher a barra. op: {titulo, botao, acaoEla, acaoEle, dificuldade: 1 fácil..3} */
  async toque(op = {}) {
    parado = true; estado.acaoEla = op.acaoEla || null; estado.acaoEle = op.acaoEle || null; cenaCam = op.bolt ? { h: 1.45, v: .26, d: 3.1, t: estado.t, baixo: .55 } : { h: 1.35, v: .16, d: 3.7, t: estado.t }; deitaBolt = !!op.bolt; let v = .15; const t0 = estado.t; const b = $('minibotao');
    $('minititulo').textContent = op.titulo || 'Toca rápido!'; b.textContent = op.botao || 'Vai!'; $('mini').hidden = false;
    const bate = e => { e.preventDefault(); v += .07; som.efeito('toque'); const o = jogador(); grafico.particula('coracao', new V3(o.x, 2.1, o.z), 1); if (Math.random() < .2) som.efeito('risada'); }; b.addEventListener('pointerdown', bate);
    try { await espera(dt => { v = Math.max(0, v - dt * (.07 + .06 * (op.dificuldade || 1)) * lim(1 - (estado.t - t0 - 5) / 6, 0, 1)); largura('minifill', v); return v >= 1; }); }
    finally { b.removeEventListener('pointerdown', bate); $('mini').hidden = true; parado = false; cenaCam = null; deitaBolt = false; j.objetivo(''); estado.acaoEla = estado.acaoEle = null; }
  },
  /** Pergunta com opções; devolve o índice tocado. */
  async escolha(pergunta, opcoes) {
    parado = true; j.objetivo(''); if (estado.modo === 'pe') cenaCam = { h: 1.45, v: .14, d: 3.7, t: estado.t }; let r = -1; $('pergunta').textContent = pergunta; $('opcoes').replaceChildren(...opcoes.map((o, i) => { const b = document.createElement('button'); b.textContent = o; b.onclick = () => { r = i; som.efeito('toque'); }; return b; })); $('escolha').hidden = false;
    try { await espera(() => r >= 0); } finally { $('escolha').hidden = true; parado = false; cenaCam = null; } return r;
  },
  /** Pose por alguns segundos com câmera de cena. j.cena(4, {ela:'danca', ele:'danca'}) */
  async cena(seg, op = {}) { parado = true; j.objetivo(''); cenaCam = { h: estado.modo === 'carro' ? 2.4 : 1.2, v: .14, d: estado.modo === 'carro' ? 6 : 3.9, t: estado.t }; estado.acaoEla = op.ela || null; estado.acaoEle = op.ele || null; const f = estado.t + seg; if (op.particula) grafico.particula(op.particula, new V3(jogador().x, 2, jogador().z), 30); await espera(() => estado.t > f); parado = false; cenaCam = null; estado.acaoEla = estado.acaoEle = null; },
  /** Escurece, roda fn (opcional) e volta. */
  async fade(fn) { $('preto').classList.add('on'); let f = estado.t + .6; await espera(() => estado.t > f); fn?.(); f = estado.t + .3; await espera(() => estado.t > f); $('preto').classList.remove('on'); },
  /** Leva os três para um ponto a pé, virados para h. Use dentro de fade(). */
  posiciona(x, z, h) { if (estado.modo === 'carro') sai(); Object.assign(eu(), { x, z, h, vel: 0, y: 0 }); Object.assign(par(), { x: x + Math.sin(h) * 1.05, z: z + Math.cos(h) * 1.05, h: h + Math.PI, vel: 0 }); Object.assign(estado.bolt, { x: x + Math.cos(h) * 1.3, z: z - Math.sin(h) * 1.3, h, vel: 0 }); estado.camH = h; tiraFiguras(); },
  esperar(seg) { const f = estado.t + seg; return espera(() => estado.t > f); },
  /** Pede para sair do carro / entrar no carro e espera. */
  async sairDoCarro() { if (estado.modo === 'pe') return; j.objetivo('Para e desce'); j.parando = true; try { await espera(() => estado.modo === 'pe'); } finally { j.parando = false; } },
  async entrarNoCarro() { if (estado.modo === 'carro') return; j.objetivo('Entra no carro'); await espera(() => estado.modo === 'carro'); },
  /** Regra contínua: fn(dt) devolve texto de falha ou nada. vigiar(null) desliga. */
  vigiar(fn) { vigia = fn; },
  barra(frase, v) { some('barra', frase == null); if (frase != null) { texto('barratxt', frase); largura('barrafill', v || 0); } },
  hora(h) { grafico.setHora(h); som.musica(h === 'madrugada' ? 'noite' : h); estado.desdeHora = estado.t; },
  particula(tipo, n = 20) { const o = jogador(); grafico.particula(tipo, new V3(o.x, 1.8, o.z), n); },
  efeito: n => som.efeito(n),
  get batidas() { return estado.batidas; }, get velocidade() { return Math.abs(jogador().vel) * 3.6; }, get kmh() { return Math.abs(jogador().vel) * KMH; }, get dePe() { return estado.modo === 'pe'; },
};

// ---------- etapas e salvamento ----------
// Cada passo grande da missão (chegar, coletar, fugir, toque, escolha) vai para `etapas`. Para continuar de onde parou,
// a missão roda de novo com uma `fita`: os passos já feitos passam na hora, sem fala nem espera, até o primeiro que falta.
let etapas = [], fita = null, volta0 = null, proxSalva = 6;
for (const nome of ['irAte', 'coletar', 'fugir', 'toque', 'escolha', 'despistar', 'alcancar', 'drift', 'saltar', 'furtivo']) {
  const faz = j[nome];
  j[nome] = async (...a) => {
    if (fita) {
      const v = fita.shift(); etapas.push(v); if (nome === 'coletar' && a[1]?.tipo === 'lanterna') a[0].forEach(p => { const m = criarItem('lanterna'); m.material = matAceso; m.position.set(p.x, 1.9, p.z); m.scale.setScalar(1.25); cena.add(m); acesas.push(m); });
      if (!fita.length) { fita = null; $('preto').classList.remove('on'); if (volta0) poeNoLugar(volta0); volta0 = null; j.objetivo(''); } return v ?? undefined;
    }
    const minha = rodada, v = await faz(...a); if (minha === rodada && !estado.livre) { etapas.push(Number.isInteger(v) ? v : null); salva(true); } return v;
  };
}
for (const nome of ['falar', 'cena', 'esperar', 'sairDoCarro', 'entrarNoCarro', 'particula', 'efeito']) { const faz = j[nome]; j[nome] = (...a) => fita ? Promise.resolve() : faz(...a); }
{ const faz = j.fade; j.fade = fn => { if (!fita) return faz(fn); fn?.(); return Promise.resolve(); }; }
const lugarDe = o => ({ x: +o.x.toFixed(1), z: +o.z.toFixed(1), h: +(o.h % 6.2832).toFixed(2) });
const retrato = () => ({ modo: naAgua() && estado.livre ? 'carro' : estado.modo, carro: naAgua() && estado.livre ? PIER : lugarDe(estado.carro), ela: lugarDe(eu()) });
function salva(mostra) {
  proxSalva = estado.t + 8; if (!comecou || fita) return; const foi = salvos.guarda({ ...retrato(), feitas: estado.feitas, puladas: estado.puladas, missao: estado.missao, etapas, hora: grafico.hora, visual, tempo: jogado, quem: quemLivre, bicos: estado.bicos });
  if (mostra) { $('salvo').textContent = foi ? 'Salvo' : 'Este navegador não deixa salvar'; reanima($('salvo')); }
}
function poeNoLugar(s) {
  if (s.carro) Object.assign(estado.carro, s.carro, { vel: 0, lado: 0, dir: 0, y: 0, vy: 0, drift: 0, rv: s.carro.h }); colide(estado.carro, 1.3); poe(carro, estado.carro);
  if (s.modo === 'pe' && s.ela) { if (estado.modo === 'carro') sai(); Object.assign(eu(), s.ela, { vel: 0, y: 0 }); colide(eu(), .4); for (const [o, l] of [[par(), 1.6], [estado.bolt, -1.5]]) { Object.assign(o, { x: s.ela.x + Math.cos(s.ela.h) * l, z: s.ela.z - Math.sin(s.ela.h) * l, h: s.ela.h, vel: 0 }); colide(o, .4); } estado.camH = s.ela.h; }
  else entra();
}
function carrega(n) { // abre uma vaga (ou começa do zero nela) e devolve o que fazer ao fechar o painel
  rodada++; falhar('troca'); limpaMissao(); salvos.usa(n); const s = salvos.abre(n); estado.feitas = s?.feitas || 0; estado.puladas = s?.puladas || []; jogado = s?.tempo || 0; quemLivre = s?.quem || 'ela'; trocaQuem(quemLivre); estado.bicos = s?.bicos || 0; estado.livre = true; estado.missao = -1; etapas = [];
  for (const k in visual) { for (const q in visual[k]) delete visual[k][q]; Object.assign(visual[k], k === 'carro' ? { tipo: 'conversivel', cor: '#c2183f' } : {}, s?.visual?.[k]); } limpaVisual(visual, CATALOGO); ['carro', 'ela', 'ele'].forEach(refaz); salvo = s; return s;
}
function continua() { // do menu: volta exatamente para a etapa e o lugar em que ela parou
  comecou = true; const s = salvo; salvo = null;
  if (!s) return j.hora(grafico.hora), iniciarMissao(0);
  if (s.carro) poeNoLugar(s); if (s.missao >= 0) return iniciarMissao(s.missao, s.etapas, s.carro ? s : null);
  if (!s.carro && s.feitas < MISSOES.length) return iniciarMissao(s.feitas); j.hora(s.hora); ofereceProxima();
}
addEventListener('pagehide', () => estado.rodando && salva());
async function iniciarMissao(i, feitas0 = [], lugar = null) {
  comecou = true;
  const bico = typeof i === 'object', m = bico ? i : MISSOES[i], minha = ++rodada; falhar('troca'); await null; await null; if (minha !== rodada) return; limpaMissao(); estado.missao = bico ? -1 : i; trocaQuem(m.quem === 'ele' || m.quem === 'ela' ? m.quem : bico ? quemLivre : 'ela'); estado.livre = false; estado.batidas = 0; etapas = []; fita = feitas0.length ? [...feitas0] : null; volta0 = fita ? lugar : null; if (fita) $('preto').classList.add('on'); if (!fita) $('preto').classList.remove('on'); if (!bico || m.hora) j.hora(m.hora || 'tarde');
  aviso(m.titulo, fita ? 'Continuando de onde tu parou' : m.resumo, 3.2);
  try {
    await m.rodar(j); if (minha !== rodada) return;
    limpaMissao(); if (bico) estado.bicos++; else { estado.feitas = Math.max(estado.feitas, i + 1); estado.puladas = estado.puladas.filter(p => p !== i); } trocaQuem(quemLivre); etapas = [];
    proxPapo = estado.t + 12; som.efeito('vitoria'); j.particula('confete', 60); estado.livre = true; estado.missao = -1; salva(true);
    aviso(bico ? 'Bico feito' : 'Missão cumprida', bico ? `${m.titulo}. Já são ${estado.bicos}` : m.titulo, 3.4); setTimeout(() => minha === rodada && (i === FIM1 ? carta() : ofereceProxima()), 3600);
  } catch (e) {
    if (minha !== rodada) return; const ate = [...etapas], onde = retrato(); fita = null; limpaMissao(); trocaQuem(quemLivre); estado.livre = true; estado.missao = -1;
    if (!(e instanceof Falha)) console.error(e);
    som.efeito('falha'); painel('Deu ruim', e instanceof Falha ? e.message : 'Bugou aqui, tenta de novo.', [['Tentar de novo', () => { iniciarMissao(i, ate, onde); }], ...(ate.length > 1 ? [['Missão do começo', () => { iniciarMissao(i); }]] : []), ['Dar um rolê', ofereceProxima]]);
  }
}
let proxima = null, ofertas = []; const FIM1 = MISSOES.findIndex(m => m.id === 'mirante');
// A carta é o prêmio da missão 8: quem pulou só lê depois de jogar essa missão.
const temCarta = () => estado.feitas > FIM1 && !estado.puladas.includes(FIM1);
/** Pula o que falta das missões antigas e já começa a primeira nova. As puladas continuam na lista. */
function pulaAntigas() { for (let i = estado.feitas; i <= FIM1; i++) estado.puladas.push(i); estado.feitas = FIM1 + 1; salvo = null; iniciarMissao(FIM1 + 1); }
const botaoPula = () => estado.feitas <= FIM1 ? [['Pular pras missões novas', pulaAntigas]] : [];
function ofereceBicos() { ofertas.forEach(tiraMarca); const l = Object.entries(LUGARES).filter(([k, p]) => p.z > -130 && k !== MISSOES[estado.feitas]?.inicio).sort(() => Math.random() - .5), b = [...BICOS].sort(() => Math.random() - .5); ofertas = b.slice(0, 3).map((q, i) => Object.assign(criaMarcador(l[i][1].x, l[i][1].z, 3.6, '#1f7fd0', .42), { bico: q })); }
function ofereceProxima() { if (proxima) tiraMarca(proxima); proxima = null; ofereceBicos(); if (estado.feitas >= MISSOES.length) return; const m = MISSOES[estado.feitas], p = ponto(m.inicio); proxima = criaMarcador(p.x, p.z, 6, '#ff5f86'); $('objetivo').textContent = `Próxima missão: ${m.titulo}. Vai até: ${LUGARES[m.inicio].nome}`; $('objetivo').hidden = false; }

// ---------- telas ----------
let fimAviso = 0;
function aviso(t, s, seg) { $('avisot').textContent = t; $('avisos').textContent = s || ''; $('aviso').hidden = false; fimAviso = estado.t + seg; }
function painel(titulo, texto, botoes, extra) { estado.rodando = false; controles.mostrar(false); $('hud').hidden = true; $('painel').classList.remove('capa'); $('ptitulo').textContent = titulo; $('ptexto').textContent = texto; $('plista').replaceChildren(...(extra || [])); $('pbotoes').replaceChildren(...botoes.map(([n, f], i) => { const b = document.createElement('button'); b.textContent = n; if (i) b.className = 'b'; b.onclick = () => { som.iniciar(); som.efeito('toque'); f() !== 'fica' && jogar(); }; return b; })); $('painel').hidden = false; som.motor(0, false); }
function jogar() { noMenu = false; comecou = true; camarim.fecha(true); $('painel').classList.remove('capa'); $('painel').hidden = true; $('hud').hidden = false; controles.mostrar(true); estado.rodando = true; som.mudo(mudo); }
let mudo = false, noMenu = true;
function listaMissoes() { return MISSOES.map((m, i) => { const b = document.createElement('button'), ok = i < estado.feitas, da = i <= estado.feitas; b.className = 'mis'; b.disabled = !da; const t = document.createElement('b'), r = document.createElement('span'); t.textContent = m.titulo; r.textContent = estado.puladas.includes(i) ? 'Pulada. Toca pra jogar' : ok ? 'Feita. Toca pra repetir' : da ? m.resumo : 'Trancada'; b.append(t, r); b.onclick = () => { som.iniciar(); iniciarMissao(i); jogar(); }; return b; }); }
function menu() {
  salvo = salvos.abre(salvos.atual); const tem = salvo && (salvo.feitas || salvo.etapas.length || salvo.missao >= 0 || salvo.tempo > 20);
  painel(TITULO, tem ? `mdP ${VERSAO}. ${resumoSalvo(salvo)}.` : 'Tu joga com a Marina, a Pitomba, e às vezes com o Gabriel, o namorado que fala besteira. O Bolt é o cachorro e manda nos dois. mdP ' + VERSAO, [
    [tem ? 'Continuar' : 'Começar', continua], ...botaoPula(),
    ['Rolê livre', () => { comecou = true; estado.livre = true; if (salvo?.carro) poeNoLugar(salvo); j.hora(salvo?.hora || 'noite'); ofereceProxima(); }],
    ...(temCarta() ? [['Ler a carta', () => { carta(); return 'fica'; }]] : []),
    ['Jogos salvos', () => { telaSalvos(menu); return 'fica'; }], ['Camarim e garagem', () => { comecou = true; abreCamarim(menu); return 'fica'; }], ['Missões', () => { missoes(menu); return 'fica'; }], ['Gráfico: ' + NOMEGRAF[desempenho.modo], () => { telaGrafico(menu); return 'fica'; }], ...botaoVira(menu), ...(window.__app?.podeInstalar() ? [['Instalar no celular', () => { window.__app.instalar().then(t => t && painel('Instalar no celular', t, [['Jogos salvos', () => { telaSalvos(menu); return 'fica'; }], ['Voltar', () => { menu(); return 'fica'; }]])); return 'fica'; }]] : []), ['Som e rádio', () => { telaSom(menu); return 'fica'; }]]); $('painel').classList.add('capa');
}
const minutos = s => s < 60 ? 'Menos de 1 min' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + Math.round(s % 3600 / 60) + ' min';
function resumoSalvo(s) { const m = MISSOES[s.missao >= 0 ? s.missao : s.feitas]; return `${s.feitas - (s.puladas?.length || 0)} de ${MISSOES.length} missões feitas. ${s.missao >= 0 ? 'No meio de' : m ? 'Próxima' : 'Zerou o jogo'}${m ? ': ' + m.titulo : ''}. ${minutos(s.tempo)} de jogo`; }
const dom = (tag, classe, ...filhos) => { const e = document.createElement(tag); if (classe) e.className = classe; e.append(...filhos); return e; };
const botaozinho = (texto, faz, classe = 'b') => { const b = dom('button', classe, texto); b.onclick = () => { som.iniciar(); som.efeito('toque'); faz(b); }; return b; };
function telaSalvos(volta) {
  if (comecou) salva();
  const itensS = salvos.vagas.map(n => {
    const s = salvos.abre(n), quando = s && new Date(s.quando), c = dom('div', 'vaga' + (n === salvos.atual ? ' on' : ''), dom('b', '', `Jogo ${n}${n === salvos.atual ? ' (este)' : ''}`), dom('span', '', s ? `${resumoSalvo(s)}. Salvo ${quando.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Vazio'));
    const acoes = dom('div', 'acoesv', botaozinho(s ? 'Jogar' : 'Novo jogo', () => { carrega(n); comecou = true; continua(); jogar(); }, ''));
    if (s) { acoes.append(botaozinho('Apagar', b => { if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Apagar mesmo?'; return; } salvos.apaga(n); if (n === salvos.atual) { carrega(n); comecou = false; volta = menu; } telaSalvos(volta); }), botaozinho('Copiar código', b => { const t = salvos.codigo(n); mostraCodigo(t); navigator.clipboard?.writeText(t).then(() => { b.textContent = 'Copiado'; }, () => {}); })); }
    c.append(acoes); return c;
  });
  const area = dom('textarea', ''); area.id = 'codigo'; area.rows = 2; area.placeholder = 'Cola aqui o código do outro celular'; area.setAttribute('aria-label', 'Código do jogo salvo'); const msg = dom('span', ''); msg.setAttribute('role', 'status');
  const mostraCodigo = t => { area.value = t; area.select(); };
  const caixa = dom('div', 'vaga', dom('b', '', 'Levar pra outro celular'), dom('span', '', 'Copia o código do jogo aqui, cola no outro celular e escolhe a vaga. O que tiver na vaga é trocado.'), area, dom('div', 'acoesv', ...salvos.vagas.map(n => botaozinho('Pôr no Jogo ' + n, () => { if (!salvos.recebe(n, area.value)) { msg.textContent = 'Código inválido. Copia ele inteiro, começando em MDP1-.'; return; } if (n === salvos.atual) { carrega(n); comecou = false; volta = menu; } telaSalvos(volta); }))), msg);
  painel('Jogos salvos', salvos.funciona ? 'O jogo salva sozinho a cada etapa, neste aparelho.' : 'Este navegador não deixa salvar. Usa o código pra não perder o jogo.', [['Voltar', () => { volta(); return 'fica'; }]], [...itensS, caixa]);
}
let estacao = 'rio'; try { const e = localStorage.getItem('mdp1-radio'); if (e !== null) estacao = e; } catch {} som.radio(estacao);
const nomeRadio = () => som.estacoes.find(e => e.id === estacao)?.nome || 'Rádio desligado';
function sintoniza(id) { estacao = id || ''; som.radio(estacao); som.efeito('sintonia'); try { localStorage.setItem('mdp1-radio', estacao); } catch {} $('radio').textContent = nomeRadio(); }
$('radio').textContent = nomeRadio(); $('radio').onclick = () => { const l = [...som.estacoes.map(e => e.id), '']; sintoniza(l[(l.indexOf(estacao) + 1) % l.length]); };
function telaSom(volta) {
  const v = som.volumes(), linhas = [['geral', 'Volume geral'], ['musica', 'Música e rádio'], ['efeitos', 'Efeitos'], ['motor', 'Motor'], ['cidade', 'Cidade, rio e bichos'], ['vozes', 'Vozes']].map(([k, nome]) => {
    const i = dom('input', ''); i.type = 'range'; i.id = 'vol-' + k; i.min = 0; i.max = 100; i.value = Math.round(v[k] * 100); const l = dom('label', 'volume', dom('b', '', nome), i); i.oninput = () => { if (mudo) { mudo = false; som.mudo(false); bMudo.textContent = 'Desligar tudo'; } som.volume(k, i.value / 100); }; i.onchange = () => { som.iniciar(); if (k === 'vozes') som.voz('ela', 'Oi, Gabriel, tudo bem?'); else if (k === 'motor') som.efeito('ronco'); else if (k !== 'musica' && k !== 'cidade') som.efeito('moeda'); }; return l; });
  const bMudo = botaozinho(mudo ? 'Ligar som' : 'Desligar tudo', b => { mudo = !mudo; som.mudo(mudo); b.textContent = mudo ? 'Ligar som' : 'Desligar tudo'; });
  const fila = dom('div', 'acoesv', ...som.estacoes.map(e => [e.id, `${e.nome} (${e.gen})`]).concat([['', 'Desligado']]).map(([id, n]) => { const b = botaozinho(n, () => { sintoniza(id); [...fila.children].forEach(q => q.classList.toggle('on', q === b)); som.lugar({ noCarro: true, rio: 0, praca: 0, noite: escuro() }); }, 'b' + (id === estacao ? ' on' : '')); return b; }));
  painel('Som e rádio', 'O rádio toca dentro do carro. No jogo, toca no nome da estação pra trocar.', [['Voltar', () => { volta(); return 'fica'; }]], [dom('div', 'vaga', dom('b', '', 'Rádio do carro'), fila), ...linhas, bMudo]); som.mudo(mudo);
}
function missoes(volta) { painel('Missões', `${estado.feitas - estado.puladas.length} de ${MISSOES.length} feitas`, [...botaoPula(), ['Voltar', () => { volta(); return 'fica'; }]], listaMissoes()); }
function pausa() { if (!estado.rodando) return; salva(); painel('Pausa', 'O rolê te espera. mdP ' + VERSAO, [['Continuar', () => 0], ...botaoPula(), ...(estado.livre ? [] : [['Largar a missão', () => { rodada++; falhar('troca'); limpaMissao(); estado.livre = true; estado.missao = -1; ofereceProxima(); }]]), ...(temCarta() ? [['Ler a carta', () => { carta(); return 'fica'; }]] : []), ['Camarim e garagem', () => { abreCamarim(voltaPausa); return 'fica'; }], ...(estado.livre ? [['Hora: ' + NOMEHORA[grafico.hora], () => { mudaHora(); voltaPausa(); return 'fica'; }]] : []), ...(estado.livre && !naAgua() ? [['Jogar com ' + (estado.quem === 'ela' ? 'o Gabriel' : 'a Marina'), () => { quemLivre = estado.quem === 'ela' ? 'ele' : 'ela'; trocaQuem(quemLivre); salva(true); }], [estado.veic === 'moto' ? 'Voltar pro carro' : 'Pegar a moto', () => { trocaVeiculo(estado.veic === 'moto' ? 'carro' : 'moto'); entra(); }]] : []), ['Direção: ' + (controles.facil ? 'fácil, com setas' : 'arrastando o dedo'), () => { controles.direcao(!controles.facil); voltaPausa(); return 'fica'; }], ...botaoVira(voltaPausa), ['Gráfico: ' + NOMEGRAF[desempenho.modo], () => { telaGrafico(voltaPausa); return 'fica'; }], ['Som e rádio', () => { telaSom(voltaPausa); return 'fica'; }], ['Jogos salvos', () => { telaSalvos(voltaPausa); return 'fica'; }], ['Missões', () => { missoes(() => { estado.rodando = true; pausa(); }); return 'fica'; }]]); }
// Só no app instalado: lá o jogo mora numa moldura que gira. No Claude, basta virar o celular com a rotação destravada.
const botaoVira = volta => window.__app?.vira ? [[window.__app.virada ? 'Jogar em pé' : 'Virar a tela', () => { window.__app.vira(); volta(); return 'fica'; }]] : [];
const NOMEGRAF = { auto: 'automático', leve: 'leve', bonito: 'bonito', maximo: 'máximo' };
let mostraQps = false, ultQps = 0; try { mostraQps = localStorage.getItem('mdp1-qps') === 'sim'; } catch { /* sem armazenamento */ } $('qps').hidden = !mostraQps;
/** Mede no próprio aparelho o peso de cada parte, para saber o que cortar sem chutar. */
function testeVelocidade(volta) {
  painel('Medindo...', 'Uns 5 segundos. A tela pode piscar.', []);
  setTimeout(() => {
    const t = performance.now(); let k = 0; if (estado.t > 0) while (performance.now() - t < 200 && k < 400) { andaPessoasTeste(); k++; } const cpu = k ? (performance.now() - t) / k : 0, r = grafico.prova(jogador()), base = r['Quadro inteiro'], f = v => v.toFixed(1).replace('.', ',');
    const l = Object.entries(r).map(([n, v], i) => i ? `${n}: ${f(v)} ms` : `${n}: ${f(v)} ms (o ideal é até 14)`);
    painel('Teste de velocidade', `mdP ${VERSAO}, gráfico ${NOMEGRAF[desempenho.modo]}, receita ${grafico.estagio + 1} de ${grafico.estagios}\nTela ${innerWidth} x ${innerHeight}, imagem ${$('tela').width} x ${$('tela').height}\n\n${l.join('\n')}\nPensar: ${f(cpu)} ms\n\nÚltimos trancos: ${desempenho.trancos.map(q => `${q[1]} ms (${q[2]})`).join(', ') || 'nenhum'}\n\nTira um print disso e manda pro Claude.`, [['Voltar', () => { telaGrafico(volta); return 'fica'; }]]);
  }, 400);
}
const andaPessoasTeste = () => { ela.animar(.001, { vel: 0, acao: poseVeic() }); ele.animar(.001, { vel: 0, acao: poseVeic() }); bolt.animar(.001, { vel: 0, acao: poseVeic() }); minimapa(); };
function telaGrafico(volta) {
  const troca = m => () => { salva(true); if (!desempenho.muda(m)) { telaGrafico(volta); return 'fica'; } painel('Trocando o gráfico', 'O jogo tá salvo. Se a tela não mudar em alguns segundos, fecha e abre de novo.', []); setTimeout(() => location.reload(), 350); return 'fica'; };
  painel('Gráfico', 'Automático: se ajusta sozinho.\nLeve: pra não travar.\nBonito: nitidez cheia.\nMáximo: tudo ligado. Rua cheia de gente, ferrugem, espelho no asfalto, sombra macia e borrão de cinema. Gasta mais bateria, esquenta mais e recarrega o jogo.',
    Object.keys(NOMEGRAF).map(m => [(m === desempenho.modo ? '✓ ' : '') + NOMEGRAF[m][0].toUpperCase() + NOMEGRAF[m].slice(1), troca(m)]).concat([['Teste de velocidade', () => { testeVelocidade(volta); return 'fica'; }], [(mostraQps ? '✓ ' : '') + 'Mostrar quadros por segundo', () => { mostraQps = !mostraQps; $('qps').hidden = !mostraQps; try { localStorage.setItem('mdp1-qps', mostraQps ? 'sim' : 'nao'); } catch { /* sem armazenamento */ } telaGrafico(volta); return 'fica'; }], ['Voltar', () => { volta(); return 'fica'; }]]));
}
const voltaPausa = () => { estado.rodando = true; pausa(); };
const HORAS = ['dia', 'tarde', 'noite', 'madrugada'], NOMEHORA = { dia: 'dia', tarde: 'fim de tarde', noite: 'noite', madrugada: 'madrugada' };
const mudaHora = () => j.hora(HORAS[(HORAS.indexOf(grafico.hora) + 1) % 4]);
// ---------- camarim e garagem ----------
const camarim = criarCamarim({ grafico, som, CATALOGO, visual, luz: luzRosto, escuro, arruma, refaz, modelo: q => q === 'ela' ? ela : q === 'ele' ? ele : q === 'carro' ? carro : bolt,
  guarda: () => salva(true) });
function refaz(q) { // recria o modelo com o visual novo, no mesmo lugar
  if (q === 'carro') { if (estado.veic !== 'carro') return trocaVeiculo('carro'); const v = carro; [ela, ele, bolt].forEach(p => cena.add(p.grupo)); cena.remove(v.grupo); carro = criarCarro(visual.carro.tipo, visual.carro.cor, visual.carro); cena.add(carro.grupo); v.soltar?.(); }
  else { const v = q === 'ela' ? ela : ele, n = criarPessoa(q, visual[q]); v.grupo.removeFromParent(); if (q === 'ela') ela = n; else ele = n; cena.add(n.grupo); v.soltar?.(); }
  arruma();
}
let escondidos = [];
function arruma() { // no camarim só o que está em exposição aparece; fora dele tudo volta ao lugar
  const v = camarim.aba, gente = [[ela, estado.ela, 'ela'], [ele, estado.ele, 'ele'], [bolt, estado.bolt, 'bolt']];
  if (v && !escondidos.length) { escondidos = [...transito, ...perseguidores].map(o => o.c.grupo).concat(figuras.map(f => f.m.grupo), marcas.map(o => o.m), itens.map(i => i.m), acesas, manchas).map(g => [g, g.visible]); escondidos.forEach(([g]) => { g.visible = false; }); }
  if (!v) { escondidos.forEach(([g, era]) => { g.visible = era; }); escondidos = []; }
  if (v === 'carro' && estado.veic !== 'carro') { trocaVeiculo('carro'); entra(); return; } poe(carro, estado.carro); if (v === 'carro' || (!v && estado.modo === 'carro')) sentar(); else gente.forEach(([m, o]) => { cena.add(m.grupo); poe(m, o); });
  carro.grupo.visible = !v || v === 'carro'; gente.forEach(([m, , q]) => { m.grupo.visible = !v || v === 'carro' || v === q || q === 'bolt'; });
  if (!v) mancha();
}
function abreCamarim(voltar) { $('painel').hidden = true; camarim.abre('ela', voltar); }
// ---------- etiquetas com o nome sobre cada um ----------
const etiquetas = [['ela', 'Marina', 1.7], ['ele', 'Gabriel', 1.75], ['bolt', 'Bolt', .5]].map(([q, n, alto]) => { const e = document.createElement('div'); e.className = 'etq'; e.dataset.q = q; e.textContent = n; $('hud').prepend(e); return { q, e, alto, w: 0, y: 0 }; }), pv = new V3();
const bate2 = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const rostos = [0, 1, 2].map(() => ({ x0: 0, x1: 0, y0: 0, y1: 0 })), postos = [0, 1, 2].map(() => ({ x0: 0, x1: 0, y0: 0, y1: 0 })), prova = { x0: 0, x1: 0, y0: 0, y1: 0 }, LADOS_NOME = [0, -.5, .5, -1, 1], filaNomes = [...etiquetas], cao = etiquetas[2];
const poeCaixa = (c, x0, x1, y0, y1) => { c.x0 = x0; c.x1 = x1; c.y0 = y0; c.y1 = y1; }, mostraNome = (t, v) => { if (t.on !== v) { t.on = v; t.e.hidden = !v; } };
function nomes() { // cada nome fica acima da própria cabeça e sobe até não encostar em outro nome nem em rosto nenhum
  const falando = fala && $('fala').dataset.q, carr = estado.modo === 'carro';
  if (!estado.rodando || (carr && falando !== 'ela' && falando !== 'ele' && falando !== 'bolt')) { for (const t of etiquetas) mostraNome(t, false); return; } // no carro só aparece o nome de quem fala
  const W = innerWidth, H = innerHeight; let nR = 0, nP = 0;
  for (const t of etiquetas) {
    const m = t.q === 'ela' ? ela : t.q === 'ele' ? ele : bolt; t.ok = false; t.longe = Infinity;
    m.grupo.getWorldPosition(pv); pv.y += carr ? (t.q === 'bolt' ? .42 : .74) : t.alto - .14; const longe = pv.distanceTo(camera.position); pv.project(camera); if (pv.z >= 1) continue;
    const r = (t.q === 'bolt' ? .17 : .16) * H / (2 * longe * Math.tan(camera.fov * Math.PI / 360)), x = (pv.x + 1) / 2 * W, y = (1 - pv.y) / 2 * H;
    poeCaixa(rostos[nR++], x - r, x + r, y - r, y + r); t.x = x; t.r = r; t.longe = longe; t.y = y - r - 5; t.ok = (falando === t.q || !carr) && Math.abs(pv.x) < .96 && Math.abs(pv.y) < .95;
  }
  if (cao.ok) for (const t of etiquetas) if (t !== cao && t.longe < cao.longe && Math.abs(t.x - cao.x) < t.r * 1.7) cao.ok = false; // Bolt escondido atrás de alguém: sem etiqueta em cima da pessoa
  filaNomes.sort((a, b) => a.y - b.y);
  for (const t of filaNomes) {
    mostraNome(t, t.ok); if (!t.ok) continue; t.w ||= t.e.offsetWidth; const alto = 26, meio = t.w / 2 + 3; let mx0 = 0, my = 0, md = Infinity;
    for (const lado of LADOS_NOME) { // tenta em cima, depois escorregando para os lados; fica com o lugar mais perto da cabeça
      const x = lim(t.x + lado * (meio + t.r), meio + 3, W - meio - 3); let y = t.y;
      for (let k = 0; k < 6; k++) {
        poeCaixa(prova, x - meio, x + meio, y - alto, y); let o = null; for (let i = 0; i < nP && !o; i++) if (bate2(prova, postos[i])) o = postos[i]; for (let i = 0; i < nR && !o; i++) if (bate2(prova, rostos[i])) o = rostos[i];
        if (!o) { const d = Math.abs(x - t.x) * .8 + t.y - y; if (y > alto + 4 && d < md) { md = d; mx0 = x; my = y; } break; } y = o.y0 - 3;
      }
    }
    if (md > 90) { mostraNome(t, false); continue; } poeCaixa(postos[nP++], mx0 - meio, mx0 + meio, my - alto, my);
    if (t.fala !== (falando === t.q)) { t.fala = falando === t.q; t.e.classList.toggle('fala', t.fala); }
    if (Math.abs(mx0 - t.tx) > .15 || Math.abs(my - t.ty) > .15 || t.tx === undefined) { t.tx = mx0; t.ty = my; t.e.style.transform = `translate(-50%,-100%) translate(${mx0.toFixed(1)}px,${my.toFixed(1)}px)`; }
  }
}
// ---------- faróis ----------
const fa = new V3(), lampadas = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, dx: 0, dz: 0, forca: 0 })), acesosL = [], acesosT = [], APAGADO = [];
function farois() {
  const v = camarim.aba, f = escuro() ? (v ? .22 : 1) : grafico.hora === 'tarde' ? (v ? .15 : .4) : 0, h = carro.grupo.rotation.y; acesosL.length = acesosT.length = 0;
  if ((!v || v === 'carro') && carro.farois) for (let i = 0; i < carro.farois.length && i < 4; i++) { carro.grupo.localToWorld(fa.copy(carro.farois[i])); const o = lampadas[i]; o.x = fa.x; o.y = fa.y; o.z = fa.z; o.dx = Math.sin(h); o.dz = Math.cos(h); o.forca = f; acesosL.push(o); }
  grafico.farois?.(acesosL); if (!f) { grafico.transito?.(APAGADO); return; }
  for (const o of transito) if (o.c.grupo.visible) acesosT.push(o); if (!naAgua()) for (const o of perseguidores) if (o.c.grupo.visible) acesosT.push(o); if (fugitivo && !fugitivo.agua && fugitivo.c.grupo.visible) acesosT.push(fugitivo);
  grafico.transito?.(acesosT);
}
function carta() { painel('Pra ti, Pitomba', CARTA, [['Rolê livre', () => 0], ['Missões', () => { missoes(carta); return 'fica'; }]]); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pausa(); som.mudo(true); } });

// ---------- papo solto ----------
let proxPapo = 14, usados = {}, filaPapo = [];
function papo(lista, ja) { if (fala || !PAPO[lista]?.length || (!ja && estado.t < proxPapo)) return; const l = PAPO[lista]; let u = usados[lista] ||= []; if (u.length >= l.length) u.length = 0; let i; do i = Math.floor(Math.random() * l.length); while (u.includes(i)); u.push(i); filaPapo = [...l[i]]; soltaPapo(); }
function soltaPapo() { const f = filaPapo.shift(); abreFala(f[0], f[1], 1.6 + f[1].length * .05); proxPapo = estado.t + 16 + Math.random() * 12; }

// ---------- minimapa ----------
const mm = $('minimapa'), mx = mm.getContext('2d'); mm.width = mm.height = 220; let proxMapa = 0;
const traco = f => { const p = new Path2D(); f(p); return p; }, mPredios = traco(p => PREDIOS.forEach(b => p.rect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d))), mRampas = traco(p => { for (const q of RAMPAS) p.rect(q.x - 3, q.z - 3, 6, 6); for (const q of RAMPAS_AGUA) p.rect(q.x - 4, q.z - 4, 8, 8); }), mRuas = traco(p => { for (const x of VIAS_X) { p.moveTo(x, -120); p.lineTo(x, 120); } for (const z of VIAS_Z) { p.moveTo(-167, z); p.lineTo(167, z); } }), mRoda = traco(p => p.arc(110, 110, 106, 0, 7)), mSeta = traco(p => { p.moveTo(0, -13); p.lineTo(9, 10); p.lineTo(0, 5); p.lineTo(-9, 10); p.closePath(); });
const bola = (o, c, r) => { mx.fillStyle = c; mx.beginPath(); mx.arc(o.x, o.z, r, 0, 7); mx.fill(); };
function alvoNoMapa(p) { for (let i = marcas.length; i--;) if (!marcas[i].bico) return marcas[i]; let a = null, m = Infinity; for (const i of itens) { const d = dist(i, p); if (d < m) { m = d; a = i; } } return a; }
function minimapa() {
  const p = jogador(), e = 1.15; mx.setTransform(1, 0, 0, 1, 0, 0); mx.clearRect(0, 0, 220, 220); mx.save(); mx.clip(mRoda); mx.fillStyle = '#e7dfcf'; mx.fillRect(0, 0, 220, 220);
  mx.translate(110, 120); mx.rotate(estado.camH + Math.PI); mx.scale(e, e); mx.translate(-p.x, -p.z); // norte = -z; câmera para cima
  mx.fillStyle = '#4f9bb0'; mx.fillRect(-500, -600, 1000, 600 + AGUA_Z); mx.fillStyle = '#8fbf7a'; mx.fillRect(PRACA.x - 29, PRACA.z - 29, 58, 58);
  mx.fillStyle = '#c9bca6'; mx.fill(mPredios);
  mx.strokeStyle = '#fff'; mx.lineWidth = LARG; mx.stroke(mRuas);
  mx.fillStyle = '#e8862a'; mx.fill(mRampas);
  const alvo = alvoNoMapa(p);
  if (alvo && (naAgua() || alvo.z < -140)) { mx.strokeStyle = '#ff2e93'; mx.lineWidth = 6; mx.beginPath(); mx.moveTo(p.x, p.z); mx.lineTo(alvo.x, alvo.z); mx.stroke(); }
  else if (alvo) { // rota em L pela malha
    const vx = VIAS_X[maisPerto(VIAS_X, p.x)], vz = VIAS_Z[maisPerto(VIAS_Z, p.z)], naX = Math.abs(p.x - vx) < Math.abs(p.z - vz), az = VIAS_Z[maisPerto(VIAS_Z, alvo.z)];
    mx.strokeStyle = '#ff2e93'; mx.lineWidth = 6; mx.lineJoin = 'round'; mx.beginPath(); mx.moveTo(p.x, p.z);
    if (Math.abs(vz - az) < 1 && !naX) mx.lineTo(alvo.x, vz); else if (naX) { mx.lineTo(vx, az); mx.lineTo(alvo.x, az); } else { const cx = VIAS_X[maisPerto(VIAS_X, (alvo.x * .6 + p.x * .4))]; mx.lineTo(cx, vz); mx.lineTo(cx, az); mx.lineTo(alvo.x, az); }
    mx.lineTo(alvo.x, alvo.z); mx.stroke();
  }
  itens.forEach(i => bola(i, '#ff3560', 5)); perseguidores.forEach(i => bola(i, '#1f4fd8', 7)); if (estado.modo === 'pe') bola(estado.carro, '#c2183f', 5); npcs.forEach(i => bola(i, '#7a3fae', 5)); marcas.forEach(i => bola(i, i.bico ? '#2f9bd0' : '#ffb300', i.bico ? 6 : 8));
  mx.restore(); if (alvo) { const a = Math.atan2(alvo.x - p.x, alvo.z - p.z) - estado.camH, d = dist(p, alvo) * e; if (d > 92) { mx.fillStyle = '#ffb300'; mx.beginPath(); mx.arc(110 - Math.sin(a) * 92, 115 - Math.cos(a) * 92, 9, 0, 7); mx.fill(); } }
  mx.save(); mx.translate(110, 120); mx.rotate(-angDif(p.h, estado.camH)); mx.fillStyle = '#2a1020'; mx.strokeStyle = '#fff'; mx.lineWidth = 3; mx.stroke(mSeta); mx.fill(mSeta); mx.restore();
}

// ---------- laço ----------
const ofertaPerto = o => { for (const m of ofertas) if (dist(m, o) < m.raio + 1) return m; return null; };
let cronoVisto = -1, cronoFim = false, kmhVisto = -1; const comoVai = { vel: 0, acao: null, gesto: null, inclina: 0, ar: false }, somLugar = { noCarro: false, noite: false, rio: 0, praca: 0, derrapa: 0 };
function passo(dt) {
  estado.t += dt; const E = estado, car = E.modo === 'carro';
  if (controles.consumir('pausa')) return pausa(); if (controles.consumir('buzina') && car) som.efeito('buzina'); if (parado) controles.consumir('pulo');
  const A = eu(), B = par(), O = jogador(), oferta = E.livre && !naAgua() && !perseguidores.length ? ofertaPerto(O) : null, lento = Math.abs(E.carro.vel) < 5;
  const noPier = E.livre && dist(O, naAgua() ? NAGUA : LUGARES.pier) < (naAgua() ? 14 : 9), perto = dist(A, E.carro) < 4.5;
  const dica = parado || E.sorrateiro ? null : oferta && (!car || lento) ? 'Topar: ' + oferta.bico.titulo : noPier && (!car || lento) ? (naAgua() ? 'Voltar pra terra' : 'Pegar o jet ski') : car ? (lento && !naAgua() ? 'Sair' + (E.veic === 'moto' ? ' da moto' : ' do carro') : null) : perto ? 'Entrar' : 'Chamar o carro';
  controles.dica(dica);
  if (controles.consumir('acao') && dica) {
    if (oferta) { iniciarMissao(oferta.bico); return; }
    if (noPier) { $('preto').classList.add('on'); const v = naAgua() ? 'carro' : 'jetski'; setTimeout(() => { if (estado.livre) { trocaVeiculo(v); if (v === 'carro') entra(); } $('preto').classList.remove('on'); }, 450); }
    else if (car) { sai(); som.efeito('porta'); } else if (perto) { entra(); som.efeito('porta'); } else chamaCarro();
  }
  if (E.modo === 'carro') { dirige(dt); for (const q of [A, B, E.bolt]) { q.x = E.carro.x; q.z = E.carro.z; } const v = E.carro.vel, s = poseVeic(), x = comoVai; x.acao = s; x.inclina = E.carro.dir; x.ar = E.carro.ar > .1; x.gesto = E.acaoEla; ela.animar(dt, x); x.gesto = E.acaoEle; ele.animar(dt, x); x.gesto = undefined; bolt.animar(dt, x); som.motor(v, !(E.carro.ar > .3 && naAgua()), ficha()); }
  else {
    anda(dt); if (parado) { const hh = A.h + (deitaBolt ? .95 : 0), l = deitaBolt ? 1.5 : 1.05, x = A.x + Math.sin(hh) * l, z = A.z + Math.cos(hh) * l; B.vel = Math.min(4, dist(B, { x, z }) * 4); if (B.vel < .3) B.vel = 0; B.x += (x - B.x) * suave(dt, 5); B.z += (z - B.z) * suave(dt, 5); B.h += angDif(A.h + Math.PI, B.h) * suave(dt, 7); } else segue(B, A, E.sorrateiro ? 3.2 : 1.8, 7.4, dt);
    if (deitaBolt) { const x = A.x + Math.sin(A.h) * .46, z = A.z + Math.cos(A.h) * .46, k = suave(dt, 6); E.bolt.x += (x - E.bolt.x) * k; E.bolt.z += (z - E.bolt.z) * k; E.bolt.h = A.h + Math.PI / 2; E.bolt.vel = 0; } else segue(E.bolt, A, 2.6, 6.2, dt); const tomba = bolt.grupo.rotation.z + ((deitaBolt ? 2.55 : 0) - bolt.grupo.rotation.z) * suave(dt, 7); E.carro.vel = 0; carro.animar(dt, { vel: 0, direcao: 0, freio: false, noite: escuro(), inclina: 0 }); poe(carro, E.carro);
    poe(ela, E.ela); poe(ele, E.ele); poe(bolt, E.bolt); bolt.grupo.rotation.z = tomba; bolt.grupo.position.y = (1 - Math.cos(tomba)) * .19;
    const pose = q => { const o = E[q], a = q === 'ela' ? E.acaoEla : E.acaoEle; return a || (o === A && o.y > .08 ? 'pulo' : E.sorrateiro && !parado ? 'sorrateiro' : null); };
    ela.animar(dt, { vel: E.ela.vel, acao: pose('ela') }); ele.animar(dt, { vel: E.ele.vel, acao: pose('ele') }); bolt.animar(dt, { vel: E.bolt.vel, acao: null }); som.motor(0, false);
  }
  for (const n of npcs) { n.m.animar(dt); if (!n.parado) { const p = jogador(); if (dist(n, p) < 14) n.h += angDif(Math.atan2(p.x - n.x, p.z - n.z), n.h) * suave(dt, 4); } n.m.grupo.position.set(n.x, n.y || 0, n.z); n.m.grupo.rotation.y = n.h; }
  if (fugitivo) andaFugitivo(fugitivo, dt); cuidaTreta(dt);
  if (gritos && !fala && E.t > gritos.t && gritos.l.length) { const g = gritos.l.shift(); gritos.l.push(g); gritos.t = E.t + 6 + Math.random() * 3; abreFala(gritos.q, g, 1.6 + g.length * .045); }
  { const n = +$('treta').dataset.fixo || Math.ceil(E.treta - .001); some('treta', !n || !perseguidores.length); if (n) texto('treta', 'Treta ' + n); } if (fimPop && E.t > fimPop) { $('pop').hidden = true; fimPop = 0; }
  grafico.velocidade?.(E.modo === 'carro' ? lim(Math.abs(E.carro.vel) / ficha().max, 0, 1) : 0, E.modo === 'carro' && E.carro.turbo > 0 ? 1 : 0);
  for (const f of figuras) { f.m.animar(dt); const p = jogador(); f.h += angDif(Math.atan2(p.x - f.x, p.z - f.z), f.h) * suave(dt, 5); f.m.grupo.rotation.y = f.h; }
  if (parado !== eraParado) { eraParado = parado; $('controles').classList.toggle('cena', parado); }
  const quer = parado ? (camera.aspect > 1 ? 1 : 2) : 0; if (quer !== vista) { vista = quer; enquadra(); }
  if (!naAgua()) for (const o of transito) andaTransito(o, dt); for (const o of perseguidores) andaPerseguidor(o, dt);
  for (const i of itens) { i.m.rotation.y = E.t * 2; i.m.position.y = 1.3 + Math.sin(E.t * 3 + i.x) * .15; }
  if (crono) { crono.resta -= dt; const r = Math.max(0, crono.resta); some('crono', false); if (Math.floor(r) !== cronoVisto) { cronoVisto = Math.floor(r); texto('crono', `${Math.floor(r / 60)}:${String(Math.floor(r % 60)).padStart(2, '0')}`); } if ((r < 10) !== cronoFim) { cronoFim = r < 10; $('crono').classList.toggle('fim', cronoFim); } if (r <= 0) { crono = null; falhar('Acabou o tempo!'); } } else some('crono', true);
  if (vigia && !E.livre) { const m = vigia(dt); if (m) falhar(m); }
  if (esperas.length) for (const e of [...esperas]) { let ok = false; try { ok = e.tick(dt); } catch (x) { esperas = esperas.filter(q => q !== e); e.erro(x); } if (ok) { esperas = esperas.filter(q => q !== e); e.ok(); } }
  if (proxima && dist(jogador(), proxima) > proxima.raio + 3) proxima.arma = true;
  if (proxima && !proxima.arma && E.livre && !fimAviso && (proxima.dentro = (proxima.dentro || 0) + dt) > 3.5) proxima.arma = true;
  if (E.livre && !perseguidores.length && !naAgua() && proxima?.arma && dist(jogador(), proxima) < proxima.raio) { tiraMarca(proxima); proxima = null; iniciarMissao(E.feitas); }
  if (fala && E.t > fala.fim + .4 && !esperas.length) fechaFala(); else if (fala && E.t > fala.fim + .4 && E.livre) fechaFala();
  if (fimAviso && E.t > fimAviso) { $('aviso').hidden = true; fimAviso = 0; }
  if (E.livre && !parado && E.t - (E.desdeHora || 0) > 170) { E.desdeHora = E.t; $('preto').classList.add('on'); setTimeout(() => { if (estado.livre) mudaHora(); $('preto').classList.remove('on'); }, 600); }
  if (parado) filaPapo = []; if (filaPapo.length && !fala) soltaPapo(); // em missão, a fala do roteiro corta o papo (ver _falar)
  if (E.livre) papo(escuro() && Math.random() < .5 ? 'noite' : car ? (E.veic !== 'carro' && Math.random() < .7 ? E.veic : E.veic === 'carro' && E.quem === 'ela' ? 'dirigindo' : 'neutro') : A.vel < .3 ? 'parado' : 'andando'); else if (fala && E.t > fala.fim + .5) fechaFala();
  some('kmh', !car); { const v = Math.round(Math.abs(E.carro.vel) * KMH); if (v !== kmhVisto) { kmhVisto = v; texto('kmh', v + ' km/h'); } }
  { const o = jogador(), c = E.carro; const l = somLugar; l.noCarro = E.modo === 'carro' && E.veic === 'carro'; l.noite = escuro(); l.rio = lim(1 - (o.z + 128) / 90, 0, 1) * (naAgua() ? .6 : 1); l.praca = lim(1.3 - Math.hypot(o.x - PRACA.x, o.z - PRACA.z) / 45, 0, 1); l.derrapa = E.modo === 'carro' && Math.abs(c.vel) > 7 ? !naAgua() && !(c.y > .1) ? lim((Math.abs(c.lado) - 1.2) / 5, 0, 1) : 0 : 0; som.lugar(l); }
  some('radio', E.modo !== 'carro' || E.veic !== 'carro' || parado); jogado += dt;
  // Salvar sozinho espera um momento calmo (ou no máximo 25 s) e roda depois do quadro entregue. Etapa cumprida, pausa e sair do jogo salvam na hora.
  if (E.t > proxSalva && (E.t > proxSalva + 17 || (!perseguidores.length && !E.carro.drift && Math.abs(O.vel) < 6))) { proxSalva = E.t + 8; depois(() => estado.rodando && salva()); }
  mancha(); moveCamera(dt); if (E.t > proxMapa) { proxMapa = E.t + .08; minimapa(); }
}
let ant = 0; const foco = new V3();
// Ritmo: o aparelho mostra os quadros em intervalos iguais, mas avisa a gente em horas tortas (16, 33, 9 ms...). Andar pelo intervalo cru faz a rua tremer.
// Aqui cada passo é a média recente mais um pedaço do que ficou devendo: nenhum tempo se perde nem se inventa, só se espalha em poucos quadros.
let devendo = 0, medio = 1 / 60;
function ritmo(real) { const r = Math.min(.05, real); devendo += r; medio += (r - medio) * .12; const dt = Math.min(.05, devendo, medio + (devendo - medio) * .25); devendo -= dt; return dt; }
function laco(n) {
  requestAnimationFrame(laco); const real = Math.max(0, (n - ant) / 1000 || 0); let dt = Math.min(.05, real); ant = n;
  while (religar.length) religar.pop().classList.add('on');
  const expo = camarim.aba; if (estado.rodando) dt = ritmo(real); else devendo = 0;
  if (estado.rodando) { passo(dt); desempenho.quadro(real, estado.missao < 0 ? 'rolê' : 'missão ' + (estado.missao + 1)); if (mostraQps && n - ultQps > 700) { ultQps = n; texto('qps', desempenho.resumo); } } else if (expo) camarim.quadro(dt);
  else { if (!$('painel').hidden && noMenu) { estado.camH = 2.75 + Math.sin(performance.now() / 9000) * .35; ultCam = estado.t; moveCamera(dt); } if (estado.modo === 'carro') [ela, ele, bolt].forEach(q => q.animar(dt, { vel: 0, acao: poseVeic() })); }
  carro.grupo.updateMatrixWorld(); farois(); if (expo) vista = -1; else { const v = estado.rodando ? Math.max(0, vista) : 0; if (v !== vista) { vista = v; enquadra(); } }
  const p = jogador(); grafico.render(dt, expo ? camarim.foco : foco.set(p.x, 0, p.z)); nomes();
}
let eraParado = false, vista = 0;
function enquadra() { const w = innerWidth, h = innerHeight; if (vista === 1) camera.setViewOffset(w, h, w * .2, 0, w, h); else if (vista === 2) camera.setViewOffset(w, h, 0, h * .13, w, h); else camera.clearViewOffset(); } // abre espaço pro painel
for (const q of ['resize', 'tela-mudou']) addEventListener(q, () => { if (q === 'resize') grafico.redimensionar(); if (!camarim.aba) enquadra(); });
entra(); poe(carro, estado.carro);
// Ensaio geral atrás da tela de carregar: desenha uma vez tudo que só apareceria no meio do jogo (polícia, moto, jet ski, gente, itens),
// senão o celular congela na hora em que cada coisa surge pela primeira vez.
camera.fov = camera.aspect < 1 ? 57 : 48; camera.updateProjectionMatrix();
{ const extras = [], p = estado.carro, poeAqui = (g, i) => { g.position.set(p.x + (i % 6 - 2.5) * .8, .2, p.z + 3 + (i / 6 | 0)); g.userData.escala = g.scale.x; g.scale.setScalar(.12); g.traverse(o => { o.userData.corte = o.frustumCulled; o.frustumCulled = false; }); cena.add(g); extras.push(g); };
  // Todo veículo, pessoa e item que alguma missão usa, com a cor de lá. Os veículos daqui nunca são soltos: assim a forma deles não sai da placa de vídeo.
  const veics = [['viatura', '#f4f4f0'], ['raivoso', '#f4f4f0'], ['raivoso', '#6a7a3a'], ['moto', visual.carro.cor], ['jetski', '#f4f4f0'], ['jetski', '#f2c230'], ['jetski', visual.carro.cor], ['perseguidor', '#f4f4f0'], ['hatch', '#f2c230'], ['eletrico', '#6a4c93']].map(([t, cor]) => criarCarro(t, cor, {})), gente = [...NPCS, ...FIGURANTES].map(elenco), coisas = ITENS.map(criarItem);
  { const m = criarItem('lanterna'); m.material = matAceso; coisas.push(m); }
  [...veics, ...gente].forEach((m, i) => { m.animar(.016, { vel: 0, direcao: 0, noite: true }); poeAqui(m.grupo, i); }); coisas.forEach((g, i) => poeAqui(g, i + 36));
  poeAqui(new THREE.Mesh(geoCor, matCor), 48); const cone = new THREE.Mesh(new THREE.CircleGeometry(1, 6), new THREE.MeshBasicMaterial({ color: '#ffd23d', transparent: true, opacity: .28, depthWrite: false })); poeAqui(cone, 49); const marca = criaMarcador(p.x, p.z + 6, 1);
  grafico.marcaPneu(900, 900, 0, 1); // marca de pneu longe do mapa, só para deixar pronta
  for (const t of ['faisca', 'fumaca', 'poeira', 'respingo', 'turbo', 'coracao', 'raiva']) grafico.particula(t, new V3(p.x, 1, p.z + 3), 1);
  separa(cena); camera.position.set(p.x, 3, p.z - 6); camera.lookAt(p.x, 0, p.z + 5); foco.set(p.x, 0, p.z); farois();
  // esta marca sai de cena mas o material dela fica vivo: quando o último marcador era jogado fora, o programa ia junto e o próximo compilava de novo
  for (const h of ['dia', 'tarde', 'madrugada', 'noite']) { grafico.setHora(h); farois(); grafico.render(.016, foco); } grafico.velocidade(1, 1); for (let i = 0; i < 3; i++) grafico.render(.05, foco); grafico.velocidade(0, 0);
  marcas.splice(marcas.indexOf(marca), 1); cena.remove(marca.m); extras.forEach(g => { cena.remove(g); g.scale.setScalar(g.userData.escala); g.traverse(o => { o.frustumCulled = o.userData.corte; }); }); gente.forEach(dispensa); grafico.libera(); { const sx = Math.sin(p.h), sz = Math.cos(p.h); camera.position.set(p.x - sx * 8, 2.7, p.z - sz * 8); camera.lookAt(p.x + sx * 20, 1.2, p.z + sz * 20); foco.set(p.x, 0, p.z); } desempenho.calibra(foco); }
$('carregando').hidden = true; menu(); if (CAIU) $('ptexto').textContent = 'O gráfico máximo não aguentou neste celular e voltou pro automático. ' + $('ptexto').textContent; requestAnimationFrame(laco);
window.__jogo = { estado, j, grafico, iniciarMissao, teleporte(x, z) { const o = jogador(); o.x = x; o.z = z; o.vel = 0; }, pular() { fala && (fala.fim = 0); }, passo, MISSOES, perseguidores, jogar, controles, camarim, visual, papo, get filaPapo() { return filaPapo; }, get carro() { return carro; }, BICOS, trocaVeiculo, trocaQuem, soltaPerseguidores, apronta, eu, jogador, entra, sai, get npcs() { return npcs; }, get fugitivo() { return fugitivo; }, get marcas() { return marcas; }, get itens() { return itens; }, get etapas() { return etapas; }, get passando() { return !!fita; }, salva, salvos, continua, som };
