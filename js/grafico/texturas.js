// Todas as texturas são desenhadas em canvas na hora: cor, relevo (vira normal map) e ORM (R janela, G rugosidade, B metal).
import * as THREE from 'three';
import { sorteio } from './util.js';
import { MAXIMO } from '../aparelho.js';

const rnd = sorteio(4242);
const tela = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const telas = [];
/** Manda tudo pra placa de vídeo e joga fora as cópias da memória (o iPhone tem pouca e fecha a página). */
export function liberaTelas(renderer) { for (const t of telas.splice(0)) { renderer.initTexture(t); t.image.width = t.image.height = 1; } }
export function textura(c, { cor = true, rep = true, ani = MAXIMO ? 16 : 4 } = {}) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ani; telas.push(t); return t;
}

// Ruído fbm que emenda nas bordas. R, G e B são campos diferentes.
function campo(n, freq, oit) {
  const f = new Float32Array(n * n); let amp = .5, tot = 0;
  for (let o = 0; o < oit; o++, freq *= 2, amp *= .5) {
    const g = new Float32Array(freq * freq).map(rnd); tot += amp;
    for (let y = 0; y < n; y++) {
      const fy = y / n * freq, iy = fy | 0; let ty = fy - iy; ty = ty * ty * (3 - 2 * ty); const l0 = iy % freq * freq, l1 = (iy + 1) % freq * freq;
      for (let x = 0; x < n; x++) {
        const fx = x / n * freq, ix = fx | 0; let tx = fx - ix; tx = tx * tx * (3 - 2 * tx); const a = ix % freq, b = (ix + 1) % freq;
        f[y * n + x] += amp * ((g[l0 + a] * (1 - tx) + g[l0 + b] * tx) * (1 - ty) + (g[l1 + a] * (1 - tx) + g[l1 + b] * tx) * ty);
      }
    }
  }
  return f.map(q => q / tot);
}
const campoA = campo(256, 4, 6), campoB = campo(256, 4, 5), campoC = campo(256, 32, 3);
export function ruido() {
  const d = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < 65536; i++) { d[i * 4] = campoA[i] * 255; d[i * 4 + 1] = campoB[i] * 255; d[i * 4 + 2] = campoC[i] * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 256, 256); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// Ruído de gradiente que emenda (hash inteiro e contas do FastNoise Lite, de Jordan Peck, licença MIT: aviso em LICENCAS.txt), com fBm e o domínio torcido.
