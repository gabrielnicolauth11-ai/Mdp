// Nome do jogo. O <title>, a meta de busca e o carregamento do index.html repetem estes dois textos.
const TITULO = 'MDP 2', SUBTITULO = 'O Céu Quebrou', VERSAO = '2.35';
import { criarFeixe } from './grafico/feixe.js';
import { criarOnda } from './grafico/onda.js';
import { criarPo } from './grafico/po.js';
import { criarChegada } from './grafico/chegada.js';
import * as THREE from 'three';
import { VIAS_X, VIAS_Z, LARG, LIM, LUGARES, COLISORES, PREDIOS, PRACA, AGUA_Z, RAMPAS, RAMPAS_AGUA, LIM_AGUA, COLISORES_AGUA } from './mapa.js';
import { criarGrafico } from './grafico.js';
import { criarPessoa, criarBolt, criarCarro, CATALOGO } from './personagens.js';
import { matGeral } from './personagens/base.js';
import { PAPO } from './papo.js';
import { MISSOES as M1 } from './missao1.js';
import { MISSOES as M2 } from './missao2.js';
import { MISSOES as M3 } from './missao3.js';
import { MISSOES as M4 } from './missao4.js';
import { criarLugares4 } from './lugares4.js';
import { criarEstrada } from './estrada.js';
import { criarShopping, MALL, TERRACO } from './shopping.js';
import { criarLuta } from './luta.js';
import { criarCasa, CASA, NA_CASA, ESTUDIO } from './casa.js';
import { criarRua } from './rua.js';
import { criarRio } from './rio.js';
import { COLISORES_CANAL } from './grafico/canal.js';
import { criarItem, matAceso, ITENS, FIGURANTES } from './extras.js';
import { criarNpc, NPCS } from './npcs.js';
import { criarControles } from './controles.js';
import { criarSom } from './som.js';
import { criarDesempenho } from './desempenho.js';
import { criarMapaGL } from './mapagl.js';
import { criarCaco } from './personagens/caco.js';
import { CAIU } from './aparelho.js';
import { criarSalvos } from './salvar.js';
import { criarCamarim, limpaVisual } from './camarim.js';

const MISSOES = [...M1, ...M2, ...M3, ...M4];
const $ = id => document.getElementById(id);
document.title = TITULO; document.querySelectorAll('.letreiro').forEach(l => l.setAttribute('aria-label', TITULO + ': ' + SUBTITULO)); document.querySelectorAll('.sub').forEach(q => { q.textContent = SUBTITULO; });
const V3 = THREE.Vector3, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), lim = (v, a, b) => Math.max(a, Math.min(b, v));
const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const suave = (dt, k) => 1 - Math.exp(-dt * k);
// Mexer na página custa layout e pintura mesmo quando o valor é igual: estes três só escrevem quando muda de verdade.
const texto = (id, v) => { const e = $(id); if (e._txt !== v || e.firstChild?.data !== v) { e._txt = v; e.textContent = v; } };
const some = (id, v) => { const e = $(id); if (e.hidden !== !!v) e.hidden = !!v; };
const devagar = {}, calma = (id, ms = 200) => { const t = performance.now(); if (t < (devagar[id] || 0)) return false; devagar[id] = t + ms; return true; };
const largura = (id, v) => { v = Math.round(lim(v, 0, 1) * 200) / 200; const e = $(id); if (e._larg !== v && calma(id, 100)) { e._larg = v; e.style.transform = `scaleX(${v})`; } };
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
  moto: { ac: 1.5, max: 35, pega: 1.22, sobe: .3, tom: 1.7 }, jetski: { ac: 1.2, max: 28, pega: .8, sobe: .3, tom: 1.5, agua: true },
};
const KMH = 5.6; // m/s para o velocímetro: um pouco exagerado de propósito
const ficha = () => meuCarro ? FICHA.conversivel : FICHA[estado.veic === 'carro' ? visual.carro.tipo : estado.veic] || FICHA.conversivel;
let meuCarro = null, carroLucas = null, lucas = null, carona = null, cruza = 0; const fantasia = {}; // missão 4: o carro do Lucas, quem vai nele, e a roupa da vez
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
// O trânsito não existe nesta missão: nada que não está em uso ocupa memória.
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
COLISORES_AGUA.push(...COLISORES_CANAL);
const geoMancha = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), MAXM = 26, manchas = new THREE.InstancedMesh(geoMancha, matMancha, MAXM), objM = new THREE.Object3D(); manchas.frustumCulled = false; manchas.renderOrder = 1; cena.add(manchas);
function mancha() { // sombra de contato de todo mundo numa chamada só
  nMancha = 0; const p = umaMancha, seco = !naAgua();
  if (seco && !estado.semCarro) p(estado.carro, 2.5, 5); if (fugitivo && !fugitivo.agua) p(fugitivo, 2.4, 4.8); for (const o of transito) if (o.c.grupo.visible) p(o, 2.4, 4.8); if (seco) for (const o of perseguidores) p(o, 2.4, 4.8); for (const o of npcs) p(o, .95, .95); for (const o of figuras) p(o, .95, .95); if (estado.modo === 'pe') { p(estado.ela, .95, .95); p(estado.ele, .95, .95); p(estado.bolt, .6, .8); }
  manchas.count = nMancha; manchas.instanceMatrix.needsUpdate = true;
}
let nMancha = 0; function umaMancha(o, l, c) { if (nMancha >= MAXM) return; objM.position.set(o.x, .03, o.z); objM.rotation.y = o.h; objM.scale.set(l, 1, c); objM.updateMatrix(); manchas.setMatrixAt(nMancha++, objM.matrix); }

// ---------- física ----------
function colide(o, r) { // empurra o círculo para fora dos prédios e do limite; devolve a força do impacto
  let bateu = false; const agua = o.agua ?? (o === estado.carro && naAgua()), L = naCasa ? casa.lim : agua ? LIM_AGUA : LIM;
  for (const c of naCasa ? casa.COL : agua ? COLISORES_AGUA : COLISORES) {
    if (o.x <= c.x0 - r || o.x >= c.x1 + r || o.z <= c.z0 - r || o.z >= c.z1 + r || (c.baixo && o.y > (c.alto ?? .9))) continue;
    const px = lim(o.x, c.x0, c.x1), pz = lim(o.z, c.z0, c.z1), dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
    if (d >= r) continue; bateu = true;
    if (d > .001) { o.x = px + dx / d * r; o.z = pz + dz / d * r; }
    else { const l = [[o.x - c.x0, -1, 0], [c.x1 - o.x, 1, 0], [o.z - c.z0, 0, -1], [c.z1 - o.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; o.x += l[1] * (l[0] + r); o.z += l[2] * (l[0] + r); }
  }
  const x = lim(o.x, L.x0, L.x1), z = lim(o.z, L.z0, L.z1); if (x !== o.x || z !== o.z) { o.x = x; o.z = z; bateu = true; }
  return bateu;
}
let naCasa = false; const lar = criarCasa(cena); let casa = lar, shop = null; const abreShop = () => shop ??= criarShopping(cena); let l4 = null; const abreL4 = () => l4 ??= criarLugares4(cena), ACHA = nome => (nome in abreL4() ? l4[nome] : abreShop()[nome]); // casa = o lugar fechado da vez
let pegaRio = 1; let ultBatida = 0, raspando = false; const pontaCarro = { x: 0, z: 0, y: 0, agua: false }, naTras = new V3(), semEixo = { x: 0, y: 0 }, eixoCarro = { x: 0, y: 0 };
/** Altura do chão num ponto: 0, ou a rampa. */
function chao(x, z) {
  if (naCasa) return 0;
  for (const p of naAgua() ? RAMPAS_AGUA : RAMPAS) { const dx = x - p.x, dz = z - p.z, f = dx * Math.sin(p.h) + dz * Math.cos(p.h), l = dx * Math.cos(p.h) - dz * Math.sin(p.h); if (Math.abs(l) < p.larg / 2 + .5 && Math.abs(f) < p.comp / 2) return p.alt * (f / p.comp + .5); }
  return naAgua() ? Math.max(0, alturaRio?.(x, z) || 0) : 0;
}
let alturaRio = null;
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
  const ar = salta(c, dt, 0), v = c.vel, ab = Math.abs(v), turbo = c.turbo > 0; if (turbo) c.turbo -= dt;
  const max = estado.teto ? Math.min(F.max, estado.teto) : F.max * (turbo ? 1.22 : 1); if (estado.teto && c.vel > max) c.vel -= (c.vel - max) * 1.6 * dt;
  c.pe = e.y > 0 ? Math.min(1, (c.pe ?? 0) + dt / (F.sobe || .01)) : 0; // veículo forte solta a força aos poucos
  if (!ar) {
    if (e.y > 0) c.vel += (v < 0 ? 24 : (12.5 * (1 + (F.ac - 1) * (F.ac > 1 ? c.pe : 1)) + (turbo ? 14 : 0)) * Math.max(-.3, 1 - v / max)) * e.y * dt; else if (e.y < 0) c.vel += (v > .5 ? -26 : v > -8 ? -7 : 0) * -e.y * dt;
    if (turbo && e.y >= 0 && v > 2) c.vel += 5 * dt; if (v > max) c.vel -= (v - max) * 1.2 * dt;
    c.vel -= c.vel * (e.y ? .05 : agua ? .7 : .5) * dt; if (parado) { if (cruza) c.vel += (cruza - c.vel) * Math.min(1, dt * 2); else c.vel *= Math.exp(-4 * dt); }
  }
  const fecha = agua && mao && v > 3.5; if (fecha && !e.y) e.y = .85; // com o dedo na Curva, o jet continua acelerando
  c.dir += (e.x - c.dir) * suave(dt, fecha ? 10 : !facil ? 8 : e.x ? 4.2 : 11); // seta: toque curto corrige de leve, segurar fecha a curva, soltar endireita as rodas na hora
  c.rv ??= c.h;
  // drift: segura o botão numa curva. O nariz vira mais que o caminho; soltar endireita e devolve um turbo.
  if (agua) { // Curva: a traseira escorrega, o jet vira quase no lugar e sai com um empurrão
    const vira = fecha && !ar && Math.abs(e.x) > .15; if (vira && !c.drift) c.dT = 0;
    if (!vira && c.drift && c.dT > .55) turbina(lim(c.dT * .4, .3, .8)); c.drift = vira ? Math.sign(e.x) : 0;
  }
  else if (!c.drift && mao && !ar && v > 8 && Math.abs(e.x) > .22) { c.drift = Math.sign(e.x); c.dPts = 0; c.dT = 0; som.efeito('drift'); }
  if (!agua && c.drift && (!mao || ab < 5.5 || v < 0)) { if (c.dPts > 45) { const pts = Math.round(c.dPts); estado.driftPts += pts; destaca('Drift ' + pts + '!'); turbina(lim(c.dPts / 260, .5, 1.8)); if (pts > 160 && Math.random() < .5) papo('drift', true); } c.drift = 0; }
  if (!agua && !c.drift && mao && !ar) c.vel -= Math.sign(v) * Math.min(ab, 13 * dt); // reto, o mesmo botão freia
  const k = lim(ab / 7, 0, 1);
  if (agua && c.drift) { c.h -= c.dir * k * dt * 2.15; c.vel -= Math.max(0, v - 14) * .75 * dt; c.dT += dt; }
  else if (c.drift) { c.h -= (c.drift * .62 + c.dir * 1.25) * k * dt * (1.55 - ab * .014); c.vel -= (e.y > 0 ? 1.6 : 5) * dt; c.dT += dt; }
  else { const giro = c.dir * k * (1.8 - ab * .029) * (F.pega + (.88 - F.pega) * lim((ab - 14) / 18, 0, 1)) * (ar ? .35 : 1) * (facil ? 1.12 : 1); c.h -= giro * dt * Math.sign(c.vel || 1); }
  let dif = angDif(c.h, c.rv); if (!ar) c.rv += dif * suave(dt, agua && c.drift ? 3.6 : c.drift ? 1.75 : agua ? 3.4 * pegaRio : 10 * F.pega); dif = angDif(c.h, c.rv); if (Math.abs(dif) > .95) { c.rv = c.h - Math.sign(dif) * .95; dif = Math.sign(dif) * .95; }
  c.lado = ab * Math.sin(dif); if (c.drift) c.dPts += Math.abs(c.lado) * dt * 9;
  const x0 = c.x, z0 = c.z; c.x += Math.sin(c.rv) * c.vel * dt; c.z += Math.cos(c.rv) * c.vel * dt;
  if (agua && !ar && !parado) { const q = rio.corrente(c.x, c.z); c.x += q.fx * dt; c.z += q.fz * dt; pegaRio = q.pega ?? 1; } else pegaRio = 1;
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
  if (agua) { if (c.drift && Math.random() < dt * 40) grafico.particula('respingo', tras(c.drift * -1.1, .35), 3); if (!ar && ab > 5 && Math.random() < dt * (10 + ab)) grafico.particula('respingo', tras((Math.random() - .5) * 1.4, .25), 2); }
  else if (!ar && ab > 7 && Math.abs(c.lado) > 2.2) { if (Math.random() < dt * 34) grafico.particula('fumaca', tras((Math.random() - .5) * 1.6, .2), 1); const fr = lim(Math.abs(c.lado) / 9, .25, 1); if (grafico.marcaPneu && (c.marca = (c.marca || 0) + ab * dt) > .7) { c.marca = 0; for (let l = curto ? 0 : .75, k = curto ? 1 : 2; k--; l = -l) { const q = tras(l, 0); grafico.marcaPneu(q.x, q.z, c.rv, fr); } } }
  if (turbo && Math.random() < dt * 30) grafico.particula(agua ? 'respingo' : 'turbo', tras((Math.random() - .5) * .7, .4), 1);
  const frente = chao(c.x + Math.sin(c.h), c.z + Math.cos(c.h)), re = chao(c.x - Math.sin(c.h), c.z - Math.cos(c.h)); c.pit = (c.pit || 0) + ((ar ? lim(-c.vy * .045, -.35, .3) : -Math.atan2(frente - re, 2) - (agua ? lim(ab / 28, 0, 1) * .1 : 0)) - (c.pit || 0)) * suave(dt, 9);
  poe(carro, c); carro.grupo.rotation.order = 'YXZ'; carro.grupo.rotation.x = c.pit; const inclina = curto ? c.dir * k * (.28 + ab * .008) : 0; carro.grupo.rotation.z = curto ? 0 : -c.dir * lim(ab / 25, 0, 1) * .05;
  if (agua) carro.grupo.position.y = alt + Math.sin(estado.t * 2.1 + c.x * .1) * .06 - .02;
  carro.animar(dt, { vel: c.vel, direcao: c.drift ? angDif(c.h, c.rv) * .8 : -c.dir, freio: e.y < 0 || (mao && !c.drift), noite: escuro(), inclina, ar });
}
/** Botão Correr: um toque liga, outro desliga; segurar também vale. Fuga já começa correndo. */
let correndo = false, corriaFuga = false, dedoC = false, dedoCT = 0;
function chaveCorrer(dt, P) {
  if (!!estado.corre !== corriaFuga) { corriaFuga = !!estado.corre; correndo = corriaFuga; } if (P) { dedoC = false; return; }
  const d = !parado && controles.segurando('correr'); if (d && !dedoC) { correndo = !correndo; dedoCT = correndo ? 0 : -99; navigator.vibrate?.(12); } if (d) dedoCT += dt; else if (dedoC && dedoCT > .45) correndo = false; dedoC = d; controles.corrida(correndo);
}
function anda(dt) {
  const p = eu(), e = parado ? semEixo : controles.eixo, m0 = Math.min(1, Math.hypot(e.x, e.y)); let m = m0;
  // Poder: um toque liga, outro desliga, e não acaba. Se segurar, vale enquanto o dedo estiver lá.
  const P = estado.poder; chaveCorrer(dt, P); const vento = P?.tipo === 'vento', seg = vento && !parado && controles.segurando('poder'); p.tonto = Math.max(0, (p.tonto || 0) - dt);
  if (vento) { if (seg && !tinhaDedo) { ligado = !ligado; dedoT = 0; } if (seg) dedoT += dt; else if (tinhaDedo && dedoT > .45) ligado = false; if (parado) ligado = false; } else ligado = false; tinhaDedo = seg;
  const usa = estado.usa = !!estado.foge || ligado && m > .1 && !(p.tonto > 0); if (usa && !usava) { som.efeito('turbo'); som.efeito('eletrico'); tremor = Math.max(tremor, .35); navigator.vibrate?.(30); rua.dispara(p); } usava = usa; controles.poder(P?.tipo || null, vento ? 1 : P?.v || 0, ligado);
  // Câmera lenta: só quando o jogador pede, no botão dela
  if (!controles.temSegundo && controles.consumir('lenta') && vento && !parado) { lenta.on = !lenta.on; som.efeito(lenta.on ? 'lento' : 'turbo'); navigator.vibrate?.(20); } if (!vento || parado) lenta.on = false; controles.lenta(vento && !parado, lenta.on);
  p.livre = Math.max(0, (p.livre || 0) - dt); let torto = 0; if (m > .1) { const s = Math.sin(estado.camH), c = Math.cos(estado.camH); torto = Math.abs(angDif(Math.atan2(s * e.y - c * e.x, c * e.y + s * e.x), p.h)); } const meia = torto > 1.1; // quer ir pra trás: primeiro vira, depois corre
  if (p.tonto > 0 || estado.preso) m = 0; const max = meia ? 2.5 : usa ? estado.vmax || 28 : p.vel > 9 ? 8.4 : naCasa && !casa.fora ? casa.anda ? estado.lento ? 2.6 : casa.anda[estado.sorrateiro ? 0 : 1] : correndo ? 5 : 2.7 : !P && !correndo ? 3.4 : 8.4; p.vel += (m * max - p.vel) * suave(dt, meia ? 12 : usa ? 5 : p.vel > 9 ? 4 : 9);
  if (m > .1) { const s = Math.sin(estado.camH), c = Math.cos(estado.camH), dx = s * e.y - c * e.x, dz = c * e.y + s * e.x; const g = angDif(Math.atan2(dx, dz), p.h) * suave(dt, 12), teto = meia ? 14 * dt : p.vel > 9 ? 3.3 * dt : 9; p.h += lim(g, -teto, teto); }
  p.x += Math.sin(p.h) * p.vel * dt; p.z += Math.cos(p.h) * p.vel * dt; const x0 = p.x, z0 = p.z; colide(p, .4); if (p.vel > 13 && !(p.livre > 0) && (Math.hypot(p.x - x0, p.z - z0) > p.vel * dt * .55 || transito.some(o => dist(o, p) < 1.9))) { p.livre = 1; p.vel = -4; som.efeito('batida'); tremor = .6; navigator.vibrate?.(90); grafico.particula('faisca', new V3(p.x, 1.1, p.z), 14); } if (p.vel > 3 && Math.hypot(p.x - x0, p.z - z0) > p.vel * dt * .55) p.vel = 3; /* encostado: não acumula corrida contra a parede, pra poder sair na hora */ chaoAndado += p.vel * dt; if (chaoAndado > (p.vel > 14 ? 4.1 : p.vel > 4.2 ? 1.25 + (p.vel - 4.6) * .14 : .82)) { chaoAndado = 0; som.efeito(estado.temNeve && !naCasa ? 'passoNeve' : 'passo'); }
  if (!(p.y > .8) && !estado.semCarro) foraDoCarro(p); p.noAr = salta(p, dt, estado.usa ? 6.6 : 5.4, !parado); /* 0,86 m; com o Poder, 1,28 m */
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
  document.body.dataset.veic = estado.veic; controles.veiculo(estado.veic); if (tipo === 'jetski' || estado.modo === 'carro') entra(); $('radio').hidden = true;
}
function trocaQuem(q) { if (estado.quem === q) return; const c = estado.modo === 'carro'; estado.quem = q; if (c) sentar(); else estado.camH = eu().h; document.body.dataset.quem = q; }

// ---------- câmera ----------
const camFoco = new V3(), camAlvo = new V3(); // reaproveitados: a câmera roda a cada quadro
const dentroDePredio = (x, z) => { if (naCasa) return casa.dentro(x, z); for (const c of COLISORES) if (!c.baixo && x > c.x0 - .4 && x < c.x1 + .4 && z > c.z0 - .4 && z < c.z1 + .4) return true; return false; };
let tremor = 0; const olhar = new V3(0, 1, 0); let cenaCam = null; const camFocoB = new V3(), mix = (a, b, k) => a + (b - a) * k;
/** Dentro de casa a câmera de cinema para antes da parede. */
function folga(q, h, d) { for (let k = 2; k <= 10; k++) { const e = d * k / 10; if (casa.dentro(q.x - Math.sin(h) * e, q.z - Math.cos(h) * e)) return Math.max(.55, d * (k - 1) / 10); } return d; }
/** Na casa: até onde a câmera pode ir para trás, a partir da pessoa, sem furar parede. Passo de 12 cm: parede é fina. */
function livreNaCasa(f, h, d) { const s = Math.sin(h), c = Math.cos(h); for (let e = .2; e <= d; e += .12) if (casa.dentro(f.x - s * e, f.z - c * e)) return Math.max(.12, e - .24); return d; }
/** Encostou de costas na parede? Procura o giro mais curto que abre espaço, em vez de deixar a câmera do outro lado. */
function giroLivre(f, h, d) { for (let g = .25; g < 3.2; g += .25) for (const s of [1, -1]) if (livreNaCasa(f, h + g * s, d) >= Math.min(d, 2)) return g * s; return 0; }
/** Câmera lenta: o tempo do jogo inteiro desacelera e o mundo em volta quase para. k vai de 0 a 1 sem tranco. */
const lenta = { on: false, k: 0 };
function moveCamera(dt) {
  const p = jogador(), car = estado.modo === 'carro', cm = controles.cam, rap = car ? lim(p.vel / ficha().max, 0, 1.25) : 0; // rap: 0 parado, 1 na máxima, mais no turbo
  estado.camH -= cm.dx * .006; estado.camV = lim(estado.camV + cm.dy * .004, .06, 1.1); if (cm.dx || cm.dy) ultCam = estado.t; cm.dx = cm.dy = 0;
  if (car && estado.t - ultCam > 1.2) { estado.camH += angDif((p.drift ? p.rv + angDif(p.h, p.rv) * .35 : p.h) + (p.vel < -2 ? Math.PI : 0), estado.camH) * suave(dt, 3.2); estado.camV += (.25 - rap * .1 - estado.camV) * suave(dt, 1.5); }
  else if (!car && p.vel > 1 && !(controles.eixo.y < -.3 && !parado) /* puxando pra trás ele vem na direção da câmera: se ela girasse junto, ele rodava em círculo */ && estado.t - ultCam > (estado.corre ? .5 : 1.6)) estado.camH += angDif(p.h, estado.camH) * suave(dt, p.vel > 9 ? 4.2 : estado.corre ? 2.4 : .9);
  const retrato = camera.aspect < 1, d = (car ? (estado.veic === 'carro' ? 6.9 : 5.6) - rap * .7 + (p.turbo > 0 ? .9 : 0) : naCasa && !casa.fora ? casa.dist || 3 : 4.4 + lim(p.vel - 7, 0, 21) * .07) * (retrato ? 1.32 : 1.12), alt = (car ? 1.5 - rap * .25 : 1.45) + (p.y || 0) * .7;
  const jet = car && estado.veic === 'jetski', calmo = jet ? 1 - lim(Math.abs(p.vel) / 15, 0, 1) : 0; // no jet a câmera fica mais alta e de lado: dá pra ver os dois, e não só as costas de quem vai atrás
  const kl = lenta.k * (car ? 0 : 1); let h = estado.camH + (jet ? .13 + calmo * (parado ? .42 : .07) : 0), vv = estado.camV * (1 - kl * .35) + (jet ? .07 : 0), dd = d * (1 - kl * .16), foco = camFoco.set(p.x, alt, p.z);
  if (cenaCam) { h = p.h + cenaCam.h + (cenaCam.olha ? 0 : Math.sin((estado.t - cenaCam.t) * .25) * .3); vv = cenaCam.v; dd = cenaCam.d; if (cenaCam.baixo) foco.y -= cenaCam.baixo; if (!car) { foco.x += Math.sin(p.h) * .5; foco.z += Math.cos(p.h) * .5; } }
  // não deixa a câmera entrar em prédio
  if (naCasa && !casa.fora && !cenaCam) { let L = livreNaCasa(foco, h, dd * Math.cos(vv)); if (L < 1.5) { const g = giroLivre(foco, h, 2.4); if (g) { estado.camH += g * suave(dt, estado.t - ultCam > .5 ? 5 : 1.5); L = livreNaCasa(foco, h = estado.camH, dd * Math.cos(vv)); } } dd = Math.min(dd, L / Math.max(.45, Math.cos(vv))); }
  else for (let k = 1; k <= 8; k++) { const q = dd * k / 8, x = foco.x - Math.sin(h) * Math.cos(vv) * q, z = foco.z - Math.cos(h) * Math.cos(vv) * q; if (dentroDePredio(x, z)) { dd = Math.max(1.6, dd * (k - 1) / 8); break; } }
  const alvo = camAlvo.set(foco.x - Math.sin(h) * Math.cos(vv) * dd, foco.y + Math.sin(vv) * dd + .3, foco.z - Math.cos(h) * Math.cos(vv) * dd);
  if (cenaCam?.corte) { // plano de cinema: a câmera pula direto pro lugar, olhando pro rosto (ou pro que for)
    const k = cenaCam, u = Math.min(1, (estado.t - k.t) / (k.dura || 6)), q = k.em(camFocoB), hh = (k.base ? k.base() : p.h) + mix(k.h, k.h1 ?? k.h, u), dq0 = mix(k.d, k.d1 ?? k.d, u) * (camera.aspect > 1 && !k.olha ? .7 : 1), dq = naCasa && !k.longe ? folga(q, hh, dq0) : dq0, vv2 = mix(k.v, k.v1 ?? k.v, u); alvo.set(q.x - Math.sin(hh) * Math.cos(vv2) * dq, Math.max(.35, q.y + Math.sin(vv2) * dq), q.z - Math.cos(hh) * Math.cos(vv2) * dq); camera.position.copy(alvo); if (k.olha) olhar.copy(k.olha); else olhar.copy(q);
  } else if (camera.position.distanceTo(alvo) > 40) { camera.position.copy(alvo); olhar.copy(foco); } else { camera.position.lerp(alvo, suave(dt, car ? 9 : 11)); if (naCasa && !casa.fora && !cenaCam) { const dx = foco.x - camera.position.x, dz = foco.z - camera.position.z, q = Math.hypot(dx, dz), L = livreNaCasa(foco, Math.atan2(dx, dz), q); if (L < q) { camera.position.x = foco.x - dx / q * L; camera.position.z = foco.z - dz / q * L; } camera.position.y = Math.min(camera.position.y, 2.7); } if (!cenaCam?.olha) olhar.lerp(foco, suave(dt, 14)); }
  carro.grupo.visible = !estado.semCarro && !(cenaCam && !car && camera.position.distanceTo(carro.grupo.position) < 5.5); tremor *= Math.exp(-6 * dt); if (car && rap > .72 && !(p.y > .1)) tremor = Math.max(tremor, (rap - .72) * .09); if (tremor > .01) { camera.position.x += (Math.random() - .5) * tremor; camera.position.y += (Math.random() - .5) * tremor; }
  luzRosto.position.lerpVectors(camera.position, olhar, .45); luzRosto.position.y += .5; const cx = cacos.ela.forca + cacos.ele.forca; if (cx > .1) { const q = /ele$/i.test(cenaCam?.quem || '') ? cacos.ele  : /ela$/i.test(cenaCam?.quem || '') ? cacos.ela : null; if (q) luzRosto.position.copy(q.grupo.position); else luzRosto.position.lerpVectors(cacos.ela.grupo.position, cacos.ele.grupo.position, .5); luzRosto.position.addScaledVector(camFocoB.subVectors(camera.position, luzRosto.position).normalize(), .30); luzRosto.color.set(q ? (q === cacos.ele ? '#3aa8ff' : '#ff4a55') : '#b45cff'); } else luzRosto.color.set('#ffd9b8'); const lr = cx > .1 && cenaCam ? .42 * cx / 2 + .1 : cenaCam?.corte ? 1.1 + clima.tempestade * 1.9 : escuro() ? (car ? 3 : 7) : 0; luzRosto.intensity += (lr - luzRosto.intensity) * suave(dt, 3);
  if (cenaCam?.olha && !cenaCam.corte) olhar.lerp(cenaCam.olha, suave(dt, 2.4)); camera.lookAt(olhar); const fov = (cenaCam?.fov || (retrato ? 57 : 48)) + (car && !cenaCam ? rap ** 1.6 * 12 + (p.turbo > 0 ? 5 : 0) : 0) + (!car && !cenaCam ? lim(p.vel - 7, 0, 21) * .85 * (1 - lenta.k) : 0);
  // ângulo aberto demais estica o que está perto da borda
  if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * (cenaCam?.corte ? 1 : suave(dt, 4)); camera.updateProjectionMatrix(); }
}
let ultCam = -9;

