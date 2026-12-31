// MDP 2, missão 3: "A conta não fecha". A Marina no Manauara, de noite, no toró: entra escondida, acha o que o Victor vende, encara os capangas, o Paiva e a Verena.
import { MALL, GARAGEM, TERRACO, COBRE } from './shopping.js';
const PI = Math.PI, em = b => (x, z, h = 0) => ({ x: b.x + x, z: b.z + z, h }), M = em(MALL), G = em(GARAGEM), T = em(TERRACO), par = b => ([x, z]) => [b.x + x, b.z + z], RUA = { x: -103, z: 40, h: -PI / 2 - .5 }, SAI = { x: -92, z: 40 }, FIM = { x: 56, z: 40, h: -PI / 2 - .5 };
const GAB = 'Gabriel (no celular)';

export const MISSOES = [{
  id: 'conta', titulo: 'A conta não fecha', resumo: 'A CLARÃO tem um escritório escondido no Manauara. A Marina vai entrar. De noite, no toró, sozinha.',
  abertura: { texto: 'É de madrugada e chove muito. A CLARÃO é a empresa do Victor, que rouba o clima das cidades. Ela esconde um escritório dentro do shopping, e é lá que fica a prova do que ele faz.', passos: [['Quem é tu', 'A Marina. Ela entra sozinha, e o Gabriel fala com ela pelo telefone.'], ['O que fazer', 'Chegar no escritório, achar as contas e sair de lá.'], ['Como', 'Escondida dos guardas. Ela lê a mente deles e sabe pra onde vão olhar.']] }, hora: 'madrugada', inicio: 'shopping', quem: 'ela',
  partes: ['Encolha', 'Mente', 'Contas', 'Contas', 'Contas', 'Tiroteio', 'Rastro', 'Verena', 'Final'], fim: 'A Marina achou a conta: o Victor vende o clima do Brasil, e ela é o item sem preço. O Paiva deve uma pra ela. E a Verena vai pagar por essa.',
  async rodar(j) {
    // ---------- do lado de fora, no toró ----------
    j.clima({ racha: .55, tempestade: .92, apagao: 0 }); j.vira('ela'); j.fixos(true); j.musica('suspense'); j.naRua(); j.adianta(['suspense', 'cacada', 'furia', 'vilao', 'tensa', 'final']);
    j.poe('ela', RUA); j.poe('ele', { x: RUA.x + .5, z: RUA.z - 1.1, h: RUA.h }); j.poe('bolt', { x: RUA.x + 2, z: RUA.z + 1, h: RUA.h }); j.olha('ele', 'ela'); j.olha('ela', 'ele');
    j.plano('shopping', { dura: 7 }); j.raioEm(-150, -40); await j.esperar(2.2);
    await j.falar('ele', 'O Manauara? O escritório secreto do cara é no SHOPPING?');
    j.plano('casal', { eles: 'serio', d: 2.6 });
    await j.falar('ela', 'O Paiva pensou nisso umas dez vezes lá na porta de casa. Fica atrás da praça de alimentação.');
    j.plano('ele', { ele: 'brava' });
    await j.falar('ele', 'Então eu entro, corro, pego tudo e saio. Três segundos.');
    j.plano('ela', { ela: 'serio' });
    await j.falar('ela', 'E tu vai pegar o quê, Gabriel? Tu sabe ler um balanço?');
    j.plano('ele', { ele: null });
    await j.falar('ele', '...Eu sei ler.');
    j.plano('ela', { ela: 'serio', d: 1.6 });
    await j.falar('ela', 'Balanço de EMPRESA. Alguém vende neve pra Manaus, isso tem nota, tem conta e tem cliente. Isso é comigo.');
    j.plano('casal', { eles: null, d: 2.4 });
    await j.falar('ele', 'E se eles te virem? Ele quer TU, Marina. Não eu.');
    await j.falar('ela', 'Então eles vão ter que me achar primeiro. Fica aqui e segura a polícia.');
    j.plano('ele', { ele: 'serio', d: 1.6 });
    await j.falar('ele', 'Celular ligado. Qualquer coisa tu fala "pitomba" e eu derrubo esse shopping.');
    j.plano('ela', { ela: null }); await j.falar('ela', 'Tá bom, Gabriel.');

    // ---------- 1. na encolha ----------
    await j.fade(() => {}); j.sozinho(true); j.emLugar('mall', { luz: 4 }); j.poe('ela', M(-32, 3.2, PI / 2)); j.plano('ela', { ela: 'serio', dura: 5 });
    await j.falar('ela', 'Tô dentro. Loja fechada, luz acesa e guarda demais. Shopping vazio não precisa disso tudo.');
    await j.falar(GAB, 'Quantos?'); await j.falar('ela', 'Quatro. E eu tô ouvindo os quatro.'); j.solta();
    await j.cartao({ quem: 'ela', titulo: 'Ninguém pode te ver', texto: 'A Marina escuta a cabeça dos guardas. Ela sabe pra onde cada um VAI olhar, antes dele olhar.', passos: [['Segura Mente', 'O cone rosa mostra pra onde o guarda vai virar, e em quantos segundos.'], ['Solta Mente', 'Olhando pra um guarda, ela planta uma ideia e ele vira de costas.'], ['Vai na luz azul', 'Fica fora do cone amarelo. Atrás de quiosque ninguém te vê.']], botao: 'Entendi' });
    await j.cartao({ quem: 'ela', titulo: 'Poder novo: Choque', texto: 'Um raio pequenininho, na ponta do dedo. Ele apaga um guarda sem fazer barulho.', passos: [['1. Chega por trás', 'Bem de pertinho e sem ele te ver.'], ['2. Toca em Choque', 'O botão acende quando dá pra usar.'], ['3. Ele acorda', 'Dorme uns segundos só. Passa logo.']], botao: 'Na encolha' });
    await j.encolha({ inicio: M(-32, 3.2, PI / 2), objetivo: 'Entra sem ser vista: vai até a luz azul. Mente mostra pra onde o guarda vai e, soltando, vira ele de costas', guardas: [{ rota: [M2(-27, -4.6), M2(-27, 4.8)], v: 1.5, para: 2.2 }, { rota: [M2(-21, .4), M2(-15.8, 4.6), M2(-22.6, 5.2)], v: 1.7, para: 1.8 }, { rota: [M2(-15, -2.2), M2(-9, -2.2), M2(-7.8, 3.6), M2(-8, -2.4)], v: 1.7, para: 1.8 }, { rota: [M2(-3.4, -4.4), M2(2.8, -4.4), M2(2.8, 4.6), M2(-1.6, 4.6)], v: 1.6, para: 2 }],
      pensamentos: ['Será que o chefe paga hora extra?', 'Se eu ficar aqui parado ninguém me vê dormindo.', 'Tô com vontade de um pastel.', 'Depois eu olho pro lado de lá.', 'Por que o chefe quer tanto essa moça?'],
      alvos: [{ ...M(-19.4, 4.7), nome: 'Pega o crachá, na luz azul', fala: ['ela', 'Crachá. "Segurança nível dois". Obrigada, querido.'] }, { ...M(-16.4, -5.5), nome: 'Corta o cabo das câmeras, na luz azul', faz: () => j.efeito('apaga'), fala: ['ela', 'Câmera desligada. Eu tô ficando boa nisso.'] }, { ...M(-8.6, 5.4), nome: 'Desliga o quadro de luz', faz: () => { j.luzDoLugar(.38); j.efeito('apaga'); estadoLuz = true; }, fala: [GAB, 'Apagou tudo aqui na fachada! Foi tu?'] }, { ...M(-1.4, -4.9), nome: 'Chega na porta verde da CLARÃO' }], escuro: () => estadoLuz });
    // ---------- 2. a porta: a senha tá na cabeça dele ----------
    j.luzDoLugar(.38); j.sozinho(true); j.poe('ela', M(-8.4, 4.4, 2.3)); j.npc('Capanga', { ...M(-1.4, -5.4, 0), fixo: 1 });
    j.plano('npc', { nome: 'Capanga', d: 2.2 }); await j.falar('Capanga', 'Faltou luz de novo? Pô, e o dono é da companhia de luz...');
    j.plano('ela', { ela: 'mente' }); await j.falar('ela', 'A porta tem senha. E a senha tá bem ali, em cima daquele boné.'); j.solta(); j.plano('npc', { nome: 'Capanga', d: 1.35, d1: 1.15, fov: 40, dura: 14 });
    await j.mente({ nome: 'Capanga', lixo: ['Esse boné tá apertado.', 'Será que eu desliguei o fogão?'], pensamentos: ['Que fome. Que sono. Que emprego.', 'A senha era o quê mesmo? O aniversário do chefe...', '...não. É 1-2-3-4. O chefe vende o CÉU e a senha é 1-2-3-4.'], motivo: 'O guarda sentiu alguém na cabeça dele. Quando a tela tremer, tira o dedo e espera.' });
    j.plano('ela', { ela: 'serio' }); await j.falar('ela', 'Um, dois, três, quatro. Eu vou derrubar esse império por vergonha alheia.');
    await j.fade(() => {}); j.some('Capanga'); j.portaDoEscritorio(true); j.poe('ela', M(-1.5, -9.1, PI)); j.efeito('porta');

    // ---------- 3. a conta não fecha ----------
    j.plano('planilha', { dura: 9 }); j.musica('vilao'); await j.falar('ela', 'Gabriel. É uma tabela de PREÇO. De clima.');
    await j.falar(GAB, 'Preço de clima? Tipo... chuva a quilo?');
    await j.falar('ela', 'Chuva, frio, sol e vento, por região. O Nordeste atrasou o pagamento e ele CORTOU a chuva. De gente. De plantação.');
    j.plano('ela', { ela: 'brava', d: 1.7 }); await j.falar('ela', 'E o frio que tá aqui na rua ele tirou do Sul. Lá tá fazendo quarenta graus hoje.'); await j.falar('ela', 'Cada região tem uma estação mandando força pra máquina grande. E aqui tem a rota do avião e o nome de quem reclamou.');
    await j.falar(GAB, 'Filho da puta. O cara corta chuva igual corta luz.');
    const c1 = await j.escolha('Entrou 90 milhões. Saiu 30. No caixa tem 20. O que falta?', ['Faltam 40 milhões', 'Faltam 60 milhões', 'Nada, tá certinho']);
    j.plano('ela', { ela: 'serio' }); await j.falar('ela', c1 === 0 ? 'Quarenta milhões sumiram. A conta não fecha, e ele nem viu.' : 'Calma. Noventa menos trinta dá sessenta. No caixa tem vinte. Sumiram QUARENTA milhões.');
    const c2 = await j.escolha('Quem recebe todo mês, sem nota, num horário fixo?', ['Um fornecedor de verdade', 'Capanga e polícia comprada']);
    j.plano('planilha', { d: 2.5, d1: 2.0, dura: 9 }); await j.falar('ela', c2 === 1 ? 'Folha de pagamento. Todo capanga, todo policial comprado, tudo saindo da MESMA conta. Guarda esse número, Gabriel.' : 'Fornecedor dá nota, amor. Isso é folha: capanga e policial comprado, tudo saindo da MESMA conta. Guarda esse número.');
    await j.falar(GAB, 'Guardei. Pra quê?'); await j.falar('ela', 'Ainda não sei. Mas exército que é comprado... um dia alguém para de pagar.');
    j.plano('planilha', { d: 2.3, d1: 1.7, dura: 6 }); j.efeito('estalo'); await j.falar('ela', 'E tem uma última linha. "Marina: sem preço."');
    j.plano('ela', { ela: 'serio', d: 1.5, d1: 1.1, dura: 6 }); await j.falar(GAB, 'Marina. Sai daí. AGORA.');
    const c3 = await j.escolha('O que tu faz com o computador?', ['Copia tudo e sai', 'Escreve um recado pro Victor']); j.guarda('recado', c3);
    j.plano('ela', { ela: 'serio', d: 1.7 }); await j.falar('ela', c3 ? '"Tua conta tá errada, burro. Assinado: a sem preço." Enviar. E eu já copiei tudo, tá?' : 'Copiado. Cada centavo dessa tabela é prova.');
    j.luzDoLugar(1); j.efeito('radio'); j.treme(.5); j.plano('ela', { ela: null, d: 1.8 }); await j.falar('Victor (no alto-falante)', 'Boa noite, Marina. Fuçando a minha conta?');
    await j.falar('ela', 'Tua conta tem um furo de quarenta milhões, Victor.'); await j.falar('Victor (no alto-falante)', '...Quarenta? Impossível.'); await j.falar('ela', 'Tu rouba tanto que nem viu que tão te roubando.');
    await j.falar('Victor (no alto-falante)', 'Tragam ela pra mim. Com carinho. Nem um arranhão.');

    // ---------- 4. praça de alimentação ----------
    await j.fade(() => {}); j.claraboia(false); j.portaDoEscritorio(true); j.grade(true); j.efeito('metal'); j.poe('ela', M(8, 1.5, PI / 2)); j.musica('cacada'); for (const [x, z] of [[17.5, 3.6], [19, 1.4], [18.6, 6]]) j.npc('Capanga', { ...M(x, z, -PI / 2), fixo: 1 });
    j.plano('npc', { nome: 'Capanga', d: 3, d1: 2.4 }); await j.falar('Capanga', 'Dona Marina, por gentileza. É só um dardinho de choque. A senhora dorme e nem sente.');
    j.plano('ela', { ela: 'brava', d: 1.7 }); await j.falar('ela', 'Encosta em mim e quem vai dormir é tu.');
    j.plano('npc', { nome: 'Capanga', d: 2.2 }); await j.falar('Capanga', 'ATIRA!'); j.efeito('dardo'); await j.arrancaTelhado(); j.plano('heroina', { ela: 'brava', dura: 4 }); await j.esperar(.4);
    await j.falar('ela', 'O ar. O ar fez o que eu mandei.'); j.plano('ela', { ela: 'serio', d: 1.7 }); await j.falar(GAB, 'O telhado VOOU, Marina! FOI TU?'); j.aura('ela', 0); j.some('Capanga'); j.solta();
    await j.cartao({ quem: 'ela', titulo: 'Poder novo: Vento', texto: 'O ar também obedece a Marina. Ele serve pra se defender e pra atacar, no mesmo botão.', passos: [['Segura Vento', 'Vira escudo na tua frente. Tiro nenhum passa, mas tu anda devagar.'], ['Segura na hora certa', 'Se o escudo abrir bem quando o tiro chega, ele volta em quem atirou.'], ['Solta Vento', 'Depois de carregar, sai uma rajada que joga todo mundo pro alto.']], botao: 'Entendi' });
    await j.cartao({ quem: 'ela', titulo: 'Vento + Raio', texto: 'Capanga no chão se esconde e desvia. Capanga VOANDO não tem pra onde ir.', passos: [['1. Joga pro alto', 'Carrega o Vento, vira pra eles e solta.'], ['2. Toca em Raio', 'Enquanto ele tá no ar. O raio dela procura o alvo sozinho.'], ['3. O raio pula', 'De quem tá voando pros vizinhos. Quanto mais gente no ar, melhor.']], botao: 'Pode vir' });
    await j.tiroteio({ inicio: M(8, 1.5, PI / 2), objetivo: 'Os capangas te cercaram. Solta o Vento carregado: eles voam. Raio em quem tá no ar pula de um pro outro', cobre: COBRE.map(([x, z, w, d]) => [MALL.x + x, MALL.z + z, w, d]), entradas: [M2(32.6, 0), M2(32.6, -9), M2(32.6, 9), M2(12, 11), M2(26, -10.4)], ondas: [5, 7, 9],
      aoComecar: n => j.grita(...[['Capanga', 'Dois atiram, o resto cobre! Vai, vai!'], ['Capanga', 'Dá a volta! Pega ela por trás!'], ['Capanga', 'Chamem todo mundo! TODO MUNDO!']][n]) });
    j.vira('ela'); j.sozinho(true); j.claraboia(true); j.plano('heroina', { ela: 'brava', dura: 5 }); j.efeito('trovao'); await j.esperar(.6);
    await j.falar('ela', 'Vinte e um. Vinte e um homens pra me dar um "dardinho".'); await j.falar(GAB, 'Eu tô ouvindo daqui e tô com PENA deles.');
    j.plano('ela', { ela: 'serio' }); await j.falar('ela', 'Vou sair pela garagem. Me espera na rampa.');

    // ---------- 5. a garagem ----------
    await j.fade(() => {}); j.emLugar('garagem', { luz: 11 }); j.poe('ela', G(-17.5, 0, PI / 2)); j.npc('Paiva', { ...G(9, 0, -PI / 2), fixo: 1 }); j.musica('tensa');
    j.plano('ela', { ela: 'serio' }); await j.falar('ela', 'O chão... por que tem uma luz no chão, onde eu piso?');
    j.plano('npc', { nome: 'Paiva', d: 2.4, d1: 1.8 }); await j.falar('Paiva', 'Porque agora eu vejo, menina. Cada passo teu. O Victor me deu um presente também.');
    j.plano('npc', { nome: 'Paiva', d: 1.7, d1: 1.4 }); await j.falar('Paiva', 'Da última vez tu me assustou. Hoje eu sei onde tu vai estar antes de ti.');
    j.plano('ela', { ela: 'mente', d: 1.7 }); await j.falar('ela', 'Tu tá com medo, Paiva. Tua cabeça tá gritando. O Victor te deu esse poder ou te obrigou a usar?');
    j.plano('npc', { nome: 'Paiva', d: 1.5 }); await j.falar('Paiva', 'SAI DA MINHA CABEÇA!'); j.some('Paiva'); j.solta();
    await j.cartao({ quem: 'ela', titulo: 'Como vencer o Paiva', texto: 'Ele enxerga por onde tu pisou, e desvia de qualquer raio. Só que chuva apaga pegada.', passos: [['1. Toca em Chuva', 'Um toque só. Ela apaga o teu rastro e ele fica CEGO.'], ['2. Cegou? Raio!', 'Só dá pra acertar ele cego. Vai rápido, antes que passe.'], ['3. Corre e repete', 'O cano leva uns segundos pra encher. Foge entre os carros até lá.']] });
    await j.trilha({ inicio: G(-17.5, 0, PI / 2), paiva: G(9, 0, -PI / 2), objetivo: 'O Paiva enxerga teu rastro no chão. Chuva cega ele. Cegou? Raio!', chove: v => j.choveAqui(v), acertou: n => j.grita(...[['ela', 'Tá chovendo dentro do estacionamento. Eu que fiz.'], ['Paiva', 'Para... para com essa chuva!'], ['ela', 'Fica no chão, Paiva.'], ['Paiva', 'Eu... não consigo... mais.']][n - 1] || ['ela', 'De novo?']) });
    j.vira('ela'); j.sozinho(true); j.choveAqui(true); j.poe('ela', G(2, 0, PI / 2)); j.npc('Paiva', { ...G(3.9, .2, -PI / 2), fixo: 1 }); j.plano('npc', { nome: 'Paiva', d: 2, d1: 1.6 });
    await j.falar('Paiva', 'Acaba logo. Ele vai me apagar mesmo.'); j.plano('ela', { ela: 'mente', d: 1.7, d1: 1.4 }); await j.falar('ela', 'Tu tem duas filhas. E tá pensando nelas agora.');
    j.plano('npc', { nome: 'Paiva', d: 1.5 }); await j.falar('Paiva', '...Eu só queria pagar a conta de luz.'); j.plano('ela', { ela: 'serio', d: 1.6 });
    await j.falar('ela', 'Vai pra casa, Paiva. Tu me deve uma.'); j.plano('npc', { nome: 'Paiva', d: 1.7 }); await j.falar('Paiva', 'Uma. E um conselho: não sobe. Ela tá lá em cima.');
    j.plano('ela', { ela: 'brava', d: 1.5 }); await j.falar('ela', 'Ela quem?'); j.efeito('apaga'); j.luzDoLugar(.2); await j.esperar(.7); await j.falar('Verena (no alto-falante)', 'Euzinha. A rampa tá trancada, amor. Só sobrou a escada.');

    // ---------- 6. o terraço ----------
    await j.fade(() => {}); j.luzDoLugar(1); j.some('Paiva'); j.emLugar('terraco', { luz: 14 }); j.poe('ela', T(6.5, -4, -PI / 2 - .6)); const V = T(-3, 2.5, PI / 2 + .9); j.npc('Verena', { ...V, fixo: 1 }); j.musica('vilao');
    j.plano('terraco', { dura: 6 }); j.raioEm(TERRACO.x - 40, TERRACO.z + 50); await j.esperar(1.8);
    j.plano('npc', { nome: 'Verena', d: 2.6, d1: 1.9 }); j.auraVerena(.42); await j.falar('Verena', 'Então é tu. Foi por TI que o Victor me trocou.');
    j.plano('ela', { ela: 'brava' }); await j.falar('ela', 'Tu é a doida do rádio.'); j.plano('npc', { nome: 'Verena', d: 1.8 }); await j.falar('Verena', 'Verena. O meu fragmento caiu em São Paulo, e eu fui a primeira que ele achou. Cinco anos fazendo tudo que ele mandava, e a máquina era pra ser MINHA.'); await j.falar('Verena', 'Depois ele achou os outros. Um em cada região. E agora vem tu.');
    j.plano('ela', { ela: 'serio' }); await j.falar('ela', 'Amiga, pode ficar com ele e com a máquina. Eu só quero que pare de chover no Nordeste. Quer dizer... que CHOVA. Tu entendeu.');
    j.plano('npc', { nome: 'Verena', d: 1.7 }); await j.falar('Verena', 'Engraçadinha. Lê a minha cabeça, vai.'); j.plano('ela', { ela: 'mente', d: 1.5, d1: 1.15 }); await j.esperar(1.2); await j.falar('ela', '...Nada. Eu não ouço nada. É que nem a cabeça do Gabriel.');
    j.aura('ela', .6, 1); j.plano('ela', { ela: 'brava', d: 1.8 }); await j.falar('ela', 'Então vai na marra.'); j.raioEm(V.x, V.z, 1); j.treme(1.2); await j.esperar(.9);
    j.plano('npc', { nome: 'Verena', d: 2, d1: 1.4 }); j.auraVerena(1.1); await j.falar('Verena', 'Só isso? Raio, pra mim, é bateria.'); await j.falar('Verena', 'Minha vez.'); j.aura('ela', 0); j.some('Verena'); j.musica('furia'); j.solta();
    await j.cartao({ quem: 'ela', titulo: 'Raio não funciona nela', texto: 'A Verena também tem um fragmento, que caiu em São Paulo. Todo raio teu deixa ela mais forte. Dessa vez não dá pra ganhar: dá pra AGUENTAR.', passos: [['1. Sai dos círculos', 'O dourado mostra onde o raio dela vai cair.'], ['2. Vento', 'Empurra ela pra longe quando chegar perto.'], ['3. Aguenta', 'O Gabriel tá subindo. Fica viva até ele chegar.']], botao: 'Pitomba' });
    await j.surra({ inicio: T(6.5, -4, -PI / 2 - .6), verena: V, centro: T(0, 0), lim: { x0: TERRACO.x - 14, x1: TERRACO.x + 14, z0: TERRACO.z - 10, z1: TERRACO.z + 10 }, segundos: 80, objetivo: 'Raio só deixa a Verena mais forte. Aguenta até o Gabriel chegar! Sai dos círculos', falas: [['Verena', 'Tu tem o dom. Eu tenho a prática.'], [GAB, 'MARINA! Eu tô ouvindo trovão! Fala comigo!'], ['ela', 'Pitomba, Gabriel. PITOMBA!'], [GAB, 'TÔ SUBINDO!'], ['Verena', 'Chamou o namorado? Que fofo.']] });

    // ---------- a derrota ----------
    j.vira('ela'); j.sozinho(true); j.fixos(true); j.musica(null); j.clarao(true); j.treme(1.8); j.efeito('trovao'); await j.esperar(.4); j.clarao(false); j.poe('ela', T(1, -1, -PI / 2)); j.npc('Verena', { ...T(-1.1, -1, PI / 2), fixo: 1 });
    j.plano('npc', { nome: 'Verena', d: 1.9, d1: 1.5, v: -.1 }); j.auraVerena(.7); await j.falar('Verena', 'Esse raio era o teu melhor?'); j.plano('ela', { ela: 'brava', d: 1.6, d1: 1.2 }); await j.falar('ela', '...Era o de hoje.');
    j.plano('npc', { nome: 'Verena', d: 1.6 }); await j.falar('Verena', 'Ele mandou eu te levar. Não falou nada sobre levar ACORDADA.'); j.efeito('eletrico'); await j.esperar(.4);
    j.sozinho(false); j.poe('ele', T(2.4, .4, -PI / 2)); j.poe('bolt', T(4, 1, 0)); j.aura('ele', .6, 1); j.efeito('turbo'); j.clarao(true); await j.esperar(.12); j.clarao(false); j.musica('heroi'); j.plano('ele', { ele: 'grito', d: 1.9 });
    await j.falar('ele', 'TIRA A MÃO DA MINHA MULHER, SUA LÂMPADA QUEIMADA!'); j.plano('npc', { nome: 'Verena', d: 1.8 }); await j.falar('Verena', 'Lâmpada quei... COMO É QUE É?');
    j.plano('casal', { eles: null, d: 2.4 }); await j.falar('ela', 'Gabriel... raio não funciona. Só deixa ela mais forte.'); await j.falar('ele', 'Eu não vim brigar, pitomba. Eu vim te buscar. Vamos embora.');
    // ele pega ela no colo e vaza
    j.vira('ele'); j.colo(true); j.efeito('passo'); j.aura('ele', .3); j.plano('ponto', { em: v => v.set(T(2.4, 0).x, 1.15, T(0, .4).z), base: () => PI / 2, h: -.60, h1: -.35, v: .02, d: 3.4, d1: 2.7, fov: 50, dura: 6, eles: null }); await j.falar('ela', 'Me põe no chão, Gabriel. Eu sei andar.'); await j.falar('ele', 'Nem fodendo.');
    j.aura('ele', .7, 1); j.clarao(true); j.efeito('turbo'); j.treme(1.2); j.some('Verena'); await j.fade(() => { j.naRua(); j.clima({ racha: .55, tempestade: .92 }); j.poe('ele', { ...SAI, h: PI / 2 }); }); j.clarao(false); j.musica('heroi');
    await j.fogeComEla(SAI, FIM, [['ela', 'GABRIEL, TU TÁ INDO RÁPIDO DEMAIS!'], ['ele', 'Segura firme, pitomba! Ninguém encosta em ti de novo!']]);
    await j.fade(() => { j.colo(false); j.naRua(); j.clima({ racha: .55, tempestade: .92 }); j.poe('ela', FIM); j.poe('ele', { x: FIM.x + .9, z: FIM.z - .5, h: FIM.h }); j.poe('bolt', { x: FIM.x + 2, z: FIM.z + 1, h: FIM.h }); }); j.clarao(false); j.aura('ele', 0);
    j.vira('ela'); j.poe('ela', FIM); j.poe('ele', { x: FIM.x + .9, z: FIM.z - .5, h: FIM.h }); j.olha('ele', 'ela'); j.olha('ela', 'ele'); j.musica('final'); j.plano('casal', { eles: 'serio', d: 2.5 });
    await j.falar('ele', 'Fala comigo. Tu tá inteira?'); await j.falar('ela', 'Eu perdi, Gabriel. Eu perdi FEIO.'); j.plano('ele', { ele: 'serio', d: 1.6 }); await j.falar('ele', 'Tu derrubou vinte e um caras, um policial e um TELHADO.');
    j.plano('ela', { ela: 'serio', d: 1.6 }); await j.falar('ela', 'E ela me derrubou.'); await j.falar('ela', 'Mas todo poder tem um limite, Gabriel. Da próxima vez eu acho o dela.');
    j.npc('Lucas', { x: FIM.x - 2.2, z: FIM.z + 1.6, h: 2.2, fixo: 1 }); j.efeito('drift'); j.efeito('buzina'); j.plano('npc', { nome: 'Lucas', d: 2.4, d1: 1.9 }); await j.falar('Lucas', 'Bora, bora, BORA! Tem umas quinze viaturas subindo a rua!');
    j.plano('ele', { ele: 'grito' }); await j.falar('ele', 'Lucas? Quem te chamou?'); j.plano('npc', { nome: 'Lucas', d: 2 }); await j.falar('Lucas', 'O shopping PERDEU O TETO, Gabriel. Eu deduzi. Entra logo nesse carro!');
    j.plano('casal', { eles: null, d: 2.6 }); await j.falar('ele', 'O Lucas vai dirigir. A gente vai morrer, amor.'); await j.falar('ela', 'Tá bom, Gabriel.'); await j.esperar(1.4); j.solta();
  },
}];
function M2(x, z) { return [MALL.x + x, MALL.z + z]; }
let estadoLuz = false;
