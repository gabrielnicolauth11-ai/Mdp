// MDP 2, missão 2: "Procurados". Casa, neve, Victor na TV, a mente da Marina, a supervelocidade do Gabriel e o primeiro raio.
const PI = Math.PI, P = l => l.map(([x, z]) => ({ x, z }));
const ROTA1 = P([[-104, 114], [-88, 118], [-80, 104], [-80, 52], [-71, 41], [-30, 40]]);
const ROTA2 = P([[-30, 40], [-6, 40], [0, 29], [0, -29], [10, -40], [70, -40], [80, -29], [80, 29], [89, 42]]);
const ROTA3 = P([[128, 42], [150, 42], [160, 30], [160, -30], [160, -106], [150, -119], [131, -122]]);
const PORTOES2 = [{ x: 0, z: 4, eixo: 'z', lado: -1 }, { x: 44, z: -40, eixo: 'x', lado: 1 }, { x: 80, z: 2, eixo: 'z', lado: 1 }], PORTOES3 = [{ x: 160, z: 2, eixo: 'z', lado: -1 }, { x: 160, z: -74, eixo: 'z', lado: -1 }];
const CAVALETES2 = [[3.2, -16, 'z'], [62, -36.4, 'x'], [77, -16, 'z']], CAVALETES3 = [[163.2, -38, 'z']];
const TIA = { x: 126, z: 43, h: -PI / 2 }, MAQUINA = { x: 131, z: -116, h: 0 };
const PRACA = { x: 120, z: -121 }, ELA_RUA = { x: 103, z: -121, h: PI / 2 }, ORLA = { x: -30, z: -131, h: PI / 2 + .5 };