// ---------- marcadores ----------
function criaMarcador(x, z, raio, cor = '#ffcf4a', forca = .75) {
  const m = criarFeixe(cor, { raio: raio * 1.2, larg: 1.15, alto: 15, forca: forca * 1.3 });
  m.position.set(x, 0, z); m.visible = !naAgua(); /* na água quem mostra o caminho é o GPS */ cena.add(m); const o = { x, z, raio, cor, m }; marcas.push(o); return o;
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
function limpaMissao() { estado.teto = 0; estrada.limpa(); estrada.some(); desembarca(); if (meuCarro) { if (estado.modo === 'carro') sai(); devolveCarro(); } cruza = 0; po.apaga(); auraV = 0; estado.batalha = false; estado.lentaForca = 0; correndo = corriaFuga = false; onda.poe(null); chegada.mostra(false); tombo = null; estado.soco = null; estado.punho = 0; estado.chao = null; estado.foge = false; if (estado.colo) j.colo(false); if (estado.dorme) j.dorme(0); mundoFixo = 0; $('cartao').hidden = true; j.feixe(0, 0, 0); pino.desliga(); luta.limpa(); rua.limpa(); rua.poeMaquina(null); rua.poeCaixa(null); j.saiDeCasa(); estado.fixos = estado.sozinho = estado.semCarro = gabrielSome = false; lenta.on = false; lenta.k = 0; estado.mundo = 1; grafico.mundo(1); grafico.ouro(0); grafico.neve(0); estado.temNeve = false; j.parando = false; ofertas = []; tiraFiguras(); npcs.splice(0).forEach(n => dispensa(n.m)); cones.splice(0).forEach(m => { cena.remove(m); m.geometry.dispose(); }); tiraFugitivo(); gritos = null; rio.limpa(); maos = false; dicaRio = null; estado.sorrateiro = false; filaPapo = []; deitaBolt = false; acesas.splice(0).forEach(m => cena.remove(m)); proxima = null; falhaPendente = null; $('preto').classList.remove('on'); esperas = []; crono = null; vigia = null; parado = false; cenaCam = null; estado.acaoEla = estado.acaoEle = null;[...marcas].forEach(tiraMarca); itens.splice(0).forEach(i => cena.remove(i.m)); tiraPerseguidores(); tretaPresa = tretaLivre = 0; estado.treta = 0; fechaFala(); $('objetivo').hidden = $('barra').hidden = $('crono').hidden = $('mini').hidden = $('escolha').hidden = true; }
// Quem sai de cena fica guardado e volta depois: montar uma pessoa do zero no meio do jogo dava um engasgo.
const camarins = new Map(); const elenco = nome => { const l = camarins.get(nome), m = l?.pop() || criarNpc(nome); if (!m.nomeNoElenco) separa(m.grupo); m.nomeNoElenco = nome; return m; };
const dispensa = m => { cena.remove(m.grupo); m.golpe = 0; const l = camarins.get(m.nomeNoElenco) || []; if (l.length < (m.nomeNoElenco === 'Policial' ? 6 : 3)) { l.push(m); camarins.set(m.nomeNoElenco, l); } else m.soltar?.(); };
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
/** Marcação miudinha dentro de casa: uma setinha flutuando e um anel no chão, bem em cima do lugar. Aparece até através da parede, pra ninguém ficar procurando. */
const pino = (() => {
  const g = new THREE.Group(), mat = op => new THREE.MeshBasicMaterial({ color: '#1fb4ff', transparent: true, opacity: op, depthTest: false, depthWrite: false, fog: false }), seta = new THREE.Mesh(new THREE.ConeGeometry(.055, .12, 4).rotateX(Math.PI), mat(.95)), borda = new THREE.Mesh(new THREE.ConeGeometry(.078, .165, 4).rotateX(Math.PI), mat(.9)), anel = new THREE.Mesh(new THREE.RingGeometry(.17, .21, 32).rotateX(-Math.PI / 2), mat(.8));
  borda.material.color.set('#ffffff'); borda.renderOrder = 20; seta.renderOrder = 21; anel.renderOrder = 19; borda.position.y = .008; const alto = new THREE.Group(); alto.add(borda, seta); g.add(alto, anel); anel.position.y = .03; g.visible = false; g.userData.inteiro = g.userData.casa = true; cena.add(g);
  return { grupo: g, liga(p, quem) { const c = quem === 'ela' ? '#ff1e2d' : '#0a8cff'; seta.material.color.set(c); anel.material.color.set(c); g.position.set(p.x, 0, p.z); g.visible = true; }, desliga() { g.visible = false; },
    anda(o) { alto.position.y = 1.28 + Math.sin(estado.t * 3.2) * .05; alto.rotation.y = estado.t * 1.6; alto.scale.setScalar(lim(camera.position.distanceTo(g.position) / 3.6, 1, 2.4)); const k = 1 + .16 * Math.sin(estado.t * 3.2); anel.scale.set(k, 1, k); g.visible = !parado; } };
})();
/** Da cama até a sala tem que passar pela porta do quarto. */
const caminhoPe = (o, m) => { if (casa !== lar) return [m]; const q = casa.lim.x0 + 9.6, z = casa.lim.z0 + 4.3; if (naCasa && (o.x > q) !== (m.x > q)) return o.x > q ? [...(Math.abs(o.z - z) > .5 && o.x > q + .5 ? [{ x: q + .75, z }] : []), { x: q - .6, z }, m] : [{ x: q + .6, z }, m]; return [m]; };
const ponto = p => typeof p !== 'string' ? p : p.endsWith('Casa') ? NA_CASA[p.slice(0, -4)] : LUGARES[p];
let ultAviso = -9;
function podePegar(op) { // o que é a pé avisa em vez de ignorar
  if (!op.aPe || estado.modo === 'pe') return true; if (estado.t - ultAviso > 5) { ultAviso = estado.t; aviso('Sai do carro', 'Essa parte é a pé', 1.8); } return false;
}
function chamaCarro() { // traz o carro para perto, num lugar livre
  const p = eu(), c = estado.carro; for (const d of [3.6, 5, 7]) for (let k = 0; k < 8; k++) { const a = estado.camH + 1.6 + k * .785, q = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }, x = q.x, z = q.z; if (colide(q, 2.6) || transito.some(o => dist(o, { x, z }) < 5)) continue; const naX = VIAS_Z.some(v => Math.abs(v - z) < 7); Object.assign(c, { x, z, h: naX ? Math.PI / 2 : 0, vel: 0, lado: 0, dir: 0 }); c.rv = c.h; poe(carro, c); som.efeito('buzina'); grafico.particula('poeira', new V3(x, .4, z), 14); return; }
}
const NOMES = { ela: 'Marina, a Pitomba', ele: 'Gabriel', bolt: 'Bolt, o cachorro' };
let fala = null;
/** Legenda 10% mais lenta que o ritmo escrito nas cenas: dá tempo de ler tudo sem correr. */
const CALMA = 1.25;
/** Ordem dos rostos em img/caras.webp (4 por linha). Quem não está aqui fica com a letra. */
const CARAS = ['ela', 'ele', 'bolt', 'Boto', 'Victor', 'Paiva', 'Policial', 'Vigia', 'Mãe do Gabriel', 'Dona do brigadeiro', 'Leandro', 'Lucas', 'Guilherme', 'Sílvia', 'Moço do tucumã', 'Raivoso', 'Verena', 'Capanga', 'Lívia'];
function poeCara(quem) { const n = String(quem).replace(/ \(.*/, ''), i = CARAS.indexOf(n === 'Gabriel' ? 'ele' : n), e = $('fala'); if (i < 0) return void delete e.dataset.cara; e.dataset.cara = ''; e.style.setProperty('--cara', `${i % 4 / 3 * 100}% ${(i >> 2) / 4 * 100}%`); }
function abreFala(quem, dito, dur) { dur *= CALMA; poeCara(quem); texto('quem', NOMES[quem] || quem); texto('dito', dito); $('fala').dataset.q = NOMES[quem] ? quem : quem === 'Boto' || quem === 'Vigia' ? quem.toLowerCase() : 'outro'; $('fala').dataset.l = String(quem)[0]; if (/^Victor/.test(quem)) $('fala').dataset.v = ''; else delete $('fala').dataset.v; $('fala').hidden = false; fala = { fim: estado.t + dur }; if (quem === 'ela') ela.falando = dur; else if (quem === 'ele') ele.falando = dur; depois(() => (quem === 'bolt' ? som.efeito('latido') : som.voz(quem, dito))); } // montar a voz cria dezenas de nós de áudio
$('fala').style.pointerEvents = 'auto'; $('fala').addEventListener('pointerup', () => { if (fala && fala.fim - estado.t < 99) fala.fim = Math.min(fala.fim, estado.t); });
function fechaFala() { $('fala').hidden = true; fala = null; ela.falando = ele.falando = 0; for (const n of npcs) n.m.falando = 0; if (lucas) lucas.falando = 0; } // fala acabou ou foi pulada: todo mundo fecha a boca

let leuObj = 0;
const j = {
  /** Fala na tela; a promessa termina quando some. Não trava os controles. */
  falar(quem, texto) { const q = j._falar(quem, texto); q.catch(() => {}); return q; },
  async _falar(quem, texto) { filaPapo = []; if (/rádio/.test(quem)) som.efeito('radio'); mexeBoca(quem, (1.3 + texto.length * .05) * CALMA); abreFala(quem, texto, 1.3 + texto.length * .05); if (!NOMES[quem] && !rio.falou(quem, 1.3 + texto.length * .05) && !naAgua() && !estado.semCarro && !perseguidores.length && Math.abs(jogador().vel) < 5) chamaFigurante(quem).m.falando = 1.3 + texto.length * .05; const f = fala; await espera(() => fala !== f || estado.t >= f.fim); if (fala === f) fechaFala(); },
  /** Texto do objetivo no topo. */
  objetivo(texto) { const o = $('objetivo'); clearTimeout(leuObj); o.classList.remove('leu'); o.textContent = texto; o.hidden = !texto; if (texto) { som.efeito('toque'); leuObj = setTimeout(() => o.classList.add('leu'), 6000 + texto.length * 80); } }, // aparece, dá tempo de ler e sai da frente. Na pausa ele tá lá
  /** Vai até um lugar ('cinema' ou {x,z}). op: {tempo: segundos (falha se acabar), raio=7, aPe, deCarro} */
  async irAte(lugar, op = {}) {
    const p = ponto(lugar), m = criaMarcador(p.x, p.z, op.raio || 7);
    if (op.tempo) j.cronometro(op.tempo);
    const guiaPe = estado.semCarro; if (naCasa) { m.m.visible = false; pino.liga(p, estado.quem); } try { await espera(dt => { const o = jogador(); if (naCasa) pino.anda(o); if (guiaPe) rua.ate(dt, caminhoPe(o, m), naCasa ? .34 : 1); return dist(o, m) < m.raio && podePegar(op); }); } finally { if (guiaPe) rua.apagaGuia(); pino.desliga(); } // deCarro é só sugestão: a pé também vale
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
  npc(nome, o) { if (typeof o === 'string') o = NA_CASA[o]; const n = { nome, m: elenco(nome), x: o.x, z: o.z, h: o.h || 0, y: o.y || 0, parado: !!o.fixo }; if (o.z > LIM_AGUA.z1 && !naCasa) colide(n, .45); cena.add(n.m.grupo); poe(n.m, n); npcs.push(n); return n; },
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
  barra(frase, v) { some('barra', frase == null); if (frase != null) { if (calma('barratxt') || !$('barratxt').textContent) texto('barratxt', frase); largura('barrafill', v || 0); } },
  // ---------- MDP 2 ----------
  /** Clima da missão. racha, tempestade e apagao de 0 a 1; em = segundos até chegar lá. */
  clima({ em = 0, ...q } = {}) { for (const k in q) { climaAlvo[k] = q[k]; climaPasso[k] = em && !fita ? Math.abs(q[k] - clima[k]) / em : Infinity; } if (!em || fita) andaClima(0); },
  musica(m) { som.musica(m); }, adianta(l) { som.aquece(l); },
  /** Põe os três no jet ski num ponto do rio. manso = só se estiver longe dali. */
  noRio(p, manso) { grafico.modoRio?.(true); if (estado.veic !== 'jetski') trocaVeiculo('jetski', p); else if (!manso || dist(estado.carro, p) > 60) { Object.assign(estado.carro, { vel: 0, lado: 0, dir: 0, y: 0, vy: 0, drift: 0, turbo: 0, x: p.x, z: p.z, h: p.h ?? estado.carro.h }); estado.carro.rv = estado.carro.h; estado.camH = estado.carro.h; } if (estado.modo !== 'carro') entra(); },
  async _parte(nome, op) {
    if (op.inicio && dist(estado.carro, op.inicio) > 26) j.noRio(op.inicio);
    const c = rio[nome](op); j.objetivo(op.objetivo || $('objetivo').textContent);
    try { await ateOFim(c); som.efeito('moeda'); } finally { rio.limpa(); j.barra(null); j.objetivo(''); controles.dica(null); dicaRio = null; }
  },
  corrida(op) { return j._parte('corrida', op); }, fuga(op) { return j._parte('fuga', op); }, resgate(op) { return j._parte('resgate', op); },
  // ---------- missão 2 ----------
  /** Entra na casa: só ela passa a existir. */
  emCasa(op = {}) { aPe(); naCasa = true; document.body.dataset.casa = ''; casa.grupo.userData.luz = op.luz ?? 5; casa.malhas.luz.material.color.setScalar(op.luz > 12 ? 3.2 : .25); casa.porta(0); grafico.modoCasa(casa.grupo); tiraFiguras(); },
  saiDeCasa() { if (!naCasa) return; naCasa = false; delete document.body.dataset.casa; j.tv(false); casa.grupo.visible = false; grafico.modoCasa(null); casa = lar; },
  /** Entra num dos lugares do shopping: 'mall' | 'garagem' | 'terraco'. */
  emLugar(nome, op = {}) { aPe(); if (naCasa) j.saiDeCasa(); casa = ACHA(nome); naCasa = true; casa.grupo.position.z = casa.base.z; if (casa.fora) casa.lim.z0 = Math.max(casa.base.z - 60, casa.z0_ ??= casa.lim.z0); casa.grupo.userData.fora = !!casa.fora; casa.grupo.userData.luz = op.luz ?? 10; casa.grupo.userData.luzes = casa.luzes; casa.grupo.userData.raio = casa.raio; casa.grupo.userData.loja = true; if (nome === 'garagem') casa.grupo.userData.chuva = false; if (nome === 'mall') { shop.mall.abrePorta(false); shop.mall.claraboia(true); shop.mall.fecha(false); } casa.uLuz.value = 1; grafico.modoCasa(casa.grupo); tiraFiguras(); },
  luzDoLugar(v) { if (casa.uLuz) { casa.uLuz.value = v; casa.grupo.userData.luz = 10 * v; } }, choveAqui(v) { casa.grupo.userData.chuva = !!v; }, claraboia(quebrou) { shop?.mall.claraboia(!quebrou); }, grade(v) { shop?.mall.fecha(v); },
  /** A Marina puxa o telhado do shopping: ele range, treme, e sobe placa por placa pro céu da tempestade. */
  async arrancaTelhado() {
    if (fita) { shop?.mall.claraboia(false); return; } const p = estado.ela, X = MALL.x + 19.5, Z = MALL.z, O = new V3(X, 8.2, Z); let T = 0, solto = false, fora = false, chao = false; shop.mall.claraboia(true);
    j.plano('ponto', { em: v => v.set(p.x + .4, 1.5, p.z - .2), base: () => Math.atan2(X - p.x, Z - p.z), h: .16, h1: .04, v: -.20, d: 3.1, d1: 2.7, fov: camera.aspect < 1 ? 84 : 72, olha: O, dura: 4.4, ela: 'grito' }); j.aura('ela', .7, 1); som.efeito('nevoa'); som.efeito('metal'); som.efeito('vento');
    await espera(dt => { T += dt; shop.mall.telhado(T); if (T < .95) tremor = Math.max(tremor, .15 + T * .5); else if (!solto) { solto = true; tremor = 2; navigator.vibrate?.([160, 40, 200]); som.efeito('vidro'); som.efeito('batida'); som.efeito('rajada'); casa.grupo.userData.chuva = true; grafico.estalo?.(); }
      if (solto) tremor = Math.max(tremor, .35 * Math.max(0, 1 - (T - .95) / 2)); if (T > 1.45 && !chao) { chao = true; j.plano('ponto', { em: v => v.set(X + 3.6, .55, Z - 4.2), base: () => -.9, h: 0, h1: .30, v: -.02, d: .1, fov: camera.aspect < 1 ? 92 : 78, olha: new V3(X + .4, 13, Z - .4), dura: 2.4, ela: 'grito' }); }
      if (T > 2.1 && !fora) { fora = true; grafico.estalo?.(); j.raioEm(X - 5, Z + 5, 1); } O.y = 8.2 + 3 * Math.min(1, Math.max(0, T - .9) / .5); return T > 3.35; });
    shop.mall.claraboia(false);
  }, portaDoEscritorio(v) { shop?.mall.abrePorta(v); },
  /** Fala solta, no meio da ação. */
  grita(q, t) { falaSolta(q, t); },
  async _luta(nome, op) { if (op.inicio) j.poe(estado.quem, op.inicio); if (op.objetivo) j.objetivo(op.objetivo); const c = luta.parte(nome, op); estado.batalha = nome !== 'encolha'; try { await espera(dt => { c.passo(dt); if (c.fim === 'perdeu') throw new Falha(c.motivo); return c.fim === 'venceu'; }); som.efeito('moeda'); } finally { estado.batalha = false; luta.limpa(); rua.apagaGuia(); j.barra(null); j.objetivo(''); } },
  encolha(op) { return j._luta('encolha', op); }, tiroteio(op) { return j._luta('tiroteio', op); }, trilha(op) { return j._luta('trilha', op); }, surra(op) { return j._luta('surra', op); },
  // ---------- missão 4 ----------
  async _estrada(nome, op) { if (op.inicio) j.poe(estado.quem, op.inicio); if (op.objetivo) j.objetivo(op.objetivo); estado.batalha = /escolta|redemoinho|porao/.test(nome); const c = estrada.parte(nome, nome === 'escolta' || nome === 'decola' && carona ? { ...op, carro: carona } : op); try { await espera(dt => { c.passo(dt); if (c.fim === 'perdeu') throw new Falha(c.motivo); return c.fim === 'venceu'; }); som.efeito('moeda'); } finally { estado.batalha = false; estrada.limpa(); j.barra(null); j.objetivo(''); } },
  escolta(op) { return j._estrada('escolta', op); }, ponte(op) { return j._estrada('ponte', op); }, redemoinho(op) { return j._estrada('redemoinho', op); }, decola(op) { return j._estrada('decola', op); }, porao(op) { return j._estrada('porao', op); },
  /** O carro do Lucas. embarca: ele dirige com a Marina e o Bolt, e o Gabriel fica a pé. volante: o Gabriel assume. */
  embarca(l) { aPe(); const c = montaCarro(); c.grupo.visible = true; c.grupo.rotation.set(0, l.h || 0, 0); lucas.senta = 1; [[lucas.grupo, 0], [ela.grupo, 1], [bolt.grupo, 2]].forEach(([g, i]) => { c.grupo.add(g); g.position.copy(c.assentos[i]); g.rotation.set(0, 0, 0); g.visible = true; }); carona = { c, x: l.x, z: l.z, h: l.h || 0, vel: 0, y: 0 }; poe(c, carona); return carona; },
  desembarca, volante(l) { if (estado.modo === 'carro' && meuCarro) { Object.assign(estado.carro, { x: l.x, z: l.z, h: l.h || 0, rv: l.h || 0, vel: l.vel || 0, dir: 0, lado: 0, drift: 0, turbo: 0, y: 0, vy: 0 }); poe(carro, estado.carro); estado.camH = l.h || 0; return; }
    carona = null; const c = montaCarro(); meuCarro = carro; carro.grupo.visible = false; carro = c; c.grupo.visible = true; estado.veic = 'carro'; estado.semCarro = false; Object.assign(estado.carro, { x: l.x, z: l.z, h: l.h || 0, rv: l.h || 0, vel: l.vel || 0, dir: 0, lado: 0, drift: 0, turbo: 0, y: 0, vy: 0 }); entra(); lucas.senta = 1; c.grupo.add(lucas.grupo); lucas.grupo.position.copy(c.assentos[2]); lucas.grupo.position.x = .36; lucas.grupo.rotation.set(0, 0, 0); bolt.grupo.position.x = -.34; poe(c, estado.carro); },
  cruzeiro(v) { cruza = v; }, vento(o) { Object.assign(estrada.ar, o); if ('poeira' in o) grafico.poeira(o.poeira); },
  carreta(l, tomba = 0) { const c = estrada.pegaCarreta(); c.grupo.visible = !!l; if (l) { c.grupo.position.set(l.x, 0, l.z); c.grupo.rotation.y = l.h || 0; c.pivo.rotation.z = -1.52 * tomba; } }, aviao(l) { const a = estrada.pegaAviao(); a.grupo.visible = !!l; if (l) { a.grupo.position.set(l.x, l.y || 0, l.z); a.grupo.rotation.set(l.sobe ? -l.sobe : 0, 0, 0); a.gira(estado.t * 28); } },
  /** Troca de roupa só nesta missão: o que está guardado no camarim não muda. */
  veste(r) { for (const q of ['ela', 'ele']) { const quer = r?.[q] || null; if (JSON.stringify(quer) === JSON.stringify(fantasia[q] || null)) continue; if (quer) fantasia[q] = quer; else delete fantasia[q]; refaz(q); } },
  /** Rua, a pé, sem carro nenhum da gente. */
  naRua() { aPe(); j.saiDeCasa(); },
  get emPe() { return camera.aspect < 1; }, get pulando() { return !!fita; }, neve(v) { grafico.neve(v); estado.temNeve = v > .3; }, ouro(v) { grafico.ouro(v); }, porta(a) { casa.porta(a); }, luzDaCasa(v) { casa.grupo.userData.luz = v; },
  /** Põe alguém num lugar: j.poe('ela', 'sofa') ou {x,z,h}. */
  poe(q, l) { const p = typeof l === 'string' ? NA_CASA[l] : l; Object.assign(estado[q], { x: p.x, z: p.z, h: p.h ?? estado[q].h, vel: 0, y: 0, vy: 0, tonto: 0 }); if (q === estado.quem) estado.camH = estado[q].h; },
  /** Um olha pro outro (ou pra um ponto). */
  olha(q, l) { const a = estado[q], b = typeof l === 'string' ? estado[l] || npcs.find(n => n.nome === l) || NA_CASA[l] : l; a.h = Math.atan2(b.x - a.x, b.z - a.z); },
  fixos(v) { estado.fixos = v; }, sozinho(v) { estado.sozinho = v; const o = mPar().grupo; o.visible = !v; bolt.grupo.visible = !v; mEu().grupo.visible = true; }, vira(q) { trocaQuem(q); if (estado.sozinho) j.sozinho(true); },
  some(nome) { for (let i = npcs.length; i--;) if (npcs[i].nome === nome) { dispensa(npcs[i].m); npcs.splice(i, 1); } },
  tv(v) { if (!v) { if (tvLiga) { tvLiga = false; casa.tv(null); casa.estudio.visible = casa.painel.visible = false; casa.grupo.userData.tv = false; j.some('Victor'); } return; } if (tvLiga) return; tvLiga = true; casa.estudio.visible = true; casa.grupo.userData.tv = true; const n = j.npc('Victor', { x: ESTUDIO.x - .25, z: ESTUDIO.z - .2, h: 0, fixo: true }); n.parado = true; n.m.grupo.userData.casa = true; casa.tv(casa.telaRT.texture); fotoTv(); },
  /** O cartaz de procurados, com a foto dos dois tirada na hora. */
  cartaz() { for (const [i, q, m] of [[0, 'ela', ela], [1, 'ele', ele]]) { const o = estado[q], a = q === 'ela' ? 1.52 : 1.6; camRetrato.position.set(o.x + Math.sin(o.h + .16) * .78, a + .02, o.z + Math.cos(o.h + .16) * .78); camRetrato.lookAt(o.x, a, o.z); grafico.foto(casa.retratos[i], camRetrato, [m.grupo]); } casa.painel.visible = true; },
  correr(op) { return j._rua('correr', op); }, voar(op) { return j._rua('voar', op); }, salvar(op) { return j._rua('salvar', op); }, raio(op) { return j._rua('raio', op); }, maquina(p, v) { rua.poeMaquina(p, v); }, caixa(q) { rua.poeCaixa(q); }, mente(op) { return j._rua('mente', op); }, cercado(op) { if (fita) return; rua.cercado(op); rua.segura(); j.barra(null); }, encurrala(op) { let solto = false; j.plano('cerco', { dura: 2.2 }); return j._rua('encurrala', { fica: true, ...op, solta() { if (!solto) { solto = true; j.solta(); } } }); },
  async _rua(nome, op) { if (op.inicio) j.poe(estado.quem, op.inicio); if (op.objetivo) j.objetivo(op.objetivo); const c = rua.parte(nome, op); try { await ateOFim(c); som.efeito('moeda'); } finally { if (op.fica && c.fim === 'venceu') rua.segura(); else rua.limpa(); j.barra(null); j.objetivo(''); } },
  /** O raio que dá a velocidade: cai três vezes no Gabriel, estoura o chão e fica correndo no corpo dele. */
  async raioNele() {
    const p = estado.ele, bate = (f, som2) => { grafico.raio(p.x, p.z); rua.dispara(p); rua.descarga('ele', .55, f); som.efeito(som2); som.efeito('eletrico'); };
    som.efeito('eletrico'); rua.descarga('ele', .3, .5); await j.esperar(.5); bate(1.4, 'raioPerto'); tremor = 2.2; navigator.vibrate?.([220, 60, 160]); j.clarao(true); rua.estoura(p); j.some('Paiva'); await j.esperar(.16);
    tombo = { k: 0, alvo: 1, v: 0, x: p.x, z: p.z }; j.plano('raioEle', { ele: null, h: Math.PI + 1.0, h1: Math.PI + .75, d: 5.4, d1: 4.8, v: .06 }); j.clarao(false); await j.esperar(.34); grafico.raio(p.x, p.z); rua.descarga('ele', .5, 1.2); tremor = Math.max(tremor, 1.4); await j.esperar(.9); som.efeito('zumbido'); j.plano('chao', { ele: null }); await j.esperar(1.9);
  },
  /** O tapa do Victor, inteiro na tela: ele arma, a mão abre, o Gabriel voa, bate no chão e vem arrastando na neve. */
  async tapaDoVictor() {
    if (fita) return; const V = npcs.find(n => n.nome === 'Victor'), p = estado.ele; if (!V) return; const l = Math.hypot(p.x - V.x, p.z - V.z) || 1, dx = (p.x - V.x) / l, dz = (p.z - V.z) / l, rumo = Math.atan2(dx, dz), x0 = p.x, z0 = p.z, VOO = 7.6, ARR = 3.4, neve = (n, y = .2) => grafico.particula('fumaca', new V3(p.x, y, p.z), n);
    p.h = rumo + Math.PI; V.h = rumo; j.plano('ponto', { em: v => v.set(V.x + dx * 3.6, 1.25, V.z + dz * 3.6), base: () => rumo + Math.PI * 1.5, h: .30, h1: .12, v: .05, d: 8.2, d1: 7.4, fov: camera.aspect < 1 ? 82 : 52, dura: 2.6, ele: 'serio' }); po.liga(.9, .6); let T = 0, bateu = false;
    await espera(dt => { T += dt; V.m.golpe = Math.min(.50, T / .95); return V.m.golpe >= .50; });
    po.liga(1.3, 1.3); som.efeito('raioPerto'); som.efeito('rajada'); som.efeito('batida'); tremor = 1.8; navigator.vibrate?.([140, 40, 90]); j.clarao(true); grafico.particula('faisca', new V3((p.x + V.x) / 2, 1.3, (p.z + V.z) / 2), 26); tombo = { voo: true, acao: 'voa', k: 0, x: p.x, y: 0, z: p.z }; T = 0;
    await espera(dt => { T += dt * (T < .05 ? .16 : 1); if (T > .03) j.clarao(false); V.m.golpe = Math.min(.84, .50 + T * .5); const u = Math.min(1, T / .82), s = VOO * (1 - (1 - u) ** 1.5), q = tombo; p.x = q.x = x0 + dx * s; p.z = q.z = z0 + dz * s; q.y = 1.9 * 4 * u * (1 - u) * .82 + .17 * u; q.k = Math.min(1, u * 1.5); q.z2 = Math.sin(u * Math.PI) * .22; if (Math.random() < .6) grafico.particula('faisca', new V3(p.x, q.y + .8, p.z), 1); return u >= 1; });
    // caiu: a câmera vai pro chão, atrás da cabeça dele, e o Victor fica pequeno lá no fundo
    tremor = 1.9; navigator.vibrate?.([180, 50, 120]); som.efeito('batida'); som.efeito('metal'); neve(14); tombo.acao = null; tombo.z2 = 0; j.plano('ponto', { em: v => v.set(p.x + dx * .9, .55, p.z + dz * .9), base: () => rumo + Math.PI, h: .24, h1: .10, v: .13, d: 3.5, d1: 3.0, fov: camera.aspect < 1 ? 76 : 58, dura: 2.6 }); T = 0;
    await espera(dt => { T += dt; const u = Math.min(1, T / 1.05), s = VOO + ARR * (1 - (1 - u) ** 2.4), q = tombo; p.x = q.x = x0 + dx * s; p.z = q.z = z0 + dz * s; q.y = .17 + Math.abs(Math.sin(u * 9)) * .10 * (1 - u); if (u < .85) { neve(2); tremor = Math.max(tremor, .25 * (1 - u)); } if (!bateu && u > .1) { bateu = true; som.efeito('drift'); } V.m.golpe = Math.max(0, V.m.golpe - dt * .9); return u >= 1; });
    V.m.golpe = 0; po.liga(.35); await j.esperar(1.0);
  },
  /** O soco do Gabriel, em superforça. A mão do Victor já tava lá esperando: para o punho no ar e não solta. */
  async socoNoVictor() {
    if (fita) return; const V = npcs.find(n => n.nome === 'Victor'), p = estado.ele; if (!V) return; const l = Math.hypot(p.x - V.x, p.z - V.z) || 1, dx = (p.x - V.x) / l, dz = (p.z - V.z) / l, rumo = Math.atan2(dx, dz), ate = 1.12, arr = x => { p.x = V.x + dx * x; p.z = V.z + dz * x; }; let T = 0;
    p.h = rumo + Math.PI; V.h = rumo; j.plano('ponto', { em: v => v.set(V.x + dx * l * .5, 1.25, V.z + dz * l * .5), base: () => rumo + Math.PI * 1.5, h: .22, h1: .10, v: .05, d: 7.4, d1: 4.6, fov: camera.aspect < 1 ? 80 : 50, dura: 1.5, ele: 'grito' }); j.aura('ele', .6, 1); som.efeito('turbo');
    await espera(dt => { T += dt; const u = Math.min(1, T / .75); estado.soco = { l: -1, u: Math.min(.10, u * .2), alto: .50 }; return u >= 1; }); T = 0; som.efeito('rajada');
    await espera(dt => { T += dt; const u = Math.min(1, T / .22); estado.punho = Math.max(0, u * 2 - 1); arr(l + (ate - l) * u * u); estado.soco = { l: -1, u: .10 + .30 * u, alto: .50 }; V.m.golpe = .42 + .22 * u; grafico.particula('faisca', new V3(p.x, .3 + Math.random() * 1.2, p.z), 2); return u >= 1; });
    // o soco morre na palma dele
    estado.punho = 1; arr(ate); som.efeito('batida'); som.efeito('raioPerto'); tremor = 2; navigator.vibrate?.([170, 40, 60]); j.clarao(true); po.liga(1.1, 1.2); grafico.particula('faisca', new V3(V.x + dx * .56, 1.42, V.z + dz * .56), 30); j.plano('punho', { largo: 1, ele: 'grito' }); T = 0;
    await espera(dt => { T += dt; if (T > .06) j.clarao(false); arr(ate + Math.sin(T * 70) * .018 * Math.exp(-T * 3)); V.m.golpe = .70; estado.soco = { l: -1, u: .46, alto: .50 }; return T >= 1.2; });
  },
  colo(v) { estado.colo = v; if (!v) { ela.grupo.rotation.set(0, estado.ela.h, 0); ela.grupo.rotation.order = 'XYZ'; } },
  /** Ele correndo com ela no colo, de um ponto a outro, em supervelocidade. As falas rolam por cima. */
  async fogeComEla(a, b, falas) {
    if (fita) return; const p = estado.ele, D = Math.hypot(b.x - a.x, b.z - a.z), h = Math.atan2(b.x - a.x, b.z - a.z), DUR = Math.max(D / 21, falas.reduce((s, q) => s + 1.3 + q[1].length * .05, 0) * CALMA + .3), pe = camera.aspect < 1, em = v => v.set(p.x, 1.15, p.z); let T = 0, cena = -1; j.poe('ele', { ...a, h }); j.colo(true); estado.foge = true; // o Bolt some da tela na corrida: ele não acompanha 80 por hora
    const VISTAS = [{ base: () => h + Math.PI * .60, h: .1, h1: -.15, v: .02, d: 5.4, d1: 4.6, fov: pe ? 78 : 58 }, { base: () => h + Math.PI, h: -.50, h1: -.30, v: .02, d: 4.0, d1: 3.4, fov: pe ? 74 : 56 }, { base: () => h, h: -.25, h1: .05, v: .12, d: 5.2, d1: 7.5, fov: pe ? 82 : 66 }];
    const corre = espera(dt => { T += dt; const u = Math.min(1, T / DUR), n = Math.min(2, u * 3 | 0); if (n !== cena) { cena = n; j.plano('ponto', { em, dura: DUR / 3, ...VISTAS[n], ele: null, ela: null }); } p.x = a.x + (b.x - a.x) * u; p.z = a.z + (b.z - a.z) * u; p.h = h; p.vel = u < 1 ? 21 : 0; tremor = Math.max(tremor, u < 1 ? .10 : 0); return u >= 1; });
    for (const [q, t] of falas) await j.falar(q, t); await corre; estado.foge = false; p.vel = 0;
  },
  /** v: 1 dormindo, .3 acordado mas deitado, 0 de pé. */
  dorme(v) { estado.dorme = v; lar.coberta(v); if (!v) { ele.grupo.rotation.set(0, estado.ele.h, 0); ele.grupo.rotation.order = 'XYZ'; } },
  soltaPunho() { estado.soco = null; estado.punho = 0; const V = npcs.find(n => n.nome === 'Victor'); if (V) V.m.golpe = 0; },
  /** Depois do tombo: ergue o tronco, tenta ficar de pé, não aguenta e cai sentado. Fica sentado até j.chao(false). */
  async tentaLevantar(fala) {
    if (fita) { j.chao(true); return; } const p = estado.ele, x = p.x - Math.sin(p.h) * .88, z = p.z - Math.cos(p.h) * .88, q = estado.chao = { k: 0, e: 0, x, z }; tombo = null; p.x = x; p.z = z; p.vel = 0; let T = 0; som.efeito('tecido');
    j.plano('ponto', { em: v => v.set(x, .62, z), base: () => p.h + Math.PI, h: .75, h1: .55, v: .06, d: 4.0, d1: 3.2, fov: camera.aspect < 1 ? 66 : 46, dura: 5, ele: 'brava' });
    await espera(dt => { T += dt; const u = Math.min(1, T / 1.1); q.k = u * u * (3 - 2 * u); return u >= 1; }); await j.esperar(.35); T = 0; som.efeito('passo');
    await espera(dt => { T += dt; const u = Math.min(1, T / 1.15); q.e = .85 * u * u * (3 - 2 * u); return u >= 1; }); await j.esperar(.3); T = 0;
    await espera(dt => { T += dt; const u = Math.min(1, T / .26); q.e = .85 * (1 - u * u); return u >= 1; }); q.e = 0; som.efeito('batida'); tremor = Math.max(tremor, .6); navigator.vibrate?.(80); grafico.particula('fumaca', new V3(x, .15, z), 8); if (fala) await j.falar('ele', fala);
  },
  chao(v) { const p = estado.ele; if (v) estado.chao = { k: 1, e: 0, x: p.x, z: p.z }; else if (estado.chao) { estado.chao = null; ele.grupo.rotation.set(0, p.h, 0); ele.grupo.rotation.order = 'XYZ'; } tombo = null; },
  /** Levanta: corta pra ele agachado, depois em pé. */
  async levanta() { tombo = null; j.plano('ele', { ele: 'sorrateiro', d: 3.0, d1: 2.6, v: .05, baixo: 0 }); som.efeito('passo'); await j.esperar(1.0); estado.acaoEle = 'serio'; await j.esperar(.4); },
  /** Pausa de verdade, com um cartão na tela, para explicar um poder novo. */
  cartao(o) {
    if (fita) return; const e = $('cartao'); e.dataset.q = o.quem; $('cartq').style.cssText = $('fala').style.cssText; poeCara(o.quem); $('cartq').style.setProperty('--cara', $('fala').style.getPropertyValue('--cara')); $('cartt').textContent = o.titulo; $('cartx').textContent = o.texto; $('cartb').textContent = o.botao || 'Bora'; $('cartl').replaceChildren(...o.passos.map(([a, b]) => dom('li', '', dom('b', '', a), dom('span', '', b))));
    fechaFala(); estado.rodando = false; controles.mostrar(false); $('hud').hidden = true; e.hidden = false; som.efeito('estalo'); return new Promise(ok => { $('cartb').onclick = () => { e.hidden = true; $('hud').hidden = false; controles.mostrar(true); estado.rodando = true; som.iniciar?.(); som.mudo(mudo); som.efeito('brilho'); ok(); }; });
  },
  /** O feixe verde do laboratório: quanto do caminho até o céu, em quantos segundos, e com que força. */
  feixe(v, seg, forca) { grafico.feixe(v, seg, forca); },
  /** Eletricidade viva em volta de um deles. */
  /** O pó verde do Victor: quanto sai, estouro, e quanto dele vem de quem está sendo roubado. */
  po(v = 0, pico = 0, roubando = 0) { po.liga(v, pico, roubando); }, auraVerena(v) { auraV = v; }, auraLivia(v) { auraL = v; }, forcaLenta(v) { estado.lentaForca = v; },
  /** Velocidade máxima da vez, em m/s (0 tira o limite). */
  teto(v) { estado.teto = v; },
  aura(quem, v = 0, pico = 0) { rua.descarga(quem, v, pico); if (pico) som.efeito(quem === 'ela' ? 'nevoa' : 'eletrico'); },
  treme(v) { tremor = Math.max(tremor, v); }, clarao(v) { $('branco').classList.toggle('on', v); }, raioEm(x, z, cor) { grafico.raio(x, z, cor ? rua.RUBRO : null); if (cor) rua.nevoa.golpe(x, z); som.efeito(cor ? 'raioDela' : Math.hypot(x - camera.position.x, z - camera.position.z) > 75 ? 'trovaoLonge' : 'trovao'); tremor = Math.max(tremor, .7); }, mundo(v) { mundoFixo = v; },
  guarda(k, v) { try { localStorage.setItem('mdp2-escolha-' + k, v); } catch { /* sem armazenamento */ } },
  brilha(v) { maos = v; if (v) som.efeito('brilho'); },
  /** Cena de cinema: segura os controles e escolhe o plano. nome: 'casal' | 'ela' | 'ele' | 'boto' | 'tras' | 'largo'. */
  plano(nome, op = {}) { parado = true; if ('eles' in op) { estado.acaoEla = estado.acaoEle = op.eles; } if ('ela' in op) estado.acaoEla = op.ela; if ('ele' in op) estado.acaoEle = op.ele; cenaCam = { corte: true, quem: nome, t: estado.t, ...(estado.modo === 'pe' && PLANOS_PE[nome] ? PLANOS_PE[nome] : PLANOS[nome]), ...(op.nome ? planoNpc(op.nome) : null), ...op }; grafico.corte?.(); if (naCasa && (nome === 'casal' || nome === 'costas') && cenaCam.base) { const k = cenaCam, q = k.em(camFocoB), b = k.base(), d = Math.min(k.d, 2.7), e = [1, -1].map(s => { const f = s > 0 ? h => b + h : h => b + Math.PI - h; return Math.min(folga(q, f(k.h), d), folga(q, f(k.h1 ?? k.h), d)); }); if (nome === 'casal' && e[1] > e[0] + .2) { k.base = () => b + Math.PI; k.h = -k.h; k.h1 = -(k.h1 ?? 0); e[0] = e[1]; } if (e[0] < 1.8) k.fov = Math.min(74, k.fov * 1.8 / Math.max(.9, e[0])); k.perto = e[0]; } if (camera.aspect < 1 && cenaCam.larg && estado.modo === 'pe') { const k = cenaCam, d = Math.min(k.perto || 9, k.d, k.d1 ?? 9); k.fov = Math.max(k.fov, Math.min(88, 114.6 * Math.atan(k.larg / (d * camera.aspect)))); } }, // em pé a tela é estreita: abre o ângulo até caber todo mundo
  /* em casa, o plano dos dois escolhe o lado com mais espaço */
  para() { parado = true; }, // trava os comandos e o veículo para sozinho, sem mexer na câmera; j.solta() devolve
  solta() { parado = false; cenaCam = null; estado.acaoEla = estado.acaoEle = null; },
  encosta(op) { rio.encosta(op); },
  /** O céu quebra. A cena anda junto com a música 'ceu', segundo por segundo: tensão, silêncio, três estalos, e a onda que joga o Gabriel na água. */
  async ceuRacha() {
    const p = estado.carro, rumo = Math.atan2(190 - p.x, -262 - p.z), T0 = estado.t, ate = s => espera(() => estado.t - T0 >= s), vira = nome => rumo - p.h + nome, ceu = (y, d = 200) => new V3(p.x + Math.sin(rumo) * d, y, p.z + Math.cos(rumo) * d), diz = (q, t) => abreFala(q, t, 1.2 + t.length * .055), treme = v => { tremor = Math.max(tremor, v); }, pe = camera.aspect < 1;
    const lab = Math.atan2(-250 - p.x, -309 - p.z); p.vel = 0; j.objetivo(''); som.musica('ceu'); proxTrovao = estado.t + 40; j.clima({ tempestade: .75, em: 5 });
    try {
      j.plano('casal', { dura: 5, eles: 'serio' }); await ate(.5); diz('ele', 'Eles não tão nem olhando pra gente.'); await ate(3); diz('ela', 'Tão olhando pra onde, então?');
      await ate(5); j.plano('tras', { h: lab - p.h, h1: lab - p.h + .08, d: 7.5, d1: 5.6, v: .1, fov: pe ? 40 : 30, olha: new V3(-250, pe ? 60 : 52, -309), dura: 5.8 }); som.efeito('feixe'); j.feixe(.62, 3.4, 1); j.clima({ tempestade: 1, em: 4 }); await ate(5.6); diz('ele', 'A luz verde do canal. Tá subindo...');
      await ate(7.4); treme(.3); await ate(8.4); diz('ela', 'Gabriel... isso aí não é raio.'); treme(.4); await ate(9.7); treme(.5);
      await ate(10.7); fechaFala(); j.plano('casal', { d: 2.7, d1: 2.4, v: -.02, dura: 1 }); // silêncio
      // as três pancadas da trilha caem em 11,8, 15 e 18,2; feixe, trinca e raio batem junto com elas
      await ate(11.3); j.plano('tras', { h: vira(0), d: 7, v: .02, fov: pe ? 66 : 54, olha: ceu(pe ? 105 : 120), dura: 3 }); j.feixe(1, .46, 1.35); await ate(11.78); som.efeito('trinca'); som.efeito('raioCena'); grafico.raioDaFenda(); treme(1); j.clima({ racha: .2, em: .5 }); navigator.vibrate?.(80);
      await ate(13.4); j.plano('casal', { h: Math.PI - .35, d: 2.6, d1: 2.2, v: -.12, dura: 1.6 }); diz('ela', 'A luz bateu no céu e... trincou?');
      await ate(14.85); j.plano('largo', { h: vira(.25), h1: vira(-.1), olha: ceu(pe ? 78 : 90), dura: 3.4 }); await ate(14.98); som.efeito('trinca'); som.efeito('raioCena'); grafico.raioDaFenda(); treme(.95); j.clima({ racha: .38, em: .6 }); navigator.vibrate?.([80, 40, 120]); await ate(16.4); diz('ele', 'Marina, segura no guidão. SEGURA!');
      await ate(18.05); j.plano('tras', { h: vira(0), d: 7, d1: 8.5, v: .02, fov: pe ? 74 : 62, olha: ceu(pe ? 96 : 110), dura: 5 }); await ate(18.18); som.efeito('trinca'); som.efeito('raioCena'); grafico.raioDaFenda(); grafico.estalo?.(); treme(1.2); j.clima({ racha: .62, em: 3 }); navigator.vibrate?.([60, 40, 200]);
      await ate(19.88); grafico.raioDaFenda(); som.efeito('raioCena'); treme(.6); j.feixe(1, 1, 0); await ate(21.58); grafico.raioDaFenda(); som.efeito('raioCena'); treme(.45); await ate(22.6); j.plano('casal', { h: Math.PI + .5, h1: Math.PI + .2, d: 3, d1: 2.5, v: -.06, dura: 3 }); diz('ela', 'Tá caindo pedaço do céu, Gabriel!'); treme(.4);
      // a onda: nasce lá no fundo às 25,2, sobe enquanto vem, e às 28,55 o beiço dela fecha em cima dos dois
      const anda = s => { const u = Math.min(1, Math.max(0, (s - 25) / 3.6)), D = 10 + 145 * (1 - u) ** 1.35, H = 3 + 17 * u ** .8; onda.poe(p.x + Math.sin(rumo) * D, p.z + Math.cos(rumo) * D, rumo + Math.PI, H, Math.max(0, (u - .55) / .45)); if (Math.random() < .5) { const l = (Math.random() - .5) * 60; grafico.particula('respingo', new V3(p.x + Math.sin(rumo) * (D - H * .4) + Math.cos(rumo) * l, H * (.2 + Math.random() * .9), p.z + Math.cos(rumo) * (D - H * .4) - Math.sin(rumo) * l), 3); } }, vem = s => espera(() => { const q = estado.t - T0; anda(q); return q >= s; });
      await ate(25.05); som.efeito('ondao'); j.plano('largo', { h: vira(-.16), h1: vira(-.04), v: .03, d: 11, d1: 8.5, fov: pe ? 66 : 50, olha: ceu(pe ? 9 : 7, 60), dura: 2 }); treme(.5); await vem(26.1); treme(.7); diz('ele', 'A ONDA! OLHA A ONDA!'); await vem(27.0);
      j.plano('tras', { h: vira(.10), h1: vira(.02), v: -.03, d: 6.2, d1: 5.2, fov: pe ? 82 : 68, olha: ceu(pe ? 12 : 9.5, 24), dura: 1.7 }); treme(.9); await vem(27.8); treme(1.2); navigator.vibrate?.(200); await vem(28.55); $('branco').classList.add('on'); som.efeito('batida'); som.efeito('mergulho'); treme(1.4); navigator.vibrate?.(300); fechaFala(); onda.poe(null); gabrielSome = true; await ate(29.6); j.plano('ela', { ela: 'grito', d: 2.4, d1: 1.9, dura: 2.4 }); $('branco').classList.remove('on'); await ate(30.3); diz('ela', 'Gabriel? GABRIEL!'); await ate(32);
    } finally { j.feixe(1, 0, 0); gabrielSome = false; $('branco').classList.remove('on'); j.solta(); }
  },
  /** Manaus apaga quarteirão por quarteirão, vista do rio. */
  async cidadeApaga() {
    parado = true; const p = estado.carro, olha = new V3(p.x - 60, 16, -60); cenaCam = { h: Math.atan2(olha.x - p.x, olha.z - p.z) - p.h, v: .1, d: 6.6, t: estado.t, olha };
    j.clima({ apagao: 1, em: 8 }); const t0 = estado.t; let n = 0; await espera(() => { if (estado.t - t0 > n * 1.05 && n < 8) { n++; som.efeito('apaga'); } return estado.t - t0 > 9.6; });
  },
  hora(h) { grafico.setHora(h); som.musica(h === 'madrugada' ? 'noite' : h); estado.desdeHora = estado.t; },
  particula(tipo, n = 20) { const o = jogador(); grafico.particula(tipo, new V3(o.x, 1.8, o.z), n); },
  efeito: n => som.efeito(n),
  get batidas() { return estado.batidas; }, get velocidade() { return Math.abs(jogador().vel) * 3.6; }, get kmh() { return Math.abs(jogador().vel) * KMH; }, get dePe() { return estado.modo === 'pe'; },
};

const cabecaDe = (m, a) => v => { m.grupo.getWorldPosition(v); v.y += a; return v; }, entreOsDois = v => { ela.grupo.getWorldPosition(v); const x = v.x, y = v.y, z = v.z; ele.grupo.getWorldPosition(v); v.set((v.x + x) / 2, (v.y + y) / 2 + .56, (v.z + z) / 2); return v; }, meioDoJet = v => v.set(estado.carro.x, 1.25 + (estado.carro.y || 0), estado.carro.z);
/** Planos de cinema, em volta de quem importa. h conta a partir da frente do jet (PI = câmera na frente, olhando pra trás). */
const PLANOS = {
  casal: { em: entreOsDois, h: Math.PI - .55, h1: Math.PI - .3, v: .02, d: 3.1, d1: 2.6, fov: 40, dura: 6 }, ela: { em: v => cabecaDe(ela, .6)(v), h: Math.PI - .5, h1: Math.PI - .34, v: .02, d: 2.1, d1: 1.85, fov: 34, dura: 5 }, ele: { em: v => cabecaDe(ele, .66)(v), h: Math.PI + .62, h1: Math.PI + .46, v: .04, d: 2.2, d1: 1.95, fov: 34, dura: 5 },
  /* o Boto é grande: a câmera fica mais longe */ boto: { em: v => { const b = rio.grupo?.getObjectByName('Boto'); if (b) { b.getWorldPosition(v); v.y += .92; } else meioDoJet(v); return v; }, h: Math.PI - .62, h1: Math.PI - .42, v: .0, d: 3.5, d1: 3.1, fov: 38, dura: 5 }, cacoEle: { em: v => { v.copy(cacos.ele.grupo.position); v.y += .13; return v; }, h: Math.PI - .5, h1: Math.PI - .3, v: .03, d: 1.75, d1: 1.45, fov: 40, dura: 7 }, cacoEla: { em: v => { v.copy(cacos.ela.grupo.position); v.y += .13; return v; }, h: Math.PI - .5, h1: Math.PI - .28, v: .03, d: 1.75, d1: 1.45, fov: 40, dura: 7 }, armas: { em: v => v.set(-242.0, 2.55, -309), base: () => 0, h: .22, h1: -.10, v: 0, d: -5.4, d1: -3.0, fov: 34, olha: new V3(-242.0, 1.02, -309.5), dura: 7 }, armas2: { em: v => v.set(-240.6, 1.75, -309), base: () => 0, h: -.35, h1: .05, v: 0, d: -2.9, d1: -2.3, fov: 34, olha: new V3(-240.7, 1.15, -309.7), dura: 5 },
  tampa: { em: v => v.set(-243.6, 1.6, -309), base: () => 0, h: .1, h1: .25, v: 0, d: -2.6, d1: -2.1, fov: 34, olha: new V3(-243.7, 1.26, -309.5), dura: 5 }, tras: { em: meioDoJet, h: 0, v: .12, d: 6.6, fov: 56 }, largo: { em: meioDoJet, h: .3, h1: 0, v: .015, d: 11, d1: 9, fov: 72, dura: 5 },
};
/** Os mesmos planos com todo mundo de pé: cada um tem a sua frente. */
const naCabeca = (o, a) => v => v.set(o.x, a + (o.y || 0) - (estado.chao && o === estado.ele ? .72 : 0), o.z), meioPe = v => v.set((estado.ela.x + estado.ele.x) / 2, 1.42, (estado.ela.z + estado.ele.z) / 2), ladoDosDois = () => Math.atan2(estado.ele.x - estado.ela.x, estado.ele.z - estado.ela.z) + Math.PI / 2;
const naRuaDele = v => v.set(estado.ele.x, 1.5, estado.ele.z);
const PLANOS_PE = {
  casal: { em: meioPe, base: ladoDosDois, h: -.28, h1: .02, v: .03, d: 2.7, d1: 2.4, fov: 40, dura: 7, larg: .92 }, costas: { em: meioPe, base: ladoDosDois, h: Math.PI + .2, h1: Math.PI - .05, v: .05, d: 3.2, d1: 2.8, fov: 46, dura: 7, larg: .95 },
  ela: { em: v => naCabeca(estado.ela, 1.5)(v), base: () => estado.ela.h, h: Math.PI - .62, h1: Math.PI - .46, v: .02, d: 1.75, d1: 1.5, fov: 34, dura: 5 }, ele: { em: v => naCabeca(estado.ele, 1.56)(v), base: () => estado.ele.h, h: Math.PI + .62, h1: Math.PI + .46, v: .02, d: 1.8, d1: 1.55, fov: 34, dura: 5 },
};
PLANOS_PE.largoPe = { em: meioPe, base: () => Math.atan2(190 - estado.ele.x, -262 - estado.ele.z), h: .12, h1: -.05, v: .02, d: 5, d1: 4.2, fov: 62, olha: new V3(150, 74, -330), dura: 5 };
PLANOS_PE.cartaz = { em: v => v.set(ESTUDIO.x + 1.02, 1.56, ESTUDIO.z - 1.1), base: () => 0, h: Math.PI + .12, h1: Math.PI, v: 0, d: 2.9, d1: 2.5, fov: 40, longe: 1, dura: 5, larg: .82 };
PLANOS_PE.ponto = { em: v => v, base: () => 0, h: 0, v: .1, d: 8, fov: 56, dura: 6, longe: 1 }; // j.plano('ponto', { em, base, h, d })
// o Victor segurando o punho dele. rosto: 'ele' ou 'Victor', por cima do ombro do outro; sem rosto: os dois de lado
PLANOS_PE.punho = { em(v) { const V = npcs.find(n => n.nome === 'Victor') || estado.ele, p = estado.ele, k = this.rosto === 'ele' ? .92 : this.rosto ? .08 : .5; return v.set(V.x + (p.x - V.x) * k, this.rosto === 'ele' ? 1.60 : this.rosto ? 1.68 : 1.22, V.z + (p.z - V.z) * k); }, base() { return estado.ele.h + (this.rosto === 'ele' ? Math.PI - .62 : this.rosto ? -.62 : Math.PI / 2); }, h: .06, h1: -.04, v: .03, d: 2.7, d1: 2.4, fov: 46, dura: 6, longe: 1 };
// ele sentado no chão na frente, e a Marina de pé lá atrás
PLANOS_PE.sentadoEla = { em: v => v.set(estado.ele.x, .80, estado.ele.z), base: () => Math.atan2(estado.ela.x - estado.ele.x, estado.ela.z - estado.ele.z), h: .16, h1: .08, v: .05, d: 3.2, d1: 2.8, fov: 46, dura: 6, longe: 1, ele: 'grito' };
PLANOS_PE.casalVictor = { em: v => { const n = npcs.find(q => q.nome === 'Victor') || estado.ele; return v.set((n.x + estado.ele.x) / 2, 1.35, (n.z + estado.ele.z) / 2); }, base: () => estado.ele.h + Math.PI / 2, h: .25, h1: .05, v: .03, d: 3.6, d1: 3.0, fov: 44, dura: 5, longe: 1 };
PLANOS_PE.maquina = { em: v => v.set(131, 2.2, -116), base: () => Math.PI, h: Math.PI + .75, h1: Math.PI + .45, v: -.07, d: 9, d1: 7, fov: camera.aspect < 1 ? 74 : 62, olha: new V3(131, 6.5, -116), dura: 5 };
PLANOS_PE.caixa = { em: v => v.set(126, 1.2, 43), base: () => Math.PI / 2, h: .25, h1: .1, v: .02, d: 8, d1: 7, fov: camera.aspect < 1 ? 82 : 74, olha: new V3(126, 8.4, 43), dura: 4 };
PLANOS_PE.ceuRua = { em: naRuaDele, base: () => Math.atan2(131 - estado.ele.x, -116 - estado.ele.z), h: .1, h1: -.06, v: .0, d: 5.5, d1: 4.6, fov: camera.aspect < 1 ? 74 : 60, get olha() { return new V3(131, 62, -116); }, dura: 6 };
PLANOS_PE.raioEle = { em: v => v.set(estado.ele.x, 1.25, estado.ele.z), base: () => estado.ele.h, h: Math.PI + .5, h1: Math.PI + .3, v: -.10, d: 4.3, d1: 3.3, fov: camera.aspect < 1 ? 74 : 62, get olha() { return new V3(estado.ele.x, camera.aspect < 1 ? 2.5 : 1.75, estado.ele.z); }, dura: 4 };
PLANOS_PE.chao = { em: v => v.set(estado.ele.x - Math.sin(estado.ele.h) * 2.9, .35, estado.ele.z - Math.cos(estado.ele.h) * 2.9), base: () => estado.ele.h, h: Math.PI + .9, h1: Math.PI + .55, v: .85, v1: 1.0, d: 3.6, d1: 2.9, fov: camera.aspect < 1 ? 60 : 44, dura: 5, longe: 1 };
PLANOS_PE.cerco = { em: v => v.set(estado.ele.x, 1.2, estado.ele.z), base: () => estado.ele.h, h: -.25, h1: .1, v: .34, v1: .42, d: 9.5, d1: 11, fov: camera.aspect < 1 ? 74 : 60, dura: 7, longe: 1 };
PLANOS_PE.heroina = { em: v => v.set(estado.ela.x, 1.2, estado.ela.z), base: () => estado.ela.h, h: Math.PI - .34, h1: Math.PI - .12, v: -.09, d: 4.6, d1: 3.3, fov: camera.aspect < 1 ? 66 : 52, get olha() { return new V3(estado.ela.x, camera.aspect < 1 ? 2.2 : 1.7, estado.ela.z); }, dura: 6 };
PLANOS_PE.rasgo = { em: v => v.set(CASA.x - 2.9, 17, CASA.z - 5.7), base: () => Math.PI, h: 0, v: 0, d: .1, longe: 1, fov: camera.aspect < 1 ? 74 : 58, olha: new V3(CASA.x - 2.9 - 88, 78, CASA.z - 5.7 - 179), dura: 6 };
PLANOS_PE.shopping = { em: v => v.set(-88, 3, 52), base: () => -Math.PI / 2 - .55, h: .1, h1: -.08, v: -.02, d: 7, fov: 58, olha: new V3(-120, 7, 8), dura: 7, longe: 1 };
PLANOS_PE.planilha = { em: v => v.set(estado.ela.x, 1.6, estado.ela.z), base: () => Math.PI, h: .32, h1: .16, v: .02, d: 2.6, d1: 2.2, fov: 52, olha: new V3(MALL.x - 1.5, 2.35, MALL.z - 12.8), dura: 8 };
// missão 4: os planos do carro do Lucas e dos lugares novos
const noCarro = (x, y, z) => v => { const c = carona ? carona.c : carro; c.grupo.updateMatrixWorld(); return c.grupo.localToWorld(v.set(x, y, z)); }, rumoCarro = () => (carona ? carona.h : estado.carro.h);
Object.assign(PLANOS, { parabrisa: { em: noCarro(0, 1.18, .05), base: rumoCarro, h: Math.PI + .62, h1: Math.PI + .42, v: .30, d: 4.1, d1: 3.6, fov: 40, dura: 7, longe: 1 }, volante: { em: noCarro(.33, 1.22, .05), base: rumoCarro, h: Math.PI + .5, h1: Math.PI + .36, v: .05, d: 2.5, d1: 2.2, fov: 36, dura: 5, longe: 1 }, banco: { em: noCarro(-.33, 1.14, .05), base: rumoCarro, h: Math.PI - .5, h1: Math.PI - .36, v: .05, d: 2.5, d1: 2.2, fov: 36, dura: 5, longe: 1 }, atras: { em: noCarro(.1, 1.24, -.75), base: rumoCarro, h: Math.PI - .32, h1: Math.PI - .2, v: .16, d: 3.3, d1: 3.0, fov: 34, dura: 5, longe: 1 }, frente: { em: noCarro(0, 1.3, 0), base: rumoCarro, h: .3, h1: .12, v: .12, d: 8.5, d1: 7.5, fov: 60, dura: 6, longe: 1 } });
for (const k of ['parabrisa', 'volante', 'banco', 'atras', 'frente']) PLANOS_PE[k] = PLANOS[k];
PLANOS_PE.ponto = { em: v => v, base: () => 0, h: 0, v: .1, d: 8, fov: 56, dura: 6, longe: 1 }; // j.plano('ponto', { em: v => v.set(...), h, d, olha })
PLANOS_PE.terraco = { em: v => v.set(TERRACO.x + 9, 3.4, TERRACO.z - 6), base: () => -.95, h: .1, h1: -.05, v: .1, d: 2, fov: 66, olha: new V3(TERRACO.x - 3, 1.6, TERRACO.z + 2.5), dura: 6, longe: 1 };
PLANOS_PE.cidade = { em: v => v.set(0, 9, -118), base: () => 0, h: .5, h1: .3, v: .03, d: 6, fov: 60, olha: new V3(2, 12, -40), dura: 6, longe: 1 };
const planoNpc = nome => { const n = npcs.find(q => q.nome === nome) || estado.ela; return { em: v => naCabeca(n, (n.m?.altura || 1.7) * .9)(v), base: () => n.h, h: Math.PI - .5, h1: Math.PI - .34, v: .02, d: 1.85, d1: 1.6, fov: 34, dura: 5 }; };
const aPe = () => { grafico.modoRio?.(false); if (naAgua()) trocaVeiculo('carro', { x: -160, z: 100, h: 0 }); if (estado.modo === 'carro') sai(); devolveCarro(); estado.semCarro = true; carro.grupo.visible = false; };
function devolveCarro() { if (!meuCarro) return; carro.grupo.visible = false; carro = meuCarro; meuCarro = null; cruza = 0; }
const montaCarro = () => { if (!carroLucas) { carroLucas = criarCarro('conversivel', '#d9b23a', {}); carroLucas.grupo.userData.inteiro = true; separa(carroLucas.grupo); cena.add(carroLucas.grupo); carroLucas.grupo.visible = false; } if (!lucas) lucas = elenco('Lucas'); return carroLucas; };
function tiraLucas() { if (lucas) { lucas.senta = 0; lucas.grupo.removeFromParent(); lucas.grupo.rotation.set(0, 0, 0); dispensa(lucas); lucas = null; } }
function desembarca() { if (carona) { carona = null; [ela, ele, bolt].forEach(q => cena.add(q.grupo)); if (carroLucas) carroLucas.grupo.visible = false; } tiraLucas(); }
let tombo = null, gabrielSome = false, tvLiga = false, mundoFixo = 0, usava = false, ligado = false, tinhaDedo = false, dedoT = 0, quadroTv = 0; const camTv = new THREE.PerspectiveCamera(30, 16 / 9, .1, 30), camRetrato = new THREE.PerspectiveCamera(30, .75, .1, 10); camTv.position.set(ESTUDIO.x + .32, 1.55, ESTUDIO.z + 2.9); camTv.lookAt(ESTUDIO.x + .32, 1.42, ESTUDIO.z - .4);
const fotoTv = () => { const v = npcs.find(n => n.nome === 'Victor'); grafico.foto(casa.telaRT, camTv, [casa.estudio, v?.m.grupo]); };
const clima = { racha: 0, tempestade: 0, apagao: 0 }, climaAlvo = { ...clima }, climaPasso = {}; let maos = false, dicaRio = null;
function andaClima(dt) { for (const k in clima) { if (clima[k] === climaAlvo[k] && dt) continue; const d = climaAlvo[k] - clima[k], p = climaPasso[k]; clima[k] = !(p < 1e6) ? climaAlvo[k] : clima[k] + Math.sign(d) * Math.min(Math.abs(d), p * dt); grafico[k]?.(clima[k]); } }
/** Fala curta de quem está em volta, sem parar o jogo. */
const mexeBoca = (quem, s) => { const n = npcs.find(q => q.nome === quem); if (n) n.m.falando = s; else if (quem === 'Lucas' && lucas) lucas.falando = s; };
const falaSolta = (quem, t) => { if (fala) return false; { abreFala(quem, t, 1.5 + t.length * .05); mexeBoca(quem, (1.5 + t.length * .05) * CALMA); rio.falou(quem, 1.5 + t.length * .05); } };
const rio = criarRio({ cena, grafico, som, THREE, criarCarro, criarNpc, jet: () => estado.carro, colide: (o, r) => { o.agua = true; return colide(o, r); }, alturaExtra: f => { alturaRio = f; },
  barra: (t, v) => j.barra(t, v), aviso, objetivo: t => { if ($('objetivo').textContent !== t) j.objetivo(t); }, falar: falaSolta, rnd: Math.random, batida, batidas: () => estado.batidas, tempo: () => estado.t, dificuldade: () => nivel, dica: t => { dicaRio = t; }, segurando: () => controles.segurando('acao'),
  gabriel: { solta(x, z) { cena.add(ele.grupo); ele.grupo.position.set(x, -.9, z); ele.grupo.rotation.set(0, 0, 0); gabrielFora = true; return ele; }, volta() { if (gabrielFora) { gabrielFora = false; sentar(); } } } });
let gabrielFora = false, auraV = 0, auraL = .5; rio.prepara?.(); const chegada = criarChegada(cena), onda = criarOnda(cena), po = criarPo(cena);
/** Roda uma parte até o fim. Quem cruza a linha tem um segundo de festa antes do corte. */
function ateOFim(c) { let festa = 0; if (c.linha) chegada.poe(c.linha); return espera(dt => { c.passo(dt); if (festa) return estado.t > festa; if (c.linha) chegada.mostra(c.perto || c.fim === 'venceu'); if (c.fim === 'perdeu') throw new Falha(c.motivo || 'Não deu dessa vez.'); if (c.fim !== 'venceu') return false; if (!c.linha || c.linha.marca) return true; festa = estado.t + 1.1; const l = c.linha; som.efeito('vitoria'); navigator.vibrate?.([60, 40, 120]); aviso(l.nome === 'CHEGADA' ? 'CHEGOU!' : 'ESCAPOU!', c.lugar ? '1º lugar' : '', 1.1); for (let k = -3; k <= 3; k++) grafico.particula(k % 2 ? 'faisca' : 'caco', new V3(l.x + Math.cos(l.h) * k * l.w / 7, 3.4 + Math.random() * 2, l.z - Math.sin(l.h) * k * l.w / 7), 9); return false; }).finally(() => chegada.mostra(false)); }
const rua = criarRua({ cena, grafico, som, estado, criarCarro, elenco, dispensa, colide, COLISORES, eu, poe, separa, controles, barra: (t, v) => j.barra(t, v), falar: falaSolta, brabo: () => nivel === 'brabo', treme: v => { tremor = Math.max(tremor, v); } });
const luta = criarLuta({ cena, grafico, som, estado, elenco, dispensa, colide, eu, poe, controles, barra: (t, v) => j.barra(t, v), falar: falaSolta, brabo: () => nivel === 'brabo', treme: v => { tremor = Math.max(tremor, v); }, colisores: () => naCasa ? casa.COL : COLISORES, descarga: rua.descarga, nevoa: rua.nevoa, RUBRO: rua.RUBRO, setas: (dt, a) => rua.ate(dt, [a], .5) });
const estrada = criarEstrada({ cena, grafico, som, estado, elenco, dispensa, colide, eu, poe, criarCarro, separa, controles, batida, barra: (t, v) => j.barra(t, v), falar: falaSolta, brabo: () => nivel === 'brabo', treme: v => { tremor = Math.max(tremor, v); }, botao: q => { dicaRio = q; }, descarga: rua.descarga, lugar: () => casa, setas: (dt, l) => rua.ate(dt, l), apagaSetas: () => rua.apagaGuia() });
// um caco para cada um: o dela vermelho, o dele azul
const cacos = { ela: criarCaco('#ff1e2d'), ele: criarCaco('#0a8cff') }; cena.add(cacos.ela.grupo, cacos.ele.grupo);

// ---------- etapas e salvamento ----------
// Cada passo grande da missão (chegar, coletar, fugir, toque, escolha) vai para `etapas`. Para continuar de onde parou,
// a missão roda de novo com uma `fita`: os passos já feitos passam na hora, sem fala nem espera, até o primeiro que falta.
let etapas = [], fita = null, volta0 = null, proxSalva = 6;
for (const nome of ['irAte', 'corrida', 'fuga', 'resgate', 'coletar', 'fugir', 'toque', 'escolha', 'despistar', 'alcancar', 'drift', 'saltar', 'furtivo', 'correr', 'voar', 'salvar', 'raio', 'mente', 'encurrala', 'encolha', 'tiroteio', 'trilha', 'surra', 'escolta', 'ponte', 'redemoinho', 'decola', 'porao']) {
  const faz = j[nome];
  j[nome] = async (...a) => {
    if (fita) {
      const v = fita.shift(); etapas.push(v); if (nome === 'coletar' && a[1]?.tipo === 'lanterna') a[0].forEach(p => { const m = criarItem('lanterna'); m.material = matAceso; m.position.set(p.x, 1.9, p.z); m.scale.setScalar(1.25); cena.add(m); acesas.push(m); });
      if (!fita.length) { fita = null; $('preto').classList.remove('on'); if (volta0) poeNoLugar(volta0); volta0 = null; j.objetivo(''); } return v ?? undefined;
    }
    const minha = rodada, v = await faz(...a); if (minha === rodada && !estado.livre) { etapas.push(Number.isInteger(v) ? v : null); salva(true); } return v;
  };
}
for (const nome of ['plano', 'solta', 'encosta', 'ceuRacha', 'cidadeApaga', 'falar', 'cena', 'esperar', 'sairDoCarro', 'entrarNoCarro', 'particula', 'efeito', 'raioEm', 'raioNele', 'aura', 'treme', 'clarao', 'grita']) { const faz = j[nome]; j[nome] = (...a) => fita ? Promise.resolve() : faz(...a); }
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
  comecou = true; Object.assign(ritmos, { n: 0, soma: 0, lentos: 0, pior: 0, partes: [], trancos: [] });
  const bico = typeof i === 'object', m = bico ? i : MISSOES[i], minha = ++rodada; falhar('troca'); await null; await null; if (minha !== rodada) return; limpaMissao(); estado.missao = bico ? -1 : i; trocaQuem(m.quem === 'ele' || m.quem === 'ela' ? m.quem : bico ? quemLivre : 'ela'); estado.livre = false; estado.batidas = 0; etapas = []; fita = feitas0.length ? [...feitas0] : null; volta0 = fita ? lugar : null; if (fita) $('preto').classList.add('on'); if (!fita) $('preto').classList.remove('on'); if (!bico || m.hora) grafico.setHora(m.hora || 'tarde');
  if (m.id === 'procurados' && !ensaiou) { $('carregando').hidden = false; estado.rodando = false; await new Promise(ok => setTimeout(ok, 120)); try { ensaiaCidade(); } catch (e) { console.error(e); } ensaiou = true; $('carregando').hidden = true; if (minha !== rodada) return; jogar(); }
  if (i === 0 && !ensaiou1) { $('carregando').hidden = false; estado.rodando = false; await new Promise(ok => setTimeout(ok, 120)); try { ensaiaRio(); } catch (e) { console.error(e); } ensaiou1 = true; $('carregando').hidden = true; if (minha !== rodada) return; jogar(); }
  if (m.id === 'conta' && !ensaiou3) { $('carregando').hidden = false; estado.rodando = false; await new Promise(ok => setTimeout(ok, 120)); try { ensaiaShopping(); } catch (e) { console.error(e); } ensaiou3 = true; $('carregando').hidden = true; if (minha !== rodada) return; jogar(); }
  if (m.id === 'carona' && !ensaiou4) { $('carregando').hidden = false; estado.rodando = false; await new Promise(ok => setTimeout(ok, 120)); try { j.veste(m.roupa); ensaiaEstrada(); } catch (e) { console.error(e); } ensaiou4 = true; $('carregando').hidden = true; if (minha !== rodada) return; jogar(); }
  j.veste(m.roupa);
  if (fita || !m.abertura) aviso(m.titulo, fita ? 'Continuando de onde tu parou' : m.resumo, 4);
  try {
    // começou do zero: antes de tudo, onde vocês tão e o que tão fazendo. O jogo espera ela terminar de ler
    if (!fita && m.abertura) { await new Promise(ok => setTimeout(ok, 80)); if (minha !== rodada) return; await j.cartao({ quem: m.quem, titulo: m.titulo, ...m.abertura, botao: 'Bora' }); if (minha !== rodada) return; }
    await m.rodar(j); if (minha !== rodada) return;
    limpaMissao(); if (bico) estado.bicos++; else { estado.feitas = Math.max(estado.feitas, i + 1); estado.puladas = estado.puladas.filter(p => p !== i); } trocaQuem(quemLivre); etapas = []; j.veste(null);
    proxPapo = estado.t + 12; if (i === 1) j.neve(1); som.efeito('vitoria'); j.particula('confete', 60); estado.livre = true; estado.missao = -1; salva(true);
    aviso('Missão cumprida', m.titulo, 3.2); setTimeout(() => minha === rodada && boletim(i), 3300);
  } catch (e) {
    if (minha !== rodada) return; const ate = [...etapas], onde = retrato(); fita = null; limpaMissao(); trocaQuem(quemLivre); estado.livre = true; estado.missao = -1;
    if (!(e instanceof Falha)) console.error(e);
    som.efeito('falha'); const perdeu = () => painel('Deu ruim', e instanceof Falha ? e.message : 'Bugou aqui, tenta de novo.', [['Tentar de novo', () => { iniciarMissao(i, ate, onde); }], ...(ate.length > 1 ? [['Missão do começo', () => certeza(perdeu, () => { iniciarMissao(i); })]] : []), ['Menu', () => { noMenu = true; menu(); return 'fica'; }]]); perdeu();
  }
}
let ensaiou = false;
let ensaiou1 = false, ensaiou3 = false, ensaiou4 = false;
/** Tela de carregar da missão 4: os quatro lugares, os carros, as motos, a carreta, o avião e o vento, um quadro de cada. */
function ensaiaEstrada() {
  aPe(); const era = { ...clima }, f0 = foco.clone(), c0 = camera.position.clone(), q0 = camera.quaternion.clone(), gente = ['Capanga', 'Capanga', 'Capanga', 'Capanga', 'Capanga', 'Lívia', 'Lucas'].map(elenco), dupla = [ela, ele, bolt].map(q => [q.grupo, q.grupo.position.clone(), q.grupo.rotation.y, q.grupo.visible]); montaCarro(); carroLucas.grupo.visible = true;
  const olhe = (x, z, h, y = 2, n = 1) => { camera.position.set(x, y, z); camera.lookAt(x + Math.sin(h) * 10, y - .5, z + Math.cos(h) * 10); camera.updateMatrixWorld(); foco.set(x, 0, z); grafico.corte?.(); [ela, ele, bolt, ...gente].forEach((m, i) => { if (m.grupo.parent !== cena) cena.add(m.grupo); m.grupo.visible = true; const l = (i % 5 - 2) * .8, d = 2.4 + (i / 5 | 0) * 1.5; m.grupo.position.set(x + Math.sin(h) * d + Math.cos(h) * l, 0, z + Math.cos(h) * d - Math.sin(h) * l); m.grupo.rotation.set(0, h + Math.PI, 0); m.animar(.04, { vel: 0, acao: null }); }); carroLucas.grupo.position.set(x + 3, 0, z + 6); estrada.mostraTudo(x + Math.sin(h) * 7, z + Math.cos(h) * 7, true); rua.descarga('ele', 1, 1); rua.andaDescarga(.03); luzRosto.intensity = 1; for (let i = 0; i < n; i++) grafico.render(.03, foco); };
  grafico.setHora('madrugada'); grafico.racha(.55); grafico.tempestade(.4); olhe(-88, 46, -2);
  for (const [nome, l] of [['ponte', [[0, 0, 0]]], ['patio', [[0, -20, 0], [0, 20, 3.1]]], ['pista', [[0, 0, 0]]], ['porao', [[0, -9, 0], [0, 9, 3.1]]]]) { j.emLugar(nome); grafico.poeira(nome === 'ponte' ? .8 : 0); const cortadas = []; casa.grupo.traverse(o => { if (o.isMesh && o.frustumCulled) { cortadas.push(o); o.frustumCulled = false; } }); for (const [x, z, h] of l) olhe(casa.base.x + x, casa.base.z + z, h, 2, 2); for (const o of cortadas) o.frustumCulled = true; }
  estrada.mostraTudo(0, 0, false); estrada.some(); rua.descarga(null, 0); carroLucas.grupo.visible = false; j.saiDeCasa(); for (const [g, p, r, v] of dupla) { g.position.copy(p); g.rotation.set(0, r, 0); g.visible = v; } gente.forEach(dispensa); for (const k in era) grafico[k]?.(era[k]); foco.copy(f0); camera.position.copy(c0); camera.quaternion.copy(q0); grafico.libera?.();
}
/** Tela de carregar da missão 1: os closes do resgate e dos fragmentos, já com o céu quebrado, sobem agora e não no meio da cena. */
function ensaiaRio() {
  const era = { ...clima }, t0 = estado.t; j.noRio({ x: 60, z: -260, h: 2.6 }); grafico.tempestade(.95); grafico.racha(.7); maos = true; const quem = [ela, ele].map(q => q.grupo.visible);
  for (const op of [{ ela: 'caco', ele: 'caco' }, { ela: 'serio', ele: 'serio' }]) for (const n of ['ela', 'ele', 'cacoEla', 'cacoEle', 'casal', 'largo', 'armas', 'tampa']) { j.plano(n, op); for (let k = 0; k < 2; k++) { poseVeic(); const o = estado.carro; ela.animar(.03, { vel: 0, acao: 'jet', gesto: op.ela }); ele.animar(.03, { vel: 0, acao: 'jet', gesto: op.ele }); cacos.ela.anda(.2, op.ela === 'caco' ? 1 : 0, ela.mao); cacos.ele.anda(.2, op.ele === 'caco' ? 1 : 0, ele.mao); moveCamera(.03); foco.set(o.x, 0, o.z); if (!k) { chegada.poe({ x: o.x, z: o.z + 9, h: 0, w: 14 }); chegada.mostra(true); onda.poe(o.x, o.z - 30, 0, 8, .6); grafico.raio(o.x + 14, o.z - 20); grafico.feixe(1, 0, 1); } grafico.render(.03, foco); } } grafico.feixe(1, 0, 0); chegada.mostra(false); onda.poe(null);
  maos = false; j.solta(); ela.grupo.visible = quem[0]; ele.grupo.visible = quem[1]; for (const k in era) grafico[k]?.(era[k]); estado.t = t0; grafico.corte?.(); grafico.libera?.();
}
/** Tela de carregar da missão 3: os três lugares, quem luta neles e cada efeito, um quadro de cada. */
function ensaiaShopping() {
  aPe(); const era = { ...clima }, f0 = foco.clone(), c0 = camera.position.clone(), q0 = camera.quaternion.clone(), gente = ['Capanga', 'Capanga', 'Capanga', 'Paiva', 'Verena', 'Lucas'].map(elenco), dupla = [ela, ele, bolt].map(q => [q.grupo, q.grupo.position.clone(), q.grupo.rotation.y, q.grupo.visible]);
  const olhe = (b, x, z, h, y = 1.7, n = 1) => { x += b.x; z += b.z; camera.position.set(x, y, z); camera.lookAt(x + Math.sin(h) * 8, y - .3, z + Math.cos(h) * 8); camera.updateMatrixWorld(); foco.set(x, 0, z); grafico.corte?.(); [ela, ele, bolt, ...gente].forEach((m, i) => { if (m.grupo.parent !== cena) cena.add(m.grupo); m.grupo.visible = true; const l = (i % 5 - 2) * .8, d = 2.4 + (i / 5 | 0) * 1.5; m.grupo.position.set(x + Math.sin(h) * d + Math.cos(h) * l, 0, z + Math.cos(h) * d - Math.sin(h) * l); m.grupo.rotation.set(0, h + Math.PI, 0); m.animar(.04, { vel: 0, acao: null }); }); luta.mostraTudo(x + Math.sin(h) * 3, z + Math.cos(h) * 3, true); rua.descarga('ela', 1, 1); rua.andaDescarga(.03); grafico.raio(x + Math.sin(h) * 6, z + Math.cos(h) * 6, rua.RUBRO); luzRosto.intensity = 1; for (let i = 0; i < n; i++) grafico.render(.03, foco); };
  grafico.setHora('madrugada'); grafico.racha(.55); grafico.tempestade(.92); olhe({ x: 0, z: 0 }, -88, 46, -2); const vistas = { mall: [[-32, 2, 1.57], [-1.5, -8, Math.PI], [8, 1, 1.57], [31, 0, -1.57]], garagem: [[-17, 0, 1.57], [17, 0, -1.57]], terraco: [[8, -5, -.8], [-8, 6, 2.2]] };
  for (const nome in vistas) { j.emLugar(nome); casa.grupo.userData.chuva = true; const cortadas = []; casa.grupo.traverse(o => { if (o.isMesh && o.frustumCulled) { cortadas.push(o); o.frustumCulled = false; } }); for (const [x, z, h] of vistas[nome]) olhe(casa.base, x, z, h, 1.7, 2); for (const o of cortadas) o.frustumCulled = true; }
  luta.mostraTudo(0, 0, false); rua.descarga(null, 0); j.saiDeCasa(); for (const [g, p, r, v] of dupla) { g.position.copy(p); g.rotation.set(0, r, 0); g.visible = v; } gente.forEach(dispensa); for (const k in era) grafico[k]?.(era[k]); foco.copy(f0); camera.position.copy(c0); camera.quaternion.copy(q0); grafico.libera?.();
}
/** Tela de carregar da missão 2: monta quem entra nela e desenha um quadro de cada lugar, clima e poder. Nada disso aparece pela primeira vez no meio da partida. */
function ensaiaCidade() {
  const era = { ...clima }, f0 = foco.clone(), c0 = camera.position.clone(), q0 = camera.quaternion.clone(), gente = ['Victor', 'Paiva', 'Mãe do Gabriel', 'Dona do brigadeiro', 'Policial', 'Policial', 'Policial', 'Policial', 'Policial', 'Policial'].map(elenco), carros = rua.enche(14);
  let vezCarro = 0; const veja = (x, z, h, y = 2.2, n = 1) => { camera.position.set(x, y, z); camera.lookAt(x + Math.sin(h) * 20, y - .8, z + Math.cos(h) * 20); camera.updateMatrixWorld(); foco.set(x, 0, z); grafico.corte?.(); const poeAli = (g, d, l) => { g.position.set(x + Math.sin(h) * d + Math.cos(h) * l, 0, z + Math.cos(h) * d - Math.sin(h) * l); cena.add(g); }; gente.forEach((m, i) => { m.animar(.03); poeAli(m.grupo, 6, i - 2.5); }); { const k = (vezCarro++ % 3) * 5; carros.forEach((c, i) => { c.grupo.visible = i >= k && i < k + 5; }); } /* as 14 viaturas, cinco por vez: a que faltava aqui engasgava na rua */ carros.slice((vezCarro - 1) % 3 * 5, (vezCarro - 1) % 3 * 5 + 5).forEach((c, i) => { c.animar(.03, { vel: 0, direcao: 0, noite: true }); poeAli(c.grupo, 16, i * 4 - 8); }); rua.mostraTudo(x + Math.sin(h) * 5, z + Math.cos(h) * 5, true); for (let i = 0; i < n; i++) grafico.render(.03, foco); };
  // Closes: rosto, cabelo e roupa em qualidade cheia, a um metro e meio. Sem isso o celular só preparava a pele na primeira cena de fala.
  aPe(); // antes de guardar o lugar deles: senão voltam sentados num carro escondido
  const era2 = [ela, ele, bolt].map(q => [q.grupo, q.grupo.parent, q.grupo.position.clone(), q.grupo.rotation.y, q.grupo.visible]), closes = (x, z, h) => { const todos = [ela, ele, bolt, ...gente]; for (let k = 0; k < todos.length; k += 3) { camera.position.set(x, 1.45, z); camera.lookAt(x + Math.sin(h) * 5, 1.25, z + Math.cos(h) * 5); camera.updateMatrixWorld(); foco.set(x, 0, z); grafico.corte?.(); todos.forEach((q, i) => { const on = i >= k && i < k + 3, l = (i - k - 1) * .75; q.grupo.visible = on; if (!on) return; if (q.grupo.parent !== cena) cena.add(q.grupo); q.grupo.position.set(x + Math.sin(h) * 1.7 + Math.cos(h) * l, 0, z + Math.cos(h) * 1.7 - Math.sin(h) * l); q.grupo.rotation.set(0, h + Math.PI, 0); q.animar(.05, { vel: 0, acao: null }); }); luzRosto.intensity = 1; grafico.render(.03, foco); } todos.forEach(q => { q.grupo.visible = true; }); };
  grafico.setHora('dia'); grafico.neve(1); grafico.racha(.72); grafico.tempestade(.5); grafico.velocidade?.(1, 1);
  for (const [x, z, h] of [[0, -118, 0], [-104, 114, 1.2], [-80, 80, Math.PI], [-60, 40, 1.57], [0, 30, Math.PI], [20, -40, 1.57], [80, -20, 0], [100, 42, 1.57], [160, 20, Math.PI], [160, -70, Math.PI], [140, -120, -1.57]]) veja(x, z, h); grafico.velocidade?.(0, 0); chegada.poe({ x: -24, z: 40, h: 1.57, marca: true }); chegada.mostra(true); grafico.render(.03, foco); chegada.poe({ x: -24, z: 40, h: 1.57 }); chegada.mostra(true); closes(-30, 40, 1.57); chegada.mostra(false); grafico.ouro(1); closes(-30, -131, 1.57); grafico.ouro(0);
  grafico.tempestade(.95); closes(118, -121, 1.0); { const longe = camera.far; for (const [x, y, z, ax, az] of [[-60, 190, 120, -140, -260], [60, 190, -260, 20, 120]]) { camera.far = 1200; camera.updateProjectionMatrix(); camera.position.set(x, y, z); camera.lookAt(ax, 0, az); camera.updateMatrixWorld(); foco.set(ax, 0, az); grafico.corte?.(); grafico.tudoVisivel(true); grafico.render(.03, foco); grafico.tudoVisivel(false); } camera.far = longe; camera.updateProjectionMatrix(); } /* do alto: a cidade, o canal e os barcos inteiros sobem agora */ grafico.raio(110, -121); veja(98, -121, 1.57, 2.2, 3); veja(-34, -134, 2.2);
  naCasa = true; casa.grupo.userData.luz = 5; grafico.modoCasa(casa.grupo); casa.estudio.visible = casa.painel.visible = true; const cortadas = []; casa.grupo.traverse(o => { if (o.isMesh && o.frustumCulled) { cortadas.push(o); o.frustumCulled = false; } }); /* quadro e espelho fora da vista também sobem agora */ pino.liga({ x: CASA.x - 3, z: CASA.z - 1 }, 'ele'); veja(CASA.x, CASA.z, -2, 1.6, 2); for (const o of cortadas) o.frustumCulled = true; pino.desliga(); closes(CASA.x - 5, CASA.z + 1.5, 1.57); veja(CASA.x - 3, CASA.z + 2, .4, 1.6); veja(ESTUDIO.x, ESTUDIO.z + 3, Math.PI, 1.6); fotoTv(); casa.tv(casa.telaRT.texture); veja(CASA.x - 3, CASA.z - 2.4, -1.57, 1.6); casa.tv(null); casa.estudio.visible = casa.painel.visible = false; naCasa = false; casa.grupo.visible = false; grafico.modoCasa(null);
  for (const [g, pai, pos, ry, v] of era2) { if (pai) pai.add(g); else cena.remove(g); g.position.copy(pos); g.rotation.set(0, ry, 0); g.visible = v; }
  po.mostra(0, 0, false); rua.mostraTudo(0, 0, false); carros.forEach(c => cena.remove(c.grupo)); gente.forEach(dispensa); grafico.neve(0); for (const k in era) grafico[k]?.(era[k]); foco.copy(f0); camera.position.copy(c0); camera.quaternion.copy(q0); grafico.libera?.();
}
/** Como o celular se saiu: é o que aprova ou barra a etapa. */
const ritmos = { n: 0, soma: 0, lentos: 0, pior: 0, partes: [] };
/** Gravador: guarda, por parte da missão, quantos quadros, o tempo entre eles e quanto o processador trabalhou. */
const PARTES1 = ['Largada', 'Corrida', 'Canal', 'Canal', 'Fuga', 'Resgate', 'Final'];
function gravaRitmo(real, cpu) {
  if (estado.missao < 0) return; // passeio depois da missão não entra na conta
  const r = ritmos, PARTES = estado.missao > 0 && MISSOES[estado.missao]?.partes || PARTES1, i = Math.min(etapas.length, PARTES.length - 1), nome = estado.missao < 1 && i === 5 && $('barra').hidden ? 'Céu' : PARTES[i], p = r.partes.find(q => q.nome === nome) || (r.partes.push({ nome, n: 0, soma: 0, lentos: 0, pior: 0, cpu: 0 }), r.partes[r.partes.length - 1]);
  if (real > .07) { (r.trancos ||= []).push([Math.round(real * 1000), nome, Math.round(cpu), $('fala').hidden ? $('barratxt').textContent.slice(0, 16) || cenaCam?.quem || '' : $('dito').textContent.slice(0, 16)]); r.trancos.sort((a, b) => b[0] - a[0]).splice(4); }
  for (const q of [r, p]) { q.n++; q.soma += real; if (real > .025) q.lentos++; q.pior = Math.max(q.pior, real); } p.cpu += cpu;
}
function boletim(i = 0) {
  const r = ritmos, f = q => q.n ? Math.round(q.n / q.soma) : 0, d = v => v.toFixed(1).replace('.', ',');
  const l = r.partes.map(p => { const e = document.createElement('div'); e.className = 'nota'; for (const t of [p.nome, f(p) + ' qps', Math.round(p.lentos / p.n * 100) + '% lento', 'tranco ' + Math.round(p.pior * 1000), 'cpu ' + d(p.cpu / p.n)]) { const s = document.createElement('span'); s.textContent = t; e.append(s); } return e; });
  painel('Fim da missão ' + (i + 1), `${MISSOES[i].fim || 'O céu quebrou, a cidade apagou, e agora os dois têm um fragmento cada.'}\n\nMédia ${f(r)} qps, ${d(r.lentos / Math.max(1, r.n) * 100)}% lento, tranco ${Math.round(r.pior * 1000)} ms. ${NOMEGRAF[desempenho.modo]} ${grafico.estagio + 1}/${grafico.estagios}, ${innerWidth}x${innerHeight}, MDP ${VERSAO}.${r.trancos?.length ? ' Trancos: ' + r.trancos.map(q => `${q[0]} (${q[1]}, cpu ${q[2]}, ${q[3]})`).join('; ') + '.' : ''}`, [...(MISSOES[i + 1] ? [['Próxima: ' + MISSOES[i + 1].titulo, () => { iniciarMissao(i + 1); }]] : []), ['Jogar de novo', () => { iniciarMissao(i); }], ['Menu', () => { noMenu = true; menu(); return 'fica'; }]], l);
}
let proxima = null, ofertas = []; const FIM1 = MISSOES.findIndex(m => m.id === 'mirante');
// A carta é o prêmio da missão 8: quem pulou só lê depois de jogar essa missão.
const BICOS = [], CARTA = '', temCarta = () => false;
/** Pula o que falta das missões antigas e já começa a primeira nova. As puladas continuam na lista. */
const botaoPula = () => estado.feitas < MISSOES.length ? [['Já fiz essas: liberar todas', () => { certeza(() => missoes(menu), () => { estado.feitas = MISSOES.length; estado.puladas = []; const era = salvos.abre(salvos.atual); salvos.guarda({ ...retrato(), ...(era || {}), feitas: MISSOES.length, puladas: [], missao: -1, etapas: [], visual, tempo: jogado, quem: quemLivre, bicos: estado.bicos, hora: grafico.hora }); salvo = null; missoes(menu); return 'fica'; }, 'Todas as missões ficam marcadas como feitas, e tu entra em qualquer uma.', 'Liberar todas', 'Liberar as missões?'); return 'fica'; }]] : [];
function ofereceBicos() { ofertas.forEach(tiraMarca); const l = Object.entries(LUGARES).filter(([k, p]) => p.z > -130 && k !== MISSOES[estado.feitas]?.inicio).sort(() => Math.random() - .5), b = [...BICOS].sort(() => Math.random() - .5); ofertas = b.slice(0, 3).map((q, i) => Object.assign(criaMarcador(l[i][1].x, l[i][1].z, 3.6, '#1f7fd0', .42), { bico: q })); }
function ofereceProxima() { if (proxima) tiraMarca(proxima); proxima = null; ofereceBicos(); if (estado.feitas >= MISSOES.length) return; const m = MISSOES[estado.feitas], p = ponto(m.inicio); proxima = criaMarcador(p.x, p.z, 6, '#ff5f86'); $('objetivo').textContent = `Próxima missão: ${m.titulo}. Vai até: ${LUGARES[m.inicio].nome}`; $('objetivo').hidden = false; }

// ---------- telas ----------
let fimAviso = 0;
function aviso(t, s, seg) { if (s) seg = Math.max(seg, 1.4 + (t.length + s.length) * .06); /* ninguém lê uma frase em um segundo */ $('avisot').textContent = t; $('avisos').textContent = s || ''; $('aviso').hidden = false; fimAviso = estado.t + seg; }
function painel(titulo, texto, botoes, extra) { estado.rodando = false; controles.mostrar(false); $('hud').hidden = true; $('painel').classList.remove('capa'); $('ptitulo').textContent = titulo; $('ptexto').textContent = texto; $('plista').replaceChildren(...(extra || [])); $('pbotoes').replaceChildren(...botoes.map(([n, f], i) => { const b = document.createElement('button'); b.textContent = n; if (i) b.className = 'b'; b.onclick = () => { som.iniciar(); som.efeito('toque'); f() !== 'fica' && jogar(); }; return b; })); $('painel').hidden = false; som.motor(0, false); }
function jogar() { noMenu = false; comecou = true; camarim.fecha(true); $('painel').classList.remove('capa'); $('painel').hidden = true; $('hud').hidden = false; controles.mostrar(true); estado.rodando = true; som.mudo(mudo); }
let noMenu = true, mudo = false; try { mudo = localStorage.getItem('mdp2-mudo') === 'sim'; } catch { /* sem armazenamento */ }
function listaMissoes() { return MISSOES.map((m, i) => { const b = document.createElement('button'), ok = i < estado.feitas, da = i <= estado.feitas; b.className = 'mis'; b.disabled = !da; const t = document.createElement('b'), r = document.createElement('span'); t.textContent = m.titulo; r.textContent = estado.puladas.includes(i) ? 'Pulada. Toca pra jogar' : ok ? 'Feita. Toca pra repetir' : da ? m.resumo : 'Trancada'; b.append(t, r); b.onclick = () => { som.iniciar(); if (salvo && salvo.missao >= 0 && salvo.etapas.length) return void certeza(() => missoes(menu), () => { salvo = null; iniciarMissao(i); }, `Tu tá no meio de "${MISSOES[salvo.missao].titulo}". Abrindo outra missão, tu perde a parte onde parou.`, 'Abrir mesmo assim', 'Abrir outra missão?'); iniciarMissao(i); jogar(); }; return b; }); }
const abre = (nome, f, volta) => [nome, () => { f(volta); return 'fica'; }];
let nivel = 'normal'; try { nivel = localStorage.getItem('mdp2-nivel') === 'brabo' ? 'brabo' : 'normal'; } catch { /* sem armazenamento */ }
const botaoNivel = volta => ['Dificuldade: ' + (nivel === 'brabo' ? 'Brabo' : 'Normal'), () => { nivel = nivel === 'brabo' ? 'normal' : 'brabo'; try { localStorage.setItem('mdp2-nivel', nivel); } catch { /* sem armazenamento */ } volta(); return 'fica'; }];
function menu() {
  if (window.__app?.nova) return void window.__app.troca(); // chegou versão nova enquanto jogava: entra agora, que tá tudo salvo
  salvo = salvos.abre(salvos.atual); const meio = salvo && salvo.missao >= 0 && salvo.etapas.length, qual = meio ? salvo.missao : Math.min(salvo?.feitas || 0, MISSOES.length - 1), zerou = !meio && (salvo?.feitas || 0) >= MISSOES.length;
  painel(TITULO, '', [
    [meio ? 'Continuar' : zerou ? 'Jogar a missão ' + MISSOES.length + ' de novo' : 'Começar', () => { comecou = true; iniciarMissao(qual, meio ? salvo.etapas : [], meio ? salvo : null); salvo = null; }], ...(meio ? [['Do começo', () => certeza(menu, () => { salvo = null; comecou = true; iniciarMissao(qual); })]] : []), ['Missões', () => { missoes(menu); return 'fica'; }],
    botaoNivel(menu), abre('Gráfico: ' + NOMEGRAF[desempenho.modo], telaGrafico, menu), ['Direção: ' + (controles.facil ? 'setas' : 'arrastar'), () => { controles.direcao(!controles.facil); menu(); return 'fica'; }], abre('Som', telaSom, menu), ...botaoVira(menu)]);
  $('ptexto').replaceChildren(dom('span', 'qual', zerou ? `${MISSOES.length} de ${MISSOES.length} missões feitas` : `Missão ${qual + 1} de ${MISSOES.length}${salvo?.feitas ? `. Tu já fez ${salvo.feitas >= MISSOES.length ? 'todas' : salvo.feitas}` : ''}`), dom('span', 'nome', zerou ? 'Tu já fez tudo!' : MISSOES[qual].titulo), dom('span', '', zerou ? 'Tá tudo salvo. A missão 5 ainda tá sendo feita. Em Missões tu repete qualquer uma.' : meio ? (qual < salvo.feitas ? 'Tu tava repetindo essa e parou no meio. As outras tão em Missões.' : 'Tu parou no meio. É só continuar.') : MISSOES[qual].resumo));
  for (const b of $('pbotoes').children) { const [a, v] = b.textContent.split(': '); if (v) b.replaceChildren(dom('small', '', a), v[0].toUpperCase() + v.slice(1)); } // "Som" vira uma linha; "Gráfico: máximo", duas
  $('painel').classList.add('capa'); versaoNaCapa(); window.__app?.procura?.();
}
salvos.recupera().then(achou => { if (!achou || comecou) return; const q = salvos.abre(salvos.atual); if (!q) return; estado.feitas = q.feitas; estado.puladas = q.puladas; if (noMenu && $('painel').classList.contains('capa')) menu(); });
const versaoNaCapa = () => { $('pversao').textContent = `MDP ${VERSAO}${window.__app?.baixando ? '. Baixando a versão nova...' : ''}`; }; addEventListener('app-mudou', versaoNaCapa);
let deitada = null; for (const q of ['resize', 'tela-mudou']) addEventListener(q, () => { const d = innerWidth > innerHeight; if (deitada !== null && d !== deitada && $('painel').classList.contains('capa')) menu(); deitada = d; }); // virou o celular na capa: monta de novo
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
  const caixa = dom('div', 'vaga', dom('b', '', 'Levar pra outro celular'), dom('span', '', 'Copia o código do jogo aqui, cola no outro celular e escolhe a vaga. O que tiver na vaga é trocado.'), area, dom('div', 'acoesv', ...salvos.vagas.map(n => botaozinho('Pôr no Jogo ' + n, b => { if (salvos.abre(n) && !b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = `Trocar o Jogo ${n} mesmo?`; return; } if (!salvos.recebe(n, area.value)) { msg.textContent = 'Código inválido. Copia ele inteiro, começando em MDP2-.'; return; } if (n === salvos.atual) { carrega(n); comecou = false; volta = menu; } telaSalvos(volta); }))), msg);
  painel('Jogos salvos', salvos.funciona ? 'O jogo salva sozinho a cada etapa, neste aparelho.' : 'Este navegador não deixa salvar. Usa o código pra não perder o jogo.', [['Voltar', () => { volta(); return 'fica'; }]], [...itensS, caixa]);
}
let estacao = 'rio'; try { const e = localStorage.getItem('mdp2-radio'); if (e !== null) estacao = e; } catch {} som.radio(estacao);
const nomeRadio = () => som.estacoes.find(e => e.id === estacao)?.nome || 'Rádio desligado';
function sintoniza(id) { estacao = id || ''; som.radio(estacao); som.efeito('sintonia'); try { localStorage.setItem('mdp2-radio', estacao); } catch {} $('radio').textContent = nomeRadio(); }
$('radio').textContent = nomeRadio(); $('radio').onclick = () => { const l = [...som.estacoes.map(e => e.id), '']; sintoniza(l[(l.indexOf(estacao) + 1) % l.length]); };
function telaSom(volta) {
  const v = som.volumes(), linhas = [['geral', 'Volume geral'], ['musica', 'Música e rádio'], ['efeitos', 'Efeitos'], ['motor', 'Motor'], ['cidade', 'Cidade, rio e bichos'], ['vozes', 'Vozes']].map(([k, nome]) => {
    const i = dom('input', ''); i.type = 'range'; i.id = 'vol-' + k; i.min = 0; i.max = 100; i.value = Math.round(v[k] * 100); const l = dom('label', 'volume', dom('b', '', nome), i); i.oninput = () => { if (mudo) { mudo = false; som.mudo(false); bMudo.textContent = 'Desligar tudo'; } som.volume(k, i.value / 100); }; i.onchange = () => { som.iniciar(); if (k === 'vozes') som.voz('ela', 'Oi, Gabriel, tudo bem?'); else if (k === 'motor') som.efeito('ronco'); else if (k !== 'musica' && k !== 'cidade') som.efeito('moeda'); }; return l; });
  const bMudo = botaozinho(mudo ? 'Ligar som' : 'Desligar tudo', b => { mudo = !mudo; try { localStorage.setItem('mdp2-mudo', mudo ? 'sim' : 'nao'); } catch { /* sem armazenamento */ } som.mudo(mudo); b.textContent = mudo ? 'Ligar som' : 'Desligar tudo'; });
  const fila = dom('div', 'acoesv', ...som.estacoes.map(e => [e.id, `${e.nome} (${e.gen})`]).concat([['', 'Desligado']]).map(([id, n]) => { const b = botaozinho(n, () => { sintoniza(id); [...fila.children].forEach(q => q.classList.toggle('on', q === b)); som.lugar({ noCarro: true, rio: 0, praca: 0, noite: escuro() }); }, 'b' + (id === estacao ? ' on' : '')); return b; }));
  painel('Som e rádio', 'O rádio toca dentro do carro. No jogo, toca no nome da estação pra trocar.', [['Voltar', () => { volta(); return 'fica'; }]], [dom('div', 'vaga', dom('b', '', 'Rádio do carro'), fila), ...linhas, bMudo]); som.mudo(mudo);
}
/** Pergunta antes de jogar progresso fora. O botão grande é sempre o que não perde nada. */
function certeza(volta, faz, texto = 'Tu perde a parte onde parou e volta pro início da missão.', sim = 'Recomeçar', titulo = 'Recomeçar do zero?') { painel(titulo, texto, [['Não, voltar', () => { volta(); return 'fica'; }], [sim, () => faz()]]); return 'fica'; }
function missoes(volta) { painel('Missões', `${estado.feitas - estado.puladas.length} de ${MISSOES.length} feitas`, [...botaoPula(), abre('Jogos salvos', telaSalvos, () => missoes(volta)), ...botaoMdp1(), ['Voltar', () => { volta(); return 'fica'; }]], listaMissoes()); }
function pausa() { if (!estado.rodando) return; salva(); painel('Pausa', 'MDP ' + VERSAO + (estado.missao >= 0 ? `. Missão ${estado.missao + 1}: ${MISSOES[estado.missao].titulo}${$('objetivo').textContent ? '\n\nAgora: ' + $('objetivo').textContent : ''}` : ''), [['Continuar', () => 0], ['Direção: ' + (controles.facil ? 'setas' : 'arrastar o dedo'), () => { controles.direcao(!controles.facil); voltaPausa(); return 'fica'; }], ...botaoVira(voltaPausa), abre('Gráfico: ' + NOMEGRAF[desempenho.modo], telaGrafico, voltaPausa), abre('Som', telaSom, voltaPausa), ['Sair da missão', () => { painel('Sair mesmo?', 'O jogo guarda até a última parte que tu passou.', [['Continuar jogando', () => 0], ['Sair', () => { rodada++; falhar('troca'); limpaMissao(); estado.livre = true; estado.missao = -1; noMenu = true; menu(); return 'fica'; }]]); return 'fica'; }]]); }
// Só no app instalado: lá o jogo mora numa moldura que gira. No Claude, basta virar o celular com a rotação destravada.
const botaoMdp1 = () => window.__app?.mdp1 ? [['Jogar o MDP 1', () => { window.__app.mdp1(); return 'fica'; }]] : [];
const botaoVira = volta => window.__app?.vira && (window.__app.virada || camera.aspect < 1) ? [[window.__app.virada ? 'Jogar em pé' : 'Virar a tela', () => { window.__app.vira(); volta(); return 'fica'; }]] : [];
const NOMEGRAF = { auto: 'automático', leve: 'leve', bonito: 'bonito', maximo: 'máximo' };
let mostraQps = false, ultQps = 0; try { mostraQps = localStorage.getItem('mdp2-qps') === 'sim'; } catch { /* sem armazenamento */ } $('qps').hidden = !mostraQps;
/** Mede no próprio aparelho o peso de cada parte, para saber o que cortar sem chutar. */
function testeVelocidade(volta) {
  painel('Medindo...', 'Uns 5 segundos. A tela pode piscar.', []);
  setTimeout(() => {
    const t = performance.now(); let k = 0; if (estado.t > 0) while (performance.now() - t < 200 && k < 400) { andaPessoasTeste(); k++; } const cpu = k ? (performance.now() - t) / k : 0, r = grafico.prova(jogador()), base = r['Quadro inteiro'], f = v => v.toFixed(1).replace('.', ',');
    const l = Object.entries(r).map(([n, v], i) => i ? `${n}: ${f(v)} ms` : `${n}: ${f(v)} ms (o ideal é até 14)`);
    painel('Teste de velocidade', `MDP ${VERSAO}, gráfico ${NOMEGRAF[desempenho.modo]}, receita ${grafico.estagio + 1} de ${grafico.estagios}\nTela ${innerWidth} x ${innerHeight}, imagem ${$('tela').width} x ${$('tela').height}\n\n${l.join('\n')}\nPensar: ${f(cpu)} ms\n\nÚltimos trancos: ${desempenho.trancos.map(q => `${q[1]} ms (${q[2]})`).join(', ') || 'nenhum'}`, [['Voltar', () => { telaGrafico(volta); return 'fica'; }]]);
  }, 400);
}
const andaPessoasTeste = () => { ela.animar(.001, { vel: 0, acao: poseVeic() }); ele.animar(.001, { vel: 0, acao: poseVeic() }); bolt.animar(.001, { vel: 0, acao: poseVeic() }); minimapa(); };
function telaGrafico(volta) {
  const troca = m => () => { salva(true); if (!desempenho.muda(m)) { telaGrafico(volta); return 'fica'; } painel('Trocando o gráfico', 'O jogo tá salvo. Se a tela não mudar em alguns segundos, fecha e abre de novo.', []); setTimeout(() => location.reload(), 350); return 'fica'; };
  painel('Gráfico', 'Automático: se ajusta sozinho.\nLeve: pra não travar.\nBonito: nitidez cheia.\nMáximo: tudo ligado. Rua cheia de gente, ferrugem, espelho no asfalto, sombra macia e borrão de cinema. Gasta mais bateria, esquenta mais e recarrega o jogo.',
    Object.keys(NOMEGRAF).map(m => [(m === desempenho.modo ? '✓ ' : '') + NOMEGRAF[m][0].toUpperCase() + NOMEGRAF[m].slice(1), troca(m)]).concat([['Teste de velocidade', () => { testeVelocidade(volta); return 'fica'; }], [(mostraQps ? '✓ ' : '') + 'Mostrar quadros por segundo', () => { mostraQps = !mostraQps; $('qps').hidden = !mostraQps; try { localStorage.setItem('mdp2-qps', mostraQps ? 'sim' : 'nao'); } catch { /* sem armazenamento */ } telaGrafico(volta); return 'fica'; }], ['Voltar', () => { volta(); return 'fica'; }]]));
}
const voltaPausa = () => { estado.rodando = true; pausa(); };
const HORAS = ['dia', 'tarde', 'noite', 'madrugada'], NOMEHORA = { dia: 'dia', tarde: 'fim de tarde', noite: 'noite', madrugada: 'madrugada' };
const mudaHora = () => j.hora(HORAS[(HORAS.indexOf(grafico.hora) + 1) % 4]);
// ---------- camarim e garagem ----------
const camarim = criarCamarim({ grafico, som, CATALOGO, visual, luz: luzRosto, escuro, arruma, refaz, modelo: q => q === 'ela' ? ela : q === 'ele' ? ele : q === 'carro' ? carro : bolt,
  guarda: () => salva(true) });
