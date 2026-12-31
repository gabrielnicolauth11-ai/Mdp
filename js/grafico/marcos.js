// Pontos de Manaus (teatro, shopping, Ponta Negra, píer, flutuante, Encontro das Águas), rampas, letreiros de rua e botos.
// Cada marco é UMA malha com um material só: a cor vem do vértice, letreiros e escamas vêm de um atlas e `lum` diz como a peça brilha.
import * as THREE from 'three';
import { Obra, comMundo, sorteio, espelha } from './util.js';
import { simplifica, registra, testes } from './visivel.js';
import { textura, FONTE } from './texturas.js';

const rnd = sorteio(909), AW = 2048, AH = 1024;
// ---------- atlas ----------
const R = { // x, y, largura, altura em pixels
  domo: [0, 0, 512, 512], shopping: [512, 0, 1024, 200], pontanegra: [512, 200, 1024, 170], encontro: [512, 370, 1024, 142],
  teatro: [0, 512, 768, 70], pier: [0, 582, 512, 120], flutuante: [0, 702, 512, 120], entrada: [0, 822, 512, 90], est: [0, 912, 512, 112],
  led1: [512, 582, 420, 236], led2: [932, 512, 420, 236], led3: [932, 748, 420, 236], branco: [1500, 980, 40, 40],
  v0: [1536, 0, 128, 420], v1: [1664, 0, 128, 420], v2: [1792, 0, 128, 420], v3: [1920, 0, 128, 420], v4: [1536, 420, 128, 420], v5: [1664, 420, 128, 420], v6: [1792, 420, 128, 420], v7: [1920, 420, 128, 420],
  h0: [512, 820, 420, 100], h1: [512, 920, 420, 100], h2: [1540, 844, 500, 90], h3: [1540, 934, 500, 90],
};
export const UV = Object.fromEntries(Object.entries(R).map(([k, [x, y, w, h]]) => [k, [(x + 1.5) / AW, 1 - (y + h - 1.5) / AH, (x + w - 1.5) / AW, 1 - (y + 1.5) / AH]]));
const BR = [(R.branco[0] + 20) / AW, 1 - (R.branco[1] + 20) / AH];