export const MISSOES = [{
  id: 'procurados', titulo: 'Procurados', resumo: 'Manaus amanhece com neve, sem luz, e com a cara de vocês dois na TV.', hora: 'dia', inicio: 'casa', quem: 'ele',
  partes: ['Casa', 'TV', 'TV', 'Porta', 'Mente', 'Fundos', 'Correria', 'Poder', 'Resgate', 'Raios', 'Marina', 'Orla'], fim: 'A máquina pequena já era. A grande ainda tá por aí, e o Gabriel ficou devendo uma resposta.',
  async rodar(j) {
    // ---------- a casa, de manhã ----------
    j.clima({ racha: .62, tempestade: .5, apagao: 0 }); j.vira('ele'); j.neve(1); j.fixos(true); j.musica('manha');
    j.naRua(); j.poe('ele', { x: 84, z: -128, h: 0 }); j.poe('ela', { x: 85, z: -128, h: 0 }); j.ouro(1); j.plano('cidade', { dura: 5.5 }); await j.esperar(4.6);
    await j.fade(() => {}); j.ouro(0); j.emCasa(); j.neve(1); j.adianta(['manha', 'vilao', 'cacada', 'heroi', 'resgate', 'furia', 'final']);
    j.poe('ele', { x: 624.9, z: 618.4, h: -PI / 2 }); j.poe('ela', { x: 623.6, z: 618.4, h: PI / 2 }); j.poe('bolt', { x: 615.4, z: 616.2, h: .4 });
    j.plano('ela', { dura: 6, ela: 'serio' });
    await j.falar('ela', 'Gabriel. Acorda. Tu tem que ver isso.');
    j.plano('ele', { dura: 6 });
    await j.falar('ele', 'Hmm... mais cinco minutos, pitomba.');
    j.plano('casal');
    await j.falar('ela', 'Tá NEVANDO, Gabriel.');
    await j.falar('ele', 'Nevando. Em Manaus. Tu bebeu o Rio Negro ontem ou fui eu?');
    j.solta(); j.objetivo('Vai até a janela da sala');
    await j.irAte('janelaCasa', { raio: 1.3 });
    j.poe('ele', 'janela'); j.poe('ela', { x: 618.3, z: 615.9, h: PI }); j.plano('costas', { v: .08, d: 3, d1: 2.5, dura: 8 });
    await j.falar('ele', 'Caralho. Tá nevando em Manaus.');
    await j.falar('ela', 'Ontem fez trinta e nove graus.');
    j.plano('rasgo'); j.efeito('estalo');
    await j.falar('ela', 'E olha lá no alto. O rasgo no céu continua aberto.');
    j.olha('ela', 'ele'); j.olha('ele', 'ela'); j.plano('cacoEle', { eles: 'caco' }); j.brilha(true);
    await j.falar('ele', 'E isso aqui não apagou a noite inteira. Dormi com um abajur na mão.');
    j.plano('casal', { eles: 'caco', d: 2.4, d1: 2.1 });
    await j.falar('ela', 'O meu também não. Vamos repassar. O que a gente viu ontem?');
    await j.falar('ele', 'Um canal cheio de caixote da CLARÃO. Dentro dos caixotes, arma. E uma luz verde que rachou o céu.');
    await j.falar('ela', 'E eles viram a nossa cara.');
    j.plano('ele', { ele: null });
    await j.falar('ele', 'Fica calma, Pipi.');
    j.plano('ela', { ela: 'serio' });
    await j.falar('ela', 'Eu tô calma.');
    j.plano('ele');
    await j.falar('ele', 'Tá irritada. Olha o biquinho.');
    j.plano('ela', { ela: 'brava', d: 1.5, d1: 1.3 });
    await j.falar('ela', 'EU NÃO TÔ IRRITADA!');
    j.plano('casal', { ela: 'brava' });
    await j.falar('ele', 'Tá bom, pitomba. Tá calmíssima.');
    await j.falar('ela', 'Eu vou te dar com esse pedaço de céu na cabeça, Gabriel.');

    // ---------- a TV liga sozinha ----------
    j.brilha(false); j.efeito('sintonia'); j.tv(true); j.cartaz(); j.plano('ele', { ele: 'serio' });
    await j.falar('ele', 'Ué. A cidade inteira sem luz... e a TV ligou sozinha?');
    j.solta(); j.objetivo('Vai ver a TV');
    await j.irAte('sofaCasa', { raio: 1.4 });
    j.musica('vilao'); j.poe('ele', { x: 616.9, z: 618.2, h: -PI / 2 }); j.poe('ela', { x: 616.9, z: 617.0, h: -PI / 2 }); j.plano('costas', { h: PI + .02, h1: PI, d: 2.6, d1: 1.9, v: .05, fov: 44, dura: 7 });
    await j.falar('Victor', 'Bom dia, Manaus. Eu sou o Victor, da CLARÃO.');
    j.plano('npc', { nome: 'Victor', longe: 1, h: PI + .10, h1: PI + .04, d: 2.9, d1: 2.4, fov: 38 });
    await j.falar('Victor', 'Eu sei que tu tá com frio, com medo e no escuro. Fica tranquilo. Eu resolvo.');
    await j.falar('Victor', 'Ontem, dois criminosos invadiram a nossa central, roubaram a energia da cidade e quebraram o céu.');
    j.plano('npc', { nome: 'Victor', longe: 1, h: PI - .14, h1: PI - .06, d: 3.7, d1: 3.4, fov: 36 }); j.efeito('estalo');
    if (j.emPe) j.plano('cartaz');
    await j.falar('Victor', 'São esses dois. Quem souber, liga. A CLARÃO paga bem.');
    await j.falar('Victor', 'E o rapaz eu quero inteiro. Esse aí é assunto meu.');
    j.plano('ela', { ela: 'grito', d: 1.5, d1: 1.3 });
    await j.falar('ela', 'QUEBRAMOS O CÉU? Que filho da puta mentiroso!');
    await j.falar('ela', 'E ainda escolheram a minha pior foto!');
    j.plano('ele', { ele: 'serio', d: 1.6, d1: 1.2, dura: 6 });
    await j.esperar(2.2);
    j.olha('ela', 'ele'); j.plano('casal', { eles: 'serio' });
    await j.falar('ela', 'Que foi? Tu ficou branco. Tu conhece esse cara?');
    const contou = (await j.escolha('O que o Gabriel responde?', ['Conheço. Era meu melhor amigo', 'Nunca vi na vida'])) === 0; j.guarda('victor', contou ? 'contou' : 'escondeu');
    j.olha('ele', 'ela');
    if (contou) {
      j.plano('ele'); await j.falar('ele', 'Conheço. Era meu melhor amigo. Era.');
      j.plano('ela', { ela: 'serio' }); await j.falar('ela', 'Teu melhor amigo botou a nossa cara na TV, Gabriel.');
      j.plano('ele'); await j.falar('ele', 'Eu sei. Depois eu te conto o resto.');
    } else {
      j.plano('ele'); await j.falar('ele', 'Eu? Nunca vi na vida. Cara de otário.');
      j.plano('ela', { ela: 'serio' }); await j.falar('ela', 'Gabriel. Eu sei quando tu tá mentindo. Tua orelha mexe.');
      j.plano('ele'); await j.falar('ele', 'Mexe porra nenhuma.');
    }

    // ---------- batem na porta ----------
    j.efeito('bateporta'); j.tv(false); j.plano('casal', { eles: 'serio', d: 2.4, d1: 2.2 });
    await j.falar('Paiva', 'Polícia! Abre aí, por favor. É só uma conversa.');
    await j.falar('ele', 'Fodeu.');
    await j.falar('Mãe do Gabriel', 'Já vai, meu filho! Calma que eu tô de chinelo!');
    await j.falar('ele', 'MINHA MÃE? O que a minha mãe tá fazendo aqui?');
    await j.falar('ela', 'Eu chamei, ué. Ela tava sem luz.');
    j.solta(); j.vira('ela'); j.poe('ela', { x: 616.2, z: 620.6, h: 0 }); j.poe('ele', { x: 616.8, z: 619.4, h: 0 }); j.npc('Mãe do Gabriel', { x: 614.6, z: 624.1, h: 0, fixo: 1 }); j.npc('Paiva', { x: 614.6, z: 625.7, h: PI, fixo: 1 }); j.porta(-1.5);
    j.objetivo('Chega perto da porta sem aparecer');
    await j.irAte('escutaCasa', { raio: 1 });
    j.poe('ela', { x: 615.75, z: 624.2, h: -.9 }); j.poe('ele', { x: 616.5, z: 623.2, h: -.6 });
    j.plano('npc', { nome: 'Mãe do Gabriel', h: PI + .9, h1: PI + .7, d: 1.9, d1: 1.7 });
    await j.falar('Mãe do Gabriel', 'Bom dia! O senhor aceita um café? Tá um gelo, né? Entra não que eu passei pano.');
    j.plano('npc', { nome: 'Paiva', h: PI - .34, h1: PI - .24, d: 1.25, d1: 1.15, fov: 40, longe: 1 });
    await j.falar('Paiva', 'Senhora, eu sou o investigador Paiva. Eu procuro o Gabriel.');
    j.plano('npc', { nome: 'Mãe do Gabriel', h: PI + .8, h1: PI + .6, d: 1.8, d1: 1.6 });
    await j.falar('Mãe do Gabriel', 'Gabriel? Qual Gabriel? Só nessa rua eu conheço uns oito.');
    j.plano('ela', { ela: 'serio', d: 1.4, d1: 1.2 }); j.efeito('brilho');
    await j.falar('ela', 'Para... que barulho é esse? Parece que tem alguém falando dentro da minha cabeça.');

    // ---------- a mente ----------
    j.solta(); j.plano('npc', { nome: 'Paiva', h: PI - .34, h1: PI - .2, d: 1.25, d1: 1.0, fov: 40, dura: 14, longe: 1 });
    await j.mente({ nome: 'Paiva (na cabeça dele)', objetivo: 'Escuta a cabeça do Paiva: segura e solta Mente', pensamentos: ['"Essa mulher não para de falar..."', '"O Victor já pagou. E o rapaz ele quer inteiro. Faz questão."', '"Uma viatura em cada esquina. Daqui eles não saem."'] });
    j.plano('ela', { ela: 'grito', d: 1.4, d1: 1.2 }); j.olha('ela', 'ele'); j.olha('ele', 'ela');
    await j.falar('ela', 'Eu ouvi. Ele não abriu a boca e eu OUVI, Gabriel.');
    j.plano('ele', { ele: 'serio' });
    await j.falar('ele', 'Ouviu o quê, amor?');
    j.plano('casal', { d: 2.2, d1: 2, ela: 'serio', ele: null });
    await j.falar('ela', 'A cabeça dele! O Victor pagou esse cara. E quer TU inteiro. Por que tu?');
    await j.falar('ele', 'Puta que pariu. E a minha cabeça, tu ouve?');
    await j.falar('ela', 'Nada. Tá vazio aí dentro.');
    await j.falar('ele', 'Engraçadinha.');
    j.plano('npc', { nome: 'Mãe do Gabriel', h: PI + .8, h1: PI + .6, d: 1.8, d1: 1.6 });
    await j.falar('Mãe do Gabriel', 'Victor? O Victorzinho? Esse menino almoçava lá em casa todo dia! Aí um dia sumiu.');
    await j.falar('Mãe do Gabriel', 'Foi na semana que queimou a luz do bairro todinho. Nunca entendi.');
    j.plano('ela', { ela: 'serio', d: 1.4, d1: 1.15 });
    await j.falar('ela', contou ? 'Almoçava na TUA casa? Isso tu não me contou.' : 'Nunca viu na vida, né? A tua MÃE dava almoço pra ele!');
    j.plano('ele');
    await j.falar('ele', 'Depois, amor. DEPOIS! Escuta: eu saio pelos fundos e puxo todo mundo. Tu sai com a minha mãe quando a rua esvaziar.');
    j.plano('casal', { d: 2.2, d1: 1.9 });
    await j.falar('ela', 'Tu vai fugir da polícia A PÉ?');
    await j.falar('ele', 'Correr é a única coisa que eu sempre fiz direito. Me encontra na frente do Teatro.');
    await j.falar('ela', 'Volta inteiro, seu idiota.');
    await j.falar('ele', 'Te amo também, pitomba.');
    j.solta(); j.vira('ele'); j.objetivo('Sai pela porta dos fundos');
    await j.irAte('fundosCasa', { raio: 1.2 });

    // ---------- a correria ----------
    j.some('Paiva'); j.some('Mãe do Gabriel'); j.fixos(false);
    await j.fade(() => { j.naRua(); j.sozinho(true); j.poe('ele', { ...ROTA1[0], h: 1 }); }); if (!j.pulando) j.musica('cacada');
    j.sozinho(true); j.naRua(); j.poe('ele', { ...ROTA1[0], h: 1 });
    j.npc('Paiva', { x: -116, z: 116, h: 1.5, fixo: 1 }); j.plano('ele', { ele: 'grito', d: 2.4, d1: 2 });
    await j.falar('ele', 'Ei, Paiva! Tá procurando alguém, seu corno?');
    j.plano('npc', { nome: 'Paiva' });
    await j.falar('Paiva', 'É ELE! PEGA! PEGA ESSE MOLEQUE!');
    j.solta(); j.some('Paiva');
    await j.correr({ rota: ROTA1, inicio: { ...ROTA1[0], h: 1.2 }, agentes: [[-116, 116], [-118, 111], [-122, 118]], objetivo: 'Corre! Puxa a polícia pra longe da casa', falas: [
      ['Policial', 'Para aí, por gentileza!'], ['ele', 'Para tu, porra!'], ['ele', 'Neve do caralho, tá escorregando tudo!'], ['Paiva', 'Fecha a rua do cinema! Encurrala ele!'],
    ] });

    // ---------- o caco acorda ----------
    j.poe('ele', { ...ROTA2[0], h: PI / 2 }); j.musica(null); j.plano('ele', { d: 2.6, d1: 2, h: PI + .3, h1: PI + .2, ele: 'serio', dura: 6 });
    await j.falar('ele', 'Acabou a rua. Viatura na frente, polícia atrás. Acabou a porra da rua.');
    j.brilha(true); j.plano('cacoEle', { ele: 'caco' }); j.efeito('eletrico'); j.aura('ele', .18); j.clima({ tempestade: .85, em: 1.4 });
    await j.falar('ele', 'O fragmento... tá chamando alguma coisa lá de cima.');
    j.plano('raioEle', { ele: 'caco' }); j.efeito('ondao'); await j.esperar(.9);
    await j.raioNele(); j.brilha(false); j.mundo(.06); await j.esperar(1); j.aura('ele', .16);
    j.plano('ele', { ele: 'grito', d: 2, d1: 1.6 });
    await j.falar('ele', 'CARALHO! CAIU UM RAIO EM MIM!');
    j.plano('ele', { ele: 'serio', d: 2, d1: 1.6 });
    await j.falar('ele', 'E eu tô em pé? Peraí. Por que a neve parou no ar?');
    j.plano('ele', { ele: 'serio', d: 3.4, d1: 2.2, h: PI - .5, h1: PI + .3 });
    await j.falar('ele', 'Não é a neve. Sou eu. Eu é que tô rápido.');
    await j.falar('ele', 'O raio não foi embora. Ele ficou em mim.');
    j.aura(null, 0); j.clima({ tempestade: .5, em: 3 });
    j.brilha(false); j.mundo(0); j.solta(); j.musica('heroi');
    await j.voar({ rota: ROTA2, inicio: { ...ROTA2[0], h: PI / 2 }, portoes: PORTOES2, cavaletes: CAVALETES2, agentes: [[-52, 38], [-54, 43]], objetivo: 'Toca em Poder e corre! Ele não acaba nunca', falas: [
      ['ele', 'CARALHOOOOO!'], ['Paiva', 'Cadê ele? CADÊ ELE?'], ['Victor (no rádio da polícia)', 'Olha ele fugindo de novo. Disso eu lembro bem.'], ['ele', 'Victor? Vai tomar no cu, Victor!'],
    ] });

    // ---------- a tia do brigadeiro ----------
    j.poe('ele', { x: 92, z: 42, h: PI / 2 }); j.musica('resgate'); j.npc('Dona do brigadeiro', { ...TIA, fixo: 1 }); j.efeito('estalo'); j.treme(.7); j.caixa(TIA); j.plano('caixa');
    await j.falar('Dona do brigadeiro', 'Ai, meu Deus do céu! A caixa-d\'água! SOCORRO!');
    j.plano('ele', { ele: 'grito', d: 1.9, d1: 1.5 });
    await j.falar('ele', 'TIA! SAI DAÍ! ...Ela não vai conseguir.');
    j.some('Dona do brigadeiro'); j.caixa(null); j.solta();
    await j.salvar({ quem: TIA, nome: 'Dona do brigadeiro', inicio: { x: 92, z: 42, h: PI / 2 }, objetivo: 'Aperta LENTA e tira a tia de baixo!' });
    j.caixa(null); j.poe('ele', { x: 133, z: 42, h: -PI / 2 }); j.npc('Dona do brigadeiro', { x: 131.6, z: 42.2, h: PI / 2, fixo: 1 }); j.plano('ele', { ele: 'serio', d: 2.3, d1: 1.9 });
    await j.falar('ele', 'Peguei. Peguei, tia. Tá inteira?');
    j.plano('npc', { nome: 'Dona do brigadeiro' });
    await j.falar('Dona do brigadeiro', 'Tu apareceu do nada, menino... Tu é aquele da TV?');
    j.plano('ele', { ele: 'serio' });
    await j.falar('ele', 'Sou. Mas é mentira, tia. Tudo mentira.');
    j.plano('npc', { nome: 'Dona do brigadeiro' });
    await j.falar('Dona do brigadeiro', 'Eu sei, meu filho. Bandido não volta pra buscar velha.');
    await j.falar('Marina (no rádio da polícia)', 'Gabriel! Me ajuda! Vem pro porto, amor!');
    await j.falar('ele', 'Amor? Com medo, ela me chama de idiota. Essa aí não é ela.');
    await j.falar('Verena (no rádio da polícia)', 'Quase. Vou anotar: "idiota".');
    await j.falar('ele', 'Quem é essa doida imitando a voz da minha mulher?');

    // ---------- o Victor liga a máquina ----------
    j.musica('vilao'); j.plano('ele', { ele: 'serio', d: 1.8, d1: 1.5 });
    await j.falar('Victor (no rádio da polícia)', 'Que bonito. Por ela tu voltou, né, Gabriel?');
    await j.falar('Victor (no rádio da polícia)', 'Então corre disso.');
    j.maquina(MAQUINA, 1); j.musica('vilao'); j.efeito('eletrico'); j.efeito('ondao'); j.treme(1); j.plano('ceuRua'); j.clima({ racha: .78, tempestade: .85, em: 2.5 });
    await j.esperar(1.1); j.efeito('estalo'); j.treme(1.1); j.raioEm(110, -60);
    await j.falar('Dona do brigadeiro', 'Virgem Maria... o céu tá abrindo de novo!');
    j.plano('ele', { ele: 'brava', d: 1.7, d1: 1.3 });
    await j.falar('ele', 'Nunca foi a gente. É a MÁQUINA dele que rasga o céu.');
    await j.falar('ele', 'E esse barulho... três estalos. Eu conheço esse barulho.');
    await j.falar('ele', 'E a Marina tá indo pra lá. Se esconde, tia!');
    j.some('Dona do brigadeiro'); j.solta(); j.maquina(MAQUINA, 1); j.musica('heroi');
    await j.voar({ rota: ROTA3, inicio: { x: 128, z: 42, h: PI / 2 }, portoes: PORTOES3, cavaletes: CAVALETES3, raios: true, objetivo: 'Chega no Teatro! Círculo verde no chão: sai de cima', falas: [
      ['ele', 'OUTRO raio em mim, seu arrombado?'], ['Victor (no rádio da polícia)', 'Isso. Segura o ritmo. Igual a gente fazia.'], ['ele', 'Marina, eu tô chegando!'],
    ] });

    // ---------- cara a cara, na frente do Teatro ----------
    j.vira('ele'); j.sozinho(false); j.fixos(true); j.poe('ele', { ...PRACA, h: 1.0 }); j.poe('ela', ELA_RUA); j.poe('bolt', { x: 100, z: -119, h: 1.5 }); j.npc('Victor', { x: 125.2, z: -117.4, h: -PI + 1.0, fixo: 1 }); j.maquina(MAQUINA, 1); j.musica('vilao'); j.clima({ racha: .78, tempestade: .75 });
    j.plano('maquina'); await j.esperar(1.8);
    j.plano('npc', { nome: 'Victor', d: 2.4, d1: 1.8, dura: 6 });
    await j.falar('Victor', 'Quanto tempo, Gabriel.');
    j.plano('ele', { ele: 'brava', d: 1.8, d1: 1.5 });
    await j.falar('ele', 'Desliga essa merda, Victor.');
    j.plano('npc', { nome: 'Victor', d: 1.8, d1: 1.5 });
    await j.falar('Victor', 'E a Marina? Sabe de mim, ou tu disse que nunca me viu?');
    j.plano('ele', { ele: 'grito', d: 1.8, d1: 1.4 }); j.efeito('turbo');
    await j.falar('ele', 'Deixa ela fora disso, senão eu quebro a tua cara!');
    j.efeito('apaga'); j.clarao(true); j.treme(1); await j.esperar(.35); j.clarao(false); j.plano('ele', { ele: 'serio', d: 1.7, d1: 1.3, v: .22 });
    await j.falar('ele', 'Minhas pernas... ela tá me segurando.');
    j.plano('npc', { nome: 'Victor', d: 1.7, d1: 1.3, v: -.08 });
    await j.falar('Victor', 'Do lado dela, o teu fragmento não responde. Eu testei no meu.');
    await j.falar('ele', 'Por que tu tá fazendo isso? A gente era irmão, porra!');
    j.plano('npc', { nome: 'Victor', d: 1.4, d1: 1.15, v: -.06, dura: 7 });
    await j.falar('Victor', 'Irmão? Então conta pra ela o que tu falou de mim naquela noite.');
    await j.falar('Victor', 'Eu ouvi, Gabriel. Eu tava atrás da porta.');
    await j.falar('Victor', 'Paiva, leva ele inteiro. E acha a menina. Eu quero os dois.');
    j.vira('ela'); j.musica(null); j.plano('ela', { ela: 'serio', d: 2.1, d1: 1.4, dura: 6 });
    await j.falar('ela', 'Não precisa procurar.');
    j.brilha(true); j.plano('cacoEla', { ela: 'caco' }); j.aura('ela', .15);
    await j.falar('ela', 'A tua mãe tá segura, Gabriel. Agora é comigo.');
    j.plano('heroina', { ela: 'caco' }); j.aura('ela', .55, 1); j.clima({ tempestade: 1, em: .8 }); j.raioEm(60, -200, 1); await j.esperar(.7); j.raioEm(ELA_RUA.x - 26, ELA_RUA.z - 34, 1); j.efeito('estalo');
    await j.falar('ela', 'No Gabriel o raio teve que cair. Em mim ele pede licença.');
    j.plano('npc', { nome: 'Victor', d: 1.6, d1: 1.35 });
    await j.falar('Victor', 'Ela só segurou... e o céu obedeceu?');
    j.brilha(false); j.plano('ela', { ela: 'brava', d: 1.6, d1: 1.1, v: -.08, dura: 5 }); j.raioEm(140, -170, 1);
    await j.falar('ela', 'Tira. A mão. Dele.');
    j.solta(); j.some('Victor'); j.musica('furia'); j.maquina(MAQUINA, 1);
    await j.raio({ centro: PRACA, inicio: ELA_RUA, maquina: MAQUINA, objetivo: 'Segura Raio. Quando a mira ficar branca, solta!' });

    // ---------- depois do estrondo ----------
    j.vira('ela'); j.fixos(true); j.maquina(MAQUINA, 0); j.clarao(true); j.treme(1.6); j.musica('final'); await j.esperar(.5); j.clarao(false); j.clima({ tempestade: .6, em: 3 });
    j.npc('Paiva', { x: 116.4, z: -119, h: -PI / 2, fixo: 1 }); j.plano('npc', { nome: 'Paiva', d: 1.8, d1: 1.4 });
    await j.falar('Paiva', 'Que... que porra é você?');
    j.plano('ela', { ela: 'brava', d: 1.7, d1: 1.2, dura: 4 });
    await j.falar('ela', 'Irritada.');
    j.poe('ele', { x: 104.1, z: -121, h: -PI / 2 }); j.plano('ele', { ele: 'rindo' });
    await j.falar('ele', 'EU SABIA! EU FALEI QUE ELA TAVA IRRITADA!');
    j.plano('casal', { ela: null, ele: null });
    await j.falar('ela', 'Cala a boca e me abraça, Gabriel.');
    j.efeito('sintonia'); j.plano('casal', { eles: 'serio', d: 2.4, d1: 2.1 });
    await j.falar('Victor (no rádio da polícia)', 'Fica tranquila, Marina. Essa era só a máquina pequena.');
    await j.falar('Victor (no rádio da polícia)', 'Pergunta pro Gabriel quem quebrou a primeira.');
    await j.falar('Verena (no rádio da polícia)', 'Oi, Marina da fila. Lembra de mim? Não, né? Fui eu que escolhi a tua foto.');
    await j.falar('ela', 'Ah, essa daí eu vou achar.');

    // ---------- a orla ----------
    j.some('Paiva');
    await j.fade(() => { j.ouro(.9); j.vira('ele'); j.poe('ele', ORLA); j.poe('ela', { x: -28.8, z: -131.2, h: -PI / 2 }); j.poe('bolt', { x: -31.4, z: -129.6, h: 2 }); });
    j.vira('ele'); j.poe('ele', ORLA); j.poe('ela', { x: -28.8, z: -131.2, h: -PI / 2 }); j.olha('ele', 'ela'); j.musica('final'); j.clima({ tempestade: .5, em: 4 });
    j.ouro(.9); j.maquina(null); j.plano('casal', { ele: 'comemora', ela: 'serio' });
    await j.falar('ele', 'TU EXPLODIU UMA MÁQUINA COM UM RAIO!');
    await j.falar('ela', 'E duas viaturas.');
    await j.falar('ele', 'A mulher da minha vida joga RAIO, porra!');
    j.plano('largoPe', { dura: 6 }); j.efeito('estalo'); j.treme(.4);
    await j.falar('ela', 'Olha o tamanho que ele deixou aquilo. Se ele ligar a grande, não sobra céu.');
    j.plano('ele', { ele: 'caco' }); j.brilha(true);
    await j.falar('ele', 'Então a gente quebra a grande também. Os fragmentos são nossos. Ele que se foda.');
    j.brilha(false); j.plano('ela', { ela: 'serio', d: 1.6, d1: 1.3 });
    await j.falar('ela', contou ? 'Que noite foi essa, Gabriel? O que tu falou dele?' : '"Nunca vi na vida", né? Quem é o Victor, Gabriel?');
    j.plano('ele', { ele: 'serio', dura: 6 });
    await j.falar('ele', contou ? 'Deu uma merda grande. Ele levou a culpa sozinho.' : 'Era meu irmão. E eu deixei ele na mão.');
    j.plano('ela', { d: 1.5, d1: 1.2 });
    await j.falar('ela', contou ? 'E a culpa era só dele?' : 'Só isso?');
    j.plano('ele', { d: 1.6, d1: 1.2 });
    await j.falar('ele', contou ? '...Não. Mas hoje eu não consigo, amor.' : '...Só isso.');
    j.plano('ela', { ela: 'serio', d: 1.5, d1: 1.1, dura: 7 });
    await j.falar('ela', 'Engraçado. Eu ouço a cidade inteira. Só a tua cabeça que fica quieta.');
    await j.falar('ele', 'Pipi...');
    await j.falar('ela', contou ? 'Eu espero. Mas se eu souber por outro, tu tá fodido.' : 'Não me chama de Pipi agora.');
    j.plano('costas', { d: 3.4, d1: 4.4, dura: 7 });
    await j.falar('ela', 'Tá bom, Gabriel.');
    await j.esperar(1.8); j.solta();
  },
}];