function refaz(q) { // recria o modelo com o visual novo, no mesmo lugar
  if (q === 'carro') { if (estado.veic !== 'carro') return trocaVeiculo('carro'); const v = carro; [ela, ele, bolt].forEach(p => cena.add(p.grupo)); cena.remove(v.grupo); carro = criarCarro(visual.carro.tipo, visual.carro.cor, visual.carro); cena.add(carro.grupo); v.soltar?.(); }
  else { const v = q === 'ela' ? ela : ele, n = criarPessoa(q, { ...visual[q], ...fantasia[q] }); v.grupo.removeFromParent(); if (q === 'ela') ela = n; else ele = n; cena.add(n.grupo); v.soltar?.(); }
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
  if (!estado.rodando || naAgua() || !estado.livre || // em missão o nome já aparece na caixa de fala
    (carr && falando !== 'ela' && falando !== 'ele' && falando !== 'bolt')) { for (const t of etiquetas) mostraNome(t, false); return; } // no carro só aparece o nome de quem fala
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
  for (const o of transito) if (o.c.grupo.visible) acesosT.push(o); if (!naAgua()) for (const o of perseguidores) if (o.c.grupo.visible) acesosT.push(o); if (fugitivo && !fugitivo.agua && fugitivo.c.grupo.visible) acesosT.push(fugitivo); for (const o of estrada.carros) if (o.c.grupo.visible) acesosT.push(o); if (carona) acesosT.push(carona);
  grafico.transito?.(acesosT);
}
function carta() { painel('Pra ti, Pitomba', CARTA, [['Rolê livre', () => 0], ['Missões', () => { missoes(carta); return 'fica'; }]]); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pausa(); som.mudo(true); } });

