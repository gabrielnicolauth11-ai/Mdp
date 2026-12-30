// Controles de toque, teclado e mouse. Cria o próprio DOM dentro de `raiz` (#controles).
const RAIO = 58;          // curso do joystick em px
const ZONA_MORTA = .1;    // fração do curso ignorada
const TECLAS = {
  KeyW: 'cima', ArrowUp: 'cima', KeyS: 'baixo', ArrowDown: 'baixo', KeyA: 'esq', ArrowLeft: 'esq', KeyD: 'dir', ArrowRight: 'dir',
  ShiftLeft: 'correr', ShiftRight: 'correr', Space: 'pulo', KeyF: 'freio', KeyE: 'acao', KeyH: 'buzina', Escape: 'pausa',
};

const CSS = `
#controles{--lado:14px;--base:14px;--alt:104px;--acel:104px;--re:82px;--vao:8px;--mini:52px;touch-action:none;color:var(--papel)}
#controles *{touch-action:none;-webkit-tap-highlight-color:transparent}
#controles .zona{position:absolute;top:0;bottom:0;width:50%}
#controles .zona.e{left:0}#controles .zona.d{right:0}
#controles button{padding:0;margin:0;min-height:0;display:grid;place-items:center;color:var(--papel);background:#2b0f1eb8;box-shadow:inset 0 0 0 2px #fff6ec59;transition:background .12s,transform .12s,opacity .15s}
#controles button:active{transform:none}
#controles button.on{background:var(--sol);color:var(--ink);transform:scale(.95)}
#controles svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#controles .painel-d{position:absolute;right:calc(var(--lado) + var(--r));bottom:calc(var(--base) + var(--b));width:calc(var(--acel) + var(--re) + var(--vao));display:grid;gap:var(--vao)}
#controles .linha{display:flex;gap:var(--vao);justify-content:flex-end;height:var(--mini)}
#controles .linha button{flex:0 0 var(--mini);height:var(--mini);border-radius:50%}
#controles .linha .acao{flex:1 1 auto;border-radius:14px;background:var(--papel);color:var(--vinho);font-size:15px;line-height:1.1;padding:0 8px;box-shadow:0 3px 12px #0005}
#controles .pedais{display:flex;gap:var(--vao);align-items:flex-end;height:var(--alt)}
#controles .pedais button{font-size:16px;align-content:center;gap:4px;border-radius:18px;pointer-events:none}
#controles .re{width:var(--re);height:78%;font-size:14px!important}
#controles .acelera{width:var(--acel);height:100%}
#controles .acelera,#controles .acelera.on{color:#2b0f1e;font-weight:900;background:var(--sol);box-shadow:inset 0 0 0 4px var(--rosa),0 0 16px #ff2e93b3}
#controles .acelera.on{background:#ff6d00;box-shadow:inset 0 0 0 7px var(--rosa),0 0 30px 5px #ff2e93}
#controles .acelera svg{stroke-width:3.4}
#controles .correr{justify-self:end;width:var(--alt);height:var(--alt);border-radius:50%;font-size:16px;align-content:center;gap:2px}
#controles .pausa{position:absolute;top:calc(10px + var(--t));right:calc(10px + var(--r));width:48px;height:48px;border-radius:14px}
#controles .manche{position:absolute;left:0;top:0;width:0;height:0;opacity:0;transition:opacity .15s;pointer-events:none}
#controles .manche.on{opacity:1}
#controles .manche i{position:absolute;display:block;border-radius:99px}
#controles .aro{width:148px;height:148px;left:-74px;top:-74px;background:#2b0f1e59;box-shadow:inset 0 0 0 2px #fff6ec73}
#controles[data-modo=carro] .aro{height:64px;top:-32px;width:176px;left:-88px}
#controles .bolinha{width:56px;height:56px;left:-28px;top:-28px;background:var(--papel);box-shadow:0 3px 10px #0006}
#controles .ensina{position:absolute;left:calc(16px + var(--l));bottom:calc(46px + var(--b));width:calc(50% - 16px - var(--l) - 24px);max-width:170px;display:grid;justify-items:center;gap:4px;text-align:center;font-size:15px;line-height:1.25;text-shadow:0 1px 5px #000c;pointer-events:none}
#controles .ensina svg{width:44px;height:24px;filter:drop-shadow(0 1px 3px #0009)}
#controles[data-modo=carro] .correr,#controles[data-modo=pe] .pedais,#controles[data-modo=pe] .mao,#controles[data-modo=pe] .buzina{display:none}
/* direção fácil: duas setas grandes no lugar do arrasto */
#controles .setas{position:absolute;left:calc(var(--lado) + var(--l));bottom:calc(var(--base) + var(--b));width:min(172px,calc(100% - var(--acel) - var(--re) - var(--vao) - 3*var(--lado) - var(--l) - var(--r)));height:calc(var(--alt) + 12px);display:flex;gap:var(--vao)}
#controles .setas::before{content:'';position:absolute;inset:-60px -4px calc(-1*var(--base)) calc(-1*var(--lado))}
/* o toque vale na área toda; o desenho é só o círculo de vidro */
#controles .setas{align-items:flex-end;justify-content:space-around;gap:0}
#controles .setas button{flex:0 0 62px;height:62px;margin-bottom:6px;border-radius:50%;pointer-events:none;color:#fffc;background:radial-gradient(circle at 35% 25%,#ffffff2e,#ffffff0d 60%,#ff2e9314);box-shadow:inset 0 0 0 1.5px #ffffff57,0 2px 10px #0003}
#controles .setas button.on{color:#fff;background:radial-gradient(circle at 50% 50%,#ff2e9399,#ff5a0040);box-shadow:inset 0 0 0 2px #ffb3d9,0 0 18px #ff2e93a6;transform:scale(1.08)}
#controles .setas svg{width:28px;height:28px;stroke-width:2.8;filter:drop-shadow(0 1px 2px #000a)}#controles .setas .esq svg{margin-right:3px}#controles .setas .dir svg{margin-left:3px}
#controles:not([data-dir=facil]) .setas,#controles[data-modo=pe] .setas{display:none}
#controles[data-dir=facil][data-modo=carro] .ensina{bottom:calc(var(--alt) + 38px + var(--b))}#controles[data-dir=facil][data-modo=carro] .ensina svg{display:none}
/* parado com a ação na mão: o freio de mão dá lugar ao botão de ação */
#controles .linha:has(.acao:not([hidden])) :is(.mao:not(.on),.buzina){display:none}
#controles .linha :is(.mao,.pulo){font-size:15px;font-weight:800}#controles .linha .mao{flex-basis:62px;border-radius:26px;background:#cf0f6be6}
#controles .linha .acao{max-height:none;overflow:hidden}
/* cena, minijogo ou pergunta na tela: só sobra a pausa */
body:has(#mini:not([hidden])) #controles :is(.painel-d,.manche,.ensina,.setas),body:has(#escolha:not([hidden])) #controles :is(.painel-d,.manche,.ensina,.setas){opacity:0;pointer-events:none}
body:has(#mini:not([hidden])) #controles .painel-d *,body:has(#escolha:not([hidden])) #controles .painel-d *{pointer-events:none}
@media(max-height:740px){#controles{--lado:10px;--base:10px;--alt:86px;--acel:86px;--re:78px;--vao:6px;--mini:48px}}
@media(max-height:520px){#controles{--re:70px}#controles .re{font-size:12.5px!important}#controles .ensina{bottom:calc(24px + var(--b));max-width:140px}}
`;