function pintaAtlas(c = document.createElement('canvas')) {
  c.width = AW; c.height = AH; const x = c.getContext('2d');
  const em = (id, fn) => { const [X, Y, W, H] = R[id]; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.translate(X, Y); fn(W, H); x.restore(); };
  const fundo = (cor, W, H) => { x.fillStyle = cor; x.fillRect(0, 0, W, H); };
  const txt = (t, cx, cy, tam, cor, larg) => { x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = tam; do x.font = `${s}px ${FONTE}`; while (x.measureText(t).width > larg && (s -= 2) > 8); x.fillText(t, cx, cy + s * .04); return s; };
  em('branco', (W, H) => fundo('#fff', W, H));
  // Escamas da cúpula: um gomo. Losangos de azul e ouro sobre verde, com faixa amarela na base.
  em('domo', (W, H) => { fundo('#1c5b3c', W, H); const n = 16, p = W / n, q = p * .72, r = sorteio(5);
    for (let l = Math.ceil(H / q) + 1; l >= 0; l--) for (let k = -1; k <= n; k++) { const X = (k + (l % 2 ? .5 : 0) + .5) * p, Y = H - l * q, u = Math.abs(X / W - .5) * 2, v = l * q / H;
      const m = Math.abs((v * 3.2 + 1.5) % 1 - .5) * 2, d = u * .85 + m * .9; let cor = d < .42 ? [218, 76, 38 + r() * 9] : d < .66 ? [44, 92, 52 + r() * 8] : d < .84 ? [52, 90, 74] : [148, 62, 27 + r() * 9]; if (v < .07 || (v > .5 && v < .53)) cor = [42, 90, 54]; if (u > .92) cor = [44, 88, 60];
      x.fillStyle = `hsl(${cor[0]},${cor[1]}%,${cor[2]}%)`; x.beginPath(); x.arc(X, Y - q * .1, p * .54, 0, 7); x.fill(); x.strokeStyle = 'rgba(10,20,20,.42)'; x.lineWidth = 2; x.stroke(); x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(X - p * .1, Y + p * .1, p * .2, 0, 7); x.fill(); } });
  const letras = (t, W, H, cores, tam) => { let s = tam; do x.font = `${s}px ${FONTE}`; while (x.measureText(t).width > W - 24 && (s -= 2) > 8); x.textBaseline = 'middle'; x.textAlign = 'left'; let X = (W - x.measureText(t).width) / 2, i = 0; for (const l of t) { x.fillStyle = cores[i % cores.length]; x.fillText(l, X, H / 2 + s * .04); X += x.measureText(l).width; if (l !== ' ') i++; } };
  em('shopping', (W, H) => letras('SHOPPING', W, H, ['#ffffff'], 210));
  em('pontanegra', (W, H) => letras('PONTA NEGRA', W, H, ['#ff5d5d', '#ffb52e', '#ffe45c', '#37c98b', '#25b6d2', '#9a6cf0'], 180));
  em('encontro', (W, H) => { const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#0c1a20'); g.addColorStop(.497, '#13262c'); g.addColorStop(.503, '#a8743c'); g.addColorStop(1, '#c9924f'); fundo(g, W, H); x.strokeStyle = '#fff6dd'; x.lineWidth = 7; x.strokeRect(8, 8, W - 16, H - 16); txt('ENCONTRO DAS ÁGUAS', W / 2, 60, 78, '#fff', W - 70); txt('RIO NEGRO', W * .25, 113, 28, '#9fd8e6', 400); txt('RIO SOLIMÕES', W * .75, 113, 28, '#3a2008', 400); });
  em('teatro', (W, H) => { fundo('#fff6e6', W, H); txt('TEATRO AMAZONAS', W / 2, H / 2, 58, '#a8742a', W - 40); });
  const madeira = (W, H) => { fundo('#7a4b28', W, H); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${i % 2 ? '40,20,8' : '200,150,90'},.13)`; x.fillRect(0, rnd() * H, W, 2 + rnd() * 3); } x.strokeStyle = '#e9c98f'; x.lineWidth = 6; x.strokeRect(6, 6, W - 12, H - 12); };
  em('pier', (W, H) => { fundo('#0b5d73', W, H); x.fillStyle = '#ffcf3d'; x.fillRect(0, H - 22, W, 22); txt('PÍER DO JET SKI', W / 2, 46, 62, '#fff', W - 40); txt('NÃO CORRA. SÓ NA ÁGUA.', W / 2, H - 11, 18, '#0b3a48', W); });
  em('flutuante', (W, H) => { madeira(W, H); txt('FLUTUANTE SOSSEGO', W / 2, 48, 52, '#fff1cf', W - 50); txt('REDE, PEIXE E NENHUMA PRESSA', W / 2, 91, 22, '#ffd27a', W - 60); });
  em('entrada', (W, H) => { fundo('#16181f', W, H); txt('ENTRADA PELO AR GELADO', W / 2, H / 2, 38, '#7ff0ff', W - 30); });
  em('est', (W, H) => { fundo('#1d3fae', W, H); txt('ESTACIONAMENTO', W / 2, 40, 52, '#fff', W - 30); txt('BOA SORTE', W / 2, 86, 30, '#ffd84a', W - 30); });
  em('led1', (W, H) => { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ff2f78'); g.addColorStop(1, '#ff9a2e'); fundo(g, W, H); txt('LIQUIDAÇÃO', W / 2, 74, 72, '#fff', W - 30); txt('DE NADA', W / 2, 140, 66, '#ffe95c', W - 30); txt('leve 3, volte com 0', W / 2, 200, 28, '#fff', W - 30); });
  em('led2', (W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12c2b0'); g.addColorStop(1, '#0a5a8c'); fundo(g, W, H); x.fillStyle = '#fff'; x.beginPath(); x.arc(92, 122, 56, 0, 7); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(92 + s * 50, 108); x.lineTo(92 + s * 46, 34); x.lineTo(92 + s * 8, 76); x.fill(); } x.fillStyle = '#16181c'; for (const s of [-20, 20]) { x.beginPath(); x.arc(92 + s, 114, 7, 0, 7); x.fill(); } x.beginPath(); x.ellipse(92, 140, 13, 9, 0, 0, 7); x.fill(); txt('JÁ FEZ CARINHO', 282, 84, 40, '#fff', 250); txt('NO CACHORRO', 282, 130, 40, '#fff', 250); txt('HOJE?', 282, 180, 48, '#ffe95c', 250); });
  em('led3', (W, H) => { fundo('#5a1fb0', W, H); x.fillStyle = '#ffcf3d'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(W / 2, H / 2); x.arc(W / 2, H / 2, 400, i * .5236, i * .5236 + .26); x.fill(); } fundo('rgba(90,31,176,.45)', W, H); txt('AR-CONDICIONADO', W / 2, 74, 50, '#fff', W - 30); txt('GRÁTIS', W / 2, 146, 84, '#9dfcff', W - 30); txt('(é o que o povo quer)', W / 2, 206, 26, '#fff', W - 30); });
  // Letreiros verticais de rua e placas de cobertura
  [['HOTEL', '#1a0f2e', '#ff5fa8'], ['PIZZA', '#2c0d08', '#ffb03a'], ['TACACÁ', '#0a2b1c', '#8dff6a'], ['KARAOKÊ', '#10103a', '#5ff0ff'], ['PASTEL', '#33200a', '#ffe45c'], ['SUCOS', '#31101f', '#ff7a5c'], ['DANÇA', '#1c0a33', '#c78cff'], ['24 HORAS', '#071f2e', '#ffffff']].forEach(([t, f, cor], k) => em('v' + k, (W, H) => { fundo(f, W, H); x.strokeStyle = cor; x.lineWidth = 6; x.strokeRect(8, 8, W - 16, H - 16); const l = [...t].filter(q => q !== ' '), p = (H - 40) / l.length; l.forEach((q, i) => txt(q, W / 2, 20 + p * (i + .5), Math.min(86, p * .98), cor, W - 34)); }));
  [['PIZZARIA DO TORTO', '#8f1d1d', '#ffe3a0'], ['HOTEL SONECA', '#1f2a6b', '#9fe8ff'], ['KARAOKÊ DESAFINA LEGAL', '#5b1a78', '#ffd84a'], ['TUCUMÃ: A FRUTA, O MITO', '#c65a12', '#fff3cf']].forEach(([t, f, cor], k) => em('h' + k, (W, H) => { fundo(f, W, H); x.strokeStyle = cor; x.lineWidth = 5; x.strokeRect(7, 7, W - 14, H - 14); txt(t, W / 2, H / 2, 62, cor, W - 46); }));
  return c;
}

// ---------- construtor: mesma interface da Obra, mas tudo cai num balde só ----------
// tipo: [luz própria (2 = vidro), brilho do material]
const TIPO = { solido: [0, .08], metal: [0, .7], neon: [1, .3], vidro: [2, 1], placas: [.75, .35], pedra: [0, .2], domo: [0, .62], ouro: [.06, .85], alerta: [.13, .3] };
class Marco extends Obra {
  constructor() { super(); this.banho = 0; this.l = []; }
  marca(nome, atlas) { const b = this.balde('m'), t = TIPO[nome] || TIPO.solido, n = b.p.length / 3; for (let i = this.l.length / 3; i < n; i++) { this.l.push(t[0], t[0] >= .5 ? 0 : this.banho, t[1]); if (!atlas) { b.u[i * 2] = BR[0]; b.u[i * 2 + 1] = BR[1]; } } }
  poe(nome, geo, cor, m, uvE) { super.poe('m', geo, cor, m, uvE); this.marca(nome, nome === 'domo'); }
  quad(nome, cor, a, b, c, d, uv) { super.quad('m', cor, a, b, c, d, uv); this.marca(nome, nome === 'placas'); }
  // letras recortadas com espessura: camadas escuras atrás e a frente acesa
  letras(uv, cor, lado, x, y, z, w, h, esp = .35) { const n = 5; for (let i = 0; i <= n; i++) { const f = i === n; this.quad('placas', f ? cor : lado, [x - w / 2, y, z + esp * i / n], [x + w / 2, y, z + esp * i / n], [x + w / 2, y + h, z + esp * i / n], [x - w / 2, y + h, z + esp * i / n], uv); if (!f) { const k = this.l.length - 12; for (let j = 0; j < 4; j++) this.l[k + j * 3] = .1; } } 
    this.quad('placas', lado, [x + w / 2, y, z - .01], [x - w / 2, y, z - .01], [x - w / 2, y + h, z - .01], [x + w / 2, y + h, z - .01], [uv[2], uv[1], uv[0], uv[3]]); }
  disco(nome, cor, x, y, z, r, a0 = 0, a1 = Math.PI, seg = 12) { this.poe(nome, new THREE.CircleGeometry(r, seg, a0, a1), cor, new THREE.Matrix4().makeTranslation(x, y, z)); }
  pronta() { const g = this.geometria('m'); g.setAttribute('lum', new THREE.Float32BufferAttribute(this.l, 3)); return g; }
}

function guardaSol(o, x, z, c1, c2, h = 2.4, r = 1.6) { o.cilindro('metal', '#ddd', x, 0, z, .04, .04, h, 5); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832, c = i % 2 ? c1 : c2, p = [x + Math.cos(a) * r, h - .55, z + Math.sin(a) * r], q = [x + Math.cos(b) * r, h - .55, z + Math.sin(b) * r], t = [x, h, z]; o.quad('solido', c, q, p, t, t); o.quad('solido', c, p, q, t, t); } for (const s of [-.8, .8]) { o.caixa('solido', '#fffaf0', x + s, .28, z + .4, .6, .07, 1.3); o.caixa('solido', '#fffaf0', x + s, .3, z + 1.2, .6, .07, .75, -.75); } }

export function criarMarcos(cena, mapa, L) {
  const v = new THREE.Vector3(), atlas = pintaAtlas(), tex = textura(atlas, { rep: false, ani: 8 });
  const bri = (o, x, y, z, cor, t, f = 0) => { v.set(x, y, z).applyMatrix4(o.base); L.brilhos.push([v.x, v.y, v.z, cor, t, f]); };
  const planta = (o, tipo, x, z, y = 0, s = 1) => { v.set(x, y, z).applyMatrix4(o.base); L[tipo].push([v.x, v.z, v.y, s]); };
  const mat = comMundo(new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, alphaTest: .45, roughness: 1, envMapIntensity: 1 }), {
    ao: .22, vcab: 'attribute vec3 lum;varying vec3 vL;', vert: 'vL=lum;', cab: 'varying vec3 vL;',
    cor: `float vd=step(1.5,vL.x);float lat=vMundo.x+vMundo.z;float su=texture2D(uRuido,vec2(lat,vMundo.y)*.045).r;float es=texture2D(uRuido,vec2(lat*.31,vMundo.y*.018)).b;
      diffuseColor.rgb*=mix((.84+.3*su)*(1.-.2*smoothstep(.52,.72,es)*smoothstep(.4,.62,su)),1.,max(vd,step(.5,vL.x)));`,
    rug: 'roughnessFactor=mix(.88,.12,clamp(vL.z,0.,1.));',
    emissao: `{float n2=uNoite*uNoite,luzA=aceso(vMundo);vec2 cv=floor(vec2(lat*.42,vMundo.y*.31));float hv=fract(sin(dot(cv,vec2(12.98,78.23)))*4375.85);
      vec3 dentro=mix(vec3(1.,.62,.28),vec3(.95,.86,.7),hv)*(.22+.9*fract(hv*7.3)*fract(hv*7.3))*(.5+.5*fract(vMundo.y*.31));
      totalEmissiveRadiance+=luzA*vd*dentro*(.03+.62*uNoite)*(.45+.55*smoothstep(.12,.2,fract(vMundo.y*.31)));
      totalEmissiveRadiance+=(1.-vd)*diffuseColor.rgb*vL.x*(.16+1.9*uNoite)*luzA;
      float hq=max(vMundo.y-1.,0.);totalEmissiveRadiance+=luzA*diffuseColor.rgb*vL.y*n2*vec3(1.,.70,.42)*(.13+.36*exp(-hq*.2)+.16*exp(-(hq-8.)*(hq-8.)*.12)+.3*exp(-(hq-23.)*(hq-23.)*.013));}` });
  const lista = [], monta = (x, z, longe, o, rio = false) => { const m = espelha(new THREE.Mesh(o.pronta(), mat)); m.castShadow = true; m.receiveShadow = true; cena.add(m); const q = { m, x, z, longe, rio }; lista.push(q);
    // construções cheias de detalhe: uma versão simples para o espelho e para quem olha de bem longe
    const s = longe < 1e6 && m.geometry.index.count > 7000 && simplifica(m.geometry, .11); if (s) { const l = espelha(new THREE.Mesh(s, mat)); l.receiveShadow = true; l.visible = false; cena.add(l); m.geometry.boundingBox || m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; let d2 = false, era = false, lig = false;
      registra({ passe(modo) { if (modo > 1) return; lig = true; era = m.visible; l.visible = false; if (!era || !testes.ligado || !testes.simples) return; const [X, Z] = testes.olho(), d = Math.hypot(Math.max(b.min.x - X, 0, X - b.max.x), Math.max(b.min.z - Z, 0, Z - b.max.z)); d2 = d2 ? d > 120 : d > 130; if (modo === 1 ? d > 25 : d2) { m.visible = false; l.visible = testes.ve(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z); } }, depois() { if (lig) { m.visible = era; l.visible = false; lig = false; } } }); }
    return m; };

  // ---------- Teatro Amazonas ----------
  const pt = mapa.PREDIOS.find(p => p.tipo === 'teatro'); if (pt) { const o = new Marco(); o.banho = 1; o.em(pt.x, .05, pt.z, pt.frente > 0 ? 0 : Math.PI, () => teatro(o, bri, planta)); monta(pt.x, pt.z, 420, o); }
  // ---------- shopping ----------
  const ps = mapa.PREDIOS.find(p => p.tipo === 'shopping'); if (ps) { const o = new Marco(); o.banho = .35; o.em(ps.x, .05, ps.z, ps.frente > 0 ? 0 : Math.PI, () => shopping(o, bri, planta)); monta(ps.x, ps.z, 200, o); }
  // ---------- Ponta Negra e píer ----------
  { const o = new Marco(); o.banho = .5; pontaNegra(o, bri); monta(47, -148, 280, o, true); }
  { const o = new Marco(); o.banho = .3; pier(o, bri); monta(-56, -144, 240, o, true); }
  // ---------- rio ----------
  { const o = new Marco(); o.banho = .45; o.em(-170, -.25, -249, 0, () => flutuante(o, bri)); monta(-170, -249, 270, o, true); }
  { const o = new Marco(); o.banho = .5; o.em(190, -.25, -287, 0, () => placaEncontro(o, bri)); monta(190, -287, 280, o, true); }
  // ---------- rampas e letreiros de rua: uma malha para a cidade inteira ----------
  { const o = new Marco(); for (const r of mapa.RAMPAS || []) rampa(o, r, 0, bri); letreirosDeRua(o, mapa, bri); monta(0, 0, 1e9, o); }
  { const o = new Marco(); for (const r of mapa.RAMPAS_AGUA || []) rampa(o, r, -.25, bri); monta(-10, -218, 330, o, true); }

  // ---------- botos: saltam perto de quem está no rio ----------
  const boto = (() => { const o = new Marco(), c = '#e58fa0', b = '#f6c3c8'; o.esfera('metal', c, 0, 0, 0, .34, .36, 1.05, 12); o.esfera('metal', b, 0, -.1, .1, .27, .28, .85, 10); o.esfera('metal', c, 0, .06, .86, .25, .26, .34, 10); o.cilindro('metal', b, 0, -.33, 1.32, .09, .05, .62, 7, Math.PI / 2); o.esfera('metal', c, 0, 0, -1.05, .15, .17, .5, 8);
    o.quad('metal', c, [0, .28, .25], [0, .28, -.4], [0, .5, -.28], [0, .5, -.2]); o.quad('metal', c, [0, .28, -.4], [0, .28, .25], [0, .5, -.2], [0, .5, -.28]);
    for (const s of [-1, 1]) { o.caixa('metal', c, s * .42, -.2, .38, .42, .05, .24, 0, s * .5, s * -.5); o.caixa('metal', c, s * .3, -.02, -1.5, .52, .05, .26, 0, s * .5); } for (const s of [-1, 1]) o.esfera('solido', '#1c1416', s * .22, .1, 1.0, .035);
    const g = o.pronta(), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - P.getZ(i) ** 2 * .16); return g; })();
  const NB = 3, bm = espelha(new THREE.InstancedMesh(boto, mat, NB)); bm.frustumCulled = false; bm.visible = false; cena.add(bm);
  const B = Array.from({ length: NB }, (_, i) => ({ t: -2 - i * 1.7, x: 0, z: 0, h: 0, foi: false })), T = new THREE.Object3D(), dir = new THREE.Vector3(), s = new THREE.Vector3();
  const livre = (x, z) => z < -156 && (mapa.COLISORES_AGUA || []).every(c => x < c.x0 - 3 || x > c.x1 + 3 || z < c.z0 - 3 || z > c.z1 + 3);

  return {
    material: mat, lista,
    repinta() { pintaAtlas(atlas); tex.needsUpdate = true; },
    // Some com o que está longe e faz os botos pularem
    anima(dt, camera, foco, solta) {
      const C = camera.position, beira = C.z < -72 || (C.x > 70 && C.z < -40); // do miolo da cidade os prédios tapam o rio
      for (const q of lista) q.m.visible = Math.hypot(C.x - q.x, C.z - q.z) < q.longe && (beira || !q.rio);
      const rio = C.z < -118; if (!rio) { bm.visible = false; return; }
      let algum = false; camera.getWorldDirection(dir);
      B.forEach((b, i) => { b.t += dt; const D = 1.5;
        if (b.t >= D) { b.t = -3.5 - Math.random() * 6; const d = 20 + Math.random() * 24, l = (Math.random() - .5) * 26; b.x = foco.x + dir.x * d + dir.z * l; b.z = Math.min(foco.z + dir.z * d - dir.x * l, -166); if (i && Math.random() < .7) { b.x = B[0].x + i * 2.4; b.z = B[0].z - i * 1.6; b.t = B[0].t - i * .35; } b.ok = livre(b.x, b.z); b.h = Math.random() * 6.283; b.foi = false; }
        if (b.t <= 0 || !b.ok) { T.position.set(0, -50, 0); T.updateMatrix(); bm.setMatrixAt(i, T.matrix); return; }
        algum = true; const k = b.t / D, y = -1.05 + Math.sin(k * Math.PI) * 2.7, a = (k - .5) * 4.4; T.position.set(b.x + Math.sin(b.h) * a, y, b.z + Math.cos(b.h) * a); T.rotation.set(-Math.cos(k * Math.PI) * 1.05, b.h, 0, 'YXZ'); T.updateMatrix(); bm.setMatrixAt(i, T.matrix);
        if (!b.foi && k > .1) { b.foi = 1; solta('respingo', s.set(T.position.x, 0, T.position.z), 9); } if (b.foi === 1 && k > .86) { b.foi = 2; solta('respingo', s.set(T.position.x, 0, T.position.z), 14); } });
      bm.visible = algum; if (algum) bm.instanceMatrix.needsUpdate = true;
    },
  };
}

// Frente = +Z. Cabe em 38 x 42 (o colisor do mapa): escadaria até z = 21, fundo em z = -21.
function teatro(o, bri, planta) {
  const rosa = '#cc6c6e', rosaE = '#b55a5d', br = '#ebdfca', pe = '#c4b69f', oc = '#d8a43c';
  const coluna = (x, y, z, h, r = .36) => { o.caixa('pedra', br, x, y, z, r * 2.6, .28, r * 2.6); o.cilindro('pedra', br, x, y + .28, z, r, r * .84, h - .78, 10); o.caixa('pedra', br, x, y + h - .5, z, r * 2.3, .2, r * 2.3); o.caixa('pedra', br, x, y + h - .3, z, r * 3, .3, r * 3); };
  const balaustre = (x, y, z, w, d) => { o.caixa('pedra', br, x, y, z, w, .16, d); o.caixa('pedra', br, x, y + .84, z, w, .16, d); const n = Math.round(Math.max(w, d) / .55); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; o.caixa('pedra', br, x + (w > d ? t * w : 0), y + .16, z + (w > d ? 0 : t * d), .17, .7, .17); } };
  // vão em arco: moldura branca, vidro e bandeira
  const arco = (x, y, z, w, h) => { const r = w / 2; o.caixa('pedra', br, x, y, z + .06, w + .5, h, .14); o.disco('pedra', br, x, y + h, z + .13, r + .25); o.caixa('vidro', '#2d434a', x, y + .08, z + .12, w, h - .08, .06); o.disco('vidro', '#2d434a', x, y + h, z + .155, r - .02); o.caixa('solido', '#7a4a2c', x, y, z + .17, .1, h + r * .8, .05); o.caixa('solido', '#7a4a2c', x, y + h - .05, z + .17, w, .1, .05); o.caixa('pedra', br, x, y + h + r + .05, z + .12, .42, .55, .22); };
  // podium e escadaria
  o.caixa('pedra', pe, 0, 0, -3, 37.4, 1.5, 36); o.caixa('pedra', br, 0, 1.5, -3, 37.8, .18, 36.4); for (let i = 0; i < 9; i++) o.caixa('pedra', i % 2 ? '#efe3cd' : '#e2d4bb', 0, 0, 15 + (9 - i) * .33, 15 - i * .12, .18 * (i + 1), (9 - i) * .66);
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) o.caixa('pedra', br, s * 8.3, 0, 16 + i * 2, 1.2, 1.9 - i * .5, 2); o.cilindro('metal', '#2f4a42', s * 8.3, .9, 20, .12, .08, 2.6, 8); for (const [dx, y] of [[-.45, 3.3], [.45, 3.3], [0, 3.8]]) { o.esfera('neon', '#ffe2ad', s * 8.3 + dx, y, 20, .22, .22, .22, 8); } bri(o, s * 8.3, 3.6, 20, '#ffcf8a', 6); }
  // corpo: dois pavimentos
  const y0 = 1.68, y1 = 6.5, y2 = 11.1; o.caixa('solido', rosa, 0, y0, -5, 30, y2 - y0, 30); o.caixa('solido', rosaE, 0, y0, -5, 30.12, .9, 30.12);
  for (const [y, e] of [[y1 - .15, .5], [y2 - .5, .55], [y2, 1.1]]) o.caixa('pedra', br, 0, y, -5, 30 + e * 2, y === y2 ? .35 : .45, 30 + e * 2); balaustre(0, y2 + .35, 10.4, 30, .3); balaustre(0, y2 + .35, -20.4, 30, .3); for (const s of [-1, 1]) balaustre(s * 15.4, y2 + .35, -5, .3, 30);
  // laterais: varanda com colunata nos dois lados
  for (const s of [-1, 1]) { o.caixa('pedra', br, s * 16.6, y1 - .2, -5, 3.4, .5, 26); balaustre(s * 18, y1 + .3, -5, .28, 26); for (let i = 0; i < 8; i++) coluna(s * 17.8, y0, -17.6 + i * 3.6, y1 - y0 - .2, .33);
    o.em(s * 15, 0, -5, s * Math.PI / 2, () => { for (let i = 0; i < 7; i++) { const x = -10.8 + i * 3.6; arco(x, y0 + .05, 0, 1.7, 2.7); arco(x, y1 + .35, 0, 1.6, 2.2); } for (let i = 0; i < 8; i++) o.caixa('pedra', br, -12.6 + i * 3.6, y1 + .3, .12, .6, y2 - y1 - .8, .28); });
    for (const z of [-20, 10]) for (const k of [0, 1]) o.caixa('pedra', br, s * 14.6, [y0, y1 + .3][k], z + (z > 0 ? .08 : -.08), 1.1, [y1 - y0 - .15, y2 - y1 - .8][k], .3); }
  // fundos
  o.em(0, 0, -20, Math.PI, () => { for (let i = 0; i < 6; i++) { const x = -11 + i * 4.4; arco(x, y0 + .05, 0, 1.8, 2.7); arco(x, y1 + .35, 0, 1.6, 2.2); } });
  // alas da fachada
  for (const s of [-1, 1]) for (const x of [11.6]) { arco(s * x, y0 + .05, 10, 2, 2.7); arco(s * x, y1 + .35, 10, 1.8, 2.1); }
  // pórtico: arcos embaixo, colunas pares em cima e frontão
  const zp = 14.6; o.caixa('solido', rosa, 0, y0, 12, 18, y1 - y0, 4.6); o.caixa('solido', rosaE, 0, y0, 12, 18.12, .9, 4.72); for (let i = 0; i < 5; i++) arco(-7.2 + i * 3.6, y0 + .05, zp - .3, 2.1, 2.7); for (let i = 0; i < 6; i++) coluna(-9 + i * 3.6, y0, zp + .25, y1 - y0 - .1, .4);
  o.caixa('pedra', br, 0, y1 - .15, 12.4, 19.6, .5, 6); balaustre(0, y1 + .35, zp + .45, 18.4, .28); for (let i = 0; i < 5; i++) arco(-7.2 + i * 3.6, y1 + .35, 10.02, 1.9, 2.1);
  for (let i = 0; i < 6; i++) for (const d of i === 0 || i === 5 ? [0] : [-.42, .42]) coluna(-9 + i * 3.6 + d, y1 + .35, zp - .25, y2 - y1 - .55, .3);
  o.caixa('pedra', br, 0, y2 - .2, 12.4, 19.8, .75, 6); o.quad('placas', '#ffffff', [-6.4, y2 - .13, 15.42], [6.4, y2 - .13, 15.42], [6.4, y2 + .5, 15.42], [-6.4, y2 + .5, 15.42], UV.teatro);
  const yt = y2 + .55, tri = (z, w, h, cor, frente = true) => o.quad('solido', cor, [-w, yt, z], [w, yt, z], [0, yt + h, z], [0, yt + h, z]);
  tri(15.05, 9.9, 2.9, br); tri(15.12, 8.5, 2.25, rosa); o.quad('pedra', br, [9.9, yt, 9.6], [-9.9, yt, 9.6], [0, yt + 2.9, 9.6], [0, yt + 2.9, 9.6]); for (const s of [-1, 1]) { const a = [s * 10.1, yt, 15.4], b = [0, yt + 3.1, 15.4], c = [0, yt + 3.1, 9.6], d = [s * 10.1, yt, 9.6]; s > 0 ? o.quad('pedra', br, a, d, c, b) : o.quad('pedra', br, d, a, b, c); o.quad('pedra', br, ...(s < 0 ? [[s * 10.1, yt - .1, 15.42], [s * 9.6, yt - .1, 15.42], [0, yt + 2.78, 15.42], [0, yt + 3.15, 15.42]] : [[s * 9.6, yt - .1, 15.42], [s * 10.1, yt - .1, 15.42], [0, yt + 3.15, 15.42], [0, yt + 2.78, 15.42]])); }
  // medalhão e estátuas no alto
  o.disco('ouro', oc, 0, yt + 1.0, 15.2, .85, 0, 6.2832, 20); o.disco('pedra', br, 0, yt + 1.0, 15.25, .6, 0, 6.2832, 18); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.esfera('ouro', oc, s * (1.6 + i * 1.05), yt + .6 - i * .08, 15.16, .5 - i * .07, .32 - i * .05, .08, 8);
  for (const [x, z, y] of [[0, 14.8, yt + 3.0], [-9.6, 14.8, yt], [9.6, 14.8, yt], [-14.8, 10, y2 + 1.3], [14.8, 10, y2 + 1.3]]) { o.caixa('pedra', br, x, y, z, .8, .5, .8); o.cilindro('pedra', br, x, y + .5, z, .3, .16, 1.1, 7); o.esfera('pedra', br, x, y + 1.78, z, .2, .22, .2, 7); }
  // tambor e cúpula
  const zc = 0, R0 = 10.4, yb = 17.4; o.cilindro('solido', rosa, 0, y2 + .3, zc, 10.9, 10.7, yb - y2 - .3, 24); o.cilindro('pedra', br, 0, yb - .35, zc, 11.2, 11.2, .5, 24); o.cilindro('pedra', br, 0, y2 + .35, zc, 11.4, 11.2, .6, 24); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; o.em(Math.sin(a) * 10.8, 0, zc + Math.cos(a) * 10.8, a, () => { if (i % 2) { o.caixa('vidro', '#2d434a', 0, y2 + 1.75, 0, 1.25, 3, .16); o.caixa('pedra', br, 0, y2 + 1.5, -.02, 1.6, 3.4, .16); } else o.caixa('pedra', br, 0, y2 + .9, .02, .55, 4.8, .36); }); }
  const N = 48, M = 14, perf = t => { const a = t * 1.5; return [R0 * Math.pow(Math.max(Math.cos(a), 0), .72), yb + .1 + 10.2 * Math.pow(Math.max(Math.sin(a), 0), .95)]; }, P = [], Nn = [], Uv = [], u = UV.domo, idx = [];
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = P.length / 3; for (const [di, dj] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const t = (j + dj) / M, a = (i + di) / N * 6.2832, [r, y] = perf(t), [r2, yy2] = perf(Math.min(t + .01, 1)), [r1, yy1] = perf(Math.max(t - .01, 0)), nr = yy2 - yy1, ny = r1 - r2, l = Math.hypot(nr, ny) || 1; P.push(Math.sin(a) * r, y, Math.cos(a) * r); Nn.push(Math.sin(a) * nr / l, ny / l, Math.cos(a) * nr / l); Uv.push(u[0] + (u[2] - u[0]) * ((i % 4) + di) / 4, u[1] + (u[3] - u[1]) * t); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const gd = new THREE.BufferGeometry(); gd.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gd.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); gd.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); gd.setIndex(idx); o.poe('domo', gd, '#ffffff', new THREE.Matrix4().makeTranslation(0, 0, zc));
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; for (let j = 0; j < 9; j++) { const [r, y] = perf(j / 9), [q, w] = perf((j + 1) / 9); o.barra('ouro', oc, [Math.sin(a) * (r + .04), y, zc + Math.cos(a) * (r + .04)], [Math.sin(a) * (q + .04), w, zc + Math.cos(a) * (q + .04)], .11); } }
  const yl = yb + 10.15; o.cilindro('ouro', oc, 0, yl - .1, zc, 1.9, 1.7, .4, 16); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; o.cilindro('pedra', br, Math.sin(a) * 1.25, yl + .3, zc + Math.cos(a) * 1.25, .14, .14, 1.6, 6); } o.cilindro('neon', '#ffdf9e', 0, yl + .3, zc, .75, .75, 1.5, 10); o.cilindro('ouro', oc, 0, yl + 1.9, zc, 1.6, 1.5, .25, 16); o.esfera('ouro', oc, 0, yl + 2.1, zc, 1.3, 1.1, 1.3, 12); o.cilindro('ouro', oc, 0, yl + 3, zc, .1, .03, 2, 6); bri(o, 0, yl + 1.1, zc, '#ffd48a', 9);
  // largo: postes de globo, bancos, palmeiras, canteiros
  for (const [x, z] of [[-13, 27], [13, 27], [-27, 27], [27, 27], [-26.5, 4], [26.5, 4], [-26.5, -18], [26.5, -18]]) { o.cilindro('metal', '#274139', x, 0, z, .2, .1, 3.4, 8); o.barra('metal', '#274139', [x - .6, 3.4, z], [x + .6, 3.4, z], .05); for (const d of [-.6, .6]) o.esfera('neon', '#ffe2ad', x + d, 3.65, z, .23, .23, .23, 8); bri(o, x, 3.7, z, '#ffc98a', 5); }
  for (const s of [-1, 1]) { for (const z of [22, 10, -3, -16, -27]) planta(o, 'palmeiras', s * 23, z, 0, 1.05); for (let i = 0; i < 9; i++) planta(o, 'arbustos', s * (10.6 + i * .95), 17.5, 0, .75); o.caixa('pedra', pe, s * 14.4, 0, 17.5, 9.4, .35, 1.7); }
}

// Frente = +Z. Cabe em 52 x 46.
function shopping(o, bri, planta) {
  const br = '#f1f3f4', cz = '#c4cbd0', esc = '#23282e', CORES = ['#19b8c9', '#ff5a7a', '#ffb52e', '#7a5cff', '#2fc98a'];
  const vitrine = (x, y, z, w, h, n) => { o.caixa('vidro', '#24363e', x, y, z, w, h, .12); for (let i = 0; i <= n; i++) o.caixa('metal', '#e6ecee', x - w / 2 + i * w / n, y, z + .1, .12, h, .14); o.caixa('metal', '#e6ecee', x, y + h, z + .1, w + .2, .18, .2); o.caixa('metal', '#e6ecee', x, y + h * .5, z + .1, w, .1, .12); };
  o.caixa('solido', br, 0, 0, -3, 51.6, 11, 39.6); o.caixa('solido', esc, 0, 0, -3, 51.8, 1, 39.8); o.caixa('metal', cz, 0, 11, -3, 52, .5, 40); o.caixa('neon', '#4fe6ff', 0, 10.72, -3, 51.95, .12, 39.95);
  // corpo de cima, deslocado, com painéis perfurados
  o.caixa('solido', '#dfe4e7', -8, 11.4, -6, 30, 3.4, 26); o.caixa('metal', cz, -8, 14.8, -6, 30.4, .3, 26.4); for (let i = 0; i < 5; i++) { o.caixa('metal', '#aab4b9', -16 + i * 5, 15.1, -10 + (i % 2) * 5, 2.8, 1.5, 2.4); o.cilindro('metal', '#7f8a90', -16 + i * 5, 16.6, -10 + (i % 2) * 5, .8, .8, .2, 10); }
  // clarabóia
  for (const s of [-1, 1]) o.caixa('vidro', '#31505a', 16 + s * 2, 11.6, -4, 4.6, .14, 22, 0, 0, -s * .55); 
  // frente esquerda: telão; direita: vitrine de dois andares
  const zf = 16.85; o.caixa('metal', esc, -17.8, 3.9, zf + .3, 13.4, 7.0, .6); o.quad('placas', '#ffffff', [-24.2, 4.2, zf + .63], [-11.4, 4.2, zf + .63], [-11.4, 10.6, zf + .63], [-24.2, 10.6, zf + .63], UV.led1); vitrine(-17.8, .1, zf + .05, 14, 3.3, 7);
  vitrine(18, .1, zf + .05, 14.4, 4.4, 6); for (let i = 0; i < 9; i++) { const h = 4.8 + (i % 3) * .5; o.caixa('solido', CORES[i % 5], 11.7 + i * 1.6, 4.9, zf + .25 + (i % 2) * .2, 1.35, 10.9 - h + (i % 2) * .4, .5); }
  // átrio de vidro redondo
  const n = 18, Rx = 10, Rz = 5.6, pt = (i, r = 1) => { const a = Math.PI * i / n; return [-Math.cos(a) * Rx * r, zf + Math.sin(a) * Rz * r]; };
  for (let i = 0; i < n; i++) { const [xa, za] = pt(i), [xb, zb] = pt(i + 1); if (i > 5 && i < 12) { o.quad('vidro', '#2a424b', [xa, 3.6, za], [xb, 3.6, zb], [xb, 12, zb], [xa, 12, za]); } else o.quad('vidro', '#2a424b', [xa, 0, za], [xb, 0, zb], [xb, 12, zb], [xa, 12, za]); for (const y of [3.5, 6.3, 9.1]) o.barra('metal', '#eef3f4', [xa, y, za], [xb, y, zb], .07); o.quad('metal', br, [xa * 1.04, 12, zf + (za - zf) * 1.06], [xb * 1.04, 12, zf + (zb - zf) * 1.06], [xb * 1.04, 13, zf + (zb - zf) * 1.06], [xa * 1.04, 13, zf + (za - zf) * 1.06]); o.quad('neon', '#ffffff', [xa * 1.045, 12.05, zf + (za - zf) * 1.07], [xb * 1.045, 12.05, zf + (zb - zf) * 1.07], [xb * 1.045, 12.2, zf + (zb - zf) * 1.07], [xa * 1.045, 12.2, zf + (za - zf) * 1.07]); o.quad('metal', cz, [xa * 1.04, 13, zf + (za - zf) * 1.06], [xb * 1.04, 13, zf + (zb - zf) * 1.06], [0, 13, zf], [0, 13, zf]); o.quad('metal', cz, [xb * 1.04, 12, zf + (zb - zf) * 1.06], [xa * 1.04, 12, zf + (za - zf) * 1.06], [0, 12, zf], [0, 12, zf]); }
  for (let i = 0; i <= n; i++) { const [xa, za] = pt(i, 1.01); if (i <= 6 || i >= 12) o.cilindro('metal', '#eef3f4', xa, 0, za, .09, .09, 12, 5); else o.cilindro('metal', '#eef3f4', xa, 3.5, za, .09, .09, 8.5, 5); }
  // entrada: marquise, portas e interior aceso
  o.caixa('solido', '#efe2c8', 0, 0, zf + 1.2, 13, 3.5, .2); o.caixa('neon', '#ffe6b8', 0, 3.35, zf + 3, 8, .1, 3.6); o.caixa('metal', esc, 0, 3.5, zf + 4.6, 9.4, .35, 3); o.quad('placas', '#ffffff', [-4, 3.5, zf + 6.12], [4, 3.5, zf + 6.12], [4, 4.35, zf + 6.12], [-4, 4.35, zf + 6.12], UV.entrada); for (const x of [-3, 0, 3]) o.caixa('metal', '#dfe6e8', x, 0, zf + 5.3, .12, 3.5, .12); for (let i = 0; i < 4; i++) { o.cilindro('solido', '#5b6b55', -4.8 + i * 3.2, 0, zf + 2.2, .4, .5, .7, 8); planta(o, 'arbustos', -4.8 + i * 3.2, zf + 2.2, .65, .5); }
  o.caixa('metal', '#dfe6e8', 0, 13, zf + 2.4, 17, .3, .8); o.letras(UV.shopping, '#ff4d74', '#7d1f38', 0, 13.25, zf + 2.3, 18, 3.6, .55);
  // laterais: aletas coloridas, faixa de vidro e telão
  for (const s of [-1, 1]) o.em(s * 25.8, 0, -3, s * Math.PI / 2, () => { vitrine(0, 1.1, .02, 34, 3, 12); for (let i = 0; i < 22; i++) o.caixa('solido', i % 4 ? br : CORES[(i >> 2) % 5], -16.8 + i * 1.6, 4.9, .3, .32, 5.7, .7); for (let i = 0; i < 6; i++) o.caixa('neon', ['#4fe6ff', '#ff5a9a', '#ffd35c'][i % 3], -14 + i * 5.6, 5, .08, .12, 5.4, .1); o.caixa('metal', esc, 0, 5, .55, 10.6, 5.9, .5); const w = s > 0 ? UV.led2 : UV.led3; o.quad('placas', '#ffffff', [-5.1, 5.15, .82], [5.1, 5.15, .82], [5.1, 10.75, .82], [-5.1, 10.75, .82], w); });
  // fundos: docas
  o.em(0, 0, -22.8, Math.PI, () => { for (let i = 0; i < 5; i++) { o.caixa('solido', '#ffbf2b', -20 + i * 10, 0, .02, 6.4, 4.2, .16); for (let k = 0; k < 9; k++) o.caixa('metal', k % 2 ? '#a9b3b8' : '#8b969c', -20 + i * 10, .05 + k * .43, .12, 5.8, .43, .1); o.caixa('neon', '#ffcf8a', -20 + i * 10, 4.6, .2, 1.4, .1, .3); } o.caixa('metal', esc, 0, 6.2, .1, 13, 2.9, .3); o.quad('placas', '#ffffff', [-6.3, 6.3, .28], [6.3, 6.3, .28], [6.3, 9, .28], [-6.3, 9, .28], UV.est); });
  // calçada
  for (const s of [-1, 1]) { for (const z of [27, 14, 0, -14, -27]) planta(o, 'palmeiras', s * 30, z, 0, .95); for (const x of [13, 20]) { o.caixa('solido', '#e9ecee', s * x, 0, 26.6, 4.6, .55, 1.3); for (let i = 0; i < 5; i++) planta(o, 'arbustos', s * x - 1.7 + i * .85, 26.6, .5, .6); } }
  o.caixa('metal', '#1d3fae', 28, 0, 28, .3, 6.2, 2.2); for (const s of [-1, 1]) o.em(28 + s * .17, 0, 28, s * Math.PI / 2, () => { o.quad('placas', '#ffffff', [-1.05, 5, 0], [1.05, 5, 0], [1.05, 5.9, 0], [-1.05, 5.9, 0], UV.est); });
}

// Anfiteatro: praça redonda na areia, palco e concha sobre a água (de z -146 para lá, onde ninguém anda a pé), arquibancadas nas pontas.
function pontaNegra(o, bri) {
  const cx = 47, cz = -139.6, br = '#fbf4e8'; for (const [r, y, c] of [[12.6, .045, '#cdbfa6'], [11.8, .05, '#f3ead8'], [9.4, .055, '#4b4a4a'], [8.6, .06, '#f3ead8'], [6, .065, '#4b4a4a'], [5.2, .07, '#e9b04a'], [2.2, .075, '#c2574a']]) { const g = new THREE.CircleGeometry(r, 40); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.max(-6.6, Math.min(6.6, P.getZ(i)))); o.poe('pedra', g, c, new THREE.Matrix4().makeTranslation(cx, y, cz)); }
  o.cilindro('pedra', '#b9ab93', cx, -.9, -152.4, 12.4, 12.2, 1.6, 32); o.caixa('pedra', '#c9b48e', cx, -.9, -149, 24.6, 1.6, 5.4); o.cilindro('solido', '#a8683a', cx, .7, -152.4, 11.6, 11.6, .06, 32); for (let i = 0; i < 20; i++) o.caixa('neon', i % 2 ? '#ffd27a' : '#48e0e8', cx - 11.4 + i * 1.2, .3, -146.27, .9, .09, .06);
  // concha: arcos que diminuem para o fundo
  const A = 6, S = 18, arco = i => { const t = i / (A - 1); return { r: 11 - t * 4.6, h: 10.4 - t * 5.4, z: -148.5 - t * 10.5 }; }, p = (i, k) => { const q = arco(i), a = Math.PI * k / S; return [cx - Math.cos(a) * q.r, .7 + Math.sin(a) * q.h, q.z]; };
  for (let i = 0; i < A; i++) { for (let k = 0; k < S; k++) { o.barra(i ? 'pedra' : 'solido', i ? br : '#fff', p(i, k), p(i, k + 1), i ? .13 : .34); if (i === 0) { const [a, b] = [p(0, k), p(0, k + 1)]; a[2] += .34; b[2] += .34; o.barra('neon', k % 2 ? '#ffe2a8' : '#7ff0ff', a, b, .06); } if (i < A - 1) { const a = p(i, k), b = p(i, k + 1), c = p(i + 1, k + 1), d = p(i + 1, k), cor = i % 2 ? '#ffffff' : '#ece4d4'; o.quad('solido', cor, a, b, c, d); o.quad('solido', ['#f6d9a8', '#f2c27a'][i % 2], d, c, b, a); } } }
  { const q = arco(A - 1); const g = new THREE.CircleGeometry(1, 18, 0, Math.PI); for (const f of [1, -1]) o.poe('solido', g, '#e58a5c', new THREE.Matrix4().makeRotationY(f > 0 ? 0 : Math.PI).scale(new THREE.Vector3(q.r, q.h, 1)).setPosition(cx, .7, q.z)); }
  for (const x of [-5, 0, 5]) { o.caixa('neon', '#fff0c8', cx + x, 9.2 - Math.abs(x) * .28, -149.6, .7, .3, .4); bri(o, cx + x, 8.8 - Math.abs(x) * .28, -149.2, '#ffd8a0', 7); }
  o.caixa('solido', '#12303c', cx, .7, -147.5, 18.6, 3.3, .22); o.caixa('neon', '#7ff0ff', cx, 4.0, -147.5, 18.6, .08, .26); o.letras(UV.pontanegra, '#ffffff', '#dfe9ea', cx, .85, -147.3, 17.6, 2.9, .55);
  // arquibancadas curvas dos dois lados
  for (const s of [-1, 1]) for (let d = 0; d < 5; d++) for (let k = 0; k < 7; k++) { const a = .48 + k * .1, r = 16.4 + d * 1.25; o.caixa('pedra', d % 2 ? '#e9dcc4' : '#d8c7a8', cx + s * Math.cos(a) * r, -.9, -139 - Math.sin(a) * r, 1.3, 1.5 + d * .45, .1 * r + .12, 0, s * a); }
  // guarda-sóis, redes de lampadinha e duchas
  [[28, -136.4], [31.5, -139.6], [27, -141.4], [64, -141], [66.5, -136.6], [70.5, -139.4], [75, -136.8], [77, -141.4]].forEach(([x, z], i) => o.em(x, 0, z, 0, () => guardaSol(o, 0, 0, ['#ff5d5d', '#1fb5ad', '#ffb52e', '#7a5cff'][i % 4], '#fffaf0'))); 
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const x = cx + s * 12.9, z = -134.4 - k * 9.6; o.cilindro('metal', '#e9eeec', x, 0, z, .1, .07, 5, 6); let ant = null; for (let i = 0; i <= 9; i++) { const t = i / 9, q = [x - s * t * 12.9, 5 + t * 1.6 - Math.sin(t * Math.PI) * 1.1, z + (-139 - z) * t]; if (ant) o.barra('solido', '#2a2a2a', ant, q, .012); if (i && i < 9) { o.esfera('neon', ['#ffcf7a', '#ff8a7a', '#8ff0ff'][i % 3], q[0], q[1] - .12, q[2], .1, .12, .1, 6); bri(o, q[0], q[1] - .12, q[2], ['#ffb45a', '#ff7a6a', '#7fe8ff'][i % 3], 1.5); } ant = q; } }
  o.cilindro('metal', '#e9eeec', cx, 0, -139, .12, .08, 6.6, 6); o.esfera('neon', '#ffe2ad', cx, 6.75, -139, .28, .28, .28, 8);
}

function pier(o, bri) {
  const x = -56, tab = ['#a9774a', '#b98656', '#98683f', '#b07f52'], boia = (X, Y, Z, ry) => o.em(X, Y, Z, ry, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832; o.barra('solido', (i >> 1) % 2 ? '#fff' : '#ff5a2e', [Math.cos(a) * .36, Math.sin(a) * .36, 0], [Math.cos(b) * .36, Math.sin(b) * .36, 0], .1); } });
  for (let z = -133.1, i = 0; z > -150; z -= .5, i++) o.caixa('solido', tab[i * 7 % 4], x, .02, z, 3.3, .1, .46); for (let X = -63, i = 0; X <= -49; X += .5, i++) o.caixa('solido', tab[i * 5 % 4], X, .02, -153, .46, .1, 6); for (const s of [-1, 1]) o.caixa('solido', '#6d4629', x + s * 1.6, -.12, -141.6, .16, .16, 17);
  for (let z = -138; z >= -150; z -= 6) for (const s of [-1, 1]) { o.cilindro('solido', '#5b3a22', x + s * 1.75, -1.4, z, .17, .16, 2.5, 7); o.cilindro('solido', '#fff', x + s * 1.75, 1.0, z, .18, .18, .14, 7); if (z > -150) o.barra('solido', '#e9dcc0', [x + s * 1.75, .95, z], [x + s * 1.75, .95, z - 6], .035); if (z !== -138) { o.esfera('neon', '#ffe0a0', x + s * 1.75, 1.3, z, .15, .15, .15, 7); bri(o, x + s * 1.75, 1.3, z, '#ffc57a', 3); } }
  for (const [X, Z] of [[-63, -150.2], [-63, -155.8], [-49, -150.2], [-49, -155.8], [-56, -155.8]]) { o.cilindro('solido', '#5b3a22', X, -1.4, Z, .2, .18, 2.6, 7); o.cilindro('solido', '#ff5a2e', X, 1.1, Z, .21, .21, .2, 7); }
  // guarita coberta com o letreiro
  for (const [X, Z] of [[-59, -151], [-53, -151], [-59, -155], [-53, -155]]) o.cilindro('solido', '#fff6e4', X, .1, Z, .11, .11, 3, 7); const cor = ['#19a7bd', '#fff6e4']; for (let i = 0; i < 12; i++) { const a = -60 + i * 8 / 12, b = a + 8 / 12, c = cor[i % 2]; o.quad('solido', c, [a, 2.9, -149.6], [b, 2.9, -149.6], [b, 4.3, -153], [a, 4.3, -153]); o.quad('solido', c, [b, 2.9, -156.4], [a, 2.9, -156.4], [a, 4.3, -153], [b, 4.3, -153]); o.quad('solido', '#d8c9a8', [b, 2.86, -149.6], [a, 2.86, -149.6], [a, 4.26, -153], [b, 4.26, -153]); o.quad('solido', '#d8c9a8', [a, 2.86, -156.4], [b, 2.86, -156.4], [b, 4.26, -153], [a, 4.26, -153]); }
  for (const f of [0, 1]) o.em(x, 0, f ? -155.2 : -150.7, f ? Math.PI : 0, () => { o.caixa('metal', '#083f50', 0, 2.95, 0, 5.4, 1.32, .14); o.quad('placas', '#ffffff', [-2.6, 3.0, .08], [2.6, 3.0, .08], [2.6, 4.22, .08], [-2.6, 4.22, .08], UV.pier); });
  // portal na entrada, visto da avenida
  for (const s of [-1, 1]) o.cilindro('solido', '#fff6e4', x + s * 1.9, 0, -133.4, .13, .13, 3.6, 8); o.caixa('metal', '#083f50', x, 3.1, -133.4, 4.8, 1.18, .16); for (const f of [0, 1]) o.em(x, 0, -133.4, f ? Math.PI : 0, () => o.quad('placas', '#ffffff', [-2.3, 3.15, .09], [2.3, 3.15, .09], [2.3, 4.23, .09], [-2.3, 4.23, .09], UV.pier));
  boia(-57.9, 1, -141, Math.PI / 2); boia(-54.1, 1, -147, Math.PI / 2); boia(-56, 1.6, -155.3, 0); o.caixa('solido', '#e84a3a', -61.4, .12, -153.6, 1, 1.3, .8); for (const [X, c] of [[-51.4, '#ffd23d'], [-50.5, '#ff5a7a'], [-49.8, '#2ec4b6']]) o.caixa('solido', c, X, .12, -153.4, .55, .75, .35, 0, X); // coletes
}

function flutuante(o, bri) {
  const mad = ['#9a6a40', '#a97748', '#8a5c36'], az = '#1c9aa6', br = '#fff6e2'; for (let i = 0; i < 9; i++) o.cilindro('solido', i % 2 ? '#5a3b24' : '#6b482c', -8.8 + i * 2.2, -6.0, 0, .48, .42, 12, 8, Math.PI / 2); // toras
  for (let i = 0; i < 40; i++) o.caixa('solido', mad[i * 7 % 3], -9.75 + i * .5, .42, 0, .47, .12, 11);
  // casa de tábua, com varanda na frente
  o.caixa('solido', az, 1, .54, -2.2, 14, 2.9, 5.4); for (let i = 0; i < 29; i++) o.caixa('solido', i % 2 ? '#168591' : '#23aab6', -5.9 + i * .49, .54, .52, .42, 2.9, .06); for (const x of [-3.6, 5.6]) { o.caixa('solido', br, x, 1.3, .56, 1.7, 1.4, .1); o.caixa('vidro', '#2d434a', x, 1.42, .6, 1.4, 1.15, .08); o.caixa('solido', br, x, 1.42, .66, .08, 1.15, .05); } o.caixa('solido', br, 1, .54, .56, 1.6, 2.5, .1); o.caixa('solido', '#d8662e', 1, .54, .6, 1.3, 2.35, .1);
  // telhado de zinco ondulado, duas águas
  for (let i = 0; i < 36; i++) { const a = -8.6 + i * .53, b = a + .53, c = i % 2 ? '#c8573a' : '#b04a31'; o.quad('metal', c, [a, 3.1, 4.2], [b, 3.1, 4.2], [b, 5.2, -2], [a, 5.2, -2]); o.quad('metal', c, [b, 3.3, -5.4], [a, 3.3, -5.4], [a, 5.2, -2], [b, 5.2, -2]); o.quad('solido', '#caa77a', [b, 3.04, 4.2], [a, 3.04, 4.2], [a, 5.14, -2], [b, 5.14, -2]); }
  for (const s of [-1, 1]) { const X = 1 + s * 7; s > 0 ? o.quad('solido', az, [X, 3.4, .5], [X, 3.4, -4.9], [X, 5.1, -2], [X, 5.1, -2]) : o.quad('solido', az, [X, 3.4, -4.9], [X, 3.4, .5], [X, 5.1, -2], [X, 5.1, -2]); }
  for (const x of [-8.2, -4, 0.8, 5.4, 10]) o.cilindro('solido', br, Math.min(x, 9.6), .54, 3.9, .09, .09, 2.65, 7);
  // redes
  [['#ff5d5d', -6.1], ['#ffd23d', 3.1], ['#7a5cff', 7.5]].forEach(([c, x]) => { for (let k = 0; k < 8; k++) { const f = q => [x - 1.7 + q * 3.4 / 8, 2.4 - Math.sin(q / 8 * Math.PI) * 1.25]; const [a, ya] = f(k), [b, yb] = f(k + 1); o.quad('solido', k % 2 ? c : '#fff4dc', [a, ya, 3.2], [b, yb, 3.2], [b, yb + .12, 2.4], [a, ya + .12, 2.4]); o.quad('solido', k % 2 ? c : '#fff4dc', [a, ya + .12, 2.4], [b, yb + .12, 2.4], [b, yb, 3.2], [a, ya, 3.2]); o.quad('solido', c, [a, ya, 3.21], [b, yb, 3.21], [b, yb + .3, 3.25], [a, ya + .3, 3.25]); } });
  o.caixa('metal', '#4a2c17', .8, 3.35, 4.35, 7.4, 1.76, .14); o.quad('placas', '#ffffff', [-2.8, 3.4, 4.44], [4.4, 3.4, 4.44], [4.4, 5.05, 4.44], [-2.8, 5.05, 4.44], UV.flutuante); for (let i = 0; i < 12; i++) { const x = -8 + i * 1.6; o.esfera('neon', ['#ffcf7a', '#ff9a7a', '#9ff0c0'][i % 3], x, 2.95 - (i % 2) * .16, 4.3, .1, .12, .1, 6); bri(o, x, 2.9, 4.4, ['#ffb45a', '#ff8a6a', '#7fe8b0'][i % 3], 1.9); }
  // mesa, vasos, boias de atracação, canoa e bandeirinhas
  for (const x of [-9, 9.2]) { o.cilindro('solido', '#c9683a', x, .54, 4.7, .32, .4, .6, 9); o.esfera('solido', '#3f8a35', x, 1.5, 4.7, .5, .55, .5, 8); } o.cilindro('solido', '#e9b04a', -8.4, 1.2, 0, .7, .7, .07, 12); o.cilindro('solido', '#8a5c36', -8.4, .54, 0, .08, .08, .7, 6); for (const a of [0, 2.1, 4.2]) o.cilindro('solido', '#e84a5f', -8.4 + Math.cos(a) * 1.05, .54, Math.sin(a) * 1.05, .22, .22, .45, 8);
  for (const x of [-9, -3, 3, 9]) for (let k = 0; k < 3; k++) o.barra('solido', '#1d1f24', [x + Math.cos(k * 2.1) * .3, .1, 5.65], [x + Math.cos(k * 2.1 + 2.1) * .3, .1 + k * .1, 5.65], .13);
  for (let i = 0; i < 9; i++) { const t = (i - 4) / 4, w = .5 * (1 - t * t) + .08; o.caixa('solido', i % 3 ? '#e0a030' : '#d23c3c', 11.6, .12 + t * t * .35, -1 + t * 2.9, w * 2, .42, .76); } // canoa
  // vitórias-régias
  for (let i = 0; i < 17; i++) { const a = 2.3 + i * .31 + rnd() * .2, r = 13 + rnd() * 7, X = Math.cos(a) * r * 1.15, Z = -Math.abs(Math.sin(a) * r) * .72 - 5 + (i % 5) * 1.3, s = .8 + rnd() * .75; if (Math.abs(X) < 11.5 && Z > -7.2) continue; vitoria(o, X, Z, s, i % 3 === 0); }
}
function vitoria(o, x, z, r, flor) { const g = new THREE.CircleGeometry(r, 16, .15, 5.98); g.rotateX(-Math.PI / 2); o.poe('pedra', g, '#5d9a3a', new THREE.Matrix4().makeTranslation(x, .06, z)); const G = new THREE.CircleGeometry(r * .72, 14, .15, 5.98); G.rotateX(-Math.PI / 2); o.poe('pedra', G, '#79b548', new THREE.Matrix4().makeTranslation(x, .075, z)); for (let i = 0; i < 14; i++) { const a = .15 + i / 14 * 5.98, b = .15 + (i + 1) / 14 * 5.98, p = [x + Math.cos(a) * r, .04, z - Math.sin(a) * r], q = [x + Math.cos(b) * r, .04, z - Math.sin(b) * r], P = [p[0], .2, p[2]], Q = [q[0], .2, q[2]]; o.quad('pedra', '#a34a4a', p, q, Q, P); o.quad('pedra', '#6fa845', q, p, P, Q); } if (flor) for (let k = 0; k < 7; k++) { const a = k * .9; o.esfera('solido', k % 2 ? '#ffd3e0' : '#ff9ec0', x + r * .3 + Math.cos(a) * .13, .24, z + Math.sin(a) * .13, .1, .2, .1, 6); } }

function placaEncontro(o, bri) {
  for (let i = 0; i < 16; i++) o.caixa('solido', ['#a9774a', '#98683f'][i % 2], -6.6 + i * .88, .3, 0, .84, .14, 4); for (const s of [-1, 1]) { o.cilindro('solido', '#ff7a2e', -7.2, -.2 - 7.2 + 7.2, s * 1.5, .01, .01, .01, 3); for (let i = 0; i < 6; i++) o.caixa('solido', i % 2 ? '#fff' : '#ff6a2e', -5.8 + i * 2.32, -.35, s * 1.5, 2.3, .66, .8); }
  for (const s of [-1, 1]) { o.cilindro('solido', '#fff6e4', s * 6, .4, -.6, .18, .16, 6.4, 9); o.cilindro('metal', '#ffb52e', s * 6, 6.8, -.6, .3, .05, .6, 9); o.esfera('neon', '#ffe0a0', s * 6, 7.5, -.6, .24); bri(o, s * 6, 7.5, -.6, '#ffcf8a', 7); }
  o.caixa('metal', '#0d2026', 0, 4.2, -.6, 12, 2.0, .26); for (const f of [0, 1]) o.em(0, 0, -.6, f ? Math.PI : 0, () => o.quad('placas', '#ffffff', [-5.85, 4.35, .15], [5.85, 4.35, .15], [5.85, 6.0, .15], [-5.85, 6.0, .15], UV.encontro));
  for (const [x, z] of [[-30, 32], [26, 45], [-8, -34], [58, 78]]) { o.cilindro('solido', '#ff6a2e', x, -.3, z, .7, .55, 1.1, 10); o.cilindro('solido', '#fff', x, .3, z, .62, .58, .24, 10); o.cilindro('metal', '#ddd', x, .8, z, .06, .05, 1.2, 5); o.esfera('neon', '#ffdc7a', x, 2.05, z, .16, .16, .16, 7); bri(o, x, 2.05, z, '#ffd070', 5, 1); }
}

// Rampa: sobe em +Z local, de z = -comp/2 (rente ao chão) até +comp/2 (altura alt). Listras em V apontam o caminho.
function rampa(o, { x, z, h, comp, larg, alt }, y0, bri) {
  o.em(x, y0 < 0 ? 0 : .01, z, h, () => {
    const C = comp / 2, W = larg / 2, n = 7, y = t => alt * t, Z = t => -C + comp * t, A = '#ff6a1f', B = '#e6dccb', pe = Math.min(y0, 0) - (y0 < 0 ? .5 : 0);
    // piso em V: cada metade é um paralelogramo recortado nas pontas
    const fx = (s, t0, t1, cor) => { const v = .1, c = t => Math.min(1, Math.max(0, t)), P = (X, t) => [X, y(c(t)) + .012, Z(c(t))]; const a = P(0, t0 + v), b = P(s * W, t0), d = P(s * W, t1), e = P(0, t1 + v); s > 0 ? o.quad('alerta', cor, b, a, e, d) : o.quad('alerta', cor, a, b, d, e); };
    for (let i = -1; i < n; i++) for (const s of [-1, 1]) fx(s, i / n, (i + 1) / n, i % 2 ? A : B); 
    for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, cor = i % 2 ? '#1a1c20' : '#ffc42b', p = [s * W, pe, Z(a)], q = [s * W, pe, Z(b)], r = [s * W, y(b), Z(b)], t = [s * W, y(a), Z(a)]; s > 0 ? o.quad('alerta', cor, q, p, t, r) : o.quad('alerta', cor, p, q, r, t); }
      o.barra('neon', y0 < 0 ? '#36f0ff' : '#ffb01f', [s * W, y(0) + .06, Z(0)], [s * W, y(1) + .06, Z(1)], .07); bri(o, s * W, alt + .1, C, y0 < 0 ? '#36f0ff' : '#ffa030', 5); bri(o, s * W, .1, -C, y0 < 0 ? '#36f0ff' : '#ffa030', 3); }
    for (let i = 0; i < 6; i++) { const a = -W + i * larg / 6, b = a + larg / 6; o.quad('alerta', i % 2 ? '#1a1c20' : '#ffc42b', [a, pe, C], [b, pe, C], [b, alt, C], [a, alt, C]); } o.barra('neon', y0 < 0 ? '#36f0ff' : '#ffb01f', [-W, alt + .06, C], [W, alt + .06, C], .07);
    if (y0 < 0) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) o.caixa('alerta', i % 2 ? '#fff' : '#ff5a2e', s * (W + .3), -.5, -C + (i + .5) * comp / 5, .55, .62, comp / 5); // boias
  });
}

// Placas acesas nas fachadas comuns: lâminas verticais e letreiros de cobertura
function letreirosDeRua(o, mapa, bri) {
  const r = sorteio(2024), COR = ['#ff5fa8', '#ffb03a', '#8dff6a', '#5ff0ff', '#ffe45c', '#ff7a5c', '#c78cff', '#dff4ff']; let c = 0;
  for (const p of mapa.PREDIOS) { if (p.tipo !== 'predio') continue; const bx = Math.round((p.x + 40) / 80) * 80 - 40, bz = Math.round(p.z / 80) * 80, sx = Math.sign(p.x - bx), sz = Math.sign(p.z - bz);
    for (const [ry, m, w] of [[sz > 0 ? 0 : Math.PI, p.d / 2, p.w], [sx > 0 ? Math.PI / 2 : -Math.PI / 2, p.w / 2, p.d]]) { if (r() < .28) continue;
      o.em(p.x, 0, p.z, ry, () => { const k = c++ % 8, lado = r() < .5 ? -1 : 1, x = lado * (w / 2 - .9), h = Math.min(6.2, p.h - 5.5), y = 4.9; if (h < 3.5) return; const l = h * .3; o.caixa('metal', '#14161c', x, y, m + 1.25 + l / 2 - .3, .3, h, l + .1);
        for (const s of [-1, 1]) o.em(x + s * .16, 0, m + .95 + l / 2, s * Math.PI / 2, () => o.quad('placas', '#ffffff', [-l / 2, y + .05, 0], [l / 2, y + .05, 0], [l / 2, y + h - .05, 0], [-l / 2, y + h - .05, 0], UV['v' + k])); for (const q of [.7, h - .7]) o.barra('metal', '#333', [x, y + q, m], [x, y + q, m + 1.1], .05); bri(o, x, y + h + .1, m + 1.2 + l / 2, COR[k], 3.5); }); }
    if (p.h > 14 && r() < .4) o.em(p.x, p.h + .9, p.z, sz > 0 ? 0 : Math.PI, () => { const k = c % 4, w = 9.5, h = w * (k < 2 ? .238 : .18), z = p.d / 2 - .5; for (const s of [-3.6, 0, 3.6]) o.barra('metal', '#3a3f45', [s, 0, z - .2], [s, 1.2 + h, z - .2], .08); o.caixa('metal', '#1b1e24', 0, 1.1, z - .1, w + .2, h + .2, .12); o.quad('placas', '#ffffff', [-w / 2, 1.2, z], [w / 2, 1.2, z], [w / 2, 1.2 + h, z], [-w / 2, 1.2 + h, z], UV['h' + k]); });
  }
}