const GX = new Float32Array(256), GY = new Float32Array(256); for (let i = 0; i < 256; i++) { GX[i] = Math.cos(i / 128 * Math.PI); GY[i] = Math.sin(i / 128 * Math.PI); }
const sorte = (x, y, s) => { let h = Math.imul(s ^ Math.imul(x, 501125321) ^ Math.imul(y, 1136930381), 0x27d4eb2d); h ^= h >> 15; return h & 255; };
function grad2(x, y, per, s) {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), x0 = ((xi % per) + per) % per, y0 = ((yi % per) + per) % per, x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
  const p = sorte(x0, y0, s), q = sorte(x1, y0, s), r = sorte(x0, y1, s), t = sorte(x1, y1, s), A = GX[p] * a + GY[p] * b, B = GX[q] * (a - 1) + GY[q] * b, C = GX[r] * a + GY[r] * (b - 1), D = GX[t] * (a - 1) + GY[t] * (b - 1);
  const c = A + (B - A) * u; return c + (C + (D - C) * u - c) * v;
}
/** fBm de n x n entre 0 e 1, torcido por outro ruído mais lento. */
function torcido(n, freq, oit, torce, s) {
  const f = new Float32Array(n * n); let mi = 9, ma = -9;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, wx = grad2(u * 3, v * 3, 3, s + 11) * torce, wy = grad2(u * 3, v * 3, 3, s + 12) * torce; let t = 0, a = 1, q = freq; for (let o = 0; o < oit; o++) { t += a * grad2((u + wx) * q, (v + wy) * q, q, s + o); a *= .5; q *= 2; } f[y * n + x] = t; if (t < mi) mi = t; if (t > ma) ma = t; }
  for (let i = 0; i < f.length; i++) f[i] = (f[i] - mi) / (ma - mi); return f;
}
/** Neve pronta: RG inclinação, B altura, A manchas. Uma leitura no jogo faz o serviço de cinco. */
export function neveT() {
  const n = 256, h = torcido(n, 6, 5, .07, 71), m = torcido(n, 3, 4, .10, 83), d = new Uint8Array(n * n * 4), g = v => Math.max(0, Math.min(255, 127.5 + v * 127.5));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, X = y * n, a = X + (x + n - 1) % n, b = X + (x + 1) % n, c = ((y + n - 1) % n) * n + x, e = ((y + 1) % n) * n + x; d[i * 4] = g((h[a] - h[b]) * 5.5); d[i * 4 + 1] = g((h[c] - h[e]) * 5.5); d[i * 4 + 2] = h[i] * 255; d[i * 4 + 3] = m[i] * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Canvas cinza de granulação para sujar as superfícies
function sujeira(f, a, b) { const c = tela(256), x = c.getContext('2d'), im = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = (a + (b - a) * f[i]) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return c; }
const SUJO = sujeira(torcido(256, 4, 5, .12, 29), .5, 1.22), GRAO = sujeira(campoC, .5, 1.3);

export function normalDe(c, forca = 2, vao = null) { // vao: canvas de cor que recebe a sombra dos vãos e o gasto das quinas, tirados da mesma altura
  const n = c.width, m = c.height, vc = vao && tela(n, m), vx = vc && vc.getContext('2d'), vi = vc && vx.createImageData(n, m), s = c.getContext('2d').getImageData(0, 0, n, m).data, o = tela(n, m), x = o.getContext('2d'), im = x.createImageData(n, m), d = im.data;
  for (let y = 0; y < m; y++) { const ya = ((y + m - 1) % m) * n, yb = ((y + 1) % m) * n;
    for (let i = 0; i < n; i++) { const xa = (i + n - 1) % n, xb = (i + 1) % n, l = y * n;
      const nx = (s[(l + xa) * 4] - s[(l + xb) * 4]) / 255 * forca, ny = (s[(yb + i) * 4] - s[(ya + i) * 4]) / 255 * forca, k = 1 / Math.sqrt(nx * nx + ny * ny + 1), j = (l + i) * 4;
      d[j] = (nx * k * .5 + .5) * 255; d[j + 1] = (ny * k * .5 + .5) * 255; d[j + 2] = (k * .5 + .5) * 255; d[j + 3] = 255;
      if (vi) { const q = (o2, r2) => s[(((y + r2 + m) % m) * n + (i + o2 + n) % n) * 4], f = ((q(-3, 0) + q(3, 0) + q(0, -3) + q(0, 3)) * .15 + (q(-7, -7) + q(7, -7) + q(-7, 7) + q(7, 7)) * .1 - s[j]) / 255, e = f > 0 ? Math.max(.5, 1 - f * 1.5) : Math.min(1, .97 - f * .3); vi.data[j] = e * 252; vi.data[j + 1] = e * 250; vi.data[j + 2] = 255 * Math.min(1, e + .05); vi.data[j + 3] = 255; } } }
  if (vi) { vx.putImageData(vi, 0, 0); const z = vao.getContext('2d'); z.save(); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'multiply'; z.drawImage(vc, 0, 0, vao.width, vao.height); z.restore(); }
  x.putImageData(im, 0, 0); return o;
}

// Folha: pinta cor + relevo + ORM juntos. Coordenadas em 0..1024.
class Folha {
  constructor(w = 1024, h = 1024, meia = .5) {
    this.w = w; this.h = h; this.c = tela(w, h); this.a = tela(w * meia, h * meia); this.o = tela(w * meia, h * meia);
    [this.xc, this.xa, this.xo] = [this.c, this.a, this.o].map(q => q.getContext('2d', { willReadFrequently: q === this.a })); this.xa.scale(meia, meia); this.xo.scale(meia, meia);
  }
  ret(x, y, w, h, { cor, alt, rug, met = 0, jan = 0 }) {
    if (cor) { this.xc.fillStyle = cor; this.xc.fillRect(x, y, w, h); }
    if (alt !== undefined) { const v = alt * 255 | 0; this.xa.fillStyle = `rgb(${v},${v},${v})`; this.xa.fillRect(x, y, w, h); }
    if (rug !== undefined) { this.xo.fillStyle = `rgb(${jan * 255 | 0},${rug * 255 | 0},${met * 255 | 0})`; this.xo.fillRect(x, y, w, h); }
  }
  grad(x, y, w, h, c0, c1, horiz) { const g = this.xc.createLinearGradient(x, y, horiz ? x + w : x, horiz ? y : y + h); g.addColorStop(0, c0); g.addColorStop(1, c1); this.xc.fillStyle = g; this.xc.fillRect(x, y, w, h); }
  suja(ctx, img, modo, alfa, esc = 1) { ctx.save(); ctx.globalCompositeOperation = modo; ctx.globalAlpha = alfa; const p = ctx.createPattern(img, 'repeat'); p.setTransform(new DOMMatrix().scale(esc)); ctx.fillStyle = p; ctx.fillRect(0, 0, this.w, this.h); ctx.restore(); }
  mapas(forca = 2) { const relevo = normalDe(this.a, forca, this.c); return { map: textura(this.c), normalMap: textura(relevo, { cor: false }), roughnessMap: textura(this.o, { cor: false }) }; }
}

function vidro(f, x, y, w, h, tom = 0) {
  f.ret(x, y, w, h, { cor: '#1c2f3a', alt: .25, rug: .1, met: .75, jan: 1 });
  f.grad(x, y, w, h, ['#6f97a8', '#54808f', '#7d9ca6'][tom % 3], ['#2a4552', '#1d3a46', '#33505c'][tom % 3]);
  if (rnd() < .6) { f.xc.globalAlpha = .35; const l = w * (.2 + rnd() * .25); f.ret(x, y, l, h, { cor: '#e9dcc4' }); f.ret(x + w - l, y, l, h, { cor: '#e9dcc4' }); f.xc.globalAlpha = 1; }
}

// 4 estilos de fachada, ladrilho de 4 vãos x 4 andares
export function fachadas() {
  const C = 256, out = [];
  { // 0: residencial de reboco com esquadria branca
    const f = new Folha(); f.ret(0, 0, 1024, 1024, { cor: '#f4f0e8', alt: .55, rug: .88 });
    f.suja(f.xc, SUJO, 'multiply', .55, 4); f.suja(f.xa, GRAO, 'multiply', .16);
    for (let r = 0; r < 4; r++) { f.ret(0, r * C, 1024, 14, { cor: '#fffaf0', alt: .85, rug: .8 }); f.ret(0, r * C + 14, 1024, 10, { cor: '#b9b2a6' });
      for (let k = 0; k < 4; k++) { const x = k * C, y = r * C, porta = k % 2 === 1, w = porta ? 150 : 128, h = porta ? 206 : 132, X = x + (C - w) / 2, Y = y + 46;
        f.ret(X - 12, Y - 12, w + 24, h + 20, { cor: '#fdf9f0', alt: .8, rug: .7 }); f.ret(X - 4, Y - 4, w + 8, h + 8, { cor: '#6b6459', alt: .3 });
        vidro(f, X, Y, w, h, k + r); f.ret(X + w / 2 - 4, Y, 8, h, { cor: '#f7f3ea', alt: .6, rug: .5 }); f.ret(X, Y + h * .34, w, 6, { cor: '#f7f3ea', alt: .6, rug: .5 });
        if (!porta) { f.ret(X - 20, Y + h + 6, w + 40, 12, { cor: '#fffaf0', alt: .95, rug: .8 }); f.grad(X - 10, Y + h + 18, w + 20, 60, 'rgba(70,60,48,.38)', 'rgba(70,60,48,0)');
          if (rnd() < .6) for (const s of [X - 50, X + w + 14]) { f.ret(s, Y - 6, 36, h + 10, { cor: '#c9c4b8', alt: .75, rug: .7 }); for (let q = 0; q < 12; q++) f.ret(s + 4, Y + q * h / 12, 28, 4, { cor: '#8f897c', alt: .45 }); } }
      } }
    out.push(f.mapas(3));
  }
  { // 1: torre de vidro
    const f = new Folha(); f.ret(0, 0, 1024, 1024, { cor: '#dfe6e6', alt: .6, rug: .4, met: .3 });
    for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) { const x = k * 128, y = r * C; f.ret(x + 5, y + 40, 118, 210, { cor: '#234', alt: .4, rug: .06, met: .9, jan: 1 });
      const t = rnd() * 26 | 0; f.grad(x + 5, y + 40, 118, 210, `rgb(${120 + t},${168 + t},${180 + t})`, `rgb(${58 + t},${104 + t},${120 + t})`); if (rnd() < .35) { f.xc.globalAlpha = .3; f.ret(x + 5, y + 40, 118, 60 + rnd() * 90, { cor: '#f4ead6' }); f.xc.globalAlpha = 1; }
      f.ret(x, y, 5, C, { cor: '#eef2f1', alt: .95, rug: .3, met: .7 }); f.ret(x, y + 6, 128, 26, { cor: '#c4cfd0', alt: .7, rug: .45, met: .3 }); f.ret(x, y + 34, 128, 6, { cor: '#64757a', alt: .1 }); }
    f.suja(f.xc, SUJO, 'multiply', .22, 6); out.push(f.mapas(3));
  }
  { // 2: tijolinho com janela em arco
    const f = new Folha(); f.ret(0, 0, 1024, 1024, { cor: '#cdbfae', alt: .35, rug: .95 });
    for (let y = 0; y < 64; y++) for (let x = -1; x < 26; x++) { const l = 78 + rnd() * 16; f.ret(x * 40 + (y % 2) * 20, y * 16, 37, 13, { cor: `hsl(${20 + rnd() * 10},${30 + rnd() * 18}%,${l}%)`, alt: .55 + rnd() * .12, rug: .85 }); }
    for (let r = 0; r < 4; r++) { f.ret(0, r * C, 1024, 20, { cor: '#fbf4e6', alt: .9, rug: .75 });
      for (let k = 0; k < 4; k++) { const X = k * C + 66, Y = r * C + 74, w = 124, h = 138; for (const [ctx, c] of [[f.xc, '#fbf4e6'], [f.xa, 'rgb(225,225,225)']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X + w / 2, Y, w / 2 + 14, Math.PI, 0); ctx.fill(); ctx.fillRect(X - 14, Y, w + 28, h + 10); }
        for (const [ctx, c] of [[f.xc, '#39535f'], [f.xa, 'rgb(60,60,60)'], [f.xo, 'rgb(255,26,190)']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X + w / 2, Y, w / 2, Math.PI, 0); ctx.fill(); }
        vidro(f, X, Y, w, h, r + k); f.ret(X + w / 2 - 4, Y - 60, 8, h + 60, { cor: '#fff', alt: .6, rug: .5 }); f.ret(X, Y - 4, w, 8, { cor: '#fff', alt: .6, rug: .5 }); f.ret(X, Y + h / 2, w, 6, { cor: '#fff', alt: .6, rug: .5 });
        f.ret(X - 24, Y + h + 6, w + 48, 13, { cor: '#fffaf0', alt: 1, rug: .8 }); f.grad(X - 10, Y + h + 19, w + 20, 26, 'rgba(60,40,30,.4)', 'rgba(60,40,30,0)'); } }
    f.suja(f.xc, SUJO, 'multiply', .4, 4); out.push(f.mapas(2.4));
  }
  { // 3: moderno, faixas horizontais e brises
    const f = new Folha(); f.ret(0, 0, 1024, 1024, { cor: '#efeae0', alt: .7, rug: .8 }); f.suja(f.xc, SUJO, 'multiply', .5, 3); f.suja(f.xa, GRAO, 'multiply', .14);
    for (let r = 0; r < 4; r++) { const y = r * C; f.ret(0, y + 70, 1024, 128, { cor: '#444', alt: .2, rug: .5 });
      for (let k = 0; k < 8; k++) { vidro(f, k * 128 + 4, y + 74, 120, 120, k); }
      f.grad(0, y + 70, 1024, 30, 'rgba(10,16,22,.65)', 'rgba(10,16,22,0)'); f.ret(0, y + 60, 1024, 10, { cor: '#fffdf5', alt: 1, rug: .8 }); f.ret(0, y + 198, 1024, 8, { cor: '#fffdf5', alt: 1, rug: .8 });
      for (let k = 0; k < 4; k++) if ((k + r) % 4 !== 3) for (let i = 0; i < 6; i++) f.ret(k * C + 12 + i * 14, y + 66, 7, 136, { cor: '#c98a55', alt: .95, rug: .6 }); }
    out.push(f.mapas(3));
  }
  return out;
}