// ---------- papo solto ----------
let proxPapo = 14, usados = {}, filaPapo = [];
function papo(lista, ja) { if (fala || !PAPO[lista]?.length || (!ja && estado.t < proxPapo)) return; const l = PAPO[lista]; let u = usados[lista] ||= []; if (u.length >= l.length) u.length = 0; let i; do i = Math.floor(Math.random() * l.length); while (u.includes(i)); u.push(i); filaPapo = [...l[i]]; soltaPapo(); }
function soltaPapo() { const f = filaPapo.shift(); abreFala(f[0], f[1], 1.6 + f[1].length * .05); proxPapo = estado.t + 16 + Math.random() * 12; }

// ---------- minimapa ----------
const mm = $('minimapa'), mapa2 = criarMapaGL(g => {
  const ret = (x, z, w, d) => g.fillRect(x, z, w, d); g.fillStyle = '#e7dfcf'; ret(-600, -600, 1400, 1400); g.fillStyle = '#2a1c8c'; ret(-600, -700, 1400, 700 + AGUA_Z); g.fillStyle = '#8fbf7a'; ret(PRACA.x - 29, PRACA.z - 29, 58, 58);
  g.fillStyle = '#c9bca6'; for (const b of PREDIOS) ret(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d); g.fillStyle = '#ffffff'; for (const x of VIAS_X) ret(x - LARG / 2, -120, LARG, 240); for (const z of VIAS_Z) ret(-167, z - LARG / 2, 334, LARG);
  g.fillStyle = '#e8862a'; for (const q of RAMPAS) ret(q.x - 3, q.z - 3, 6, 6); g.fillStyle = '#8f7be0'; for (const q of COLISORES_AGUA) if (q.z1 < AGUA_Z) ret(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0); g.fillStyle = '#ff9d3a'; for (const q of RAMPAS_AGUA) ret(q.x - 4, q.z - 4, 8, 8);
});
let mapaNoLugar = false; function lugarDoMapa() { const r = mm.getBoundingClientRect(); if (!r.width) return; mapaNoLugar = true; mapa2.poe(r.left, r.top, r.width, innerWidth, innerHeight, $('tela').width / innerWidth); }
function alvoNoMapa(p) { for (let i = marcas.length; i--;) if (!marcas[i].bico) return marcas[i]; let a = null, m = Infinity; for (const i of itens) { const d = dist(i, p); if (d < m) { m = d; a = i; } } return a; }
const naBorda = { x: 0, z: 0 };
/** Só atualiza números; quem desenha é a placa, junto com o quadro. */
function minimapa() { const v = naCasa ? 'hidden' : ''; if (mm.style.visibility !== v) mm.style.visibility = v; if (naCasa) return;
  const p = jogador(), rioA = naAgua(), e = rioA ? .72 : 1.15, guia = rioA ? rio.guia : rua.guia.pts.length ? { pts: rua.guia.pts, alvo: rua.guia.pts[rua.guia.pts.length - 1] } : null, alvo = guia?.pts.length ? guia.alvo : alvoNoMapa(p); mapa2.comeca(p, estado.camH, p.h, e);
  if (guia?.pts.length) { mapa2.ponto(p.x, p.z); for (const q of guia.pts) mapa2.ponto(q.x, q.z); }
  else if (alvo) { mapa2.ponto(p.x, p.z); if (!(rioA || alvo.z < -140)) { // rota em L pela malha
    const vx = VIAS_X[maisPerto(VIAS_X, p.x)], vz = VIAS_Z[maisPerto(VIAS_Z, p.z)], naX = Math.abs(p.x - vx) < Math.abs(p.z - vz), az = VIAS_Z[maisPerto(VIAS_Z, alvo.z)];
    if (Math.abs(vz - az) < 1 && !naX) mapa2.ponto(alvo.x, vz); else if (naX) { mapa2.ponto(vx, az); mapa2.ponto(alvo.x, az); } else { const cx = VIAS_X[maisPerto(VIAS_X, (alvo.x * .6 + p.x * .4))]; mapa2.ponto(cx, vz); mapa2.ponto(cx, az); mapa2.ponto(alvo.x, az); } } mapa2.ponto(alvo.x, alvo.z); }
  if (alvo) { const d = dist(p, alvo), k = Math.min(1, 90 / e / Math.max(d, 1)); naBorda.x = p.x + (alvo.x - p.x) * k; naBorda.z = p.z + (alvo.z - p.z) * k; mapa2.bola(naBorda, '#ffb300', 6); } if (guia?.outro) mapa2.bola(guia.outro, guia.corOutro, 5);
  for (const i of itens) mapa2.bola(i, '#ff3560', 4); for (const i of perseguidores) mapa2.bola(i, '#1f4fd8', 5); if (estado.modo === 'pe' && !estado.semCarro) mapa2.bola(estado.carro, '#c2183f', 4); for (const i of npcs) mapa2.bola(i, '#7a3fae', 4);
}

