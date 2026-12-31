// MDP 2, missão 4: "Carona do Lucas". O Gabriel. A noite inteira fugindo: a cidade, a ponte no poeirão, a carreta da Lívia, a pista de pouso e o cargueiro já andando.
// História em mdp2/historia_v11_proposta. É aqui que eles param de fugir e que a primeira peça do inibidor gruda no fragmento dele.
import { PONTE, PATIO, PISTA, PORAO } from './lugares4.js';
const PI = Math.PI, em = b => (x, z, h = 0) => ({ x: b.x + x, z: b.z + z, h }), B = em(PONTE), P = em(PATIO), A = em(PISTA), D = em(PORAO), RUA = { x: -103, z: 40, h: -PI / 2 - .5 };
const VIC = 'Victor (no rádio)', LIV = 'Lívia (no rádio)';
const ROTA = [[-100, 40], [-160, 40], [-160, 120], [0, 120], [0, -40], [-80, -40], [-80, -120], [80, -120], [80, -40], [160, -40], [160, -118]];

export const MISSOES = [{
  id: 'carona', titulo: 'Carona do Lucas', resumo: 'Polícia, moto, vendaval e uma carreta que rouba o tempo. O irmão do Gabriel só veio buscar vocês.',
  abertura: { texto: 'É quase quatro da manhã. A Marina perdeu pra Verena, mas copiou a tabela da CLARÃO: cada região do Brasil tem uma estação roubando o clima. O Lucas, irmão do Gabriel, veio buscar vocês de carro.', passos: [['Quem é tu', 'O Gabriel. Às vezes tu corre na frente, às vezes tu dirige.'], ['O que fazer', 'Fugir da polícia, derrubar a carreta que é a estação móvel e entrar no avião da CLARÃO.'], ['Como', 'Poder ligado pra correr. Quando entrar um comando novo, o jogo para e te explica.']] }, hora: 'noite', inicio: 'shopping', quem: 'ele',
  roupa: { ele: { roupa: 'jaqueta', corRoupa: '#1f4a9c' }, ela: { roupa: 'jaquetao', corRoupa: '#1f4a9c' } },
  partes: ['Rua', 'Escolta', 'Vendaval', 'Contramão', 'Carreta', 'Estação', 'Pista', 'Rampa', 'Porão', 'Voo'], fim: 'A primeira estação caiu. Uma peça dela grudou no fragmento do Gabriel, e ninguém sabe por quê. Agora são os dois, o Bolt, um avião roubado e o Brasil inteiro pela frente.',
  async rodar(j) {
    // ---------- a carona ----------
    j.clima({ racha: .62, tempestade: .72, apagao: 0 }); j.vira('ele'); j.forcaLenta(.36); j.musica('suspense'); j.naRua(); j.adianta(['suspense', 'cacada', 'furia', 'vilao', 'tensa', 'heroi', 'final']);
    j.sozinho(true); j.poe('ele', { x: RUA.x + 1.9, z: RUA.z + 1.1, h: 0 }); j.embarca({ x: RUA.x, z: RUA.z, h: -PI / 2 });
    j.plano('frente', { d: 7, d1: 5.6, h: PI - .6, h1: PI - .35, dura: 6 }); j.efeito('buzina'); await j.esperar(1.4);
    await j.falar('Lucas', 'ENTRA! Gabriel, o que é que tu tá esperando? Convite?');
    j.plano('ele', { ele: 'serio' }); await j.falar('ele', 'Lucas, por que tem uma mala aberta no banco de trás?');
    j.plano('volante'); await j.falar('Lucas', 'Roupa. Tu saiu pra jantar ontem de camisa social e virou notícia nacional. Alguém tinha que pensar em meia.');
    j.plano('banco'); await j.falar('ela', 'A jaqueta azul é minha.');
    j.plano('ele', { ele: null }); await j.falar('ele', 'Essa jaqueta é MINHA. As duas são minhas.');
    j.plano('banco', { ela: 'rindo' }); await j.falar('ela', 'Eram.'); j.plano('volante', { ela: null }); await j.falar('Lucas', 'Cinco anos e tu ainda discute, Gabriel?');
    j.plano('banco', { d: 2.2 }); await j.falar('ela', 'Escuta os dois. Eu copiei a tabela do escritório. Não é só Manaus.');
    j.plano('parabrisa'); await j.falar('ela', 'Cada região tem uma estação. Cada uma puxa o tempo de lá e manda pra máquina grande. Chuva do Nordeste, frio do Sul, vento do Centro-Oeste.');
    j.plano('ele', { ele: 'serio' }); await j.falar('ele', 'E a daqui tu já explodiu.');
    j.plano('banco'); await j.falar('ela', 'Por isso eles mandaram outra. Tá escrito aqui: "Estação móvel. Carreta. Ponte, quatro da manhã."');
    j.plano('volante'); await j.falar('Lucas', 'São três e quarenta.'); await j.falar('Lucas', 'E quem mandou a carreta sabe o meu nome? Só pra eu saber quanto medo eu tenho que ter.');
    j.plano('banco'); await j.falar('ela', 'Tem outra coisa. Um avião da CLARÃO sai da pista do outro lado do rio às cinco. Destino: a estação do Nordeste.');
    j.plano('ele', { ele: null, d: 1.6 }); await j.falar('ele', 'Marina. Tu tá me olhando com aquela cara.'); j.plano('banco', { d: 2 }); await j.falar('ela', 'Que cara?'); j.plano('ele'); await j.falar('ele', 'A cara de "a gente vai roubar um avião".');
    j.plano('parabrisa', { ela: 'serio' });
    const esc = await j.escolha('A polícia vem de um lado, o avião sai do outro.', ['A gente foge primeiro, pensa depois', 'Bora roubar um avião', 'Lucas, tu decide']); j.plano('parabrisa', { ela: null });
    if (esc === 0) { await j.falar('ela', 'A gente tá fugindo faz dois dias, Gabriel. E ele continua ligando a máquina toda manhã.'); await j.falar('ele', '...Tá. Mas eu dirijo o avião.'); }
    else if (esc === 1) { await j.falar('ele', 'Eu sempre quis falar isso. BORA ROUBAR UM AVIÃO.'); await j.falar('Lucas', 'Eu devia ter ficado em casa vendo o jogo.'); }
    else { await j.falar('Lucas', 'Eu decido ir embora desse shopping. O resto é com vocês.'); await j.falar('ela', 'Isso foi um sim.'); }
    j.plano('volante'); await j.falar('Lucas', 'Um problema: esse carro não passa de sessenta com três pessoas, um cachorro e a minha bateria.');
    j.plano('ele', { ele: 'brava' }); await j.falar('ele', 'Então eu vou a pé.'); j.aura('ele', .5, 1); j.efeito('eletrico'); j.plano('volante', { d: 2 }); await j.falar('Lucas', 'Vai a... como assim A PÉ?'); j.aura('ele', 0); j.efeito('ronco');

    // ---------- 1. a escolta ----------
    j.musica('cacada'); j.solta();
    await j.cartao({ quem: 'ele', titulo: 'Abre caminho pro Lucas', texto: 'O carro vem atrás de ti. Quem tem que chegar inteiro é ele, com a Marina dentro.', passos: [['1. Poder', 'Tu já tá mais rápido que ontem. Liga e corre na frente do carro.'], ['2. Atropela', 'Moto e caixote: na velocidade, tu passa por cima e eles voam.'], ['3. Não some', 'Se tu for longe demais, eles pegam o carro sozinho.']], botao: 'Entendi' });
    await j.cartao({ quem: 'ele', titulo: 'Agora tu bate', texto: 'Chega de só correr. Tem um botão novo na tela, e ele funciona junto com a velocidade.', passos: [['Toca em Soco', 'De perto, três seguidos derrubam qualquer um.'], ['Poder + Soco', 'Com a velocidade ligada tu arranca até o cara e um só já joga longe.'], ['Moto também', 'Mira na moto e soca: o piloto voa.']], botao: 'Bora' });
    await j.escolta({ rota: ROTA, barreiras: [92, 205, 330, 470, 610, 745, 890], vmax: 20, inicio: { x: -112, z: 41, h: -PI / 2 }, objetivo: 'Corre na frente e protege o carro do Lucas da polícia até a ponte', abriu: n => { if (n === 1) j.grita('Lucas', 'Tu ATRAVESSOU aquilo?!'); if (n === 4) j.grita('ela', 'Lindo! Mais um!'); }, falas: [
      ['Lucas', 'Mano, tu tá mais rápido que o meu carro!'], ['ele', 'Teu carro sempre foi ruim!'], ['Lucas', 'Eu paguei quarenta e oito parcelas nele!'], ['ela', 'Dá pra vocês brigarem DEPOIS?'], [VIC, 'Um carro amarelo de capota aberta. É assim que vocês fogem?'], ['Lucas', 'Quem é esse no meu rádio?'], ['ele', 'O corno que quebrou o céu.'], ['Lucas', 'A mãe vai adorar saber disso tudo.'], ['ela', 'A ponte! Tô vendo a ponte!'],
    ] });

    // ---------- a ponte ----------
    await j.fade(() => { j.emLugar('ponte', { luz: 12 }); j.clima({ racha: .55, tempestade: .15 }); j.sozinho(false); j.volante(B(0, -8)); j.vento({ poeira: .35, k: .4, vx: 6, vz: -8 }); }); j.musica('suspense'); j.cruzeiro(9);
    j.plano('parabrisa', { eles: null, dura: 8 }); await j.falar('ele', 'Chega pra lá, Lucas. Eu dirijo.'); j.plano('atras'); await j.falar('Lucas', 'Tu tirou a carteira FAZ DUAS SEMANAS.');
    j.plano('banco', { ela: 'serio' }); await j.falar('ela', 'Gente. Cadê o outro lado da ponte?');
    j.plano('frente', { h: .1, h1: -.05, d: 9, dura: 5 }); j.vento({ poeira: .8, k: .9, vx: 18 }); j.efeito('vento'); await j.esperar(2.2); await j.falar('ele', 'Isso é... areia? Em cima do Rio Negro?');
    j.plano('parabrisa', { eles: 'serio' }); j.efeito('radio'); await j.falar(LIV, 'Bom dia, Manaus. Aqui quem fala é o Centro-Oeste.');
    await j.falar(LIV, 'Eu trouxe um pouquinho de casa. Setembro no cerrado: vento, poeira e nenhuma gota.');
    j.plano('volante', { ele: 'brava' }); await j.falar('ele', 'Moça, tu tá na contramão da minha noite.'); j.plano('banco'); await j.falar('ela', 'É a dona do vento. Na tabela tá "Vento, Centro-Oeste, pago duas vezes".');
    j.plano('parabrisa'); await j.falar(LIV, 'Lívia. Fui piloto até o patrocinador achar outra mais nova. O Victor me deu um carro, uma equipe e um vendaval. O que foi que tu me deu?');
    j.plano('volante', { ele: null }); await j.falar('ele', '...Bom dia?'); j.plano('atras'); await j.falar('Lucas', 'GABRIEL, O VENTO TÁ EMPURRANDO O CARRO!');

    // ---------- 2. o vendaval ----------
    j.cruzeiro(0); j.musica('furia'); j.solta();
    await j.cartao({ quem: 'ele', titulo: 'Segura o volante', texto: 'O vento bate de lado e quer te jogar na mureta. Atrás vem um paredão de poeira.', passos: [['1. O vento avisa', 'A areia vira e a tela diz pra que lado puxar. Puxa antes da pancada.'], ['2. Carro parado', 'Tem gente largada na pista. Só dá pra ver pelo teu farol.'], ['3. Pé embaixo', 'Se o paredão te alcançar, o carro vai se acabando.']], botao: 'Segura!' });
    j.volante({ ...B(0, 20), vel: 12 });
    await j.ponte({ metros: 1500, vmax: 23, vento: true, poeira: .78, objetivo: 'Dirige pela ponte no meio do vendaval, até o outro lado', falas: [
      ['Lucas', 'A capota não fecha! Emperrou em dois mil e vinte!'], ['ela', 'Tem areia no meu dente, Gabriel.'], ['Lucas', 'Nesse ritmo a gente chega em Brasília!'], [LIV, 'Olha só, o menino sabe segurar um volante.'], ['ele', 'Eu faço baliza de primeira, tá?'], ['ela', 'Mentira.'], ['Lucas', 'Mentira.'], ['bolt', 'Au. (Tradução: mentira.)'],
    ] });
    j.cruzeiro(14); j.musica('suspense'); j.vento({ poeira: .3, k: .4, vx: 3 }); j.plano('parabrisa', { eles: null, dura: 7 }); await j.falar('ela', 'Passou. A poeira tá abrindo.'); j.plano('atras'); await j.falar('Lucas', 'Eu vi a vó. Eu juro que eu vi a vó acenando.');
    j.plano('volante', { ele: 'serio' }); await j.falar('ele', 'Tem uma fila de caminhão da CLARÃO fechando a nossa pista lá na frente.'); j.plano('banco'); await j.falar('ela', 'E do outro lado?'); j.plano('volante', { ele: null }); await j.falar('ele', 'Do outro lado tá livre.');
    j.plano('atras', { d: 2.6 }); await j.falar('Lucas', 'Do outro lado é a CONTRAMÃO.'); j.plano('volante'); await j.falar('ele', 'Eu conheço um atalho.'); j.plano('atras', { d: 2.2 }); await j.falar('Lucas', 'NÃO.'); j.plano('banco'); await j.falar('ela', 'O último atalho dele quebrou o céu.'); j.plano('volante', { ele: 'rindo' }); await j.falar('ele', 'Então esse não tem como ser pior!');

    // ---------- 3. a contramão ----------
    await j.fade(() => { j.emLugar('ponte', { luz: 12 }); j.volante({ ...B(1.7, 10), vel: 16 }); j.clima({ racha: .6, tempestade: .3 }); }); j.solta(); j.musica('cacada'); j.efeito('buzina');
    await j.ponte({ metros: 1750, vmax: 27, contra: true, gelo: true, motos: true, poeira: .22, objetivo: 'Tu tá na CONTRAMÃO da ponte! Desvia dos faróis e do gelo', derrubou: () => j.grita('Lucas', 'ISSO! Esse foi pro acostamento!'), falas: [
      ['Lucas', 'TODO MUNDO TÁ VINDO NA NOSSA DIREÇÃO!'], ['ele', 'É porque eles tão errados!'], ['ela', 'GRANIZO! Olha as marcas no chão!'], [LIV, 'Contramão? Tá, essa eu respeito.'], ['Lucas', 'Eu vou vomitar na bateria!'], ['ela', 'Esquerda! Direita! ESQUERDA!'], ['ele', 'Qual esquerda?!'], ['ela', 'A SAÍDA! É ali! Vira!'],
    ] });

    // ---------- a carreta ----------
    await j.fade(() => { j.emLugar('patio', { luz: 13 }); j.desembarca(); j.clima({ racha: .6, tempestade: .1 }); j.carreta(P(0, 0)); j.vento({ poeira: .18, k: .35, vx: 5, vz: 2 }); j.sozinho(false); j.fixos(true); j.poe('ele', P(13, -9, -PI / 2 - .5)); j.poe('ela', P(14.1, -10.2, -PI / 2 - .5)); j.poe('bolt', P(15.4, -9.6, -1)); j.npc('Lucas', { ...P(15.6, -11.8, -PI / 2 - .4), fixo: 1 }); }); j.musica('vilao');
    j.plano('ponto', { em: v => v.set(PATIO.x + 3, 2.2, PATIO.z - 2), h: -PI / 2 - .9, h1: -PI / 2 - .6, v: .10, d: 14, d1: 11, dura: 6 }); await j.esperar(2.4);
    j.plano('ela', { ela: 'serio' }); await j.falar('ela', 'É ela. A estação. Olha os anéis: é igual à do Teatro, só que com rodas.');
    j.plano('npc', { nome: 'Lucas', d: 2 }); await j.falar('Lucas', 'Quem põe uma máquina de roubar CHUVA em cima de um caminhão?');
    j.npc('Lívia', { x: PATIO.x + .3, z: PATIO.z - 3.9, y: 3.62, h: PI / 2 + .4, fixo: 1 }); j.plano('npc', { nome: 'Lívia', d: 3.4, d1: 2.6, v: -.12 }); await j.falar('Lívia', 'Gente que não quer que vocês cheguem perto duas vezes do mesmo lugar.');
    j.plano('ele', { ele: 'serio' }); await j.falar('ele', 'Desce daí. A gente só quer desligar isso e pegar um avião.'); j.plano('npc', { nome: 'Lívia', d: 2.4 }); await j.falar('Lívia', 'O Victor falou que tu ia ser engraçado.');
    await j.falar('Lívia', 'Sabe o que acontece com piloto que perde patrocínio? Ninguém atende. Um dia tu é capa, no outro tu é a moça do telemarketing. Ele atendeu.');
    j.plano('ela', { ela: 'serio', d: 1.6 }); await j.falar('ela', 'Ele atende todo mundo que tá caindo. É assim que ele escolhe.'); j.plano('npc', { nome: 'Lívia', d: 2 }); await j.falar('Lívia', '...Cala a boca.');
    j.efeito('vento'); j.vento({ k: .9, vx: 22 }); j.treme(.6); j.plano('npc', { nome: 'Lívia', d: 3, v: -.16 }); await j.falar('Lívia', 'Tu corre, né, menino? Então vamos ver se corre CONTRA o vento.');
    j.plano('casal', { eles: null, d: 2.4 }); await j.falar('ela', 'Gabriel. O vento gira em volta dela, sempre pro mesmo lado. Se tu correr em volta mais rápido que ele...'); await j.falar('ele', '...o vento passa a ser MEU.'); await j.falar('ela', 'Eu ia dizer "a carreta tomba". Mas o teu ficou mais bonito.');

    // ---------- 4. o X1 ----------
    j.some('Lívia'); j.some('Lucas'); j.sozinho(true); j.musica('furia'); j.solta();
    await j.cartao({ quem: 'ele', titulo: 'Rouba o vento dela', texto: 'Corre em volta da carreta, sempre pro mesmo lado, até o redemoinho virar contra a Lívia. São três voltas de força.', passos: [['1. Poder e roda', 'Quanto mais tu gira sem parar, mais a barra enche.'], ['2. Faixa laranja', 'Ela mira onde tu VAI estar. Freia, abre ou pula fora.'], ['3. Ficou roxo?', 'A máquina vai puxar. DESLIGA o Poder antes, e liga de novo depois.']], botao: 'Vem, vento' });
    await j.redemoinho({ inicio: P(13, -9, PI), vmax: 19, poeira: .25, objetivo: 'Derruba a carreta, que é a estação móvel: corre EM VOLTA dela com o Poder', passou: n => { if (n === 1) { j.grita('Lívia', 'Ei! Esse vento é meu!'); } if (n === 2) { j.grita('ela', 'Tá balançando! Mais uma, Gabriel!'); } if (n === 3) { j.grita('ele', 'MADEEEEIRA!'); } }, roubou: () => j.aura('ele', 0) });

    // ---------- a peça ----------
    j.sozinho(false); j.fixos(true); j.musica('suspense'); j.carreta(P(0, 0), 1); j.vento({ poeira: .12, k: .12, vx: 2, vz: 1 }); j.poe('ele', P(8.4, -2.4, -PI / 2)); j.poe('ela', P(9.4, -3.6, -PI / 2)); j.poe('bolt', P(10.6, -2.4, -1)); j.npc('Lívia', { ...P(6.2, -4.6, PI / 2 - .3), fixo: 1 }); j.npc('Lucas', { ...P(11, -4.6, -PI / 2), fixo: 1 });
    j.plano('ponto', { em: v => v.set(PATIO.x + 5, 1.6, PATIO.z - 2), h: -PI / 2 - .7, h1: -PI / 2 - .45, v: .12, d: 12, d1: 9.5, dura: 6 }); await j.esperar(1.8);
    j.plano('npc', { nome: 'Lívia', d: 2.2 }); await j.falar('Lívia', 'Eu nunca capotei. Vinte e dois anos de pista. NUNCA capotei.'); j.plano('ele', { ele: null }); await j.falar('ele', 'Tecnicamente, quem capotou foi a carreta.');
    j.plano('npc', { nome: 'Lívia', d: 1.8 }); await j.falar('Lívia', 'Ele vai tirar o vento de mim. É isso que ele faz. Ele só TIRA.'); j.plano('ela', { ela: 'serio', d: 1.6 }); await j.falar('ela', 'Espera. Como assim, tira?');
    j.plano('npc', { nome: 'Lívia', d: 1.6, d1: 1.35 }); await j.falar('Lívia', 'Vocês acham que é a máquina? A máquina é só o cano. Quem rouba de verdade é ELE. Aquele homem esconde uma força que ninguém entende.');
    j.plano('casal', { eles: 'serio', d: 2.4 }); await j.falar('ele', 'Foi isso que eu senti no Teatro. Não foi a máquina. Foi ele.');
    const liv = await j.escolha('A Lívia tá sem carreta e sem vento.', ['Vem com a gente', 'Some daqui', 'Me dá a chave do avião']); j.plano('npc', { nome: 'Lívia', d: 1.8 }); if (liv === 0) { await j.falar('Lívia', 'Com vocês? Num conversível com um cachorro?'); await j.falar('Lívia', '...Me pergunta de novo outro dia.'); } else if (liv === 1) { await j.falar('Lívia', 'Eu sumo. Mas quem corre sempre volta pra pista, menino.'); } else { await j.falar('Lívia', 'Avião não tem CHAVE, seu animal.'); await j.falar('Lívia', '...A rampa de trás não fecha direito. Eu não te falei isso.'); }
    j.efeito('ronco'); j.clarao(true); await j.esperar(.12); j.some('Lívia'); j.clarao(false); j.plano('npc', { nome: 'Lucas', d: 2 }); await j.falar('Lucas', 'Ela sumiu no poeirão. Eu odeio essa gente de poder.');
    j.brilha(true); j.efeito('catraca'); j.treme(.5); j.plano('cacoEle', { ele: 'caco', d: 2.2, d1: 1.6 }); await j.falar('ele', 'Marina? O meu fragmento tá... vibrando.');
    j.efeito('metal'); j.efeito('tinido'); j.aura('ele', .5, 1.2); await j.esperar(.5); await j.falar('ele', 'Uma peça da antena voou e GRUDOU nele. Sozinha. Eu não fiz nada!');
    j.plano('ela', { ela: 'serio', d: 1.6 }); await j.falar('ela', 'Não puxa. Olha a ponta dela. Ela tá apontada pro lado contrário das outras.'); j.plano('casal', { d: 2.3 }); await j.falar('ele', 'E isso quer dizer o quê?'); await j.falar('ela', 'Não sei. Guarda. Coisa que o Victor não quer que solte, eu quero que fique com a gente.');
    j.aura('ele', 0); j.brilha(false); j.efeito('radio'); j.plano('ele', { ele: 'brava' }); await j.falar(VIC, 'Uma carreta. Parabéns, Gabriel. Eu tenho mais cinco.');
    j.plano('ele', { ele: 'brava', d: 1.5, d1: 1.25 }); await j.falar('ele', 'Então anota aí, Victor. Chega de fugir.'); j.musica('heroi'); await j.falar('ele', 'A gente vai desligar uma por uma. E a última vai ser a tua.');
    j.plano('ela', { ela: 'rindo', d: 1.7 }); await j.falar('ela', 'Tá. Essa foi boa.'); j.plano('npc', { nome: 'Lucas', d: 1.9 }); await j.falar('Lucas', 'Muito bonito. São quatro e cinquenta e dois. O avião sai às cinco.');

    // ---------- 5. a pista ----------
    await j.fade(() => { j.carreta(null); j.emLugar('pista', { luz: 14 }); j.clima({ racha: .5, tempestade: 0 }); j.hora('tarde'); j.ouro(.85); j.vento({ poeira: .06, k: .15, vx: 0, vz: -10 }); j.sozinho(true); j.poe('ele', A(0, 0, 0)); j.embarca(A(-9.5, -6, 0)); j.aviao(A(0, 150)); }); j.musica('cacada');
    j.plano('ponto', { em: v => v.set(PISTA.x + 2, 2.4, PISTA.z + 4), h: .12, h1: .02, v: .05, d: 7, d1: 6, fov: 52, olha: null, dura: 6 }); await j.esperar(1.6); await j.falar('ele', 'Tá amanhecendo. E o avião tá... andando.'); j.plano('banco', { ela: 'grito' }); await j.falar('ela', 'ELE TÁ DECOLANDO, GABRIEL!');
    j.plano('volante'); await j.falar('Lucas', 'Eu levo ela até a rampa. Tu chega lá primeiro e abre caminho.'); j.plano('ele', { ele: 'serio', d: 1.7 }); await j.falar('ele', 'Lucas. Se tu arranhar a minha mulher eu conto pra mãe do vaso.'); j.plano('volante', { d: 2 }); await j.falar('Lucas', 'TU PROMETEU que nunca ia falar do vaso.');
    j.solta(); await j.cartao({ quem: 'ele', titulo: 'Pega esse avião', texto: 'A pista acaba. Tu tem que chegar na rampa antes dele levantar.', passos: [['1. Pelo meio', 'As hélices sopram dos dois lados e te jogam pra trás.'], ['2. Pula', 'Eles vão jogar caixote em cima de ti. Pula ou desvia.'], ['3. A rampa', 'Colou na traseira? PULA pra dentro.']], botao: 'Corre!' });
    await j.decola({ inicio: A(0, 0, 0), vmax: 20, objetivo: 'O avião da CLARÃO vai decolar! Alcança ele e pula na rampa de trás', falas: [
      ['Lucas', 'Eu tô do teu lado! Meu velocímetro nem TEM esse número!'], ['ela', 'Caixote! CAIXOTE!'], ['Capanga', 'O maluco tá correndo atrás do AVIÃO!'], ['ele', 'Eu só queria ter jantado, porra!'], ['ela', 'Pelo meio! Sai do vento!'], ['Lucas', 'A pista tá acabando, Gabriel!'], ['ela', 'AGORA!'],
    ] });
    j.sozinho(false); j.poe('ele', { ...A(0, 300, PI) }); j.aviao(A(0, 297)); j.embarca(A(-2.4, 291, .1)); j.plano('parabrisa', { ela: 'grito', d: 3.4 }); await j.falar('Lucas', 'É AGORA! PULA, MARINA!'); j.plano('banco', { d: 2 }); await j.falar('ela', 'O Bolt primeiro!'); await j.falar('bolt', 'Au! (Tradução: licença.)');
    j.efeito('turbo'); j.solta(); await j.toque({ titulo: 'Segura a mão da Marina!', botao: 'PUXA!', acaoEle: 'grito', dificuldade: 1.2 });
    j.efeito('tinido'); j.treme(.8);

    // ---------- 6. o porão ----------
    await j.fade(() => { j.desembarca(); j.aviao(null); j.ouro(0); j.hora('noite'); j.emLugar('porao', { luz: 11 }); j.vento({ poeira: 0, k: 0 }); j.sozinho(false); j.fixos(true); j.poe('ele', D(-.5, -9, 0)); j.poe('ela', D(.6, -9.6, 0)); j.poe('bolt', D(1.8, -9.4, 0)); j.olha('ele', 'ela'); j.olha('ela', 'ele'); }); j.musica('tensa');
    j.plano('casal', { eles: null, d: 2.5 }); await j.falar('ela', 'Eu. Pulei. Num avião.'); await j.falar('ele', 'Tu pulou LINDO.'); await j.falar('ela', 'Eu perdi um tênis, Gabriel.');
    j.plano('ele', { ele: 'serio' }); await j.falar('Lucas (no celular)', 'VOCÊS TÃO VIVOS? Eu freei a dois metros da cerca! DOIS METROS!'); await j.falar('ele', 'Tamo vivo. Vai pra casa, Lucas. Fica com a mãe.');
    await j.falar('Lucas (no celular)', 'Vou falar pra ela que tu tá num hotel.'); await j.falar('ele', 'E Lucas... valeu, mano.'); await j.falar('Lucas (no celular)', 'Quarenta e oito parcelas, Gabriel. QUARENTA E OITO.');
    j.npc('Capanga', { ...D(0, 9, PI), fixo: 1 }); j.efeito('bateporta'); j.plano('npc', { nome: 'Capanga', d: 2.4 }); await j.falar('Capanga', 'Ei! Vocês têm cartão de embarque?'); j.plano('ela', { ela: 'serio', d: 1.6 }); await j.falar('ela', 'Amor. Quantos tem?'); j.plano('ele', { ele: 'brava', d: 1.7 }); await j.falar('ele', 'Sei lá. Doze. Segura o Bolt.');
    j.some('Capanga'); j.sozinho(true); j.musica('furia'); j.solta();
    await j.cartao({ quem: 'ele', titulo: 'Briga no porão', texto: 'Pouco espaço, muita gente, e a carga tá solta.', passos: [['1. Poder + Soco', 'Arranca até eles e manda longe. Passar correndo só deixa zonzo.'], ['2. Faixa vermelha', 'O avião vai balançar e a carga vai correr ali. Sai de cima!'], ['3. Usa a carga', 'Deixa eles virem atrás de ti pra dentro do vermelho.']], botao: 'Próxima parada' });
    await j.porao({ inicio: D(0, -8, 0), vmax: 12, objetivo: 'Toma o avião: derruba todos os capangas do porão', onda: n => { if (n === 1) j.grita('ela', 'Vem mais! Atrás de ti!'); if (n === 2) j.grita('Capanga', 'Chama TODO MUNDO!'); }, falas: [['Capanga', 'Ele tá correndo dentro do avião!'], ['ele', 'Senhores passageiros, apertem os cintos!'], ['ela', 'Gabriel, atrás!'], ['Capanga', 'Eu nem trabalho aqui, eu sou da limpeza!']] });

    // ---------- o voo ----------
    j.sozinho(false); j.fixos(true); j.musica('final'); j.poe('ele', D(-.5, 2, 0)); j.poe('ela', D(.6, 1.6, 0)); j.poe('bolt', D(1.8, 1, 0)); j.olha('ele', 'ela'); j.olha('ela', 'ele');
    j.plano('casal', { eles: null, d: 2.6 }); await j.falar('ele', 'Doze. Eu falei doze.'); await j.falar('ela', 'E quem tá pilotando?'); j.plano('ele', { ele: null, d: 1.6 }); await j.falar('ele', '...');
    await j.fade(() => { j.poe('ele', D(-.4, 10.6, 0)); j.poe('ela', D(.7, 10.2, 0)); }); j.plano('casal', { d: 2.4 }); await j.falar('ela', 'Ninguém. A cabine tá VAZIA. Tá tudo no automático.'); j.plano('ele', { d: 1.6 }); await j.falar('ele', 'Eu sei pilotar.'); j.plano('ela', { ela: 'serio', d: 1.6 }); await j.falar('ela', 'Tu não sabe BALIZA, Gabriel.');
    j.plano('casal', { eles: null, d: 2.3 }); await j.falar('ela', 'A rota tá travada. "Estação Nordeste. Sertão." Três meses sem cair uma gota, e o cara cobrando.');
    j.plano('ela', { ela: 'serio', d: 1.5, d1: 1.2 }); await j.falar('ela', 'Eu senti, sabe? Lá na carreta. Quando tu desligou o poder na hora certa, a máquina tentou roubar... e não tinha nada. Ela travou.');
    j.plano('ele', { ele: 'serio', d: 1.6 }); await j.falar('ele', 'Então dá pra enganar.'); j.brilha(true); j.plano('cacoEle', { ele: 'caco', d: 2, d1: 1.5 }); await j.falar('ele', 'E essa peça aqui entende disso melhor que a gente.');
    j.brilha(false); j.plano('casal', { eles: null, d: 2.5, d1: 2 }); await j.falar('ela', 'Gabriel.'); await j.falar('ele', 'Oi.'); await j.falar('ela', 'O jantar de ontem. Era pra ser o quê?'); await j.falar('ele', 'Era só pra ser um jantar, pitomba.'); await j.falar('ela', '...Tu me leva quando isso acabar?'); await j.falar('ele', 'Eu te levo de avião. Agora eu tenho um.');
    await j.fade(() => { j.emLugar('pista', { luz: 12 }); j.hora('tarde'); j.ouro(1); j.vento({ poeira: 0, k: 0 }); j.sozinho(true); j.aviao({ ...A(0, 60), y: 18, sobe: .16 }); }); j.musica('final'); j.efeito('ronco');
    j.plano('ponto', { em: v => v.set(PISTA.x - 16, 2, PISTA.z + 14), h: .35, h1: .1, v: -.06, d: 6, fov: 58, olha: { x: PISTA.x, y: 30, z: PISTA.z + 90, isVector3: true }, dura: 6 });
    for (let k = 0; k < 230 && !j.pulando; k++) { j.aviao({ ...A(0, 60 + k * .75), y: 18 + k * .22, sobe: .16 }); await j.esperar(.001); }
    j.efeito('radio'); await j.falar('Teresa (no rádio, chiando)', 'Alguém... alguém aí nesse avião? Aqui é do sertão. Não pousa na estação. REPITO: não pousa na estação!'); j.aviao(null); j.solta();
  },
}];