const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONE = {
  pausa: svg('<path d="M8 5v14M16 5v14" stroke-width="4"/>'),
  mao: svg('<circle cx="12" cy="12" r="6.5"/><path d="M12 8.5v4M12 15.4v.1M3.6 6.5a10 10 0 0 0 0 11M20.4 6.5a10 10 0 0 1 0 11"/>'),
  buzina: svg('<path d="M4 10v4h3l8 4V6l-8 4zM18.5 9.5a4 4 0 0 1 0 5M21 7a8 8 0 0 1 0 10"/>'),
  cima: svg('<path d="M5 15l7-7 7 7"/>'), baixo: svg('<path d="M5 9l7 7 7-7"/>'),
  esq: svg('<path d="M15 4l-8 8 8 8"/>'), dir: svg('<path d="M9 4l8 8-8 8"/>'),
  correr: svg('<path d="M5 6l6 6-6 6M13 6l6 6-6 6"/>'),
  arrasta: '<svg viewBox="0 0 44 24" aria-hidden="true"><path d="M8 5l-6 7 6 7M36 5l6 7-6 7M3 12h38"/></svg>',
};

function el(tag, classe, html = '', rotulo) {
  const e = document.createElement(tag); e.className = classe; e.innerHTML = html;
  if (tag === 'button') { e.type = 'button'; e.tabIndex = -1; }
  if (rotulo) e.setAttribute('aria-label', rotulo);
  return e;
}

