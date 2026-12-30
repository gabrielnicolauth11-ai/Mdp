// Mantém o jogo fluido. No celular mexe só na resolução da cena, em degraus pequenos, que não engasgam;
// a qualidade em si só cai se nem a menor resolução resolver. No computador, sobe e desce a qualidade.
import { CELULAR, MAXIMO, TOQUE, aguentou } from './aparelho.js';
const CHAVE = 'mdp1-grafico2', FINA = MAXIMO || CELULAR && devicePixelRatio >= 2.9; // tela 3x (iPhone novo): começa no meio e sobe até a nitidez cheia se sobrar força
const DEGRAUS = FINA ? [1, .87, .75, .66, .58, .5, .44] : [1, .88, .77, .67, .58], COMECO = MAXIMO ? (TOQUE ? 2 : 0) : !CELULAR ? 0 : FINA ? 2 : 1, FIM = DEGRAUS.length - 1;
const guarda = o => { try { localStorage.setItem(CHAVE, JSON.stringify(o)); } catch { /* sem armazenamento */ } };

export function criarDesempenho(grafico, avisa = () => {}) {
  let jogado = 0, avisou = false, falhas = 0, lentos = 0;
  let modo = 'auto', degrau = COMECO, nivel = 1;
  try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s) { if (['auto', 'leve', 'bonito', 'maximo'].includes(s.modo)) modo = s.modo; if ((CELULAR || MAXIMO) && DEGRAUS[s.degrau]) degrau = Math.min(s.degrau, FIM - 1); } } catch { /* sem armazenamento */ }
  let soma = 0, n = 0, espera = 1.5, bom = 0, ruim = 0, teto = 0, tetoAte = 0, t = 0, subiuEm = -99, travado = false, antes = null, media = 1 / 60;
  const poe = () => { grafico.setQualidade(nivel); grafico.escala(DEGRAUS[degrau]); };
  function comeca() { if (MAXIMO) nivel = 2; else if (modo === 'leve') { nivel = CELULAR ? 0 : 1; degrau = CELULAR ? COMECO + 1 : 1; } else if (modo === 'bonito') { nivel = CELULAR ? 1 : 2; degrau = 0; } else nivel = 1; travado = false; antes = null; espera = 1.5; soma = n = bom = ruim = 0; poe(); }
  function vai(d) { degrau = d; grafico.escala(DEGRAUS[d]); espera = .5; bom = ruim = 0; guarda({ modo, degrau }); }
  comeca();
  /** Uma medida por segundo, mais ou menos. A tela só mostra 60, 30 ou 20 quadros: às vezes é preciso descer vários degraus até o ganho aparecer. */
  function mede(m, perdidos = 0) {
    media = m; if (m <= .0192 && perdidos > .08) { if (++falhas > 1) m = .0196; } else falhas = 0; // média boa, mas engasgando: quadros perdidos contam
    if (travado) { if (travado !== 1 && m > travado * 1.12) { nivel = 0; degrau = FIM; travado = 1; poe(); } return; } // voltou a imagem e piorou: fica no leve de vez
    if (m > .0192) {
      bom = 0; antes ||= m;
      if (degrau < FIM) { if (t - subiuEm < 9) { teto = degrau + 1; tetoAte = t + (MAXIMO ? 1e4 : 90); } vai(Math.min(FIM, degrau + (m > .025 && MAXIMO ? 2 : 1))); } // cada troca de nitidez custa um tranquinho: poucas e certeiras
      else if (MAXIMO) { if (m > .027 && ++ruim > 5 && !avisou) { avisou = true; avisa(); } } // no Máximo nenhum efeito é desligado: só a nitidez cede
      else if (nivel > 0) { nivel = 0; espera = 1.5; poe(); }
      else if (++ruim > 2) { travado = m; if (m > antes * .9) { nivel = 1; degrau = COMECO; poe(); espera = 1.5; } } // nem no mínimo mudou: é o aparelho que limita (modo economia). Volta a imagem boa.
    } else {
      ruim = 0; antes = null; if (m < .0176 && ++bom >= (t < 25 ? 3 : 8)) { if (nivel === 0) { if (t > tetoAte) { nivel = 1; tetoAte = t + 90; subiuEm = t; bom = 0; espera = 1.5; poe(); } } else if (degrau > (t < tetoAte ? teto : 0)) { subiuEm = t; vai(degrau - 1); } }
    }
  }
  let mp = 1 / 50, lento = 0, folga = 0, tetoPC = 2;
  function noPC(dt) { mp += (dt - mp) * Math.min(1, dt * 1.5); media = mp; lento = mp > .027 ? lento + dt : 0; folga = mp < .0185 ? folga + dt : 0; const troca = d => { nivel += d; lento = folga = 0; espera = 2; mp = 1 / 50; poe(); }; if (lento > 3 && nivel > 0) { tetoPC = nivel - 1; troca(-1); } else if (folga > 9 && nivel < tetoPC) troca(1); }
  return {
    get nivel() { return nivel; }, get ms() { return media * 1000; }, get degrau() { return degrau; }, get modo() { return modo; },
    muda(m) { // entrar no Máximo ou sair dele recomeça a página, porque as contas são outras
      if (MAXIMO !== (m === 'maximo')) { aguentou(); guarda({ modo: m }); return true; }
      modo = m; if (m === 'auto') degrau = COMECO; comeca(); guarda({ modo, degrau }); return false; },
    quadro(dt) {
      if (!(dt > 0) || document.hidden) return; if (MAXIMO && jogado < 25 && (jogado += dt) >= 25) aguentou(); if (modo !== 'auto' && !MAXIMO) return; t += dt; if (espera > 0) { espera -= dt; soma = n = lentos = 0; return; }
      if (!CELULAR && !MAXIMO) return noPC(dt);
      if (dt > .09) return; soma += dt; n++; if (dt > .0225) lentos++; if (soma > .8) { mede(soma / n, lentos / n); soma = n = lentos = 0; }
    },
  };
}
