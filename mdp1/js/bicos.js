// Bicos: "crimes" bobos, curtos (40 a 90 s) e repetíveis no rolê livre. Só usa o objeto `j` de jogo.js.
// Cada bico tem 3 variações de fala. Nenhuma se repete antes de as outras duas saírem.
import { conversa, durante, cargaFragil, soltaCarga, parar } from './missoes.js';

const saiu = {};
/** Sorteia uma das variações sem repetir até acabarem. */
function sorteia(id, lista) {
  let resta = saiu[id]; if (!resta?.length) resta = saiu[id] = lista.map((_, i) => i);
  return lista[resta.splice(Math.floor(Math.random() * resta.length), 1)[0]];
}
/** n itens diferentes de uma lista. */
function alguns(lista, n) { const l = [...lista], r = []; while (r.length < n && l.length) r.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return r; }

export const BICOS = [
  {
    id: 'coxinha', titulo: 'Roubo de coxinha', resumo: 'A coxinha é tua, tá paga. O difícil é passar pela fila.', quem: 'ela',
    async rodar(j) {
      const v = sorteia('coxinha', [
        { ini: [['ele', 'Tua coxinha ficou pronta, mas a fila acha que é dela.'], ['ela', 'Tá paga, tá quente e tá me chamando. Me cobre.']],
          meio: [['ele', 'Eu distraio a fila! Alguém quer ouvir uma história?'], ['ela', 'Isso, Gabriel. Afasta todo mundo.']],
          fim: [['ela', 'Peguei. Crocante e em silêncio.'], ['ele', 'Ouvi o "croc" daqui, Marina.']] },
        { ini: [['ele', 'Sobrou UMA coxinha. E ela tá com o teu nome no papel.'], ['ela', 'Então isso é resgate, não é roubo.']],
          meio: [['bolt', 'Au. (Tradução: anda igual a mim. Devagar e com objetivo.)'], ['ela', 'Obrigada, professor Bolt.']],
          fim: [['ele', 'E a minha metade?'], ['ela', 'Que metade? Coxinha não tem metade, tem dona.']] },
        { ini: [['ela', 'Tá vendo aquela coxinha sozinha ali?'], ['ele', 'Marina, tem gente vigiando.'], ['ela', 'Então ela precisa de mim.']],
          meio: [['ele', 'Cuidado com o moço de braço cruzado!'], ['ela', 'Então para de apontar pra ele, Gabriel!']],
          fim: [['ela', 'Missão cumprida. Ninguém viu nada.'], ['bolt', 'Au. (Tradução: eu vi. Meu silêncio custa um recheio.)']] },
      ]);
      j.objetivo('Vai até o Açaí da esquina'); await j.irAte('acai');
      await conversa(j, v.ini); await j.sairDoCarro();
      j.objetivo('Pega a tua coxinha sem ninguém te ver');
      await durante(j, j.furtivo({ x: 146, z: 30.5 }, { guardas: [{ x: 137, z: 31, h: -Math.PI / 2, giro: .8 }, { x: 146, z: 48.5, h: -Math.PI / 2, giro: .8 }], item: 'massa', nome: 'Raivoso' }), [v.meio]);
      await conversa(j, v.fim);
    },
  },
  {
    id: 'contrabando', titulo: 'Contrabando gostoso', resumo: 'Três entregas de moto. O produto é secreto, o cheiro não.', quem: 'ele',
    async rodar(j) {
      const v = sorteia('contrabando', [
        { nome: 'Brigadeiros', tipo: 'brigadeiro', ini: [['ele', 'Carga nova: brigadeiro. Código secreto: "bolinha de estudo".'], ['ela', 'Então hoje eu vou estudar muito.']],
          meio: [['ela', 'Um deles me olhou, Gabriel.'], ['ele', 'Não faz contato visual com a mercadoria!']],
          fim: [['ele', 'Tudo entregue! Quer dizer... tá faltando um.'], ['ela', 'Taxa de garupa. Tá no contrato.']] },
        { nome: 'Tucumãs', tipo: 'tucuma', ini: [['ela', 'Tucumã de novo? Isso já é uma rede internacional.'], ['ele', 'Vai do nosso bairro até o outro lado do bairro.']],
          meio: [['bolt', 'Au. (Tradução: tô sentado em cima da prova.)'], ['ele', 'Boa, Bolt! Continua bem redondo!']],
          fim: [['ela', 'E o pagamento?'], ['ele', 'Dois x-caboquinhos e um "Deus te pague".'], ['ela', 'Melhor salário da cidade.']] },
        { nome: 'Encomendas da minha mãe', tipo: 'brigadeiro', ini: [['ele', 'Hoje a chefe da operação é a minha mãe.'], ['ela', 'Então a cidade toda já sabe da operação secreta.']],
          meio: [['ela', 'Um cliente já ligou agradecendo.'], ['ele', 'Mas a gente nem entregou ainda!'], ['ela', 'Tua mãe avisou.']],
          fim: [['ele', 'Entrega feita! Minha mãe mandou áudio de parabéns.'], ['ela', 'De quanto tempo?'], ['ele', 'Dezoito minutos.']] },
      ]);
      await conversa(j, v.ini); await j.veiculo('moto');
      j.objetivo('Entrega os três pacotes sem bater muito');
      cargaFragil(j, 7, 'O contrabando virou purê. Bem temperado, mas purê.');
      const pontos = alguns([{ x: 40, z: -40 }, { x: 80, z: 0 }, { x: 0, z: 20 }, { x: -40, z: 40 }, { x: 80, z: 60 }, { x: -20, z: -40 }], 3);
      await durante(j, j.coletar(pontos, { nome: v.nome, tipo: v.tipo, deCarro: true, tempo: 100 }), [v.meio]);
      soltaCarga(j); await conversa(j, v.fim);
    },
  },
  {
    id: 'corridamoto', titulo: 'Corrida de moto', resumo: 'O Lucas, irmão mais velho do Gabriel, jura que ninguém bate o tempo dele.', quem: 'ele',
    async rodar(j) {
      const v = sorteia('corridamoto', [
        { ini: [['ele', 'O Lucas disse que faz essa volta de olho fechado.'], ['ela', 'E tu faz de olho aberto e grita. Bora ver.']],
          meio: [['ele', 'Tô na frente! Tô na frente!'], ['ela', 'Tu tá correndo sozinho, Gabriel!']],
          fim: [['ele', 'Bati o tempo do Lucas!'], ['ela', 'Manda mensagem pra ele. Com foto. E coração, pra doer.']] },
        { ini: [['ela', 'Quem perder pro tempo do Lucas lava a louça.'], ['ele', 'Agora ficou perigoso de verdade.']],
          meio: [['bolt', 'Au! (Tradução: inclina, Gabriel! INCLINA!)'], ['ele', 'Até o Bolt virou técnico!']],
          fim: [['ela', 'Ganhou! O Lucas lava a louça.'], ['ele', 'Ele não sabia que tava apostando.'], ['ela', 'Melhor ainda.']] },
        { ini: [['ele', 'Hoje eu não me atraso: é corrida!'], ['ela', 'O único lugar do mundo em que tu tem pressa.']],
          meio: [['ela', 'Tá indo bem! Isso me assusta!'], ['ele', 'A mim também! Não me elogia que eu erro!']],
          fim: [['ele', 'Cheguei ANTES da hora, Marina. Anota.'], ['ela', 'Anotei, datei e vou emoldurar.']] },
      ]);
      await conversa(j, v.ini); await j.veiculo('moto');
      j.objetivo('Vai pra largada, na frente do cinema'); await j.irAte('cinema', { deCarro: true });
      j.objetivo('Valendo! Bate o tempo do Lucas!'); j.efeito('buzina'); j.cronometro(66);
      const volta = async () => { for (const p of [{ x: 0, z: 40 }, { x: 0, z: -40 }, { x: 80, z: -40 }, { x: 80, z: 40 }, { x: 0, z: 40 }]) await j.irAte(p, { deCarro: true, raio: 10 }); j.cronometro(0); };
      await durante(j, volta(), [v.meio]); await conversa(j, v.fim);
    },
  },
  {
    id: 'voltajetski', titulo: 'Volta de jet ski', resumo: 'Cinco boias, muita água na cara e um cachorro na proa.', quem: 'ela',
    async rodar(j) {
      const v = sorteia('voltajetski', [
        { ini: [['ela', 'Hoje quem pilota no rio sou eu. Segura aí, Gabriel.'], ['ele', 'Em quê?'], ['ela', 'Na esperança.']],
          meio: [['bolt', 'Au! (Tradução: mais espuma! MAIS ESPUMA!)'], ['ela', 'Tu ouviu o capitão!']],
          fim: [['ele', 'Tô mais molhado que o rio.'], ['ela', 'E cheiroso igual. Bora de novo?']] },
        { ini: [['ele', 'Dizem que o boto dessa área cobra pedágio.'], ['ela', 'Então paga tu, que eu tô pilotando.']],
          meio: [['ele', 'Tem alguém rindo atrás da gente!'], ['ela', 'É o boto. Ele viu o teu cabelo.']],
          fim: [['ela', 'Todas as boias! E o boto?'], ['ele', 'Deu nota dez e pediu bis.']] },
        { ini: [['bolt', 'Au. (Tradução: coletinho posto. O rio que se prepare.)'], ['ela', 'O Bolt mandou, tá mandado.']],
          meio: [['ela', 'Gabriel, tu tá abraçado no Bolt?'], ['ele', 'Ele tá com medo!'], ['bolt', 'Au. (Tradução: eu? Mentira.)']],
          fim: [['ele', 'Chão firme! Que saudade, chão!'], ['ela', 'Faz dois minutos, Gabriel.']] },
      ]);
      await conversa(j, v.ini); await j.veiculo('jetski');
      j.objetivo('Passa nas cinco boias antes do tempo acabar');
      await durante(j, j.coletar([{ x: -80, z: -220 }, { x: -120, z: -255 }, { x: -60, z: -275 }, { x: 0, z: -230 }, { x: -20, z: -175 }], { nome: 'Boias', deCarro: true, tempo: 60 }), [v.meio]);
      await conversa(j, v.fim); await j.veiculo('carro');
    },
  },
  {
    id: 'raivoso', titulo: 'Gente raivosa', resumo: 'Alguém ficou bravo por um motivo muito bobo. Corre.', quem: 'ela',
    async rodar(j) {
      const v = sorteia('raivoso', [
        { gritos: ['ERA A MINHA VAGA!', 'EU TAVA DE SETA!', 'EU SONHEI COM ESSA VAGA!'], ini: [['Raivoso', 'EI! Essa vaga era minha! Eu tava de seta!'], ['ela', 'Moço, a gente nem estacionou!'], ['ele', 'Ele não quer saber! Acelera!']],
          meio: [['ele', 'A rua tá cheia de vaga e ele quer a nossa!'], ['ela', 'Tem gente que se apega!']],
          fim: [['ela', 'Sumiu. Será que ele achou uma vaga?'], ['ele', 'Achou três. Tá escolhendo.']] },
        { gritos: ['VOLTA AQUI E PEDE BIS!', 'EU ENSAIEI UM MÊS!', 'AINDA TEM O REFRÃO!'], ini: [['Raivoso', 'Vocês riram da minha serenata! EU OUVI!'], ['ele', 'Eu ri de nervoso, moço! Tava linda!'], ['ela', 'Agora ele quer cantar de novo. CORRE!']],
          meio: [['ela', 'Ele tá cantando e perseguindo ao mesmo tempo!'], ['ele', 'E tá afinado! Isso é que assusta!']],
          fim: [['ele', 'O refrão ficou na minha cabeça.'], ['ela', 'Na minha também. Poxa, era bom.']] },
        { gritos: ['QUEM PÔS KETCHUP?!', 'ISSO NÃO SE FAZ!', 'RESPEITA O TACACÁ!'], ini: [['ele', 'Eu só perguntei se tacacá vai bem com ketchup...'], ['Raivoso', 'O QUÊ?! REPETE!'], ['ela', 'NÃO repete, Gabriel! Segura!']],
          meio: [['ela', 'Pede desculpa pro moço!'], ['ele', 'DESCULPA! E COM MAIONESE?'], ['ela', 'GABRIEL!']],
          fim: [['ela', 'Tu tá proibido de falar de comida na rua.'], ['ele', 'Justo. Muito justo.']] },
      ]);
      await j.entrarNoCarro(); await conversa(j, v.ini);
      j.objetivo('Foge do raivoso até ele cansar!');
      await durante(j, j.fugir(2, { tipo: 'raivoso', vel: 13.5, segundos: 6, gritos: v.gritos }), [v.meio]);
      await conversa(j, v.fim);
    },
  },
  {
    id: 'saltos', titulo: 'Westie voador', resumo: 'Três saltos em rampa. O Bolt dá a nota.', quem: 'ela',
    async rodar(j) {
      const v = sorteia('saltos', [
        { ini: [['bolt', 'Au. (Tradução: hoje eu sou jurado de voo. Me impressionem.)'], ['ela', 'Tu pediu, Bolt.']],
          meio: [['ele', 'E se a gente só desse uma volta tranquila?'], ['ela', 'Vai ser tranquilo. No ar não tem trânsito.']],
          fim: [['bolt', 'Au! (Tradução: dez! Dez! E o Gabriel, dois, pelo grito.)'], ['ele', 'Foi um grito técnico!']] },
        { ini: [['ela', 'Fecha a janela, que a gente vai decolar.'], ['ele', 'Eu nem trouxe cartão de embarque!']],
          meio: [['ele', 'Senhores passageiros, aqui é o copiloto. SOCORRO.'], ['ela', 'O copiloto tá demitido.']],
          fim: [['ela', 'Obrigada por voar com a Pitomba.'], ['ele', 'Perderam a minha bagagem. E a minha calma.']] },
        { ini: [['ele', 'Aposto que tu não acerta três saltos.'], ['ela', 'O que tu apostou?'], ['ele', '...Agora que eu vi tua cara, nada.']],
          meio: [['ela', 'Um pra mim, um pro Bolt e um pra te ver gritar.'], ['ele', 'Dá pra trocar o meu por um suco?']],
          fim: [['ela', 'Três de três. Paga.'], ['ele', 'Eu não apostei nada!'], ['ela', 'Então paga em abraço.']] },
      ]);
      await j.entrarNoCarro(); await conversa(j, v.ini);
      j.objetivo('Faz 3 saltos em rampa'); await durante(j, j.saltar(3, { tempo: 150 }), [v.meio]); await conversa(j, v.fim);
    },
  },
  {
    id: 'driftrole', titulo: 'Aula de drift', resumo: 'Derrapa bonito. O Gabriel segura no que der.', quem: 'ela',
    async rodar(j) {
      const v = sorteia('driftrole', [
        { ini: [['ele', 'Faz uma curva normal, só pra variar.'], ['ela', 'Curva normal eu já sei fazer. Hoje é aula avançada.']],
          meio: [['ele', 'Tô vendo a rua pela janela do LADO!'], ['ela', 'É a vista panorâmica!']],
          fim: [['ela', 'E aí, aprovada?'], ['ele', 'Aprovada. Agora alguém solta a minha mão do banco.']] },
        { ini: [['ela', 'Tá vendo essa rua limpinha?'], ['ele', 'Tô.'], ['ela', 'Dá tchau.']],
          meio: [['bolt', 'Au! (Tradução: tô escorregando pro outro lado! De novo!)'], ['ela', 'Aproveita o passeio, Bolt!']],
          fim: [['ele', 'Tu escreveu teu nome no asfalto.'], ['ela', 'Só o P. Faltou rua pro resto.']] },
        { ini: [['ele', 'No videogame eu faço drift de olho fechado.'], ['ela', 'E bate em tudo. Observa.']],
          meio: [['ele', 'Como tu fez isso? Qual é o botão?!'], ['ela', 'O botão é talento, Gabriel!']],
          fim: [['ele', 'Tá, tu é melhor que eu. Mas só na vida real.'], ['ela', 'É a que vale.']] },
      ]);
      await j.entrarNoCarro(); await conversa(j, v.ini);
      j.objetivo('Faz drift até encher a barra'); await durante(j, j.drift(500, { tempo: 85 }), [v.meio]); await conversa(j, v.fim);
    },
  },
  {
    id: 'ossorole', titulo: 'Resgate do osso', resumo: 'O primo pegou "emprestado" de novo.', quem: 'ela',
    async rodar(j) {
      const v = sorteia('ossorole', [
        { gritos: ['Au! (Tradução: é empréstimo sem data!)', 'Au au! (Tradução: corre, vovô!)'], ini: [['bolt', 'AU! (Tradução: o primo! O osso! De novo!)'], ['ela', 'Tu emprestou outra vez, Bolt?'], ['bolt', 'Au. (Tradução: isso não vem ao caso. PEGA ELE!)']],
          meio: [['ele', 'Ele botou óculos escuros! Tá se achando!'], ['ela', 'Tá nada. Tá com pressa.']],
          fim: [['ela', 'Osso recuperado. Esconde melhor, Bolt.'], ['bolt', 'Au. (Tradução: já escondi. Já esqueci onde.)']] },
        { gritos: ['Au! (Tradução: provem que é dele!)', 'Au! (Tradução: tá sem etiqueta!)'], ini: [['ele', 'O primo do Bolt deixou recado: "Valeu pelo osso, bobão fofo."'], ['bolt', 'Au. (Tradução: fofo eu aceito.)'], ['ela', 'O resto ele vai retirar. Bora!']],
          meio: [['bolt', 'Au! (Tradução: tem a minha mordida no canto! É prova!)'], ['ela', 'O doutor Bolt apresentou o caso!']],
          fim: [['ele', 'Caso encerrado. O osso volta pro dono.'], ['bolt', 'Au. (Tradução: tá com gosto de primo.)']] },
        { gritos: ['Au! (Tradução: eu devolvo na terça!)', 'Au! (Tradução: qual terça eu não digo!)'], ini: [['bolt', 'Au. (Tradução: sumiu o osso. Não quero apontar patas.)'], ['ela', 'Tu tá apontando a pata pro teu primo, Bolt.'], ['ele', 'E ele tá fugindo!']],
          meio: [['ela', 'Como é que um cachorro faz curva tão bem?'], ['ele', 'Quatro patas, Marina. É tração nas quatro.']],
          fim: [['ela', 'Pronto. Da próxima vocês dividem.'], ['bolt', 'Au. (Tradução: claro. Eu fico com o osso, ele com a lembrança.)']] },
      ]);
      await j.entrarNoCarro(); await conversa(j, v.ini);
      j.objetivo('Alcança o Primo do Bolt!');
      await durante(j, j.alcancar({ nome: 'Primo do Bolt', tipo: 'hatch', cor: '#f2c230', vel: 12, tempo: 110, gritos: v.gritos }), [v.meio]);
      await parar(j, 'Peguei! Para o carro'); j.particula('coracao', 20); await conversa(j, v.fim);
    },
  },
];
