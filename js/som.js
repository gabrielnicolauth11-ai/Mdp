// Som 100% sintetizado em WebAudio, tudo original: motor, efeitos, vozes, cidade, trilha por hora do dia e rádio do carro.
import { SR, RECEITAS } from './estrondo.js';
const hz = midi => 440 * 2 ** ((midi - 69) / 12);

// Cada hora: andamento, 4 acordes (baixo + vozes, em MIDI), melodia [compasso, passo de semicolcheia, nota, duração em passos].
const MUSICAS = {
  // perseguição: pedal grave, pulso seco e acorde que nunca resolve
  tensa: { bpm: 138, brilho: 1500, timbre: 'sinte', baixo: [[0, 0, 1], [2, 0, .55], [3, 0, .8], [6, 0, 1], [8, 0, .55], [10, 0, .8], [11, 1, .8], [14, 0, .9]], bumbo: [0, 6, 8, 14], caixa: [4, 12], prato: [0, 2, 3, 6, 8, 10, 11, 14], ritmo: [[0, 7], [0, 11]],
    acordes: [[26, 50, 53, 57], [26, 50, 54, 56], [24, 48, 51, 55], [25, 49, 53, 56]], melodia: [[0, 0, 74, 3], [0, 6, 73, 2], [0, 12, 74, 3], [1, 4, 77, 3], [1, 10, 73, 4], [2, 0, 72, 3], [2, 8, 75, 4], [3, 0, 73, 2], [3, 3, 74, 2], [3, 6, 77, 2], [3, 9, 80, 5]] },
  dia: {
    bpm: 98, brilho: 1900, shaker: 1, acordes: [[38, 57, 61, 64, 66], [35, 57, 62, 64, 66], [40, 55, 59, 62, 66], [33, 55, 59, 61, 66]],
    melodia: [[0, 2, 78, 2], [0, 5, 76, 1], [0, 6, 73, 4], [1, 3, 74, 2], [1, 6, 71, 6], [2, 2, 71, 2], [2, 5, 74, 1], [2, 6, 78, 3], [2, 11, 76, 4], [3, 6, 73, 2], [3, 10, 69, 5]],
  },
  tarde: {
    bpm: 88, brilho: 1500, shaker: .8, acordes: [[41, 57, 60, 64, 67], [38, 57, 60, 65, 67], [43, 58, 62, 65, 69], [36, 58, 62, 64, 69]],
    melodia: [[0, 4, 72, 3], [0, 8, 69, 2], [0, 11, 67, 4], [1, 6, 69, 2], [1, 9, 72, 5], [2, 4, 74, 3], [2, 8, 72, 2], [2, 11, 70, 4], [3, 3, 69, 2], [3, 6, 67, 7]],
  },
  noite: {
    bpm: 74, brilho: 1050, shaker: .5, acordes: [[45, 60, 64, 67, 71], [38, 60, 65, 66, 69], [43, 59, 62, 66, 69], [40, 56, 62, 65, 71]],
    melodia: [[0, 6, 76, 4], [0, 12, 74, 3], [1, 6, 72, 6], [2, 6, 71, 3], [2, 10, 74, 5], [3, 8, 68, 6]],
  },
};
// Estações do rádio. Padrões em 16 passos por compasso: bumbo, caixa, prato e ritmo dos acordes.
export const ESTACOES = [
  { id: 'rio', nome: 'Rio Negro FM', gen: 'bossa' },
  { id: 'forro', nome: 'Forró da Praça', gen: 'forró', bpm: 108, brilho: 2400, timbre: 'sanfona', baixo: [[0, 0, 1], [6, 7, .8], [8, 0, .9], [14, 7, .7]], bumbo: [0, 6, 8, 14], caixa: [4, 12], prato: [0, 2, 4, 6, 8, 10, 12, 14], ritmo: [[2, 6, 10, 14], [2, 6, 10, 13]],
    acordes: [[45, 57, 60, 64], [38, 57, 62, 65], [43, 59, 62, 67], [40, 56, 59, 64]], melodia: [[0, 0, 76, 2], [0, 2, 77, 1], [0, 3, 76, 1], [0, 4, 72, 2], [0, 8, 69, 3], [0, 12, 72, 2], [1, 0, 74, 2], [1, 3, 77, 2], [1, 6, 74, 2], [1, 10, 69, 4], [2, 0, 71, 2], [2, 3, 74, 1], [2, 4, 79, 3], [2, 8, 77, 2], [2, 12, 74, 2], [3, 0, 76, 3], [3, 4, 71, 2], [3, 8, 68, 5]] },
  { id: 'orla', nome: 'Batida da Orla', gen: 'eletrônica', bpm: 124, brilho: 3200, timbre: 'sinte', baixo: [[2, 0, 1], [6, 0, 1], [10, 0, 1], [13, 12, .7], [14, 0, 1]], bumbo: [0, 4, 8, 12], caixa: [4, 12], prato: [2, 6, 10, 14], ritmo: [[0, 3, 6, 11], [0, 3, 6, 10, 14]],
    acordes: [[41, 60, 65, 68], [44, 60, 63, 68], [39, 58, 63, 67], [36, 58, 60, 64]], melodia: [[0, 0, 80, 2], [0, 3, 77, 2], [0, 6, 80, 1], [0, 8, 84, 3], [0, 12, 82, 2], [1, 0, 80, 3], [1, 6, 75, 3], [1, 11, 77, 3], [2, 0, 79, 2], [2, 3, 75, 2], [2, 8, 82, 4], [3, 0, 79, 2], [3, 4, 76, 2], [3, 8, 72, 6]] },
  { id: 'lofi', nome: 'Soneca no Filme', gen: 'lo-fi', bpm: 72, brilho: 900, timbre: 'piano', baixo: [[0, 0, 1], [7, 7, .5], [10, 0, .8]], bumbo: [0, 7, 10], caixa: [4, 12], prato: [0, 2, 4, 6, 8, 10, 12, 14], suingue: .28, chuva: 1, ritmo: [[0, 10], [0, 7]],
    acordes: [[38, 60, 65, 69, 72], [43, 59, 65, 69, 74], [36, 59, 64, 67, 71], [45, 60, 64, 67, 73]], melodia: [[0, 4, 76, 4], [0, 10, 74, 3], [1, 3, 72, 3], [1, 8, 69, 6], [2, 4, 71, 3], [2, 8, 74, 5], [3, 6, 73, 3], [3, 10, 69, 5]] },
  { id: 'bolt', nome: 'Rádio Bolt', gen: 'só late', bpm: 100, brilho: 1800, timbre: 'latido', baixo: [[0, 0, 1], [3, 0, .7], [8, 5, 1], [11, 7, .7]], bumbo: [0, 8, 11], caixa: [4, 12], prato: [2, 6, 10, 14], ritmo: [[2, 10], [2, 7, 10]],
    acordes: [[36, 60, 64, 67], [41, 60, 65, 69], [43, 59, 62, 67], [36, 60, 64, 67]], melodia: [[0, 0, 67, 1], [0, 2, 67, 1], [0, 4, 69, 1], [0, 6, 67, 2], [1, 0, 72, 1], [1, 4, 71, 2], [2, 0, 67, 1], [2, 2, 67, 1], [2, 4, 69, 1], [2, 6, 67, 2], [3, 0, 74, 1], [3, 4, 72, 3]] },
];
const POR_ID = Object.fromEntries(ESTACOES.map(e => [e.id, e]));
const VOLUMES = { geral: .9, musica: .8, efeitos: .9, motor: .7, cidade: .7, vozes: .7 };
const BAIXO = [[0, 0, .9], [6, 7, .55], [8, 7, .8], [14, 0, .55]];                      // [passo, intervalo, força]
const LEVADA = [[0, 3, 6, 10, 13], [2, 5, 8, 12]];                                     // violão em dois compassos
const TAMBORIM = [[0, 3, 6, 8, 11, 14], [2, 4, 7, 10, 12, 15]];
const MARCHAS = [0, 5, 10, 15.5, 21, 34];                                              // m/s em que troca