export const FONTE = '"Titan One",Impact,"Arial Black",sans-serif';
function texto(x, t, cx, cy, tam, cor, larg, peso = '') { x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = tam; do x.font = `${peso} ${s}px ${FONTE}`; while (x.measureText(t).width > larg && (s -= 2) > 8); x.fillText(t, cx, cy); }

// 8 lojas em 2 x 4 (512 x 256 cada), com mapa do que acende
export function lojas() {
  const f = new Folha(1024, 1024, .5), em = tela(512), xe = em.getContext('2d'); xe.scale(.5, .5); xe.fillStyle = '#000'; xe.fillRect(0, 0, 1024, 1024);
  const L = [['PADARIA PÃO QUENTE', '#b5441f', '#ffe9b0'], ['PET SHOP AU-AU', '#1d7f86', '#fff'], ['FARMÁCIA DODÓI', '#1f8a4c', '#fff'], ['SALÃO JUBA', '#8b1f57', '#ffd3e6'],
    ['MERCADINHO BORA', '#d59a12', '#3b1410'], ['LIVRARIA TRAÇA', '#31406f', '#f7e6c2'], ['SORVETERIA BRRR', '#e2607b', '#fff'], ['ÓTICA ZÓIO', '#24363f', '#7ef0e0']];
  const letreiro = (nome, fundo, letra, x, y) => { f.xc.fillStyle = fundo; f.xc.fillRect(x + 10, y + 8, 492, 62); texto(f.xc, nome, x + 256, y + 41, 44, letra, 460); xe.fillStyle = '#000'; xe.fillRect(x + 10, y + 8, 492, 62); xe.globalAlpha = .55; xe.fillStyle = fundo; xe.fillRect(x + 10, y + 8, 492, 62); xe.globalAlpha = 1; texto(xe, nome, x + 256, y + 41, 44, letra, 460); };
  L.forEach(([nome, fundo, letra], i) => {
    const x = i % 2 * 512, y = (i >> 1) * 256; f.ret(x, y, 512, 256, { cor: '#d8cfc0', alt: .6, rug: .8 });
    f.ret(x + 10, y + 8, 492, 62, { alt: .95, rug: .4 }); letreiro(nome, fundo, letra, x, y);
    const fechado = i === 3 || i === 5;
    // vitrines
    for (const [vx, vw] of fechado ? [[16, 230]] : [[16, 170], [326, 170]]) {
      f.ret(x + vx, y + 84, vw, 150, { cor: '#2b2f33', alt: .3, rug: .3 }); f.ret(x + vx + 6, y + 90, vw - 12, 138, { alt: .25, rug: .08, met: .5, jan: 1 });
      f.grad(x + vx + 6, y + 90, vw - 12, 138, '#8a6b48', '#3a2a22'); const g = xe.createLinearGradient(0, y + 90, 0, y + 228); g.addColorStop(0, '#ffd9a0'); g.addColorStop(1, '#a5662f'); xe.fillStyle = g; xe.fillRect(x + vx + 6, y + 90, vw - 12, 138);
      for (let p = 0; p < 3; p++) { const py = y + 128 + p * 38; f.ret(x + vx + 10, py, vw - 20, 4, { cor: '#e8d9c0' }); xe.fillStyle = '#3a2416'; xe.fillRect(x + vx + 10, py, vw - 20, 5);
        for (let q = 0; q < vw / 17 - 2; q++) { const hh = 10 + rnd() * 18, c = `hsl(${(i * 47 + rnd() * 90) % 360},60%,${45 + rnd() * 25}%)`; f.ret(x + vx + 14 + q * 17, py - hh, 12, hh, { cor: c }); xe.globalAlpha = .75; xe.fillStyle = c; xe.fillRect(x + vx + 14 + q * 17, py - hh, 12, hh); xe.globalAlpha = 1; } }
      f.xc.fillStyle = 'rgba(210,235,245,.13)'; f.xc.beginPath(); f.xc.moveTo(x + vx + 30, y + 228); f.xc.lineTo(x + vx + 80, y + 90); f.xc.lineTo(x + vx + 120, y + 90); f.xc.lineTo(x + vx + 70, y + 228); f.xc.fill();
    }
    if (fechado) { f.ret(x + 262, y + 84, 234, 172, { cor: '#9aa3a6', alt: .5, rug: .45, met: .6 }); for (let q = 0; q < 17; q++) f.ret(x + 262, y + 84 + q * 10, 234, 4, { cor: '#6d777b', alt: .2 }); texto(f.xc, 'VOLTO JÁ', x + 380, y + 180, 34, '#a33b2e', 200); }
    else { f.ret(x + 198, y + 84, 116, 172, { cor: '#efe8da', alt: .7, rug: .5 }); f.ret(x + 206, y + 92, 100, 164, { cor: '#3d5560', alt: .3, rug: .08, met: .5, jan: 1 }); f.ret(x + 253, y + 92, 6, 164, { cor: '#efe8da', alt: .7, rug: .5 }); xe.fillStyle = '#d69a55'; xe.fillRect(x + 206, y + 92, 47, 164); xe.fillRect(x + 259, y + 92, 47, 164); f.ret(x + 244, y + 170, 5, 30, { cor: '#ffd772' }); }
    f.grad(x, y + 226, 512, 30, 'rgba(40,30,26,0)', 'rgba(40,30,26,.6)');
  });
  f.suja(f.xc, SUJO, 'multiply', .3, 3); const m = f.mapas(2.5), emissiveMap = textura(em);
  return { ...m, emissiveMap, repinta() { L.forEach(([n, a, b], i) => letreiro(n, a, b, i % 2 * 512, (i >> 1) * 256)); m.map.needsUpdate = emissiveMap.needsUpdate = true; } };
}