/** Zona morta e curva: preciso perto do centro, cheio na ponta. */
function curva(v, expoente) {
  const a = Math.min(1, Math.abs(v)); if (a <= ZONA_MORTA) return 0;
  return Math.sign(v) * Math.pow((a - ZONA_MORTA) / (1 - ZONA_MORTA), expoente);
}

export function criarControles(raiz) {
  const estilo = document.createElement('style'); estilo.textContent = CSS;
  const zonaE = el('div', 'zona e'), zonaD = el('div', 'zona d');
  const manche = el('div', 'manche', '<i class="aro"></i><i class="bolinha"></i>'), bolinha = manche.lastChild;
  const ensina = el('div', 'ensina', ICONE.arrasta + '<span></span>');
  const painel = el('div', 'painel-d'), linha = el('div', 'linha'), pedais = el('div', 'pedais');
  const bAcao = el('button', 'acao'), bMao = el('button', 'mao', 'Drift', 'Drift: segura na curva'), bPulo = el('button', 'pulo', 'Pula', 'Pular'), bBuzina = el('button', 'buzina', ICONE.buzina, 'Buzina');
  const bRe = el('button', 're', ICONE.baixo + '<span>Freio / Ré</span>'), bAcelera = el('button', 'acelera', ICONE.cima + '<span>Acelera</span>');
  const bCorrer = el('button', 'correr', ICONE.correr + '<span>Correr</span>'), bPausa = el('button', 'pausa', ICONE.pausa, 'Pausar');
  bAcao.hidden = true;
  const setas = el('div', 'setas'), bEsq = el('button', 'esq', ICONE.esq, 'Virar pra esquerda'), bDir = el('button', 'dir', ICONE.dir, 'Virar pra direita'); setas.append(bEsq, bDir);
  linha.append(bAcao, bMao, bPulo, bBuzina); pedais.append(bRe, bAcelera); painel.append(linha, pedais, bCorrer);
  raiz.append(estilo, zonaE, zonaD, manche, ensina, setas, painel, bPausa);

  const eixo = { x: 0, y: 0 }, cam = { dx: 0, dy: 0 };
  const teclas = new Set(), pedidos = new Set();
  const dedos = { correr: new Set(), freio: new Set() }; // ponteiros segurando cada botão
  const nasSetas = new Map();                            // ponteiro -> -1 (esquerda) | 1 (direita)
  let facil = true; try { facil = localStorage.getItem('mdp1-direcao') !== 'arrasta'; } catch { /* sem armazenamento */ }
  const nosPedais = new Map();                           // ponteiro -> 1 (acelera) | -1 (ré)
  const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const arrasto = new Map();                             // ponteiro -> última posição
  let modo = 'carro', visivel = false, textoDica = null, dicaDesde = 0;

  // ---------- eixo ----------
  function calcula() {
    const tem = t => teclas.has(t) ? 1 : 0, tx = tem('dir') - tem('esq'), ty = tem('cima') - tem('baixo');
    if (modo === 'carro') {
      const p = [...nosPedais.values()], pedal = p.includes(-1) ? -1 : p.includes(1) ? 1 : 0;
      const seta = Math.sign([...nasSetas.values()].reduce((a, b) => a + b, 0)); bEsq.classList.toggle('on', seta < 0); bDir.classList.toggle('on', seta > 0);
      eixo.x = tx || seta || curva(stick.x, 1.45); eixo.y = ty || pedal;
      bRe.classList.toggle('on', eixo.y < 0); bAcelera.classList.toggle('on', eixo.y > 0);
    } else {
      const m = Math.hypot(stick.x, stick.y), f = m ? curva(m, 1.2) / m : 0, tm = Math.hypot(tx, ty) || 1;
      eixo.x = tx || ty ? tx / tm : stick.x * f; eixo.y = tx || ty ? ty / tm : -stick.y * f;
    }
  }
  const captura = (e, alvo) => { try { alvo.setPointerCapture(e.pointerId); } catch { /* ponteiro já se foi */ } };
  function escuta(alvo, { desce, move, solta }) {
    alvo.addEventListener('pointerdown', e => { if (!visivel || e.button > 0) return; e.preventDefault(); captura(e, alvo); desce(e); });
    if (move) alvo.addEventListener('pointermove', move);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) alvo.addEventListener(t, solta || (() => {}));
  }

  // ---------- joystick flutuante e câmera ----------
  function soltaStick() { stick.id = null; stick.x = stick.y = 0; manche.classList.remove('on'); calcula(); }
  function moveStick(e) {
    let dx = e.clientX - stick.ox, dy = modo === 'carro' ? 0 : e.clientY - stick.oy; const m = Math.hypot(dx, dy);
    if (m > RAIO) { // a base vai atrás do dedo: inverter a curva responde na hora
      const k = (m - RAIO) / m; stick.ox += dx * k; stick.oy += dy * k; dx -= dx * k; dy -= dy * k;
    }
    stick.x = dx / RAIO; stick.y = dy / RAIO;
    manche.style.transform = `translate(${stick.ox}px,${stick.oy}px)`; bolinha.style.transform = `translate(${dx}px,${dy}px)`;
    if (Math.abs(stick.x) + Math.abs(stick.y) > .35) aprendeu();
    calcula();
  }
  const camera = {
    desce: e => arrasto.set(e.pointerId, [e.clientX, e.clientY]),
    move(e) { const a = arrasto.get(e.pointerId); if (!a) return; cam.dx += e.clientX - a[0]; cam.dy += e.clientY - a[1]; a[0] = e.clientX; a[1] = e.clientY; },
    solta: e => arrasto.delete(e.pointerId),
  };
  escuta(zonaD, camera);
  escuta(zonaE, {
    desce(e) {
      if (e.pointerType === 'mouse' || (facil && modo === 'carro') || stick.id !== null) return camera.desce(e); // com mouse a direção é no teclado
      stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; manche.classList.add('on'); moveStick(e);
    },
    move(e) { if (e.pointerId === stick.id) moveStick(e); else camera.move(e); },
    solta(e) { if (e.pointerId === stick.id) soltaStick(); else camera.solta(e); },
  });

  // ---------- pedais e botões ----------
  // Um alvo só: dá para escorregar o dedo de um pedal para o outro.
  function pisa(e) { const r = bAcelera.getBoundingClientRect(); nosPedais.set(e.pointerId, e.clientX >= r.left - 4 ? 1 : -1); calcula(); }
  escuta(pedais, { desce: pisa, move: e => nosPedais.has(e.pointerId) && pisa(e), solta: e => { if (nosPedais.delete(e.pointerId)) calcula(); } });
  function vira(e) { const r = setas.getBoundingClientRect(); nasSetas.set(e.pointerId, e.clientX < r.left + r.width / 2 ? -1 : 1); aprendeu(); calcula(); }
  escuta(setas, { desce: vira, move: e => nasSetas.has(e.pointerId) && vira(e), solta: e => { if (nasSetas.delete(e.pointerId)) calcula(); } });
  function segura(botao, acao) {
    const pinta = () => botao.classList.toggle('on', dedos[acao].size > 0);
    escuta(botao, { desce: e => { dedos[acao].add(e.pointerId); pinta(); }, solta: e => { dedos[acao].delete(e.pointerId); pinta(); } });
  }
  function aperta(botao, acao, pode = () => true) {
    escuta(botao, { desce: () => { if (!pode()) return; pedidos.add(acao); botao.classList.add('on'); }, solta: () => botao.classList.remove('on') });
  }
  segura(bMao, 'freio'); segura(bCorrer, 'correr');
  aperta(bBuzina, 'buzina'); aperta(bPulo, 'pulo'); aperta(bPausa, 'pausa');
  aperta(bAcao, 'acao', () => performance.now() - dicaDesde > 250); // evita sair do carro sem querer quando o botão acaba de surgir

  // ---------- teclado ----------
  addEventListener('keydown', e => {
    const t = TECLAS[e.code]; if (!t || !visivel || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return; // deixa o espaço ativar a opção em foco
    e.preventDefault(); if (e.repeat) return;
    teclas.add(t); if (t === 'acao' || t === 'buzina' || t === 'pausa' || t === 'pulo') pedidos.add(t); else if (t !== 'freio' && t !== 'correr') aprendeu();
    calcula();
  });
  addEventListener('keyup', e => { const t = TECLAS[e.code]; if (t && teclas.delete(t)) calcula(); });

  function zera() {
    teclas.clear(); pedidos.clear(); nosPedais.clear(); nasSetas.clear(); arrasto.clear(); dedos.correr.clear(); dedos.freio.clear(); cam.dx = cam.dy = 0;
    for (const b of raiz.querySelectorAll('button.on')) b.classList.remove('on');
    soltaStick();
  }
  addEventListener('blur', zera);
  document.addEventListener('visibilitychange', () => { if (document.hidden) zera(); });
  raiz.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- dica de primeira vez ----------
  const comTeclado = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const sabe = {}; try { Object.assign(sabe, JSON.parse(localStorage.getItem('pitomba-dicas')) || {}); } catch { /* sem armazenamento */ }
  function mostraEnsino() {
    ensina.hidden = !!sabe[modo];
    ensina.lastChild.textContent = modo === 'carro' ? (comTeclado ? 'WASD dirige, Shift faz drift, Espaço pula' : facil ? 'Segura a seta pra virar' : 'Arrasta aqui pra virar') : (comTeclado ? 'WASD ou setas pra andar' : 'Arrasta aqui pra andar');
  }
  function aprendeu() { if (sabe[modo]) return; sabe[modo] = true; ensina.hidden = true; try { localStorage.setItem('pitomba-dicas', JSON.stringify(sabe)); } catch { /* sem armazenamento */ } }

  const poeDirecao = () => { raiz.dataset.dir = facil ? 'facil' : 'arrasta'; };
  poeDirecao();
  const api = {
    eixo, cam,
    get facil() { return facil; },
    direcao(f) { facil = !!f; try { localStorage.setItem('mdp1-direcao', facil ? 'facil' : 'arrasta'); } catch { /* sem armazenamento */ } poeDirecao(); zera(); mostraEnsino(); },
    modo(m) { if (raiz.dataset.modo === m) return; modo = raiz.dataset.modo = m; zera(); mostraEnsino(); },
    mostrar(v) { visivel = !!v; raiz.hidden = !v; zera(); },
    consumir: acao => pedidos.delete(acao),
    segurando: acao => teclas.has(acao) || (acao === 'freio' && modo === 'carro' && teclas.has('correr')) || (dedos[acao]?.size || 0) > 0,
    dica(texto) { if (texto === textoDica) return; if (!textoDica) dicaDesde = performance.now(); textoDica = texto; bAcao.hidden = !texto; bAcao.textContent = texto || ''; if (!texto) pedidos.delete('acao'); },
  };
  api.modo('carro'); api.mostrar(false);
  return api;
}