// Trilha gravada (composta em ferramentas/trilha.js): [duração do laço em s, 0 = toca uma vez; volume]. O arquivo tem 0,2 s de sobra antes, para o laço não ter emenda.
const FAIXAS = { tarde: [21.82, .8], corrida: [24, .62], suspense: [24, .85], tensa: [24, .66], ceu: [0, 1], resgate: [19.2, .72], final: [32, .95], manha: [32, .95], cacada: [27.43, .66], heroi: [44.8, .78], vilao: [32, .85], furia: [40, .85] };
/** Leva um botão do som até o alvo aos poucos. Antes isso era agendado no relógio do áudio, e os pedidos iam se amontoando a partida inteira. */
const suaves = new WeakMap(); function leva(p, alvo, agora, tc) { const u = suaves.get(p) ?? agora - .016; suaves.set(p, agora); const d = alvo - p.value; if (Math.abs(d) < 1e-5) return; p.value += d * (1 - Math.exp(-Math.min(.2, Math.max(0, agora - u)) / tc)); }

export function criarSom() {
  const vol = { ...VOLUMES }; try { const v = JSON.parse(localStorage.getItem('mdp2-som')) || {}; for (const k in vol) if (Number.isFinite(v[k])) vol[k] = Math.max(0, Math.min(1, v[k])); } catch { /* sem armazenamento */ }
  let ctx = null, canal = {}, amb = null, calado = null, estacao = null, noCarro = false, cenario = { rio: 0, praca: 0, noite: 0, dia: 0 }, proxBicho = 0, derrapa = 0, saida, fx, buzMus, ruido, motorNos = null, sirNos = null;
  let mutado = false, hora = null, tocando = null, relogio = 0, querSirene = false;
  let proximo = 0, passo = 0, ultMotor = 0, ultAjuste = 0, ultVel = 0, marcha = 0, trocaAte = 0;
  const ultimo = {};

  /** Nenhuma falha de áudio pode derrubar o jogo. */
  const seguro = f => (...a) => { if (!ctx) return; try { f(...a); } catch (e) { console.warn('som:', e.message); } };
  const ganho = (v, destino) => { const g = ctx.createGain(); g.gain.value = v; g.connect(destino); return g; };
  const filtro = (tipo, freq, q, destino) => { const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q; f.connect(destino); return f; };

  /** Nota com ataque curto e queda exponencial. op: {tipo, ate (Hz final), ataque, destino} */
  function nota(freq, t, dur, vol, op = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(), a = op.ataque || .006;
    o.type = op.tipo || 'triangle'; o.frequency.setValueAtTime(freq, t); if (op.ate) o.frequency.exponentialRampToValueAtTime(op.ate, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(dur, a + .02));
    o.connect(g).connect(op.destino || fx); o.start(t); o.stop(t + dur + .06); o.onended = () => g.disconnect();
  }
  function chiado(t, dur, vol, tipo, freq, q, destino = fx) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = ruido; f.type = tipo; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(destino); s.start(t, Math.random() * .8, dur + .03); s.onended = () => g.disconnect();
  }

  // ---------- montagem ----------
  function monta() {
    const limitador = ctx.createDynamicsCompressor();
    limitador.threshold.value = -9; limitador.knee.value = 4; limitador.ratio.value = 16; limitador.attack.value = .003; limitador.release.value = .18;
    limitador.connect(ctx.destination);
    saida = ganho(mutado ? 0 : vol.geral, limitador); for (const k of ['musica', 'efeitos', 'motor', 'cidade', 'vozes']) canal[k] = ganho(vol[k], saida); fx = ganho(.95, canal.efeitos); buzMus = ganho(0, canal.musica);
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    const g = ganho(0, canal.motor), corte = filtro('lowpass', 300, 2.5, g);
    const serra = ctx.createOscillator(), grave = ctx.createOscillator(), vento = ctx.createBufferSource(), gVento = ganho(0, canal.motor);
    serra.type = 'sawtooth'; grave.type = 'square'; serra.connect(ganho(.5, corte)); grave.connect(ganho(.35, corte));
    vento.buffer = ruido; vento.loop = true; vento.connect(filtro('bandpass', 620, .5, gVento)); [serra, grave, vento].forEach(n => n.start());
    // carro elétrico: duas senoides finas batendo e um inversor agudo que sobe com a velocidade
    const ge = ganho(0, canal.motor), ce = filtro('lowpass', 2600, .7, ge), e1 = ctx.createOscillator(), e2 = ctx.createOscillator(), e3 = ctx.createOscillator(), agudo = ganho(.12, ce);
    e1.type = 'sine'; e2.type = 'sine'; e3.type = 'triangle'; e1.connect(ganho(.6, ce)); e2.connect(ganho(.45, ce)); e3.connect(agudo); [e1, e2, e3].forEach(n => n.start());
    motorNos = { g, corte, serra, grave, gVento, ge, e1, e2, e3, agudo };

    const gs = ganho(0, canal.efeitos), so = ctx.createOscillator(), lfo = ctx.createOscillator(), treme = ctx.createOscillator();
    // sirene de viatura de verdade: sobe rápido, desce devagar, duas viaturas quase juntas, com corneta metálica e eco de rua
    const uivo = ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0]), new Float32Array([0, 1, -.28, .10])), so2 = ctx.createOscillator(), lfo2 = ctx.createOscillator(), boca = filtro('bandpass', 1050, .9, gs), eco = ctx.createDelay(.6), gEco = ganho(.28, gs); eco.delayTime.value = .27; eco.connect(filtro('lowpass', 900, .6, gEco));
    so.type = 'square'; so.frequency.value = 860; lfo.setPeriodicWave(uivo); lfo.frequency.value = .24; lfo.connect(ganho(330, so.frequency));
    so2.type = 'square'; so2.frequency.value = 820; lfo2.setPeriodicWave(uivo); lfo2.frequency.value = .205; lfo2.connect(ganho(300, so2.frequency)); const g2 = ganho(.38, boca); so2.connect(g2); so2.connect(eco); so2.start(); lfo2.start();
    treme.frequency.value = 5.3; treme.connect(ganho(3, so.frequency)); so.connect(ganho(.62, boca)); so.connect(eco); [so, lfo, treme].forEach(n => n.start()); sirNos = { g: gs };
    // cidade: rio, rumor de rua, pneu cantando e chiado de chuva da rádio lo-fi
    const laco = (tipo, f, q, dest) => { const n = ctx.createBufferSource(), g = ganho(0, dest); n.buffer = ruido; n.loop = true; n.playbackRate.value = .5 + Math.random() * .3; n.connect(filtro(tipo, f, q, g)); n.start(0, Math.random()); return g; };
    amb = { rio: laco('lowpass', 520, .4, canal.cidade), rua: laco('lowpass', 170, .6, canal.cidade), folhas: laco('bandpass', 2600, .5, canal.cidade), pneu: laco('bandpass', 1450, 5, canal.efeitos), chuva: laco('highpass', 5200, .3, canal.musica) };
    const onda = ctx.createOscillator(); onda.frequency.value = .13; onda.connect(ganho(.035, amb.rio.gain)); onda.start();
  }

  // ---------- trilha gravada ----------
  const prontas = {}; let faixa = null, querFaixa = null, abafa = 1;
  async function busca(n) { if (prontas[n]) return prontas[n]; return prontas[n] = (async () => { const b = await (await fetch(new URL('../som/' + n + '.mp3', import.meta.url))).arrayBuffer(); return new Promise((ok, erro) => { const p = ctx.decodeAudioData(b, ok, erro); p?.catch?.(erro); }); })().catch(e => { delete prontas[n]; console.warn('trilha:', n, e.message); return null; }); }
  function calaFaixa(tempo = .5) { if (!faixa) return; const f = faixa, t = ctx.currentTime; faixa = null; try { f.g.gain.cancelScheduledValues(t); f.g.gain.setValueAtTime(f.g.gain.value, t); f.g.gain.linearRampToValueAtTime(0, t + tempo); f.s.stop(t + tempo + .05); } catch { /* já parou */ } }
  async function tocaFaixa(n) {
    querFaixa = n; if (!ctx) return; if (faixa?.n === n) return; const t0 = ctx.currentTime, b = n && await busca(n); if (querFaixa !== n || faixa?.n === n) return; calaFaixa(n === 'ceu' ? .25 : .7); if (!b) return;
    const [dur, v] = FAIXAS[n], s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = b; let de = dur ? .2 : 0; if (dur) { s.loop = true; s.loopStart = .2; s.loopEnd = .2 + dur; } else de = Math.min(3, t - t0); // se demorou a abrir, entra já no ponto da cena
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (n === 'ceu' || n === 'tensa' || n === 'corrida' ? .06 : .8)); s.connect(g).connect(canal.musica); s.start(t, de); s.onended = () => g.disconnect(); faixa = { n, s, g };
  }
  // ---------- música ----------
  function agenda(m, n, t, p16) {
    const comp = Math.floor(n / 16) % 4, volta = Math.floor(n / 64), s = n % 16, [raiz, ...vozes] = m.acordes[comp];
    for (const [q, iv, f] of BAIXO) if (q === s) nota(hz(raiz + iv), t, p16 * 3.2, .3 * f, { tipo: 'triangle', destino: buzMus, ataque: .012 });
    if (LEVADA[comp % 2].includes(s)) vozes.forEach((v, i) => nota(hz(v), t + i * .007, p16 * (s === 0 ? 5 : 3), .062, { tipo: 'triangle', destino: buzMus.corte }));
    // chocalho, surdo e tamborim
    chiado(t, .045, (s % 4 === 0 ? .05 : s % 4 === 3 ? .04 : .022) * m.shaker, 'highpass', 6500, .5, buzMus);
    if (s === 8) nota(92, t, .3, .34, { tipo: 'sine', ate: 52, destino: buzMus }); else if (s === 0) nota(80, t, .13, .15, { tipo: 'sine', ate: 58, destino: buzMus });
    if (volta % 2 && TAMBORIM[comp % 2].includes(s)) nota(880, t, .04, .03 * m.shaker, { tipo: 'square', ate: 640, destino: buzMus });
    if (volta % 4 !== 3) for (const [c, q, v, d] of m.melodia) if (c === comp && q === s) nota(hz(v - (volta % 4 === 2 ? 12 : 0)), t, p16 * d + .15, .085, { tipo: 'sine', destino: buzMus, ataque: .02 });
  }
  // ---------- rádio ----------
  function timbra(m, f, t, d, forca, dest) {
    if (m.timbre === 'sanfona') { nota(f, t, d, .05 * forca, { tipo: 'sawtooth', destino: dest, ataque: .025 }); nota(f * 1.006, t, d, .04 * forca, { tipo: 'square', destino: dest, ataque: .03 }); }
    else if (m.timbre === 'sinte') { nota(f, t, d, .05 * forca, { tipo: 'sawtooth', destino: dest }); nota(f * 1.01, t, d, .04 * forca, { tipo: 'sawtooth', destino: dest }); }
    else if (m.timbre === 'latido') { nota(f * .8, t, Math.min(d, .16), .13 * forca, { tipo: 'sawtooth', ate: f * 1.15, destino: dest, ataque: .012 }); chiado(t, .05, .05 * forca, 'bandpass', 1300, 1.5, dest); }
    else { nota(f, t, d + .5, .09 * forca, { tipo: 'sine', destino: dest }); nota(f * 2, t, d * .6, .02 * forca, { tipo: 'triangle', destino: dest }); }
  }
  function agendaRadio(m, n, t, p16) {
    const comp = Math.floor(n / 16) % 4, volta = Math.floor(n / 64), s = n % 16, [raiz, ...vozes] = m.acordes[comp], f = buzMus.corte, vira = volta % 4 === 3 && comp === 3;
    for (const [q, iv, k] of m.baixo) if (q === s) nota(hz(raiz + iv), t, p16 * 2.4, .34 * k, { tipo: m.timbre === 'sinte' ? 'square' : 'triangle', destino: m.timbre === 'sinte' ? f : buzMus, ataque: .01 });
    if (m.bumbo.includes(s)) nota(125, t, .24, .5, { tipo: 'sine', ate: 44, destino: buzMus });
    if (m.caixa.includes(s) || (vira && s > 11)) { chiado(t, .13, .16, 'bandpass', 1900, .8, buzMus); nota(210, t, .08, .1, { tipo: 'triangle', ate: 150, destino: buzMus }); }
    if (m.prato.includes(s)) chiado(t, s % 4 === 2 ? .09 : .035, .05, 'highpass', 7200, .5, buzMus);
    if (m.ritmo[comp % 2].includes(s)) vozes.forEach((v, i) => timbra(m, hz(v), t + i * .006, p16 * (m.timbre === 'piano' ? 6 : 1.7), .55, f));
    if (volta % 4 !== 2) for (const [c, q, v, d] of m.melodia) if (c === comp && q === s) timbra(m, hz(v), t, p16 * d, 1.05, f);
  }
  /** Bichos e rio: sorteia um som de vez em quando, conforme a hora e o lugar. */
  function cidade(agora) {
    const c = cenario, ativo = performance.now() - ultMotor < 600 ? 1 : .25, g = (n, v, k = .5) => leva(amb[n].gain, v * ativo, agora, k);
    g('rio', .30 * c.rio); g('rua', .22 * (1 - c.rio * .5)); g('folhas', .035 * c.praca + .012); leva(amb.chuva.gain, noCarro && POR_ID[estacao]?.chuva ? .022 : 0, agora, .4);
    leva(amb.pneu.gain, ativo === 1 ? derrapa * .16 : 0, agora, .05);
    if (agora < proxBicho || ativo < 1) return; const t = agora + .02, d = canal.cidade;
    if (c.noite) { // grilos e sapos perto do rio
      if (c.rio > .4 && Math.random() < .4) for (const a of [0, .22]) nota(190 + Math.random() * 30, t + a, .12, .10 * c.rio, { tipo: 'square', ate: 120, destino: filtro('lowpass', 700, 2, d) });
      else { const f = 4100 + Math.random() * 500, v = .018 + .022 * c.praca; for (let i = 0; i < 4; i++) nota(f, t + i * .055, .04, v, { tipo: 'sine', destino: d }); }
      proxBicho = agora + .5 + Math.random() * 1.6;
    } else { const f = 2300 + Math.random() * 1400, v = .025 + .035 * c.praca, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) nota(f * (1 + .12 * (i % 2)), t + i * .13, .09, v, { tipo: 'sine', ate: f * (1.25 - .3 * (i % 2)), destino: d }); proxBicho = agora + 1.6 + Math.random() * 4; }
  }
  function bate() { // roda a cada 40 ms e agenda 180 ms à frente
    if (!ctx || ctx.state !== 'running') return; const agora = ctx.currentTime, radio = noCarro && estacao && estacao !== 'rio' ? estacao : null, quer = FAIXAS[hora] && !radio ? null : noCarro && !estacao ? null : radio || hora;
    cidade(agora);
    if (quer !== tocando) { // troca de hora: some, troca e volta
      buzMus.gain.cancelScheduledValues(agora); buzMus.gain.setTargetAtTime(0, agora, .12);
      if (!tocando || agora > proximo + .4) {
        tocando = quer; passo = 0; proximo = agora + .1;
        if (tocando) { buzMus.corte?.disconnect(); buzMus.corte = filtro('lowpass', (POR_ID[tocando] || MUSICAS[tocando]).brilho, .6, buzMus); buzMus.gain.setTargetAtTime(noCarro ? .5 : .3, agora, .3); }
      }
    }
    if (tocando && quer === tocando) {
      const daRadio = POR_ID[tocando], m = daRadio || MUSICAS[tocando], p16 = 15 / m.bpm; if (proximo < agora - .1) proximo = agora + .05; // voltou de uma aba parada
      while (proximo < agora + .18) { (m.bumbo ? agendaRadio : agenda)(m, passo, proximo + (passo % 2 ? p16 * (m.suingue || .1) : 0), p16); passo++; proximo += p16; }
    }
    // O jogo chama motor() a cada quadro; se parou de chamar, está pausado e a sirene se cala.
    const pausado = performance.now() - ultMotor > 600;
    leva(sirNos.g.gain, querSirene && !pausado ? .046 : 0, agora, .12);
    if (pausado) { leva(motorNos.g.gain, 0, agora, .08); leva(motorNos.ge.gain, 0, agora, .08); leva(motorNos.gVento.gain, 0, agora, .08); if (fios) for (const f of [fios.arco, fios.vento, fios.maq]) leva(f.g.gain, 0, agora, .06); }
  }

  // ---------- raio, eletricidade e máquina: calculados uma vez, amostra por amostra, porque oscilador não faz estrondo ----------
  const feitos = {}; let fios = null;
  const guardaSom = (n, l) => { const b = ctx.createBuffer(l.length, l[0].length, SR); l.forEach((x, i) => b.copyToChannel(x, i)); feitos[n] = b; };
  function prepara() {
    const aqui = () => { const l = Object.keys(RECEITAS).filter(n => !feitos[n]); const um = () => { const n = l.shift(); if (!n) return ligaFios(); try { guardaSom(n, RECEITAS[n]()); } catch (e) { console.warn('som:', e.message); } setTimeout(um, 60); }; setTimeout(um, 120); }; // plano B: na linha principal, aos pedaços
    try { const w = new Worker(new URL('./estrondo.js', import.meta.url), { type: 'module' }); let foi = false; const desiste = () => { if (foi) return; foi = true; w.terminate(); aqui(); }; w.onerror = e => { e.preventDefault?.(); desiste(); }; w.onmessage = ({ data }) => { if (foi) return; if (data) return guardaSom(...data); foi = true; w.terminate(); ligaFios(); }; setTimeout(desiste, 15000); } catch { aqui(); }
  }
  function ligaFios() { const laco = (b, dest) => { const s = ctx.createBufferSource(), g = ganho(0, dest); s.buffer = b; s.loop = true; s.connect(g); s.start(0, Math.random()); return { s, g }; }; const v = ctx.createBufferSource(), gv = ganho(0, canal.efeitos), fv = filtro('bandpass', 900, .7, gv); v.buffer = ruido; v.loop = true; v.connect(fv); v.start(); fios = { arco: laco(feitos.lArco, canal.efeitos), maq: laco(feitos.lMaq, canal.efeitos), nev: feitos.lNev && laco(feitos.lNev, canal.efeitos), vento: { s: v, g: gv, f: fv } }; }
  function toca(b, t, v, op = {}) { const s = ctx.createBufferSource(), g = ganho(v, op.destino || fx); s.buffer = b; s.playbackRate.value = op.tom || 1; s.connect(op.corte ? filtro('lowpass', op.corte, .5, g) : g); s.start(t); s.onended = () => g.disconnect(); }
  /** A música abaixa um instante para o estrondo passar. */
  function abre(t, k = .3, volta = .7) { const p = canal.musica.gain; p.cancelScheduledValues(t); p.setTargetAtTime(vol.musica * k, t, .015); p.setTargetAtTime(vol.musica, t + volta, .55); }

  /** O eco da trilha, para o efeito soar no mesmo lugar que ela. Nasce no primeiro uso. */
  let salaNo = null; function sala() { if (salaNo) return salaNo; const n = ctx.sampleRate * 2.2 | 0, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let p = 0; for (let i = 0; i < n; i++) { p += (Math.random() * 2 - 1 - p) * (.55 - .4 * i / n); d[i] = p * (1 - i / n) ** 2.6; } } const v = ctx.createConvolver(); v.buffer = b; v.connect(ganho(.9, canal.efeitos)); return salaNo = v; }
  // ---------- efeitos ----------
  const EFEITOS = {
    toque(t) { nota(620, t, .07, .16, { tipo: 'sine', ate: 880 }); },
    moeda(t) { nota(hz(83), t, .1, .2, { tipo: 'triangle' }); nota(hz(90), t + .075, .32, .22, { tipo: 'triangle' }); nota(hz(102), t + .075, .2, .05, { tipo: 'sine' }); },
    batida(t) { nota(140, t, .28, .75, { tipo: 'sine', ate: 38 }); chiado(t, .22, .55, 'lowpass', 1300, .8); chiado(t + .05, .35, .13, 'bandpass', 3400, 5); nota(410, t + .03, .2, .07, { tipo: 'square', ate: 330 }); },
    buzina(t) { const f = filtro('lowpass', 1700, 1, fx); for (const [a, d] of [[0, .13], [.18, .3]]) for (const h of [415, 523]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = h; g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(.16, t + a + .015); g.gain.setValueAtTime(.16, t + a + d); g.gain.linearRampToValueAtTime(0, t + a + d + .05); o.connect(g).connect(f); o.start(t + a); o.stop(t + a + d + .08); } },
    latido(t) { // velhinho e rouco: dois latidos curtos
      const f = filtro('bandpass', 950, 1.1, fx);
      for (const [a, k] of [[0, 1], [.21, .9]]) { nota(330 * k, t + a, .13, .75, { tipo: 'sawtooth', ate: 610 * k, ataque: .012, destino: f }); nota(600 * k, t + a + .05, .1, .5, { tipo: 'square', ate: 260 * k, destino: f }); chiado(t + a, .11, .4, 'bandpass', 1300, 1.2); }
    },
    risada(t) { // "ha ha ha" descendo, por dois formantes
      const a = filtro('bandpass', 850, 5, fx), b = filtro('bandpass', 1450, 6, fx), base = 270 + Math.random() * 60, n = 4 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) { const q = t + i * .135, f = base * (1.12 - i * .055); for (const d of [a, b]) nota(f * 1.12, q, .1, .6, { tipo: 'sawtooth', ate: f * .85, ataque: .018, destino: d }); chiado(q, .035, .07, 'bandpass', 1900, 1); }
    },
    passo(t) { chiado(t, .05, .10 + Math.random() * .05, 'bandpass', 700 + Math.random() * 500, 1.2); nota(95 + Math.random() * 25, t, .05, .12, { tipo: 'sine', ate: 60 }); },
    pulo(t) { nota(230, t, .16, .22, { tipo: 'sine', ate: 520 }); },
    pouso(t) { nota(110, t, .16, .5, { tipo: 'sine', ate: 45 }); chiado(t, .12, .22, 'lowpass', 700, .8); },
    lento(t) { nota(150, t, .9, .4, { tipo: 'sine', ate: 34 }); chiado(t, .7, .16, 'lowpass', 520, .8); },
    turbo(t) { chiado(t, .55, .28, 'bandpass', 1500, .8); nota(140, t, .5, .16, { tipo: 'sawtooth', ate: 420, destino: filtro('lowpass', 1300, 2, fx) }); },
    drift(t) { chiado(t, .3, .25, 'bandpass', 1500, 5); },
    porta(t) { chiado(t, .06, .25, 'bandpass', 900, 1.5); nota(120, t + .05, .14, .5, { tipo: 'sine', ate: 52 }); chiado(t + .05, .09, .3, 'lowpass', 700, 1); },
    sintonia(t) { chiado(t, .28, .16, 'bandpass', 2400, 2); nota(900, t, .26, .05, { tipo: 'sine', ate: 2600 }); },
    salvo(t) { nota(hz(79), t, .09, .1, { tipo: 'sine' }); nota(hz(86), t + .08, .2, .1, { tipo: 'sine' }); },
    // camarim e garagem
    clique(t) { nota(1500, t, .03, .12, { tipo: 'square', ate: 900 }); nota(2300, t + .05, .04, .08, { tipo: 'sine' }); },
    tesoura(t) { for (const a of [0, .13, .24]) { chiado(t + a, .045, .3, 'bandpass', 5200, 3); chiado(t + a + .05, .025, .35, 'highpass', 7000, 1); nota(3100, t + a + .05, .05, .03, { tipo: 'triangle' }); } },
    tecido(t) { chiado(t, .16, .22, 'bandpass', 1500, .8); chiado(t + .13, .2, .2, 'bandpass', 2600, .9); nota(700, t + .3, .09, .12, { tipo: 'sine', ate: 1050 }); },
    spray(t) { for (const a of [0, .09]) nota(1900 - a * 3000, t + a, .03, .08, { tipo: 'square' }); chiado(t + .18, .42, .24, 'highpass', 4200, .7); },
    catraca(t) { for (let i = 0; i < 9; i++) { chiado(t + i * .034, .02, .4, 'bandpass', 2700 + i * 90, 4); nota(190 + i * 9, t + i * .034, .03, .14, { tipo: 'square' }); } nota(1250, t + .34, .18, .1, { tipo: 'triangle' }); },
    ronco(t) { const f = filtro('lowpass', 620, 2, fx); nota(48, t, .3, .5, { tipo: 'sawtooth', ate: 132, ataque: .03, destino: f }); nota(136, t + .27, .65, .5, { tipo: 'sawtooth', ate: 44, ataque: .02, destino: f }); chiado(t + .1, .4, .12, 'lowpass', 500, 1); },
    eletrico(t) { if (feitos.arco) toca(feitos.arco, t, .55, { tom: .85 + Math.random() * .4 }); else chiado(t, .5, .3, 'highpass', 3000, .8); },
    surpresa(t) { [72, 76, 79, 84, 88].forEach((n, i) => nota(hz(n), t + i * .06, .22, .16, { tipo: 'triangle' })); chiado(t + .28, .35, .1, 'highpass', 6000, .6); },
    trovao(t) { const b = feitos['t' + (Math.random() * 3 | 0)] || feitos.t0; if (b) { toca(b, t, 1.25, { tom: .8 + Math.random() * .16, corte: 5200 }); toca(b, t, .35, { tom: .8, destino: sala() }); abre(t, .62, .5); return; } chiado(t, .5, .5, 'lowpass', 900, .5); for (const [a, v] of [[.12, .5], [.6, .34], [1.15, .22]]) { chiado(t + a, .8, v, 'lowpass', 190, .7); nota(58, t + a, .9, v * .8, { tipo: 'sine', ate: 28 }); } },
    /** O raio que cai EM CIMA dele: estalo branco, duas camadas de pancada, o chão tremendo e a música sumindo. */
    raioPerto(t) { const b = feitos.perto || feitos.t0; if (!b) return chiado(t, .9, 1, 'lowpass', 900, .5); toca(b, t, 2.3); toca(b, t + .035, 1.5, { tom: .52 }); toca(feitos.t0 || b, t + .5, 1.2, { tom: .7, corte: 900 }); chiado(t, .05, 1.1, 'highpass', 2600, .5); nota(150, t, .5, 1, { tipo: 'triangle', ate: 48 }); nota(74, t, 1.7, 1, { tipo: 'sine', ate: 26 }); abre(t, .0, 4.6); },
    /** O raio da Marina: grave e soprado, sem estalo nenhum. */
    raioDela(t) { const b = feitos.dela; if (b) { toca(b, t, 1.35, { tom: .94 + Math.random() * .12 }); toca(b, t + .03, .4, { tom: .7, destino: sala() }); abre(t, .5, .7); return; } chiado(t, 1.2, .5, 'lowpass', 300, .7); nota(90, t, 1.4, .8, { tipo: 'sine', ate: 30 }); },
    /** A névoa dela acordando: um sopro que cresce. */
    nevoa(t) { const g = ganho(0, fx), f = filtro('bandpass', 260, .9, g), s = ctx.createBufferSource(); s.buffer = ruido; s.loop = true; s.connect(f); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55, t + .32); g.gain.exponentialRampToValueAtTime(.001, t + 1.5); f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(760, t + .4); f.frequency.exponentialRampToValueAtTime(180, t + 1.5); s.start(t); s.stop(t + 1.6); nota(73.42, t, 1.3, .22, { tipo: 'sine', ate: 55, ataque: .2 }); },
    /** Ouvido zunindo depois da pancada. */
    zumbido(t) { nota(3520, t, 4.2, .055, { tipo: 'sine', ate: 3460, ataque: .25 }); nota(4630, t, 3.2, .022, { tipo: 'sine', ate: 4600, ataque: .4 }); chiado(t, 2.6, .10, 'lowpass', 240, .6); },
    // ---- cena do céu: tudo aqui está em Ré, no mesmo eco da trilha, e cai em cima das pancadas dela ----
    /** Raio dentro da música: mais grave e redondo, com um Ré embaixo. A trilha abaixa só um pouco. */
    raioCena(t) { const b = feitos['t' + (Math.random() * 3 | 0)] || feitos.t0; if (!b) return; toca(b, t, .72, { tom: .74 + Math.random() * .05, corte: 2600 }); toca(b, t + .02, .42, { tom: .6, corte: 1500, destino: sala() }); nota(73.42, t, 1.9, .34, { tipo: 'sine', ate: 36.71 }); abre(t, .8, .35); },
    /** O céu trincando: vidro em Ré menor por cima da pancada da trilha. */
    trinca(t) { for (const [n, a, v] of [[86, 0, .075], [93, .045, .06], [89, .10, .05], [98, .17, .035], [101, .27, .025]]) nota(hz(n), t + a, .9 - a, v, { tipo: 'triangle', destino: sala() }); for (const a of [0, .05, .13, .24]) chiado(t + a, .05, .20, 'highpass', 4200, .8); chiado(t + .02, 1.6, .07, 'bandpass', 587, 2.5, sala()); },
    /** O feixe verde: Ré grave que vai abrindo, sem escorregar de nota, e some no silêncio que a trilha faz antes da pancada. */
    feixe(t) { const g = ganho(0, fx), f = filtro('lowpass', 160, 1.2, g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.30, t + 2.6); g.gain.linearRampToValueAtTime(.42, t + 5.2); g.gain.linearRampToValueAtTime(.0001, t + 5.85); f.frequency.setValueAtTime(160, t); f.frequency.exponentialRampToValueAtTime(1500, t + 5.4); const l = []; for (const [q, v] of [[36.71, .5], [73.42, .5], [73.75, .4], [110, .28], [146.83, .16]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.connect(ganho(v, f)); o.start(t); o.stop(t + 5.95); l.push(o); } l[0].onended = () => g.disconnect(); },
    trovaoLonge(t) { const b = feitos.t1 || feitos.t0; if (b) toca(b, t + .35 + Math.random() * .3, .8, { tom: .62 + Math.random() * .14, corte: 620 }); },
    passoNeve(t) { for (const a of [0, .045]) chiado(t + a, .07, .15 + Math.random() * .06, 'bandpass', (a ? 1500 : 2300) + Math.random() * 700, .9); nota(88, t, .06, .10, { tipo: 'sine', ate: 55 }); },
    bateporta(t) { for (const a of [0, .19, .38]) { nota(210, t + a, .10, .7, { tipo: 'sine', ate: 92 }); chiado(t + a, .05, .5, 'lowpass', 1400, 1); nota(430, t + a, .05, .16, { tipo: 'triangle', ate: 260 }); } },
    metal(t) { for (const [f, v] of [[311, .22], [523, .18], [787, .14], [1190, .08]]) nota(f, t, 1.3, v, { tipo: 'triangle', ate: f * .82, ataque: .05 }); chiado(t, 1.0, .22, 'bandpass', 1900, 6); nota(70, t + .1, .8, .5, { tipo: 'sine', ate: 36 }); },
    vidro(t) { chiado(t, .10, .5, 'highpass', 4200, .8); for (let i = 0; i < 14; i++) nota(2300 + Math.random() * 3600, t + .03 + Math.random() * .5, .09 + Math.random() * .14, .05, { tipo: 'triangle' }); },
    radio(t) { chiado(t, .09, .22, 'bandpass', 2700, 1.4); nota(1180, t + .07, .05, .10, { tipo: 'square' }); chiado(t + .12, .35, .05, 'bandpass', 1900, 2); },
    estalo(t) { nota(40, t, .9, .9, { tipo: 'sine', ate: 24 }); for (const a of [.0, .05, .09, .17, .24, .38]) { chiado(t + a, .06, .5, 'highpass', 3800, .8); nota(2600 - a * 3000, t + a, .16, .12, { tipo: 'triangle', ate: 900 }); } chiado(t + .1, 2.2, .3, 'bandpass', 420, .7); },
    ondao(t) { chiado(t, 3.4, .7, 'lowpass', 900, .6); chiado(t + .1, 2.6, .5, 'bandpass', 480, .7); nota(52, t, 2.2, .9, { tipo: 'sine', ate: 22 }); },
    mergulho(t) { chiado(t, .5, .6, 'lowpass', 1200, .7); chiado(t + .12, 1.1, .4, 'bandpass', 700, 1.2); for (let i = 0; i < 7; i++) nota(300 + Math.random() * 500, t + .3 + i * .11, .09, .08, { tipo: 'sine', ate: 900 + Math.random() * 500 }); },
    dardo(t) { nota(1500, t, .07, .16, { tipo: 'sawtooth', ate: 420 }); chiado(t, .05, .18, 'bandpass', 3200, 2); },
    tinido(t) { nota(2600, t, .22, .14, { tipo: 'triangle', ate: 1900 }); nota(3900, t, .12, .07, { tipo: 'sine' }); chiado(t, .06, .2, 'highpass', 5000, 1); },
    choque(t) { for (const a of [0, .05, .11]) nota(180 + a * 900, t + a, .05, .3, { tipo: 'square', ate: 90 }); chiado(t, .2, .35, 'bandpass', 2400, 3); },
    vento(t) { chiado(t, .8, .30, 'bandpass', 620, .9); chiado(t + .1, .7, .16, 'bandpass', 1500, 1.4); },
    rajada(t) { chiado(t, .9, .75, 'lowpass', 1100, .7); chiado(t + .02, .5, .35, 'bandpass', 2300, 1); nota(90, t, .5, .6, { tipo: 'sine', ate: 30 }); },
    chuva(t) { chiado(t, 2.6, .34, 'highpass', 3800, .4); chiado(t + .05, 2.2, .2, 'bandpass', 1400, .6); nota(420, t, .25, .12, { tipo: 'sine', ate: 150 }); },
    brilho(t) { [76, 83, 88, 95].forEach((n, i) => nota(hz(n), t + i * .09, .9, .1, { tipo: 'sine' })); },
    apaga(t) { nota(170, t, .5, .4, { tipo: 'sawtooth', ate: 40, destino: filtro('lowpass', 500, 2, fx) }); chiado(t, .07, .35, 'bandpass', 1600, 2); },
    vitoria(t) { [67, 71, 74, 79, 78, 79].forEach((n, i) => { const q = t + [0, .11, .22, .33, .52, .63][i], d = i === 5 ? .9 : .2; nota(hz(n), q, d, .22, { tipo: 'triangle' }); nota(hz(n - 12), q, d, .07, { tipo: 'square' }); }); [55, 59, 62, 66].forEach(n => nota(hz(n), t + .63, 1.1, .1, { tipo: 'triangle' })); },
    falha(t) { const f = filtro('lowpass', 900, 3, fx); [[58, .24], [57, .24], [56, .24], [55, .85]].forEach(([n, d], i) => nota(hz(n), t + i * .27, d, .4, { tipo: 'sawtooth', ate: hz(n - (i === 3 ? 3 : .4)), ataque: .03, destino: f })); },
  };

  const retoma = () => { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume().catch(() => {}); };
  for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, retoma, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) retoma(); else if (ctx) setTimeout(() => document.hidden && ctx.state === 'running' && ctx.suspend().catch(() => {}), 200); });

  /** No iPhone, WebAudio obedece à chave de silencioso; um áudio mudo em laço põe a página no modo "tocador", como um app de música. */
  function destravaIphone() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* iOS antigo */ }
    if (calado || !/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
    const n = 8000, b = new Uint8Array(44 + n), d = new DataView(b.buffer), tx = (o, x) => [...x].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
    tx(0, 'RIFF'); d.setUint32(4, 36 + n, true); tx(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); tx(36, 'data'); d.setUint32(40, n, true); b.fill(128, 44);
    let bin = ''; b.forEach(v => { bin += String.fromCharCode(v); }); calado = new Audio('data:audio/wav;base64,' + btoa(bin)); calado.loop = true; calado.setAttribute('playsinline', ''); calado.play().catch(() => { calado = null; });
    document.addEventListener('visibilitychange', () => { if (!calado) return; if (document.hidden) calado.pause(); else calado.play().catch(() => {}); });
  }

  return {
    estacoes: ESTACOES,
    volumes: () => ({ ...vol }),
    volume(k, v) { vol[k] = Math.max(0, Math.min(1, v)); try { localStorage.setItem('mdp2-som', JSON.stringify(vol)); } catch { /* sem armazenamento */ } if (ctx) (k === 'geral' ? saida : canal[k]).gain.setTargetAtTime(k === 'geral' && mutado ? 0 : vol[k], ctx.currentTime, .04); },
    /** Rádio do carro: id da estação ou null (desligado). */
    radio(id) { estacao = POR_ID[id] ? id : null; },
    /** Onde a jogadora está: { rio, praca } de 0 a 1, noite, noCarro, derrapa 0..1 */
    lugar(l) { if (l.noCarro !== noCarro) { noCarro = l.noCarro; tocando = null; if (ctx) { buzMus.gain.cancelScheduledValues(ctx.currentTime); buzMus.gain.setTargetAtTime(0, ctx.currentTime, .05); proximo = ctx.currentTime - 1; } } derrapa = l.derrapa || 0; cenario = l; },
    /** Voz de boneco: sílabas inventadas no tom de cada um, no ritmo da frase. */
    voz: seguro((quem, texto) => {
      if (quem === 'bolt') return; const t0 = ctx.currentTime + .03, [base, f1, f2] = { ela: [228, 760, 1750], ele: [122, 540, 1250] }[quem] || (quem === 'Boto' ? [176, 900, 2100] : quem === 'Vigia' ? [92, 480, 1050] : [150 + (quem.length * 37) % 90, 620, 1400 + (quem.length * 91) % 500]);
      const a = filtro('bandpass', f1, 4, canal.vozes), b = filtro('bandpass', f2, 6, canal.vozes), n = Math.max(2, Math.min(13, Math.round(texto.length / 5.5))), sobe = /\?/.test(texto) ? .3 : -.12, forte = /!/.test(texto) ? 1.25 : 1;
      let t = t0; for (let i = 0; i < n; i++) { const c = texto.charCodeAt((i * 5) % texto.length) || 97, d = .075 + (c % 5) * .012, f = base * (1 + ((c % 7) - 3) * .028 + sobe * (i / n) ** 3), v = .34 * forte; a.frequency.setValueAtTime(f1 * (.75 + (c % 6) * .11), t); b.frequency.setValueAtTime(f2 * (.8 + (c % 4) * .13), t); for (const x of [a, b]) nota(f, t, d, v, { tipo: 'sawtooth', ate: f * .94, ataque: .016, destino: x }); t += d + .035 + (c % 9 === 0 ? .09 : 0); }
      setTimeout(() => { a.disconnect(); b.disconnect(); }, (t - t0) * 1000 + 600);
    }),
    iniciar() {
      destravaIphone(); if (ctx) return retoma();
      const Classe = window.AudioContext || window.webkitAudioContext; if (!Classe) return;
      try { ctx = new Classe({ latencyHint: 'interactive' }); monta(); prepara(); if (querFaixa) { const n = querFaixa; querFaixa = null; tocaFaixa(n); } relogio = setInterval(seguro(bate), 40); retoma(); }
      catch (e) { console.warn('Sem som:', e.message); clearInterval(relogio); ctx = null; }
    },
    /** vel em m/s; chamado a cada quadro. op: { tom, eletrico } */
    motor: seguro((vel, ligado, op = {}) => {
      const t = ctx.currentTime, v = Math.abs(vel); ultMotor = performance.now(); if (t === ultAjuste) return; ultAjuste = t;
      if (v > MARCHAS[marcha + 1] && marcha < MARCHAS.length - 2) { marcha++; trocaAte = t + .16; } else if (marcha > 0 && v < MARCHAS[marcha] - 1.4) marcha--;
      const de = marcha ? MARCHAS[marcha] * .55 : 0, giro = Math.min(1, Math.max(0, (v - de) / (MARCHAS[marcha + 1] - de))), trocando = t < trocaAte;
      const f = (42 + giro * 78 + marcha * 5) * (op.tom || 1), m = motorNos, el = ligado && op.eletrico, forca = Math.max(-1, Math.min(1, (v - ultVel) * 4)); ultVel = v;
      const fe = 92 + v * 13.5; leva(m.e1.frequency, fe, t, .07); leva(m.e2.frequency, fe * 1.5 + 1.7, t, .07); leva(m.e3.frequency, fe * 4.02, t, .05); leva(m.agudo.gain, .05 + .12 * Math.abs(forca), t, .1);
      leva(m.ge.gain, el ? .035 + Math.min(.085, v * .005) + Math.max(0, forca) * .03 : 0, t, .1);
      leva(m.serra.frequency, f * (trocando ? .8 : 1), t, .05); leva(m.grave.frequency, f * .5 * (trocando ? .8 : 1), t, .05);
      leva(m.corte.frequency, 230 + giro * 750 + v * 14, t, .07);
      leva(m.g.gain, ligado && !op.eletrico ? (trocando ? .045 : .1 + giro * .07) : 0, t, .06); leva(m.gVento.gain, ligado ? Math.min(.05, v * v * .00008) : 0, t, .15);
    }),
    sirene(v) { querSirene = !!v; },
    /** O que soa enquanto dura: vento e estalo da corrida, a carga da Marina, a máquina. Tudo de 0 a 1, chamado a cada quadro. */
    fios: seguro(o => { if (!fios) return; const t = ctx.currentTime, k = o.lenta ? .5 : 1; leva(fios.arco.g.gain, Math.min(.34, .13 * o.corrida), t, .08); leva(fios.arco.s.playbackRate, k, t, .1); if (fios.nev) { leva(fios.nev.g.gain, .75 * o.carga, t, .12); leva(fios.nev.s.playbackRate, k * (.85 + o.carga * .6), t, .1); } leva(fios.vento.g.gain, .20 * o.corrida, t, .12); leva(fios.vento.f.frequency, 900 * k + 500 * o.corrida, t, .15); leva(fios.maq.g.gain, .42 * o.maquina, t, .15); leva(fios.maq.s.playbackRate, k, t, .1); }),
    efeito: seguro(nome => { const t = ctx.currentTime, f = EFEITOS[nome]; if (!f || mutado || ctx.state === 'closed' || t - (ultimo[nome] ?? -1) < (nome === 'risada' ? .5 : .045)) return; ultimo[nome] = t; f(t + .005); }),
    musica(h) { hora = MUSICAS[h] || FAIXAS[h] ? h : null; tocaFaixa(FAIXAS[h] ? h : null); },
    /** Já deixa na memória as próximas músicas, uma de cada vez. */
    async aquece(l) { for (const n in prontas) if (!l.includes(n) && n !== faixa?.n && n !== querFaixa) delete prontas[n]; /* cada faixa aberta ocupa uns 9 MB: só ficam as desta missão */ for (const n of l) if (ctx) await busca(n); },
    mudo(v) { mutado = !!v; if (ctx) try { saida.gain.cancelScheduledValues(ctx.currentTime); saida.gain.setTargetAtTime(mutado ? 0 : vol.geral, ctx.currentTime, .05); } catch { /* contexto fechado */ } },
  };
}
