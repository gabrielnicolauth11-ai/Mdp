// Monta a cidade a partir de mapa.js: chão, prédios, postes, fios, letreiros. Tudo unido por material para gastar poucos draw calls.
import * as THREE from 'three';
import { U, Obra, comMundo, sorteio, espelha, GLSL_ACESO } from './util.js';
import { poeTampas, fatiar, moldeSombra } from './visivel.js';
import * as T from './texturas.js';
import { especiais } from './especiais.js';
import { criarNatureza, instancias } from './natureza.js';
import { criarMarcos } from './marcos.js';
import { criarCanal } from './canal.js';
const rnd = sorteio(1234), rnd2 = sorteio(555);

// Chão com faixas, travessias, remendos e poças calculadas no shader (nítidas de perto e sem z-fighting)
const VIA = /* glsl */`
vec2 p=vMundo.xz;float dx=abs(mod(p.x+40.,80.)-40.),dz=abs(mod(p.y+160.,80.)-40.);float sx=mod(p.x+40.,80.)-40.,sz=mod(p.y+160.,80.)-40.;
float emX=step(dx,7.),emZ=step(dz,7.),lat=emX>.5?sx:sz,lon=(emX>.5?dz:dx)-7.;float cruz=emX*emZ;
float un=1./max(fwidth(p.x)+fwidth(p.y),.004);
#define FAIXA(d,w) clamp((w-abs(d))*un+.5,0.,1.)
float g1=texture2D(uRuido,p*.011).r,g2=texture2D(uRuido,p*.07).g,g3=texture2D(uRuido,p*.4).b;
float remendo=smoothstep(.60,.615,texture2D(uRuido,floor(p/vec2(2.6,3.4))*.137).b);
{vec2 q=vMapUv*mat2(1.02,.43,-.43,1.02)+.37;vec3 o2=texture2D(map,q).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,o2,smoothstep(.38,.6,g1));} // segunda leitura girada: a textura não se repete à vista
float oleo=smoothstep(.70,.80,texture2D(uRuido,p*vec2(.061,.047)+.5).g+.10*(1.-smoothstep(.3,1.6,abs(abs(lat)-3.4))));
diffuseColor.rgb*=mix(1.,.76,remendo*.7)*(1.-.4*oleo);diffuseColor.rgb*=mix(vec3(1.),vec3(1.07,1.,.9),smoothstep(.45,.7,g2)*.6);diffuseColor.rgb*=.62+.5*g2;
float trilho=FAIXA(abs(lat)-3.4,1.5);diffuseColor.rgb*=1.-.16*trilho*(1.-cruz);
float gasta=smoothstep(.30,.52,g3*.55+g2*.5);float br=0.,am=0.;
if(cruz<.5){float a=abs(lat);
 am=FAIXA(a-.19,.07)*step(5.6,lon);
 br=FAIXA(a-6.45,.07)*step(5.2,lon);
 br=max(br,FAIXA(mod(lat+.0,1.2)-.6,.3)*FAIXA(lon-2.6,1.6)*step(a,6.4));
 br=max(br,FAIXA(lon-5.2,.18)*step(lat*((emX>.5?sz:sx)>0.?1.:-1.)*(emX>.5?1.:-1.),0.)*step(a,6.4));}
float tinta=max(br,am)*gasta;diffuseColor.rgb=mix(diffuseColor.rgb,am>br?vec3(.86,.5,.05):vec3(.78,.77,.72),tinta*.92);
float beira=smoothstep(5.2,6.9,abs(lat))*(1.-cruz);float poca=smoothstep(.555-.045*uMolhado,.62-.03*uMolhado,g1*.62+g2*.36+beira*.055);diffuseColor.rgb*=(1.-.58*poca)*(1.-.22*uMolhado);`;
// Asfalto molhado: lê o espelho planar com borrão vertical, para neon e faróis virarem riscos compridos
const REFLEXO = /* glsl */`if(uTem>.01){vec3 V=cameraPosition-vMundo;float dst=length(V);float F=pow(clamp(1.-V.y/max(dst,.01),0.,1.),3.5);vec4 m=uMatriz*vec4(vMundo,1.);vec2 u=m.xy/m.w+(normal.xy-normalize(vNormal).xy)*.03*(1.-poca*.8);float lis=max(poca,1.-min(1.,9./dst+.35));vec2 uc=clamp(u,.002,.998);vec3 e=min(mix(texture2D(uEspelhoB,uc).rgb,texture2D(uEspelho,uc).rgb,lis*.85),vec3(6.));
  float f=(.03+.97*F)*mix(.34*uMolhado*(.6+.7*g2),.95,poca)*uTem;f*=smoothstep(0.,.03,u.x)*(1.-smoothstep(.97,1.,u.x));totalEmissiveRadiance+=e*f*(1.-tinta*.5)*mix(.35,1.,uNoite);}`;

