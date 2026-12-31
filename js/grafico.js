// Gráfico da Missão Pitomba: monta a cidade, controla hora do dia, sombras, reflexo do rio, partículas e pós-processamento.
import * as THREE from 'three';
import * as mapa from './mapa.js';
import { CELULAR, MAXIMO } from './aparelho.js';
import { ligaCortes, confereGrupos, preparaSimples, semCortes } from './grafico/visivel.js';
import { criarMultidao } from './grafico/multidao.js';
import { liberaTelas } from './grafico/texturas.js';
import { U, ESPELHAVEL, aceso, CLIMA } from './grafico/util.js';
import { criarFenda } from './grafico/fenda.js';
import { criarTempo, mistura, luzDoCeu } from './grafico/tempo.js';
import { criarCeu, HORAS, HORAS_LISTA } from './grafico/ceu.js';
import { criarAgua } from './grafico/agua.js';
import { criarCidade, luzDe } from './grafico/cidade.js';
import { criarParticulas } from './grafico/particulas.js';
import { criarPos } from './grafico/pos.js';
import { criarRastros } from './grafico/rastros.js';
import { criarFarois, remendaLuzes } from './grafico/farois.js';
export { HORAS_LISTA };

// Fora do alcance do mapa de sombra a sombra some aos poucos, sem linha dura.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('return shadow;', 'vec2 bS=abs(shadowCoord.xy-.5);return mix(shadow,1.,smoothstep(.41,.495,max(bS.x,bS.y)));');

remendaLuzes();
// Celular: sombra com 4 amostras suavizadas no lugar de umas 20.
if (CELULAR) THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('#if defined( SHADOWMAP_TYPE_PCF )', `#if 1
  vec2 sT=1./shadowMapSize,sP=shadowCoord.xy*shadowMapSize-.5,sF=fract(sP),sB=(floor(sP)+.5)*sT;
  shadow=mix(mix(texture2DCompare(shadowMap,sB,shadowCoord.z),texture2DCompare(shadowMap,sB+vec2(sT.x,0.),shadowCoord.z),sF.x),mix(texture2DCompare(shadowMap,sB+vec2(0.,sT.y),shadowCoord.z),texture2DCompare(shadowMap,sB+sT,shadowCoord.z),sF.x),sF.y);
#elif defined( SHADOWMAP_TYPE_PCF )`);
// Neblina rasteira em todos os materiais. A parte inteira da densidade guarda a força dela (assim nenhum material precisa de uniform novo).
{ const C = THREE.ShaderChunk;
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;varying float vFogY;');
  C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;vFogY=dot(mvPosition.xyz-viewMatrix[3].xyz,viewMatrix[1].xyz);');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;varying float vFogY;');
  C.fog_fragment = C.fog_fragment.replace('exp( - fogDensity * fogDensity * vFogDepth * vFogDepth )', 'exp( - fract(fogDensity) * fract(fogDensity) * vFogDepth * vFogDepth - floor(fogDensity) * .0042 * vFogDepth * exp(-max(vFogY,0.)*.42) )'); }

const QUAL = [
  { pr: 1, sombra: 1024, alcance: 40, passo: 2, espelho: 0 },
  { pr: 1.5, sombra: 1536, alcance: 50, passo: 1, espelho: .32 },
  { pr: 2, sombra: 2048, alcance: 62, passo: 1, espelho: .5 },
];

if (MAXIMO) { // a cena é desenhada menor e somada quadro a quadro: a textura pode vir um nível mais detalhada, que a soma tira o chuvisco
  const C = THREE.ShaderChunk, b = '-.85'; C.map_fragment = C.map_fragment.replace('texture2D( map, vMapUv )', `texture2D( map, vMapUv, ${b} )`); C.normal_fragment_maps = C.normal_fragment_maps.replace(/texture2D\( normalMap, vNormalMapUv \)/g, 'texture2D( normalMap, vNormalMapUv, -.5 )'); C.emissivemap_fragment = C.emissivemap_fragment.replace('texture2D( emissiveMap, vEmissiveMapUv )', `texture2D( emissiveMap, vEmissiveMapUv, ${b} )`); C.alphamap_fragment = C.alphamap_fragment.replace('texture2D( alphaMap, vAlphaMapUv )', 'texture2D( alphaMap, vAlphaMapUv, -.5 )'); }
