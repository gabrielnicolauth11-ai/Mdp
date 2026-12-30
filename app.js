// Parte de aplicativo: guarda o jogo no celular, abre sem internet e ensina a instalar.
const instalado = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let convite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; });
// O jogo mora numa moldura. Virar a tela é girar a moldura: funciona até com a rotação do iPhone travada.
const jogo = document.getElementById('jogo'), regua = document.getElementById('r');
let virada = false; try { virada = localStorage.getItem('mdp1-virada') === 'sim'; } catch { /* sem armazenamento */ }
function encaixa() {
  const W = innerWidth, H = innerHeight, emPe = H >= W, gira = virada && emPe, e = getComputedStyle(regua), [t, d, b, l] = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map(k => e[k]);
  jogo.style.width = (gira ? H : W) + 'px'; jogo.style.height = (gira ? W : H) + 'px'; jogo.style.transform = gira ? `translateX(${W}px) rotate(90deg)` : 'none';
  const raiz = jogo.contentDocument?.documentElement; if (!raiz) return; // recortes da tela (ilha e barrinha) mudam de lado junto
  const lados = gira ? { t: d, r: b, b: l, l: t } : { t, r: d, b, l }; for (const k in lados) raiz.style.setProperty('--' + k, lados[k]);
}
addEventListener('resize', encaixa); addEventListener('orientationchange', () => setTimeout(encaixa, 250)); jogo.addEventListener('load', encaixa);
window.__app = {
  instalado,
  get virada() { return virada; },
  /** Deita ou levanta o jogo. */
  vira() { virada = !virada; try { localStorage.setItem('mdp1-virada', virada ? 'sim' : 'nao'); } catch { /* sem armazenamento */ } encaixa(); },
  encaixa,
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
  const procura = () => { if (Date.now() - ult < 60000) return; ult = Date.now(); sw.getRegistration().then(r => r?.update()).catch(() => {}); };
  addEventListener('load', () => sw.register('sw.js', { updateViaCache: 'none' }).then(() => procura()).catch(() => {}));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) procura(); }); // o app volta do fundo sem recarregar
  // Versão nova chegou: se ainda está no menu, troca na hora; se está jogando, fica pra próxima vez que abrir.
  sw.addEventListener('controllerchange', () => { const novo = tinha; tinha = true; const j = jogo.contentWindow?.__jogo; if (novo && (!j || (!j.estado.rodando && j.estado.t === 0))) location.reload(); });
}
navigator.storage?.persist?.().catch(() => {}); // pede pro celular não apagar o jogo salvo
jogo.src = 'jogo.html' + location.search; encaixa();
