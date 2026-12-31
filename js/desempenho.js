// Mantém o jogo fluido. No celular mexe só na resolução da cena, em degraus pequenos, que não engasgam;
// a qualidade em si só cai se nem a menor resolução resolver. No computador, sobe e desce a qualidade.
import { CELULAR, MAXIMO, aguentou } from './aparelho.js';
const CHAVE = 'mdp2-grafico3';
const guarda = modo => { try { localStorage.setItem(CHAVE, JSON.stringify({ modo })); } catch { /* sem armazenamento */ } };

// No celular: mede de verdade ao abrir e já escolhe a receita certa. Depois só mexe se faltar força por vários segundos,
// e nunca fica subindo e descendo: cada troca custa um tranco.
export function criarDesempenho(grafico, avisa = () => {}) {
  const MEDE = CELULAR || MAXIMO, FIM = grafico.estagios - 1;
  let modo = 'auto', nivel = 1, degrau = 0, medido = 0, jogado = 0, avisou = false, media = 1 / 60;
  let trinta = 0, testando = -1, economia = false, provou = false; // celular segurando em 30 quadros por conta própria
  let bom = 0; const caiuDe = []; let soma = 0, n = 0, perdidos = 0, pior = 0, espera = 2, ruim = 0, t = 0, trancos = [];
  try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (['auto', 'leve', 'bonito', 'maximo'].includes(s?.modo)) modo = s.modo; else if (MAXIMO) modo = 'maximo'; } catch { /* sem armazenamento */ }
  const zera = () => { espera = 1; soma = n = perdidos = trinta = ruim = 0; };
  const poe = () => { grafico.setQualidade(nivel); grafico.poeEstagio(degrau); zera(); };
  const desce = () => { grafico.poeEstagio(degrau); zera(); }; // só a receita: refazer a qualidade junto custaria dois trancos
  function comeca() { testando = -1; economia = false; nivel = MAXIMO ? 2 : modo === 'leve' ? (CELULAR ? 0 : 1) : modo === 'bonito' ? (CELULAR ? 1 : 2) : 1; degrau = modo === 'bonito' ? 0 : modo === 'leve' && CELULAR ? 2 : medido; poe(); }
  comeca(); const LEMBRA = 'mdp2-degrau2'; const lembra = () => { try { localStorage.setItem(LEMBRA, String(degrau)); } catch { /* sem armazenamento */ } };
  /** Uma medida a cada 2 s. Só desce depois de duas ruins seguidas. t30 = parte dos quadros cravada em 33 ms. */
  function mede(m, falta, t30) {
    if (economia) { // baixar o gráfico não ajuda: espera o celular se soltar, ou piorar de verdade
      if (m < .028) economia = false; else if (m < .037) return; else { economia = false; degrau = FIM; desce(); return; }
    }
    const cravado = t30 > .85;
    if (testando >= 0) { // deu o mínimo de propósito: se nem assim saiu dos 30, quem segura é o aparelho (economia de bateria), e o gráfico bom volta
      if (cravado) { economia = true; degrau = testando; if (!avisou) { avisou = true; avisa(true); } } else degrau = Math.min(FIM, testando + 2);
      testando = -1; desce(); espera = 3; return;
    }
    if (m < .0181 && falta < .06) { ruim = 0; if (++bom > 22 && degrau > 0 && !(caiuDe[degrau - 1] > 1)) { bom = 0; degrau--; desce(); lembra(); espera = 1.5; } return; } // muito tempo liso: tenta um degrau acima, no máximo duas vezes
    bom = 0; if (++ruim < 3) return;
    if (cravado && !provou && medido < FIM && degrau < FIM) { provou = true; testando = degrau; degrau = FIM; desce(); }
    else if (degrau < FIM) { caiuDe[degrau] = (caiuDe[degrau] || 0) + 1; degrau++; desce(); lembra(); espera = 1.5; }
    else if (!MAXIMO && nivel > 0) { nivel = 0; poe(); espera = 3; }
    else if (m > .027 && !avisou) { avisou = true; avisa(false); }
  }
  let mp = 1 / 50, lento = 0, folga = 0, tetoPC = 2;
  function noPC(dt) { mp += (dt - mp) * Math.min(1, dt * 1.5); media = mp; lento = mp > .027 ? lento + dt : 0; folga = mp < .0185 ? folga + dt : 0; const troca = d => { nivel += d; lento = folga = 0; espera = 2; mp = 1 / 50; poe(); }; if (lento > 3 && nivel > 0) { tetoPC = nivel - 1; troca(-1); } else if (folga > 9 && nivel < tetoPC) troca(1); }
  return {
    get nivel() { return nivel; }, get ms() { return media * 1000; }, get degrau() { return degrau; }, get modo() { return modo; }, get trancos() { return trancos; },
    /** Resumo curto para o mostrador na tela. */
    get resumo() { const r = `${Math.round(1 / media)} qps  pior ${Math.round(pior * 1000)} ms  E${degrau + 1}/${FIM + 1}`; pior = 0; return r; },
    calibra(foco) { if (!MEDE || modo === 'leve' || modo === 'bonito') return; medido = degrau = grafico.calibra(foco); try { const g = +localStorage.getItem(LEMBRA); if (g > 0) { const d = Math.min(FIM, g - (Math.random() < .34 ? 1 : 0)); if (d > degrau) { medido = degrau = d; grafico.poeEstagio(d); } } } catch { /* sem armazenamento */ } espera = 2; } /* começa no degrau que segurou da última vez, e de vez em quando arrisca um acima */,
    muda(m) { // entrar no Máximo ou sair dele recomeça a página, porque as contas são outras
      if (MAXIMO !== (m === 'maximo')) { aguentou(); guarda(m); return true; }
      modo = m; comeca(); guarda(m); return false; },
    /** dt = tempo real entre um quadro e outro; o que = o que estava acontecendo, para achar a causa dos trancos. */
    quadro(dt, oque = '') {
      if (!(dt > 0) || document.hidden) return; t += dt; if (dt < .5) { media += (dt - media) * .05; pior = Math.max(pior, dt); if (dt > .045 && t > 3) { trancos.push([Math.round(t), Math.round(dt * 1000), oque]); if (trancos.length > 6) trancos.shift(); } }
      if (MAXIMO && jogado < 25 && (jogado += dt) >= 25) aguentou(); if (espera > 0) { espera -= dt; soma = n = perdidos = trinta = 0; return; }
      if (!MEDE) return modo === 'auto' ? noPC(Math.min(dt, .05)) : 0; if (modo === 'leve' || modo === 'bonito' || dt > .12) return;
      soma += dt; n++; if (dt > .0225) perdidos++; if (dt > .031 && dt < .036) trinta++; if (soma > 1) { const m = soma / n, f = perdidos / n, c = trinta / n; soma = n = perdidos = trinta = 0; mede(m, f, c); }
    },
  };
}
