// Capítulo 1 (missões 1 a 8): o dia de encontro em que tudo dá errado; termina na CARTA.
// Capítulo 2 (missões 9 a 15): "A Família", os crimes bobos. Só usa o objeto `j` de jogo.js.
// Fio: na praça o Gabriel promete "o encontro mais tranquilo da tua vida" (jantar, cinema, mirante).
// Cada desvio nasce do anterior: entregas -> surpresa -> fuga -> descanso que vira guerra -> carro com defeito
// -> atraso no jantar -> vento no cinema -> mirante, onde a promessa e tudo que deu errado voltam.
// ele = Gabriel, ela = Marina (Pitomba, Pipi, Marininha), bolt = o cachorro.

// ---------- ajudantes ----------
/** Várias falas em sequência: conversa(j, [['ele', 'oi'], ['ela', 'oi']]) */
export async function conversa(j, falas) { for (const [quem, texto] of falas) await j.falar(quem, texto); }
/** Roda uma ação do jogador com papo por cima. `trocas` é lista de trocas curtas que fecham em si:
 *  acabou a ação, a troca que está no ar termina (ninguém fica sem resposta) e as próximas não começam. */
export async function durante(j, acao, trocas) {
  let rolando = true;
  const papear = async () => { for (let k = 0; k < 6; k++) await null; /* etapa já feita (jogo retomado) não puxa papo */ for (const t of trocas) { if (!rolando) return; await conversa(j, t); } };
  await Promise.all([acao.then(() => { rolando = false; }), papear()]);
}
/** Chegada em que as falas contam a história: diz todas, mesmo se ela já estiver no lugar. */
const chega = (j, lugar, falas) => Promise.all([j.irAte(lugar), conversa(j, falas)]);
/** Pergunta em que cada opção é [texto do botão, falas de resposta]. Devolve o índice. */
async function pergunta(j, texto, opcoes) {
  const i = await j.escolha(texto, opcoes.map(o => o[0]));
  await conversa(j, opcoes[i][1]);
  return i;
}
/** Pergunta com resposta certa: as erradas somem depois da zoeira. Devolve quantos erros. */
async function adivinha(j, texto, opcoes, certa) {
  const resta = [...opcoes], alvo = opcoes[certa];
  for (let erros = 0; ; erros++) {
    const i = await pergunta(j, texto, resta);
    if (resta[i] === alvo) return erros;
    resta.splice(i, 1);
  }
}
/** Espera o carro parar de vez. */
export async function parar(j, texto = 'Agora para o carro') {
  j.objetivo(texto);
  j.parando = true; // na direção fácil o carro freia sozinho
  try { while (j.velocidade > 4) await j.esperar(.15); } finally { j.parando = false; }
}
/** Carga delicada: falha depois de `max` batidas contadas a partir de agora. */
export function cargaFragil(j, max, motivo) {
  const antes = j.batidas; let vistas = 0;
  j.barra('Carga inteira', 1);
  j.vigiar(() => {
    const n = j.batidas - antes;
    if (n !== vistas) { vistas = n; j.barra(n >= max - 1 ? 'Mais uma e já era!' : 'Carga balançando', 1 - n / max); }
    return n >= max ? motivo : null;
  });
}
export function soltaCarga(j) { j.vigiar(null); j.barra(null); }
/** Escolhas lembradas nas missões seguintes. null = não jogou nesta sessão: o texto tem versão neutra. */
const lembra = { premio: null };
/** Nome da mãe da Marina: PENDENTE de confirmação. Trocar só aqui (e a chave igual em npcs.js). */
export const NOME_MAE_MARINA = 'Sílvia';

