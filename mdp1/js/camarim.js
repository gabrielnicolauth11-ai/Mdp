// Camarim e garagem: palco fixo na orla, câmera de vitrine e o painel de escolhas.
// Só a exposição muda de lugar; posição, missão e modo do jogo ficam como estavam e voltam ao sair.
import * as THREE from 'three';

const PALCO = { x: 50, z: -124.6, piso: .07, camera: .46 };      // camera: rumo a partir do palco; olha para a ponte
const suave = (dt, k) => 1 - Math.exp(-dt * k);
const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Enquadramento: y = altura do centro; alto/largo = metros que precisam caber na área livre; sobe = elevação da câmera.
const CORPO = { y: .93, alto: 2.12, largo: 1.5, sobe: .05, fov: 30, giro: .28 };
const ROSTO = { cabeca: true, alto: .56, largo: .56, sobe: .03, fov: 26, giro: .34 };
const CARRO = { y: .62, alto: 2, largo: 5.15, sobe: .16, fov: 38, giro: .8, roda: true };
const RODA = { y: .4, alto: 1.25, largo: 1.9, sobe: .06, fov: 34, giro: 1.12, eixo: true };

// curto = nome no botão; nome = título da escolha; som = ruído ao trocar; i = desenho do ícone
const CATEGORIAS = {
  cabelo: { curto: 'Corte', nome: 'Cabelo', cena: ROSTO, som: 'tesoura', i: '<circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8.2 8.2 20 18M8.2 15.8 20 6"/>' },
  corCabelo: { curto: 'Tintura', nome: 'Cor do cabelo', cena: ROSTO, som: 'spray', i: '<path d="M12 3.5c3.6 4.3 5.6 7.2 5.6 10a5.6 5.6 0 0 1-11.2 0c0-2.8 2-5.7 5.6-10z"/><path d="M9.4 14a2.7 2.7 0 0 0 2.3 2.7"/>' },
  bigode: { curto: 'Barba', nome: 'Bigode e barba', cena: ROSTO, som: 'tesoura', i: '<path d="M12 10.5c-1.6-2.2-4.6-2-5.6.4-.6 1.5-2 1.9-3.4 1.1.3 3.3 2.6 4.6 5 4.2 2-.3 3.3-1.3 4-2.9.7 1.6 2 2.6 4 2.9 2.4.4 4.7-.9 5-4.2-1.4.8-2.8.4-3.4-1.1-1-2.4-4-2.6-5.6-.4z"/>' },
  oculos: { curto: 'Óculos', nome: 'Óculos', cena: ROSTO, som: 'clique', i: '<circle cx="6.8" cy="13" r="3.8"/><circle cx="17.2" cy="13" r="3.8"/><path d="M10.6 12.4c.8-.8 2-.8 2.8 0M3 12l1.5-4.5M21 12l-1.5-4.5"/>' },
  roupa: { curto: 'Roupa', nome: 'Roupa', cena: CORPO, som: 'tecido', i: '<path d="M8.5 4 3.5 7l2 4 2-1v10h9V10l2 1 2-4-5-3c-.6 1.6-1.9 2.4-3.5 2.4S9.1 5.6 8.5 4z"/>' },
  corRoupa: { curto: 'Tecido', nome: 'Cor da roupa', cena: CORPO, som: 'tecido', i: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.6 0 2-1 1.5-2.2-.6-1.5.3-2.8 2-2.8h2A3 3 0 0 0 20.5 12c0-4.7-3.8-8.5-8.5-8.5z"/><path d="M7.5 12v.1M9.5 8v.1M14.5 8v.1"/>' },
  tipo: { curto: 'Modelo', nome: 'Modelo', cena: CARRO, som: 'motor', i: '<path d="M4 16.7H3v-3.9l2.6-.9L8 8h7.5l3 4 2.5.8v3.9h-1.8M8.4 16.7H15M8.5 12H18"/><circle cx="6.2" cy="16.7" r="2"/><circle cx="17" cy="16.7" r="2"/>' },
  cor: { curto: 'Pintura', nome: 'Pintura', cena: CARRO, som: 'spray', i: '<path d="M6 10h7.5v10H6zM7.7 10V6.8h4V10M15.5 6h.1M18.5 4h.1M18.5 8h.1M6 13.5h7.5"/>' },
  roda: { curto: 'Rodas', nome: 'Rodas', cena: RODA, som: 'catraca', i: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 9.8V6M12 18v-3.8M9.8 12H6M18 12h-3.8"/>' },
  acabamento: { curto: 'Brilho', nome: 'Acabamento', cena: CARRO, som: 'spray', i: '<path d="M12 3.5 14 10l6.5 2-6.5 2-2 6.5-2-6.5L3.5 12 10 10z"/>' },
};
const OUTRA = '<circle cx="12" cy="12" r="7.5"/><path d="M12 8.5v7M8.5 12h7"/>';
const categoria = (k, aba) => { const n = k[0].toUpperCase() + k.slice(1); return CATEGORIAS[k] || { curto: n, nome: n, cena: aba === 'carro' ? CARRO : CORPO, som: 'clique', i: OUTRA }; };
const ABAS = [['ela', 'Marina'], ['ele', 'Gabriel'], ['carro', 'Carro']];
const ehCor = o => String(o.id)[0] === '#';

const CSS = `
#camarim{position:fixed;inset:0;z-index:4;color:var(--papel);--fundo:#210c18f2}
#camarim .palco{position:absolute;inset:0;touch-action:none;cursor:grab}
#camarim .palco:active{cursor:grabbing}
#camarim button{min-height:44px;padding:4px 8px;border-radius:11px;font-size:15px;line-height:1.12;background:#fff6ec1f;color:var(--papel)}
#camarim .abas{position:absolute;z-index:1;top:calc(10px + var(--t));left:calc(12px + var(--l));right:calc(12px + var(--r));display:flex;gap:4px;padding:4px;border-radius:15px;background:var(--fundo);max-width:440px;margin:0 auto}
#camarim .abas button{flex:1;background:none;font-size:16px}
#camarim .abas button.on{background:var(--papel);color:var(--vinho)}
#camarim .folha{position:absolute;left:0;right:0;bottom:0;padding:10px calc(14px + var(--r)) calc(12px + var(--b)) calc(14px + var(--l));background:var(--fundo);border-radius:20px 20px 0 0}
#camarim .miolo{max-width:460px;margin:0 auto;display:grid;gap:9px}
#camarim .cats{display:flex;gap:2px}
#camarim .cats button{flex:1 1 0;padding:5px 0 7px;display:grid;justify-items:center;gap:2px;font-size:13px;font-weight:600;background:none;border-radius:0;color:#fff6ecc4;box-shadow:inset 0 -2px #fff6ec26}
#camarim .cats button.on{color:var(--sol);box-shadow:inset 0 -3px var(--sol)}
#camarim svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#camarim .nome{display:flex;gap:7px;font-size:15px;line-height:1.2}#camarim .nome b{font-weight:800}#camarim .nome span{color:#fff6ecc4}
#camarim .fila{display:grid;gap:8px;min-height:96px;align-content:start}
#camarim .fila.uma{align-content:center}
#camarim .fila .tx.on{background:var(--papel);color:var(--ink);box-shadow:0 0 0 3px var(--sol)}
#camarim .fila .cor{padding:0;box-shadow:inset 0 0 0 1.5px #ffffff4d}
#camarim .fila .cor.on{box-shadow:inset 0 0 0 1.5px #0003,0 0 0 2px #210c18,0 0 0 5px var(--sol)}
#camarim .fila .orig{font-size:13px;padding:4px 2px}
#camarim .acoes{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:8px}
#camarim .acoes button{min-height:48px}
#camarim .acoes .pronto{background:var(--sol);color:var(--ink);font-size:18px}
#camarim .acoes button:disabled{opacity:.4}
#camarim .gira{position:absolute;left:0;top:0;display:flex;gap:7px;align-items:center;padding:5px 11px;border-radius:99px;background:#210c18b8;font-size:14px;white-space:nowrap;pointer-events:none;transition:opacity .4s}
#camarim .gira.foi{opacity:0}#camarim .gira svg{width:20px;height:20px}
@media(max-height:700px){#camarim .folha{padding-top:6px}#camarim .miolo{gap:7px}}
@media(orientation:landscape) and (max-height:560px){
 #camarim .folha{left:auto;top:0;width:calc(min(46vw,390px) + var(--r));padding:10px calc(14px + var(--r)) calc(10px + var(--b)) 14px;border-radius:20px 0 0 20px;display:grid;align-content:end}
 #camarim .miolo{width:100%;gap:8px}
 #camarim .abas{left:auto;right:calc(14px + var(--r));width:calc(min(46vw,390px) - 28px);background:#fff6ec14;margin:0}
}
@media(orientation:landscape) and (min-height:385px) and (max-height:560px){#camarim .miolo{gap:11px}#camarim .fila{min-height:112px}#camarim .fila button{min-height:52px}}
`;

function opcoes(CATALOGO, aba) {
  const c = Object.fromEntries(Object.entries(CATALOGO[aba] || {}).filter(([, l]) => Array.isArray(l) && l.length));
  if (aba === 'ela' && !c.oculos) c.oculos = [{ id: true, nome: 'Com óculos' }, { id: false, nome: 'Sem óculos' }];
  return c;
}
/** Joga fora o que não existe mais no catálogo; o jogo segue com o padrão. */
export function limpaVisual(visual, CATALOGO) {
  for (const aba in visual) { const C = opcoes(CATALOGO, aba); for (const k in visual[aba]) if (!C[k]?.some(o => o.id === visual[aba][k])) delete visual[aba][k]; }
  visual.carro.tipo ??= CATALOGO.carro.tipo[0].id; visual.carro.cor ??= CATALOGO.carro.cor[0].id;
}

/** d: { grafico, som, CATALOGO, visual, luz, modelo(q), refaz(q), arruma(), guarda(), escuro() } */
export function criarCamarim(d) {
  const { grafico, som, CATALOGO, visual, luz } = d, { cena, camera } = grafico;
  let aba = null, cat = null, voltar = null, antes = null, tempo = 0, parado = 9, giro = 0, inercia = 0, sobe = 0, pulo = 1, pose = null, medir = 0, pula = true;
  const livre = { x: 0, y: 0, w: 1, h: 1 }, foco = new THREE.Vector3(PALCO.x, 0, PALCO.z), alvo = new THREE.Vector3(), ponto = new THREE.Vector3(), atual = { x: 0, y: 1, z: 0, d: 6, sobe: .1, fov: 34, ox: 0, oy: 0 };
  const lembra = { ela: 'cabelo', ele: 'cabelo', carro: 'tipo' };
  const cenaDe = () => categoria(cat, aba).cena;

  // ---------- palco: disco escuro com um filete de luz ----------
  const disco = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, '#1a1016'], [.45, '#2a1a24'], [.86, '#3a2733'], [1, '#2a1a24']].forEach(([p, k]) => r.addColorStop(p, k)); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const mapa = new THREE.CanvasTexture(c); mapa.colorSpace = THREE.SRGBColorSpace;
    const tampo = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, PALCO.piso, 72), new THREE.MeshStandardMaterial({ map: mapa, roughness: .32, metalness: .1 }));
    const filete = new THREE.Mesh(new THREE.TorusGeometry(1, .016, 6, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, .55) }));
    const grupo = new THREE.Group(); tampo.position.y = PALCO.piso / 2; filete.position.y = PALCO.piso; tampo.receiveShadow = true; grupo.add(tampo, filete); grupo.position.set(PALCO.x, 0, PALCO.z); grupo.visible = false; cena.add(grupo); return grupo;
  })();

  // ---------- painel ----------
  const el = (tag, classe, pai, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; if (tag === 'button') e.type = 'button'; pai?.append(e); return e; };
  const desenho = i => `<svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>`;
  const raiz = el('section', '', document.body); raiz.id = 'camarim'; raiz.hidden = true; raiz.setAttribute('aria-label', 'Camarim e garagem'); el('style', '', raiz, CSS);
  const palco = el('div', 'palco', raiz), gira = el('div', 'gira', raiz); gira.innerHTML = desenho('<path d="M4 12a8 4 0 0 0 11 3.7M20 12A8 4 0 0 0 5 9.8M15.5 12.5l-.5 3.2-3-.5"/>') + 'Arrasta pra girar';
  const abas = el('div', 'abas', raiz), folha = el('div', 'folha', raiz), miolo = el('div', 'miolo', folha), cats = el('div', 'cats', miolo), nome = el('div', 'nome', miolo), fila = el('div', 'fila', miolo), acoes = el('div', 'acoes', miolo);
  nome.setAttribute('aria-live', 'polite');
  const botao = (texto, classe, pai, faz) => { const b = el('button', classe, pai, texto); b.onclick = () => { som.iniciar(); faz(); }; return b; };
  const bOriginal = botao('Voltar ao original', '', acoes, original); botao('Surpresa', 'surpresa', acoes, surpresa); botao('Pronto', 'pronto', acoes, () => { som.efeito('toque'); fecha(); });

  /** corRoupa sem escolha fica indefinida: a peça usa a cor dela. */
  const valor = k => visual[aba][k] ?? (k === 'corRoupa' ? undefined : opcoes(CATALOGO, aba)[k][0].id);
  function desenha() {
    const C = opcoes(CATALOGO, aba), info = categoria(cat, aba), l = C[cat], v = valor(cat);
    abas.replaceChildren();
    for (const [k, n] of ABAS) { const b = botao(n, k === aba ? 'on' : '', abas, () => { if (k !== aba) { som.efeito('toque'); troca(k); } }); b.setAttribute('aria-pressed', k === aba); }
    cats.replaceChildren();
    for (const k of Object.keys(C)) {
      const i = categoria(k, aba), b = botao('', k === cat ? 'on' : '', cats, () => { som.efeito('toque'); cat = lembra[aba] = k; parado = 9; desenha(); });
      b.innerHTML = desenho(i.i); b.append(i.curto); b.setAttribute('aria-pressed', k === cat); b.setAttribute('aria-label', i.nome); b.dataset.cat = k;
    }
    const lista = cat === 'corRoupa' ? [{ id: undefined, nome: 'Original' }, ...l] : l, cor = l.every(ehCor), n = lista.length;
    nome.replaceChildren(); el('b', '', nome, info.nome); el('span', '', nome, cat === 'corRoupa' && v === undefined ? 'Original da peça' : l.find(o => o.id === v)?.nome || '');
    const col = cor ? Math.max(4, Math.min(6, Math.ceil(n / 2))) : n < 3 ? n : n === 4 ? 2 : 3;
    fila.style.gridTemplateColumns = `repeat(${col},minmax(0,1fr))`; fila.classList.toggle('uma', n <= col); fila.replaceChildren();
    for (const o of lista) {
      const c = ehCor(o), on = o.id === v, b = botao(c ? '' : o.nome, (c ? 'cor' : 'tx') + (on ? ' on' : '') + (o.id === undefined ? ' orig' : ''), fila, () => escolhe(o.id));
      if (c) { b.style.background = o.id; b.title = o.nome; b.setAttribute('aria-label', o.nome); } b.setAttribute('aria-pressed', on);
    }
    bOriginal.disabled = Object.keys(C).every(k => valor(k) === (k === 'corRoupa' ? undefined : C[k][0].id)); medir = 0;
  }
  function escolhe(id) {
    if (valor(cat) === id) return som.efeito('toque');
    if (id === undefined) delete visual[aba][cat]; else visual[aba][cat] = id;
    if (cat === 'roupa') delete visual[aba].corRoupa;
    aplica(categoria(cat, aba).som, cat);
  }
  function original() { for (const k in visual[aba]) delete visual[aba][k]; limpaVisual(visual, CATALOGO); aplica(aba === 'carro' ? 'motor' : 'tecido'); }
  function surpresa() {
    const C = opcoes(CATALOGO, aba), v = visual[aba];
    for (const k in C) { const q = k === 'oculos' ? C[k] : C[k].filter(o => o.id !== valor(k)); if (q.length) v[k] = q[Math.floor(Math.random() * q.length)].id; }
    if (C.corRoupa && Math.random() < .35) delete v.corRoupa;
    aplica('surpresa'); solta('confete', 26);
  }
  function aplica(ruido, k) {
    d.guarda(); d.refaz(aba); pulo = 0; const carro = aba === 'carro';
    som.efeito(ruido === 'motor' ? (visual.carro.tipo === 'eletrico' ? 'eletrico' : 'ronco') : ruido);
    if (ruido !== 'surpresa') solta(k === 'roda' ? 'faisca' : carro ? 'poeira' : 'coracao', carro ? 8 : 4);
    if (!carro && cenaDe() === CORPO) pose = { acao: ruido === 'surpresa' ? 'danca' : 'acenar', resta: 1.7 };
    desenha();
  }
  function solta(tipo, n) {
    if (tipo === 'faisca') eixoDaRoda(ponto); else ponto.set(PALCO.x, aba !== 'carro' ? 1.8 : tipo === 'poeira' ? .3 : 1.5, PALCO.z);
    grafico.particula(tipo, ponto, n);
  }

  // ---------- arrasto ----------
  let dedo = null, px = 0, py = 0;
  palco.addEventListener('pointerdown', e => { if (dedo !== null) return; dedo = e.pointerId; px = e.clientX; py = e.clientY; inercia = 0; parado = 0; try { palco.setPointerCapture(dedo); } catch { /* já soltou */ } });
  palco.addEventListener('pointermove', e => {
    if (e.pointerId !== dedo) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; parado = 0;
    giro += dx * .0105; inercia = Math.max(-7, Math.min(7, inercia * .6 + dx * .2)); sobe = Math.max(-.12, Math.min(.5, sobe + dy * .003)); if (Math.abs(dx) > 2) gira.classList.add('foi');
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) palco.addEventListener(t, e => { if (e.pointerId === dedo) dedo = null; });
  addEventListener('keydown', e => { if (aba && e.code === 'Escape') fecha(); });

  // ---------- abrir e fechar ----------
  function troca(k) {
    aba = k; const C = opcoes(CATALOGO, aba); cat = C[lembra[aba]] ? lembra[aba] : Object.keys(C)[0];
    parado = 9; inercia = sobe = 0; pose = null; pulo = 1; giro = cenaDe().giro; pula = true; d.arruma(); desenha();
  }
  function abre(k, aoSair) {
    voltar = aoSair; antes = { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, dist: luz.distance, forca: luz.intensity, cor: luz.color.clone() };
    luz.distance = 26; raiz.hidden = false; gira.classList.remove('foi'); disco.visible = true; troca(k); quadro(0);
  }
  function fecha(calado) { // calado: não volta para o menu que abriu
    if (!aba) return; for (const q of ['ela', 'ele', 'bolt', 'carro']) d.modelo(q).grupo.scale.setScalar(1);
    aba = dedo = null; raiz.hidden = true; disco.visible = false; d.arruma();
    camera.position.copy(antes.p); camera.quaternion.copy(antes.q); camera.fov = antes.fov; camera.clearViewOffset(); camera.updateProjectionMatrix();
    luz.distance = antes.dist; luz.intensity = antes.forca; luz.color.copy(antes.cor); if (calado !== true) voltar?.();
  }

  // ---------- câmera, luz e pose ----------
  function eixoDaRoda(v) { const h = PALCO.camera + giro, m = d.modelo('carro'), l = m.meiaLargura || .9, z = (m.farois?.[0].z || 2.1) * .64; return v.set(PALCO.x + Math.sin(h) * z - Math.cos(h) * l, .4, PALCO.z + Math.cos(h) * z + Math.sin(h) * l); }
  function mede() { // área da tela que sobra para o palco
    const h = innerHeight, f = folha.getBoundingClientRect(), a = abas.getBoundingClientRect(), deitado = f.left > 40;
    livre.w = deitado ? f.left : innerWidth; livre.y = deitado ? 8 : a.bottom + 4; livre.h = Math.max(80, (deitado ? h - 14 : f.top - 6) - livre.y);
    gira.style.transform = `translate(-50%,0) translate(${livre.x + livre.w / 2}px,${livre.y + 4}px)`;
  }
  function quadro(dt) {
    tempo += dt; parado += dt; if (medir-- <= 0) { mede(); medir = 20; }
    const w = innerWidth, h = innerHeight, q = cenaDe(), m = d.modelo(aba), carro = aba === 'carro', esc = d.escuro();
    // giro: solta com inércia; parado um tempo, a pessoa volta de frente e o carro segue rodando devagar
    if (dedo === null) {
      giro += inercia * dt; inercia *= Math.exp(-3.5 * dt);
      if (parado > 3.5) { if (q.roda) giro += .22 * dt * Math.min(1, (parado - 3.5) / 1.5); else giro += angDif(carro ? q.giro : Math.sin(tempo * .45) * q.giro, giro) * suave(dt, 2.2); }
    }
    pulo = Math.min(1, pulo + dt * 3.2); const raio = carro ? 2.75 : .95;
    m.grupo.position.set(PALCO.x, PALCO.piso, PALCO.z); m.grupo.rotation.set(0, PALCO.camera + giro, 0); m.grupo.scale.setScalar(1 + Math.sin(pulo * Math.PI) * (carro ? .018 : .03));
    for (const r of disco.children) r.scale.set(raio, 1, raio);
    if (pose && (pose.resta -= dt) <= 0) pose = null;
    if (carro) { m.animar(dt, { vel: 0, direcao: q.eixo ? 0 : Math.sin(tempo * .8) * .5, freio: false, noite: esc }); for (const p of ['ela', 'ele', 'bolt']) d.modelo(p).animar(dt, { vel: 0, acao: 'sentado' }); }
    else {
      m.animar(dt, { vel: 0, acao: pose && q === CORPO ? pose.acao : null });
      const b = d.modelo('bolt'), s = Math.sin(PALCO.camera), c = Math.cos(PALCO.camera); b.animar(dt, { vel: 0, acao: 'sentado' });
      b.grupo.position.set(PALCO.x + c * .62 + s * .12, PALCO.piso, PALCO.z - s * .62 + c * .12); b.grupo.rotation.set(0, PALCO.camera - .35, 0);
    }
    // câmera: a distância faz o assunto caber exatamente na área livre
    const dist = Math.max(q.alto * h / livre.h, q.largo * h / livre.w) / (2 * Math.tan(q.fov * Math.PI / 360)), k = pula ? 1 : suave(dt, 5); pula = false;
    if (q.eixo) eixoDaRoda(alvo); else alvo.set(PALCO.x, PALCO.piso + (q.cabeca ? (m.altura || 1.7) - .165 : q.y), PALCO.z);
    const vai = (n, v) => { atual[n] += (v - atual[n]) * k; };
    vai('x', alvo.x); vai('y', alvo.y); vai('z', alvo.z); vai('d', dist); vai('fov', q.fov); vai('sobe', q.sobe + sobe * (q.cabeca ? .5 : 1)); vai('ox', w / 2 - (livre.x + livre.w / 2)); vai('oy', h / 2 - (livre.y + livre.h / 2));
    const a = PALCO.camera, ce = Math.cos(atual.sobe);
    camera.position.set(atual.x + Math.sin(a) * ce * atual.d, Math.max(.25, atual.y + Math.sin(atual.sobe) * atual.d), atual.z + Math.cos(a) * ce * atual.d);
    camera.fov = atual.fov; camera.setViewOffset(w, h, atual.ox, atual.oy, w, h); camera.lookAt(atual.x, atual.y, atual.z);
    // luz principal: alta, na frente e um pouco de lado, perto do assunto
    const la = a - (carro ? .62 : .42), ld = carro ? 4.2 : 1.75; luz.position.set(atual.x + Math.sin(la) * ld, atual.y + (carro ? 2.7 : .75), atual.z + Math.cos(la) * ld);
    luz.color.set('#ffe6d0'); luz.intensity = carro ? (esc ? 32 : 18) : esc ? 9 : 3;
  }
  return { abre, fecha, quadro, foco, get aba() { return aba; } };
}
