// Em que aparelho o jogo está e com que conjunto de contas ele desenha. Escolhido uma vez, ao abrir: trocar no meio engasga.
let toque = matchMedia('(pointer:coarse)').matches || /iPhone|iPad|Android/i.test(navigator.userAgent), modo = 'auto', caiu = false;
const TENTA = 'mdp2-maximo-abrindo';
try {
  const f = localStorage.getItem('mdp2-aparelho'); if (f) toque = f === 'celular';
  modo = JSON.parse(localStorage.getItem('mdp2-grafico3'))?.modo || (toque && devicePixelRatio >= 3 && localStorage.getItem('mdp2-sem-maximo') === null ? 'maximo' : 'auto');
  if (modo === 'maximo') { // se da última vez o celular fechou a página no meio, volta sozinho pro automático
    if (+localStorage.getItem(TENTA) >= 2) { modo = 'auto'; caiu = true; localStorage.removeItem(TENTA); localStorage.setItem('mdp2-grafico3', '{"modo":"auto"}'); }
    else { localStorage.setItem(TENTA, (+localStorage.getItem(TENTA) || 0) + 1); }
  }
} catch { /* sem armazenamento */ }
export const TOQUE = toque, MAXIMO = modo === 'maximo', CAIU = caiu;
export const CELULAR = toque && !MAXIMO; // contas leves
/** O modo Máximo aguentou um tempo jogando: está aprovado neste aparelho. */
export const aguentou = () => { try { localStorage.removeItem(TENTA); } catch { /* sem armazenamento */ } };
// Fechar o jogo direito não é cair: só conta como queda se a página sumir sem avisar.
addEventListener('pagehide', aguentou);
