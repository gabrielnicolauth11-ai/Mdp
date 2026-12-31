// Carros inventados: conversível clássico, esportivo, hatch, elétrico, picape, e os do trânsito (sedan e perseguidor).
// Lataria por seções ao longo de z; peças de frente e traseira são projetadas na chapa, então faróis e grades seguem a curva.
import { CELULAR, MAXIMO } from '../aparelho.js';
import { U } from '../grafico/util.js';
import { THREE, mergeGeometries, PI, sin, cos, abs, max, min, hypot, exp, sqrt, V, mistura, lim, rampa, gauss, LADOS, tabela, curva, superficie, tubo, esfera, espelha, unico, texCanvas, matGeral, memo, Montador, mescla, escurece } from './base.js';
import { MODELOS, casco } from './modelos.js';
import { VEICULOS } from './veiculos.js';
import { vesteLeve } from './leve.js';

export const RAIO = .335;
/** Meia seção da lataria: 8 pontos do rodapé ao centro do capô. d = [meiaLargura, ombro, centro, rodapé]. */
const LATARIAS = {
  conversivel: { eixos: [1.29, -1.28], raio: RAIO, chao: .155, arco: .372, bicoF: .20, bicoT: .20, extras: [-1.12, .70], perfil: [[.935, 0], [.975, .12], [.985, .36], [.985, .62], [1, .80], [.955, .985], [.80, 1.42], [.42, 1.88], [0, 2]],
    linhas: [[-2.17, .70, .57, .60, .40], [-2.12, .76, .665, .70, .36], [-1.95, .835, .765, .80, .31], [-1.60, .885, .835, .885, .245], [-1.28, .900, .862, .920, .215], [-.90, .882, .848, .925, .195], [-.30, .858, .812, .900, .19], [.30, .858, .820, .900, .19], [.75, .874, .848, .935, .195], [1.29, .895, .852, .925, .215], [1.65, .875, .812, .868, .245], [1.95, .820, .725, .765, .30], [2.12, .755, .625, .655, .35], [2.17, .70, .545, .565, .39]] },
  sedan: { eixos: [1.28, -1.26], arco: .39, linhas: [[-2.10, .66, .66, .69, .40], [-2.02, .78, .80, .85, .32], [-1.8, .85, .88, .93, .26], [-1.26, .88, .90, .95, .22], [-.4, .87, .885, .93, .20], [.5, .87, .880, .93, .20], [1.0, .88, .865, .925, .20], [1.5, .87, .820, .875, .24], [1.85, .81, .755, .795, .30], [2.02, .73, .69, .72, .35], [2.10, .62, .60, .62, .41]] },
};
const XS = [.925, .985, 1, .975, .905, .76, .40, 0], YS = [.28, .56, .87];
function secaoLataria(F, z) {
  const [w, s, c, r] = tabela(F.linhas, z), R = F.raio || RAIO, x = F.xs || XS, ys = F.ys || YS; let b = r; for (const e of F.eixos) { const d = abs(z - e); if (d < F.arco) b = max(b, R + sqrt(F.arco ** 2 - d * d)); }
  const q1 = mistura(r, s, ys[0]), q2 = mistura(r, s, ys[1]), q3 = mistura(r, s, ys[2]), y = [b, max(q1, b + .010), max(q2, b + .020), max(q3, b + .030), max(s - .004, b + .040), mistura(s, c, .48), mistura(s, c, .88), c]; const livre = [r, q1, q2, q3, s - .004].map((q, i) => [q, x[i]]); // perfil sem o arco: a lateral não ondula em volta da roda
  return y.map((q, i) => [(i < 4 ? tabela(livre, q)[0] : x[i]) * w, q]);
}
/** Lataria inteira como grade; buraco(k, z) diz quais faces tirar (cabine, caçamba). */
export function lataria(F, porMeia, extras, passos, buraco) {
  const z0 = F.linhas[0][0], z1 = F.linhas.at(-1)[0], zs = new Set(extras); for (let i = 0; i <= passos; i++) zs.add(mistura(z0, z1, i / passos)); for (const d of [.025, .07]) { zs.add(z0 + d); zs.add(z1 - d); }
  const na = passos > 15 ? 10 : 6; for (const e of F.eixos) { for (let i = 0; i <= na; i++) zs.add(e - cos(i / na * PI) * F.arco); zs.add(e - F.arco - .004); zs.add(e + F.arco + .004); }
  const L = [...zs].sort((a, b) => a - b).filter((z, i, l) => !i || z - l[i - 1] > .0035), nu = porMeia * 2, nv = L.length - 1, meia = (z, k) => curva(secaoLataria(F, z), k); // k: 0 rodapé, 1 centro
  const g = superficie(nu, nv, (u, v) => { const z = L[Math.round(v * nv)], k = 1 - abs(u * 2 - 1), [x, y] = meia(z, k); return [u < .5 ? x : -x, y, z]; }, { filtro: buraco && ((i, j) => { const k = 1 - abs((i + .5) / nu * 2 - 1), z = (L[j] + L[j + 1]) / 2; return !buraco(k, z); }) });
  const tampas = [z0, z1].map(z => superficie(nu, 1, (u, v) => { const k = 1 - abs(u * 2 - 1), [x, y] = meia(z, k); return v === (z > 0 ? 0 : 1) ? [u < .5 ? x : -x, y, z] : [0, meia(z, 0)[1], z + Math.sign(z) * .004]; }));
  const memoria = new Map(), contorno = z => { const c = Math.round(z * 500); if (!memoria.has(c)) memoria.set(c, Array.from({ length: 25 }, (_, i) => meia(c / 500, i / 24))); return memoria.get(c); };
  const largura = (z, y) => { const c = contorno(z); let w = -1; for (let i = 0; i < 24; i++) { const [xa, ya] = c[i], [xb, yb] = c[i + 1]; if ((ya - y) * (yb - y) <= 0 && ya !== yb) w = max(w, mistura(xa, xb, (y - ya) / (yb - ya))); } return w; };
  /** z da chapa na frente (s=1) ou atrás (s=-1) para um x,y. */
  const face = (x, y, s) => { let a = s > 0 ? F.eixos[0] : F.eixos[1], b = s > 0 ? z1 : z0; if (largura(b, y) >= abs(x)) return b; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (largura(m, y) >= abs(x)) a = m; else b = m; } return a; };
  return { pecas: [g, ...tampas], z0, z1, meia, largura, face, ponto: (z, k, s = 1, sai = 0) => { const [x, y] = meia(z, k); return V(s * (x + sai), y, z); },
    /** Peça colada na frente/traseira: cantos [x,y] em ordem, com volume. */
    placa: (c, s, { sai = .006, nu = 8, nv = 3, gordo = 0, aro = 0 } = {}) => superficie(nu, nv + 2, (u, v) => { const j = Math.round(v * (nv + 2)), q = lim((j - 1) / nv), a = [mistura(c[0][0], c[1][0], u), mistura(c[0][1], c[1][1], u)], b = [mistura(c[3][0], c[2][0], u), mistura(c[3][1], c[2][1], u)], x = mistura(a[0], b[0], q), y = mistura(a[1], b[1], q), borda = j === 0 || j === nv + 2; return [x, y, face(x, y, s) + s * (borda ? -.012 : sai + gordo * sin(PI * q) * sin(PI * mistura(.12, .88, u)))]; }),
    /** Peça colada na lateral: cantos [z,y]. */
    lado: (c, s, { sai = .005, nu = 8, nv = 3 } = {}) => superficie(nu, nv, (u, v) => { const z = mistura(mistura(c[0][0], c[1][0], u), mistura(c[3][0], c[2][0], u), v), y = mistura(mistura(c[0][1], c[1][1], u), mistura(c[3][1], c[2][1], u), v); return [s * (largura(z, y) + sai), y, z]; }) };
}
export const caixa = (w, h, d, x, y, z, r = .03) => { // caixa de cantos macios
  const f = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; f.moveTo(-a, -b - r); f.lineTo(a, -b - r); f.absarc(a, -b, r, -PI / 2, 0); f.lineTo(a + r, b); f.absarc(a, b, r, 0, PI / 2); f.lineTo(-a, b + r); f.absarc(-a, b, r, PI / 2, PI); f.lineTo(-a - r, -b); f.absarc(-a, -b, r, PI, 1.5 * PI);
  return new THREE.ExtrudeGeometry(f, { depth: d - 2 * r * .8, bevelEnabled: true, bevelThickness: r * .8, bevelSize: r * .6, bevelOffset: -r * .6, bevelSegments: 1, curveSegments: r < .045 ? 1 : 2 }).translate(x, y, z - d / 2 + r * .8);
};
export const torno = (pontos, n) => new THREE.LatheGeometry(pontos.map(p => new THREE.Vector2(...p)), n);
export function rodaGeo(espelhada) { // roda simples do trânsito; eixo em X, face externa em +X (ou -X)
  const M = new Montador(), G = matGeral(), n = 10, w = .10, vira = g => g.rotateZ(-PI / 2);
  M.por(vira(torno([[.20, -w], [RAIO, -w * .8], [RAIO, w * .8], [.205, w]], n)), G, '#191819', { acab: 'borracha' }); M.por(vira(torno([[.21, w * 1.02], [.12, w * .85], [.0001, w * 1.05]], n)), G, '#b9bdc2', { acab: 'cromo' }); M.por(vira(new THREE.CylinderGeometry(.21, .21, .01, 6).translate(0, -w * .8, 0)), G, '#101011', { acab: 'fosco' });
  for (let i = 0; i < 4; i++) M.por(new THREE.BoxGeometry(.012, .06, .045).translate(w * .93, .15, 0).rotateX(i / 4 * 2 * PI), G, '#1b1c1f', { acab: 'fosco' });
  const g = M.unir()[0][0]; return espelhada ? espelha(g) : g;
}
/** Jeitos de roda do catálogo. 'original' usa o desenho de cada carro. */
const ESTILO_RODA = {
  esportiva: () => ({ estilo: 'raio', raios: 10, duplo: false, grosso: .62, cor: '#101114', acab: 'brilho', beira: '#c22a30', cubo: '#c22a30', fundo: .30 }),
  cromada: () => ({ estilo: 'raio', raios: 6, duplo: false, grosso: 1.45, cor: '#f2f5f8', acab: 'cromo', beira: '#f2f5f8', cubo: '#f2f5f8', fundo: .55 }),
  colorida: cor => ({ estilo: 'raio', raios: 5, duplo: true, grosso: 1.0, cor, acab: 'brilho', beira: '#e9ecef', cubo: '#15161a', fundo: .42 }),
};
/** Roda completa: pneu com ombro e sulcos, aro fundo, disco de freio e raios. R raio, w meia largura, aro fração do raio. */
function roda({ R, w = .11, aro = .76, raios = 5, duplo = false, cor = '#c9cdd3', acab = 'cromo', estilo = 'raio', grosso = 1, cravos = false, cubo = '#2b2e33', beira = null, fundo = .38, faixa = false }) {
  const M = new Montador(), G = matGeral(), n = 20, ra = R * aro, X = g => g.rotateZ(-PI / 2), metal = { acab }, borr = { acab: 'borracha' };
  M.por(X(torno([[ra * .97, -w * .96], [R * .985, -w * .90], [R, -w * .62], [R, w * .62], [R * .982, w * .88], [mistura(ra, R, .6), w * 1.03], [ra * 1.01, w * .98]], n)), G, '#161618', borr);
  if (faixa) M.por(X(torno([[mistura(ra, R, .78), w * 1.005], [mistura(ra, R, .72), w * 1.05], [mistura(ra, R, .14), w * 1.03]], n)), G, '#f3efe6', borr);
  M.por(X(torno([[ra * 1.03, w * .96], [ra * 1.02, w * 1.04], [ra * .975, w * 1.05]], n)), G, beira || cor, metal); M.por(X(torno([[ra * .975, w * 1.05], [ra * .925, w * .74], [ra * .90, -w * .9]], n)), G, faixa ? cor : escurece(cor, acab === 'cromo' ? .62 : .8), metal);
  if (cravos) for (let i = 0; i < 9; i++) for (const s of LADOS) M.por(new THREE.BoxGeometry(w * .66, .016, .11).translate(s * w * .58, R + .001, 0).rotateX((i + (s > 0 ? .5 : 0)) / 9 * 2 * PI), G, '#1b1b1e', borr);
  M.por(X(torno([[ra * .89, -w * .40], [.05, -w * .42]], 12)), G, '#0b0b0c', { acab: 'fosco' }); M.por(X(torno([[ra * .74, w * .06], [ra * .40, w * .06]], 18)), G, '#a4a9ae', { acab: 'cromo' }); M.por(X(torno([[ra * .40, w * .06], [ra * .36, w * .22], [.0001, w * .24]], 10)), G, '#3a3d41', { acab: 'cromo' }); // disco e cubo
  if (estilo === 'aero') { // tampa lisa com seis pás em dois tons
    const m = 6, c = p => (((Math.atan2(p.z, p.y) + hypot(p.y, p.z) / ra * .5 + 4 * PI) % (2 * PI)) * m / (2 * PI)) % 1;
    M.por(superficie(42, 5, (u, v) => { const r = [.03, .30, .42, .80, .90, .97][Math.round(v * 5)] * ra, a = u * 2 * PI - r / ra * .5, k = (u * m) % 1, f = r > ra * .4 && r < ra * .85 && k > .10 && k < .52 ? .030 : 0; return [w * (1.0 - .16 * (r / ra) ** 2) - f, cos(a) * r, sin(a) * r]; }, { fechaU: true }), G, p => { const r = hypot(p.y, p.z) / ra, k = c(p); return r > .40 && r < .86 && k > .08 && k < .54 ? '#15171a' : cor; }, metal); M.por(X(torno([[.040, w * .98], [.036, w * 1.06], [.0001, w * 1.06]], 10)), G, cubo, metal);
  } else if (estilo === 'calota') { // clássica: calota abaulada com furos e estrela
    M.por(X(torno([[ra * .97, w * .92], [ra * .84, w * .82], [ra * .66, w * .84], [ra * .60, w * 1.10], [ra * .33, w * 1.32], [.0001, w * 1.40]], n)), G, cor, metal); for (let i = 0; i < 10; i++) M.por(new THREE.BoxGeometry(.012, .030, .018).translate(w * .83, ra * .76, 0).rotateX(i / 10 * 2 * PI), G, '#1b1c1f', { acab: 'fosco' }); for (const k of [0, 1, 2]) M.por(new THREE.BoxGeometry(.01, .085, .013).translate(w * 1.33, .042, 0).rotateX(k * 2 * PI / 3), G, cubo, { acab: 'brilho' });
  } else {
    for (let i = 0; i < raios; i++) for (const d of duplo ? LADOS : [0]) { const a = i / raios * 2 * PI, ab = d * .19, l = grosso * R * .075 * (duplo ? .72 : 1); M.por(tubo([V(w * (1 - fundo * .55), .030, d * .012), V(w * (1 - fundo * .30), ra * .50, sin(ab) * ra * .42), V(w * .93, ra * .955, sin(ab) * ra * 1.12)], t => [.012, l * mistura(1.05, .78, t)], 3, 5).rotateX(a), G, cor, metal); }
    M.por(X(torno([[.066, w * (1 - fundo * .9)], [.062, w * (1 - fundo * .42)], [.040, w * (1.03 - fundo * .4)], [.0001, w * (1.04 - fundo * .4)]], 10)), G, cor, metal); M.por(X(new THREE.CylinderGeometry(.024, .024, .008, 10).translate(0, w * (1.05 - fundo * .4), 0)), G, cubo, { acab: 'brilho' }); for (let i = 0; i < 5; i++) M.por(X(new THREE.CylinderGeometry(.006, .006, .010, 5, 1, false)).translate(w * (1.0 - fundo * .42), .050, 0).rotateX((i + .5) / 5 * 2 * PI), G, '#2b2e33', { acab: 'cromo' });
  }
  return M.unir()[0][0];
}
/** Rodas da frente (uma de cada lado) e o eixo de trás numa malha só. */
export function rodasDe(op, estilo, cor, bitola) { const g = roda({ ...op, ...(ESTILO_RODA[estilo]?.(cor) || {}) }), d = espelha(g); return { frente: [g, d], tras: mergeGeometries([g.clone().translate(bitola, 0, 0), d.clone().translate(-bitola, 0, 0)]) }; }
/** Pinça de freio, presa à manga: vira com a roda, mas não gira. */
export function pinca({ R, w = .11, aro = .76 }, cor) { const M = new Montador(), G = matGeral(), r = R * aro * .70; M.por(superficie(6, 4, (u, v) => { const a = PI + (u - .5) * .95, [x, k] = [[-w * .2, 1.10], [w * .30, 1.12], [w * .36, 1.02], [w * .36, .72], [-w * .2, .70]][Math.round(v * 4)]; return [x, -sin(a) * r * k, cos(a) * r * k]; }), G, cor, { acab: 'brilho' }); const g = M.unir()[0][0]; return [g, espelha(g)]; }
/** Tinta por acabamento. */
const TINTAS = {
  brilhante: { roughness: .34, metalness: .12, clearcoat: 1, clearcoatRoughness: .03 },
  metalico: { roughness: .30, metalness: .62, clearcoat: 1, clearcoatRoughness: .05 },
  fosco: { roughness: .62, metalness: .18, clearcoat: 0 },
  perolado: { roughness: .30, metalness: .28, clearcoat: 1, clearcoatRoughness: .04, iridescence: .85, iridescenceIOR: 1.75, iridescenceThicknessRange: [260, 260] },
};
// Modo Máximo: risquinhos finos, lasca na borda e poeira perto do chão, presos à lataria
const marcada = m => { if (!MAXIMO) return m; m.onBeforeCompile = s => { s.uniforms.uRuido = U.uRuido; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;uniform sampler2D uRuido;float risco=0.,po=0.;')
    .replace('#include <color_fragment>', `#include <color_fragment>\n{float m=smoothstep(.5,.62,texture2D(uRuido,vLoc.zy*.31+vLoc.x*.17).r),a=texture2D(uRuido,vec2(vLoc.z*.11+vLoc.x*.23,vLoc.y*5.+vLoc.z*.55)).b,b=texture2D(uRuido,vec2(vLoc.z*.6-vLoc.y*.9,vLoc.y*.4+vLoc.x*4.6)).b;risco=max(smoothstep(.69,.72,a),smoothstep(.705,.73,b))*m;float g=texture2D(uRuido,vLoc.zy*1.3).g;po=(1.-smoothstep(.22,.62,vLoc.y))*(.35+.65*g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.70,.68),risco*.42);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.20,.15),po*.42);}`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,max(risco*.6,po*.7));')
    .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-max(risco*.7,po*.75);\n#endif'); }; m.customProgramCacheKey = () => 'marcada'; return m; };
// No celular a tinta não leva a segunda camada de verniz (dobrava a conta de cada luz)
export const pintura = (cor, luxo, acab = 'brilhante') => unico('pint' + cor + luxo + acab, () => luxo && CELULAR ? new THREE.MeshStandardMaterial({ color: cor, side: THREE.DoubleSide, ...{ brilhante: { roughness: .46, metalness: .16, envMapIntensity: 1.5 }, metalico: { roughness: .42, metalness: .55, envMapIntensity: 1.4 }, fosco: { roughness: .66, metalness: .16 }, perolado: { roughness: .42, metalness: .32, envMapIntensity: 1.5 } }[acab] }) : luxo ? marcada(new THREE.MeshPhysicalMaterial({ color: cor, side: THREE.DoubleSide, ...TINTAS[acab] })) : new THREE.MeshStandardMaterial({ color: cor, roughness: .30, metalness: .22 }));
/** Nos carros novos uma malha só leva várias luzes; a cor do vértice diz qual é qual. */
export const LUZ = { lampada: '#ff0000', dia: '#00ff00', tela: '#0000ff', fraca: '#007000' };
const luzMista = (nome, base, tons, forca) => unico('luzM' + nome, () => { // forca = [lampada, dia, tela]
  const m = new THREE.MeshStandardMaterial({ color: base, vertexColors: true, roughness: .2, side: THREE.DoubleSide }), v = c => new THREE.Color(c);
  m.onBeforeCompile = s => { tons.forEach((c, i) => { s.uniforms['uL' + i] = { value: v(c).multiplyScalar(forca[i]) }; }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uL0, uL1, uL2;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.01, .015, .02), vColor.b);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += uL0 * vColor.r + uL1 * vColor.g + uL2 * vColor.b;'); };
  m.customProgramCacheKey = () => 'luzMista'; return m;
});
const luz = (nome, cor, brilho, base) => unico('luz' + nome, () => new THREE.MeshStandardMaterial({ color: base || cor, emissive: cor, emissiveIntensity: brilho, roughness: .2, side: THREE.DoubleSide }));
const LUZES = {
  farol: n => (n ? luz('farol1', '#fff0c8', 3.2, '#fffaf0') : luz('farol0', '#fff0c8', .12, '#eef0ee')),
  lanterna: (f, n) => (f ? luz('lant2', '#ff1a1a', 3.6) : n ? luz('lant1', '#ff1a1a', 1.1, '#c41420') : luz('lant0', '#ff1a1a', .10, '#a3121e')),
  farolNovo: n => luzMista('farol' + n, '#eef1f4', ['#fff2d6', '#eef6ff', '#59c8ff'], n ? [3.4, 2.6, .9] : [.10, 1.15, .55]),
  lanternaNova: (f, n) => luzMista('lant' + f + n, '#8f0f1a', ['#ff0606', '#ff0606', '#000000'], [f ? 2.6 : .04, f ? 2.2 : n ? 1.25 : .38, 0]),
  giro: (lado, on) => (lado ? luz('giroA' + on, '#2a62ff', on ? 4 : .25, '#1d3f9e') : luz('giroV' + on, '#ff2436', on ? 4 : .25, '#9e1d2a')),
};
function pecasConversivel() {
  const G = matGeral(), M = new Montador(), P = [], F = [], T = [], VZ0 = -1.12, VZ1 = .70, corte = .75, caramelo = '#b0693a', escuro = '#2a1a14', cromo = { acab: 'cromo' }, couro = { acab: 'couro' }, prata = '#eef1f4';
  const FC = LATARIAS.conversivel, L = casco(FC, { buraco: (k, z) => k && z > VZ0 && z < VZ1 }), chapa = (z, k, s = 1, sai = 0) => { const [x, y] = L.secao(z, k); return V(s * (x + sai), y, L.arqueia(x, z)); }; P.push(...L.pecas);
  // contorno da cabine acolchoado + forro interno
  const volta = []; for (let i = 0; i <= 12; i++) volta.push(chapa(mistura(VZ0 + .03, VZ1 - .03, i / 12), corte)); const outra = volta.map(p => V(-p.x, p.y, p.z)).reverse();
  const traseira = [.45, 0, -.45].map(x => V(-x, .90, VZ0)), dianteira = [.45, 0, -.45].map(x => V(x, .915, VZ1)), aro = [...volta, ...dianteira, ...outra, ...traseira];
  M.por(tubo(aro, [.020, .026], 36, 5, { fechado: true }), G, caramelo, couro);
  const curvaAro = new THREE.CatmullRomCurve3(aro, true, 'centripetal').getSpacedPoints(48);
  M.por(superficie(24, 3, (u, v) => { const p = curvaAro[Math.round(u * 24) * 2], e = v ? .965 : 1, dentro = v > .3 && p.z < -.78 ? .49 : 9; return [lim(p.x * e, -dentro, dentro), mistura(p.y, .17, v), p.z > .5 ? p.z + v * .06 : p.z * (v ? .985 : 1)]; }), G, p => p.y > .55 ? '#9a5a31' : p.y > .4 ? '#7d4727' : escuro, couro);
  M.por(caixa(1.24, .04, 1.94, 0, .155, -.16, .015), G, escuro, { acab: 'fosco' });
  // painel, volante fixo no outro grupo, porta-luvas
  M.por(caixa(1.24, .17, .20, 0, .80, .60, .05), G, caramelo, couro); M.por(caixa(1.20, .018, .012, 0, .765, .492, .005), G, prata, cromo);
  for (const [x, r] of [[.33, .052], [.215, .030], [.445, .030]]) { M.por(new THREE.CylinderGeometry(r, r, .02, 18).rotateX(PI / 2).translate(x, .825, .492), G, prata, cromo); M.por(new THREE.CylinderGeometry(r * .84, r * .84, .022, 18).rotateX(PI / 2).translate(x, .825, .490), G, '#f6ecd6', couro); M.por(new THREE.BoxGeometry(.004, r * .7, .003).translate(0, r * .3, 0).rotateZ(.7).translate(x, .825, .477), G, '#b01f3d', { acab: 'fosco' }); }
  // bancos com gomos
  const gomo = (x, y0, y1, z0, z1, larg, n, ench) => { for (let i = 0; i < n; i++) { const q = x + (i - (n - 1) / 2) * larg / n; M.por(tubo([[q, y0, z0], [q, mistura(y0, y1, .5) + (y1 - y0 < .1 ? .012 : 0), mistura(z0, z1, .5)], [q, y1, z1]], t => [ench * min(1, sin(PI * mistura(.10, .90, t)) * 2.2), larg / n * .54 * min(1, sin(PI * mistura(.10, .90, t)) * 2.2)], 4, 5), G, i % 2 ? '#b9713f' : caramelo, couro); } };
  for (const s of LADOS) {
    M.por(caixa(.50, .17, .50, s * .33, .29, -.12, .05), G, '#8d5230', couro); gomo(s * .33, .385, .405, -.32, .13, .46, 4, .040);
    M.por(caixa(.50, .54, .10, 0, 0, 0, .045).rotateX(-.16).translate(s * .33, .64, -.435), G, '#8d5230', couro); gomo(s * .33, .42, .87, -.352, -.415, .46, 4, .036);
  }
  M.por(caixa(.96, .26, .40, 0, .36, -.87, .06), G, '#8d5230', couro); gomo(0, .50, .505, -1.04, -.70, .94, 7, .030); gomo(0, .53, .87, -1.045, -1.09, 1.10, 8, .030);
  // para-brisa: moldura e vidro
  const topo = k => V(k * .60, 1.245 - k * k * .012, .435 - k * k * .05), pe = k => V(k * .69, .885 - k * k * .015, .735 - k * k * .10), ks = [-1, -.75, -.4, 0, .4, .75, 1];
  M.por(tubo([pe(-1), pe(-1).lerp(topo(-1), .5), topo(-.985), ...ks.slice(1, -1).map(topo), topo(.985), pe(1).lerp(topo(1), .5), pe(1)], .0135, 24, 6), G, prata, cromo); M.por(tubo(ks.map(pe), .012, 14, 6), G, prata, cromo);
  const vidro = superficie(14, 3, (u, v) => { const k = 1 - u * 2, p = pe(k).lerp(topo(k), v); return [p.x, p.y, p.z]; });
  M.por(caixa(.17, .045, .02, 0, 1.17, .43, .012), G, '#222', couro); M.por(tubo([[0, 1.19, .44], [0, 1.225, .452]], .006, 2, 5), G, prata, cromo);
  for (const x of [.42, -.06]) M.por(tubo([[x, .898, .755 - x * x * .1], [x - .20, .945, .715 - (x - .2) ** 2 * .1], [x - .40, .965, .698 - (x - .4) ** 2 * .1]], .005, 4, 4), G, prata, cromo);
  // cromados: para-choques, friso, grade, maçaneta, retrovisor
  for (const q of LADOS) { M.por(tubo([[-.875, 1.74], [-.845, 1.92], [-.74, 2.08], [-.42, 2.21], [0, 2.235], [.42, 2.21], [.74, 2.08], [.845, 1.92], [.875, 1.74]].map(([x, z]) => V(x, .425, z * q)), t => { const e = sin(PI * mistura(.04, .96, t)) ** .35; return [.052 * e, .024 * e]; }, 18, 6), G, prata, cromo); for (const s of LADOS) M.por(caixa(.05, .17, .06, s * .36, .44, q * 2.235, .010), G, prata, cromo); }
  for (const s of LADOS) {
    M.por(tubo([-1.90, -1.6, -1.25, -.8, -.3, .2, .7, 1.25, 1.6, 1.86].map(z => L.ponto('x', z, tabela([[-1.92, .62], [-1.25, .785], [0, .665], [1.25, .785], [1.9, .645]], z)[0], s, .005)), t => .010 * sin(PI * mistura(.1, .9, t)) ** .4, 22, 4), G, prata, cromo);
    for (const pts of [[[.62, .86], [.66, .62], [.62, .36], [.50, .245], [0, .23], [-.40, .245], [-.50, .40], [-.52, .62], [-.50, .84]]]) M.por(L.fita(pts, s, .0085, { eixo: 'x', n: 24 }), G, '#2a0710', { acab: 'fosco' });
    M.por(L.fita([[s * .62, .84], [s * .60, 1.30], [s * .44, 1.84]], 1, .0085, { eixo: 'y' }), G, '#2a0710', { acab: 'fosco' }); M.por(L.fita([[s * .60, -1.24], [s * .56, -1.60], [s * .42, -1.98]], 1, .0085, { eixo: 'y' }), G, '#2a0710', { acab: 'fosco' });
    const mz = chapa(-.36, .53, s, .010); M.por(tubo([[mz.x, mz.y, mz.z - .06], [mz.x + s * .016, mz.y, mz.z], [mz.x, mz.y, mz.z + .06]], .0085, 6, 6), G, prata, cromo);
    const r = chapa(.60, .70, s); M.por(tubo([[r.x, r.y, r.z], [r.x + s * .035, r.y + .07, r.z]], .007, 3, 5), G, prata, cromo); M.por(esfera(.055, 0, 0, 0, 10, 6, [1, .82, .45]).translate(r.x + s * .045, r.y + .105, r.z), G, prata, cromo);
    // farol e lanterna redondos
    const fx = s * .575, fy = .635; M.por(new THREE.TorusGeometry(.108, .019, 6, 18).translate(fx, fy, 2.105), G, prata, cromo); P.push(superficie(18, 4, (u, v) => { const a = u * 2 * PI, r = [.122, .130, .128, .10, .03][Math.round(v * 4)], z = [2.10, 2.02, 1.86, 1.66, 1.50][Math.round(v * 4)]; return [fx + cos(a) * r, fy + sin(a) * r + (2.10 - z) * .10, z]; }, { fechaU: true })); F.push(esfera(.100, 0, 0, 0, 16, 8, [1, 1, .42]).translate(fx, fy, 2.102));
    const lx = s * .60, ly = .645; M.por(new THREE.TorusGeometry(.066, .013, 6, 16).translate(lx, ly, -2.115), G, prata, cromo); P.push(superficie(14, 3, (u, v) => { const a = u * 2 * PI, r = [.076, .084, .07, .02][Math.round(v * 3)], z = [-2.11, -2.03, -1.86, -1.70][Math.round(v * 3)]; return [lx + cos(a) * r, ly + sin(a) * r + (z + 2.11) * .16, z]; }, { fechaU: true })); T.push(esfera(.062, 0, 0, 0, 14, 7, [1, 1, .5]).translate(lx, ly, -2.118)); T.push(esfera(.030, 0, 0, 0, 10, 6, [1, 1, .6]).translate(s * .43, .63, L.face(s * .43, .63, -1).z));
    M.por(tubo([[s * .50, .325, -1.85], [s * .50, .325, -2.10]], .022, 2, 8), G, prata, cromo);
  }
  const boca = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; boca.push(V(Math.sign(cos(a)) * abs(cos(a)) ** .75 * .385, .565 + sin(a) * .085, 2.182 - abs(cos(a)) ** 3 * .02)); }
  M.por(tubo(boca, .014, 26, 5, { fechado: true }), G, prata, cromo); M.por(new THREE.CylinderGeometry(1, 1, .01, 24).scale(.37, 1, .08).rotateX(PI / 2).translate(0, .565, 2.168), G, '#141416', { acab: 'fosco' });
  for (let i = -6; i <= 6; i++) { const x = i * .052, h = .076 * sqrt(1 - (x / .40) ** 2); M.por(new THREE.BoxGeometry(.010, h * 2, .016).translate(x, .565, 2.178), G, prata, cromo); }
  caixasDeRoda(M, FC);
  const paleta = M.unir()[0][0], volante = new Montador(); // volante de aro fino, raios cromados
  volante.por(new THREE.TorusGeometry(.165, .0115, 6, 22), G, '#f1e6d2', couro); volante.por(new THREE.TorusGeometry(.105, .004, 4, 16), G, prata, cromo); volante.por(esfera(.036, 0, 0, 0, 12, 7, [1, 1, .5]), G, '#b01f3d', { acab: 'brilho' }); for (const a of [0, 2.2, -2.2]) volante.por(tubo([[0, 0, 0], [sin(a + PI / 2 * 0) * .16, a ? cos(a) * .16 : 0, 0]].map((p, i) => a ? V(...p) : V(i ? .16 : -.16, 0, 0)), .006, 2, 5), G, prata, cromo);
  return { pint: juntar(P), det: paleta, farol: juntar(F), lant: juntar(T), vidro, volante: volante.unir()[0][0], rodaOp: { R: RAIO, w: .10, aro: .68, estilo: 'calota', cor: '#eef1f4', cubo: '#b01f3d', faixa: true }, pinca: '#b01f3d', raio: RAIO, eixos: FC.eixos, bitola: .765, eixoVolante: [.33, .765, .235, .42], placaZ: [.555, -2.185], farois: [.575, .635, 2.13], assentos: [[.33, .535, -.20], [-.33, .535, -.20], [0, .585, -.84]], meiaLargura: .90 };
}
/** Arcos escuros por dentro das rodas e assoalho por baixo. */
export function caixasDeRoda(M, F, n = 14) {
  const G = matGeral(), R = F.raio || RAIO, b = F.baixo || .24, w = F.larguraRoda || .82;
  for (const e of F.eixos) for (const s of LADOS) M.por(superficie(n, 1, (u, v) => { const a = u * PI, r = F.arco + .004; return [s * (v ? w : .50), R + sin(a) * r, e + cos(a) * r]; }), G, '#0f0e0f', { acab: 'fosco' });
  if (F.chao) { M.por(new THREE.BoxGeometry(1.00, .04, 2.9).translate(0, F.chao, 0), G, '#0f0e0f', { acab: 'fosco' }); M.por(new THREE.BoxGeometry(1.60, .04, F.eixos[0] - F.eixos[1] - 2 * F.arco).translate(0, F.chao + .035, (F.eixos[0] + F.eixos[1]) / 2), G, '#0f0e0f', { acab: 'fosco' }); return; }
  M.por(new THREE.BoxGeometry(1.00, .10, 3.5).translate(0, b + .06, 0), G, '#0f0e0f', { acab: 'fosco' }); M.por(new THREE.BoxGeometry(1.56, .08, F.eixos[0] - F.eixos[1] - 2 * F.arco).translate(0, b, (F.eixos[0] + F.eixos[1]) / 2), G, '#0f0e0f', { acab: 'fosco' });
}
/** Junta geometrias soltas ou pares [geometria, cor]. */
export const juntar = l => { const M = new Montador(); l.forEach(q => (Array.isArray(q) ? M.por(q[0], 0, q[1]) : M.por(q, 0, '#ffffff'))); return M.unir()[0][0]; };

function pecasSedan(policia) {
  const G = matGeral(), M = new Montador(), F = [], T = [], L = lataria(LATARIAS.sedan, 7, [], 12), P = [...L.pecas], prata = '#c9cdd2';
  // cabine: vidro escuro com colunas e teto pintados
  const cab = [[-1.62, .74, .92, .02], [-1.18, .735, .92, .43], [-.75, .735, .92, .535], [-.10, .735, .92, .555], [.28, .735, .92, .52], [.98, .74, .90, .02]], zs = [-1.62, -1.25, -1.14, -.72, -.17, -.08, .30, .38, .98], K = [0, .55, .62, .70, .85, 1];
  const ponto = (z, k) => { const [w, y, h] = tabela(cab, z), a = min(1, k / .62), r = max(0, (k - .62) / .38); return k <= .62 ? [w - a * .125 * min(1, h / .5), y + h * a * .90] : [(w - .125 * min(1, h / .5)) * cos(r * PI / 2) ** .7, y + h * (.90 + .10 * sin(r * PI / 2) ** .8)]; };
  const nu = 10, faz = filtro => superficie(nu, zs.length - 1, (u, v) => { const i = Math.round(u * nu), k = K[i <= 5 ? i : 10 - i], [x, y] = ponto(zs[Math.round(v * (zs.length - 1))], k); return [i <= 5 ? x : -x, y, zs[Math.round(v * (zs.length - 1))]]; }, { filtro });
  const ehVidro = (i, j) => { const q = i < 5 ? i : 9 - i, frente = j === 7, tras = j === 0; return frente || tras ? q >= 1 || true : q === 0 && ![1, 4, 6].includes(j); };
  P.push(faz((i, j) => !ehVidro(i, j))); M.por(faz(ehVidro), G, '#12171d', { acab: 'vidro' });
  for (const s of LADOS) { // colunas dianteiras e traseiras por cima do vidro
    P.push(tubo([[s * .715, .90, .97], [s * .665, 1.18, .62], [s * .612, 1.395, .32]], .026, 4, 5)); P.push(tubo([[s * .715, .92, -1.60], [s * .665, 1.16, -1.36], [s * .612, 1.375, -1.14]], .032, 4, 5));
    F.push(caixa(.27, .10, .06, s * .55, .655, 2.085, .03)); T.push(caixa(.24, .11, .06, s * .58, .725, -2.09, .03)); M.por(esfera(.075, s * .90, .98, .62, 7, 5, [1, 1, 1]).translate(0, 0, 0), G, prata, { acab: 'couro' });
    for (const z of [.30, -.55]) { const q = L.ponto(z, .47, s, .008); M.por(new THREE.BoxGeometry(.02, .025, .13).translate(q.x, q.y, q.z), G, prata, { acab: 'cromo' }); }
  }
  for (const q of LADOS) M.por(tubo([[-.86, 1.80], [-.80, 2.00], [-.62, 2.14], [0, 2.17], [.62, 2.14], [.80, 2.00], [.86, 1.80]].map(([x, z]) => V(x, .41, q * z)), () => [.095, .03], 8, 5), G, '#3a3c40', { acab: 'couro' });
  M.por(caixa(.70, .11, .04, 0, .62, 2.115, .03), G, '#17181a', { acab: 'couro' }); M.por(new THREE.BoxGeometry(.40, .11, .015).translate(0, .60, -2.125), G, '#eceae2', { acab: 'couro' });
  if (policia) { M.por(caixa(.98, .05, .16, 0, 1.485, -.12, .02), G, '#1b1c1f', { acab: 'couro' }); for (const s of LADOS) for (const z of [-.55, .0, .55]) { const a = L.ponto(z - .27, .33, s, .004), b = L.ponto(z + .27, .33, s, .004); M.por(new THREE.BoxGeometry(.012, .10, .545).translate((a.x + b.x) / 2, .60, z), G, '#1f2f5c', { acab: 'couro' }); } }
  caixasDeRoda(M, LATARIAS.sedan, 8);
  const eixo = () => mergeGeometries([rodaGeo(false).translate(.77, 0, 0), rodaGeo(true).translate(-.77, 0, 0)]);
  return { pint: juntar(P), det: M.unir()[0][0], farol: juntar(F), lant: juntar(T), eixo: eixo(), giro: policia && LADOS.map(s => juntar([caixa(.40, .10, .14, s * .26, 1.545, -.12, .03)])) };
}

const usos = new Map(); // quantos carros vivos usam cada jogo de geometrias
export const usa = (chave, faz) => { usos.set(chave, (usos.get(chave) || 0) + 1); return unico(chave, faz); };
export const larga = (chave, esquece) => { const n = usos.get(chave) - 1; usos.set(chave, n); if (n) return; const p = memo.get(chave); (p.isBufferGeometry ? [p] : Object.values(p).flat()).forEach(g => g?.isBufferGeometry && g.dispose()); if (esquece) memo.delete(chave); }; // sem nenhum igual na rua, sai da placa de vídeo; a cópia em memória volta na hora
const ESCURO_VIDRO = lados => unico('vidroCarro' + lados, () => new THREE.MeshStandardMaterial({ color: '#0d161b', transparent: true, opacity: lados === 2 ? .12 : .20, roughness: .04, metalness: 0, envMapIntensity: .8, side: lados === 2 ? THREE.DoubleSide : THREE.FrontSide, depthWrite: false, forceSinglePass: true }));
const matPlaca = () => unico('matPlaca', () => new THREE.MeshStandardMaterial({ roughness: .4, map: texCanvas('placa', 256, 80, (q, w, h) => { q.fillStyle = '#f7f5ee'; q.fillRect(0, 0, w, h); q.fillStyle = '#7a1433'; q.fillRect(0, 0, w, 14); q.strokeStyle = '#7a1433'; q.lineWidth = 5; q.strokeRect(2, 2, w - 4, h - 4); q.font = 'bold 48px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('PITOMBA', w / 2, h / 2 + 9, w - 20); }) }));
/** tipo: conversivel, esportivo, hatch, eletrico, picape, sedan, perseguidor, e os de veiculos.js (moto, jetski, viatura, raivoso). `pose` diz a acao de quem vai em cima. op: { roda, acabamento } com ids do CATALOGO_CARRO. */
export function criarCarro(tipo = 'sedan', cor, op = {}) {
  if (VEICULOS[tipo]) return VEICULOS[tipo][0](cor || VEICULOS[tipo][1], op); cor ||= '#c2183f';
  if (!['conversivel', 'sedan', 'perseguidor'].includes(tipo) && !MODELOS[tipo]) tipo = 'conversivel';
  const policia = tipo === 'perseguidor', simples = tipo === 'sedan' || policia, grupo = new THREE.Group(), kp = 'pecas' + tipo, estilo = ESTILO_RODA[op?.roda] ? op.roda : 'original', acab = TINTAS[op?.acabamento] ? op.acabamento : 'brilhante';
  const p = usa(kp, () => (simples ? pecasSedan(policia) : tipo === 'conversivel' ? pecasConversivel() : MODELOS[tipo]()));
  const raio = p.raio || RAIO, eixos = p.eixos || LATARIAS.sedan.eixos, malha = (g, m, pai = grupo, sombra = true) => { const k = new THREE.Mesh(g, m); k.castShadow = sombra; k.receiveShadow = sombra; pai.add(k); return k; };
  grupo.name = tipo; malha(p.pint, pintura(cor, !simples, acab)); malha(p.det, matGeral()); const farol = malha(p.farol, LUZES.farol(false), grupo, false), lant = malha(p.lant, LUZES.lanterna(false, false), grupo, false);
  const rodas = [], direc = [], noEixo = (x, z) => { const d = new THREE.Group(); d.position.set(x, raio, z); grupo.add(d); return d; }; let volante = null, giros = null, kr = null;
  if (!simples) {
    kr = 'rodas' + tipo + estilo + (estilo === 'colorida' ? cor : ''); const r = usa(kr, () => rodasDe(p.rodaOp, estilo, cor, p.bitola)), pc = usa('pinca' + tipo, () => ({ g: pinca(p.rodaOp, p.pinca) }));
    LADOS.forEach((s, l) => { const d = noEixo(s * p.bitola, eixos[0]); rodas.push(malha(r.frente[l], matGeral(), d)); malha(pc.g[l], matGeral(), d, false); direc.push(d); }); rodas.push(malha(r.tras, matGeral(), noEixo(0, eixos[1])));
    malha(p.vidro, ESCURO_VIDRO(p.novo ? 1 : 2), grupo, false).renderOrder = 3;
    const col = new THREE.Group(), [x, y, z, inc] = p.eixoVolante; col.position.set(x, y, z); col.rotation.x = inc; grupo.add(col); volante = malha(p.volante, matGeral(), col);
    const placa = malha(unico('geoPlaca', () => new THREE.PlaneGeometry(.40, .125).rotateY(PI)), matPlaca(), grupo, false); placa.position.set(0, ...p.placaZ); placa.name = 'placa';
  } else eixos.forEach(z => rodas.push(malha(p.eixo, matGeral(), noEixo(0, z))));
  if (policia) giros = p.giro.map((g, i) => malha(g, LUZES.giro(i, false), grupo, false));
  const assentos = (p.assentos || [[.33, .55, 0], [-.33, .55, 0], [0, .55, -.8]]).map(a => V(...a)), [fx, fy, fz] = p.farois || [.55, .655, 2.12], farois = LADOS.map(s => V(s * fx, fy, fz));
  let t = Math.random() * 2, vira = 0, solto = false, aceso = -1; vesteLeve(grupo, { corte: 'carro', sombra: { erro: .02, tam: .4 } });
  const acende = (freio, noite) => { const q = +freio + 2 * noite; if (q === aceso) return; aceso = q; farol.material = p.novo ? LUZES.farolNovo(noite) : LUZES.farol(noite); lant.material = p.novo ? LUZES.lanternaNova(freio, noite) : LUZES.lanterna(freio, noite); }; acende(false, false);
  function animar(dt, { vel = 0, direcao = 0, freio = false, noite = false } = {}) {
    t += dt; vira += (lim(direcao, -1, 1) - vira) * (1 - exp(-dt * 10)); for (const r of rodas) r.rotation.x = (r.rotation.x + vel * dt / raio) % (2 * PI);
    for (const d of direc) d.rotation.y = vira * .46; if (volante) volante.rotation.z = -vira * 1.1; acende(!!freio, !!noite);
    if (giros) giros.forEach((g, i) => { const f = (t * 2.4 + i * .5) % 1; g.material = LUZES.giro(i, f < .5 && (f * 8) % 1 < .62); });
  }
  function soltar() { if (solto) return; solto = true; grupo.removeFromParent(); larga(kp); if (kr) { larga(kr, estilo === 'colorida'); larga('pinca' + tipo); } }
  grupo.userData.assentos = assentos.map(a => a.clone()); if (p.eixoVolante) grupo.userData.volante = V(...p.eixoVolante);
  return { grupo, assentos, pose: 'sentado', animar, soltar, farois, meiaLargura: p.meiaLargura || .89 };
}
const i = (id, nome) => ({ id, nome });
export const CATALOGO_CARRO = {
  tipo: [i('conversivel', 'Conversível clássico'), i('esportivo', 'Esportivo'), i('hatch', 'Hatch popular'), i('eletrico', 'Elétrico'), i('picape', 'Picape')],
  cor: [i('#c2183f', 'Cereja'), i('#e10f14', 'Vermelho pimenta'), i('#e8e6e0', 'Branco pérola'), i('#0c0d10', 'Preto'), i('#8d949c', 'Prata'), i('#3c4149', 'Grafite'), i('#0a3fc4', 'Azul elétrico'), i('#12b5c9', 'Turquesa'), i('#0b6b4a', 'Esmeralda'), i('#7fc31c', 'Verde limão'), i('#f2b705', 'Amarelo tucumã'), i('#ee5a0c', 'Laranja'), i('#5a22b0', 'Roxo açaí'), i('#ec4b8b', 'Rosa choque')],
  roda: [i('original', 'Original'), i('esportiva', 'Esportiva preta'), i('cromada', 'Cromada'), i('colorida', 'Aro na cor do carro')],
  acabamento: [i('brilhante', 'Brilhante'), i('metalico', 'Metálico'), i('fosco', 'Fosco'), i('perolado', 'Perolado')],
};