if (MAXIMO) { QUAL[0] = QUAL[1] = QUAL[2]; Object.assign(QUAL[2], { pr: 2.25, sombra: 2560, alcance: 58, passo: 1, espelho: .45 });
  // Sombra macia de verdade: dura no pé do objeto e mais aberta conforme se afasta dele
  THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(', `float sBil(sampler2D m,vec2 S,vec2 uv,float z){vec2 T=1./S,p=uv*S-.5,f=fract(p),b=(floor(p)+.5)*T;return mix(mix(texture2DCompare(m,b,z),texture2DCompare(m,b+vec2(T.x,0.),z),f.x),mix(texture2DCompare(m,b+vec2(0.,T.y),z),texture2DCompare(m,b+T,z),f.x),f.y);}
  float getShadow(`).replace('#if defined( SHADOWMAP_TYPE_PCF )', `#if 1
    vec2 sT=1./shadowMapSize;
    if(shadowRadius>2.){float bl=0.,nb=0.;for(int i=0;i<6;i++){float a=float(i)*2.4,r=sqrt((float(i)+.5)/6.)*8.;float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*r*sT));if(d<shadowCoord.z){bl+=d;nb+=1.;}}
      if(nb>5.5)shadow=0.;else if(nb>.5){float r=clamp((shadowCoord.z-bl/nb)*420./2.2,.75,3.6);shadow=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?float(i*2-3):0.,i>2?float(i*2-7):0.);shadow+=sBil(shadowMap,shadowMapSize,shadowCoord.xy+o*r*sT,shadowCoord.z);}shadow/=5.;}}
    else{shadow=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?float(i*2-3):0.,i>2?float(i*2-7):0.);shadow+=sBil(shadowMap,shadowMapSize,shadowCoord.xy+o*1.3*sT,shadowCoord.z);}shadow/=5.;}
  #elif defined( SHADOWMAP_TYPE_PCF )`); }
if (CELULAR) { Object.assign(QUAL[0], { pr: 1.25, alcance: 34, passo: 2 }); Object.assign(QUAL[1], { pr: devicePixelRatio >= 2.9 ? 2 : 1.5, sombra: 1024, alcance: 40, passo: 1, espelho: devicePixelRatio >= 2.9 ? .24 : .26 }); QUAL[2] = QUAL[1]; }

