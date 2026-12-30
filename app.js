// Parte de aplicativo: guarda o jogo no celular, abre sem internet e ensina a instalar.
const instalado = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let convite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; });
window.__app = {
  instalado,
  /** Botão no menu só enquanto não estiver instalado. */
  podeInstalar: () => !instalado && (ios || !!convite || /Android/.test(navigator.userAgent)),
  /** Android instala num toque; no iPhone quem instala é a pessoa. Devolve o passo a passo, ou null se já abriu o convite. */
  async instalar() {
    if (convite) { const c = convite; convite = null; c.prompt(); return null; }
    if (ios) return '1. Abre este link no Safari.\n2. Toca em Compartilhar (o quadrado com a seta pra cima).\n3. Desce e toca em "Adicionar à Tela de Início".\n4. Se aparecer "Abrir como app", deixa ligado.\n5. Toca em Adicionar.\n\nO progresso não vai junto: antes, copia o código em Jogos salvos e cola lá no app.';
    return '1. Abre este link no Chrome.\n2. Toca nos três pontinhos.\n3. Toca em "Instalar app" ou "Adicionar à tela inicial".';
  },
};
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
navigator.storage?.persist?.().catch(() => {}); // pede pro celular não apagar o jogo salvo
