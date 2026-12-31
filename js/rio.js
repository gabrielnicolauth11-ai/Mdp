// MDP 2, etapa 1: corrente, corrida, fuga e resgate no rio. Lógica pura mais malhas simples próprias; quem liga ao jogo é o `ctx`.
// O jet do jogador continua sendo pilotado pelo jogo.js. Rival e lancha usam a MESMA conta (andaJet é cópia de dirige/salta para a água).
import { cruzou } from './grafico/chegada.js';
import { RAMPAS_AGUA, LIM_AGUA } from './mapa.js';

const { sin, cos, abs, hypot, atan2, sign, max, min, exp, sqrt, PI } = Math;
const lim = (v, a, b) => max(a, min(b, v)), suave = (dt, k) => 1 - exp(-k * dt), rampa = (a, b, v) => { const t = lim((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDif = (a, b) => { let d = (a - b) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
const VIOLETA = '#7A00FF', AZUL = '#00A3FF', FUNDO = '#14003D', AZUL_GABRIEL = '#0A6CFF', VERDE = '#39FF14', NIVEL = -.25;

// ---------- física ----------
/** Fichas: a do jet é a mesma do jogo.js (FICHA.jetski). A lancha corre mais na reta e vira bem menos. */
export const FICHA_JET = { ac: 1.2, max: 28, pega: .8, sobe: .3, pulo: 0, giro: 1, raio: .7, pontas: [.8, -.6] };
export const FICHA_LANCHA = { ac: 1.05, max: 30, pega: .8, sobe: .9, pulo: 0, giro: .8, raio: 1.3, pontas: [1.9, -1.7], pesada: true };
export const novoBarco = (x, z, h) => ({ x, z, h, rv: h, vel: 0, dir: 0, y: 0, vy: 0, piso: 0, ar: 0, turbo: 0, lado: 0, pit: 0, pe: 0, agua: true });

/** Um passo de barco. cmd: { x: -1..1 (1 = direita), y: -1..1, pula }. amb: { colide(o, raio), chao(x, z), corrente(x, z) }. Devolve quanto da velocidade bateu (0..1). */
export function andaJet(c, cmd, dt, F, amb) {
  const g = amb.chao(c.x, c.z), sobe = lim((g - c.piso) / max(dt, .001), -20, 8.5); // salta()
  if (cmd.pula && F.pulo && c.y <= g + .05) { c.vy = F.pulo; c.y = g + .06; }
  c.vy -= 17 * dt; c.y += c.vy * dt; c.pousou = 0;
  if (c.y <= g) { if (c.ar > .35) { c.pousou = min(1, -c.vy / 9); if (c.daRampa) c.turbo = max(c.turbo, .7); } c.y = g; c.vy = g > c.piso ? sobe : max(0, c.vy); c.ar = 0; c.daRampa = g > .4; } else c.ar += dt;
  c.piso = g;
  const ar = c.ar > 0, v = c.vel, ab = abs(v), turbo = c.turbo > 0, mx = F.max * (turbo ? 1.22 : 1), y = cmd.y, cor = amb.corrente(c.x, c.z); if (turbo) c.turbo -= dt;
  c.pe = y > 0 ? min(1, c.pe + dt / F.sobe) : 0;
  if (!ar) {
    if (y > 0) c.vel += (v < 0 ? 24 : (12.5 * (1 + (F.ac - 1) * (F.ac > 1 ? c.pe : 1)) + (turbo ? 14 : 0)) * max(-.3, 1 - v / mx)) * y * dt; else if (y < 0) c.vel += (v > .5 ? -26 : v > -8 ? -7 : 0) * -y * dt;
    if (turbo && y >= 0 && v > 2) c.vel += 5 * dt; if (v > mx) c.vel -= (v - mx) * 1.2 * dt; c.vel -= c.vel * (y ? .05 : .7) * dt;
  }
  c.dir += (cmd.x - c.dir) * suave(dt, 8); const k = lim(ab / 7, 0, 1);
  c.h -= c.dir * k * (1.8 - ab * .029) * (F.pega + (.88 - F.pega) * lim((ab - 14) / 18, 0, 1)) * F.giro * (ar ? .35 : 1) * dt * sign(c.vel || 1);
  let dif = angDif(c.h, c.rv); if (!ar) c.rv += dif * suave(dt, 3.4 * cor.pega); dif = angDif(c.h, c.rv); if (abs(dif) > .95) c.rv = c.h - sign(dif) * .95;
  c.lado = ab * sin(angDif(c.h, c.rv)); const x0 = c.x, z0 = c.z; c.x += sin(c.rv) * c.vel * dt; c.z += cos(c.rv) * c.vel * dt;
  let bat = false; const q = ponta; for (const s of F.pontas) { q.x = c.x + sin(c.h) * s; q.z = c.z + cos(c.h) * s; q.y = c.y; const ox = q.x, oz = q.z; if (amb.colide(q, F.raio)) { c.x += q.x - ox; c.z += q.z - oz; bat = true; } }
  let perda = 0; if (bat) { perda = lim(1 - hypot(c.x - x0, c.z - z0) / (ab * dt || 1), 0, 1); if (!c.raspa) c.vel *= 1 - .6 * perda; c.vel *= exp(-(.5 + 5 * perda) * dt); c.rv += angDif(c.h, c.rv) * suave(dt, 8); } c.raspa = bat;
  if (!ar) { c.x += cor.fx * dt; c.z += cor.fz * dt; }
  c.pit += ((ar ? lim(-c.vy * .045, -.35, .3) : -atan2(amb.chao(c.x + sin(c.h), c.z + cos(c.h)) - amb.chao(c.x - sin(c.h), c.z - cos(c.h)), 2) - lim(ab / 28, 0, 1) * .1) - c.pit) * suave(dt, 9);
  return perda;
}
const ponta = { x: 0, z: 0, y: 0, agua: true };
/** Soma um empurrão (m/s) na velocidade de um barco, sem mexer no nariz dele. */
function empurra(o, vx, vz) { const s = o.vel < 0 ? -1 : 1, rv = o.rv ?? o.h, x = sin(rv) * o.vel + vx, z = cos(rv) * o.vel + vz, m = hypot(x, z); o.vel = m * s; if (m > .5) o.rv = o.h + lim(angDif(atan2(x * s, z * s), o.h), -.95, .95); }
/** Dois barcos se tocando: separa e troca o embalo, igual pros dois lados (só o peso muda). Devolve a força do choque. */
function choca(a, b, raio, pa = 1, pb = 1) {
  const dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz); if (d >= raio || d < .01 || abs((a.y || 0) - (b.y || 0)) > 1.1) return 0;
  const nx = dx / d, nz = dz / d, f = raio - d, T = pa + pb, ra = a.rv ?? a.h, rb = b.rv ?? b.h; a.x -= nx * f * pb / T; a.z -= nz * f * pb / T; b.x += nx * f * pa / T; b.z += nz * f * pa / T;
  const v = (sin(ra) * a.vel - sin(rb) * b.vel) * nx + (cos(ra) * a.vel - cos(rb) * b.vel) * nz; if (v <= 0) return 0;
  const J = 1.5 * v / T; empurra(a, -nx * J * pb, -nz * J * pb); empurra(b, nx * J * pa, nz * J * pa); return v;
}

// ---------- caminho ----------
/** Mapa do rio em quadrados de 3 m, sondando a própria colisão do jogo (vale também para o canal). Acha caminho por fora do que é duro. */
export function criarMalha(colide) {
  const T = 3, X0 = LIM_AGUA.x0, Z0 = LIM_AGUA.z0, NX = Math.round((LIM_AGUA.x1 - X0) / T), NZ = Math.round((LIM_AGUA.z1 - Z0) / T), N = NX * NZ;
  const perto = new Uint8Array(N), custo = new Float32Array(N), pai = new Int32Array(N), visto = new Int32Array(N), feito = new Int32Array(N), monte = [], q = { x: 0, z: 0, y: 0, agua: true }; let vez = 0;
  const bate = (x, z, r) => { q.x = x; q.z = z; return !!colide(q, r); };
  for (let i = 0; i < N; i++) { const x = X0 + (i % NX + .5) * T, z = Z0 + ((i / NX | 0) + .5) * T; perto[i] = bate(x, z, 1.9) ? 2 : bate(x, z, 4.6) ? 1 : 0; } // 2: não passa; 1: passa raspando
  const cel = (x, z) => lim((x - X0) / T | 0, 0, NX - 1) + lim((z - Z0) / T | 0, 0, NZ - 1) * NX, pos = i => ({ x: X0 + (i % NX + .5) * T, z: Z0 + ((i / NX | 0) + .5) * T });
  const livre = (x, z, n = 1) => perto[cel(x, z)] <= n;
  const reto = (a, b, n = 1) => { const d = dist(a, b), k = Math.ceil(d / 1.5); for (let i = 1; i <= k; i++) if (!livre(a.x + (b.x - a.x) * i / k, a.z + (b.z - a.z) * i / k, n)) return false; return true; };
  const solta = i => { if (perto[i] < 2) return i; for (let r = 1; r < 12; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (max(abs(a), abs(b)) !== r) continue; const x = i % NX + a, z = (i / NX | 0) + b; if (x >= 0 && z >= 0 && x < NX && z < NZ && perto[x + z * NX] < 2) return x + z * NX; } return i; };
  const sobe = i => { while (i) { const p = (i - 1) >> 1; if (monte[p][0] <= monte[i][0]) break; [monte[p], monte[i]] = [monte[i], monte[p]]; i = p; } };
  const tira = () => { const r = monte[0], u = monte.pop(); if (monte.length) { monte[0] = u; let i = 0; for (;;) { let m = i; for (const f of [2 * i + 1, 2 * i + 2]) if (f < monte.length && monte[f][0] < monte[m][0]) m = f; if (m === i) break; [monte[m], monte[i]] = [monte[i], monte[m]]; i = m; } } return r; };
  /** Lista de pontos de `a` até `b` (sem o `a`). apertado: aceita passar raspando; senão, só se não tiver outro jeito. */
  function caminho(a, b, apertado = false) {
    if (reto(a, b, apertado ? 1 : 0)) return [{ x: b.x, z: b.z }];
    vez++; monte.length = 0; const s = solta(cel(a.x, a.z)), f = solta(cel(b.x, b.z)), fx = f % NX, fz = f / NX | 0; custo[s] = 0; visto[s] = vez; pai[s] = -1; monte.push([0, s]); let achou = false;
    while (monte.length) {
      const i = tira()[1]; if (feito[i] === vez) continue; feito[i] = vez; if (i === f) { achou = true; break; } const x = i % NX, z = i / NX | 0;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { if (!dx && !dz) continue; const u = x + dx, w = z + dz; if (u < 0 || w < 0 || u >= NX || w >= NZ) continue; const k = u + w * NX; if (perto[k] === 2 || (dx && dz && (perto[x + w * NX] === 2 || perto[u + z * NX] === 2))) continue;
        const c = custo[i] + (dx && dz ? 1.414 : 1) * (perto[k] ? apertado ? 1.15 : 2 : 1); if (visto[k] !== vez || c < custo[k]) { visto[k] = vez; custo[k] = c; pai[k] = i; monte.push([c + hypot(u - fx, w - fz), k]); sobe(monte.length - 1); } }
    }
    if (!achou) return [{ x: b.x, z: b.z }];
    const l = []; for (let i = f; i !== -1; i = pai[i]) l.push(pos(i)); l.reverse(); if (perto[cel(b.x, b.z)] < 2) l[l.length - 1] = { x: b.x, z: b.z };
    const r = []; let de = a, i = 0; const n = apertado ? 1 : 0; while (i < l.length) { let j = i; while (j + 1 < l.length && (reto(de, l[j + 1], n) || (!livre(de.x, de.z, n) && j < i + 1 && reto(de, l[j + 1], 1)))) j++; r.push(l[j]); de = l[j]; i = j + 1; } return r;
  }
  const tamanho = (a, l) => { let s = 0, p = a; for (const k of l) { s += dist(p, k); p = k; } return s; };
  return { caminho, reto, livre, tamanho };
}

/** Quem pilota os barcos do computador. Só enxerga o caminho, a própria velocidade e a própria mão: nunca a posição do jogador. */
export function pilota(o, pts, mao = {}) {
  const ve = mao.reto || (() => true); while (pts.length > 1 && (dist(o, pts[0]) < 2.5 || (dist(o, pts[0]) < 5 + abs(o.vel) * .16 && ve(o, pts[1])))) pts.shift(); // só larga um ponto quando já enxerga o seguinte
  const v = max(0, o.vel), olha = 5 + v * .42; let a = pts[0], d = dist(o, a), alvo = a;
  if (d < olha && pts[1]) { const e = dist(a, pts[1]), k = lim((olha - d) / (e || 1), 0, 1); const n = { x: a.x + (pts[1].x - a.x) * k, z: a.z + (pts[1].z - a.z) * k }; if (ve(o, n)) alvo = n; }
  const dif = angDif(atan2(alvo.x - o.x, alvo.z - o.z), o.h) + (mao.desvio || 0) + (mao.contra ?? .35) * angDif(o.h, o.rv);
  let vq = mao.cruza || 99, p = o, s = 0, h = o.h; const calma = mao.calma || 1; // velocidade que cabe em cada curva à frente
  for (let i = 0; i < pts.length && s < 70; i++) { const q = pts[i], hh = atan2(q.x - p.x, q.z - p.z), g = abs(angDif(hh, h)); if (dist(p, q) > 1) { const cabe = (g < .35 ? 40 : g < 1 ? 27 - (g - .35) * 17 : max(8.5, 16 - (g - 1) * 6)) / calma; vq = min(vq, sqrt(cabe * cabe + 2 * 15 * max(0, s - 4))); h = hh; s += dist(p, q); p = q; } }
  return { x: lim(-dif * 2.3, -1, 1), y: v > vq + 3 ? -.8 : v > vq ? 0 : mao.gas ?? 1, dif };
}

// ---------- dificuldade: tudo à vista, nada muda conforme a tua posição ----------
export const NIVEIS = {
  normal: { /* passeia: no normal ele solta o acelerador acima de 18 m/s, por gosto */ gas: .85, calma: 2.2, cruza: 18, erra: .8, exibe: 2.1, atalho: .25, ataca: 9, some: 160, voltas: 3, batidas: 3, lanchaMax: 30.5, bote: 6, corta: 1, troncos: 7, folego: 32 },
  brabo: { gas: .9, calma: 1.4, erra: .5, exibe: 1.3, atalho: .8, ataca: 5.5, some: 95, voltas: 2, batidas: 2, lanchaMax: 32, bote: 4.5, corta: 2, troncos: 13, folego: 22 },
};

/** Linha do Encontro das Águas (a mesma conta de js/grafico/agua.js): negativo = rio escuro, positivo = barrento. */
export const ladoDoRio = (x, z) => { const u = z + 262; return (x - (190 + (u > 0 ? .92 * u : .27 * u))) * .82; };

const dado = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function criarRio(ctx) {
  const { THREE, cena } = ctx, rnd = ctx.rnd || Math.random, V = new THREE.Vector3(), O = new THREE.Object3D(), C = new THREE.Color();
  const nada = () => {}, barra = ctx.barra || nada, aviso = ctx.aviso || nada, dica = ctx.dica || nada, falar = ctx.falar || nada, efeito = n => ctx.som?.efeito?.(n), solta = (t, x, y, z, n) => ctx.grafico?.particula?.(t, V.set(x, y, z), n);
  const colide = (o, r) => ctx.colide(o, r), nivel = () => ctx.dificuldade?.() === 'brabo' ? 'brabo' : 'normal';
  let relogio = 0, malha = null, m = null, atual = null, ondasOn = false;
  const cor0 = { fx: 0, fz: 0, pega: 1 };

  /** O que a água faz ali. fx, fz: m/s somados à posição. pega: multiplica a aderência (o 3.4 do dirige). Devolve sempre o mesmo objeto. */
  function corrente(x, z) {
    const k = rampa(-5, 7, ladoDoRio(x, z)); // escuro: escorrega e quase não anda. barrento: agarra, mas empurra de lado, em golfadas
    cor0.pega = .62 + .38 * k; cor0.fx = .35 + k * (2.3 + .7 * sin(relogio * .9 + z * .05)); cor0.fz = k * (.9 + .5 * sin(relogio * .6 + x * .04)); return cor0;
  }
  // ---------- ondas ----------
  const ONDAS = Array.from({ length: 6 }, (_, i) => ({ x: 0, z: 0, a: 0, meia: 6.5, larg: 13, i })), VONDA = 5;
  const altOnda = (o, u, w) => abs(u) >= o.meia || abs(w) >= o.larg ? 0 : o.a * cos(u / o.meia * PI / 2) ** 2 * (1 - rampa(.55, 1, abs(w) / o.larg));
  function altura(x, z) { if (!ondasOn) return 0; let h = 0; for (const o of ONDAS) if (o.a > .01) h = max(h, altOnda(o, x - o.x, z - o.z)); return h; }
  ctx.alturaExtra?.(altura);
  function chao(x, z) { for (const p of RAMPAS_AGUA) { const dx = x - p.x, dz = z - p.z, f = dx * sin(p.h) + dz * cos(p.h), l = dx * cos(p.h) - dz * sin(p.h); if (abs(l) < p.larg / 2 + .5 && abs(f) < p.comp / 2) return max(p.alt * (f / p.comp + .5), altura(x, z)); } return altura(x, z); }
  const amb = { colide, chao, corrente };

  // ---------- malhas próprias: nascem todas em prepara() ----------
  const MAXB = 48, MAXT = 20, MAXS = 13;
  const pinta = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { C.set(f(p.getX(i), p.getY(i), p.getZ(i), i)); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  function junta(l) { const g = new THREE.BufferGeometry(), a = l.map(q => q.index ? q.toNonIndexed() : q); for (const n of ['position', 'normal', 'color']) { const t = a.map(q => q.attributes[n].array), s = new Float32Array(t.reduce((k, q) => k + q.length, 0)); let i = 0; for (const q of t) { s.set(q, i); i += q.length; } g.setAttribute(n, new THREE.BufferAttribute(s, 3)); } return g; }
  const caixa = (w, h, d, x, y, z, c) => pinta(new THREE.BoxGeometry(w, h, d).translate(x, y, z), () => c);
  function fazLancha() {
    const S = [[-3.2, 1.05, -.1, .75], [-1.5, 1.2, -.2, .8], [.8, 1.15, -.2, .92], [2.2, .75, 0, 1.08], [3.0, .28, .35, 1.2], [3.4, .02, .8, 1.25]], p = [], cx = [], poe = (a, b, c, k) => { p.push(...a, ...b, ...c); cx.push(k, k, k); }, quad = (a, b, c, d, k) => { poe(a, b, c, k); poe(a, c, d, k); };
    for (let i = 0; i < S.length - 1; i++) { const [z, w, b, t] = S[i], [Z, W, B, T] = S[i + 1]; for (const s of [-1, 1]) { const f = (a, b, c, d, k) => s > 0 ? quad(a, b, c, d, k) : quad(d, c, b, a, k), k = .3, y = t - k, Y = T - k;
      f([0, b, z], [s * w * .8, b + .3, z], [s * W * .8, B + .3, Z], [0, B, Z], '#0a0618'); f([s * w * .8, b + .3, z], [s * w, y, z], [s * W, Y, Z], [s * W * .8, B + .3, Z], '#1d0a4a'); f([s * w, y, z], [s * w, y + .1, z], [s * W, Y + .1, Z], [s * W, Y, Z], VERDE); f([s * w, y + .1, z], [s * w, t, z], [s * W, T, Z], [s * W, Y + .1, Z], '#2a1168'); f([s * w, t, z], [0, t - .02, z], [0, T - .02, Z], [s * W, T, Z], '#30353f'); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const c = new Float32Array(p.length); cx.forEach((k, i) => { C.set(k); c.set([C.r, C.g, C.b], i * 3); }); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const corpo = junta([g, caixa(2.1, .65, .08, 0, .42, -3.2, '#1d0a4a'), caixa(1.1, .7, .7, 0, 1.15, .55, '#2a1168'), caixa(1.25, .5, .06, 0, 1.72, .92, '#0b1a2c'), caixa(.5, .75, .5, -.45, .75, -3.45, '#0c0a14'), caixa(.5, .75, .5, .45, .75, -3.45, '#0c0a14'), caixa(.07, 1.1, .07, -.95, 1.35, -1.2, '#4b5160'), caixa(.07, 1.1, .07, .95, 1.35, -1.2, '#4b5160'), caixa(1.97, .08, .3, 0, 1.93, -1.2, '#4b5160')]);
    const luz = junta([caixa(.34, .16, .1, -.6, 2.05, -1.05, '#eaffe6'), caixa(.34, .16, .1, .6, 2.05, -1.05, '#eaffe6'), caixa(1.0, .06, .06, 0, .62, -3.26, VERDE)]);
    const lanc = new THREE.Group(), a = new THREE.Mesh(corpo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .15, side: THREE.DoubleSide })); a.castShadow = true; const b = new THREE.Mesh(luz, new THREE.MeshBasicMaterial({ vertexColors: true })); b.material.color.setScalar(2.4); lanc.add(a, b); lanc.name = 'lancha'; return lanc;
  }
  /** Cria tudo uma vez, escondido. op.rival: nome do rival ('Boto'); op.corRival: cor do jet dele. */
  function prepara(op = {}) {
    if (m) return api; malha ||= criarMalha(colide); m = { grupo: new THREE.Group() }; m.grupo.name = 'rio'; m.grupo.userData.inteiro = true; /* fica na origem do mapa: a poda por distância apagaria boia, tronco e seta */ cena.add(m.grupo);
    const inst = (g, mat, n, sombra) => { const k = new THREE.InstancedMesh(g, mat, n); k.frustumCulled = false; k.castShadow = !!sombra; k.visible = false; k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.grupo.add(k); return k; };
    // boia: cor clareada no alto e escurecida embaixo já no vértice, e o tom do portão por instância
    const cinza = (x, y) => C.setScalar(.25 + .75 * rampa(-.6, 1.4, y)); m.boias = inst(junta([pinta(new THREE.CylinderGeometry(.42, .95, 1.5, 12).translate(0, .45, 0), cinza), pinta(new THREE.TorusGeometry(.95, .26, 6, 16).rotateX(PI / 2).translate(0, -.12, 0), cinza), pinta(new THREE.SphereGeometry(.36, 10, 8).translate(0, 1.5, 0), () => C.setScalar(2.2))]), new THREE.MeshBasicMaterial({ vertexColors: true }), MAXB);
    for (let i = 0; i < MAXB; i++) m.boias.setColorAt(i, C.set(AZUL));
    const casca = (x, y, z) => abs(z) > 2.55 ? '#c49a63' : hypot(x, y) > .4 && y > .1 ? '#6a4a34' : '#3a281f'; m.troncos = inst(junta([pinta(new THREE.CylinderGeometry(.42, .5, 5.2, 9, 3).rotateX(PI / 2), casca), pinta(new THREE.CylinderGeometry(.09, .16, 1.1, 5).rotateZ(-.8).translate(.45, .5, .9), casca)]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), MAXT, true);
    // onda: a malha usa a mesma conta da rampa, então o que se vê é onde se salta
    const go = new THREE.PlaneGeometry(13, 26, 18, 14).rotateX(-PI / 2), un = { a: 1, meia: 6.5, larg: 13 }, P = go.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, altOnda(un, P.getX(i), P.getZ(i)) - .06); go.computeVertexNormals(); pinta(go, (x, y, z) => { C.set('#0a0f3c').lerp(new THREE.Color('#3a12a8'), rampa(.1, .6, y)).lerp(new THREE.Color(AZUL), rampa(.5, .85, y) * .8); return C.lerp(new THREE.Color('#f2fbff'), rampa(.80, .93, y + .05 * sin(z * 5) + .03 * sin(z * 13 + x * 4))); }); m.ondas = inst(go, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .05 }), ONDAS.length);
    // facho do próximo ponto
    const gf = new THREE.CylinderGeometry(1, 1, 1, 20, 6, true).translate(0, .5, 0); pinta(gf, (x, y) => C.setScalar((1 - y) ** 1.7)); m.facho = new THREE.Mesh(gf, new THREE.MeshBasicMaterial({ vertexColors: true, color: AZUL, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.facho.visible = false; m.facho.renderOrder = 4; m.grupo.add(m.facho);
    // setas do caminho: um V deitado na água, uma malha instanciada só
    const V3 = [[0, 2.1], [2, -.5], [2, -2], [0, .6], [-2, -2], [-2, -.5]], gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.Float32BufferAttribute(V3.flatMap(([x, z]) => [x, 0, z]), 3)); gs.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
    m.setas = inst(gs, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide, fog: false }), MAXS); m.setas.renderOrder = 3; for (let i = 0; i < MAXS; i++) m.setas.setColorAt(i, C.set(AZUL));
    m.lancha = fazLancha(); m.lancha.visible = false; m.grupo.add(m.lancha);
    m.jet = ctx.criarCarro?.('jetski', op.corRival || '#ff4fa0') || { grupo: new THREE.Group(), assentos: [new THREE.Vector3()], animar: nada }; m.jet.grupo.visible = false; m.grupo.add(m.jet.grupo); m.jet.grupo.rotation.order = m.lancha.rotation.order = 'YXZ';
    const senta = (nome, pai, p) => { const n = ctx.criarNpc?.(nome); if (!n) return null; n.grupo.position.copy(p); n.grupo.rotation.set(0, 0, 0); pai.add(n.grupo); return n; };
    m.nome = op.rival || 'Boto'; m.rival = senta(m.nome, m.jet.grupo, m.jet.assentos[0]); m.vigia = senta(op.vigia || 'Vigia', m.lancha, new THREE.Vector3(0, .78, -.35));
    return api;
  }
  function esconde() { if (!m) return; for (const k of [m.boias, m.troncos, m.ondas, m.facho, m.setas, m.lancha, m.jet.grupo]) k.visible = false; ondasOn = false; for (const o of ONDAS) o.a = 0; }
  function limpa() { if (atual?.gab) { ctx.gabriel?.volta?.(); atual.gab = null; } atual = null; esconde(); barra(null); dica(null); }
  function comeca() { papoB = null; prepara(); limpa(); }

  // ---------- desenho ----------
  const flutua = (x, z) => sin(relogio * 2.1 + x * .1 + z * .07) * .06 - .02;
  function poeBarco(k, o) { k.position.set(o.x, o.y + (o.ar > 0 ? 0 : flutua(o.x, o.z)), o.z); k.rotation.set(o.pit, o.h, 0); }
  function espuma(o, dt, k = 1) { const v = abs(o.vel); if (!(o.ar > 0) && v > 5 && rnd() < dt * (8 + v) * k) solta('respingo', o.x - sin(o.h) * 1.6 * k, .25 + o.y, o.z - cos(o.h) * 1.6 * k, 2); if (o.pousou > .15) solta('respingo', o.x, .3 + o.y, o.z, 10 + 12 * o.pousou | 0); }
  function facho(p, cor, r = 1.5) { m.facho.visible = !!p; if (!p) return; m.facho.material.color.set(cor); m.facho.position.set(p.x, NIVEL + (p.y || 0), p.z); m.facho.scale.set(r, 17, r); m.facho.rotation.y = relogio; }
  function poeBoias(rota, i) { // violeta à esquerda, azul à direita; o próximo portão brilha, os que já foram apagam
    m.boias.visible = true; m.boias.count = min(MAXB, rota.length * 2);
    rota.forEach((p, k) => { if (k * 2 + 1 >= MAXB) return; for (const s of [0, 1]) { const l = s ? -1 : 1, x = p.x + p.nx * l * (p.r + 1), z = p.z + p.nz * l * (p.r + 1), vez = k === i, e = vez ? 1.25 + .1 * sin(relogio * 5) : 1; O.position.set(x, NIVEL + .1 + flutua(x, z) * 2, z); O.rotation.set(sin(relogio * 1.3 + k) * .1, 0, cos(relogio * 1.1 + k + s) * .1); O.scale.setScalar(e); O.updateMatrix(); m.boias.setMatrixAt(k * 2 + s, O.matrix); m.boias.setColorAt(k * 2 + s, C.set(s ? AZUL : VIOLETA).multiplyScalar(vez ? 2 : k < i ? .22 : .85)); } });
    m.boias.instanceMatrix.needsUpdate = m.boias.instanceColor.needsUpdate = true;
  }

  // ---------- partes comuns ----------
  /** Encalhou (quase não saiu do lugar em 1,1 s): dá ré virando, como qualquer um faria. */
  function desatola(o, cmd, dt) {
    if (o.re > 0) { o.re -= dt; cmd.y = -1; cmd.x = -cmd.x; if (o.re <= 0) { o.saiu = true; o.tPreso = 0; o.px = o.x; o.pz = o.z; } return; }
    if ((o.tPreso = (o.tPreso || 0) + dt) > 1.1) { if (o.px !== undefined && hypot(o.x - o.px, o.z - o.pz) < 1.5 && cmd.y > 0) o.re = .8; o.tPreso = 0; o.px = o.x; o.pz = o.z; }
  }
  function preparaRota(rota, de) { const r = rota.map(p => ({ x: p.x, z: p.z, r: p.r || 11 })); let s = 0; r.forEach((p, i) => { const a = r[i - 1] || de, b = r[i + 1] || p; s += dist(a, p); p.s = s; const h = atan2(b.x - a.x, b.z - a.z); p.nx = cos(h); p.nz = -sin(h); }); return r; }
  const linhaDe = (rota, nome) => { const p = rota[rota.length - 1]; return { x: p.x, z: p.z, h: atan2(-p.nz, p.nx), w: p.r * 2 + 2, y: NIVEL, alto: 7, nome }; };
  /** Portão comum: chegou perto. O último é linha de verdade: tem que cruzar. */
  const passouDe = (rota, k, o, l) => k === rota.length - 1 ? cruzou(l, o) : dist(o, rota[k]) < rota[k].r;
  const andou = (rota, i, o) => i >= rota.length ? rota[rota.length - 1].s + 1 : rota[i].s - dist(o, rota[i]);
  function criaFalas(falas = []) { let i = 0, t = 3.5; return dt => { if (i >= falas.length || (t -= dt) > 0) return; const [q, x] = falas[i]; if (falar(q, x) === false) return; i++; t = 7 + rnd() * 3; }; }
  const acaba = (o, fim, motivo) => { if (o.fim) return; o.fim = fim; if (motivo) o.motivo = motivo; barra(null); dica(null); m.facho.visible = false; };
  /** Impacto do jogador contra parede: a velocidade cai de um quadro para o outro mais do que freio nenhum derruba. */
  function sentePancada(c, mem, dt) { const q = abs(mem.v) - abs(c.vel) - 30 * dt; mem.v = c.vel; return q > 3.2 ? q : 0; }

  // ---------- corrida ----------
  /** op: { rota: [{x,z,r}], rival, inicio: {x,z,h}, falas, contagem: segundos (3) }. */
  function corrida(op) {
    comeca(); const N = NIVEIS[nivel()], jet = ctx.jet(), ini = op.inicio || { x: jet.x, z: jet.z, h: jet.h }, rota = preparaRota(op.rota, ini), nome = op.rival?.nome || (typeof op.rival === 'string' ? op.rival : m.nome), total = rota[rota.length - 1].s, falas = criaFalas(op.falas), linha = linhaDe(rota, 'CHEGADA');
    const l = [4.4, -4.4].find(k => malha.livre(ini.x + cos(ini.h) * k, ini.z - sin(ini.h) * k)) ?? 4.4, r = novoBarco(ini.x + cos(ini.h) * l, ini.z - sin(ini.h) * l, ini.h);
    const sorte = dado(rnd() * 1e9 | 0); // sorte só do rival: nada que a jogadora faça mexe nos sorteios dele
    const ela = { i: 0 }, ele = { i: 0, pts: [], erro: null, tErro: 3 + sorte() * 4, bote: 0, tBote: 5, avisou: false }; let espera = op.contagem ?? 3, dito = 99, longe = 0, t = 0, passouDele = false, foraT = 0, dFora = 1e9, vaiDica = null;
    const parado = { x: jet.x, z: jet.z, h: jet.h };
    const estado = { fim: null, motivo: null, get pts() { return ele.pts; }, rival: r, lugar: 2, dif: 0, outro: r, corOutro: '#ff4fa0', destinos: () => rota.slice(ela.i, ela.i + 3), erros: [], get atalhos() { return apertos.filter(Boolean).length; }, botes: 0, tempo: 0, tempoRival: null, get portao() { return ela.i; }, get portaoRival() { return ele.i; }, linha, get perto() { return ela.i >= rota.length - 3; }, passo };
    const apertos = rota.map(() => sorte() < N.atalho); // em que pernas ele arrisca o atalho: sorteado na largada
    // cada perna do rival: por onde ele cruza o portão (por dentro da curva) e se arrisca passar raspando
    function planeja(direto) {
      const p = rota[ele.i]; if (!p) return; const b = rota[ele.i + 1], a = rota[ele.i - 1] || ini; let dentro = 0;
      if (b) dentro = lim(angDif(atan2(b.x - p.x, b.z - p.z), atan2(p.x - a.x, p.z - a.z)) * .9, -1, 1); const corta = apertos[ele.i]; const f = dentro * p.r * (direto ? 0 : corta ? .55 : .4), al = { x: p.x + p.nx * f, z: p.z + p.nz * f }, alvo = malha.livre(al.x, al.z, 1) ? al : p;
      ele.pts = malha.caminho(r, alvo, corta); ele.meta = ele.pts[ele.pts.length - 1]; if (b) ele.pts.push(...malha.caminho(alvo, b, apertos[ele.i + 1]).slice(0, 2));
    }
    function pilotaRival(dt) {
      const p = rota[ele.i], c = jet; if (!p) { if (abs(r.vel) > .2) andaJet(r, { x: 0, y: 0 }, dt, FICHA_JET, amb); return; }
      if (passouDe(rota, ele.i, r, linha)) { ele.i++; if (ele.i >= rota.length) { estado.tempoRival = t; return; } planeja(); }
      const mao = { gas: N.gas, calma: N.calma, cruza: N.cruza, reto: malha.reto };
      // o jeito dele de errar: se exibe (solta o acelerador e ziguezagueia) ou passa do ponto na curva. Sorteio puro, sem olhar quem está na frente
      ele.tErro -= dt; if (!ele.erro && ele.tErro <= 0) { ele.tErro = 3.5 + sorte() * 3.5; if (sorte() < N.erra) { ele.erro = sorte() < .5 ? { tipo: 'exibe', t: N.exibe } : { tipo: 'abre', t: .75, s: sorte() < .5 ? 1 : -1 }; estado.erros.push(ele.erro.tipo); } }
      if (ele.erro) { const e = ele.erro; if (e.tipo === 'exibe') { mao.gas = -.05; mao.desvio = sin(e.t * 8) * .5; } else { mao.desvio = e.s * .75; mao.calma = .75; } if ((e.t -= dt) <= 0) ele.erro = null; }
      // ataque de lado: só quando estão emparelhados, com meio segundo de aviso. Desviou, ele perde a linha
      const dx = c.x - r.x, dz = c.z - r.z, fr = dx * sin(r.h) + dz * cos(r.h), la = dx * cos(r.h) - dz * sin(r.h); ele.tBote -= dt;
      if (!ele.bote && ele.tBote <= 0 && !ele.erro && abs(fr) < 3.5 && abs(la) < 8 && abs(la) > 2 && r.vel > 10) { ele.bote = 1.25; ele.lado = sign(la); ele.pegou = false; estado.botes++; aviso(nome + ' vem de lado!', 'Freia ou desvia', 1.1); }
      if ((ele.tVe = (ele.tVe || 0) - dt) <= 0) { ele.tVe = .4; if (!ele.pts.includes(ele.meta) || dist(r, ele.meta) < 3) planeja(true); else if (!malha.reto(r, ele.pts[0], 1)) planeja(); }
      const cmd = pilota(r, ele.pts, mao);
      if (ele.bote) { ele.bote -= dt; if (ele.bote < .75) { if (!ele.pegou) cmd.x = -ele.lado * .95; } else cmd.x = lim(cmd.x + ele.lado * .35, -1, 1); if (ele.bote <= 0) { ele.bote = 0; ele.tBote = N.ataca * (.8 + sorte() * .5); planeja(); } }
      desatola(r, cmd, dt); andaJet(r, cmd, dt, FICHA_JET, amb); if (r.saiu) { r.saiu = false; planeja(); }
    }
    function passo(dt) {
      relogio += dt; const c = jet;
      if (espera > 0) { // largada: os dois presos na linha
        c.x = parado.x; c.z = parado.z; c.h = c.rv = parado.h; c.vel = 0; const n = Math.ceil(espera); if (n !== dito) { dito = n; aviso(String(n), n === 3 ? 'Corrida contra ' + nome : '', .8); efeito('toque'); } espera -= dt; if (espera <= 0) { aviso('Vai!', '', .8); efeito('turbo'); }
      } else {
        t += dt; if (!estado.fim) estado.tempo = t; pilotaRival(dt); espuma(r, dt);
        const f = choca(c, r, 2.1); if (f > 1.5) { ele.pegou = true; efeito('batida'); solta('respingo', (c.x + r.x) / 2, .6, (c.z + r.z) / 2, 14); if (f > 4) { c.vel *= .94; r.vel *= .94; } }
      }
      if (!estado.fim && espera <= 0) {
        const p = rota[ela.i]; if (passouDe(rota, ela.i, c, linha)) { ela.i++; if (ela.i === rota.length - 1) aviso('Reta final!', '', 1.2); efeito('moeda'); foraT = 0; dFora = 1e9; if (vaiDica) dica(vaiDica = null); }
        const A = andou(rota, ela.i, c), B = andou(rota, ele.i, r); estado.dif = A - B; estado.lugar = A >= B ? 1 : 2; if (estado.lugar === 1 && !passouDele) { passouDele = true; if (t > 4) efeito('salvo'); } else if (estado.lugar === 2) passouDele = false;
        if (ela.i >= rota.length) acaba(estado, 'venceu'); else if (ele.i >= rota.length) acaba(estado, 'perdeu', nome + ' cruzou a chegada primeiro.');
        else {
          const g = rota[ela.i], d = dist(c, g); if (d < dFora) { dFora = d; foraT = 0; } else if (d > dFora + 6 && (foraT += dt) > 1.6 && !vaiDica) dica(vaiDica = 'Volta! Faltou passar entre as boias');
          longe = B - A > N.some || ele.i - ela.i >= N.voltas + 1 ? longe + dt : max(0, longe - dt); if (longe > .3 && !ele.avisou) { ele.avisou = true; aviso(nome + ' tá sumindo!', 'Acelera ou perde a corrida', 1.8); } else if (!longe) ele.avisou = false;
          if (longe > 4) acaba(estado, 'perdeu', nome + ' sumiu na frente.');
          else { barra(`${estado.lugar}º lugar · ${Math.round(abs(estado.dif))} m ${estado.lugar === 1 ? 'na frente' : 'atrás'}`, lim(A / total, 0, 1)); facho(g, AZUL, 1.3); }
        }
        falas(dt);
      }
      poeBoias(rota, ela.i); m.jet.grupo.visible = true; poeBarco(m.jet.grupo, r); const x = { vel: r.vel, direcao: -r.dir, freio: false, noite: false, inclina: r.dir * lim(abs(r.vel) / 7, 0, 1) * (.28 + abs(r.vel) * .008), ar: r.ar > 0 }; m.jet.animar(dt, x); m.rival?.animar(dt, { vel: r.vel, acao: 'moto', inclina: r.dir, ar: r.ar > .1, gesto: ele.erro?.tipo === 'exibe' ? 'acenar' : undefined });
    }
    planeja(); return atual = estado;
  }

  // ---------- fuga ----------
  /** op: { rota, inicio: {x,z,h}, lancha: { atras: m (24) }, falas }. Vence só no fim da rota. */
  function fuga(op) {
    comeca(); const N = NIVEIS[nivel()], c = ctx.jet(), ini = op.inicio || { x: c.x, z: c.z, h: c.h }, rota = preparaRota(op.rota.map(p => ({ ...p, r: p.r || 13 })), ini), falas = criaFalas(op.falas), F = { ...FICHA_LANCHA, max: N.lanchaMax };
    const L = novoBarco(ini.x, ini.z, ini.h); { let d = op.lancha?.atras || 24; for (; d > 8; d -= 2) { const x = ini.x - sin(ini.h) * d, z = ini.z - cos(ini.h) * d; if (malha.livre(x, z)) { L.x = x; L.z = z; break; } } }
    let i = 0, t = 0, imune = 1.5, tonta = 0, solta1 = .7, tPlano = 0, tCorta = 0, meta = null, pts = [], bote = 0, tBote = 5, mem = { v: c.vel }, tOnda = 0; const total = rota[rota.length - 1].s, linha = linhaDe(rota, 'SAÍDA');
    const estado = { fim: null, motivo: null, lancha: L, outro: L, corOutro: VERDE, destinos: () => rota.slice(i, i + 3), batidas: 0, vidas: N.batidas, encostada: 0, dist: 99, cortes: 0, botes: 0, tempo: 0, porque: [], get ponto() { return i; }, bateu: por => machuca(por || 'pancada'), linha, get perto() { return i >= rota.length - 3; }, passo };
    // troncos ao longo da rota, um pouco pra cada lado, nunca colados no começo nem em cima de um ponto da rota
    const troncos = []; for (let n = 0, seg = 0; n < N.troncos * 14 && troncos.length < min(MAXT, N.troncos); n++) { const s = 45 + (seg + rnd()) / N.troncos * (total - 60); let k = rota.findIndex(p => p.s >= s); if (k < 0) k = rota.length - 1; const a = rota[k - 1] || ini, b = rota[k], u = 1 - (b.s - s) / max(1, b.s - (rota[k - 1]?.s || 0)), l = (rnd() * 2 - 1) * 12, x = a.x + (b.x - a.x) * u + b.nx * l, z = a.z + (b.z - a.z) * u + b.nz * l; if (malha.livre(x, z, 0) && troncos.every(q => dist(q, { x, z }) > 12) && dist({ x, z }, ini) > 35) { troncos.push({ x, z, h: rnd() * PI, y: 0, vx: 0, vz: 0, gira: (rnd() - .5) * .16, livre: 0 }); seg++; } }
    estado.troncos = troncos;
    ONDAS.forEach((o, k) => { o.x = -215 + k * 62 + rnd() * 25; o.z = -245 + (rnd() * 2 - 1) * 26; o.forca = 1.25 + rnd() * .45; o.a = 0; }); ondasOn = true;
    function machuca(por) { if (estado.fim || imune > 0) return false; estado.batidas++; estado.porque.push(por); imune = 2; efeito('batida'); const f = N.batidas - estado.batidas; if (f <= 0) acaba(estado, 'perdeu', 'O jet ski não aguentou: ' + N.batidas + ' batidas.'); else aviso('Bateu!', f === 1 ? 'Mais uma e acabou' : 'Aguenta mais ' + f, 1.2); return true; }
    function andaTroncos(dt) {
      m.troncos.visible = true; m.troncos.count = troncos.length;
      troncos.forEach((k, n) => { const q = corrente(k.x, k.z); k.x += (q.fx + k.vx) * dt; k.z += (q.fz + k.vz) * dt; k.vx *= exp(-dt); k.vz *= exp(-dt); k.h += k.gira * dt; k.livre -= dt; const g = altura(k.x, k.z), sx = sin(k.h), sz = cos(k.h);
        for (const o of [c, L]) { const dx = o.x - k.x, dz = o.z - k.z, u = lim(dx * sx + dz * sz, -2.5, 2.5), px = k.x + sx * u, pz = k.z + sz * u, d = hypot(o.x - px, o.z - pz), r = o === c ? 1.15 : 1.7; if (d > r || k.livre > 0 || (o.y || 0) - g > .42) continue; // pulou, passou por cima
          k.livre = .8; const v = abs(o.vel), nx = d > .01 ? (px - o.x) / d : sin(o.h), nz = d > .01 ? (pz - o.z) / d : cos(o.h); k.vx += nx * v * .4; k.vz += nz * v * .4; k.gira += (rnd() - .5) * 2; solta('respingo', px, .4, pz, 12);
          if (o === c) { if (v > 7) { machuca('tronco'); c.vel *= .5; mem.v = c.vel; } else c.vel *= .8; } else o.vel *= .62; }
        O.position.set(k.x, NIVEL + .12 + g + flutua(k.x, k.z), k.z); O.rotation.set(sin(relogio + n) * .06, k.h, sin(relogio * .7 + n) * .25); O.scale.setScalar(1); O.updateMatrix(); m.troncos.setMatrixAt(n, O.matrix); }); m.troncos.instanceMatrix.needsUpdate = true;
    }
    function andaOndas(dt) {
      m.ondas.visible = true; for (const o of ONDAS) { o.x -= VONDA * dt; if (o.x < -240) { o.x = 165; o.z = -245 + (rnd() * 2 - 1) * 26; o.forca = 1.25 + rnd() * .45; } const aberto = malha.livre(o.x, o.z, 0) && malha.livre(o.x, o.z - 9, 1) && malha.livre(o.x, o.z + 9, 1); o.a += (o.forca * rampa(-240, -215, o.x) * rampa(165, 145, o.x) * (aberto ? 1 : 0) - o.a) * suave(dt, 1.3);
        O.position.set(o.x, NIVEL, o.z); O.rotation.set(0, 0, 0); O.scale.set(1, max(.001, o.a), 1); O.updateMatrix(); m.ondas.setMatrixAt(o.i, O.matrix); } m.ondas.instanceMatrix.needsUpdate = true;
      if ((tOnda -= dt) < 0) { tOnda = .12; for (const o of ONDAS) if (o.a > .6 && dist(o, c) < 60) solta('agua', o.x - 1, o.a, o.z + (rnd() * 2 - 1) * 8, 1); }
    }
    // a lancha decide pra onde ir: mira um pouco à frente do jet ou, se chega antes num ponto da rota, corta caminho até lá
    function decide(dt, d) {
      tCorta -= dt; if (meta && (i > meta.k || d < 16 || dist(L, meta.p) < 9)) meta = null;
      if (tCorta <= 0) { tCorta = 1.4; meta = null; if (d > 22) { let s = dist(c, rota[i]); for (let k = i + 1; k <= min(i + N.corta, rota.length - 1); k++) { s += dist(rota[k - 1], rota[k]); const eu = malha.tamanho(L, malha.caminho(L, rota[k], true)) / 25; if (eu < s / max(16, abs(c.vel)) - .2 && eu * 25 < s + d) { meta = { k, p: rota[k] }; estado.cortes++; break; } } } }
      if (meta) return meta.p; const k = lim(d / 26, 0, 1.3) * (bote ? .55 : .8), rv = c.rv ?? c.h, a = { x: c.x + sin(rv) * c.vel * k, z: c.z + cos(rv) * c.vel * k }; return malha.livre(a.x, a.z, 1) ? a : { x: c.x, z: c.z };
    }
    function andaLancha(dt) {
      const d = estado.dist = dist(L, c); if (solta1 > 0) { solta1 -= dt; return; } tonta -= dt; tBote -= dt;
      const alvo = decide(dt, d); if ((tPlano -= dt) <= 0 || pts.length === 0) { tPlano = .3; pts = malha.caminho(L, alvo, true); } else if (pts.length === 1) pts = [alvo];
      const cmd = pilota(L, pts.slice(), { gas: 1, calma: 1.45, reto: malha.reto }); if (d < 12 && !meta && abs(cmd.dif) < .9) cmd.y = max(cmd.y, 1); // de perto não alivia
      if (!bote && tBote <= 0 && d < 11 && tonta <= 0 && L.vel > 8) { bote = 1.1; estado.botes++; aviso('A lancha vai bater!', 'Vira agora', 1); efeito('buzina'); } if (bote) { L.turbo = max(L.turbo, .05); if ((bote -= dt) <= 0) { bote = 0; tBote = N.bote * (.85 + rnd() * .4); } }
      if (tonta > 0) cmd.y = min(cmd.y, -.05); if (d > 7) desatola(L, cmd, dt); andaJet(L, cmd, dt, F, amb); if (L.pousou > .2) L.vel *= .84; espuma(L, dt, 1.6);
      const f = choca(L, c, 2.7, 2.2, 1); if (f > (bote ? 2 : 4)) { if (machuca('lancha')) { solta('faisca', (L.x + c.x) / 2, .7, (L.z + c.z) / 2, 12); solta('respingo', (L.x + c.x) / 2, .5, (L.z + c.z) / 2, 16); } tonta = 1.5; L.vel *= .6; bote = 0; tBote = N.bote; mem.v = c.vel; }
      if (estado.fim) return; estado.encostada = dist(L, c) < 4.2 ? estado.encostada + dt : max(0, estado.encostada - dt * 1.5); if (estado.encostada >= 3) acaba(estado, 'perdeu', 'A lancha encostou e te segurou.');
    }
    function passo(dt) {
      relogio += dt; t += dt; andaOndas(dt); andaTroncos(dt);
      if (!estado.fim) {
        estado.tempo = t; imune -= dt; const p = sentePancada(c, mem, dt); if (p) machuca('margem'); andaLancha(dt);
        for (let k = min(i + 1, rota.length - 1); k >= i; k--) if (passouDe(rota, k, c, linha)) { i = k + 1; efeito('toque'); break; }
        if (!estado.fim && i >= rota.length) acaba(estado, 'venceu');
        if (!estado.fim) { facho(rota[i], estado.dist < 14 ? VIOLETA : AZUL, 1.8); const v = N.batidas - estado.batidas; barra(estado.encostada > .4 ? 'Te encostaram! Sai de perto!' : `Casco ${'●'.repeat(v)}${'○'.repeat(estado.batidas)} · lancha a ${Math.round(estado.dist)} m`, estado.encostada > .4 ? 1 - estado.encostada / 3 : lim(andou(rota, i, c) / total, 0, 1)); falas(dt); }
      } else if (abs(L.vel) > .2) andaJet(L, { x: 0, y: L.vel > 3 ? -.3 : 0 }, dt, F, amb); // eles param de perseguir
      m.lancha.visible = true; poeBarco(m.lancha, L); m.lancha.rotation.z = L.dir * lim(abs(L.vel) / 25, 0, 1) * .22; m.vigia?.animar(dt, { vel: 0, acao: bote ? 'grito' : 'brava' });
    }
    return atual = estado;
  }

  // ---------- resgate ----------
  /** op: { onde: {x,z}, falas, folego: segundos }. Chegar devagar, ficar perto e segurar o botão por 1,2 s. */
  function resgate(op) {
    comeca(); const N = NIVEIS[nivel()], c = ctx.jet(), g = { x: op.onde.x, z: op.onde.z, y: 0, vx: 0, vz: 0, agua: true }, cheio = op.folego || N.folego, falas = criaFalas(op.falas); let ar = cheio, puxa = 0, susto = 0, frase = null, t = 0, hG = 0;
    const gab = ctx.gabriel?.solta(g.x, g.z) || null; if (gab) gab.grupo.visible = true;
    const alto = { x: 0, z: 0, y: 1.3 }, estado = { fim: null, motivo: null, gab, gabriel: g, destinos: () => [g], puxando: 0, pancadas: 0, get folego() { return ar; }, passo }, diz = x => { if (x !== frase) dica(frase = x); };
    function passo(dt) {
      relogio += dt; if (estado.fim) return; t += dt; ar -= dt; susto -= dt;
      const q = corrente(g.x, g.z), leva = 1.1 + .35 * sin(t * .8); g.x += (q.fx + leva + g.vx) * dt; g.z += (q.fz + .35 * sin(t * .5) + g.vz) * dt; g.vx *= exp(-1.6 * dt); g.vz *= exp(-1.6 * dt); colide(g, 1.4); // a correnteza leva ele pro barrento
      const d = dist(c, g), v = abs(c.vel); if (d < 1.9 && d > .01) { const nx = (g.x - c.x) / d, nz = (g.z - c.z) / d; if (v > 6 && susto <= 0) { susto = 1.5; estado.pancadas++; ar -= 4; puxa = 0; g.vx = nx * 11; g.vz = nz * 11; c.vel *= .5; efeito('batida'); solta('respingo', g.x, .3, g.z, 16); aviso('Cuidado com ele!', 'Chega devagar', 1.3); } else { c.x -= nx * (1.9 - d) * .7; c.z -= nz * (1.9 - d) * .7; g.x += nx * (1.9 - d) * .3; g.z += nz * (1.9 - d) * .3; } }
      const perto = d < (puxa > 0 ? 7.5 : 5), calmo = v < 4.5, segura = !!ctx.segurando?.(); if (perto && calmo && segura && susto <= 0) { puxa += dt; c.vel *= exp(-3 * dt); if (d > 2) { g.x += (c.x - g.x) / d * 3.2 * dt; g.z += (c.z - g.z) / d * 3.2 * dt; } } else puxa = max(0, puxa - dt * 2); estado.puxando = puxa / 1.2;
      if (puxa >= 1.2) { acaba(estado, 'venceu'); efeito('moeda'); ctx.gabriel?.volta?.(); estado.gab = null; return; }
      if (ar <= 0) { ar = 0; acaba(estado, 'perdeu', 'O Gabriel ficou sem fôlego.'); return; }
      diz(perto ? calmo ? 'Segura pra puxar o Gabriel' : 'Devagar!' : d < 16 && v > 10 ? 'Freia, ele tá perto' : null); barra(puxa > .05 ? 'Puxando o Gabriel' : `Fôlego do Gabriel · ${Math.round(d)} m`, puxa > .05 ? puxa / 1.2 : ar / cheio); alto.x = g.x; alto.z = g.z; facho(alto, AZUL_GABRIEL, d < 9 ? .4 : 1.2); falas(dt);
      if (gab) { hG += angDif(atan2(c.x - g.x, c.z - g.z), hG) * suave(dt, 4); gab.grupo.position.set(g.x, -1.38 + sin(t * 2.3) * .09 - .16 * (1 - ar / cheio), g.z); gab.grupo.rotation.set(0, hG, 0); gab.animar(dt, { vel: 0, acao: perto ? 'acenar' : 'grito' }); } if (rnd() < dt * 5) solta('agua', g.x + (rnd() - .5), .05, g.z + (rnd() - .5), 1);
    }
    return atual = estado;
  }
  // ---------- GPS ----------
  /** O caminho até o próximo ponto, já desviando de barranco, barco e coluna. pts sai do jet; alvo é o ponto da vez; metros, pela água. */
  const guia = { pts: [], alvo: null, metros: 0, outro: null, corOutro: '' }; let tGuia = 0, primeiro = null, meuFacho = false;
  function apagaGuia() { guia.pts = []; guia.alvo = guia.outro = primeiro = null; tGuia = 0; if (m) m.setas.visible = false; if (meuFacho) { meuFacho = false; m.facho.visible = false; } }
  /** marca: para onde ir fora de corrida e fuga (ou null). Chamar todo quadro na água. */
  function guiar(dt, marca) {
    const vale = atual && !atual.fim, l = vale ? atual.destinos() : marca ? [marca] : null, c = ctx.jet(); if (!m || !l?.length) return apagaGuia();
    if (!vale) { meuFacho = true; facho(marca, AZUL, 1.6); } else meuFacho = false;
    guia.alvo = l[0]; guia.outro = vale ? atual.outro || null : null; guia.corOutro = vale ? atual.corOutro : '';
    if ((tGuia -= dt) <= 0 || primeiro !== l[0]) { tGuia = .4; primeiro = l[0]; const M = api.malha, p = M.caminho(c, l[0]); guia.nAlvo = p.length; for (let k = 1; k < l.length; k++) p.push(...M.caminho(l[k - 1], l[k])); guia.pts = p; }
    while (guia.nAlvo > 1 && dist(c, guia.pts[0]) < 6) { guia.pts.shift(); guia.nAlvo--; }
    let s = 0, a = c; for (let k = 0; k < guia.nAlvo; k++) { s += dist(a, guia.pts[k]); a = guia.pts[k]; } guia.metros = s;
    // setas de 6 em 6 metros, correndo para a frente
    const passo = 6.5; let n = 0, falta = 6 + relogioG % 1 * passo, de = c; relogioG += dt * 1.3;
    for (const b of guia.pts) { const d = dist(de, b), h = atan2(b.x - de.x, b.z - de.z); while (falta < d && n < MAXS) { const x = de.x + sin(h) * falta, z = de.z + cos(h) * falta, w = altura(x, z), u = n / MAXS, some1 = min(1, (n + relogioG % 1) * .8) * (1 - u) ** .7; O.position.set(x, NIVEL + .42 + w, z); O.rotation.set(0, h, 0); O.scale.setScalar(.8 + .3 * u); O.updateMatrix(); m.setas.setMatrixAt(n, O.matrix); m.setas.setColorAt(n, C.set('#1fb4ff').multiplyScalar(.5 + 2.2 * some1)); n++; falta += passo; } falta -= d; if (n >= MAXS) break; de = b; }
    m.setas.visible = n > 0; m.setas.count = n; m.setas.instanceMatrix.needsUpdate = m.setas.instanceColor.needsUpdate = true;
  }
  let relogioG = 0;
  /** Quem fala mexe a boca: o rival e o vigia não são figurantes, já estão em cena. */
  const falou = (quem, s) => { const n = quem === m?.nome ? m.rival : quem === 'Vigia' ? m?.vigia : null; if (n) n.falando = s; return !!n; };
  /** O Boto parado do lado do jet, antes da largada. Devolve o barco dele, ou some com null. */
  let papoB = null; function encosta(op) { if (!op) { papoB = null; if (m && !atual) m.jet.grupo.visible = false; return; } prepara(); papoB = { x: op.x, y: 0, z: op.z, h: op.h, pit: 0, ar: 0, vel: 0 }; m.jet.grupo.visible = true; return m.rival; }
  function andaPapo(dt) { if (!papoB || atual) return; relogio += dt; m.jet.grupo.visible = true; poeBarco(m.jet.grupo, papoB); m.jet.animar(dt, { vel: 0, direcao: 0 }); m.rival?.animar(dt, { vel: 0 }); }
  /** Tela de carregar: mostra tudo de uma vez perto de (x, z) para a placa montar cada material antes do jogo começar. */
  function mostraTudo(x, z, v) { prepara(); O.rotation.set(0, 0, 0); O.scale.setScalar(.3); O.position.set(x, 0, z); O.updateMatrix(); for (const k of [m.boias, m.troncos, m.ondas, m.setas]) { k.visible = v; k.count = v ? 1 : 0; k.setMatrixAt(0, O.matrix); k.instanceMatrix.needsUpdate = true; } for (const k of [m.facho, m.lancha, m.jet.grupo]) { k.visible = v; k.position.set(x, 0, z); } if (!v) esconde(); }
  const api = { mostraTudo, falou, encosta, andaPapo, guia, guiar, apagaGuia, corrente, altura, corrida, fuga, resgate, limpa, prepara, get grupo() { return m?.grupo; }, get malha() { return malha ||= criarMalha(colide); } };
  return api;
}