export function criarGrafico(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .15, 1500); camera.position.set(-120, 3, -110); camera.lookAt(-60, 6, -200); cena.fog = new THREE.FogExp2('#fff', .002);

  const sol = new THREE.DirectionalLight('#fff', 3); sol.castShadow = true; sol.shadow.bias = -.0004; sol.shadow.normalBias = .06; sol.shadow.radius = 2.2; sol.shadow.camera.near = 1; sol.shadow.camera.far = 420; cena.add(sol, sol.target);
  // Luzes de poste: uma com sombra (o mais próximo) e outra de apoio. O número nunca muda, então nada recompila.
  const posteS = new THREE.SpotLight('#ffb468', 0, 24, 1.15, .5, 1.5); posteS.castShadow = !CELULAR; posteS.shadow.mapSize.set(1024, 1024); posteS.shadow.camera.near = .4; posteS.shadow.bias = -.002; posteS.shadow.normalBias = .04; posteS.shadow.autoUpdate = false; posteS.shadow.radius = -1; cena.add(posteS, posteS.target);
  const posteP = new THREE.PointLight('#ffb468', 0, 22, 1.6); cena.add(posteP); [sol, posteS, posteP].forEach(l => l.layers.enable(ESPELHAVEL));

  const ceu = criarCeu(renderer, cena), cidade = criarCidade(cena, mapa, renderer), agua = criarAgua(cena), particulas = criarParticulas(cena), pos = criarPos(renderer), rastros = criarRastros(cena), farol = criarFarois(cena, mapa.COLISORES); const multidao = MAXIMO ? criarMultidao(cena, mapa) : null; const cortes = ligaCortes(renderer, cena, camera); agua.passo = MAXIMO ? 1 : 2; agua.longe = [cidade.mata, cidade.rio.ponte, cidade.barcos.malha];
  const miolo = [cidade.barcos.malha], doRio = [cidade.tufos, cidade.arbustos, cidade.fios]; // o que some no meio da cidade / no meio do rio
  // Poeirinha dourada / vaga-lumes em volta do jogador
  const motes = (() => { const g = new THREE.BufferGeometry(), a = new Float32Array((MAXIMO ? 260 : 70) * 3).map(() => Math.random()); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, foco: { value: new THREE.Vector3() }, c: { value: new THREE.Color() } }, vertexShader: 'uniform vec3 foco;uniform float uTempo,uAltura;varying float k;void main(){vec3 s=vec3(30.,5.,30.),q=position*s+vec3(sin(uTempo*.3+position.y*40.),sin(uTempo*.5+position.x*50.)*.5,uTempo*.35);q=mod(q-foco,s)-s*.5;q.y=position.y*4.5+.3+sin(uTempo*.6+position.z*30.)*.3;vec4 p=viewMatrix*vec4(q.x+foco.x,q.y,q.z+foco.z,1.);gl_Position=projectionMatrix*p;gl_PointSize=.05*uAltura*projectionMatrix[1][1]*.5/max(-p.z,1.);k=(.5+.5*sin(uTempo*1.6+position.x*90.))*(1.-smoothstep(9.,15.,length(q.xz)))*smoothstep(1.5,4.,-p.z);}', fragmentShader: 'uniform vec3 c;varying float k;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(c*k*(1.-smoothstep(0.,1.,r)),1.);}' })); m.frustumCulled = false; m.renderOrder = 7; cena.add(m); return m; })();

  const solta = (t, q, n) => particulas.solta(t, q, n);
  const fenda = criarFenda(cena, solta), clima = criarTempo(cena, solta, MAXIMO); let kTemp = 0, kRacha = 0;
  const LUZES = [...cidade.postes.map(luzDe), [40, -112], [40, -120], [-40, 33], [-40, 40], [120, 31], [120, 111], [-120, 111], [40, 8], [120, -108], [-56, -146]]; let qual = 1, hora = null, base = HORAS.tarde, p = HORAS.tarde, quadro = 0, tempo = 0, chafariz = 0; const T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), dir = new THREE.Vector3(), jato = new THREE.Vector3();

  let esc = 1, estagio = 0, provaSem = '', mudaTela = false;
  // Receitas do mesmo gráfico, da mais pesada para a mais leve. Nenhum efeito some: mudam só os tamanhos.
  const ESTAGIOS = MAXIMO ? [{ e: .95, m: .38, s: 1536 }, { e: .88, m: .34, s: 1536 }, { e: .81, m: .31, s: 1536 }, { e: .75, m: .28, s: 1536 }, { e: .69, m: .25, s: 1536 }, { e: .63, m: .22, s: 1536 }, /* daqui pra baixo a tela sai um pouco menor (p) e a cena continua com os mesmos pontos: alivia só o acabamento */ { e: .64, m: .225, s: 1536, p: .89 }, { e: .585, m: .20, s: 1536, p: .89 }, { e: .53, m: .18, s: 1536, p: .89 }, { e: .55, m: .18, s: 1536, p: .80 }] : // no Máximo a tela sai sempre no mesmo tamanho, e a junção de quadros completa o que a cena não desenhou
    (devicePixelRatio >= 2.9 ? [1, .87, .75, .66, .58, .5] : [1, .88, .77, .67, .58]).map(e => ({ e }));
  const semMs = MAXIMO; // a borda lisa é do acabamento. Ligar e desligar a do sistema no meio do jogo obrigava a placa a remontar todos os materiais: era o tranco de 300 ms
  function poeEstagio(i) {
    estagio = Math.max(0, Math.min(ESTAGIOS.length - 1, i)); const g = ESTAGIOS[estagio], q = QUAL[qual];
    if (g.m) { q.espelho = g.m; if (q.sombra !== g.s) { q.sombra = g.s; sol.shadow.mapSize.set(g.s, g.s); sol.shadow.map?.dispose(); sol.shadow.map = null; renderer.shadowMap.needsUpdate = true; quadro = 0; } }
    esc = g.e; mudaTela = true; /* troca no começo do próximo quadro: trocar depois de desenhar piscaria preto */
  }
  const umPixel = new Uint8Array(4);
  /** Tempo real de um quadro neste aparelho, em ms (espera a placa de vídeo terminar). */
  function cronometra(n = 6, foco) { const gl = renderer.getContext(), fim = () => { renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, umPixel); }; render(.001, foco); fim();
    // Só a ida e volta até a placa já custa vários ms no iPhone: mede isso à parte e desconta, senão o aparelho parece mais fraco do que é.
    let vazio = 1e9; for (let i = 0; i < 3; i++) { const v = performance.now(); fim(); vazio = Math.min(vazio, performance.now() - v); }
    const t = performance.now(); for (let i = 0; i < n; i++) render(.001, foco); fim(); return Math.max(.1, (performance.now() - t - vazio) / n); }
  /** Escolhe a receita que cabe com folga em 60 quadros por segundo. Roda atrás da tela de carregar. */
  function calibra(foco, alvo = 12.5) {
    const t0 = performance.now(), piso = Math.min(3, ESTAGIOS.length - 1); // ao abrir nunca começa abaixo daqui: imagem serrilhada só se faltar força jogando
    for (let i = 0; i < 4 && performance.now() - t0 < 700; i++) cronometra(8, foco); // o celular economiza energia parado: esquenta antes de medir
    for (let i = 0; i <= piso; i++) { poeEstagio(i); if (i === piso || Math.min(cronometra(6, foco), cronometra(6, foco)) <= alvo) break; if (performance.now() - t0 > 3000) { poeEstagio(piso); break; } }
    return estagio;
  }
  /** Teste de velocidade: quanto cada parte pesa, medido no aparelho. */
  function prova(foco) { const r = {}, i = estagio, com = (nome, sem) => { provaSem = sem; r[nome] = cronometra(8, foco); }; com('aquece', ''); com('Quadro inteiro', ''); com('sem espelho', 'espelho'); com('sem sombras', 'sombra'); com('sem gente e carros parados', 'gente'); provaSem = ''; multidao?.mostra(!longeDaOrla); esc = ESTAGIOS[i].e / 2; redimensionar(); com('metade da nitidez', ''); poeEstagio(i); delete r.aquece; return r; }
  /** Resolução da cena (0 a 1) sem mexer no tamanho da tela: é o que o controle de desempenho usa. */
  function escala(e) { if (e === esc) return; esc = e; const w = canvas.width, h = canvas.height; pos.tamanho(w, h, qual, esc, semMs); U.uAltura.value = h * esc | 0; }
  let ultL = 0, ultA = 0; // o iPhone às vezes muda o tamanho da tela sem avisar: a cada tanto confere, senão a imagem estica
  let vezConfere = 0; const confere = () => { if (vezConfere++ % 20) return; if (canvas.clientWidth && (canvas.clientWidth !== ultL || canvas.clientHeight !== ultA)) { redimensionar(); dispatchEvent(new Event('tela-mudou')); } };
  function redimensionar() {
    const q = QUAL[qual], w = Math.max(1, canvas.clientWidth || innerWidth), h = Math.max(1, canvas.clientHeight || innerHeight), pr = Math.min(devicePixelRatio || 1, q.pr) * (ESTAGIOS[estagio].p || 1); mudaTela = false; renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    const W = Math.floor(w * pr), H = Math.floor(h * pr); pos.tamanho(W, H, qual, esc, semMs); ultL = w; ultA = h; tamanhoAgua(W, H); U.uAltura.value = H * esc | 0; camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function setQualidade(n) {
    n = MAXIMO ? 2 : Math.max(0, Math.min(2, n | 0)); qual = n; const q = QUAL[n]; if (sol.shadow.mapSize.x !== q.sombra) { sol.shadow.mapSize.set(q.sombra, q.sombra); sol.shadow.map?.dispose(); sol.shadow.map = null; }
    poeAlcance(); cidade.tufos.visible = n > 0; cidade.arbustos.castShadow = n === 2; farol.qualidade(n); posteS.shadow.radius = n === 2 ? 1 : -1; brumas.visible = n > 0 && p.baixa > 2; quadro = 0; proxPoda = 0; redimensionar();
  }
  function setHora(h) {
    if (!HORAS[h] || h === hora) return; hora = h; base = ceu.hora(h); const n = base.noite, esc = n >= 1;
    multidao?.hora(h, n); cidade.cones.visible = cidade.pocas.visible = esc; cidade.pontos.visible = n > 0;
    motes.material.uniforms.c.value.set(esc ? '#b8ff6a' : '#d9b0ff').multiplyScalar(h === 'dia' ? .25 : esc ? 2 : 1.1); quadro = 0; poeClima();
  }
  /** Tudo que depende da hora E do temporal, num lugar só. Só roda quando um dos dois muda. */
  let kOuro = 0, kNeve = 0, kPoeira = 0; const AREIA = new THREE.Color('#8a4a34'), alcanceDaCasa = () => (casa.userData.fora ? 24 : 11); const OURO = new THREE.Color('#ffa04c'), LZ = new THREE.Vector3(); pos.ruido = U.uRuido.value;
  const LUZT = new THREE.Color(.20, .19, .52);
  function poeClima() {
    p = mistura(base, kTemp); if (kPoeira) { p.nevoa.lerp(AREIA, kPoeira * .85); p.nevoaF += (1 - p.nevoaF) * kPoeira * .8; p.nevoaD += kPoeira * .019; } if (kOuro && (!casa || casa.userData.fora)) { p.luzCor.lerp(OURO, kOuro * .85); p.luzF = Math.max(p.luzF * (1 + kOuro * .45), 3.4 * kOuro); LZ.copy(p.luz); LZ.y = LZ.y + (.24 - LZ.y) * kOuro; p.luz = LZ.normalize(); p.nevoa.lerp(OURO, kOuro * .16); p.quente = kOuro; } else p.quente = hora === 'tarde' ? 1 - kTemp : 0; if (casa && !casa.userData.fora) for (let i = 0; i < 3; i++) CLIMA[i] *= [.62, .56, .66][i]; const n = p.noite, esc = base.noite >= 1; U.uTemp.value = kTemp;
    sol.color.copy(p.luzCor); sol.intensity = p.luzF; U.uSolCor.value.copy(p.luzCor).multiplyScalar(p.luzF); U.uNevoa.value.copy(p.nevoa).multiplyScalar(p.nevoaF); U.uNevoaD.value = p.nevoaD;
    cena.fog.color.copy(U.uNevoa.value); cena.fog.density = p.nevoaD + base.baixa; farol.clima(p.feixe); brumas.visible = qual > 0 && p.baixa > 2; U.uNoite.value = n; pos.hora(p); agua.cor(p); clima.chove(kNeve > 0 ? 0 : kTemp);
    cidade.janelas.value = p.janelas; cidade.lojas.emissiveIntensity = hora === 'madrugada' ? .4 : n * 1.05; cidade.placas.emissiveIntensity = .12 + n * 1.25; cidade.vidro.emissiveIntensity = n * 1.5; cidade.neon.color.setScalar(.85 + n * 2.6);
    particulas.luz.set(esc ? '#8d8a8c' : hora === 'tarde' ? '#e6c8ff' : '#ffffff').multiplyScalar(esc ? .5 : 1.1).lerp(LUZT, kTemp); motes.visible = kTemp < .4; poeNevoa();
  }
  // Modo rio: o que é só da cidade por dentro para de ser desenhado E de ser calculado. Perto da orla (menos de uns 45 m) gente e carro voltam, porque dali dá para ver.
  let rio = false, longeDaOrla = false; const soRua = [cidade.tufos, cidade.arbustos, cidade.fios, cidade.fonte];
  // No rio não existe poste: as duas luzes deles saem da conta de cada ponto da tela. A sombra do sol cobre só a volta do jet, com o dobro da nitidez, e o espelho anda um quadro sim, um não.
  /** No rio as ondas borram o reflexo: ele pode nascer menor sem ninguém ver, e o quadro que o desenha fica leve. */
  function tamanhoAgua(W, H) { const e = (QUAL[qual].espelho || 0) * (rio ? .68 : 1); agua.tamanho(W * e | 0, H * e | 0); }
  function modoRio(v) { v = !!v; if (v !== rio) { rio = v; posteS.visible = posteP.visible = !v; agua.passo = v ? 2 : MAXIMO ? 1 : 2; { const pr = renderer.getPixelRatio(); tamanhoAgua(ultL * pr | 0, ultA * pr | 0); } poeAlcance(); proxPoda = 0; } if (!rio) saiDoRio(); }
  // Modo casa: só o que está dentro dela é desenhado. As duas luzes de poste viram a luz da sala e a da cozinha, para nenhum material ser remontado.
  let casa = null; const guardaC = [];
  function modoCasa(g) { casa = g || null; if (g) g.visible = true; posteS.visible = posteP.visible = !!g || !rio; poeClima(); poeAlcance(); neve(kNeve); proxPoda = 0; }
  const ficaNaCasa = o => o === casa || o.isLight || !o.isMesh && !o.isPoints && !o.isGroup || o.userData.casa || (o.isGroup && Math.hypot(o.position.x - casa.position.x, o.position.z - casa.position.z) < (casa.userData.raio || 40)) || o.renderOrder === 50 || o === fenda.malhas[0] || o === clima.malhas[2] || casa.userData.loja && (o.userData.loja || o === clima.malhas[3] || o === clima.malhas[4] || o === clima.malhas[0] && casa.userData.chuva);
  function escondeCidade() { guardaC.length = 0; for (const o of cena.children) if (o.visible && !ficaNaCasa(o)) { guardaC.push(o); o.visible = false; } }
  function voltaCidade() { for (const o of guardaC) o.visible = true; }
  function luzDaCasa() { const lz = casa.userData.luzes; if (lz) { const f = camera.position, x = casa.position.x, z = casa.position.z, q = casa.userData.luz ?? 10; posteS.position.set(x + lz[0][0], lz[0][1], z + lz[0][2]); posteS.target.position.set(x + lz[0][0], 0, z + lz[0][2] + .01); posteS.target.updateMatrixWorld(); posteS.intensity = q; posteP.position.set(f.x + (x + lz[1][0] - f.x) * .35, lz[1][1], f.z + (z + lz[1][2] - f.z) * .35); posteP.intensity = q * 1.3; return; } posteS.position.set(casa.position.x - 4.2, 2.95, casa.position.z - 2.2); posteS.target.position.set(casa.position.x - 4.0, 0, casa.position.z - 2.3); posteS.target.updateMatrixWorld(); posteS.intensity = casa.userData.luz ?? 26; const tv = casa.userData.tv; posteP.position.set(casa.position.x + (tv ? 91.1 : -1.2), tv ? 2.6 : 2.3, casa.position.z + (tv ? 2.4 : 1.9)); posteP.intensity = tv ? 22 : (casa.userData.luz ?? 26) * .5; }
  /** Sol baixo e dourado por cima da hora que estiver valendo (0 a 1): só números, nada remonta. */
  function ouro(k) { k = Math.max(0, Math.min(1, +k || 0)); if (k === kOuro) return; kOuro = k; poeClima(); }
  /** Poeirão: fecha a vista num tom de areia (0 a 1). */
  function poeira(k) { k = Math.max(0, Math.min(1, +k || 0)); if (k === kPoeira) return; kPoeira = k; poeClima(); }
  /** Névoa rente ao chão, feita dentro do acabamento. */
  function poeNevoa() { const esc = base.noite >= 1; pos.nevoa.x = casa || kNeve > 0 && !kOuro ? 0 : Math.min(.85, (kNeve > 0 ? .5 : hora === 'tarde' ? .66 : esc ? .50 : .16) + kOuro * .14 + kTemp * .06); pos.nevoa.w = .42; pos.nevoa.z = .5; const n = U.uNevoa.value, l = p.luzCor, f = p.luzF * .022; pos.nevoaCor.set(n.r * 1.05 + l.r * f + .004, n.g * 1.05 + l.g * f + .008, n.b * 1.05 + l.b * f + .016); }
  function neve(k) { kNeve = Math.max(0, Math.min(1, +k || 0)); U.uNeve.value = casa ? 0 : kNeve; if (casa) clima.abrigo(casa.position.x, casa.position.z, 7.7, 5.2); else clima.abrigo(0, 0, 0, 0); poeNevoa(); clima.neva(kNeve); clima.chove(kNeve > 0 ? 0 : kTemp); }
  /** Retrato para a TV: fotografa o que `cam` vê num quadro pequeno. so = o que aparece */
  function foto(rt, cam, so) { const era = cena.children.map(o => o.visible); if (so) for (const o of cena.children) if (!o.isLight && !so.includes(o) && (o.isMesh || o.isPoints || o.isGroup)) o.visible = false; const rtA = renderer.getRenderTarget(); renderer.shadowMap.needsUpdate = false; cam.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(cena, cam); renderer.setRenderTarget(rtA); cena.children.forEach((o, i) => { o.visible = era[i]; }); }
  function poeAlcance() { const a = casa ? alcanceDaCasa() : rio ? Math.min(34, QUAL[qual].alcance) : QUAL[qual].alcance, c = sol.shadow.camera; c.left = c.bottom = -a; c.right = c.top = a; c.updateProjectionMatrix(); }
  function saiDoRio() { longeDaOrla = false; cortes.soRio = false; multidao?.mostra(true); for (const o of soRua) o.visible = true; }
  function confereRio() { const z = camera.position.z, quer = rio && (longeDaOrla ? z < -170 : z < -178); if (quer === longeDaOrla) return; if (!quer) return saiDoRio(); longeDaOrla = cortes.soRio = true; multidao?.mostra(false); }
  function tempestade(k) { k = Math.max(0, Math.min(1, +k || 0)); if (k === kTemp) return; kTemp = k; poeClima(); }
  // Sombra: centro à frente da câmera, travado na grade de texels para não tremer
  function sombra(foco) {
    const q = QUAL[qual], alc = casa ? alcanceDaCasa() : rio ? Math.min(34, q.alcance) : q.alcance; camera.getWorldDirection(dir); dir.y = 0; dir.normalize(); T.copy(foco).addScaledVector(dir, alc * .55); T.y = 0; const L = p.luz, tx = 2 * alc / q.sombra; X.set(0, 1, 0).cross(L).normalize(); Y.copy(L).cross(X);
    const a = T.dot(X), b = T.dot(Y); T.addScaledVector(X, Math.round(a / tx) * tx - a).addScaledVector(Y, Math.round(b / tx) * tx - b); sol.target.position.copy(T); sol.position.copy(T).addScaledVector(L, 210); sol.target.updateMatrixWorld(); sol.updateMatrixWorld();
  }
  // Cada luz fica presa a um poste e só troca apagada, com fade: nada pula na tela.
  const presas = [{ s: null, k: 0 }, { s: null, k: 0 }];
  function luzPostes(foco, dt) {
    if (p.noite < 1) { posteS.intensity = posteP.intensity = 0; presas[0].k = presas[1].k = 0; return; }
    const d2 = s => (s[0] - foco.x) ** 2 + (s[1] - foco.z) ** 2; let a = null, b = null; for (const s of LUZES) { if (!a || d2(s) < d2(a)) { b = a; a = s; } else if (!b || d2(s) < d2(b)) b = s; }
    const [A, B] = presas; let qA = a, qB = b; if (A.s === b && Math.sqrt(d2(b)) - Math.sqrt(d2(a)) < 3) { qA = b; qB = a; }
    [[A, qA], [B, qB]].forEach(([l, q]) => { if (l.s === q) l.k = Math.min(1, l.k + dt * 4); else { l.k -= dt * 6; if (l.k <= 0 || !l.s) { l.s = q; l.k = 0; } } });
    const f = l => l.k * aceso(l.s[0], l.s[1]) * THREE.MathUtils.smoothstep(-Math.sqrt(d2(l.s)), -24, -10); posteS.position.set(A.s[0], 6.9, A.s[1]); posteS.target.position.set(A.s[0], 0, A.s[1] + .01); posteS.target.updateMatrixWorld(); posteS.intensity = 58 * f(A); posteP.position.set(B.s[0], 6.6, B.s[1]); posteP.intensity = 34 * f(B);
  }
  // Peças miúdas de carros e pessoas (menos de 12% da maior malha do grupo; 6% na qualidade 2) não gastam desenho no mapa de sombra.
  let proxPoda = 0;
  function podaSombras() { preparaSimples(false); if (tempo < proxPoda) return; proxPoda = tempo + .5; confereGrupos(cena); for (const g of cena.children) if (g.isGroup && !g.userData.inteiro) { const l = []; let mx = 0; g.traverse(m => { if (m.isMesh) { if (MAXIMO) Math.hypot(g.position.x - camera.position.x, g.position.z - camera.position.z) < 45 ? m.layers.enable(ESPELHAVEL) : m.layers.disable(ESPELHAVEL); const u = m.userData; if (u.projeta === undefined) u.projeta = m.castShadow; const a = m.geometry.index || m.geometry.attributes.position; l.push([m, a.count]); if (u.projeta) mx = Math.max(mx, a.count); } }); for (const [m, n] of l) m.castShadow = m.userData.projeta && n > mx * (qual === 2 ? .06 : Math.hypot(g.position.x - camera.position.x, g.position.z - camera.position.z) > 24 ? .5 : .16);
    // carro ou gente longe da câmera: as peças miúdas saem de cena (por camada, para não brigar com o `visible` do jogo)
    const dl = Math.hypot(g.position.x - camera.position.x, g.position.z - camera.position.z), lm = qual < 2 ? 28 : 62, longe = g.userData.miudo = casa ? false : g.userData.miudo ? dl > lm - 3 : dl > lm; let maior = 0; for (const [, n] of l) maior = Math.max(maior, n); for (const [m, n] of l) if (n < maior * .2) longe ? m.layers.disable(0) : m.layers.enable(0); } }
  // Bancos de neblina rasteira da madrugada: cartões moles que vagam pela rua e pelo rio
  const brumas = (() => { const N = 34, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); const s = new Float32Array(N * 3).map(() => Math.random()); g.setAttribute('sem', new THREE.InstancedBufferAttribute(s, 3)); g.instanceCount = N;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, foco: { value: new THREE.Vector3() } }, vertexShader: 'attribute vec3 sem;uniform vec3 foco;uniform float uTempo;varying vec2 vU;varying float vA,vS;void main(){vec2 S=vec2(90.);vec2 c=mod(sem.xy*S+vec2(uTempo*.7,uTempo*.25)-foco.xz,S)-S*.5;float L=length(c);vec3 o=vec3(c.x+foco.x,.9+sem.z*.7,c.y+foco.z);vec4 p=viewMatrix*vec4(o,1.);p.xy+=position.xy*vec2(19.+sem.z*9.,3.4+sem.z*1.6);vU=uv;vS=sem.z;vA=(1.-smoothstep(30.,45.,L))*smoothstep(7.,17.,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 vU;varying float vA,vS;uniform sampler2D uRuido;uniform float uTempo;uniform vec3 uNevoa;void main(){vec2 q=vU*2.-1.;float f=max(1.-q.x*q.x,0.)*max(1.-q.y*q.y,0.);float n=texture2D(uRuido,vU*vec2(.5,.16)+vec2(vS*7.+uTempo*.008,vS*3.)).r;float a=f*f*smoothstep(.32,.72,n)*vA*.42;gl_FragColor=vec4(uNevoa*1.35+vec3(.004,.008,.012),a);}' })); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; cena.add(m); return m; })();
  // Quem corre no rio: rumo e velocidade saem do próprio deslocamento, para a esteira na água
  const antes = new THREE.Vector3(1e9, 0, 0); let vJet = 0;
  function esteira(foco, dt) {
    const J = U.uJet.value, dx = foco.x - antes.x, dz = foco.z - antes.z, d = Math.hypot(dx, dz), v = d < 6 && dt > 0 && foco.z < -148 && !(foco.y > .3) ? Math.min(1, d / dt / 24) : 0; antes.copy(foco); vJet += (v - vJet) * (1 - Math.exp(-dt * 4)); U.uJetV.value = vJet;
    J.x = foco.x; J.y = foco.z; if (d > .01 && d < 6) { const k = 1 - Math.exp(-dt * 5); J.z += (dx / d - J.z) * k; J.w += (dz / d - J.w) * k; const n = Math.hypot(J.z, J.w) || 1; J.z /= n; J.w /= n; }
  }
  const ultFoco = new THREE.Vector3(); let sombra2 = false, ritmoMundo = 1, emCarro = 1;
  function render(dt = .016, foco = camera.position) {
    ultFoco.copy(foco); renderer.info.reset(); if (mudaTela) redimensionar(); confere(); tempo += dt; U.uTempo.value = tempo; clima.tempoDaNeve(dt * ritmoMundo); if (!pronto) prepara(); motes.material.uniforms.foco.value.copy(foco); brumas.material.uniforms.foco.value.copy(foco); cidade.barcos.anima(tempo); cidade.canal.anima(tempo, camera); cidade.marcos.anima(dt, camera, foco, solta); rastros.anima(tempo); esteira(foco, dt); pos.fenda = kRacha; pos.fendaDir.copy(U.uFendaDir.value); confereRio(); if (!longeDaOrla) multidao?.anima(foco, camera, dt, emCarro, ritmoMundo); if (aquece > 0) { aquece--; for (const m of [...fenda.malhas, ...clima.malhas]) { m.userData.era ??= m.visible; m.visible = aquece > 0 || m.userData.era; if (!aquece) delete m.userData.era; } } else luzDoCeu(kRacha, clima.anima(dt, camera), fenda.anima(dt, camera), fenda.verde);
    if (!longeDaOrla && Math.hypot(foco.x - mapa.PRACA.x, foco.z - mapa.PRACA.z) < 48) { chafariz += dt * 26; const n = Math.min(6, chafariz | 0); chafariz -= n; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; jato.set(mapa.PRACA.x + Math.cos(a) * 1.5, 1.95, mapa.PRACA.z + Math.sin(a) * 1.5); particulas.solta('agua', jato, 1); } }
    particulas.anima(dt); if (longeDaOrla) { posteS.intensity = posteP.intensity = 0; presas[0].k = presas[1].k = 0; } else if (casa) luzDaCasa(); else luzPostes(foco, dt); podaSombras(); { const cz = camera.position.z; for (const o of miolo) o.visible = cz < -60; for (const o of doRio) o.visible = cz > -215 && (o !== cidade.tufos || qual > 0); cidade.fonte.visible = Math.hypot(camera.position.x - mapa.PRACA.x, camera.position.z - mapa.PRACA.z) < 80; if (longeDaOrla) for (const o of soRua) o.visible = false; agua.soBonito = qual < 2 ? [cidade.troncos, ...cidade.marcos.lista.filter(q => Math.hypot(camera.position.x - q.x, camera.position.z - q.z) > 130 && q.longe < 1e6).map(q => q.m)] : null; } camera.updateMatrixWorld(); farol.anima(camera); const atualiza = quadro++ % (sombra2 ? 2 : QUAL[qual].passo) === 0; if (atualiza) sombra(foco);
    // O reflexo vem antes de pedir a sombra: a câmera do espelho só vê a camada refletível e deixaria peças sem sombra.
    if (provaSem === 'gente') multidao?.mostra(false); if (casa) escondeCidade(); if (casa) agua.malha.visible = false; if (rio) agua.passo = 4; const refletiu = provaSem !== 'espelho' && !casa && agua.reflete(renderer, camera, dt); if (atualiza && provaSem !== 'sombra' && !(rio && refletiu)) renderer.shadowMap.needsUpdate = true; /* no rio, o quadro do reflexo não refaz a sombra: eram os dois juntos que estouravam o tempo */
    // Na qualidade 2, farol e poste refazem a sombra em quadros alternados
    if (qual === 2 && provaSem !== 'sombra') { farol.luz.shadow.needsUpdate = quadro % 2 === 0 && farol.luz.intensity > 0; posteS.shadow.needsUpdate = quadro % 2 === 1 && posteS.intensity > 0; }
    pos.foco.set(foco.x || 0, foco.y || 0, foco.z || 0); pos.rio = rio; pos.empurra(camera); renderer.setRenderTarget(pos.alvo); renderer.clear(); renderer.render(cena, camera); if (casa) voltaCidade(); pos.termina(camera, dt);
  }

  // Compila tudo no primeiro quadro (já com carros, pessoas e luzes do jogo na cena), inclusive o que só aparece à noite.
  let pronto = false, aquece = 3; // nos dois primeiros quadros os efeitos sobem à placa (parados), para o primeiro uso não engasgar
  function prepara() { pronto = true; confereGrupos(cena); preparaSimples(true); const esc = []; cena.traverse(o => { if (o.isLight) o.layers.enable(ESPELHAVEL); if (!o.visible) { esc.push(o); o.visible = true; } }); renderer.setRenderTarget(pos.alvo); renderer.compile(cena, camera); renderer.setRenderTarget(null); esc.forEach(o => { o.visible = false; }); pos.compila(); }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => location.reload()); // as imagens já saíram da memória: recomeça do último salvo
  setQualidade(1); setHora('tarde');
  /** Quanto custa um quadro agora, em ms, com a placa esperando terminar. Trava um instante: usar raro. */
  function custo() { return cronometra(1, ultFoco); }
  const soltas = []; function tudoVisivel(v) { semCortes(v); if (v) cena.traverse(o => { if (o.isMesh && o.frustumCulled) { soltas.push(o); o.frustumCulled = false; } }); else for (const o of soltas.splice(0)) o.frustumCulled = true; }
  return { tudoVisivel, custo, cortes, renderer, cena, camera, render, escala, calibra, prova, poeEstagio, get estagio() { return estagio; }, estagios: ESTAGIOS.length, libera: () => liberaTelas(renderer), get resolucao() { return esc; }, setHora, ouro, poeira, racha(v) { kRacha = Math.max(0, Math.min(1, +v || 0)); fenda.racha(kRacha); }, estalo: () => fenda.estalo(camera), tempestade, modoRio, modoCasa, corte() { proxPoda = 0; pos.corta(); }, neve, foto, mundo(v) { ritmoMundo = v; }, sombraLeve(v) { sombra2 = v; }, aPe(v) { emCarro = v ? 0 : 1; }, raio: clima.raio, feixe: (...a) => fenda.feixe(...a), raioDaFenda() { const v = fenda.ponto(camera, 170 + Math.random() * 40, new THREE.Vector3()); clima.raio(v.x, v.z, v); }, povo(v) { multidao?.povo(v); }, apagao(k) { U.uApagao.value = Math.max(0, Math.min(1, +k || 0)); }, get hora() { return hora; }, setQualidade, get qualidade() { return qual; }, particula: solta, velocidade: pos.velocidade, marcaPneu: rastros.marca, redimensionar, farois: farol.farois, transito: farol.transito };
}
