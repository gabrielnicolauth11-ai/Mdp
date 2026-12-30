// Mapa da cidade: dados puros, compartilhados por gráfico, física e minimapa. Metros, Y para cima.
// Rio ao norte (z < AGUA_Z). Avenida da orla em z = -120.
export const VIAS_X = [-160, -80, 0, 80, 160];   // ruas que correm em Z
export const VIAS_Z = [-120, -40, 40, 120];      // ruas que correm em X
export const LARG = 14, CALC = 4;                // largura da pista e da calçada
export const AGUA_Z = -146, AREIA_Z = -133;      // areia vai de AREIA_Z até AGUA_Z
export const LIM = { x0: -172, x1: 172, z0: -145, z1: 132 }; // até onde o jogador anda

// x,z = ponto de parada na rua; predio = tipo em PREDIOS
import { MAXIMO } from './aparelho.js';
export const LUGARES = {
  casa:        { nome: 'Casa da Pitomba', x: -120, z: 115 },
  restaurante: { nome: 'Restaurante',     x: 40,   z: -115 },
  cinema:      { nome: 'Cinema',          x: -40,  z: 35 },
  praca:       { nome: 'Praça do Bolt',   x: 40,   z: 35 },
  acai:        { nome: 'Açaí da esquina', x: 120,  z: 35 },
  mirante:     { nome: 'Mirante do rio',  x: -120, z: -125 },
  ponte:       { nome: 'Pé da ponte',     x: 150,  z: -125 },
  oficina:     { nome: 'Oficina',         x: 120,  z: 115 },
  teatro:      { nome: 'Teatro Amazonas', x: 120,  z: -115 },
  shopping:    { nome: 'Shopping',        x: -120, z: 35 },
  pontanegra:  { nome: 'Ponta Negra',     x: 40,   z: -125 },
  pier:        { nome: 'Píer do jet ski', x: -56,  z: -125 },
  // na água: só de jet ski
  encontro:    { nome: 'Encontro das Águas', x: 190, z: -262 },
  flutuante:   { nome: 'Flutuante',       x: -170, z: -235 },
};