// Letreiros: devolve textura + uv de cada um
export function letreiros() {
  const c = tela(1024), x = c.getContext('2d'), uv = {}; x.fillStyle = '#111'; x.fillRect(0, 0, 1024, 1024);
  const placa = (id, X, Y, W, H, fundo, pinta) => { x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.fillStyle = fundo; x.fillRect(0, 0, W, H); pinta(W, H); x.restore(); uv[id] = [(X + 1) / 1024, 1 - (Y + H - 1) / 1024, (X + W - 1) / 1024, 1 - (Y + 1) / 1024]; };
  const borda = (W, H, cor, l = 6) => { x.strokeStyle = cor; x.lineWidth = l; x.strokeRect(l + 4, l + 4, W - 2 * l - 8, H - 2 * l - 8); };
  placa('restaurante', 0, 0, 1024, 150, '#5b1220', (W, H) => { borda(W, H, '#ffc76a'); texto(x, 'TÁ NA MESA', 512, 62, 78, '#ffe2a8', 900); texto(x, 'MASSAS • RISOTOS • SOBREMESAS', 512, 121, 26, '#ff9d6c', 900); });
  placa('acai', 0, 150, 1024, 150, '#4b1766', (W, H) => { borda(W, H, '#b7ff5a'); texto(x, 'AÇAÍ DA ESQUINA', 512, 66, 84, '#ffffff', 960); texto(x, 'CREMOSO, GELADO E SEM FRESCURA', 512, 124, 24, '#b7ff5a', 900); });
  placa('oficina', 0, 300, 1024, 130, '#123c4a', (W, H) => { borda(W, H, '#ffb020'); texto(x, 'OFICINA GAMBIARRA', 512, 56, 74, '#ffb020', 960); texto(x, 'CONSERTA ATÉ O QUE NÃO QUEBROU', 512, 108, 22, '#fff', 900); });
  placa('marquise', 0, 430, 1024, 130, '#3a0d18', () => { texto(x, 'HOJE: BOLT, O CHEFÃO', 512, 44, 58, '#ffd98a', 960); texto(x, 'SESSÃO DE AGORA  •  PIPOCA GRANDE', 512, 100, 34, '#ffffff', 960); });
  placa('cine', 0, 560, 128, 464, '#0d3b46', () => { [...'CINE'].forEach((l, i) => texto(x, l, 64, 66 + i * 112, 108, '#ff6f61', 112)); });
  placa('cinema', 128, 560, 560, 120, '#2a0f2e', (W, H) => { texto(x, 'CINE COCHILO', 280, 62, 78, '#6ff3e4', 530); });
  const cartaz = (id, X, a, b, t1, t2, dese) => placa(id, X, 680, 180, 250, a, (W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H); dese(); texto(x, t1, 90, 200, 30, '#fff', 160); texto(x, t2, 90, 230, 15, '#ffe6b0', 160); });
  cartaz('cartaz1', 128, '#ff8a5c', '#7a1f5c', 'BOLT', 'O CHEFÃO', () => { x.fillStyle = '#fff'; x.beginPath(); x.arc(90, 110, 46, 0, 7); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(90 + s * 40, 95); x.lineTo(90 + s * 38, 40); x.lineTo(90 + s * 8, 72); x.fill(); } x.fillStyle = '#1a1a1a'; for (const s of [-16, 16]) { x.beginPath(); x.arc(90 + s, 104, 6, 0, 7); x.fill(); } x.beginPath(); x.ellipse(90, 126, 11, 8, 0, 0, 7); x.fill(); });
  cartaz('cartaz2', 308, '#0f5e6e', '#06202c', 'RIO ACIMA', 'UM DRAMA DE CANOA', () => { x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(90, 90, 38, 0, 7); x.fill(); x.fillStyle = '#0a2a34'; x.fillRect(0, 128, 180, 20); x.beginPath(); x.moveTo(40, 120); x.quadraticCurveTo(90, 150, 140, 120); x.lineTo(130, 138); x.lineTo(50, 138); x.fill(); });
  cartaz('cartaz3', 488, '#f7c948', '#c2183f', 'PIPOCA 3', 'AGORA COM MANTEIGA', () => { x.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(56 + i * 37 % 72, 56 + i * 23 % 30, 13, 0, 7); x.fill(); } x.fillStyle = '#c2183f'; x.fillRect(52, 90, 76, 76); x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) x.fillRect(62 + i * 24, 90, 11, 76); });
  placa('cardapio', 688, 560, 168, 240, '#1f2a24', () => { texto(x, 'CARDÁPIO', 84, 30, 26, '#ffe2a8', 150); ['Tambaqui', 'Pirarucu', 'Tacacá', 'X-caboquinho', 'Suco de cupu'].forEach((t, i) => texto(x, t, 84, 74 + i * 34, 19, '#fff', 150)); });
  placa('quiosque', 688, 800, 336, 90, '#0f6f78', (W, H) => { texto(x, 'ÁGUA DE COCO', 168, 47, 40, '#fff6d8', 310); });
  placa('praca', 688, 890, 336, 90, '#1d5b3a', (W, H) => { borda(W, H, '#fff', 3); texto(x, 'PRAÇA DO BOLT', 168, 36, 32, '#fff', 300); texto(x, 'ele deixa você sentar', 168, 66, 18, '#cdeccf', 300); });
  placa('casa', 856, 560, 168, 100, '#1b4f72', (W, H) => { borda(W, H, '#fff', 3); texto(x, '112', 84, 52, 54, '#fff', 140); });
  placa('volei', 856, 660, 168, 140, '#c2183f', () => { texto(x, 'JAMBU', 84, 50, 40, '#fff', 150); texto(x, 'TREME A BOCA', 84, 98, 19, '#ffe6b0', 150); });
  const t = textura(c, { rep: false }); return { t, uv };
}