// ---------- laço ----------
const ofertaPerto = o => { for (const m of ofertas) if (dist(m, o) < m.raio + 1) return m; return null; };
let cronoVisto = -1, cronoFim = false, kmhVisto = -1; const comoVai = { vel: 0, acao: null, gesto: null, inclina: 0, ar: false }, somLugar = { noCarro: false, noite: false, rio: 0, praca: 0, derrapa: 0 };
function passo(dt) {
  estado.t += dt; const E = estado, car = E.modo === 'carro';
  if (controles.consumir('pausa')) return pausa(); if (controles.consumir('buzina') && car) som.efeito('buzina'); if (parado || car) controles.consumir('pulo'); // só gente pula
  const A = eu(), B = par(), O = jogador(), oferta = E.livre && !naAgua() && !perseguidores.length ? ofertaPerto(O) : null, lento = Math.abs(E.carro.vel) < 5;
  const noPier = E.livre && dist(O, naAgua() ? NAGUA : LUGARES.pier) < (naAgua() ? 14 : 9), perto = dist(A, E.carro) < 4.5;
  { const quer = mundoFixo || (lenta.on ? estado.lentaForca || .42 : 1); E.mundo = (E.mundo ?? 1) + (quer - (E.mundo ?? 1)) * suave(dt, quer < 1 ? 14 : 6); if (E.mundo > .995) E.mundo = 1; grafico.mundo(E.mundo); controles.preso(!!E.preso); if (tvLiga && quadroTv++ % 4 === 0 && !(cenaCam && cenaCam.nome === 'Victor')) fotoTv(); rua.mexeFeixe(dt * .5); rua.andaDescarga(dt); { const V = npcs.find(n => n.nome === 'Victor'), W = npcs.find(n => n.nome === 'Verena') || luta.gente.find(n => n.nome === 'Verena'); po.passo(dt, tvLiga ? null : V, E.ele); rua.dourada.passo(dt, W, W ? Math.min(1.3, auraV + (luta.atual ? .75 : 0)) : 0); const K = npcs.find(n => n.nome === 'Lívia') || estrada.gente.find(n => n.nome === 'Lívia'); rua.areia.passo(dt, K, K ? (estrada.atual ? 1.1 : auraL) : 0); } rua.andaRoda(dt * E.mundo); som.fios({ corrida: E.usa ? 1 : 0, carga: E.poder?.tipo === 'raio' ? .15 + .85 * E.poder.v : 0, maquina: rua.zumbe(jogador()), lenta: lenta.on }); if (E.modo === 'pe') rua.andaRastro(A, E.usa ? 1 : 0, dt); grafico.aPe?.(E.modo === 'pe'); grafico.sombraLeve?.(E.modo === 'pe' && A.vel < 9);
    // quem está em cena aparece sempre: ninguém fica invisível de uma missão pra outra
    const so = E.sozinho && E.modo === 'pe'; mEu().grupo.visible = !(gabrielSome && E.quem === 'ele'); mPar().grupo.visible = !so && !(gabrielSome && E.quem === 'ela'); bolt.grupo.visible = !so && !E.foge; if (carona) { ela.grupo.visible = bolt.grupo.visible = true; if (parado) { poe(carona.c, carona); carona.c.animar(dt, { vel: 0, direcao: 0, freio: true, noite: escuro() }); } } if (lucas && lucas.senta) lucas.animar(dt, { vel: 0 }); if (naCasa && casa.fora) casa.anda_(jogador().z); estrada.andaVento(dt * E.mundo); }
  const dica = parado || E.sorrateiro ? null : oferta && (!car || lento) ? 'Topar: ' + oferta.bico.titulo : E.semCarro ? null : noPier && (!car || lento) ? (naAgua() ? 'Voltar pra terra' : 'Pegar o jet ski') : car ? (lento && !naAgua() ? 'Sair' + (E.veic === 'moto' ? ' da moto' : ' do carro') : null) : perto ? 'Entrar' : 'Chamar o carro';
  controles.dica(dicaRio || dica); andaClima(dt); if (clima.tempestade > .6 && E.t > proxTrovao && !cenaCam) { proxTrovao = E.t + 7 + Math.random() * 11; som.efeito('trovao'); }
  if (dicaRio === 'Soco') E.deuSoco = controles.consumir('acao') && !parado; else if (controles.consumir('acao') && dica && !dicaRio) {
    if (oferta) { iniciarMissao(oferta.bico); return; }
    if (noPier) { $('preto').classList.add('on'); const v = naAgua() ? 'carro' : 'jetski'; setTimeout(() => { if (estado.livre) { trocaVeiculo(v); if (v === 'carro') entra(); } $('preto').classList.remove('on'); }, 450); }
    else if (car) { sai(); som.efeito('porta'); } else if (perto) { entra(); som.efeito('porta'); } else chamaCarro();
  }
  if (E.modo === 'carro') { dirige(dt); for (const q of [A, B, E.bolt]) { q.x = E.carro.x; q.z = E.carro.z; } const v = E.carro.vel, s = poseVeic(), x = comoVai; x.acao = s; x.inclina = E.carro.dir; x.ar = E.carro.ar > .1; x.gesto = E.acaoEla; ela.animar(dt, x); x.gesto = E.acaoEle; if (!gabrielFora) ele.animar(dt, x); x.gesto = undefined; bolt.animar(dt, x); som.motor(v, !(E.carro.ar > .3 && naAgua()), ficha()); }
  else {
    lenta.k += ((lenta.on ? 1 : 0) - lenta.k) * suave(dtReal, 8); if (lenta.k < .01) lenta.k = 0; anda(dt); if (E.fixos) { if (parado || E.parFica) { if (parado) A.vel = 0; B.vel = 0; } else { const c = naCasa ? caminhoPe(B, A)[0] : A; if (naCasa && c !== A) segue(B, { x: c.x, z: c.z, h: A.h }, .2, 5, dt); else segue(B, A, 1.6, 7.4, dt); if (naCasa && dist(A, B) > 6.5) { B.x = A.x - Math.sin(A.h) * 1.3; B.z = A.z - Math.cos(A.h) * 1.3; colide(B, .35); } } } else if (E.sozinho) { B.x = E.bolt.x = A.x; B.z = E.bolt.z = A.z; } else if (parado) { const hh = A.h + (deitaBolt ? .95 : 0), l = deitaBolt ? 1.5 : 1.05, x = A.x + Math.sin(hh) * l, z = A.z + Math.cos(hh) * l; B.vel = Math.min(4, dist(B, { x, z }) * 4); if (B.vel < .3) B.vel = 0; B.x += (x - B.x) * suave(dt, 5); B.z += (z - B.z) * suave(dt, 5); B.h += angDif(A.h + Math.PI, B.h) * suave(dt, 7); } else segue(B, A, E.sorrateiro ? 3.2 : 1.8, 7.4, dt);
    if (deitaBolt) { const x = A.x + Math.sin(A.h) * .46, z = A.z + Math.cos(A.h) * .46, k = suave(dt, 6); E.bolt.x += (x - E.bolt.x) * k; E.bolt.z += (z - E.bolt.z) * k; E.bolt.h = A.h + Math.PI / 2; E.bolt.vel = 0; } else segue(E.bolt, A, 2.6, 6.2, dt); const tomba = bolt.grupo.rotation.z + ((deitaBolt ? 2.55 : 0) - bolt.grupo.rotation.z) * suave(dt, 7); E.carro.vel = 0; carro.animar(dt, { vel: 0, direcao: 0, freio: false, noite: escuro(), inclina: 0 }); poe(carro, E.carro);
    poe(ele, E.ele); if (!carona) { poe(ela, E.ela); poe(bolt, E.bolt); bolt.grupo.rotation.z = tomba; bolt.grupo.position.y = (1 - Math.cos(tomba)) * .19; }
    const pose = q => { const o = E[q], a = q === 'ela' ? E.acaoEla : E.acaoEle; return a || (o === A && o.y > .08 ? 'pulo' : E.sorrateiro && !parado ? 'sorrateiro' : null); };
    ela.animar(dt, carona ? { vel: 0, acao: 'sentado', gesto: E.acaoEla } : { vel: E.ela.vel, acao: pose('ela'), gesto: E.sorrateiro && E.lento ? 'mente' : null, colo: !!E.colo }); if (E.colo) noColo(); ele.animar(dt, { vel: E.foge ? 21 : E.ele.vel, acao: tombo ? tombo.voo ? tombo.acao : null : pose('ele'), soco: tombo ? null : E.soco, colo: !!E.colo, dorme: E.dorme || 0, chao: E.chao }); if (E.dorme) deitado(); cai(dt * E.mundo ** .25); bolt.animar(dt, { vel: E.bolt.vel, acao: null }); som.motor(0, false);
  }
  for (const n of npcs) { n.m.animar(dt * E.mundo); if (!n.parado) { const p = jogador(); if (dist(n, p) < 14) n.h += angDif(Math.atan2(p.x - n.x, p.z - n.z), n.h) * suave(dt, 4); } n.m.grupo.position.set(n.x, n.y || 0, n.z); n.m.grupo.rotation.y = n.h; }
  if (E.punho) punhoNaMao();
  if (fugitivo) andaFugitivo(fugitivo, dt); cuidaTreta(dt);
  if (gritos && !fala && E.t > gritos.t && gritos.l.length) { const g = gritos.l.shift(); gritos.l.push(g); gritos.t = E.t + 6 + Math.random() * 3; abreFala(gritos.q, g, 1.6 + g.length * .045); }
  { const n = +$('treta').dataset.fixo || Math.ceil(E.treta - .001); some('treta', !n || !perseguidores.length); if (n) texto('treta', 'Treta ' + n); } if (fimPop && E.t > fimPop) { $('pop').hidden = true; fimPop = 0; }
  grafico.velocidade?.(E.modo === 'carro' ? lim(Math.abs(E.carro.vel) / ficha().max, 0, 1) : 0, E.modo === 'carro' && E.carro.turbo > 0 ? 1 : 0); if (E.modo === 'pe' && A.vel > 9) grafico.velocidade?.(lim((A.vel - 7) / 21, 0, 1), E.usa ? 1 : 0);
  for (const f of figuras) { f.m.animar(dt); const p = jogador(); f.h += angDif(Math.atan2(p.x - f.x, p.z - f.z), f.h) * suave(dt, 5); f.m.grupo.rotation.y = f.h; }
  { const some = parado && E.poder?.tipo !== 'mente'; if (some !== eraParado) { eraParado = some; $('controles').classList.toggle('cena', some); } } // lendo a mente a câmera é de cinema, mas o botão tem que ficar
  const quer = parado ? (camera.aspect > 1 ? (cenaCam?.corte ? 3 : 1) : 2) : 0; if (quer !== vista) { vista = quer; enquadra(); }
  if (!naAgua()) for (const o of transito) andaTransito(o, dt * E.mundo); for (const o of perseguidores) andaPerseguidor(o, dt);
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
  const kmPe = !car && E.poder?.tipo === 'vento' && !parado; some('kmh', !car && !kmPe); { const v = Math.round(car ? Math.abs(E.carro.vel) * KMH : Math.abs(A.vel) * 3.6); if (v !== kmhVisto && calma('kmh')) { kmhVisto = v; texto('kmh', v + ' km/h'); } }
  { const o = jogador(), c = E.carro; const l = somLugar; l.noCarro = E.modo === 'carro' && E.veic === 'carro'; l.noite = escuro(); l.rio = lim(1 - (o.z + 128) / 90, 0, 1) * (naAgua() ? .6 : 1); l.praca = lim(1.3 - Math.hypot(o.x - PRACA.x, o.z - PRACA.z) / 45, 0, 1); l.derrapa = E.modo === 'carro' && Math.abs(c.vel) > 7 ? !naAgua() && !(c.y > .1) ? lim((Math.abs(c.lado) - 1.2) / 5, 0, 1) : 0 : 0; som.lugar(l); }
  some('radio', E.modo !== 'carro' || E.veic !== 'carro' || parado || !!estrada.atual); jogado += dt;
  // Salvar sozinho espera um momento calmo (ou no máximo 25 s) e roda depois do quadro entregue. Etapa cumprida, pausa e sair do jogo salvam na hora.
  if (E.t > proxSalva && (E.t > proxSalva + 17 || (!perseguidores.length && !E.carro.drift && Math.abs(O.vel) < 6))) { proxSalva = E.t + 8; depois(() => estado.rodando && salva()); }
  cacos.ela.anda(dt, maos && E.acaoEla === 'caco' ? 1 : 0, ela.mao); cacos.ele.anda(dt, maos && E.acaoEle === 'caco' ? 1 : 0, ele.mao); rio.andaPapo(dt); andaGps(dt); mancha(); moveCamera(dt); minimapa();
}
let proxTrovao = 0;
let gpsM = -1, giroGps = 0; const setaGps = $('gps').firstElementChild, metrosGps = $('gps').lastElementChild;
/** GPS da água: setas no rio, a seta do alto da tela e os metros que faltam. */
function andaGps(dt) {
  const aPeG = !naAgua() && !parado && rua.guia.pts.length > 0; const vale = naAgua() && !parado; if (vale) rio.guiar(dt, marcas.length ? marcas[marcas.length - 1] : null); else rio.apagaGuia();
  const g = aPeG ? rua.guia : rio.guia, ver = aPeG || vale && g.pts.length > 0; some('gps', !ver); if (!ver) return;
  const c = jogador(), q = g.pts[0]; if (calma('seta', 90)) { const quer = -angDif(Math.atan2(q.x - c.x, q.z - c.z), Math.atan2(olhar.x - camera.position.x, olhar.z - camera.position.z)) * 57.3; giroGps += ((quer - giroGps + 540) % 360 + 360) % 360 - 180; setaGps.style.transform = `rotate(${giroGps.toFixed(0)}deg)`; }
  const m = Math.round(g.metros); if (m !== gpsM && calma('gps')) { gpsM = m; metrosGps.textContent = m + ' m'; }
}
/** O tombo do Gabriel: voa de costas, bate e escorrega um pouco. */
/** Do chão pra sentado: o quadril fica parado e o tronco sobe em volta dele. */
function sentadoNoChao(g) { const q = estado.chao, o = estado.ele, a = 1.5 * (1 - q.k), A = (q.raiz ||= g.getObjectByName('raiz')).position.y, s = Math.sin(a) * A; g.rotation.order = 'YXZ'; g.rotation.set(-a, o.h, 0); g.position.set(q.x + Math.sin(o.h) * s, .17 + .26 * (q.e || 0) - Math.cos(a) * A, q.z + Math.cos(o.h) * s); }
// a mão de alguém indo pro ponto certo do mundo: gira o ombro e dobra o cotovelo até o pulso chegar lá
const ikA = new V3(), ikB = new V3(), ikQ = new THREE.Quaternion(), ikR = new THREE.Quaternion(), ossosDe = new WeakMap();
function levaMao(g, L, pulso, k, dobraMao) {
  let B = ossosDe.get(g); if (!B) ossosDe.set(g, B = {}); const b = B[L] ||= ['ombro', 'cotovelo', 'mao'].map(n => g.getObjectByName(n + L)); if (!b[0] || !b[2]) return; const [om, co, ma] = b, x = co.position.length(), y = ma.position.length(); om.parent.updateWorldMatrix(true, false); const t = om.parent.worldToLocal(ikA.copy(pulso)).sub(om.position), d = lim(t.length(), Math.abs(x - y) + .03, x + y - .004), e = -(Math.PI - Math.acos(lim((x * x + y * y - d * d) / (2 * x * y), -1, 1)));
  const p = ikB.copy(ma.position).applyAxisAngle(new V3(1, 0, 0), e).add(co.position).normalize(); ikQ.setFromUnitVectors(p, t.normalize()); om.quaternion.slerp(ikQ, k); co.quaternion.slerp(ikR.setFromEuler(new THREE.Euler(e, 0, 0)), k); ma.quaternion.slerp(ikR.setFromEuler(new THREE.Euler(dobraMao, 0, 0)), k);
}
/** O punho do Gabriel dentro da palma do Victor: as duas mãos no mesmo ponto, venha a câmera de onde vier. */
function punhoNaMao() {
  const V = npcs.find(n => n.nome === 'Victor'), p = estado.ele, k = estado.punho; if (!V || !k) return; const l = Math.hypot(p.x - V.x, p.z - V.z) || 1, dx = (p.x - V.x) / l, dz = (p.z - V.z) / l, tr = Math.sin(estado.t * 41) * .004, cx = V.x + dx * l * .53, cz = V.z + dz * l * .53, y = 1.33 + tr, w = new V3(); ele.grupo.updateMatrixWorld(true); V.m.grupo.updateMatrixWorld(true);
  levaMao(ele.grupo, 'D', w.set(cx + dx * .085, y - .005, cz + dz * .085), k, 0); levaMao(V.m.grupo, 'D', w.set(cx - dx * .035, y - .075, cz - dz * .035), k, -1.25);
}
/** Ele de barriga pra cima na cama do casal, cabeça no travesseiro. */
function deitado() { const g = ele.grupo; g.rotation.order = 'YXZ'; g.rotation.set(-Math.PI / 2, 0, 0); g.position.set(CASA.x + 4.67, .74, CASA.z - 2.66); }
/** Ela deitada nos braços dele, balançando com a passada. */
function noColo() {
  const o = estado.ele, g = ela.grupo, s = Math.sin(o.h), c = Math.cos(o.h), v = o.vel || 0, b = Math.sin(estado.t * (v > 6 ? 21 : 3)) * (v > 6 ? .025 : .008); estado.ela.x = o.x; estado.ela.z = o.z; estado.ela.h = o.h;
  g.rotation.order = 'YXZ'; g.rotation.set(-1.36, o.h + Math.PI / 2, 0); g.position.set(o.x + s * .37 + c * .84, (o.y || 0) + .86 + b, o.z + c * .37 - s * .84);
}
function cai(dt) {
  const g = ele.grupo; if (estado.dorme) return; if (estado.chao) return sentadoNoChao(g); if (!tombo) { if (g.rotation.order !== 'XYZ') { g.rotation.set(0, estado.ele.h, 0); g.rotation.order = 'XYZ'; } return; }
  const q = tombo, o = estado.ele; if (q.voo) { g.rotation.order = 'YXZ'; g.rotation.set(-1.5 * q.k, o.h, (q.z2 || 0)); g.position.set(q.x, q.y, q.z); return; } q.v += dt * 9; q.k = Math.min(1, q.k + q.v * dt * .8); if (q.k >= 1 && !q.bateu) { q.bateu = 1; tremor = Math.max(tremor, .7); som.efeito('batida'); grafico.particula('fumaca', new V3(o.x, .2, o.z), 8); }
  const u = q.k, a = 2.1 * (1 - (1 - u) ** 2); g.rotation.order = 'YXZ'; g.rotation.set(-1.5 * u, o.h, 0); g.position.set(q.x - Math.sin(o.h) * a, Math.sin(Math.PI * u) * .75 + .17 * u, q.z - Math.cos(o.h) * a);
}
let ant = 0; const foco = new V3();
// Ritmo: o aparelho mostra os quadros em intervalos iguais, mas avisa a gente em horas tortas (16, 33, 9 ms...). Andar pelo intervalo cru faz a rua tremer.
// Aqui cada passo é a média recente mais um pedaço do que ficou devendo: nenhum tempo se perde nem se inventa, só se espalha em poucos quadros.
let devendo = 0, medio = 1 / 60;
function ritmo(real) { const r = Math.min(.05, real); devendo += r; medio += (r - medio) * .12; const dt = Math.min(.05, devendo, medio + (devendo - medio) * .25); devendo -= dt; return dt; }
let cpuAntes = 0, dtReal = 1 / 60;
function laco(n) {
  const relogioCpu = performance.now();
  requestAnimationFrame(laco); const real = Math.max(0, (n - ant) / 1000 || 0); let dt = Math.min(.05, real); ant = n;
  while (religar.length) religar.pop().classList.add('on');
  const expo = camarim.aba; if (estado.rodando) dt = ritmo(real); else devendo = 0;
  if (estado.rodando) { if (real > .002 && real < .5 && estado.t > 2) gravaRitmo(real, cpuAntes); dtReal = dt; passo(dt * (1 - .62 * lenta.k)); desempenho.quadro(real, estado.missao < 0 ? 'rolê' : 'missão ' + (estado.missao + 1)); if (mostraQps && n - ultQps > 700) { ultQps = n; texto('qps', desempenho.resumo); } } else if (expo) camarim.quadro(dt);
  else { if (!$('painel').hidden && noMenu) { estado.camH = 2.75 + Math.sin(performance.now() / 9000) * .35; ultCam = estado.t; moveCamera(dt); } if (estado.modo === 'carro') [ela, ele, bolt].forEach(q => q.animar(dt, { vel: 0, acao: poseVeic() })); }
  carro.grupo.updateMatrixWorld(); farois(); if (expo) vista = -1; else { const v = estado.rodando ? Math.max(0, vista) : 0; if (v !== vista) { vista = v; enquadra(); } }
  const p = jogador(); grafico.render(dt, expo ? camarim.foco : foco.set(p.x, 0, p.z)); if (estado.rodando && !mm.hidden) { if (!mapaNoLugar) lugarDoMapa(); if (!parado && mapaNoLugar) mapa2.desenha(grafico.renderer); } nomes(); cpuAntes = performance.now() - relogioCpu;
}
let eraParado = false, vista = 0;
function enquadra() { const w = innerWidth, h = innerHeight; if (vista === 1) camera.setViewOffset(w, h, w * .2, 0, w, h); else if (vista === 3) camera.setViewOffset(w, h, 0, h * .09, w, h); else if (vista === 2) camera.setViewOffset(w, h, 0, h * .13, w, h); else camera.clearViewOffset(); } // abre espaço pro painel
for (const q of ['resize', 'tela-mudou']) addEventListener(q, () => { mapaNoLugar = false; if (q === 'resize') grafico.redimensionar(); if (!camarim.aba) enquadra(); });
trocaVeiculo('jetski', { x: -40, z: -200, h: Math.PI / 2 }); entra(); poe(carro, estado.carro); grafico.setHora('tarde'); grafico.modoRio?.(true);
// Ensaio geral atrás da tela de carregar: desenha uma vez tudo que só apareceria no meio do jogo (polícia, moto, jet ski, gente, itens),
// senão o celular congela na hora em que cada coisa surge pela primeira vez.
camera.fov = camera.aspect < 1 ? 57 : 48; camera.updateProjectionMatrix();
{ const extras = [], p = estado.carro, poeAqui = (g, i) => { g.position.set(p.x + (i % 6 - 2.5) * .8, .2, p.z + 3 + (i / 6 | 0)); g.userData.escala = g.scale.x; g.scale.setScalar(.12); g.traverse(o => { o.userData.corte = o.frustumCulled; o.frustumCulled = false; }); cena.add(g); extras.push(g); };
  // Todo veículo, pessoa e item que alguma missão usa, com a cor de lá. Os veículos daqui nunca são soltos: assim a forma deles não sai da placa de vídeo.
  const veics = [['jetski', '#f4f4f0'], ['jetski', '#f2c230'], ['jetski', visual.carro.cor]].map(([t, cor]) => criarCarro(t, cor, {})), gente = [], coisas = [];
  [...veics, ...gente].forEach((m, i) => { m.animar(.016, { vel: 0, direcao: 0, noite: true }); poeAqui(m.grupo, i); }); coisas.forEach((g, i) => poeAqui(g, i + 36));
  poeAqui(new THREE.Mesh(geoCor, matCor), 48); const cone = new THREE.Mesh(new THREE.CircleGeometry(1, 6), new THREE.MeshBasicMaterial({ color: '#ffd23d', transparent: true, opacity: .28, depthWrite: false })); poeAqui(cone, 49); const marca = criaMarcador(p.x, p.z + 6, 1);
  grafico.marcaPneu(900, 900, 0, 1); // marca de pneu longe do mapa, só para deixar pronta
  for (const t of ['faisca', 'fumaca', 'poeira', 'respingo']) grafico.particula(t, new V3(p.x, 1, p.z + 3), 1);
  separa(cena); camera.position.set(p.x, 3, p.z - 6); camera.lookAt(p.x, 0, p.z + 5); foco.set(p.x, 0, p.z); farois();
  // esta marca sai de cena mas o material dela fica vivo: quando o último marcador era jogado fora, o programa ia junto e o próximo compilava de novo
  for (const h of ['tarde']) { grafico.setHora(h); farois(); grafico.render(.016, foco); } grafico.velocidade(1, 1); for (let i = 0; i < 3; i++) grafico.render(.05, foco); grafico.velocidade(0, 0);
  marcas.splice(marcas.indexOf(marca), 1); cena.remove(marca.m); extras.forEach(g => { cena.remove(g); g.scale.setScalar(g.userData.escala); g.traverse(o => { o.frustumCulled = o.userData.corte; }); }); gente.forEach(dispensa); grafico.libera(); { const sx = Math.sin(p.h), sz = Math.cos(p.h); camera.position.set(p.x - sx * 8, 2.7, p.z - sz * 8); camera.lookAt(p.x + sx * 20, 1.2, p.z + sz * 20); foco.set(p.x, 0, p.z); } desempenho.calibra(foco);
  // Ensaio geral atrás da tela de carregar: um quadro de cada lugar e de cada clima da missão. O que aparece no jogo já apareceu aqui.
  const olha = (x, z, h, y = 3) => { camera.position.set(x, y, z); camera.lookAt(x + Math.sin(h) * 20, y - 1, z + Math.cos(h) * 20); camera.updateMatrixWorld(); foco.set(x, 0, z); }; for (const c of Object.values(cacos)) { c.grupo.visible = true; c.anda(.5, 1, ela.mao); }
  for (const [x, z, h, t, r, a, y] of [[40, -206, 1.6, 0, 0, 0], [200, -290, -1.6, 0, 0, 0], [-215, -293, -1.6, .25, 0, 0], [-262, -299, -1.3, .8, 0, 0], [-286, -262, .4, .8, 0, 0], [-60, -230, 1.6, .9, .2, 0], [130, -305, 1, 1, .6, 0, 1.4], [130, -305, -2.4, 1, .6, .5], [130, -305, -.6, .9, .6, 1]]) {
    grafico.tempestade(t); grafico.racha(r); grafico.apagao(a); if (r > .5) { grafico.estalo(); grafico.raio(x + Math.sin(h) * 40, z + Math.cos(h) * 40); } olha(x, z, h, y); rio.mostraTudo(x + Math.sin(h) * 7, z + Math.cos(h) * 7, true); for (const c of Object.values(cacos)) c.grupo.position.set(x + Math.sin(h) * 5, 1.5, z + Math.cos(h) * 5); luzRosto.intensity = 1; for (let i = 0; i < 2; i++) grafico.render(.03, foco); }
  rio.mostraTudo(0, 0, false); grafico.tempestade(0); grafico.racha(0); grafico.apagao(0); luzRosto.intensity = 0; for (const c of Object.values(cacos)) c.anda(9, 0, ela.mao); olha(p.x, p.z - 8, 0); mapa2.compila(grafico.renderer);
}
$('carregando').hidden = true; menu(); if (CAIU) $('ptexto').textContent = 'O gráfico máximo não aguentou neste celular e voltou pro automático. ' + $('ptexto').textContent; requestAnimationFrame(laco);
window.__jogo = { get naCapa() { return noMenu && !estado.rodando; }, rua, luta, estrada, get carona() { return carona; }, get carro() { return carro; }, get casa() { return casa; }, lenta, get cenaCam() { return cenaCam; }, get ritmos() { return ritmos; }, get ele() { return ele; }, get ela() { return ela; }, rio, clima, ritmos, ensaiaFalha: falhar, get fala() { return fala; }, estado, j, grafico, iniciarMissao, teleporte(x, z) { const o = jogador(); o.x = x; o.z = z; o.vel = 0; }, pular() { fala && (fala.fim = 0); }, passo, MISSOES, perseguidores, jogar, controles, camarim, visual, papo, get filaPapo() { return filaPapo; }, get carro() { return carro; }, BICOS, trocaVeiculo, trocaQuem, soltaPerseguidores, apronta, eu, jogador, entra, sai, get npcs() { return npcs; }, get fugitivo() { return fugitivo; }, get marcas() { return marcas; }, get itens() { return itens; }, get etapas() { return etapas; }, get passando() { return !!fita; }, salva, salvos, continua, som };
