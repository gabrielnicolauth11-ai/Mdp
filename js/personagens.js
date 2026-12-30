// Fachada dos modelos: pessoas, Bolt e carros. Detalhes em js/personagens/*.js
import { criarPessoa, CATALOGO_PESSOAS } from './personagens/pessoa.js';
import { criarBolt } from './personagens/bolt.js';
import { criarCarro, CATALOGO_CARRO } from './personagens/carros.js';
export { criarPessoa, criarBolt, criarCarro };
/** Opções do camarim. O primeiro item de cada lista é o padrão. */
export const CATALOGO = { ...CATALOGO_PESSOAS, carro: CATALOGO_CARRO };