export function asfalto() {
  const f = new Folha(1024, 1024, .5); f.ret(0, 0, 1024, 1024, { cor: '#77777a', alt: .5, rug: .86 }); f.suja(f.xc, SUJO, 'multiply', .4, 4);
  for (let i = 0; i < 26000; i++) { const x = rnd() * 1024, y = rnd() * 1024, l = 60 + rnd() * 110 | 0, s = 1.5 + rnd() * 2.6; f.ret(x, y, s, s, { cor: `rgba(${l},${l},${l + 3},.55)`, alt: .3 + rnd() * .55 }); }
  for (const [ctx, cor, lw] of [[f.xc, 'rgba(28,28,30,.7)', 2.4], [f.xa, 'rgb(20,20,20)', 4]]) { const r = sorteio(99); ctx.strokeStyle = cor; ctx.lineWidth = lw; for (let i = 0; i < 9; i++) { let x = r() * 1024, y = r() * 1024, a = r() * 6.3; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 16; k++) { a += (r() - .5) * 1.1; x += Math.cos(a) * 22; y += Math.sin(a) * 22; ctx.lineTo(x, y); } ctx.stroke(); } }
  return f.mapas(1.6);
}

export function calcada() { // placas de concreto, 4 m
  const f = new Folha(512, 512, 1); f.ret(0, 0, 512, 512, { cor: '#8d877c', alt: .2, rug: .9 });
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const l = 74 + rnd() * 9; f.ret(x * 128 + 3, y * 128 + 3, 122, 122, { cor: `hsl(${32 + rnd() * 8},${9 + rnd() * 6}%,${l}%)`, alt: .62 + rnd() * .1, rug: .72 + rnd() * .15 }); }
  f.suja(f.xc, SUJO, 'multiply', .5, 2); f.suja(f.xc, GRAO, 'multiply', .25); f.suja(f.xa, GRAO, 'multiply', .25); return f.mapas(1.6);
}