// ---------- missões ----------
export const MISSOES = [
  {
    id: 'dono', titulo: 'O dono da casa', resumo: 'O Bolt, o cachorro, quer passear. E quem manda na casa é ele.', hora: 'dia', inicio: 'casa',
    async rodar(j) {
      j.objetivo('Passa em casa com o Gabriel e o Bolt');
      await chega(j, 'casa', [
        ['ele', 'Bom dia, Marina, minha Pitomba! O teu Gabriel aqui planejou um encontro.'],
        ['ela', 'Bom dia, Gabriel. E por que o Bolt tá me encarando?'],
        ['ele', 'Porque ele é cachorro: não quer saber de encontro, quer passear.'],
        ['bolt', 'Au. (Tradução: passear de barriga cheia. Cadê meus petiscos?)'],
      ]);
      await j.sairDoCarro();
      await conversa(j, [
        ['ele', 'O Bolt espalhou os petiscos na calçada e esqueceu onde. É a idade.'],
        ['bolt', 'Au! (Tradução: velha é a tua piada. Eu sou experiente.)'],
        ['ela', 'Deixa que eu junto. Depois a gente passeia.'],
      ]);
      j.objetivo('A pé: junta os petiscos do Bolt na calçada');
      await durante(j, j.coletar([{ x: -134, z: 111 }, { x: -122, z: 119 }, { x: -108, z: 111 }, { x: -98, z: 117 }], { nome: 'Petiscos', tipo: 'petisco', aPe: true }), [
        [['ele', 'Eu ajudo daqui. Apoio moral também cansa.'], ['ela', 'Tô vendo o suor escorrendo, Gabriel.'], ['ele', 'Isso é Manaus, Pitomba. Eu já acordo suado.']],
        [['bolt', 'Au. (Tradução: confere direito. Eram quatro.)'], ['ela', 'Esqueceu onde deixou, mas lembra quantos eram.']],
      ]);
      await conversa(j, [['bolt', 'Au. (Tradução: petiscos aprovados. Agora coça a barriga.)']]);
      j.objetivo('Coça a barriga do Bolt');
      await j.toque({ titulo: 'Barriga do Bolt', botao: 'Coçar!', bolt: true, acaoEla: 'agachado', acaoEle: null, dificuldade: 1 });
      await pergunta(j, 'O Bolt gostou tanto que não quer levantar pro passeio. E agora?', [
        ['Oferecer o banco da frente', [['bolt', 'Au! (Tradução: na frente? Finalmente, respeito.)'], ['ele', 'Ei, a frente é minha! Cachorro vai atrás, na janela!'], ['ela', 'Pelo menos o Bolt levantou.']]],
        ['Falar "bora, senhor Bolt"', [['bolt', 'Au. (Tradução: "senhor". Gostei dessa moça. Vamos.)'], ['ele', 'A mim o Bolt só obedece quando eu derrubo comida.'], ['ela', 'Então ele te obedece todo dia.']]],
        ['Mandar o Gabriel carregar', [['ele', 'Deixa comigo, eu sou forte. Um, dois... ai, minha coluna!'], ['ela', 'Bolt, levanta e carrega o Gabriel.']]],
      ]);
      await j.entrarNoCarro();
      await conversa(j, [
        ['ele', 'Pra praça, motorista! O Bolt já tá com a cabeça pra fora.'],
        ['ela', 'Segura firme, Gabriel. Hoje quem manda no volante sou eu.'],
      ]);
      j.objetivo('Leva o Bolt pra passear na praça');
      await durante(j, j.irAte('praca', { deCarro: true }), [
        [['bolt', 'Au! (Tradução: mais rápido! O vento tá penteando o meu pelo!)'], ['ele', 'O Bolt de cabelo ao vento, Marininha. Tá mais estiloso que eu.']],
        [['ele', 'Dez em ponto! Viu como o teu namorado é pontual?'], ['ela', 'Teu relógio tá parado, Gabriel.'], ['ele', 'Duas vezes por dia ele acerta. É mais que eu.']],
      ]);
      await j.sairDoCarro();
      j.objetivo('Dá a volta na praça com o Bolt');
      await durante(j, j.coletar([{ x: 40, z: 16 }, { x: 26, z: 2 }, { x: 40, z: -14 }, { x: 54, z: 2 }], { nome: 'Volta', aPe: true }), [
        [['ela', 'Por que tem uma estátua do Bolt nessa praça?'], ['ele', 'Porque ele só dormia aqui, paradinho. Acharam que era monumento.']],
        [['bolt', 'Au. (Tradução: essa árvore é minha. Aquela também.)'], ['ela', 'São todas tuas, Bolt. A gente já entendeu.']],
      ]);
      await conversa(j, [['bolt', 'Au! (Tradução: passeio aprovado. Podem comemorar.)']]);
      await j.cena(3.5, { ela: 'acenar', ele: 'danca', particula: 'coracao' });
      await conversa(j, [
        ['ele', 'Bolt passeado! Agora o meu plano: jantar, cinema e o mirante do rio.'],
        ['ela', 'Tudo cronometrado por esse relógio parado?'],
        ['ele', 'Eu prometo: vai ser o encontro mais tranquilo da tua vida.'],
        ['ela', 'Vou guardar essa frase pra jogar na tua cara.'],
        ['ele', 'Só preciso dar uma passadinha no açaí antes. É rapidinho.'],
        ['ela', 'Pronto. Já começou.'],
      ]);
    },
  },
  {
    id: 'acai', titulo: 'Disk-Açaí do Gabriel', resumo: 'Três entregas antes que derreta. É o preço da sobremesa.', hora: 'tarde', inicio: 'acai',
    async rodar(j) {
      j.objetivo('Vai até o Açaí da esquina');
      await chega(j, 'acai', [
        ['ele', 'A passadinha é o seguinte: eu prometi um favorzinho pra moça do açaí.'],
        ['ela', 'Quantos favorzinhos, Gabriel?'],
        ['ele', 'Três entregas. Em troca, ela faz a sobremesa do nosso encontro.'],
        ['ela', 'Sobremesa? Tu devia ter começado por aí. Cadê os copos?'],
      ]);
      await j.entrarNoCarro();
      const chefe = await pergunta(j, 'A moça do açaí entrega os copos: "Quem é o chefe da entrega?"', [
        ['Eu, claro', [['ele', 'Protesto! O contato do açaí é meu.'], ['ela', 'E o volante é meu. Segura os copos, estagiário.']]],
        ['O Bolt, nosso cachorro', [['bolt', 'Au. (Tradução: aceito. Salário em petisco.)'], ['ele', 'Perdi a vaga pra quem dorme no serviço.']]],
        ['O Gabriel', [['ele', 'Chefe! Primeira ordem: ninguém ri de mim.'], ['ela', 'Primeira ordem já descumprida.']]],
      ]);
      j.objetivo('1ª entrega: pé da ponte. Não bate muito!');
      cargaFragil(j, 7, 'O açaí virou tapete do carro.');
      await durante(j, j.irAte('ponte', { tempo: 40, deCarro: true }), [
        [['ele', 'Curva suave, Pipi. Os três copos tão no meu colo.'], ['ela', 'Então abraça os copos e para de narrar.']],
        [['bolt', 'Au. (Tradução: se cair, eu limpo. Com a língua.)'], ['ele', 'Ninguém vai derrubar nada, Bolt. Tira o focinho daí.']],
      ]);
      await conversa(j, [
        ['Seu Raimundo', 'Meu açaí! E veio inteiro. No meu tempo chegava só o copo.'],
        ['ele', 'Hoje quem dirige é a Marina, Seu Raimundo. Outro nível.'],
      ]);
      await pergunta(j, 'Seu Raimundo te testa: "Moça, açaí se toma com quê?"', [
        ['Farinha', [['Seu Raimundo', 'Resposta certa! No meu tempo isso valia gorjeta.'], ['ele', 'E hoje vale?'], ['Seu Raimundo', 'Hoje vale um parabéns.']]],
        ['Tapioca', [['Seu Raimundo', 'Clássico! No meu tempo a gente brigava por essa bolinha.'], ['bolt', 'Au. (Tradução: caiu uma aqui. Não teve briga.)']]],
        ['Ketchup', [['Seu Raimundo', 'No meu tempo isso dava cadeia, moça.'], ['ele', 'Ela tá brincando! Liga o carro, Pitomba, liga o carro!']]],
      ]);
      j.objetivo('2ª entrega: cinema, do outro lado da cidade');
      await durante(j, j.irAte('cinema', { tempo: 65, deCarro: true }), [
        [['ela', 'Um já foi. Quem é o próximo?'], ['ele', 'O bilheteiro do cinema. Pisa, que tá começando a derreter!']],
        [['ela', 'Tu ficou quieto de repente. O que tu tá fazendo?'], ['ele', 'Nada. Tô... conferindo a mercadoria.']],
        [['bolt', 'Au! (Tradução: o Gabriel tá bebendo. E nem me ofereceu.)'], ['ela', 'O Bolt tá te dedurando, Gabriel.']],
      ]);
      await conversa(j, [
        ['Bilheteiro', 'Oba, meu açaí! Ué... cadê a outra metade?'],
        ['ele', 'Pitomba, me ajuda. Eu provei pra ver se tava bom. Umas seis vezes.'],
      ]);
      await pergunta(j, 'O Gabriel tá de boca roxa. O que tu diz pro bilheteiro?', [
        ['Foi o Gabriel', [['Bilheteiro', 'Será? Ele tem uma cara tão honesta... e tão roxa.'], ['ele', 'Entregue pela própria namorada!'], ['ela', 'Hoje a gente trabalha com entrega.']]],
        ['Evaporou, tá calor', [['Bilheteiro', 'Poxa, é mesmo. Ontem evaporou meu picolé.'], ['ele', 'Ele acreditou. Vamos sair antes que ele pense de novo.']]],
        ['É a versão compacta', [['Bilheteiro', 'Que moderno! Na próxima eu quero a menor ainda.'], ['ele', 'Pitomba, tu vende até água pro rio.']]],
      ]);
      j.objetivo('Última entrega: oficina. Tá derretendo!');
      await durante(j, j.irAte('oficina', { tempo: 52, deCarro: true }), [
        [['ela', 'Tu não vive dizendo que não gosta de doce?'], ['ele', 'Açaí puro não é doce. É almoço.']],
        [['ele', 'O copo do mecânico já tá virando suco! Vai, vai, vai!'], ['ela', 'Assopra, Gabriel! Faz alguma coisa útil!']],
        [['ele', 'Assoprei tanto que fiquei tonto.'], ['bolt', 'Au. (Tradução: trabalho com amadores.)']],
      ]);
      soltaCarga(j);
      await parar(j, 'Para o carro pra entregar o último copo');
      await conversa(j, [['ele', 'Chegamos! Só que a tampa grudou. Puxa comigo!']]);
      await j.toque({ titulo: 'Destampa o copo, grudou!', botao: 'Puxa!', dificuldade: 1 });
      await conversa(j, [
        ['Mecânico', 'Açaí morno. Já consertei coisa pior. Obrigado.'],
        ['ele', 'Três de três! A sobremesa é nossa e fica pronta hoje à noite.'],
        ['ele', 'Pena que tu não pode comer doce, Pitomba. Acabei de decretar.'],
        ['ela', ['Eu sou a chefe da entrega. Decreto anulado.', 'O chefe da entrega é o Bolt. Eu e ele anulamos teu decreto.', 'Chefe de entrega não faz lei, Gabriel. Decreto anulado.'][chefe]],
        ['ele', 'Então vamos pra praça. Lá tem uma surpresa, só pra ti.'],
        ['ela', 'Se essa também derreter, tu volta a pé.'],
      ]);
    },
  },
  {
    id: 'fiscais', titulo: 'Contrabando de pitomba', resumo: 'A surpresa do Gabriel era uma fruta. Ele exagerou, e a fiscalização viu.', hora: 'tarde', inicio: 'praca',
    async rodar(j) {
      j.objetivo('Vai até a Praça do Bolt ver a surpresa');
      await chega(j, 'praca', [
        ['ele', 'A surpresa: comprei pitomba, a fruta, pra minha Pitomba, a namorada.'],
        ['ela', 'Tá, essa foi fofa. Cadê?'],
        ['ele', 'Então... o saco furou. Tem cacho espalhado pelo bairro todo.'],
        ['ela', 'Minha surpresa é catar a minha surpresa?'],
      ]);
      await j.entrarNoCarro();
      j.objetivo('Recolhe os cachos de pitomba em volta da praça');
      await durante(j, j.coletar([{ x: 0, z: 10 }, { x: 20, z: -40 }, { x: 78, z: -38 }, { x: 80, z: 12 }, { x: 110, z: 40 }], { nome: 'Cachos', tipo: 'cacho', deCarro: true }), [
        [['ela', 'Gabriel, quantos quilos de pitomba tu comprou?'], ['ele', 'O moço perguntou "quanto?" e eu respondi "sim".']],
        [['bolt', 'Au. (Tradução: tanta fruta no chão e nenhum frango.)'], ['ela', 'Na próxima surpresa a gente te consulta, Bolt.']],
        [['ele', 'Tu também tá sentindo que tem gente olhando?'], ['ela', 'Tu tá gritando "olha a pitomba" pela rua. Claro que tem.']],
      ]);
      await conversa(j, [
        ['Fiscal', 'Fiscalização da Pitomba! Artigo primeiro: UMA pitomba por casal!'],
        ['ele', 'Moço, uma eu já tenho! É ela, a que tá no volante!'],
        ['ela', 'Para de explicar, Gabriel! Segura o Bolt que eu vou acelerar!'],
      ]);
      await j.entrarNoCarro();
      j.objetivo('Foge dos Fiscais da Pitomba! Abre distância e some');
      await durante(j, j.fugir(2, { cor: '#f2c230', vel: 14, segundos: 10 }), [
        [['Fiscal', 'Voltem! Falta assinar o formulário em três vias!'], ['ela', 'Eu tô fugindo por causa de FRUTA, Gabriel!']],
        [['ele', 'Dobra na esquina! Eles fazem curva que nem geladeira!'], ['ela', 'E tu grita que nem buzina!']],
        [['bolt', 'Au au! (Tradução: tô latindo pra eles. De nada.)'], ['ele', 'Isso, Bolt! Late mais grosso!']],
        [['ele', 'Vou sumir com a prova! Nhac. Nhac.'], ['ela', 'Tu tá COMENDO a minha surpresa?!'], ['ele', 'É azedinha! Não conta como doce!']],
        [['Fiscal', 'Artigo nono: é proibido fugir de fiscal!'], ['ele', 'Acelera, Marininha, a gente já tá no artigo nono!']],
      ]);
      await conversa(j, [
        ['ele', 'Sumiram! Bora esconder os cachos na oficina, antes que eles voltem.'],
        ['ela', 'O mecânico tomou açaí morno sem reclamar. Esse guarda segredo.'],
      ]);
      j.objetivo('Esconde os cachos na oficina');
      await durante(j, j.irAte('oficina', { tempo: 75, deCarro: true }), [
        [['ele', 'Tu fugiu da lei comigo. Isso é que é amor.'], ['ela', 'Eu tava salvando a pitomba. Tu só veio junto.']],
        [['bolt', 'Au. (Tradução: me acordem se tiver recompensa.)']],
      ]);
      await parar(j, 'Para o carro. Tem alguém na porta...');
      await conversa(j, [
        ['Fiscal', 'Artigo décimo: todo mundo esconde fruta na oficina. Eu só esperei.'],
        ['Fiscal', 'De quem é essa carga? Quero uma boa explicação.'],
      ]);
      await pergunta(j, 'O fiscal espera a tua explicação', [
        ['"A Pitomba sou eu"', [['Fiscal', 'Uma Pitomba, um namorado. Tá dentro do limite!'], ['ele', 'Viu? Apelido também é documento!']]],
        ['"É do Bolt, o cachorro"', [['Fiscal', 'Senhor cachorro, carimbe com a pata aqui.'], ['bolt', 'Au. (Tradução: carimbo por um petisco.)'], ['Fiscal', 'Artigo doze: petisco é permitido. Feito.']]],
        ['"Quer uma, moço?"', [['Fiscal', 'Eu fiscalizo há anos e ninguém nunca... me ofereceu uma.'], ['ela', 'Moço, tu tá chorando?'], ['Fiscal', 'É o caroço. Entrou no olho.']]],
      ]);
      await conversa(j, [['Fiscal', 'Caso encerrado! Mas os cachos ficam comigo. Regra é regra.']]);
      j.particula('confete', 25);
      await conversa(j, [
        ['ele', 'Lá se foi a tua surpresa, Pitomba. Eu queria tanto te dar uma.'],
        ['ela', 'Valeu a intenção. Agora bora pra casa, que eu cansei.'],
        ['ele', 'Cinco minutinhos de descanso e depois o jantar. Bem tranquilo.'],
        ['ela', 'Tu falou "tranquilo" de novo. Tô com medo.'],
      ]);
    },
  },
  {
    id: 'cocegas', titulo: 'Guerra de cócegas', resumo: 'Era pra descansar. Tu se irritou do nada, ele achou graça. Azar o dele.', hora: 'tarde', inicio: 'casa',
    async rodar(j) {
      j.objetivo('Volta pra casa pra descansar antes do jantar');
      await chega(j, 'casa', [
        ['ele', 'Cinco minutinhos em casa, silêncio total, e a gente sai pra jantar.'],
        ['ela', 'Gabriel, tu tá respirando muito alto.'],
        ['ele', 'Eu tô... vivo? Tu ficou irritada do nada, foi?'],
        ['ela', 'Do nada, não. Foi da tua respiração. Me dá a chave de casa.'],
      ]);
      await j.sairDoCarro();
      await conversa(j, [
        ['ele', 'Quer a chave? Então ganha de mim numa guerra de cócegas!'],
        ['ela', 'Tu tem certeza? Tu ri antes de alguém encostar.'],
        ['bolt', 'Au. (Tradução: eu sou o juiz. Pediu arrego, parou na hora.)'],
      ]);
      j.objetivo('Round 1: aguenta o ataque do Gabriel!');
      await j.toque({ titulo: 'Round 1: escapa das cócegas!', botao: 'Escapa!', acaoEla: 'rindo', acaoEle: 'cocega', dificuldade: 1 });
      await conversa(j, [['ele', 'Como tu escapou? Eu treinei com o travesseiro!'], ['ela', 'E o travesseiro ganhou, né? Minha vez.']]);
      const tatica = await pergunta(j, 'Tua vez de atacar. Qual é a tática?', [
        ['Ataque surpresa', [['ela', 'Gabriel, olha ali, promoção de relógio!'], ['ele', 'Onde?! Ei, NÃO, isso não va-ha-ha-le!']]],
        ['Cócega psicológica', [['ela', 'Eu nem encostei ainda e tu já tá rindo.'], ['ele', 'É o suspense! Para de mexer esses dedos!']]],
        ['Soltar o Bolt', [['bolt', 'Au! (Tradução: lambida no tornozelo, valendo.)'], ['ele', 'Dois contra um! Cadê o juiz?!'], ['ela', 'Tá lambendo o teu tornozelo.']]],
      ]);
      j.objetivo('Round 2: contra-ataque!');
      await j.toque({ titulo: ['Round 2: ataque surpresa!', 'Round 2: só com os dedinhos!', 'Round 2: ataque em dupla!'][tatica], botao: 'Cócega!', acaoEla: 'cocega', acaoEle: 'rindo', dificuldade: 1.5 });
      await conversa(j, [
        ['ele', 'Arrego! Arrego! Parou!'],
        ['ela', 'Pediu, parou. Agora a chave.'],
        ['ele', 'Tá escondida! Chega no pique antes de mim e eu deixo tu adivinhar onde!'],
      ]);
      j.objetivo('A pé: corre até o pique antes do Gabriel!');
      await durante(j, j.irAte({ x: -148, z: 116 }, { aPe: true, tempo: 24, raio: 4 }), [
        [['ele', 'Eu deixei tu sair na frente, viu, Marininha!'], ['ela', 'A tua desculpa corre mais que tu!']],
      ]);
      await conversa(j, [
        ['ela', 'Pique! Cheguei primeiro!'],
        ['ele', 'Ufa... foi empate. Né, juiz?'],
        ['bolt', 'Rooonc... Au? (Tradução: juiz não dorme. Medita. Ela ganhou.)'],
        ['ela', 'Ouviu o juiz. Agora eu adivinho onde tá a chave.'],
      ]);
      await adivinha(j, 'Onde o Gabriel escondeu a chave?', [
        ['No sapato dele', [['ele', 'Errou! Aqui só tem uma pitomba que escapou do fiscal.'], ['ela', 'Tu tá pisando na minha surpresa?!']]],
        ['Na coleira do Bolt', [['bolt', 'Au. (Tradução: ele me pagou dois biscoitos pelo silêncio.)'], ['ele', 'Dois biscoitos, Bolt! E tu nem fingiu surpresa!'], ['ela', 'Achei! Obrigada, senhor juiz.']]],
        ['Na fechadura', [['ele', 'Errou! Mas era um ótimo lugar. Vou anotar.'], ['ela', 'Anota. É onde a chave dos outros mora.']]],
      ], 1);
      await conversa(j, [['ele', 'Protesto! O juiz tava com a chave no pescoço! Quero round final!'], ['ela', 'Eu ainda tô irritada, hein. Tu que pediu.']]);
      j.objetivo('Round final: acaba com o Gabriel!');
      await j.toque({ titulo: 'Round final: cócega suprema!', botao: 'COOOCEGA!', acaoEla: 'cocega', acaoEle: 'rindo', dificuldade: 2 });
      await conversa(j, [['ele', 'ARREGO OFICIAL! Tu venceu! Eu prometo respirar baixinho!'], ['bolt', 'Au! (Tradução: vitória da Pipi. Por goleada.)']]);
      await j.cena(4, { ela: 'danca', ele: 'rindo', particula: 'confete' });
      lembra.premio = await pergunta(j, 'A campeã tem direito a um prêmio do Gabriel', [
        ['Louça por um mês', [['ele', 'Um mês?! Eu tava pensando num prato!'], ['ela', 'Quer outro round?'], ['ele', 'Um mês tá ótimo. Adoro detergente.']]],
        ['Me chamar de Majestade', [['ele', 'Sim, Majestade Pitomba Primeira, a Implacável.'], ['ela', 'Gostei. Pode continuar até amanhã.']]],
        ['Um abraço', [['ele', 'Esse eu pagava até se eu ganhasse.'], ['bolt', 'Au. (Tradução: eca. Continuem.)']]],
      ]);
      await conversa(j, [
        ['ele', 'Passou a tua raiva. E passaram os cinco minutinhos também.'],
        ['ela', 'Eu ganhei a chave e nem vou entrar em casa?!'],
        ['ele', 'É que o carro tá com um barulho estranho desde a fuga dos fiscais.'],
        ['ele', 'A gente passa na oficina e de lá vai jantar. Sem erro.'],
        ['ela', 'Fala "sem erro" de novo e tem outro round.'],
      ]);
    },
  },
  {
    id: 'corrida', titulo: 'Quatro mãos no volante', resumo: 'Conserto de graça pra quem bater o recorde. Tu dirige, ele "ajuda".', hora: 'tarde', inicio: 'oficina',
    async rodar(j) {
      j.objetivo('Leva o carro na oficina por causa do barulho');
      await chega(j, 'oficina', [
        ['ele', 'Tá ouvindo? É o barulho estranho que o carro pegou na fuga.'],
        ['ela', 'É tu cantando, Gabriel.'],
        ['ele', 'Não, o outro barulho estranho.'],
      ]);
      await j.entrarNoCarro();
      await conversa(j, [
        ['Mecânico', 'Deixa comigo. E sai de graça pra quem bater o recorde da volta.'],
        ['ela', 'Correr com o carro quebrado?'],
        ['Mecânico', 'É o jeito mais rápido de achar o defeito.'],
        ['ele', 'De graça? Moleza! De quem é o recorde?'],
        ['Mecânico', 'Da minha avó. De triciclo.'],
        ['ela', 'Pra triciclo eu não perco. Bora.'],
      ]);
      // Cada percurso tem pontos, tempo e zoeira próprios
      const VOLTAS = [
        { tempo: 95, pontos: [{ x: 160, z: 40 }, { x: 160, z: -120 }, { x: 80, z: -120 }, { x: 80, z: 40 }], papo: [
          [['ele', 'Segunda! Terceira! Quarta! Sente essa troca de marcha!'], ['ela', 'Eu sinto é o teu cotovelo, Gabriel!']],
          [['ele', 'Olha o rio, que lindo!'], ['ela', 'Tu é copiloto ou guia turístico?']],
          [['bolt', 'Au! (Tradução: minha orelha virou bandeira!)'], ['ela', 'Segura, Bolt, que ainda tem reta!']],
          [['ele', 'A vovó do triciclo deve tá tremendo!'], ['ela', 'Ela fez isso sozinha. Eu tô carregando tu.']]] },
        { tempo: 92, pontos: [{ x: 80, z: 40 }, { x: 80, z: -40 }, { x: 0, z: -40 }, { x: 0, z: 40 }, { x: 0, z: 120 }], papo: [
          [['ele', 'Curva! Outra curva! Quem desenhou essa cidade?'], ['ela', 'Alguém que não gosta de ti!']],
          [['ele', 'Reduzi a marcha! Eu acho. Ou liguei o limpador.'], ['ela', 'Ligou o limpador. Nem tá chovendo!']],
          [['bolt', 'Au. (Tradução: o petisco tá querendo voltar.)'], ['ele', 'Aguenta, Bolt! Fecha o focinho e pensa em chão parado!']],
          [['ele', 'Confia no teu copiloto, Pitomba!'], ['ela', 'Eu confio no volante. Tu é passageiro.']]] },
        { tempo: 92, pontos: [{ x: 80, z: 40 }, { x: 80, z: -40 }, { x: 0, z: -40 }, { x: 0, z: 40 }, { x: 80, z: 40 }], papo: [
          [['bolt', 'Au! (Tradução: minha praça! Saúdem o rei!)'], ['ele', 'O Bolt tá latindo pra árvore. Pra CADA árvore.'], ['ela', 'São os súditos dele. Respeita.']],
          [['ele', 'Terceira! Ou era quinta? O que é essa letra R?'], ['ela', 'R não, Gabriel! R NÃO!']],
          [['ele', 'Tô mexendo em tudo aqui e o carro nem reclama!'], ['ela', 'Ele não, mas eu tô reclamando!']]] },
      ];
      const rota = await pergunta(j, 'O mecânico deixa tu escolher o percurso', [
        ['Orla: reta e vento', [['ele', 'Na reta a gente voa! Segura firme, Bolt!'], ['bolt', 'Au. (Tradução: segura TU. Eu tô calmo.)']]],
        ['Centro: curva até enjoar', [['ele', 'O mais difícil! Eu tô com orgulho e com medo.'], ['ela', 'Fica só com o medo. Combina mais.']]],
        ['Praça: a volta do Bolt', [['bolt', 'Au! (Tradução: percurso de bom gosto.)'], ['ele', 'Claro que ele gostou. Tem poste a cada dez metros.']]],
      ]);
      const volta = VOLTAS[rota];
      await parar(j, 'Alinha na largada: para o carro');
      await conversa(j, [['ele', 'Tu no volante, eu na marcha. Quatro mãos, Pitomba! Esquenta esse motor!']]);
      j.objetivo('Esquenta o motor pra largada!');
      await j.toque({ titulo: 'Esquenta o motor!', botao: 'VRUM!', dificuldade: 1 });
      await conversa(j, [['Mecânico', 'Três... dois... um... pode ir.']]);
      j.efeito('buzina'); j.cronometro(volta.tempo);
      const correr = async () => {
        for (const [i, p] of volta.pontos.entries()) {
          j.objetivo(`Recorde da vovó: ponto ${i + 1} de ${volta.pontos.length}`);
          await j.irAte(p, { deCarro: true, raio: 10 });
        }
        j.objetivo('Última reta! Volta pra oficina!');
        await j.irAte('oficina', { deCarro: true, raio: 9 });
        j.cronometro(0);
      };
      await durante(j, correr(), volta.papo);
      await conversa(j, [
        ['Mecânico', 'Bateram o recorde. A vovó vai querer revanche.'],
        ['ele', 'GANHAMOS! Graças à minha troca de marcha!'],
        ['ela', 'Gabriel, esse carro é automático.'],
        ['ele', '...Então o que foi que eu puxei a volta inteira?'],
      ]);
      j.particula('fumaca', 25);
      await conversa(j, [
        ['bolt', 'Au. (Tradução: que cheiro de fumaça. É churrasco?)'],
        ['ela', 'Não, Bolt. É o Gabriel ajudando.'],
      ]);
      await j.sairDoCarro();
      await conversa(j, [['Mecânico', 'Pronto, o carro morreu de vez. Empurra, que ele pega no tranco.']]);
      j.objetivo('O carro morreu. Empurra até pegar!');
      await j.toque({ titulo: 'Empurra o carro!', botao: 'Empurra!', dificuldade: 1.5 });
      const culpa = await pergunta(j, 'O carro pegou! Mas de quem foi a culpa da fumaça?', [
        ['Do Gabriel', [['ele', 'Eu só puxei a alavanca umas quarenta vezes!'], ['Mecânico', 'Essa alavanca é a do banco, rapaz.']]],
        ['Da vovó do triciclo', [['Mecânico', 'Fala baixo. Ela mora aqui em cima.'], ['ele', 'Desculpa, vovó! A Pitomba tá brincando!']]],
        ['Minha (mentira)', [['ele', 'Tu, assumindo a culpa? Tô desconfiado.'], ['ela', 'É crédito. Um dia eu cobro.']]],
      ]);
      await conversa(j, [['Mecânico', 'Dou uma ajustada, de graça, como combinado. Já devolvo.']]);
      await j.fade(() => j.hora('noite'));
      await conversa(j, [
        ['ele', culpa === 0 ? 'Carro consertado! Mas escureceu, e eu aqui ofendido. A reserva do jantar!' : 'Carro consertado! Mas... escureceu. Pitomba, a reserva do jantar!'],
        ['ela', 'A reserva era pra que horas?'],
        ['ele', 'Pelo meu relógio, ainda falta muito.'],
        ['ela', 'Teu relógio tá PARADO, Gabriel. Corre pro restaurante!'],
      ]);
    },
  },
  {
    id: 'jantar', titulo: 'Mesa pra três', resumo: 'O jantar perfeito. Só que vocês chegaram atrasados e acabou a comida.', hora: 'noite', inicio: 'restaurante',
    async rodar(j) {
      await j.entrarNoCarro();
      j.objetivo('Vai pro restaurante e encosta certinho na vaga');
      await durante(j, j.irAte({ x: 40, z: -116 }, { deCarro: true, raio: 4.5 }), [
        [['ele', 'Calma, Pitomba. O jantar é a parte fácil do plano.'], ['ela', 'Toda parte fácil do teu plano acaba em fuga ou fumaça.']],
        [['ele', 'Pode encostar. Vem, vem, vem... opa.'], ['ela', 'Quem ensina baliza dizendo "opa"?']],
      ]);
      await parar(j, 'Baliza! Para o carro na vaga');
      await conversa(j, [
        ['Garçom', 'Boa noite. Reserva em nome de quem, por gentileza?'],
        ['ele', 'Gabriel. Mesa pra três.'],
        ['Garçom', 'Perdão, só consta aqui "Bolt e convidados".'],
        ['ele', 'Bolt é o cachorro, moço! O Gabriel sou eu!'],
        ['Garçom', 'Então o senhor Gabriel é convidado do cachorro. Tudo certo.'],
        ['bolt', 'Au. (Tradução: pode entrar, Gabriel. Comporte-se.)'],
        ['Garçom', 'Só há um porém: com o atraso, a cozinha ficou sem nada.'],
        ['ela', 'Eu não vim até aqui pra jantar guardanapo. O que falta?'],
        ['Garçom', 'Macarrão, arroz de risoto, ovo, sal e queijo, senhora.'],
        ['ela', 'Bora buscar, Gabriel. Hoje eu janto.'],
      ]);
      j.objetivo('Busca os 5 ingredientes antes que a cozinha feche!');
      await durante(j, j.coletar([{ x: 0, z: -100 }, { x: -30, z: -40 }, { x: 0, z: 20 }, { x: 60, z: 40 }, { x: 80, z: -20 }], { nome: 'Ingredientes', tipo: 'ingrediente', deCarro: true, tempo: 88 }), [
        [['ela', 'Eu saí pra jantar e virei o mercado.'], ['ele', 'É experiência gastronômica imersiva, Pipi!']],
        [['bolt', 'Au. (Tradução: o queijo pode vir aqui atrás comigo.)'], ['ela', 'Gabriel, fica de olho no Bolt.']],
        [['ela', 'Esse ronco foi o motor?'], ['ele', 'Foi a minha barriga. Ela também tinha reserva.']],
      ]);
      j.objetivo('Leva os ingredientes pro restaurante');
      await durante(j, j.irAte('restaurante', { tempo: 48, deCarro: true }), [
        [['ele', 'Cinco de cinco! Direto pra cozinha, Pitomba!'], ['ela', 'E o Bolt tá quieto demais aí atrás.']],
      ]);
      await parar(j, 'Para na porta do restaurante');
      await conversa(j, [
        ['Garçom', 'Macarrão, arroz, ovo, sal... Perdão, e o queijo?'],
        ['bolt', 'Au. (Tradução: que queijo? Burp.)'],
        ['ele', 'Eu olhei pro lado um segundo e o cachorro jantou primeiro.'],
        ['Garçom', 'Felizmente, guardo um queijo pra emergências. Queiram sentar.'],
      ]);
      await j.fade(() => j.posiciona(46, -110.2, -Math.PI / 2));
      const prato = await pergunta(j, 'Garçom: "O que a senhora vai querer?"', [
        ['Carbonara', [['ele', 'Eu sabia! Teu olho brilhou quando o garçom disse "macarrão".'], ['ela', 'E não adianta pedir "só uma garfada".']]],
        ['Risoto', [['ele', 'Eu sabia! Tu cuidou daquele arroz o caminho todo.'], ['ela', 'Eu busquei, eu como. É a regra.']]],
        ['Os dois', [['Garçom', 'Os dois. Excelente decisão, senhora.'], ['ele', 'Um é pra mim, né? Né, Pitomba?'], ['ela', 'Não.']]],
      ]);
      await conversa(j, [
        ['Garçom', 'E o senhor? Perdi a caneta, então peço que a senhora memorize.'],
        ['ele', 'Nhoque com molho, SEM cebola. E um suco de cupuaçu.'],
        ['ele', 'Pro Bolt, uma tigela d\'água com UMA pedra de gelo.'],
        ['bolt', 'Au. (Tradução: uma. Duas já é bagunça.)'],
      ]);
      let erros = await adivinha(j, 'Garçom: "Senhora, como era o nhoque dele?"', [
        ['Com muita cebola', [['Garçom', 'Muita cebola, perfeito.'], ['ele', 'NÃO! Ela tá me sabotando, moço!']]],
        ['Sem cebola', [['ele', 'Ela prestou atenção em mim! Alguém registra!'], ['ela', 'Tu gritou "SEM", Gabriel. A rua toda prestou.']]],
        ['Sem nhoque', [['ele', 'Nhoque sem nhoque é só um prato, Pitomba!'], ['ela', 'Mais fácil de lavar.']]],
      ], 1);
      erros += await adivinha(j, 'Garçom: "E o suco dele, senhora?"', [
        ['Cupuaçu', [['Garçom', 'Perfeito. A senhora procura emprego?'], ['ele', 'Ela já tem: me aguenta em tempo integral.']]],
        ['Maracujá', [['ele', 'Maracujá? Tu quer que eu me acalme?'], ['ela', 'Quero desde cedo.']]],
        ['Pitomba', [['Garçom', 'Perdão, mais baixo. Tem um fiscal na mesa quatro.'], ['ele', 'De novo, não! Troca esse suco, Marininha!']]],
      ], 0);
      erros += await adivinha(j, 'Garçom: "E quantas pedras de gelo na água do cachorro?"', [
        ['Três', [['bolt', 'Au?! (Tradução: três? Eu pareço um isopor?)']]],
        ['Nenhuma', [['bolt', 'Au. (Tradução: água morna? Eu tenho nome nessa cidade.)']]],
        ['Uma', [['bolt', 'Au. (Tradução: exato. Essa moça me entende.)']]],
      ], 2);
      await conversa(j, erros
        ? [['Garçom', `Só ${erros} ${erros > 1 ? 'enganos' : 'engano'}, senhora. Eu teria cometido mais. Já trago tudo.`]]
        : [['Garçom', 'Memória perfeita, senhora. Mandarei queijo em dobro.'], ['bolt', 'Au! (Tradução: queijo? Alguém disse queijo?)'], ['ela', 'Tu já comeu o teu, Bolt.']]);
      await j.fade();
      await conversa(j, [
        ['ela', ['Melhor carbonara que eu já tive que ir buscar.', 'Melhor risoto que eu já tive que ir buscar.', 'Melhor carbonara e melhor risoto que eu já tive que ir buscar.'][prato]],
        ['Garçom', 'Uma honra. E, por cortesia da casa, a última fatia de torta de cupuaçu.'],
        ['ele', 'Que pena! Pelo meu decreto, a Pitomba não pode comer doce.'],
        ['ela', 'Esse decreto eu anulei lá na oficina.'],
        ['ele', 'Eu recorri. Duelo de garfo: se eu ganhar, ele volta a valer!'],
        ['ela', 'Então pega teu garfo.'],
      ]);
      j.objetivo('Vence o duelo de garfo e fica com a torta!');
      await j.toque({ titulo: 'Duelo pela última torta!', botao: 'Garfada!', acaoEla: 'rindo', acaoEle: 'rindo', dificuldade: 1.7 });
      await pergunta(j, 'Tu venceu, a torta é tua! E aí?', [
        ['Comer olhando pro Gabriel', [['ele', 'Devagarinho assim? Isso é desacato à autoridade.'], ['ela', 'É. E tá uma delícia.']]],
        ['Oferecer uma garfada', [['ele', 'Deus me livre, eu nem gosto de doce.'], ['ela', 'Então tu duelou por quê?!'], ['ele', 'Pelo decreto, Marininha. Pelo decreto.']]],
        ['Pedir mais uma', [['Garçom', 'Veja só: havia outra, escondida atrás do senhor Gabriel.'], ['ela', 'GABRIEL.'], ['ele', 'Tava só fiscalizando!']]],
      ]);
      await conversa(j, [
        ['ele', 'Viu? O jantar deu certo! Agora o cinema. Os ingressos já tão comigo.'],
        ['ela', 'Contigo. É essa parte que me preocupa.'],
      ]);
    },
  },
  {
    id: 'cinema', titulo: 'O fã-clube do Bolt', resumo: 'Ingresso voando, olho pesando e um cachorro famoso.', hora: 'noite', inicio: 'cinema',
    async rodar(j) {
      j.objetivo('Vai pro cinema');
      await chega(j, 'cinema', [
        ['ele', 'Relaxa, Pitomba. Os ingressos tão seguros, aqui na minha mã...'],
        ['ele', 'Ventou.'],
        ['ela', 'Gabriel. Me diz que não voaram.'],
        ['ele', 'Voaram. Mas voaram pertinho, ali na frente do cinema!'],
      ]);
      await j.sairDoCarro();
      j.objetivo('A pé: pega os ingressos que voaram!');
      await durante(j, j.coletar([{ x: -56, z: 34 }, { x: -48, z: 44 }, { x: -34, z: 31 }, { x: -22, z: 43 }, { x: -14, z: 34 }], { nome: 'Ingressos', tipo: 'ingresso', aPe: true, tempo: 55 }), [
        [['ela', 'Por que CINCO ingressos, se a gente é três?'], ['ele', 'Dois são pra pipoca. Ela merece cadeira.']],
        [['ele', 'Peguei um! Ah, não. É panfleto de dentista.'], ['ela', 'Deixa que eu pego. Tu segura o Bolt, que ainda não voou.']],
      ]);
      j.objetivo('Volta pra porta do cinema');
      await j.irAte('cinema', { aPe: true, raio: 5 });
      const filme = await pergunta(j, 'Ingressos salvos! Qual filme?', [
        ['Terror: "A Louça de Ontem"', [['ele', 'Louça suja no escuro? Vou ter pesadelo.'], ['ela', lembra.premio === 0 ? 'Bom treino. Tu me deve um mês de louça.' : 'Se tu gritar, eu finjo que não te conheço.']]],
        ['Romance: "Amor no Mormaço"', [['ele', 'Eu não vou chorar. O lenço é só por elegância.'], ['ela', 'Tu trouxe o rolo inteiro, Gabriel.']]],
        ['Ação: "Westie, o Implacável"', [['bolt', 'Au. (Tradução: um filme de cachorro. Até que enfim.)'], ['ele', 'O Bolt vai querer cachê só pra assistir.']]],
      ]);
      await j.fade(() => j.posiciona(-41, 29.6, Math.PI / 2));
      await conversa(j, [
        [['ele', 'Pitomba, a esponja! ELA NÃO TAVA ALI ANTES!'], ['ele', 'Não tô chorando. É o ar-condicionado. Snif.'], ['ele', 'O westie do filme deu cambalhota! Faz igual, Bolt! Bolt?']][filme],
        ['bolt', 'Rooonc... (Tradução: me chama na hora da pipoca.)'],
        ['ele', 'O Bolt já dormiu. E tu, Pitomba? Tá piscando devagar...'],
        ['ela', 'Eu tô ÓTIMA. Acordadíssima. Shhh.'],
      ]);
      j.objetivo('O filme tá na metade. Fica acordada!');
      await j.toque({ titulo: 'Fica acordada!', botao: 'Abre o olho!', acaoEle: 'rindo', dificuldade: 1.4 });
      await conversa(j, [['ela', 'Viu? Nem pisquei. Agora só vou descansar o olho um segundin...']]);
      await j.fade();
      await conversa(j, [['ele', 'Pitomba, acorda. O filme acabou. Já varreram até a gente.']]);
      await pergunta(j, 'Tu dormiu no meio do filme. Qual é a desculpa?', [
        ['Eu não dormi', [['ele', `Tu falou "cinco minutinhos" ${['pra esponja', 'pro galã', 'pro westie'][filme]}!`], ['ela', 'Era um conselho. Tava todo mundo muito agitado.']]],
        ['Vi de olho fechado', [['ele', 'E o que tu achou da fotografia?'], ['ela', 'Escura. Mas confortável.']]],
        ['Culpa do teu ombro', [['ele', 'Meu ombro nem fez nada!'], ['ela', 'Fez. Foi macio. Assume.'], ['ele', 'Assumo. Tá disponível a semana toda.']]],
      ]);
      await conversa(j, [
        ['Lanterninha', 'Psiu, casal... só falta acordar o cachorr... Não. É o Bolt da praça?'],
        ['bolt', 'Au. (Tradução: eu mesmo. Cadê a pipoca?)'],
        ['Fã-clube', 'O CACHORRO DA PRAÇA DO BOLT! Só uma selfie! Só vinte selfies!'],
        ['ele', 'O Bolt tem FÃ-CLUBE?! Só por dormir na praça?!'],
        ['ela', 'Depois tu sente inveja. Pega o Bolt e corre pro carro!'],
      ]);
      await j.entrarNoCarro();
      j.objetivo('Despista o fã-clube do Bolt!');
      await durante(j, j.fugir(3, { cor: '#ff8fb8', vel: 14.5, segundos: 11 }), [
        [['Fã-clube', 'ESPERA! A gente tricotou um suéter pro Bolt!'], ['ele', 'Tricotaram um pra mim também?'], ['Fã-clube', 'QUEM É TU?'], ['ele', 'Gabriel! O namorado da motorista!']],
        [['ela', 'Aceita, Gabriel: tu é o assessor do cachorro.'], ['ele', 'Assessor sem salário e sem suéter!']],
        [['ele', 'Bolt, para de fazer pose! Assim eles não desistem!'], ['bolt', 'Au. (Tradução: meu focinho é melhor de perfil. Avisa.)']],
        [['Fã-clube', 'O BOLT LATIU PRA MIM! ELE LATIU PRA MIM!'], ['ele', 'Ele late até pro micro-ondas, moça!']],
      ]);
      await conversa(j, [
        ['ele', 'Despistamos! Bora se esconder lá na praça.'],
        ['ela', 'Na Praça DO BOLT? Esse é o teu esconderijo?'],
        ['ele', 'É tão óbvio que ninguém vai procurar.'],
      ]);
      j.objetivo('Vai pra praça se esconder dos fãs');
      await durante(j, j.irAte('praca', { deCarro: true }), [
        [['ela', 'Tá, me conta o final do filme.'], ['ele', 'Ué, tu não tava acordadíssima?'], ['ela', 'Tava. Tô testando se TU viu.']],
        [['ele', 'O final eu perdi. Fiquei sem me mexer pra não te acordar.'], ['ela', 'Tá. Essa foi fofa. Não espalha.']],
      ]);
      await parar(j, 'Para o carro. Tem uma menina ali...');
      await conversa(j, [
        ['Fã mirim', 'Eu sabia que ele vinha pra cá! Moça, o Bolt dá autógrafo?'],
        ['ela', 'Belo esconderijo, Gabriel.'],
      ]);
      await pergunta(j, 'A menina quer um autógrafo do Bolt. O que tu diz?', [
        ['Claro! Pata no papel', [['bolt', 'Au. (Tradução: pra ela eu dou. Tem cheiro de biscoito.)'], ['ele', 'Tá, isso foi a coisa mais fofa da noite.']]],
        ['Só com hora marcada', [['Fã mirim', 'Eu espero. Eu trouxe lancheira.'], ['bolt', 'Au! (Tradução: lancheira?! Atendimento imediato!)']]],
        ['Serve o do Gabriel?', [['Fã mirim', 'Gabriel é o cachorro?'], ['ele', 'Não! O cachorro é o Bolt! Gabriel sou eu!'], ['Fã mirim', 'Então não serve.']]],
      ]);
      j.particula('coracao', 30);
      await conversa(j, [
        ['ele', 'Deu tudo errado hoje, né? Mas ainda falta o mirante. Confia em mim.'],
        ['ela', 'Da última vez que eu confiei, ventou.'],
      ]);
    },
  },
  {
    id: 'mirante', titulo: 'O mirante', resumo: 'Uma caça ao tesouro, umas lanternas e um plano que dá certo. Quase.', hora: 'madrugada', inicio: 'praca',
    async rodar(j) {
      j.objetivo('Vai até a Praça do Bolt');
      await chega(j, 'praca', [
        ['ele', ['Falta o mirante! E não é pra fugir da louça. Só que antes tem uma missão.', 'Falta o mirante, Majestade! Só que antes tem uma missão real.', 'Falta o mirante! Teu abraço me deu coragem. Só que antes tem uma missão.'][lembra.premio] ?? 'Falta o mirante, a última parte do plano! Só que antes tem uma missão.'],
        ['ela', 'A essa hora, Gabriel? Até o Bolt já dormiu três vezes.'],
        ['bolt', 'Au. (Tradução: quatro. Mas tô ouvindo.)'],
      ]);
      await j.entrarNoCarro();
      await conversa(j, [
        ['ele', 'Hoje cedo eu deixei umas coisas pro mirante guardadas pela cidade.'],
        ['ele', 'Eu dou a pista, tu diz o lugar e a gente busca. São duas.'],
        ['ela', 'Então fala logo, antes que eu durma também.'],
      ]);
      await adivinha(j, 'Pista 1: "Onde eu te contei dos três favorzinhos"', [
        ['Na oficina', [['ele', 'Lá foi a última entrega. Pensa onde a história começou!']]],
        ['No açaí', [['ele', 'Isso! Três favorzinhos, três entregas e uma boca roxa.'], ['ela', 'Tua boca ainda tá roxa.']]],
        ['No cinema', [['ele', 'Lá foi a segunda entrega. Pensa antes da primeira!']]],
      ], 1);
      j.objetivo('Busca a primeira surpresa no Açaí da esquina');
      await durante(j, j.irAte('acai', { deCarro: true }), [
        [['ela', 'O que tem lá, Gabriel?'], ['ele', 'Uma manta, pra gente sentar e olhar o rio.']],
        [['bolt', 'Au. (Tradução: a manta é minha. Eu empresto.)']],
      ]);
      await conversa(j, [
        ['ela', 'Achei a manta! Por que ela tá cheia de pelo branco?'],
        ['bolt', 'Au. (Tradução: eu testei antes. Dormi muito bem.)'],
        ['ele', 'Culpa do cachorro. Mas uma já foi! Agora a outra pista.'],
      ]);
      await adivinha(j, 'Pista 2: "Onde eu perdi um duelo de garfo"', [
        ['Em casa', [['ele', 'Em casa eu perdi na cócega. Foi muita derrota hoje, eu entendo.']]],
        ['Na praça', [['bolt', 'Au. (Tradução: na minha praça se come direto com o focinho.)']]],
        ['No restaurante', [['ele', 'Isso! Perdi um duelo por uma torta que eu nem queria.'], ['ela', 'E eu ganhei uma que eu queria muito.']]],
      ], 2);
      j.objetivo('Busca a segunda surpresa no restaurante');
      await durante(j, j.irAte('restaurante', { deCarro: true }), [
        [['ela', 'E no restaurante, tem o quê?'], ['ele', 'Um radinho e uma promessa minha. Essa eu cumpri.']],
        [['ele', 'A ponte tá toda acesa. Mandei ligar só pra ti.'], ['ela', 'A ponte acende toda noite, Gabriel.'], ['ele', 'Então eu mando bem toda noite.']],
      ]);
      await conversa(j, [
        ['Garçom', 'Boa madrugada, senhora. Um radinho e um bolo gelado de cupuaçu.'],
        ['ele', 'É a sobremesa das três entregas! A moça do açaí fez, o garçom guardou.'],
        ['ela', 'Tu cumpriu mesmo. E por que o garçom tá com essa cara?'],
        ['Garçom', 'Perdão, senhora. É que o bolo derrete.'],
        ['ela', 'Claro que derrete. Segura firme, Gabriel!'],
      ]);
      j.objetivo('Chega no mirante antes que o bolo derreta, sem bater!');
      cargaFragil(j, 6, 'O bolo virou panqueca. E a panqueca virou do Bolt.');
      await durante(j, j.irAte('mirante', { tempo: 42, deCarro: true }), [
        [['ele', 'Corre, Pitomba! Mas com carinho! Mas corre!'], ['ela', 'Decide, homem!']],
        [['bolt', 'Au. (Tradução: eu seguro o bolo. Com a boca.)'], ['ela', 'BOLT, NÃO!']],
      ]);
      soltaCarga(j);
      await j.sairDoCarro();
      await conversa(j, [
        ['ele', 'Chegamos, com bolo e tudo! E era pra tá cheio de lanterna acesa aqui...'],
        ['ela', 'E por que tá tudo apagado?'],
        ['ele', 'Ventou.'],
        ['ela', 'Deixa que eu acendo. Tu protege o bolo do Bolt.'],
      ]);
      j.objetivo('A pé: acende as lanternas da orla');
      await durante(j, j.coletar([{ x: -140, z: -130 }, { x: -132, z: -124 }, { x: -124, z: -131 }, { x: -116, z: -124 }, { x: -108, z: -130 }, { x: -100, z: -125 }], { nome: 'Lanternas', tipo: 'lanterna', aPe: true }), [
        [['ele', 'Tá ficando do jeitinho que eu planejei.'], ['ela', 'No teu plano eu trabalhava tanto assim?']],
        [['ele', 'Que vista linda.'], ['ela', 'O rio é pro outro lado, Gabriel.'], ['ele', 'Eu sei.']],
        [['bolt', 'Au. (Tradução: acende mais. Quero enxergar o bolo.)'], ['ela', 'Gabriel, levanta esse bolo!']],
      ]);
      j.particula('faisca', 30); j.efeito('buzina');
      await conversa(j, [
        ['ela', 'Ficou lindo. Peraí... quem tá buzinando?'],
        ['Fiscal', 'Calma, é visita! Vimos as luzes e viemos devolver a tua surpresa.'],
        ['Fiscal', 'UMA pitomba. Artigo primeiro.'],
        ['ela', 'Moço, agora quem vai chorar sou eu.'],
        ['Fã-clube', 'E O SUÉTER DO BOLT! Tem buraquinho pras quatro patas!'],
        ['bolt', 'Au. (Tradução: suéter em Manaus. Mas é bonito. Aceito.)'],
        ['ele', 'Tudo que deu errado hoje veio parar no nosso encontro.'],
        ['Fiscal', 'E a gente já tá de saída. Último artigo: não atrapalhar casal.'],
      ]);
      await j.fade(() => j.posiciona(-127.5, -130.3, Math.PI / 2)); // de frente pro rio, com a ponte acesa
      const danca = await pergunta(j, 'Só vocês três de novo. O radinho toca e o Gabriel estende a mão', [
        ['Dançar coladinho', [['ele', 'Se eu pisar no teu pé, finge que é passo novo.'], ['ela', 'Então já foram dois passos novos.']]],
        ['Ensinar o Gabriel a dançar', [['ela', 'Dois pra lá, dois pra cá. Esse é o outro lá, Gabriel.'], ['ele', 'Tô interpretando a música!']]],
        ['Dançar com o Bolt', [['bolt', 'Au! (Tradução: uma música só. Minhas patas cansam.)'], ['ele', 'Trocado pelo cachorro! Posso entrar nessa dança?'], ['ela', 'Pode. Mas quem conduz é o Bolt.']]],
      ]);
      j.objetivo('Dança!');
      await j.toque({ titulo: ['Coladinho, sem pisar no pé!', 'Professora, no ritmo!', 'Trio no ritmo do Bolt!'][danca], botao: 'Gira!', acaoEla: 'danca', acaoEle: 'danca', dificuldade: 1 });
      await j.cena(5, { ela: 'danca', ele: 'danca', particula: 'coracao' });
      await conversa(j, [
        ['ela', '"Vai ser o encontro mais tranquilo da tua vida." Lembra dessa frase?'],
        ['ele', 'Lembro. Aí eu te dei açaí derretendo, fuga, fumaça e vento.'],
        ['ele', 'Pode ficar irritada. Dessa vez nem ia ser do nada.'],
        ['ela', 'Não vou. Se fosse tranquilo, eu tinha dormido no meio.'],
      ]);
      await pergunta(j, 'E aí, Pitomba? Que nota tu dá pro encontro?', [
        ['Dez. Com vento e tudo', [['ele', 'DEZ! Bolt, ela deu dez! Tu ouviu?'], ['bolt', 'Au. (Tradução: ouvi. Oito foram meus.)']]],
        ['Nove. Faltou o fim do filme', [['ele', 'A gente volta lá. Eu levo o ombro, tu leva o sono.'], ['ela', 'Fechado. E o Bolt leva a pipoca.']]],
        ['Só se repetir amanhã', [['ele', 'Amanhã, depois e depois. E sem plano nenhum!'], ['ela', 'Com plano. Senão, o que é que vai dar errado?']]],
      ]);
      await j.cena(4, { ela: 'acenar', ele: 'acenar', particula: 'confete' });
      await conversa(j, [
        ['ele', 'De tudo que tem nessa cidade, a melhor parte é tu, Pitomba.'],
        ['ela', 'Tu também, leso. Mas e o decreto do doce?'],
        ['ele', 'Revogado! A partir de hoje, a Pitomba pode comer todo o bol...'],
        ['ela', 'Já tô no segundo pedaço, amor.'],
        ['bolt', 'Au. (Tradução: e eu no terceiro. Boa noite. Rooonc.)'],
      ]);
    },
  },
  // ---------- capítulo 2: "A Família" ----------
  // Fio: em cada confusão aparece um recado assinado "A Família" e um guarda tentando entregar um papel. O casal jura
  // que é uma organização misteriosa. Na 15 descobrem que é a família mesmo: a mãe do Gabriel organizando a reunião.
  {
    id: 'brigadeiro', titulo: 'Carga secreta de brigadeiro', resumo: 'O Gabriel pilota a moto e jura que são só parafusos.', hora: 'tarde', inicio: 'shopping', quem: 'ele',
    async rodar(j) {
      j.npc('Dona do brigadeiro', { x: -115, z: 30, h: 0 });
      j.objetivo('Tu é o Gabriel! Busca a encomenda no shopping');
      await chega(j, 'shopping', [
        ['ele', 'Marina, hoje quem pilota sou eu. É uma entrega secreta.'],
        ['ela', 'Tu tá falando isso alto, na porta do shopping.'],
        ['ele', 'Então finge que não ouviu. E não pergunta o que tem na caixa.'],
        ['ela', 'O que tem na caixa?'],
      ]);
      await parar(j, 'Para na frente da Dona do brigadeiro');
      await conversa(j, [
        ['Dona do brigadeiro', 'Aqui, moço: cem brigad... quer dizer, cem parafusos!'],
        ['ela', 'Parafuso com cheiro de chocolate, Gabriel?'],
        ['ele', 'É parafuso importado.'],
        ['Dona do brigadeiro', 'E cuidado pra não trocar: o outro pedido é de uma tal de Família.'],
        ['ela', 'Família de quem?'],
        ['Dona do brigadeiro', 'Não sei, moça. Ela só assina assim: "A Família". Dá até um arrepio.'],
      ]);
      await j.veiculo('moto', { x: -104, z: 37, h: Math.PI / 2 });
      j.objetivo('Amarra a caixa na moto');
      await j.toque({ titulo: 'Amarra a carga secreta!', botao: 'Mais um nó!', dificuldade: 1 });
      await conversa(j, [
        ['ela', 'Doze nós? Tu vai entregar isso ou esconder de um pirata?'],
        ['ele', 'Segurança máxima. Tu vai na garupa e o Bolt vigia os parafusos.'],
        ['bolt', 'Au. (Tradução: nunca vi parafuso com granulado.)'],
      ]);
      j.objetivo('Leva a moto até a frente da praça');
      await durante(j, j.irAte('praca', { deCarro: true }), [
        [['ela', 'Tu sabe pilotar isso mesmo?'], ['ele', 'Tenho horas de treino.'], ['ela', 'No videogame não vale, Gabriel.'], ['ele', 'Então eu tenho minutos de treino.']],
        [['ele', 'Gostou do vento, Pitomba?'], ['ela', 'Gostei. Tá ventando cheiro de chocolate.'], ['ele', 'É a graxa. Do parafuso.']],
      ]);
      await parar(j, 'Opa, um guarda. Para a moto');
      await conversa(j, [
        ['Policial', 'Boa tarde! Encosta aí, que eu tenho um papel pra entregar pra vocês!'],
        ['ele', 'Papel? É multa! Descobriram os parafusos! Segura firme, Marina!'],
        ['ela', 'Tu nem deixou o moço terminar a frase!'],
      ]);
      j.objetivo('Despista o guarda até sumir do radar!');
      await durante(j, j.despistar({ nivel: 1 }), [
        [['Policial', 'Ei! É só um papel! Precisa correr, não!'], ['ele', 'É isso que eles dizem ANTES da multa!']],
        [['ela', 'Gabriel, quem foge por causa de parafuso?'], ['ele', 'Quem tem parafuso muito bom!']],
        [['bolt', 'Au! (Tradução: a sirene dele tá desafinada. Vou ajudar. Auuu!)'], ['ela', 'Bolt, não faz dueto com a polícia!']],
        [['Policial', 'Central, perdi a moto de vista. E perdi a caneta também.'], ['ela', 'Ele parou pra procurar a caneta. Vai, Gabriel, vai!']],
      ]);
      await conversa(j, [
        ['ele', 'Sumiu! Agora é direto pra cliente, lá na Ponta Negra.'],
        ['ela', 'Tá quente e essa caixa tá no sol. Parafuso derrete?'],
        ['ele', 'Esse derrete. Digo, esse enferruja!'],
      ]);
      j.objetivo('Entrega na Ponta Negra antes que derreta, sem bater!');
      cargaFragil(j, 7, 'Os cem parafusos viraram um parafusão de chocolate.');
      await durante(j, j.irAte('pontanegra', { tempo: 82, deCarro: true }), [
        [['ela', 'E a cliente, quem é?'], ['ele', 'Uma moça brava, exigente, que ama parafuso.'], ['ela', 'Já gostei dela.']],
        [['ele', 'Ela é linda, mas é melhor não chegar atrasado.'], ['ela', 'Coitada. Ela sabe que é tu que vem entregar?']],
      ]);
      soltaCarga(j);
      await parar(j, 'Para a moto na orla');
      await j.sairDoCarro();
      await conversa(j, [
        ['ela', 'Chegamos. Cadê a tal da moça brava?'],
        ['ele', 'Tá na minha frente. A encomenda é pra ti, Marina.'],
        ['ela', '...Eu passei a tarde fugindo da polícia com o MEU presente?'],
        ['ele', 'Por isso que eu dei doze nós. Me ajuda a abrir?'],
      ]);
      j.objetivo('Desfaz os doze nós');
      await j.toque({ titulo: 'Desfaz os teus doze nós!', botao: 'Puxa!', acaoEla: 'rindo', dificuldade: 1.2 });
      await j.cena(3, { ela: 'comemora', ele: 'acenar', particula: 'coracao' });
      await conversa(j, [
        ['ela', 'CEM BRIGADEIROS! Tu, que nem gosta de doce!'],
        ['ele', 'Por isso eu sou o entregador perfeito: chega tudo inteiro.'],
      ]);
      await pergunta(j, 'A Marina te oferece o primeiro brigadeiro. E aí, Gabriel?', [
        ['Provar por amor', [['ele', 'Hum. Que... delícia. Tem água? Tipo um rio?'], ['ela', 'Tem um bem ali atrás. Fica à vontade.']]],
        ['Recusar com classe', [['ele', 'Obrigado, moça. Em serviço eu não aceito.'], ['ela', 'Resposta certa. Sobraram cem.']]],
        ['Passar pro Bolt', [['ela', 'Chocolate faz mal pra cachorro, Gabriel!'], ['ele', 'Verdade! Bolt, pra ti fica só o cafuné.'], ['bolt', 'Au. (Tradução: salvo pela Pipi. O entregador eu vou avaliar mal.)']]],
      ]);
      await conversa(j, [
        ['ela', 'Peraí, tem um bilhete no fundo: "Domingo. Ninguém falta. A Família."'],
        ['ele', 'A Dona trocou os papéis! Isso era do outro pedido.'],
        ['ela', 'Quem compra cem brigadeiros e não assina o próprio nome?'],
        ['ele', 'Crime organizado, Marina. O cartel do granulado.'],
        ['ela', 'Então descobre onde é, que eu quero me inscrever.'],
      ]);
      await j.veiculo('carro');
    },
  },
  {
    id: 'carbonara', titulo: 'A última carbonara', resumo: 'Só sobrou uma na cidade. E tem gente brava de olho nela.', hora: 'noite', inicio: 'restaurante',
    async rodar(j) {
      await j.entrarNoCarro();
      j.objetivo('Vai jantar no restaurante');
      await chega(j, 'restaurante', [
        ['ela', 'Os brigadeiros foram a entrada. Hoje eu quero carbonara.'],
        ['ele', 'A essa hora? Será que ainda tem?'],
        ['ela', 'Tem que ter, Gabriel. Eu já contei pra minha barriga.'],
      ]);
      await parar(j, 'Para e fala com o garçom');
      await conversa(j, [
        ['Garçom', 'Boa noite, senhora. Resta uma única carbonara. E estava reservada.'],
        ['ela', 'Reservada pra quem?'],
        ['Garçom', 'Para "A Família". Mas telefonaram trocando por nove lasanhas.'],
        ['ele', 'A Família de novo! Primeiro o granulado, agora a massa!'],
        ['ela', 'Se trocaram, a carbonara tá livre. Quero.'],
        ['Garçom', 'Fale baixo, senhora! Aqueles três ali também querem. E tão bravos.'],
        ['ela', 'Então eu deixo o dinheiro aqui e pego o prato sem eles verem.'],
      ]);
      const disfarce = await pergunta(j, 'Missão furtiva! Qual é o teu disfarce?', [
        ['Garçonete', [['ele', 'Moça, me vê um nhoque sem cebola?'], ['ela', 'Eu tô disfarçada, Gabriel, não contratada.']]],
        ['Vaso de planta', [['ele', 'Mas planta não anda, Pitomba.'], ['ela', 'Com fome, anda.']]],
        ['Crítica de massas', [['ela', 'Hum. Ousado. Al dente. Um pouco seco.'], ['ele', 'Tu tá criticando o guardanapo.']]],
      ]);
      j.objetivo('Estaciona longe, pra não dar na vista');
      await j.irAte({ x: 12, z: -116 }, { deCarro: true, raio: 6 });
      await parar(j, 'Para o carro aqui, quietinho');
      await j.sairDoCarro();
      j.objetivo('Pega a carbonara sem ninguém te ver!');
      await durante(j, j.furtivo({ x: 55, z: -110.5 }, { guardas: [{ x: 27, z: -111, h: Math.PI, giro: .9 }, { x: 43, z: -111, h: -Math.PI / 2, giro: .7 }, { x: 60, z: -129, h: -Math.PI / 2, giro: .9 }], item: 'massa', nome: 'Raivoso' }), [
        [['ele', 'PSIU. Vai pela esquerda. A outra esquerda.'], ['ela', 'Tu cochicha mais alto que buzina, Gabriel.']],
        [['bolt', 'Au. (Tradução: quatro patas e nenhum barulho. Aprendam.)'], ['ela', 'Isso, Bolt. Ensina o teu pai.']],
        [['ele', 'Se te pegarem, eu digo que nem te conheço.'], ['ela', 'Se me pegarem, a culpa a gente divide. A carbonara, não.']],
      ]);
      await conversa(j, [
        ['ela', ['Peguei! E a garçonete aqui ainda deixou gorjeta.', 'Peguei! Ninguém nunca desconfia da planta.', 'Peguei! Minha crítica: nota dez, só pelo cheiro.'][disfarce]],
        ['ele', 'BOA, PITOMBA! ...Ops. Gritei, né?'],
        ['Raivoso', 'EI! ESSA CARBONARA É MINHA! Eu tô na fila desde terça!'],
        ['ela', 'Desde terça?! E por que não pediu?'],
        ['Raivoso', 'EU TAVA ESCOLHENDO O SUCO!'],
        ['ele', 'Corre pro carro, Marina! Corre com molho e tudo!'],
      ]);
      await j.entrarNoCarro();
      j.objetivo('Foge da turma da fila!');
      await durante(j, j.fugir(3, { tipo: 'raivoso', vel: 14, segundos: 10, gritos: ['DEVOLVE A MASSA!', 'EU TAVA NA FILA!', 'NEM TROUXE O QUEIJO!'] }), [
        [['Raivoso', 'Pelo menos me diz como tá o molho!'], ['ela', 'CREMOSO!'], ['Raivoso', 'AAAH! ISSO DOEU!']],
        [['ela', 'Segura o prato reto, Gabriel! Se cair um fio, eu conto pra tua mãe!'], ['ele', 'Pra minha mãe, não! Ela conta pra cidade inteira!']],
        [['ele', 'Tem um deles chorando no volante, Marina.'], ['ela', 'Por carbonara é normal. Eu respeito, mas não divido.']],
        [['bolt', 'Au. (Tradução: caiu um pedacinho no banco. Caiu. Não caiu mais.)'], ['ela', 'Gabriel, eu falei RETO!']],
      ]);
      await conversa(j, [
        ['ele', 'Despistamos! E o prato tá aqui, retinho, igual bandeja de rei.'],
        ['ela', 'Bora pra praça comer sentada, antes que esfrie.'],
      ]);
      j.objetivo('Leva a carbonara pra praça antes que esfrie');
      cargaFragil(j, 7, 'A carbonara foi parar no teto do carro. Al dente.');
      await durante(j, j.irAte('praca', { tempo: 82, deCarro: true }), [
        [['ele', 'Me dá uma garfada? Só pra conferir a temperatura.'], ['ela', 'Tá quente. Conferido.']],
        [['ela', 'O que será que essa Família faz com nove lasanhas?'], ['ele', 'Reunião de chefões. Um só sobre queijo.']],
      ]);
      soltaCarga(j);
      await parar(j, 'Para na praça');
      await j.sairDoCarro();
      await conversa(j, [
        ['ela', 'Enfim. Eu, a carbonara e ninguém gritando.'],
        ['Raivoso', 'Moça... eu vim a pé. Cansei de ser bravo. Só queria saber se tá boa.'],
      ]);
      await pergunta(j, 'O bravo da fila chegou sem fôlego. O que tu faz?', [
        ['Dar uma garfada', [['Raivoso', 'Obrigado! Eu não era bravo, moça. Eu tava com fome.'], ['ela', 'Moço, eu te entendo mais do que tu imagina.']]],
        ['Deixar sentir o cheiro', [['Raivoso', 'Hmmmm. Pronto, jantei.'], ['ele', 'Que homem econômico.']]],
        ['Contar a receita', [['ela', 'Ovo, queijo, pimenta. E nada de creme de leite.'], ['Raivoso', 'NADA DE CREME?! Eu vivi uma mentira!']]],
      ]);
      await j.cena(3.5, { ela: 'comemora', ele: 'rindo', particula: 'coracao' });
      await conversa(j, [
        ['ele', 'Olha o recado na tampa: "Mesa pra nove, domingo. A Família."'],
        ['ela', 'Nove pessoas, nove lasanhas. Isso é organização séria, Gabriel.'],
        ['bolt', 'Au. (Tradução: bonita janta. Agora eu quero o meu osso. Cadê?)'],
        ['ele', 'Tava no banco de trás, Bolt.'],
        ['bolt', 'AU! (Tradução: TAVA!)'],
      ]);
    },
  },
  {
    id: 'osso', titulo: 'O sequestro do osso', resumo: 'Levaram o osso do Bolt. O bilhete de resgate tem marca de pata.', hora: 'dia', inicio: 'praca',
    async rodar(j) {
      await j.entrarNoCarro();
      j.objetivo('Procura pistas do osso na Praça do Bolt');
      await chega(j, 'praca', [
        ['bolt', 'Au. (Tradução: primeira manhã sem o osso. O mundo perdeu a cor.)'],
        ['ela', 'A gente vai achar, Bolt. Gabriel, alguma pista?'],
        ['ele', 'Um bilhete na tua estátua, Bolt! Com letra recortada de revista!'],
      ]);
      await parar(j, 'Para e lê o bilhete');
      await conversa(j, [
        ['ele', '"O osso tá com a gente. Assinado: Anônimo, o Primo do Bolt."'],
        ['ela', 'Ele assinou, Gabriel.'],
        ['ele', 'Será que é uma pista?'],
        ['bolt', 'Au. (Tradução: eu tenho um primo. A família não toca no assunto.)'],
      ]);
      await pergunta(j, 'O resgate é "um carinho atrás da orelha". O que tu responde?', [
        ['Negociar', [['ela', 'Meio carinho, e só na orelha esquerda.'], ['ele', 'Ela negocia sério, hein, Bolt.']]],
        ['Jamais!', [['ela', 'A gente não faz carinho em sequestrador.'], ['bolt', 'Au! (Tradução: delegada Pitomba! Eu voto nela.)']]],
        ['Pedir prova de vida', [['ele', 'Tem foto no verso: o osso do lado do jornal de hoje.'], ['bolt', 'Au... (Tradução: ele parece assustado.)']]],
      ]);
      j.objetivo('O encontro é no pé da ponte. Vai lá!');
      await durante(j, j.irAte('ponte', { deCarro: true }), [
        [['ela', 'Como é esse teu primo, Bolt?'], ['bolt', 'Au. (Tradução: igual a mim, só que com ideias.)']],
        [['ele', 'Deixa que eu falo com ele. Eu sei lidar com bandido.'], ['ela', 'Ontem tu gritou porque uma folha encostou em ti.'], ['ele', 'Era uma folha suspeita!']],
        [['bolt', 'Au. (Tradução: aguenta firme, meu osso. O pai tá indo.)'], ['ela', 'Segura, Bolt. Eu vou rapidinho.']],
      ]);
      await parar(j, 'Para o carro e procura');
      await conversa(j, [
        ['ele', 'Ali! Naquele carro amarelo! Tem um cachorro no VOLANTE!'],
        ['ela', 'E ele deu seta. Já dirige melhor que muita gente.'],
        ['ele', 'Ele tá fazendo zigue-zague de propósito, só pra te provocar!'],
        ['ela', 'Ah, é? Então põe o cinto, Gabriel.'],
      ]);
      j.objetivo('Mostra pro primo quem faz drift nessa cidade!');
      await durante(j, j.drift(400, { tempo: 85 }), [
        [['ele', 'O CARRO TÁ DE LADO! MARINA, ELE TÁ DE LADO!'], ['ela', 'É assim mesmo! Aprecia!']],
        [['bolt', 'Au! (Tradução: minhas orelhas chegaram depois de mim!)'], ['ela', 'Tá gostando, né, Bolt?']],
        [['ele', 'Eu vi a nossa placa pela janela! A NOSSA placa!'], ['ela', 'Então dá tchau pra ela!']],
      ]);
      await conversa(j, [
        ['ela', 'E aí, ele viu?'],
        ['ele', 'Viu, bateu palma com as patas e sumiu. Agora como a gente acha ele?'],
        ['ela', 'Do alto. Tá vendo aquelas rampas?'],
        ['ele', 'Tô vendo e tô fingindo que não.'],
      ]);
      j.objetivo('Salta em 2 rampas pra achar o primo lá de cima');
      await durante(j, j.saltar(2, { tempo: 130 }), [
        [['ele', 'Marina, carro não tem asa!'], ['ela', 'E tu não tem paciência. Cada um com seu problema.']],
        [['ela', 'Quando a gente subir, tu olha pra procurar o primo!'], ['ele', 'Eu ia fechar o olho e gritar. Dá pra fazer os dois?']],
      ]);
      await conversa(j, [
        ['ela', 'Viu ele lá de cima?'],
        ['ele', 'Vi a tua casa, vi a minha vida inteira e vi o carro amarelo!'],
        ['ela', 'Fica com o carro amarelo. Pra onde?'],
        ['ele', 'Segue o latido!'],
      ]);
      j.objetivo('Alcança o Primo do Bolt e cola nele!');
      await durante(j, j.alcancar({ nome: 'Primo do Bolt', tipo: 'hatch', cor: '#f2c230', vel: 12, tempo: 130, gritos: ['Au au! (Tradução: me pega, priminho!)', 'Au! (Tradução: esse osso é macio demais!)', 'Au! (Tradução: olha, sem as patas!)'] }), [
        [['ela', 'Encosta esse carro! Senta! Fica! Rola!'], ['ele', 'Ele quase rolou! Tenta de novo!']],
        [['bolt', 'Au! (Tradução: devolve, primo! Eu conto pra tia!)'], ['ela', 'Isso, Bolt! Golpe baixo!']],
        [['ele', 'Como é que ele alcança o pedal?'], ['ela', 'Pergunta quando a gente pegar ele!']],
      ]);
      await parar(j, 'Peguei! Para o carro');
      await j.sairDoCarro();
      await conversa(j, [
        ['ela', 'Acabou, primo. Devolve o osso.'],
        ['Primo do Bolt', 'Au. (Tradução: que sequestro? O Bolt me EMPRESTOU. Na terça.)'],
        ['ele', 'Bolt?'],
        ['bolt', 'Au... (Tradução: terça... terça... Ah. É. Emprestei.)'],
        ['ela', 'Eu voei de carro DUAS vezes por causa da tua memória?'],
        ['bolt', 'Au. (Tradução: eu sou velhinho. Pode me perdoar agora.)'],
        ['ela', 'E o bilhete de resgate, primo?'],
        ['Primo do Bolt', 'Au. (Tradução: era pra dar emoção. Gastei uma revista inteira.)'],
      ]);
      j.objetivo('Trato é trato: paga o resgate em carinho');
      await j.toque({ titulo: 'Carinho no Bolt e no primo!', botao: 'Atrás da orelha!', bolt: true, acaoEla: 'agachado', acaoEle: null, dificuldade: 1 });
      await conversa(j, [
        ['Primo do Bolt', 'Au! (Tradução: tô pago. Domingo a gente se vê, A Família me chamou.)'],
        ['ela', 'Tu conhece A Família?!'],
        ['Primo do Bolt', 'Au. (Tradução: só por telefone. Uma moça simpática. Falou duas horas.)'],
        ['ela', 'Gabriel, por que tu fez essa cara?'],
        ['ele', 'Nada. É que eu conheço alguém que fala duas horas. Não pode ser.'],
      ]);
    },
  },
  {
    id: 'tucuma', titulo: 'Tráfico de tucumã', resumo: 'Tucumã tem na feira. Mas na feira não tem jet ski.', hora: 'dia', inicio: 'pier', quem: 'ele',
    async rodar(j) {
      const DECK = { x: -168, z: -244.6, y: .3, h: 0 }, moco = j.npc('Moço do tucumã', DECK); if (moco) Object.assign(moco, DECK); // em cima do flutuante, não na margem
      j.objetivo('Tu é o Gabriel! Vai até o píer do jet ski');
      await chega(j, 'pier', [
        ['ele', 'Missão do dia: buscar tucumã pro nosso café, direto do fornecedor.'],
        ['ela', 'Tem tucumã na feira, Gabriel. Do lado de casa.'],
        ['ele', 'Mas na feira não tem jet ski.'],
        ['ela', 'Pronto. Agora tudo fez sentido.'],
      ]);
      await j.veiculo('jetski');
      await conversa(j, [
        ['bolt', 'Au. (Tradução: me deram um coletinho. Eu nasci pra isso.)'],
        ['ela', 'O Bolt tá pronto. E tu, sabe pilotar esse negócio?'],
        ['ele', 'É igual moto, só que o chão se mexe.'],
      ]);
      j.objetivo('Vai de jet ski até o flutuante do fornecedor');
      await durante(j, j.irAte('flutuante', { raio: 6 }), [
        [['ele', 'Ele só atende com senha. Eu decorei tudinho.'], ['ela', 'Qual é?'], ['ele', '...Eu decorei que tinha uma senha.']],
        [['ela', 'Gabriel! Tu jogou água na minha cara!'], ['ele', 'Foi o rio! Eu só apresentei vocês!']],
      ]);
      await parar(j, 'Encosta devagar no flutuante');
      await conversa(j, [['Moço do tucumã', 'Quem vem lá? Só negocio com quem sabe a senha.']]);
      await adivinha(j, 'Qual era a senha mesmo, Gabriel?', [
        ['"Bom dia!"', [['Moço do tucumã', 'Educado. Mas errado.'], ['ela', 'Pelo menos tu foi bem criado.']]],
        ['"Um x-caboquinho, sem pressa"', [['Moço do tucumã', 'Com queijo coalho?'], ['ele', 'E banana frita.'], ['Moço do tucumã', 'Tu é dos nossos. Encosta.']]],
        ['"Eu sou o Gabriel"', [['Moço do tucumã', 'Isso não é senha, é confissão.'], ['ela', 'Tenta de novo. E para de entregar a gente!']]],
      ], 1);
      await conversa(j, [
        ['Moço do tucumã', 'A carga tá boiando no Encontro das Águas, bem na linha. Escondidinha.'],
        ['ela', 'Escondida por quê, moço? Tucumã é permitido!'],
        ['Moço do tucumã', 'Eu sei, moça. É que assim fica mais gostoso.'],
        ['ele', 'Viu? Ele entende de aventura.'],
        ['Moço do tucumã', 'Deixem metade: é da moça da Família. Falou comigo quarenta minutos.'],
        ['ele', 'Falou de quê?'],
        ['Moço do tucumã', 'De tudo. Hoje eu sei até o nome do teu cachorro.'],
      ]);
      j.objetivo('Aproveita o caminho: salta numa rampa do rio!');
      await durante(j, j.saltar(1, {}), [
        [['ela', 'Gabriel, ela sabe o nome do Bolt. Isso não te preocupa?'], ['ele', 'Preocupa. Mas olha ali, uma RAMPA!']],
        [['ela', 'Tu não vai pular isso.'], ['ele', 'O videogame me preparou pra esse momento.'], ['ela', 'O videogame te preparou pro sofá!']],
      ]);
      await conversa(j, [['ela', 'GABRIEEEL!'], ['ele', 'Pousou! Tu viu? Pousou!'], ['bolt', 'Au. (Tradução: meu coletinho aprovou. Eu, não.)']]);
      j.objetivo('Recolhe os tucumãs na linha do Encontro das Águas');
      await durante(j, j.coletar([{ x: 168, z: -250 }, { x: 180, z: -272 }, { x: 195, z: -256 }, { x: 210, z: -274 }, { x: 224, z: -258 }], { nome: 'Tucumãs', tipo: 'tucuma', deCarro: true, tempo: 95 }), [
        [['ele', 'Olha, Marina: o Rio Negro de um lado, o Solimões do outro.'], ['ela', 'Lado a lado e não se misturam. Igual tu e o horário.']],
        [['ele', 'Eles correm juntos um tempão, cada um do seu jeito.'], ['ela', 'Essa foi bonita. Agora olha pra frente.']],
        [['bolt', 'Au. (Tradução: um lado é mais frio. Testei com a pata.)'], ['ela', 'Nosso cientista de coletinho.']],
      ]);
      await conversa(j, [
        ['bolt', 'Au! (Tradução: tem um fiscal levando o nosso saco de tucumã!)'],
        ['ela', 'É o Fiscal da Pitomba, Gabriel! E ele tá FUGINDO!'],
        ['ele', 'O fiscal foge e a gente persegue? Não era ao contrário?'],
        ['ela', 'Hoje mudou! Acelera!'],
      ]);
      j.objetivo('Alcança o fiscal e recupera o tucumã!');
      await durante(j, j.alcancar({ nome: 'Fiscal', tipo: 'jetski', cor: '#f2c230', vel: 12, tempo: 130, gritos: ['Artigo vinte: fiscal também toma café!', 'É perícia! Vou periciar com pão!', 'Voltem pra margem! Eu tô trabalhando!'] }), [
        [['ele', 'Moço, cadê o formulário em três vias?!'], ['ela', 'Multa ele, Gabriel! Multa ele!']],
        [['ela', 'Ele já tá descascando um em movimento!'], ['ele', 'Isso é coisa de profissional. Que respeito.']],
        [['ele', 'Artigo primeiro: devolve o meu café!'], ['ela', 'Olha tu, inventando artigo!']],
      ]);
      await j.veiculo('moto', { x: -56, z: -122, h: -Math.PI / 2 });
      await conversa(j, [
        ['Fiscal', 'Eu confesso. Senti o cheiro e perdi a cabeça. E a prancheta.'],
        ['ela', 'O senhor correu atrás da gente por UMA fruta, lembra?'],
        ['Fiscal', 'Lembro. Agora eu sei o que vocês sentiram.'],
      ]);
      await pergunta(j, 'O fiscal tá arrependido. O que tu faz, Gabriel?', [
        ['Dar um tucumã pra ele', [['Fiscal', 'Pra mim? Artigo novo: vocês são gente boa.'], ['ela', 'Ele vai chorar de novo. Pega o lenço.']]],
        ['Aplicar uma multa', [['ele', 'Multado! Pena: um abraço no Bolt.'], ['bolt', 'Au. (Tradução: rápido. Tô de coletinho novo.)']]],
        ['Convidar pro café', [['Fiscal', 'Eu levo o pão. Em três vias.'], ['ela', 'Três pães? Agora sim, um artigo que presta.']]],
      ]);
      j.objetivo('Leva o tucumã pro café no mirante');
      await durante(j, j.irAte('mirante', { deCarro: true }), [
        [['ela', 'Tu atravessou o rio, pulou rampa e perseguiu um fiscal.'], ['ele', 'Por um pão com tucumã.'], ['ela', 'Eu não falei que era ruim.']],
      ]);
      await parar(j, 'Para no mirante');
      await j.sairDoCarro();
      j.objetivo('Prepara os x-caboquinhos');
      await j.toque({ titulo: 'Descasca o tucumã!', botao: 'Descasca!', acaoEla: 'rindo', dificuldade: 1.2 });
      await conversa(j, [
        ['ela', 'Ficou bom, hein. Bom mesmo.'],
        ['ele', 'Então valeu o jet ski?'],
        ['ela', 'Valeu o queijo. Hoje à noite: sofá, sobra de tucumã e a nossa série.'],
        ['ele', 'Deixa comigo, eu já sei a senha.'],
        ['ela', 'A do streaming ou a do tucumã?'],
        ['ele', '...Agora eu fiquei na dúvida.'],
      ]);
      await j.veiculo('carro');
    },
  },
  {
    id: 'senha', titulo: 'Roubaram a nossa senha', resumo: 'Bem na noite da série. O ladrão já tá dois episódios na frente.', hora: 'noite', inicio: 'casa',
    async rodar(j) {
      j.npc('Guilherme', { x: -36, z: 30.5, h: 0 }); j.npc('Mãe do Gabriel', { x: 45, z: 30.5, h: 0 });
      j.objetivo('Vai pra casa: é noite de série!');
      await chega(j, 'casa', [
        ['ela', 'Sofá, manta e Invencível. Hoje eu fico acordada até o fim.'],
        ['ele', 'Vou abrir aqui... Ué. "Senha incorreta".'],
        ['ela', 'Digita direito, Gabriel.'],
        ['ele', 'Já digitei três vezes. Marina... roubaram a nossa senha.'],
        ['ela', '...'],
        ['bolt', 'Au. (Tradução: ela ficou quieta. Vou pra trás do Gabriel.)'],
      ]);
      await conversa(j, [
        ['ela', 'QUEM FOI?!'],
        ['ele', 'Não sei! Mas já tá dois episódios na nossa frente!'],
        ['ela', 'Ele pode dar SPOILER, Gabriel! Quem viu alguma coisa?'],
        ['ele', 'Teu irmão tá ali na frente do cinema. O Guilherme vê tudo.'],
      ]);
      await j.entrarNoCarro();
      j.objetivo('Interroga o Guilherme, na frente do cinema');
      await durante(j, j.irAte('cinema', { deCarro: true }), [
        [['ela', 'Será que o meu irmão vai falar?'], ['ele', 'O Guilherme? Falar é uma palavra forte. Ele vai estar presente.']],
      ]);
      await parar(j, 'Para perto do Guilherme');
      await conversa(j, [
        ['ela', 'Guilherme, roubaram a nossa senha. Tu viu alguém suspeito?'],
        ['Guilherme', 'Vi.'],
        ['ele', 'Quem?!'],
        ['Guilherme', 'Um cara.'],
        ['ela', 'Guilherme, por favor. É a nossa série.'],
        ['Guilherme', 'Ah. Saiu da praça, rindo de um episódio. Gabriel, tua mãe falou com ele. Tá.'],
        ['ele', 'Quinze palavras! Marina, teu irmão gosta muito da gente.'],
      ]);
      j.objetivo('Fala com a mãe do Gabriel, na praça');
      await durante(j, j.irAte('praca', { deCarro: true }), [
        [['ela', 'Tua mãe conversou com o ladrão?'], ['ele', 'Minha mãe conversa com o semáforo, Marina.']],
      ]);
      await parar(j, 'Para perto da mãe do Gabriel');
      await conversa(j, [
        ['Mãe do Gabriel', 'Meu filho! Marina, minha linda! Bolt! Que bom, eu tava sem assunto!'],
        ['ele', 'Mãe, tu passou a nossa senha pra alguém?'],
        ['Mãe do Gabriel', 'Senha? O feijão subiu, a vizinha vai casar e mandei no grupo.'],
        ['Mãe do Gabriel', 'E a chuva, hein? Vocês já jantaram? O moço do gato é tão educado!'],
      ]);
      await adivinha(j, 'Tinha uma pista no meio disso tudo. Qual era?', [
        ['O preço do feijão', [['Mãe do Gabriel', 'Tá um absurdo, né, minha filha? Deixa eu te contar...'], ['ele', 'Pista errada, Marina! Agora ela pegou embalo!']]],
        ['"Mandei no grupo"', [['ela', 'A senhora mandou a nossa senha num GRUPO?'], ['Mãe do Gabriel', 'Mandei! Só quarenta e sete pessoas. Tudo gente de confiança.']]],
        ['O casamento da vizinha', [['Mãe do Gabriel', 'Vai ser lindo! De manhã! Com pão de queijo!'], ['ela', 'Tá, essa não é a pista. Mas eu quero ir.']]],
      ], 1);
      await conversa(j, [
        ['ele', 'Que grupo é esse, mãe?'],
        ['Mãe do Gabriel', 'O da Famí... Que grupo? Olha a hora! Procurem o moço no shopping!'],
        ['ela', 'Gabriel, a tua mãe ficou sem assunto.'],
        ['ele', 'Isso nunca aconteceu. Eu tô com medo.'],
      ]);
      j.objetivo('Procura o ladrão da senha no shopping');
      await durante(j, j.irAte('shopping', { deCarro: true }), [
        [['ela', '"O da Famí..." Gabriel, ela ia falar A Família!'], ['ele', 'Minha mãe? Numa organização secreta? Ela não guarda segredo!']],
        [['bolt', 'Au. (Tradução: ela me ligou ontem. Mas não posso comentar.)'], ['ela', 'Como assim, Bolt?!']],
      ]);
      await parar(j, 'É ele! Para o carro');
      await conversa(j, [
        ['Ladrão da senha', 'Vocês são os donos da senha? Obrigado! E o próximo episódio é DEMAIS!'],
        ['ela', 'SEM SPOILER!'],
        ['Ladrão da senha', 'Logo no comecinho acontece uma coisa que...'],
        ['ele', 'LALALALA! Pega ele, Marina! LALALALA!'],
      ]);
      j.objetivo('Alcança o ladrão antes que ele conte tudo!');
      await durante(j, j.alcancar({ nome: 'Ladrão da senha', tipo: 'eletrico', cor: '#6a4c93', vel: 12.5, tempo: 135, gritos: ['Vocês não vão acreditar em quem...', 'E aí, bem no final, ele...', 'Eu chorei numa parte! Vou contar qual!'] }), [
        [['ele', 'LALALALA!'], ['ela', 'Canta mais alto, que eu ouvi uma sílaba!']],
        [['ela', 'Quem vê episódio na frente dos outros não tem coração!'], ['ele', 'É... imagina... quem faria isso...'], ['ela', 'Gabriel.'], ['ele', 'Eu não fiz! Eu só PENSEI!']],
        [['bolt', 'Au! (Tradução: eu gosto de spoiler. Alguém me conta depois.)'], ['ela', 'BOLT!']],
      ]);
      await conversa(j, [
        ['ela', 'Ele largou o carro e correu pro Teatro Amazonas! Bora atrás!'],
      ]);
      j.objetivo('Segue o ladrão até o Teatro Amazonas');
      await durante(j, j.irAte('teatro', { tempo: 82, deCarro: true }), [
        [['ele', 'Olha essa cúpula, que coisa linda.'], ['ela', 'Linda. Depois a gente volta sem perseguir ninguém.']],
      ]);
      await j.sairDoCarro();
      await conversa(j, [
        ['Ladrão da senha', 'Se eu não vejo o final, NINGUÉM vê! Tchau, controle! Tchau, pilhas!'],
        ['ela', 'Ele jogou o controle na calçada! Isso já é maldade!'],
      ]);
      j.objetivo('A pé: junta o controle e as pilhas');
      await durante(j, j.coletar([{ x: 112, z: -111 }, { x: 124, z: -105 }, { x: 133, z: -111 }], { nome: 'Controle e pilhas', tipo: 'controle', aPe: true }), [
        [['ele', 'Uma pilha rolou pra ópera!'], ['ela', 'Deixa ela, que tá buscando cultura. Pega a outra!']],
      ]);
      await conversa(j, [
        ['Ladrão da senha', 'Tá bom, eu me rendo! A senha caiu no meu celular, achei que era presente!'],
        ['ela', 'E por que tu trocou?'],
        ['Ladrão da senha', 'Eu esqueço senha dos outros. Botei o nome do meu gato.'],
        ['bolt', 'Au. (Tradução: um GATO? Sem comentários.)'],
      ]);
      await pergunta(j, 'Hora de trocar a senha. Qual vai ser a nova?', [
        ['GabrielSeAtrasa', [['ele', 'Isso é calúnia!'], ['ela', 'É fácil de lembrar. Eu lembro todo dia.']]],
        ['MarinaNuncaDorme', [['ele', 'Ninguém vai adivinhar. É mentira demais.'], ['ela', 'Por isso que é segura.']]],
        ['BoltMandaAqui', [['bolt', 'Au! (Tradução: enfim, uma senha com autoridade.)'], ['ele', 'Essa todo mundo adivinha. Todo mundo sabe.']]],
      ]);
      await conversa(j, [
        ['ela', 'Agora sim. Pra casa, que ainda dá tempo de um episódio.'],
        ['Ladrão da senha', 'Posso contar só o comecinho?'],
        ['ele', 'NÃO!'],
        ['ela', 'E amanhã é pôr do sol na Ponta Negra, Gabriel. Quatro horas.'],
        ['ele', 'Quatro em ponto! Pode confiar!'],
        ['ela', 'Uhum. Quatro.'],
      ]);
    },
  },
  {
    id: 'atrasado', titulo: 'Atrasado de novo', resumo: 'A Marina tá quieta. Quieta demais. Corre, Gabriel.', hora: 'tarde', inicio: 'casa', quem: 'ele',
    async rodar(j) {
      j.npc('Dona do brigadeiro', { x: -115, z: 30, h: 0 });
      j.objetivo('Tu é o Gabriel e tá atrasado! Busca a Marina em casa');
      await chega(j, 'casa', [
        ['ele', 'Cheguei! Quatro em ponto!'],
        ['ela', '...'],
        ['ele', 'Quatro e quarenta em ponto?'],
        ['ela', '...'],
        ['bolt', 'Au. (Tradução: ela tá assim faz quarenta minutos. Boa sorte.)'],
      ]);
      await j.sairDoCarro();
      await j.cena(3, { ela: 'brava', ele: 'acenar' });
      await pergunta(j, 'Braços cruzados e silêncio total. Qual é a desculpa, Gabriel?', [
        ['Era só mais uma fase', [['ela', 'E tu passou de fase?'], ['ele', 'Não.'], ['ela', 'Nem aqui.']]],
        ['O trânsito tava parado', [['bolt', 'Au. (Tradução: o trânsito era ele, procurando a chave.)'], ['ele', 'Bolt! E a nossa amizade?']]],
        ['Eu já tava chegando', [['ela', 'Teu áudio de "tô chegando" tinha barulho de chuveiro.'], ['ele', 'Era... chuva?'], ['ela', '...']]],
      ]);
      await conversa(j, [
        ['ele', 'O sol ainda não se pôs! Eu te levo na Ponta Negra a tempo. E com presente!'],
        ['ela', 'Tu tem até o sol baixar.'],
      ]);
      await j.veiculo('moto', { x: -112, z: 118, h: -Math.PI / 2 });
      j.objetivo('Corre no shopping buscar um presente!');
      await durante(j, j.irAte('shopping', { tempo: 32, deCarro: true }), [
        [['ele', 'Tá um ventinho bom, né, Marina?'], ['ela', '...'], ['bolt', 'Au. (Tradução: até o vento parou de responder.)']],
        [['ele', 'Tu quer que eu fale ou que eu fique quieto?'], ['ela', '...'], ['ele', 'Vou ficar quieto, falando baixinho.']],
      ]);
      await parar(j, 'Para na frente da Dona do brigadeiro');
      await conversa(j, [
        ['Dona do brigadeiro', 'De novo atrasado, moço? Já deixei pronto o "Kit Desculpa".'],
        ['ele', 'Tem kit?!'],
        ['Dona do brigadeiro', 'Fiz pensando no senhor. É só escolher.'],
      ]);
      const presente = await pergunta(j, 'Qual vai ser o presente da Marina?', [
        ['Caixa de brigadeiro', [['ela', 'Me dá. Obrigada. Ainda tô brava.'], ['ele', 'Mas ela falou seis palavras, Bolt! Seis!']]],
        ['Uma flor', [['ela', 'É bonita. Ainda tô brava.'], ['ele', 'Ela elogiou a flor! Eu tô no caminho da flor!']]],
        ['Vale-carbonara', [['ela', 'Tem validade?'], ['ele', 'Pra vida toda.'], ['ela', 'Bom. Ainda tô brava.']]],
      ]);
      j.objetivo('Atalho! Salta numa rampa pra ganhar tempo');
      await durante(j, j.saltar(1, { tempo: 80 }), [
        [['ela', 'O sinal abriu.'], ['ele', 'Ela falou comigo!'], ['ela', 'O SINAL ABRIU, GABRIEL!'], ['ele', 'Ela GRITOU comigo! Tá melhorando!']],
        [['ele', 'Tem uma rampa aí na frente. Posso?'], ['ela', '...'], ['ele', 'Quem cala consente!']],
      ]);
      await conversa(j, [
        ['ela', 'De novo.'],
        ['ele', 'Oi?'],
        ['ela', 'Pula de novo. Mas eu ainda tô brava.'],
      ]);
      j.objetivo('Ela pediu: salta outra vez!');
      await j.saltar(1, { tempo: 90 });
      await conversa(j, [
        ['ele', 'Tu riu! Eu ouvi!'],
        ['ela', 'Foi o Bolt.'],
        ['bolt', 'Au. (Tradução: não fui eu. Mas confirmo, por medo.)'],
        ['Policial', 'Vocês de novo! Esperem! O papel! Eu ainda tô com o PAPEL!'],
        ['ele', 'Agora não, seu guarda, eu tô atrasado!'],
        ['Policial', 'Mas o papel é pra ninguém SE ATRASAR!'],
      ]);
      j.objetivo('Despista o guarda do papel!');
      await durante(j, j.despistar({ nivel: 2 }), [
        [['ele', 'Duas viaturas, Marina! O que tu acha?'], ['ela', 'ACHO QUE TU TEM QUE ACELERAR!']],
        [['Policial', 'Tem até desenho no papel! Um coraçãozinho!'], ['ele', 'Multa com coração? Eles tão cada vez mais espertos!']],
        [['ela', '...'], ['ele', 'Prefiro a sirene a esse silêncio, Pitomba!']],
      ]);
      j.objetivo('Ponta Negra, antes que o sol se ponha!');
      await durante(j, j.irAte('pontanegra', { tempo: 82, deCarro: true }), [
        [['ele', 'Segura mais um pouquinho, sol! Eu já tô chegando!'], ['ela', 'Pro sol tu também mente?']],
        [['bolt', 'Au. (Tradução: aposto no sol.)'], ['ele', 'Bolt, desce do muro!']],
      ]);
      await parar(j, 'Para a moto na orla');
      await j.sairDoCarro();
      j.objetivo('Última chance: faz a Marina rir!');
      await j.toque({ titulo: 'Faz a Marina rir!', botao: 'Careta!', acaoEla: 'brava', acaoEle: 'danca', dificuldade: 1.4 });
      await j.cena(3, { ela: 'rindo', ele: 'comemora', particula: 'coracao' });
      await conversa(j, [
        ['ele', 'Riu! E olha lá: o sol ainda tá no céu. Eu cheguei NA HORA!'],
        ['ela', 'Chegou. O pôr do sol é às seis, Gabriel.'],
        ['ele', 'Tu falou quatro!'],
        ['ela', 'Eu falo quatro pra tu chegar às seis.'],
        ['ele', 'Então tu nem tava brava?!'],
        ['ela', ['Tava. Mas o brigadeiro ajudou.', 'Tava. Mas a flor ajudou.', 'Tava. Mas o vale-carbonara ajudou.'][presente]],
      ]);
      await conversa(j, [
        ['ele', 'Chegou mensagem: "Domingo, na praça. Gabriel, NÃO ATRASA. A Família."'],
        ['ela', 'Eles te conhecem, Gabriel. Muito bem.'],
        ['ele', 'Fala duas horas, sabe o nome do Bolt, sabe que eu atraso... Ai, não.'],
        ['ela', 'Domingo a gente descobre. E tu vai chegar cedo.'],
        ['ele', 'Prometo! Que horas tu quer que eu te busque?'],
        ['ela', 'Pra ti? Ontem.'],
      ]);
      await j.veiculo('carro');
    },
  },
  {
    id: 'familia', titulo: 'A reunião da Família', resumo: 'Domingo, na praça. Quem é A Família, afinal?', hora: 'dia', inicio: 'praca',
    async rodar(j) {
      for (const [nome, x, z] of [['Policial', 31, 27.5], ['Lucas', 34, 26.5], ['Leandro', 37, 26], [NOME_MAE_MARINA, 40, 25.8], ['Mãe do Gabriel', 43, 26],  ['Guilherme', 46.5, 26.8]]) j.npc(nome, { x, z, h: 0 });
      await j.entrarNoCarro();
      j.objetivo('Vai na reunião misteriosa, na Praça do Bolt');
      await chega(j, 'praca', [
        ['ele', 'É hoje, Marina. Cara a cara com A Família. Fica atrás de mim.'],
        ['ela', 'Gabriel, tu é que tá atrás de mim.'],
      ]);
      await parar(j, 'Para o carro na praça');
      await j.fade(() => j.posiciona(40, 31.5, Math.PI)); // de frente pra família
      await conversa(j, [
        ['Mãe do Gabriel', 'CHEGARAM! E quase na hora! Gente, eles chegaram!'],
        ['ele', 'MÃE?! Tu é A Família?!'],
        ['Mãe do Gabriel', 'A família, ué! A tua, a dela, todo mundo! Eu assinei os recados assim.'],
        ['ela', 'Os brigadeiros, as nove lasanhas, o tucumã, a senha no grupo...'],
        ['Mãe do Gabriel', 'Tudo pra reunião! E mandei o convite por aquele guarda tão gentil.'],
        ['Policial', 'Eu tentei entregar duas vezes. Eles correm muito, senhora.'],
        ['ele', 'O papel era um CONVITE?'],
        ['Policial', 'Era. Agora tem uma multa também, por fugir de convite.'],
        ['Lucas', 'Regra que eu inventei agora: cada um pede uma coisa e vocês resolvem!'],
        ['Lucas', 'Eu quero um salto de carro bem alto. Eu narro daqui!'],
        ['Leandro', 'Eu só quero ver o Gabriel chegar na hora. Uma vez. E trazendo gelo.'],
        ['ele', 'Sim, senhor, seu Leandro! Digo... quanto tempo eu tenho?'],
        ['Leandro', 'Um minuto. Já começou.'],
      ]);
      await j.entrarNoCarro();
      j.objetivo('Busca o gelo do Leandro no açaí. Um minuto!');
      j.cronometro(60);
      await durante(j, j.irAte('acai', { deCarro: true }), [
        [['ele', 'Corre, Marina! É a minha honra de genro!'], ['ela', 'Tu tá tremendo mais que o gelo vai tremer.']],
        [['bolt', 'Au. (Tradução: eu cheguei na hora a vida toda. Nunca me aplaudiram.)'], ['ela', 'Eu aplaudo depois, Bolt!']],
      ]);
      j.objetivo('Gelo no colo do Gabriel! Volta pra praça!');
      await j.irAte('praca', { deCarro: true });
      j.cronometro(0);
      await parar(j, 'Para e entrega o gelo');
      await conversa(j, [
        ['Leandro', 'Na hora. O Gabriel chegou na hora. Alguém filmou?'],
        ['ele', 'O senhor pode assinar um papel dizendo isso?'],
        ['Lucas', 'E eu quero a cadeira boa. Sou o irmão mais velho, tá na lei.'],
        ['bolt', 'Au. (Tradução: a cadeira boa é minha. O mais velho aqui sou eu.)'],
        ['Lucas', 'Faz as contas em idade de cachorro... Tá certo. Perdi.'],
        ['ela', 'E tu, Guilherme? Meu irmão não vai pedir nada?'],
        ['Guilherme', 'O controle do filme. Sumiu. São três.'],
      ]);
      j.objetivo('Acha os três controles do Guilherme');
      await durante(j, j.coletar([{ x: 80, z: 8 }, { x: 44, z: -40 }, { x: 0, z: 6 }], { nome: 'Controles', tipo: 'controle', deCarro: true, tempo: 62 }), [
        [['ela', 'Quem perde TRÊS controles na rua?'], ['ele', 'Ninguém perguntou. Ele falou "são três" e eu tive medo de insistir.']],
        [['ele', 'Tua família é doida, Marina.'], ['ela', 'Minha? A chefe da organização secreta é a TUA mãe!']],
      ]);
      j.objetivo('Agora o pedido do Lucas: um salto na rampa!');
      await durante(j, j.saltar(1, { tempo: 90 }), [
        [['ele', 'O Lucas tá com um chinelo na mão, fingindo que é microfone.'], ['ela', 'Então capricha no grito, que ele tá narrando.']],
      ]);
      j.objetivo('Volta pra praça');
      await durante(j, j.irAte('praca', { deCarro: true }), [
        [['ele', 'Eu gritei bonito?'], ['ela', 'Gritou fininho. O Lucas vai amar.']],
      ]);
      await parar(j, 'Para o carro na praça');
      await j.fade(() => j.posiciona(40, 31.5, Math.PI)); // de frente pra família
      await conversa(j, [
        ['Lucas', 'E ELA VOA, SENHORAS E SENHORES! Com o meu irmãozinho apitando na carona!'],
        ['ele', 'Aquilo foi um grito de guerra, Lucas!'],
        ['ela', 'Falando em guerra: o meu pedido é revanche de cócegas. Agora.'],
        ['ele', 'Na frente de todo mundo? Hoje eu juro: tu NÃO ganha. Eu não vou deixar!'],
      ]);
      const lado = await pergunta(j, 'Guerra de cócegas, na frente da família toda. Quem tu quer ser?', [
        ['Marina', [['ela', 'Tu já tá rindo, Gabriel. E eu tô a dois metros.'], ['ele', 'É aquecimento!']]],
        ['Gabriel', [['ele', 'Golpe secreto de jiu-jítsu: o Tamanduá Invertido do Rio Negro!'], ['ela', 'Isso existe?'], ['ele', 'Tu vai ver. Eu também.']]],
      ]);
      j.objetivo('Guerra de cócegas!');
      await j.toque(lado === 0
        ? { titulo: 'Marina: ataque na costela!', botao: 'Cócega!', acaoEla: 'cocega', acaoEle: 'rindo', dificuldade: 1.4 }
        : { titulo: 'Gabriel: Tamanduá Invertido!', botao: 'Não deixa ela ganhar!', acaoEla: 'rindo', acaoEle: 'cocega', dificuldade: 1.4 });
      await conversa(j, lado === 0
        ? [['ela', 'Ganhei! Ele tá no chão!'], ['ele', 'Eu DEITEI! De propósito! Hahaha! É estratégia de faixa branca!']]
        : [['ele', 'Ganhei! Eu falei que não dei... hahaha... que não deixava!'], ['ela', 'Tu tá rindo mais que eu, e quem levou cócega fui eu!']]);
      await conversa(j, [
        ['bolt', 'Au. (Tradução: chega. Vou sentar em cima do Gabriel.)'],
        ['ele', 'Fui imobilizado pelo cachorro! Isso vale ponto?'],
        ['Guilherme', 'Empate. Mas foi bonito. Cuida bem dela.'],
        ['Mãe do Gabriel', 'O GUILHERME FEZ UM DISCURSO! Eu vou ligar pra todo mundo!'],
        ['ela', 'Todo mundo já tá aqui.'],
        ['Mãe do Gabriel', 'Então eu ligo pra vocês!'],
        [NOME_MAE_MARINA, 'Meu pedido agora: uma foto. Todo mundo olhando. Até o cachorro.'],
      ]);
      j.objetivo('Todo mundo na foto: segura o riso!');
      await j.toque({ titulo: 'Foto da família: segura o riso!', botao: 'Xiiis!', acaoEla: 'comemora', acaoEle: 'comemora', dificuldade: 1.2 });
      j.efeito('vitoria');
      await j.cena(4, { ela: 'comemora', ele: 'comemora', particula: 'confete' });
      await conversa(j, [
        [NOME_MAE_MARINA, 'Ficou linda! O Gabriel piscou, mas ficou linda.'],
        ['Leandro', 'Agora o motivo da reunião. Abre esse envelope, Marina.'],
        ['ela', 'São passagens... pra FORTALEZA!'],
        ['ele', 'A gente já foi! Ficou no hotel daquele parque aquático, lembra?'],
        ['ela', 'Lembro! Mas aqui tem nove passagens, Gabriel. NOVE.'],
        ['Mãe do Gabriel', 'Vai a família toda! Já avisei o hotel, o avião e o piloto!'],
        ['bolt', 'Au. (Tradução: eu vou na janela.)'],
        ['ele', 'Eu vou fazer a mala agora! Que horas é o voo?'],
        ['Leandro', 'Às três, Gabriel. Em ponto.'],
        ['ele', 'Três! Dessa vez eu não atraso!'],
        ['ela', 'Leandro... aqui tá escrito às cinco.'],
        ['Leandro', 'Eu sei. Fica só entre nós.'],
        ['ela', 'Pode deixar. Segredo da Família.'],
      ]);
    },
  },
];

export const CARTA = `Pitomba, Pipi, Marininha:

Eu te prometo carbonara, risoto e o meu ombro pra tu dormir no meio de todo filme.

Continuo decretando que tu não pode comer doce. Eu nem gosto de doce, é só pelo prazer de te ver me ignorar.

Pode ficar irritada do nada, que eu zoo, tu responde melhor e eu me rendo. Na cócega também.

O Bolt mandou dizer que te ama. Mentira, ele pediu comida e dormiu.

Quem te ama sou eu. Mesmo quando dá tudo errado, do teu lado é o meu lugar preferido.

Gabriel`;