let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const CORES = ['#e9d8c0', '#d98f6c', '#c9d3d6', '#e8b86a', '#a9b8a0', '#d7a3a0', '#8fa6b8', '#f0ece2'];
export const PREDIOS = [];  // {tipo,x,z,w,d,h,cor,frente:+1 olha para +z | -1 para -z}
export const PRACA = { x: 40, z: 0, w: 58, d: 58 };
// quadras inteiras com um prédio só (sem lotes comuns)
const INTEIRA = { '120,-80': ['teatro', -1, 38, 42, 15], '-120,0': ['shopping', 1, 52, 46, 13] };
const ESPECIAL = { '-120,80': ['casa', 1, 24, 8], '40,-80': ['restaurante', -1, 34, 9], '-40,0': ['cinema', 1, 42, 15], '120,0': ['acai', 1, 26, 6], '120,80': ['oficina', 1, 32, 7] };
for (const bx of [-120, -40, 40, 120]) for (const bz of [-80, 0, 80]) {
  if (bx === PRACA.x && bz === PRACA.z) continue;
  const q = INTEIRA[bx + ',' + bz]; if (q) { PREDIOS.push({ tipo: q[0], x: bx, z: bz, w: q[2], d: q[3], h: q[4], cor: '#fff', frente: q[1] }); continue; }
  const e = ESPECIAL[bx + ',' + bz];
  if (e) PREDIOS.push({ tipo: e[0], x: bx, z: bz + e[1] * 17, w: e[2], d: 20, h: e[3], cor: '#fff', frente: e[1] });
  for (const ix of [-14.5, 14.5]) for (const iz of [-14.5, 14.5]) {
    if (e && Math.sign(iz) === e[1]) continue;
    const h = rnd() < .25 ? 34 + rnd() * 22 : 10 + rnd() * 16;
    PREDIOS.push({ tipo: 'predio', x: bx + ix, z: bz + iz, w: 21 + rnd() * 5, d: 21 + rnd() * 5, h, cor: CORES[Math.floor(rnd() * CORES.length)], frente: Math.sign(iz) });
  }
}
// Fundo (fora do limite, só visual)
export const FUNDO = [];
for (let x = -230; x <= 230; x += 27) FUNDO.push({ tipo: 'predio', x, z: 158 + rnd() * 20, w: 22, d: 20, h: 14 + rnd() * 45, cor: CORES[Math.floor(rnd() * 8)], frente: -1 });
for (let z = -100; z <= 130; z += 27) for (const l of [-1, 1]) FUNDO.push({ tipo: 'predio', x: l * (195 + rnd() * 15), z, w: 20, d: 22, h: 14 + rnd() * 40, cor: CORES[Math.floor(rnd() * 8)], frente: 1 });
// Postes e palmeiras: [x,z]. Finos, sem colisão.
export const POSTES = [], PALMEIRAS = [], ARVORES = [];
for (let x = -150; x <= 150; x += 30) { PALMEIRAS.push([x + 8, -130.5]); POSTES.push([x - 6, -128.6]); for (const z of [-40, 40, 120]) if (VIAS_X.every(v => Math.abs(v - x) > 11)) POSTES.push([x, z - 8.4]); }
for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; ARVORES.push([PRACA.x + Math.cos(a) * 23, PRACA.z + Math.sin(a) * 23]); }
// Colisores AABB
export const COLISORES = PREDIOS.map(p => ({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2 }));
// Obstáculos menores
for (const [x, z, r] of [[-136, -137.5, 1.8], [-64, -137.5, 1.8], [14, -137.5, 1.8], [92, -137.5, 1.8], [40, 0, 3.6]]) COLISORES.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, baixo: true });
// Rampas de salto no meio da pista: sobe no sentido de h (0 = +z, PI/2 = +x). comp x larg x alt
export const RAMPAS = [[-40, -120, 1.5708], [100, 40, -1.5708], [-80, 82, 3.1416], [80, -82, 0], [130, 120, 1.5708], [-130, -40, -1.5708]].map(([x, z, h]) => ({ x, z, h, comp: 7, larg: 5, alt: 1.7 }));
export const RAMPAS_AGUA = [[-110, -190, 1.5708], [60, -215, 1.5708], [10, -250, -1.5708]].map(([x, z, h]) => ({ x, z, h, comp: 8, larg: 12, alt: 1.6 }));
// Rio navegável de jet ski
export const LIM_AGUA = { x0: -300, x1: 300, z0: -330, z1: -150 };
// {x0,x1,z0,z1} do que se bate de jet ski. Os números acompanham js/grafico/natureza.js (ponte, barcos) e marcos.js (o resto).
export const COLISORES_AGUA = [
  [-57.9, -54.1, -150, -146], [-63.4, -48.6, -156.4, -149.8],                 // píer: passarela e plataforma
  [34.4, 59.6, -165, -146], [24, 36, -158, -146], [58, 70, -158, -146],       // Ponta Negra: palco e arquibancadas
  [-180.2, -157.5, -255, -243],                                               // flutuante (com a canoa)
  [183, 197, -289.2, -284.8],                                                 // placa do Encontro das Águas
  // barcos ancorados [x, z, giro, escala]: caixa do casco girado, com folga para o balanço
  ...[[-100, -228, 1.2, 1.15], [20, -184, -1.9, 1], [-230, -250, 1.7, 1.3], [95, -300, 1.5, 1.35], [-150, -172, 1.45, .55], [70, -178, -1.7, .5]].map(([x, z, r, e]) => {
    const s = Math.abs(Math.sin(r)), c = Math.abs(Math.cos(r)), w = (10 * s + 2.7 * c) * e + 1.2, d = (10 * c + 2.7 * s) * e + .6; return [x - w, x + w, z - d, z + d]; }),
  // ponte: pares de colunas a cada 48 m e a base da torre, ao longo da reta (210,-116) -> (-185,-600)
  ...[48.06, 96.11, 144.17, 240.28].flatMap(s => [-4.5, 4.5].map(l => { const x = 210 - .6323 * s - .7748 * l, z = -116 - .7748 * s + .6323 * l; return [x - 1.4, x + 1.4, z - 1.4, z + 1.4]; })),
  ...[-13.6, -6.8, 0, 6.8, 13.6].map(l => { const x = 83.5 - .7748 * l, z = -271 + .6323 * l; return [x - 6.4, x + 6.4, z - 7, z + 7]; }),
].map(([x0, x1, z0, z1]) => ({ x0, x1, z0, z1 }));

// Carros velhos no meio-fio (modo Máximo): meio em cima da calçada, longe das missões, das rampas e das esquinas. Viram obstáculo baixo.
export const ESTACIONADOS = [];
if (MAXIMO) { const livre = (x, z) => Object.values(LUGARES).every(l => Math.hypot(l.x - x, l.z - z) > 19) && RAMPAS.every(r => Math.hypot(r.x - x, r.z - z) > 17);
  for (const vx of [-160, -80, 0, 80, 160]) for (const bz of [-80, 0, 80]) for (const l of [-1, 1]) for (const d of [-20, -13, 9, 17]) { const x = vx + l * 7.05, z = bz + d; if (Math.abs(x) < 165 && rnd() < .62 && livre(x, z)) ESTACIONADOS.push({ x, z, h: l > 0 ? Math.PI : 0 }); }
  for (const vz of [-40, 40]) for (const bx of [-120, -40, 40, 120]) for (const l of [-1, 1]) for (const d of [-19, -11, 10, 18]) { const x = bx + d, z = vz + l * 7.05; if (rnd() < .55 && livre(x, z)) ESTACIONADOS.push({ x, z, h: l > 0 ? Math.PI / 2 : -Math.PI / 2 }); }
  for (const c of ESTACIONADOS) { const em = Math.abs(Math.sin(c.h)) > .5, a = em ? 2.05 : .85, b = em ? .85 : 2.05; COLISORES.push({ x0: c.x - a, x1: c.x + a, z0: c.z - b, z1: c.z + b, baixo: true }); } }
