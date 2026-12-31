// Parte de aplicativo: guarda o jogo no celular, abre sem internet e ensina a instalar.
const instalado = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let convite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; });
// O jogo mora numa moldura. Virar a tela é girar a moldura: funciona até com a rotação do iPhone travada.
const jogo = document.getElementById('jogo'), regua = document.getElementById('r');
let virada = false; try { virada = localStorage.getItem('mdp2-virada') === 'sim'; } catch { /* sem armazenamento */ }
function encaixa() {
  // No app instalado em pé, o iPhone às vezes diz que a tela é mais baixa do que é e sobra uma faixa embaixo: vale a altura do aparelho.
  const W = innerWidth, alto = innerHeight >= W && instalado && ios, H = alto ? Math.max(innerHeight, Math.min(screen.height, innerHeight + 120)) : innerHeight, emPe = H >= W, gira = virada && emPe, e = getComputedStyle(regua), [t, d, b, l] = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map(k => e[k]);
  jogo.style.width = (gira ? H : W) + 'px'; jogo.style.height = (gira ? W : H) + 'px'; jogo.style.transform = gira ? `translateX(${W}px) rotate(90deg)` : 'none';
  // Só a tela em pé, com a faixa sobrando, precisa de página mais alta que a janela. Fora disso ela fica presa: solta, o iPhone arrastava o jogo inteiro com o dedo e aparecia o fundo.
  const sobra = H > innerHeight, doc = document.documentElement; doc.classList.toggle('presa', !sobra); doc.style.height = document.body.style.height = sobra ? H + 'px' : ''; doc.style.overflow = sobra ? 'visible' : 'hidden'; if (scrollX || scrollY) scrollTo(0, 0);
  const raiz = jogo.contentDocument?.documentElement; if (!raiz) return; // recortes da tela (ilha e barrinha) mudam de lado junto
  const lados = gira ? { t: d, r: b, b: l, l: t } : { t, r: d, b, l }; for (const k in lados) raiz.style.setProperty('--' + k, lados[k]);
}
addEventListener('resize', encaixa); addEventListener('orientationchange', () => setTimeout(encaixa, 250)); jogo.addEventListener('load', encaixa);
visualViewport?.addEventListener('resize', encaixa); addEventListener('pageshow', encaixa); addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); }); for (const t of ['touchmove', 'gesturestart']) document.addEventListener(t, e => e.cancelable && e.preventDefault(), { passive: false }); for (const t of [300, 1200, 3000]) setTimeout(encaixa, t);
const app = window.__app = {
  instalado, nova: false, baixando: false, troca() { location.reload(); },
  get virada() { return virada; },
  /** Deita ou levanta o jogo. */
  vira() { virada = !virada; try { localStorage.setItem('mdp2-virada', virada ? 'sim' : 'nao'); } catch { /* sem armazenamento */ } encaixa(); },
  encaixa,
  /** O MDP 1 fica guardado inteiro na pasta mdp1/. */
  mdp1() { location.href = 'mdp1/'; },
  /** Botão no menu só enquanto não estiver instalado. */
  podeInstalar: () => !instalado && (ios || !!convite || /Android/.test(navigator.userAgent)),
  /** Android instala num toque; no iPhone quem instala é a pessoa. Devolve o passo a passo, ou null se já abriu o convite. */
  async instalar() {
    if (convite) { const c = convite; convite = null; c.prompt(); return null; }
    if (ios) return '1. Abre este link no Safari.\n2. Toca em Compartilhar (o quadrado com a seta pra cima).\n3. Desce e toca em "Adicionar à Tela de Início".\n4. Se aparecer "Abrir como app", deixa ligado.\n5. Toca em Adicionar.\n\nO progresso não vai junto: antes, copia o código em Jogos salvos e cola lá no app.';
    return '1. Abre este link no Chrome.\n2. Toca nos três pontinhos.\n3. Toca em "Instalar app" ou "Adicionar à tela inicial".';
  },
};
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker; let tinha = !!sw.controller, ult = 0;
  const conta = () => jogo.contentWindow?.dispatchEvent(new Event('app-mudou')), olha = r => { if (!r) return; const w = r.installing; if (w && tinha) { app.baixando = true; conta(); w.addEventListener('statechange', () => { if (w.state === 'redundant') { app.baixando = false; conta(); } }); } };
  const procura = app.procura = () => { if (Date.now() - ult < 20000) return; ult = Date.now(); sw.getRegistration().then(r => r?.update()).catch(() => {}); };
  addEventListener('load', () => sw.register('sw.js', { updateViaCache: 'none' }).then(r => { r.addEventListener('updatefound', () => olha(r)); olha(r); procura(); }).catch(() => {}));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) procura(); }); setInterval(() => { if (!document.hidden) procura(); }, 60000); // o app volta do fundo sem recarregar
  // Versão nova chegou: na capa, troca na hora; jogando, espera a pessoa voltar pra capa.
  sw.addEventListener('controllerchange', () => { const novo = tinha; tinha = true; if (!novo) return; app.nova = true; app.baixando = false; const j = jogo.contentWindow?.__jogo; if (!j || j.naCapa) app.troca(); });
}
navigator.storage?.persist?.().catch(() => {}); // pede pro celular não apagar o jogo salvo
jogo.src = 'jogo.html' + location.search; encaixa();
