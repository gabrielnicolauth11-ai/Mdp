// Jogos salvos: 3 vagas no aparelho, salvamento automático e um código para levar o jogo a outro celular.
const VAGAS = 3, CHAVE = n => 'mdp2-salvo-' + n;
const le = k => { try { return localStorage.getItem(k); } catch { return null; } };
const grava = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };
const num = (v, a, b, p = 0) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : p;
const HORAS = ['dia', 'tarde', 'noite', 'madrugada'];

// Segunda cópia, em outro lugar da memória do celular
const banco = fn => new Promise(ok => { try { const r = indexedDB.open('mdp2-copia', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onerror = () => ok(null); r.onsuccess = () => { try { const q = fn(r.result.transaction('s', 'readwrite').objectStore('s')); q.onsuccess = () => ok(q.result ?? null); q.onerror = () => ok(null); } catch { ok(null); } }; } catch { ok(null); } });
const copia = (n, t) => banco(b => t === null ? b.delete(n) : b.put(t, n)), lecopia = n => banco(b => b.get(n));

/** Aceita só o que o jogo entende: um salvo velho ou um código mexido nunca derruba o jogo. */
function limpa(s, nMissoes) {
  if (!s || typeof s !== 'object') return null;
  const pt = p => p && typeof p === 'object' ? { x: num(p.x, -300, 300), z: num(p.z, -330, 132), h: num(p.h, -1e4, 1e4) } : null, carro = pt(s.carro), ela = pt(s.ela);
  const feitas = Math.floor(num(s.feitas, 0, nMissoes)), missao = Math.floor(num(s.missao, -1, nMissoes - 1, -1));
  const vis = {}; for (const q of ['ela', 'ele', 'carro']) { vis[q] = {}; for (const [k, v] of Object.entries(s.visual?.[q] || {})) if (/^[a-zA-Z]{1,20}$/.test(k) && (typeof v === 'boolean' || (typeof v === 'string' && v.length < 40))) vis[q][k] = v; }
  return { v: 1, quem: s.quem === 'ele' ? 'ele' : 'ela', bicos: Math.floor(num(s.bicos, 0, 99999)), quando: num(s.quando, 0, 4e12), tempo: num(s.tempo, 0, 1e8), feitas, puladas: Array.isArray(s.puladas) ? [...new Set(s.puladas)].filter(p => Number.isInteger(p) && p >= 0 && p < feitas) : [], missao: missao <= feitas ? missao : -1, etapas: Array.isArray(s.etapas) ? s.etapas.slice(0, 80).map(e => Number.isInteger(e) ? e : null) : [], modo: s.modo === 'pe' ? 'pe' : 'carro', carro, ela, hora: HORAS.includes(s.hora) ? s.hora : 'noite', visual: vis };
}
export function criarSalvos(nMissoes) {
  let atual = Math.floor(num(le('mdp2-atual'), 1, VAGAS, 1)), ok = true;
  const abre = n => { try { return limpa(JSON.parse(le(CHAVE(n))), nMissoes); } catch { return null; } };
  // quem já jogava antes das vagas existirem não perde nada
  if (![1, 2, 3].some(n => abre(n)) && (le('mdp2x-feitas') || le('mdp2x-visual'))) { let visual = {}; try { visual = JSON.parse(le('mdp2x-visual')) || {}; } catch {} grava(CHAVE(1), JSON.stringify(limpa({ quando: Date.now(), feitas: +le('mdp2x-feitas') || 0, missao: -1, visual }, nMissoes))); }
  return {
    vagas: [1, 2, 3], abre,
    get atual() { return atual; }, get funciona() { return ok; },
    usa(n) { atual = n; grava('mdp2-atual', n); },
    // missão feita nunca volta a ser não feita: vale sempre o maior número entre o que já estava guardado e o de agora
    guarda(s) { const era = abre(atual), novo = limpa({ ...s, feitas: Math.max(s.feitas || 0, era?.feitas || 0), quando: Date.now() }, nMissoes), t = JSON.stringify(novo); ok = grava(CHAVE(atual), t); copia(atual, t); return ok; },
    /** Se a memória principal veio vazia, traz de volta a cópia. Devolve true se recuperou alguma vaga. */
    async recupera() { let achou = false; for (const n of [1, 2, 3]) if (!abre(n)) { const t = await lecopia(n); try { const s = t && limpa(JSON.parse(t), nMissoes); if (s) { grava(CHAVE(n), JSON.stringify(s)); achou = true; } } catch { /* cópia estragada */ } } else copia(n, le(CHAVE(n))); return achou; },
    apaga(n) { grava(CHAVE(n), null); copia(n, null); if (n === 1) { grava('mdp2x-feitas', null); grava('mdp2x-visual', null); } },
    codigo(n) { const s = abre(n); return s ? 'MDP2-' + btoa(unescape(encodeURIComponent(JSON.stringify(s)))) : ''; },
    recebe(n, texto) { try { const m = String(texto).replace(/\s+/g, '').match(/^MDP2-([A-Za-z0-9+/=]+)$/); const s = m && limpa(JSON.parse(decodeURIComponent(escape(atob(m[1])))), nMissoes); if (!s) return false; return grava(CHAVE(n), JSON.stringify(s)); } catch { return false; } },
  };
}