export function ondas() { // calçadão de pedra portuguesa, desenho de onda (6 m x 6 m)
  const n = 1024, f = new Folha(n, n, .5), p = 14; f.ret(0, 0, n, n, { cor: '#8a8479', alt: .2, rug: .85 });
  for (let y = 0; y < n / p; y++) for (let x = 0; x < n / p; x++) {
    const cx = (x + .5) / (n / p), cy = (y + .5) / (n / p); const fase = cy * 3 + .17 * Math.sin(cx * 6.2832 * 2); const preto = (fase % 1 + 1) % 1 < .5; const l = preto ? 13 + rnd() * 9 : 84 + rnd() * 11;
    f.ret(x * p + rnd() * 1.5, y * p + rnd() * 1.5, p - 2, p - 2, { cor: `hsl(36,${preto ? 6 : 14}%,${l}%)`, alt: .5 + rnd() * .25, rug: preto ? .42 : .6 });
  }
  f.suja(f.xc, SUJO, 'multiply', .3, 4); return f.mapas(1.8);
}

export function areia() {
  const f = new Folha(512, 512, 1); f.ret(0, 0, 512, 512, { cor: '#f3e3c1', rug: .95, alt: .5 }); f.suja(f.xc, SUJO, 'multiply', .3, 2); f.suja(f.xc, GRAO, 'multiply', .3);
  const im = f.xa.getImageData(0, 0, 512, 512); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const n = campoA[(y >> 1) * 256 + (x >> 1)], v = (.5 + .28 * Math.sin(y / 512 * 6.2832 * 14 + n * 16) + (campoC[(y % 256) * 256 + x % 256] - .5) * .4) * 255; const i = (y * 512 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; } f.xa.putImageData(im, 0, 0); return f.mapas(1.5);
}
export function grama() {
  const f = new Folha(512, 512, 1); f.ret(0, 0, 512, 512, { cor: '#5f8f36', rug: .95, alt: .3 });
  for (let i = 0; i < 16000; i++) { const x = rnd() * 512, y = rnd() * 512, h = 5 + rnd() * 10; f.ret(x, y, 1.6, h, { cor: `hsl(${78 + rnd() * 34},${42 + rnd() * 24}%,${24 + rnd() * 28}%)`, alt: .3 + rnd() * .6 }); }
  f.suja(f.xc, SUJO, 'multiply', .4, 2); return f.mapas(1.6);
}
export function reboco() { const f = new Folha(256, 256, 1); f.ret(0, 0, 256, 256, { alt: .6 }); f.suja(f.xa, GRAO, 'multiply', .4); f.suja(f.xa, SUJO, 'multiply', .4); return textura(normalDe(f.a, 1.1), { cor: false }); }
export function telha() {
  const f = new Folha(256, 256, 1); f.ret(0, 0, 256, 256, { rug: .8 });
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const s = 82 + rnd() * 18; for (let i = 0; i < 32; i++) { const k = Math.sin((i + .5) / 32 * Math.PI); f.ret(x * 32 + i, y * 64, 1, 64, { cor: `hsl(${14 + s % 7},8%,${s * (.5 + .5 * k)}%)`, alt: .15 + .7 * k }); } f.ret(x * 32, y * 64 + 58, 32, 6, { cor: 'rgba(40,14,8,.5)', alt: .1 }); }
  return f.mapas(2.2);
}
export function aguaNormal() { // ondinhas somadas em várias direções, emenda perfeita
  const n = 256, c = tela(n), x = c.getContext('2d', { willReadFrequently: true }), im = x.createImageData(n, n), O = []; for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, k = 2 + rnd() * 15; O.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), rnd() * 6.28, 1 / (1 + k * .28)]); }
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { let s = 0; for (const o of O) { const q = Math.sin((o[0] * i + o[1] * y) / n * 6.28318 + o[2]); s += (1 - Math.abs(q)) * o[3]; } const v = Math.min(255, s * 24), j = (y * n + i) * 4; im.data[j] = im.data[j + 1] = im.data[j + 2] = v; im.data[j + 3] = 255; }
  x.putImageData(im, 0, 0); return textura(normalDe(c, 5), { cor: false });
}
export function folhaPalmeira() {
  const c = tela(512, 128), x = c.getContext('2d'); x.lineCap = 'round';
  for (let i = 0; i < 74; i++) for (const s of [-1, 1]) { const t = i / 74, px = 8 + t * 470, L = 62 * Math.sin(Math.PI * Math.min(1, .16 + t * .86)) + 4; x.strokeStyle = `hsl(${74 + rnd() * 22},${40 + rnd() * 18}%,${26 + rnd() * 22}%)`; x.lineWidth = 5.2 - t * 2.6; x.beginPath(); x.moveTo(px, 64); x.quadraticCurveTo(px + 14, 64 + s * L * .6, px + 30 + rnd() * 8, 64 + s * L); x.stroke(); }
  x.strokeStyle = '#a7a552'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 64); x.lineTo(500, 64); x.stroke(); const t = textura(c, { rep: false }); return t;
}
export function ramalhete() {
  const c = tela(512), x = c.getContext('2d');
  for (let i = 0; i < 420; i++) { const a = rnd() * 6.283, r = Math.pow(rnd(), .6) * 205, px = 256 + Math.cos(a) * r, py = 256 + Math.sin(a) * r, L = i / 420; x.save(); x.translate(px, py); x.rotate(rnd() * 6.28); x.fillStyle = `hsl(${84 + rnd() * 26},${38 + rnd() * 22}%,${15 + L * 26 + rnd() * 8}%)`; x.beginPath(); x.ellipse(0, 0, 23, 10, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(220,240,150,.25)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-20, 0); x.lineTo(20, 0); x.stroke(); x.restore(); }
  return textura(c, { rep: false });
}
export function tufo() { const c = tela(128), x = c.getContext('2d'); x.lineCap = 'round'; for (let i = 0; i < 26; i++) { const b = 30 + rnd() * 68; x.strokeStyle = `hsl(${78 + rnd() * 30},50%,${28 + rnd() * 26}%)`; x.lineWidth = 5; x.beginPath(); x.moveTo(b, 128); x.quadraticCurveTo(b + (rnd() - .5) * 20, 70, b + (rnd() - .5) * 74, 20 + rnd() * 50); x.stroke(); } return textura(c, { rep: false }); }