// Tempo na parede: escorrido de chuva, ferrugem, umidade subindo do chão, limo e reboco descascado com arranhões
const GASTO = /* glsl */`{float la=vMundo.x+vMundo.z,al=vMundo.y,ms=MASC;float gA=texture2D(uRuido,vec2(la*.021,al*.017)).r,gB=texture2D(uRuido,vec2(la*.13,al*.009+.3)).b,gC=texture2D(uRuido,vec2(la,al)*.19).g,gD=texture2D(uRuido,vec2(la*.9+al*.5,al*.11)).b;
  float esc=smoothstep(.52,.72,gB*.55+gA*.5)*ms;diffuseColor.rgb*=1.-.3*esc;
  float fer=smoothstep(.55,.70,gB*.5+gC*.55)*smoothstep(.46,.6,gA)*ms;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.5,.28),fer*.62);
  float umi=(1.-smoothstep(.2,2.6+3.*gA,al))*smoothstep(.36,.62,gC)*ms;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.44,.52,.4),umi*.75);
  float des=smoothstep(.635,.655,gC*.6+gA*.48)*ms;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5+vec3(.30,.27,.235)*.5,des*.7);
  diffuseColor.rgb*=1.-.25*smoothstep(.72,.8,gD)*ms;}`;
export const luzDe = ([x, z, g]) => [x + Math.sin(g) * 2.4, z + Math.cos(g) * 2.4];
export function criarCidade(cena, mapa, renderer) {
  U.uRuido.value = T.ruido(); U.uNeveT.value = T.neveT(); poeTampas(mapa); const o = new Obra(), L = { brilhos: [], palmeiras: [], arvores: [], arbustos: [], tufos: [], contato: [] };
  const nReb = T.reboco(), { t: tPlacas, uv } = T.letreiros(), r = { brilhos: L.brilhos };
  const S = q => new THREE.MeshStandardMaterial(q), poe = (geo, mat, { sombra = true, recebe = true, espelho = false } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = recebe; if (espelho) espelha(m); cena.add(m); return m; };

  // ---------- chão ----------
  const plano = (x0, x1, z0, z1, y, k) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, p.getX(i) / k, -p.getZ(i) / k); return g; };
  const asf = T.asfalto(); poe(plano(-242, 242, -127.2, 202, 0, 7), comMundo(S({ ...asf, normalScale: new THREE.Vector2(.7, .7), envMapIntensity: .8 }), { teto: .5, cor: VIA, cab: 'uniform sampler2D uEspelho,uEspelhoB;uniform mat4 uMatriz;uniform float uTem,uMolhado;', emissao: REFLEXO, rug: 'roughnessFactor=mix(mix(roughnessFactor,roughnessFactor*.62,uMolhado),.07,poca);roughnessFactor=mix(roughnessFactor,.55,tinta*.7);', normal: 'normal=normalize(mix(normal,normalize(vNormal),poca*.94));' }), { sombra: false });
  const partes = new Obra(); for (let bx = -200; bx <= 200; bx += 80) for (let bz = -80; bz <= 160; bz += 80) {
    const s = new THREE.Shape(), a = 33, c = 3.2; s.moveTo(-a + c, -a); s.lineTo(a - c, -a); s.absarc(a - c, -a + c, c, -Math.PI / 2, 0); s.lineTo(a, a - c); s.absarc(a - c, a - c, c, 0, Math.PI / 2); s.lineTo(-a + c, a); s.absarc(-a + c, a - c, c, Math.PI / 2, Math.PI); s.lineTo(-a, -a + c); s.absarc(-a + c, -a + c, c, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: false, curveSegments: 5 }); g.rotateX(-Math.PI / 2); partes.poe('c', g, '#fff', new THREE.Matrix4().makeTranslation(bx, -.01, bz)); }
  const gc = partes.geometria('c'); { const p = gc.attributes.position, u = gc.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 3.2, -p.getZ(i) / 3.2); }
  const mCalc = poe(gc, comMundo(S(T.calcada()), { cor: 'vec2 q=abs(vec2(mod(vMundo.x,80.)-40.,mod(vMundo.z+40.,80.)-40.));vec2 cq=max(q-29.8,0.);float bd=33.-(29.8+length(cq));float guia=1.-smoothstep(.2,.24,bd);float s1=texture2D(uRuido,vMundo.xz*.03).r;diffuseColor.rgb*=.5+.5*s1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.6,.55),guia);diffuseColor.rgb*=mix(1.,.72,smoothstep(3.9,4.2,min(33.-max(q.x,q.y),9.)));' }), { sombra: false });
  const po = new Obra(); { const b = po.balde('o'); po.quad('o', '#fff', [-242, .05, -127], [242, .05, -127], [242, .05, -133], [-242, .05, -133], [-242 / 6, 0, 242 / 6, 1]); po.quad('o', '#fff', [242, -.02, -127], [-242, -.02, -127], [-242, .05, -127], [242, .05, -127], [0, 0, 80, .01]); po.quad('o', '#fff', [-242, -.4, -133], [242, -.4, -133], [242, .05, -133], [-242, .05, -133], [0, 0, 80, .03]); }
  po.quad('o', '#fff', [88, .058, -47.8], [152, .058, -47.8], [152, .058, -112.2], [88, .058, -112.2], [88 / 6, 0, 152 / 6, 64.4 / 6]); // largo do Teatro Amazonas
  poe(po.geometria('o'), comMundo(S(T.ondas()), { cor: 'float gu=step(-127.28,vMundo.z)*step(vMundo.z,-120.)+step(vMundo.z,-132.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.57,.52),min(gu,1.));diffuseColor.rgb*=(.75+.45*texture2D(uRuido,vMundo.xz*.02).r)*mix(1.,.62,uNoite);' }), { sombra: false });
  { const g = new THREE.PlaneGeometry(960, 42, 150, 14); g.rotateX(-Math.PI / 2); g.translate(0, 0, -154); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i), k = z > -142 ? 0 : (z + 142) * .075; p.setY(i, k + (z < -134 && z > -143 ? (Math.sin(x * .7) + Math.sin(x * .33 + z)) * .025 : 0) - .015); u.setXY(i, x / 5, -z / 5); } g.computeVertexNormals();
    r.areia = poe(g, comMundo(S(T.areia()), { cor: 'float m1=texture2D(uRuido,vec2(vMundo.x*.006,.3)).r;float molh=(1.-smoothstep(-144.6,-142.6,vMundo.z+(m1-.5)*4.));diffuseColor.rgb*=mix(1.,.42,molh);diffuseColor.rgb*=.8+.35*texture2D(uRuido,vMundo.xz*.03).g;', rug: 'roughnessFactor=mix(roughnessFactor,.2,molh);', normal: 'normal=normalize(mix(normal,normalize(vNormal),molh*.85));' }), { sombra: false }); }
  { const g = new THREE.RingGeometry(200, 470, 40, 1, -.45, Math.PI + .9); g.rotateX(Math.PI / 2); const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 2]; i[k + 2] = t; } g.translate(0, -.06, 0); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 2]; i[k + 2] = t; } g.computeVertexNormals(); } poe(g, S({ color: '#5d7a3e', roughness: 1 }), { sombra: false }); }

  // ---------- prédios ----------
  const TERREO = 4.2, escuro = c => '#' + new THREE.Color(c).multiplyScalar(.62).getHexString();
  const solo = []; // sombra de contato no chão
  function predio(p, fundo) {
    const nb = v => Math.max(4, Math.round(v / 3.15)), nf = Math.max(2, Math.round((p.h - TERREO) / 3.2)), H = (p.h - TERREO) / nf, alto = p.h > 32, est = alto ? [1, 3, 0, 1][rnd() * 4 | 0] : [0, 2, 0, 3][rnd() * 4 | 0], sem = Math.floor(rnd() * 97), cor = est === 1 ? '#dfe8e8' : p.cor, cen = 'fach' + est, claro = '#f7f1e4';
    const bx = Math.round((p.x + 40) / 80) * 80 - 40, bz = Math.round(p.z / 80) * 80, sx = Math.sign(p.x - bx), sz = Math.sign(p.z - bz), toldoC = ['#b5341f', '#1f7a6e', '#e0a01c', '#5b2a6e', '#24557a'][rnd() * 5 | 0];
    const faces = [[0, p.d / 2, p.w, sz > 0], [Math.PI, p.d / 2, p.w, sz < 0], [Math.PI / 2, p.w / 2, p.d, sx > 0], [-Math.PI / 2, p.w / 2, p.d, sx < 0]];
    if (!fundo) solo.push([p.x, p.z, p.w, p.d]);
    o.em(p.x, .04, p.z, 0, () => {
      for (const [ry, m, w, fora] of faces) o.em(0, 0, 0, ry, () => {
        const n = nb(w), a = -w / 2, b = w / 2; o.quad(cen, cor, [a, TERREO, m], [b, TERREO, m], [b, p.h, m], [a, p.h, m], [0, 0, n / 4, nf / 4], sem);
        if (fundo || !fora) { o.quad('solido', escuro(p.cor), [a, 0, m], [b, 0, m], [b, TERREO, m], [a, TERREO, m], [0, 0, w, TERREO]); return; }
        o.quad('clarao', '#ffffff', [a - .6, .05, m + 6.5], [b + .6, .05, m + 6.5], [b, .05, m], [a, .05, m]);
        const k = Math.round(w / 8.4), lw = w / k; for (let i = 0; i < k; i++) { const c = rnd() * 8 | 0, u0 = c % 2 * .5, v0 = 1 - (c >> 1) * .25; o.quad('lojas', '#ffffff', [a + i * lw, 0, m + .02], [a + (i + 1) * lw, 0, m + .02], [a + (i + 1) * lw, TERREO, m + .02], [a + i * lw, TERREO, m + .02], [u0 + .001, v0 - .249, u0 + .499, v0 - .001]);
          o.caixa('solido', claro, a + i * lw, 0, m + .08, .45, TERREO, .3); const cx = a + (i + .5) * lw; if (rnd() < .62) { const tw = lw - 1.1, y = 2.95; o.quad('solido', toldoC, [cx - tw / 2, y - .5, m + 1.5], [cx + tw / 2, y - .5, m + 1.5], [cx + tw / 2, y, m + .06], [cx - tw / 2, y, m + .06]); o.quad('solido', escuro(toldoC), [cx + tw / 2, y - .52, m + 1.5], [cx - tw / 2, y - .52, m + 1.5], [cx - tw / 2, y - .03, m + .06], [cx + tw / 2, y - .03, m + .06]); o.quad('solido', '#fff3dc', [cx - tw / 2, y - .72, m + 1.5], [cx + tw / 2, y - .72, m + 1.5], [cx + tw / 2, y - .5, m + 1.5], [cx - tw / 2, y - .5, m + 1.5]); } }
        o.caixa('solido', claro, b, 0, m + .08, .45, TERREO, .3); o.caixa('solido', claro, 0, TERREO - .12, m + .3, w + .5, .3, .75);
        const vao = w / n;
        if (est === 0) for (let i = 1; i < n; i += 2) if (alto || rnd() < .72) for (let f = 0; f < nf; f++) { const x = a + (i + .5) * vao, y = TERREO + f * H; o.caixa('solido', claro, x, y - .02, m + .55, vao * .92, .14, 1.1); if (sem % 2) o.caixa('metal', '#a9c3c6', x, y + .12, m + 1.06, vao * .9, .85, .05); else { o.caixa('solido', cor, x, y + .12, m + 1.05, vao * .92, .8, .09); o.caixa('solido', claro, x, y + .92, m + 1.05, vao * .95, .07, .16); } if (rnd() < .2) L.arbustos.push(local(o, x + .8, y + .15, m + .8, .5)); }
        if (est === 3) for (let f = 0; f <= nf; f++) o.caixa('solido', claro, 0, TERREO + f * H - .16, m + .28, w + .5, .22, .56);
        if (est !== 1) for (let q = 0; q < n * nf * .13; q++) { const i = rnd() * n | 0, f = rnd() * nf | 0; if (est === 0 && i % 2) continue; const x = a + (i + .5) * vao + vao * .3, y = TERREO + f * H + .12; o.caixa('solido', '#f2f2ee', x, y, m + .2, .82, .52, .36); o.caixa('solido', '#5a6062', x, y + .08, m + .39, .5, .36, .02); }
        if (est === 1 && alto) for (const x of [a + .3, b - .3]) o.caixa('solido', claro, x, TERREO, m + .1, .7, p.h - TERREO + 1, .35);
      });
      // cobertura
      const w = p.w, d = p.d, y = p.h; o.caixa('solido', '#b8aea0', 0, y - .2, 0, w, .2, d); for (const s of [-1, 1]) { o.caixa('solido', claro, 0, y - .25, s * (d / 2 + .02), w + .5, 1.15, .3); o.caixa('solido', claro, s * (w / 2 + .02), y - .25, 0, .3, 1.15, d + .5); }
      const ax = (rnd() - .5) * w * .4, az = (rnd() - .5) * d * .4; o.caixa('solido', p.cor, ax, y, az, 4.6, 3, 4); o.caixa('solido', claro, ax, y + 3, az, 5, .2, 4.4); if (!fundo) { for (let i = 0; i < 2; i++) { const tx = -ax + i * 2.6 - 1, tz = -az * .8; o.cilindro('solido', '#2f78b7', tx, y + .6, tz, 1, 1.15, 1.5, 12); o.cilindro('solido', '#2a6aa3', tx, y + 2.1, tz, 1.15, .5, .35, 12); o.caixa('solido', '#8b8378', tx, y, tz, 1.8, .6, 1.8); } o.cilindro('metal', '#999', ax + 1, y + 3.2, az, .05, .03, 5, 5); }
      if (alto) L.brilhos.push([p.x + ax + (fundo ? 0 : 1), y + (fundo ? 3.6 : 8.2), p.z + az, '#ff3b30', fundo ? 6 : 4, 1]);
    });
  }
  const local = (o, x, y, z, s) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(o.base); return [v.x, v.z, v.y, s]; };
  mapa.PREDIOS.forEach(p => p.tipo === 'predio' ? predio(p, false) : p.tipo === 'casa' ? solo.push([p.x, p.z - 4, 18, 12]) : solo.push([p.x, p.z - p.frente * 2, p.w, p.d - 4])); mapa.FUNDO.forEach(p => predio(p, true));
  especiais(o, mapa, uv, L);

  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) L[i % 3 ? 'palmeiras' : 'arvores'].push([s * (264 + i * 13 + rnd2() * 7), -137 + rnd2() * 9, -.1, .9 + rnd2() * .6]); // coqueiral nas margens
  r.marcos = criarMarcos(cena, mapa, L);

  // ---------- postes ---------- (os do mapa + extras nas ruas que correm em Z) [x, z, giro]
  r.postes = [...mapa.POSTES.map(([x, z]) => [x, z, 0]), ...mapa.VIAS_X.flatMap((x, i) => [-93, -67, -13, 13, 67, 93].map((z, k) => (i + k) % 2 ? [x + 8.4, z, -Math.PI / 2] : [x - 8.4, z, Math.PI / 2]))];
  const VIDRO_POSTE = new THREE.Color('#ffd9a0').multiplyScalar(1.7); for (const [x, z, g] of r.postes) o.em(x, .04, z, g, () => { const c = '#2f4d4c'; o.cilindro('metal', c, 0, 0, 0, .2, .16, .5, 10); o.cilindro('metal', c, 0, .4, 0, .1, .07, 6.6, 8); o.barra('metal', c, [0, 6.6, 0], [0, 7.15, 1.1], .05); o.barra('metal', c, [0, 7.15, 1.1], [0, 7.2, 2.3], .05); o.caixa('metal', c, 0, 7.12, 2.4, .34, .13, .85); o.caixa('neon', VIDRO_POSTE, 0, 7.075, 2.4, .28, .05, .7); });
  const BANHO = [[40, 4, -104.5, 11, '#ffa050'], [27, 3, -104, 9, '#ff9040'], [53, 3, -104, 9, '#ff9040'], [-40, 5, 30.5, 11, '#ffb060'], [-56, 7, 29, 9, '#ff5a4d'], [-24, 7, 29, 9, '#2fd8c8'], [-40, 13, 29, 8, '#46d8d0'], [118, 5, 27, 10, '#c78cff'], [120, 4.5, 107, 14, '#ffae50'], [-121, 3.5, 100.5, 9, '#ffb060'], [40, 1.5, 0, 9, '#ffc080']];
  const GLB = `if(uNoite>.1){vec3 bl=vec3(0.);${BANHO.map(b => { const c = new THREE.Color(b[4]); return `{vec3 q=vMundo-vec3(${b.slice(0, 3).map(v => v.toFixed(1))});bl+=vec3(${[c.r, c.g, c.b].map(v => v.toFixed(3))})*exp(-dot(q,q)/${(b[3] * b[3] * .55).toFixed(1)});}`; }).join('')}totalEmissiveRadiance+=diffuseColor.rgb*bl*uNoite*uNoite*1.05*aceso(vMundo);}`;
  // Cada janela é um cômodo: apagada, quente, fria, abajur, cortina colorida ou TV piscando. Alguns andares inteiros dormem.
  const JANELA = /* glsl */`{vec2 cel=floor(vUvJ*4.);float sd=floor(vDado+.5);float hs=fract(sin(dot(cel+sd*7.3,vec2(12.9898,78.233)))*43758.5453),h2=fract(hs*57.31),h3=fract(hs*311.7),an=fract(sin(cel.y*17.1+sd*3.7)*917.3);float ac=step(1.-(.2+.42*an)*uJanelas,hs);
    vec2 q=fract(vUvJ*4.);vec3 lz=mix(vec3(1.,.42,.13),vec3(1.,.72,.36),h2);lz=mix(lz,vec3(.72,.86,1.),step(.86,h2));lz=mix(lz,vec3(1.,.28,.3),step(.95,h3));
    float forc=.25+1.1*h3*h3;float tv=step(.9,fract(hs*83.1));forc*=mix(1.,.55+.45*sin(uTempo*7.+hs*90.)*sin(uTempo*3.1+hs*50.),tv);lz=mix(lz,vec3(.25,.5,1.),tv);
    float aba=exp(-dot((q-vec2(.3+.4*h2,.45)),(q-vec2(.3+.4*h2,.45)))*14.);forc*=.45+1.1*aba+.35*q.y;
    totalEmissiveRadiance+=lz*orm.r*ac*aceso(vMundo)*forc*(.3+dot(sampledDiffuseColor.rgb,vec3(.8)))*1.25;}`;
  const uJ = { uJanelas: { value: 0 } }; r.janelas = uJ.uJanelas;
  const cortes = []; // malhas da cidade que serão fatiadas
  T.fachadas().forEach((tx, i) => { const g = o.geometria('fach' + i); if (!g) return; cortes.push([poe(g, comMundo(S({ ...tx, metalnessMap: tx.roughnessMap, metalness: 1, roughness: 1, vertexColors: true, envMapIntensity: 1.1 }), { ao: .35, uniforms: uJ, vcab: 'attribute float dado;varying float vDado;varying vec2 vUvJ;', vert: 'vDado=dado;vUvJ=uv;', cab: 'varying float vDado;varying vec2 vUvJ;uniform float uJanelas;',
    cor: '/*SEMCOR*/vec3 orm=texture2D(roughnessMap,vRoughnessMapUv).rgb;diffuseColor.rgb*=mix(vColor.rgb,vec3(1.),orm.r);diffuseColor.rgb*=.8+.35*texture2D(uRuido,(vMundo.xy+vMundo.zy)*.02).r;' + GASTO.replace('MASC', '(1.-orm.r)'), emissao: JANELA }), { espelho: true }), { ponte: 200 }]); });
  const lj = T.lojas(); const { repinta: _r, ...ljm } = lj; r.lojas = S({ ...ljm, metalnessMap: lj.roughnessMap, metalness: 1, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0 }); cortes.push([poe(o.geometria('lojas'), comMundo(r.lojas, { ao: .25, emissao: 'totalEmissiveRadiance*=aceso(vMundo);' }), { sombra: false, espelho: true }), { ponte: 200 }]);
  const mSolido = comMundo(S({ vertexColors: true, roughness: .84, normalMap: nReb, normalScale: new THREE.Vector2(.6, .6), side: THREE.FrontSide }), { ao: .3, cor: 'diffuseColor.rgb*=.8+.36*texture2D(uRuido,(vMundo.xy+vMundo.zy)*.045).r;' + GASTO.replace('MASC', '.75*smoothstep(.35,.9,vMundo.y)'), emissao: GLB }); cortes.push([poe(o.geometria('solido'), mSolido, { espelho: true }), { espelho: -62, ponte: 400 }]); // no espelho só entra a fileira da orla
  cortes.push([poe(o.geometria('metal'), comMundo(S({ vertexColors: true, roughness: .34, metalness: .75 }), { ao: .2 })), { ponte: 500 }]);
  r.vidro = S({ color: '#33505a', roughness: .07, metalness: .7, emissive: '#ffb364', emissiveIntensity: 0 }); poe(o.geometria('vidro'), comMundo(r.vidro, { emissao: 'float ix=vMundo.x+vMundo.z,al=mod(vMundo.y,3.2),cg=floor(ix/.95),hg=fract(sin(cg*127.1)*43758.5),qx=(fract(ix/.95)-.5+(hg-.5)*.3)*.95,alt=1.1+hg*.35;float gente=step(.42,fract(hg*17.))*max((1.-smoothstep(-.02,.02,length(vec2(qx,al-alt-.2))-.12)),(1.-smoothstep(-.02,.02,max(abs(qx)-.23+max(al-alt+.12,0.)*.8,al-alt))));float lu=exp(-pow(length(vec2((fract(ix*.42)-.5)*2.4,al-2.45))*3.2,2.));totalEmissiveRadiance*=(vec3(.3,.22,.15)+vec3(.5,.42,.32)*smoothstep(.2,3.,al))*(1.-gente*.82)+lu*vec3(1.6,1.3,.9);totalEmissiveRadiance*=aceso(vMundo);' }), { sombra: false });
  r.neon = comMundo(new THREE.MeshBasicMaterial({ vertexColors: true }), { cor: 'diffuseColor.rgb*=mix(.05,1.,aceso(vMundo));' }); cortes.push([poe(o.geometria('neon'), r.neon, { sombra: false, recebe: false, espelho: true }), { ponte: 500 }]);
  r.placas = S({ map: tPlacas, emissiveMap: tPlacas, emissive: '#ffffff', emissiveIntensity: 0, roughness: .4 }); poe(o.geometria('placas'), comMundo(r.placas, { emissao: 'totalEmissiveRadiance*=aceso(vMundo);' }), { sombra: false });
  const gr = T.grama(), gg = o.geometria('grama'); { const u = gg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 4, u.getY(i) / 4); } poe(gg, comMundo(S({ ...gr }), { cor: 'diffuseColor.rgb*=.65+.7*texture2D(uRuido,vMundo.xz*.035).r;' }), { sombra: false });
  const tl = T.telha(); poe(o.geometria('telha'), S({ ...tl, vertexColors: true, side: THREE.DoubleSide }));
  // miudezas de um só material: palha, estátua dourada, açaí, tapete
  const mi = new Obra(); for (const [n, rg] of [['palha', 0], ['estatua', 0], ['acai', 0], ['tapete', 0]]) if (o.baldes[n]) { const b = o.baldes[n], q = mi.balde('m'), k = q.p.length / 3; const cor = n === 'acai' ? new THREE.Color('#3a0f3f') : null; q.p.push(...b.p); q.n.push(...b.n); q.u.push(...b.u); if (cor) for (let i = 0; i < b.c.length; i += 3) q.c.push(cor.r, cor.g, cor.b); else q.c.push(...b.c); q.i.push(...b.i.map(i => i + k)); }
  poe(mi.geometria('m'), S({ vertexColors: true, roughness: .42, normalMap: nReb, side: THREE.DoubleSide }), { sombra: false });
  r.fonte = poe(o.geometria('agua'), comMundo(S({ color: '#2d6f80', roughness: .06, metalness: .2, normalMap: T.aguaNormal(), normalScale: new THREE.Vector2(.5, .5) }), { emissao: 'totalEmissiveRadiance+=vec3(.05,.5,.5)*uNoite*uNoite*.5;', normal: 'normal=normalize(normal+vec3(sin(vMundo.x*7.+uTempo*4.)*.05,0.,cos(vMundo.z*8.-uTempo*3.)*.05));' }), { sombra: false });

  // ---------- sombra de contato: moldura escura em volta de cada prédio, por cima da calçada ----------
  r.manchas = lista => { const s = new Obra(), b = s.balde('s'), poe1 = (x, y, z, u, v, f) => { b.p.push(x, y, z); b.n.push(0, 1, 0); b.u.push(u, v); b.c.push(f, f, f); };
    for (const [x, z, w, d] of solo) { const e = 3.6, k = b.p.length / 3, X = w / 2, Z = d / 2; for (const [q, f] of [[0, .24], [e, 1]]) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) poe1(x + sx * (X + q), .065, z + sz * (Z + q), 9, 9, f); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.i.push(k + i, k + 4 + j, k + j, k + i, k + 4 + i, k + 4 + j); } }
    for (const [x, z, y, R] of lista) { const k = b.p.length / 3; for (const [u, v] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) poe1(x + u * R, y, z + v * R, u, v, 1); b.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const m = new THREE.Mesh(s.geometria('s'), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3, vertexShader: 'attribute vec3 color;varying vec3 c;void main(){c=vec3(uv,color.r);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;void main(){float a=c.x>5.?0.:.72*max(exp(-dot(c.xy,c.xy)*3.2)-.041,0.);gl_FragColor=vec4(vec3(c.z*(1.-a)),1.);}' })); m.renderOrder = 1; cena.add(m); };
  const lp = r.postes.map(([x, z, g]) => [x, z, .04, 1, g]);
  const cg = new THREE.CylinderGeometry(.16, 3.9, 7, 24, 1, true); cg.translate(0, 3.55, 2.4); r.cones = instancias(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...U, k: { value: 1 } }, vertexShader: GLSL_ACESO + 'varying float vA;varying float vY;varying vec3 vN,vV,vW;void main(){vY=uv.y;vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;vA=aceso(w.xyz);vec4 m=viewMatrix*w;vN=mat3(viewMatrix)*mat3(instanceMatrix)*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying float vA;varying float vY;varying vec3 vN,vV,vW;uniform float uTempo,k;uniform sampler2D uRuido;void main(){vec3 n=normalize(vN),v=normalize(vV);float f=abs(dot(n,v));float d=length(vV);float p=texture2D(uRuido,vec2(vW.x+vW.z,vW.y*.8)*.09+vec2(uTempo*.012,-uTempo*.02)).r*.65+texture2D(uRuido,vec2(vW.x-vW.z,vW.y)*.27+uTempo*.02).g*.45;float corpo=.035+.5*pow(clamp(vY,0.,1.),3.)+.1*pow(clamp(vY,0.,1.),1.2);gl_FragColor=vec4(vec3(1.,.6,.26)*(f*f)*corpo*(.35+1.35*smoothstep(.3,.75,p))*smoothstep(0.,.14,vY)*smoothstep(1.5,7.,d)*exp(-d*.01)*k*vA,1.);}' }), lp, cena, { sombra: false, recebe: false }); r.cones.renderOrder = 6;
  // poça de luz: multiplica o que já está no chão (resultado = chão * (1 + luz))
  const pocas = [...r.postes.map(q => { const l = luzDe(q); return [l[0], l[1], .085, 9.5, 0]; }), [40, -109.5, .125, 15, 0], [-40, 31, .09, 13, 0], [120, 30, .1, 11, 0], [120, 109, .1, 12, 0], [-121, 104, .24, 8, 0], [40, 0, .17, 15, 0]];
  { const b = o.balde('clarao'); for (const [x, z, y, R] of pocas) { const k = b.p.length / 3; for (const [u, v] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { b.p.push(x + u * R, y, z + v * R); b.n.push(0, 1, 0); b.u.push(u + 10, v + 10); b.c.push(1, 1, 1); } b.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    r.pocas = new THREE.Mesh(o.geometria('clarao'), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, uniforms: { uApagao: U.uApagao }, vertexShader: GLSL_ACESO + 'varying float vA;varying vec2 u;void main(){u=uv;vA=aceso(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float vA;varying vec2 u;void main(){vec3 c;if(u.x>5.){vec2 q=u-10.;c=vec3(1.,.6,.28)*max(exp(-dot(q,q)*4.2)-.015,0.)*3.6;}else{float x=smoothstep(0.,.09,u.x)*(1.-smoothstep(.91,1.,u.x));c=vec3(1.,.62,.32)*x*pow(clamp(u.y,0.,1.),1.7)*3.2;}gl_FragColor=vec4(c*vA,1.);}' })); r.pocas.renderOrder = 1.5; cena.add(r.pocas); }
  // fiação pendurada entre postes, bem brasileira
  { const pts = [], linhas = {}; for (const [x, z] of mapa.POSTES) (linhas[z] ||= []).push(x); for (const z in linhas) { const xs = linhas[z].sort((a, b) => a - b); if (+z < -100) continue; for (let i = 0; i + 1 < xs.length; i++) if (xs[i + 1] - xs[i] < 65) for (const [y, dz, c] of [[6.3, 0, .9], [6.05, .1, 1.2], [5.8, -.08, 1.0], [6.6, .05, .7]]) for (let k = 0; k < 10; k++) for (const t of [k / 10, (k + 1) / 10]) pts.push(xs[i] + (xs[i + 1] - xs[i]) * t, y - Math.sin(t * Math.PI) * c, +z + dz); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); cena.add(r.fios = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#15181a' }))); }

  // Os letreiros usam a fonte da página; quando ela chega, repinta
  document.fonts?.load('40px "Titan One"').then(f => { if (!f.length) return; tPlacas.image = T.letreiros().t.image; tPlacas.needsUpdate = true; lj.repinta(); r.marcos.repinta(); }).catch(() => {});

  r.manchas([...mapa.ARVORES.map(([x, z]) => [x, z, .165, 2.6, 0]), ...L.arvores.map(([x, z, y]) => [x, z, y + .15, 2.2, 0]), ...mapa.PALMEIRAS.map(([x, z]) => [x, z, .075, 1.25, 0]), ...r.postes.map(([x, z]) => [x, z, .08, .75, 0]), ...L.contato]);
  Object.assign(r, criarNatureza(cena, mapa, { ...L, normalReboco: nReb })); r.canal = criarCanal(cena, { reboco: nReb, brilhos: L.brilhos, barco: r.barcos });
  for (let i = 0; i < 130; i++) L.brilhos.push([-700 + rnd() * 1400, 3 + rnd() * 9, -655 + rnd() * 10, rnd() < .8 ? '#ffc076' : '#7ff0e4', 4 + rnd() * 4, 0]);
  r.postes.forEach(q => { const l = luzDe(q); L.brilhos.push([l[0], 7.05, l[1], '#ffb765', 3.4, 0]); });
  { const g = new THREE.BufferGeometry(), B = L.brilhos, c = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.flatMap(b => b.slice(0, 3)), 3)); g.setAttribute('cor', new THREE.Float32BufferAttribute(B.flatMap(b => c.set(b[3]).toArray()), 3)); g.setAttribute('ex', new THREE.Float32BufferAttribute(B.flatMap(b => [b[4], b[5]]), 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U }, vertexShader: GLSL_ACESO + 'attribute vec3 cor;attribute vec2 ex;varying vec3 c;uniform float uAltura,uTempo,uNoite;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_Position.z-=.0006*gl_Position.w;float s=ex.x*.5*uAltura*projectionMatrix[1][1]*.5/max(-p.z,.5);float k=ex.y>.5&&ex.y<1.5?.25+.75*step(.5,fract(uTempo*.45+position.x*.13)):.88+.12*sin(uTempo*1.7+position.x*3.+position.z);c=cor*k*uNoite*(ex.y>1.5?1.:aceso(position))*min(1.,s/2.6)*exp(p.z*.0009);gl_PointSize=clamp(s,2.6,uAltura*.16);}', fragmentShader: 'varying vec3 c;void main(){float r=length(gl_PointCoord*2.-1.);float a=(1.-smoothstep(0.,1.,r));gl_FragColor=vec4(c*(a*a*a*.8+(1.-smoothstep(.0,.26,r))*2.6),1.);}' });
    r.pontos = new THREE.Points(g, m); r.pontos.frustumCulled = false; r.pontos.renderOrder = 7; espelha(r.pontos); cena.add(r.pontos); }
  moldeSombra(cena, cena.children.filter(m => m.isMesh && !m.isInstancedMesh && m.castShadow && m.geometry.index));
  for (const [m, op] of cortes) fatiar(m, op); fatiar(mCalc, { lados: false, grade: 80 }); fatiar(r.areia, { lados: false, grade: 120 }); fatiar(r.troncos, { lados: false, ponte: 260 }); fatiar(r.mata, { lados: false, grade: 160, ponte: 300 }); fatiar(r.rio.ponte, { ponte: 400, grade: 160 });
  for (const q of r.marcos.lista) q.f = fatiar(q.m, { uma: q.longe < 1e6, ponte: 300 });
  return r;
}
