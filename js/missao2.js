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
  id: 'procurados', titulo: 'Procurados', resumo: 'Manaus amanhece com neve, sem luz, e com a cara de vocês dois na TV.',
  abertura: { texto: 'É a manhã seguinte. O céu rachou ontem à noite, tá nevando em Manaus e a cidade ficou sem luz. Ontem vocês viram as armas escondidas da CLARÃO, e hoje a cidade inteira acha que a culpa é de vocês.', passos: [['Quem é tu', 'O Gabriel. A Marina tá em casa contigo.'], ['O que fazer', 'Entender o que aconteceu com o céu e não deixar a polícia pegar vocês.'], ['Como', 'Anda arrastando o dedo na esquerda. O texto em cima diz pra onde ir.']] }, hora: 'dia', inicio: 'casa', quem: 'ele',
  partes: ['Casa', 'TV', 'TV', 'Porta', 'Mente', 'Fundos', 'Correria', 'Cerco', 'Poder', 'Resgate', 'Raios', 'Marina', 'Orla'], fim: 'A máquina pequena já era. O Victor veio atrás do fragmento, viu o que a Marina faz, e agora ele quer ELA.',
  async rodar(j) {
    // ---------- a casa, de manhã ----------
    j.clima({ racha: .62, tempestade: .5, apagao: 0 }); j.vira('ele'); j.neve(1); j.fixos(true); j.musica('manha');
    j.naRua(); j.poe('ele', { x: 84, z: -128, h: 0 }); j.poe('ela', { x: 85, z: -128, h: 0 }); j.ouro(1); j.plano('cidade', { dura: 5.5 }); await j.esperar(4.6);
    await j.fade(() => {}); j.ouro(0); j.emCasa(); j.neve(1); j.adianta(['manha', 'vilao', 'cacada', 'heroi', 'resgate', 'furia', 'final']);
    // ele tá dormindo na cama, e ela em pé do lado
    j.poe('ele', { x: 624.67, z: 617.4, h: 0 }); j.poe('ela', { x: 623.35, z: 616.75, h: PI / 2 }); j.poe('bolt', { x: 615.4, z: 616.2, h: .4 }); j.dorme(1);
    const CAMA = { em: v => v.set(624.66, .90, 615.95), base: () => PI, h: .52, h1: .34, v: .74, d: 2.6, d1: 2.2, fov: 46, dura: 7, ele: null, ela: 'serio' };
    j.plano('ponto', CAMA); await j.esperar(2.2); await j.falar('ele', 'Zzz... passa a bola... pitomba...');
    j.plano('ela', { dura: 6, ela: 'serio' });
    await j.falar('ela', 'Gabriel. Acorda. Tu tem que ver isso.');
    j.plano('ponto', { ...CAMA, d: 1.7, d1: 1.5 });
    await j.falar('ele', 'Hmm... mais cinco minutos.');
    j.plano('ela', { ela: 'brava', d: 1.7, d1: 1.4 }); await j.falar('ela', 'Tá NEVANDO, Gabriel.');
    j.dorme(.3); j.plano('ponto', { ...CAMA, d: 1.5, d1: 1.3 });
    await j.falar('ele', 'Nevando. Em Manaus. Tu bebeu o Rio Negro ontem ou fui eu?');
    await j.fade(() => { j.dorme(0); j.poe('ele', { x: 624.9, z: 618.4, h: -PI / 2 }); j.poe('ela', { x: 623.6, z: 618.4, h: PI / 2 }); });
    j.solta(); j.objetivo('Vai até a janela da sala ver o que aconteceu lá fora');
    await j.irAte('janelaCasa', { raio: 1.3 });
    j.poe('ele', 'janela'); j.poe('ela', { x: 618.3, z: 615.9, h: PI }); j.plano('costas', { v: .08, d: 3, d1: 2.5, dura: 8 });
    await j.falar('ele', 'Caralho. Tá nevando em Manaus.');
    await j.falar('ela', 'Ontem fez trinta e nove graus.');
    j.plano('rasgo'); j.efeito('estalo');
    await j.falar('ela', 'E olha lá no alto. O rasgo no céu continua aberto.');
    j.olha('ela', 'ele'); j.olha('ele', 'ela'); j.plano('cacoEle', { eles: 'caco' }); j.brilha(true);
    await j.falar('ele', 'E esse fragmento não apagou a noite inteira. Dormi com um abajur na mão.');
    j.plano('casal', { eles: 'caco', d: 2.4, d1: 2.1 });
    await j.falar('ela', 'O meu fragmento também não. Vamos repassar. O que a gente viu ontem?');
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
    j.solta(); j.objetivo('Vai ver o que tão falando de vocês na TV');
    await j.irAte('sofaCasa', { raio: 1.4 });
    j.musica('vilao'); j.poe('ele', { x: 616.9, z: 618.2, h: -PI / 2 }); j.poe('ela', { x: 616.9, z: 617.0, h: -PI / 2 }); j.plano('costas', { h: PI + .02, h1: PI, d: 2.6, d1: 1.9, v: .05, fov: 44, dura: 7 });
    await j.falar('Victor', 'Bom dia, Manaus. Eu sou o Victor, da CLARÃO.');
    j.plano('npc', { nome: 'Victor', longe: 1, h: PI + .10, h1: PI + .04, d: 2.9, d1: 2.4, fov: 38 });
    await j.falar('Victor', 'Eu sei que tu tá com frio, com medo e no escuro. Fica tranquilo. Eu resolvo.');
    await j.falar('Victor', 'Ontem, dois criminosos invadiram a nossa central, roubaram a energia da cidade e quebraram o céu.');
    j.plano('npc', { nome: 'Victor', longe: 1, h: PI - .14, h1: PI - .06, d: 3.7, d1: 3.4, fov: 36 }); j.efeito('estalo');
    if (j.emPe) j.plano('cartaz');
    await j.falar('Victor', 'São esses dois. Quem souber, liga. A CLARÃO paga bem.');
    await j.falar('Victor', 'Eles levaram uma peça que é MINHA. Um fragmento vermelho. Tá na mão da moça.');
    j.plano('ela', { ela: 'grito', d: 1.5, d1: 1.3 });
    await j.falar('ela', 'QUEBRAMOS O CÉU? Que filho da puta mentiroso!');
    await j.falar('ela', 'E ainda escolheram a minha pior foto!');
    j.plano('cacoEla', { ela: 'caco' }); j.brilha(true); j.efeito('brilho');
    await j.falar('ela', 'Peça dele? ISSO aqui caiu do céu na minha mão!');
    j.brilha(false);
    j.plano('ele', { ele: 'serio', d: 1.6, d1: 1.2, dura: 6 });
    await j.esperar(2.2);
    j.olha('ela', 'ele'); j.plano('casal', { eles: 'serio' });
    await j.falar('ela', 'Que foi? Tu ficou branco. Tu conhece esse cara?');
    const contou = (await j.escolha('O que o Gabriel responde?', ['Conheço. Era meu melhor amigo', 'Ninguém. Deixa pra lá'])) === 0; j.guarda('victor', contou ? 'contou' : 'escondeu');
    j.olha('ele', 'ela');
    if (contou) {
      j.plano('ele'); await j.falar('ele', 'Conheço. Era meu melhor amigo. Era.');
      j.plano('ela', { ela: 'serio' }); await j.falar('ela', 'Teu melhor amigo botou a nossa cara na TV, Gabriel.');
      j.plano('ele'); await j.falar('ele', 'Eu sei. Depois eu te conto o resto.');
    } else {
      j.plano('ele'); await j.falar('ele', 'Ninguém, amor. Deixa pra lá.');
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
    j.solta(); j.vira('ela'); j.poe('ela', { x: 617.0, z: 620.6, h: 0 }); j.poe('ele', { x: 617.4, z: 619.4, h: 0 }); const mae = j.npc('Mãe do Gabriel', { x: 614.6, z: 624.1, h: 0, fixo: 1 }); j.npc('Paiva', { x: 614.6, z: 625.7, h: PI, fixo: 1 }); j.porta(0);
    j.objetivo('Tem polícia batendo. Se esconde atrás da parede da entrada pra escutar');
    await j.irAte('escutaCasa', { raio: 1 });
    // os dois de costas pra parede do hall. A câmera mostra os dois lados dela: aqui eles, lá a mãe abrindo a porta
    j.poe('ela', { x: 615.74, z: 624.2, h: PI / 2 }); j.poe('ele', { x: 615.74, z: 623.5, h: PI / 2 });
    const DOISLADOS = { em: v => v.set(615.5, 1.32, 623.7), base: () => 0, h: .10, h1: .02, v: .16, d: 6.6, d1: 5.8, fov: 44, dura: 7, longe: 1, eles: null };
    j.plano('ponto', DOISLADOS); j.efeito('porta'); j.porta(-1.5); await j.esperar(.9);
    await j.falar('ela', 'Shhh! Cola na parede. Da porta ele não enxerga a gente aqui.');
    j.plano('npc', { nome: 'Mãe do Gabriel', h: PI - 1.15, h1: PI - 1.0, d: 1.9, d1: 1.7, longe: 1 });
    await j.falar('Mãe do Gabriel', 'Bom dia! O senhor aceita um café? Tá um gelo, né? Entra não que eu passei pano.');
    j.plano('npc', { nome: 'Paiva', h: PI - .34, h1: PI - .24, d: 1.25, d1: 1.15, fov: 40, longe: 1 });
    await j.falar('Paiva', 'Senhora, eu sou o investigador Paiva. Eu procuro o Gabriel.');
    j.plano('npc', { nome: 'Mãe do Gabriel', h: PI - 1.1, h1: PI - .95, d: 1.8, d1: 1.6, longe: 1 });
    await j.falar('Mãe do Gabriel', 'Gabriel? Qual Gabriel? Só nessa rua eu conheço uns oito.');
    j.plano('ela', { ela: 'serio', d: 1.4, d1: 1.2 }); j.efeito('brilho');
    await j.falar('ela', 'Para... que barulho é esse? Parece que tem alguém falando dentro da minha cabeça.');

    // ---------- a mente ----------
    await j.cartao({ quem: 'ela', titulo: 'Marina lê mentes', botao: 'Ler a mente dele', texto: 'Quando o céu quebrou, um fragmento dele ficou na mão dela. Desde aquela noite, ela escuta o que as pessoas PENSAM.', passos: [['Segura o dedo', 'num pensamento embaralhado. Ele vai clareando até dar pra ler.'], ['Vai nos vermelhos', 'São os que importam. O resto é só barulho da cabeça.'], ['Tremeu? Solta!', 'É ele sentindo alguém lá dentro. Se a desconfiança encher, ele te pega.']] });
    j.solta(); j.plano('npc', { nome: 'Paiva', h: PI - .34, h1: PI - .2, d: 1.25, d1: 1.0, fov: 40, dura: 14, longe: 1 });
    await j.mente({ nome: 'Paiva (na cabeça dele)', lixo: ['Esse café tá com cheiro bom...', 'Meu pé tá congelando.'], pensamentos: ['"Essa mulher não para de falar..."', '"O Victor pagou pelo fragmento vermelho, o que tá com a menina. O rapaz tanto faz."', '"Uma viatura em cada esquina. Daqui eles não saem."'] });
    j.plano('ela', { ela: 'grito', d: 1.4, d1: 1.2 }); j.olha('ela', 'ele'); j.olha('ele', 'ela');
    await j.falar('ela', 'Eu ouvi. Ele não abriu a boca e eu OUVI, Gabriel.');
    j.plano('ele', { ele: 'serio' });
    await j.falar('ele', 'Ouviu o quê, amor?');
    j.plano('casal', { d: 2.2, d1: 2, ela: 'serio', ele: null });
    await j.falar('ela', 'A cabeça dele! O Victor pagou esse cara. Ele quer o MEU fragmento, Gabriel!');
    await j.falar('ele', 'Puta que pariu. E a minha cabeça, tu ouve?');
    await j.falar('ela', 'Nada. Tá vazio aí dentro.');
    await j.falar('ele', 'Engraçadinha.');
    j.plano('npc', { nome: 'Mãe do Gabriel', h: PI - 1.1, h1: PI - .95, d: 1.8, d1: 1.6, longe: 1 });
    await j.falar('Mãe do Gabriel', 'Victor? O Victorzinho? Esse menino almoçava lá em casa todo dia!');
    await j.falar('Mãe do Gabriel', 'Roubava no jogo que só ele! Aí apareceu com dinheiro, ninguém sabia de onde, e foi sumindo.');
    j.plano('ela', { ela: 'serio', d: 1.4, d1: 1.15 });
    await j.falar('ela', contou ? 'Almoçava na TUA casa? Isso tu não me contou.' : '"Ninguém", né? A tua MÃE dava almoço pra ele!');
    j.plano('ponto', { ...DOISLADOS, d: 5.8, d1: 5.4 }); await j.falar('Mãe do Gabriel', 'O senhor espera aí fora que eu vou passar um cafezinho.'); j.porta(0); j.efeito('bateporta'); await j.esperar(.5); j.some('Paiva'); mae.h = PI;
    j.plano('ele');
    await j.falar('ele', 'Depois, amor. DEPOIS! Escuta: eu saio pelos fundos e puxo todo mundo. Tu sai com a minha mãe quando a rua esvaziar.');
    j.plano('casal', { d: 2.2, d1: 1.9 });
    await j.falar('ela', 'Tu vai fugir da polícia A PÉ?');
    await j.falar('ele', 'Correr é a única coisa que eu sempre fiz direito. Me encontra na frente do Teatro.');
    await j.falar('ela', 'Volta inteiro, seu idiota.');
    await j.falar('ele', 'Te amo também, pitomba.');
    j.solta(); j.vira('ele'); j.objetivo('Sai pela porta dos fundos antes que eles entrem');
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
    await j.cartao({ quem: 'ele', titulo: 'Puxa a polícia', texto: 'A Marina e a tua mãe tão dentro da casa. Faz eles correrem atrás de TI.', passos: [['1. Correr', 'Um toque corre, outro anda. Agora é hora de correr.'], ['2. Corta a esquina', 'Por dentro da curva tu ganha distância. Segue as setas azuis.'], ['3. Não para', 'Encostaram em ti, acabou.']], botao: 'Corre!' });
    await j.correr({ chegada: { x: -33, z: 40, h: PI / 2 }, rota: ROTA1, inicio: { ...ROTA1[0], h: 1.2 }, agentes: [[-116, 116], [-118, 111], [-122, 118]], objetivo: 'Corre! Leva a polícia atrás de ti, pra longe da casa e da Marina', falas: [
      ['Policial', 'Para aí, por gentileza!'], ['ele', 'Para tu, porra!'], ['ele', 'Neve do caralho, tá escorregando tudo!'], ['Paiva', 'Fecha a rua do cinema! Encurrala ele!'],
    ] });

    // ---------- o cerco ----------
    j.poe('ele', { ...ROTA2[0], h: PI / 2 });
    const CERCO = { centro: ROTA2[0], inicio: { ...ROTA2[0], h: PI / 2 }, objetivo: 'A polícia te cercou. Tenta sair do meio deles!', carros: [
      { de: [16, 37], para: [-17.6, 37.6], h0: -PI / 2, h: -.16, t: .1, abre: [-16.6, 34.9, .5] }, { de: [22, 43.4], para: [-17.2, 42.6], h0: -PI / 2, h: PI + .14, t: .55, abre: [-16.2, 45.3, PI - .5] },
      { de: [-78, 38], para: [-43.2, 37.4], h0: PI / 2, h: .14, t: .9 }, { de: [-84, 43], para: [-43.6, 42.8], h0: PI / 2, h: PI - .14, t: 1.3 }],
    falas: [['Paiva', 'Fecha! FECHA TUDO!'], ['ele', 'Por aqui não... caralho, por ali também não!'], ['Policial', 'Mão na cabeça, por gentileza!'], ['ele', 'Sai da frente, porra! SAI!']] };
    j.clima({ tempestade: .82, em: 4 });
    await j.encurrala(CERCO); j.cercado(CERCO);


    // ---------- o caco acorda ----------
    j.poe('ele', { ...ROTA2[0], h: PI / 2 }); j.musica(null); j.plano('ele', { d: 2.6, d1: 2, h: PI + .3, h1: PI + .2, ele: 'serio', dura: 6 });
    await j.falar('ele', 'Acabou a rua. Viatura na frente, polícia atrás. Acabou a porra da rua.');
    if (!j.pulando) { j.npc('Paiva', { x: -27.3, z: 40.2, h: -PI / 2, fixo: 1 }); j.plano('npc', { nome: 'Paiva', d: 1.9, d1: 1.6 }); }
    await j.falar('Paiva', 'Acabou, moleque. Cadê a menina? O Victor só quer o fragmento dela.');
    j.plano('ele', { ele: 'brava', d: 1.9, d1: 1.5 });
    await j.falar('ele', 'Na Marina ninguém encosta, seu filho da puta.');
    j.brilha(true); j.plano('cacoEle', { ele: 'caco' }); j.efeito('eletrico'); j.aura('ele', .18); j.clima({ tempestade: .85, em: 1.4 });
    await j.falar('ele', 'O fragmento... tá chamando alguma coisa lá de cima.');
    j.plano('raioEle', { ele: 'caco' }); j.efeito('ondao'); await j.esperar(.9);
    await j.raioNele(); j.brilha(false); await j.falar('ele', 'Ai... ai, caralho. Eu... morri?'); j.mundo(.06); await j.levanta(); j.aura('ele', .16);
    j.plano('ele', { ele: 'grito', d: 2, d1: 1.6 });
    await j.falar('ele', 'CARALHO! CAIU UM RAIO EM MIM!');
    j.plano('ele', { ele: 'serio', d: 2, d1: 1.6 });
    await j.falar('ele', 'E eu tô em pé? Peraí. Por que a neve parou no ar?');
    j.plano('ele', { ele: 'serio', d: 3.4, d1: 2.2, h: PI - .5, h1: PI + .3 });
    await j.falar('ele', 'Não é a neve. Sou eu. Eu é que tô rápido.');
    await j.falar('ele', 'O raio não foi embora. Ele ficou em mim.');
    j.aura(null, 0); j.clima({ tempestade: .5, em: 3 });
    j.brilha(false); j.mundo(0); j.solta(); j.musica('heroi');
    await j.cartao({ quem: 'ele', titulo: 'O raio ficou em ti', texto: 'O fragmento azul puxou o raio, e o raio virou velocidade. Ela ainda é fraca. Quanto mais tu usar, mais rápido tu vai ficar.', passos: [['1. Toca em Poder', 'Um toque liga, outro desliga. Nunca acaba.'], ['2. Viatura fechando?', 'PULA por cima, ou passa antes dela fechar.'], ['3. Lenta', 'Deixa o mundo devagar por um tempo. Usa quando apertar.']], botao: 'Testar as pernas' });
    await j.voar({ vmax: 15, herda: true, chegada: { x: 88, z: 41, h: PI / 2 }, rota: ROTA2, inicio: { ...ROTA2[0], h: PI / 2 }, portoes: PORTOES2, cavaletes: CAVALETES2, objetivo: 'O raio te deu velocidade. Toca em Poder e corre! Ele não acaba nunca', falas: [
      ['ele', 'CARALHOOOOO!'], ['Paiva', 'Cadê ele? CADÊ ELE?'], ['Victor (no rádio da polícia)', 'Ainda corre bonitinho, Gabriel. E ainda vai perder.'], ['ele', 'Victor? Vai tomar no cu, Victor!'],
    ] });

    // ---------- a tia do brigadeiro ----------
    j.poe('ele', { x: 92, z: 42, h: PI / 2 }); j.musica('resgate'); j.npc('Dona do brigadeiro', { ...TIA, fixo: 1 }); j.efeito('estalo'); j.treme(.7); j.caixa(TIA); j.plano('caixa');
    await j.falar('Dona do brigadeiro', 'Ai, meu Deus do céu! A caixa-d\'água! SOCORRO!');
    j.plano('ele', { ele: 'grito', d: 1.9, d1: 1.5 });
    await j.falar('ele', 'TIA! SAI DAÍ! ...Ela não vai conseguir.');
    j.some('Dona do brigadeiro'); j.caixa(null); j.solta();
    await j.cartao({ quem: 'ele', titulo: 'Câmera lenta', texto: 'A caixa-d\'água vai cair na tia. Correndo normal, não dá tempo.', passos: [['1. Toca em Lenta', 'Tudo em volta fica devagar. Tu não.'], ['2. Liga o Poder', 'E corre reto até o círculo azul.'], ['3. É fraca ainda', 'Ela só segura um pouco. Não fica parado olhando.']], botao: 'Salva a tia!' });
    await j.salvar({ quem: TIA, nome: 'Dona do brigadeiro', inicio: { x: 92, z: 42, h: PI / 2 }, objetivo: 'A caixa vai cair em cima da tia! Aperta LENTA e tira ela de baixo' });
    j.caixa(null); j.poe('ele', { x: 133, z: 42, h: -PI / 2 }); j.npc('Dona do brigadeiro', { x: 131.6, z: 42.2, h: PI / 2, fixo: 1 }); j.plano('ele', { ele: 'serio', d: 2.3, d1: 1.9 });
    await j.falar('ele', 'Peguei. Peguei, tia. Tá inteira?');
    j.plano('npc', { nome: 'Dona do brigadeiro' });
    await j.falar('Dona do brigadeiro', 'Tu apareceu do nada, menino... Tu é aquele da TV?');
    j.plano('ele', { ele: 'serio' });
    await j.falar('ele', 'Sou. Mas é mentira, tia. Tudo mentira.');
    j.plano('npc', { nome: 'Dona do brigadeiro' });
    await j.falar('Dona do brigadeiro', 'Eu sei, meu filho. Bandido não volta pra buscar velha.');
    await j.falar('Verena (no rádio da polícia)', 'Que fofo, ele salva velhinha. Victor, a Marina fica comigo, né?');
    await j.falar('ele', 'Quem é essa doida falando da minha mulher?');

    // ---------- o Victor liga a máquina ----------
    j.musica('vilao'); j.plano('ele', { ele: 'serio', d: 1.8, d1: 1.5 });
    await j.falar('Victor (no rádio da polícia)', 'Que bonito. Trabalhando de graça. Sempre foi o certinho, né, Gabriel?');
    await j.falar('Victor (no rádio da polícia)', 'Então corre disso.');
    j.maquina(MAQUINA, 1); j.musica('vilao'); j.efeito('eletrico'); j.efeito('ondao'); j.treme(1); j.plano('ceuRua'); j.clima({ racha: .78, tempestade: .85, em: 2.5 });
    await j.esperar(1.1); j.efeito('estalo'); j.treme(1.1); j.raioEm(110, -60);
    await j.falar('Dona do brigadeiro', 'Virgem Maria... o céu tá abrindo de novo!');
    j.plano('ele', { ele: 'brava', d: 1.7, d1: 1.3 });
    await j.falar('ele', 'A luz verde do canal! É essa máquina, porra!');
    await j.falar('ele', 'É ela que joga neve aqui! De onde esse filho da puta tira NEVE?');
    await j.falar('ele', 'E a Marina tá indo pra lá. Se esconde, tia!');
    j.some('Dona do brigadeiro'); j.solta(); j.maquina(MAQUINA, 1); j.musica('heroi');
    await j.cartao({ quem: 'ele', titulo: 'A máquina tá atirando', texto: 'O Victor te viu. Agora a máquina do Teatro joga raio na rua, bem na tua frente.', passos: [['1. Círculo verde', 'É onde o raio vai cair. Sai de cima.'], ['2. Continua correndo', 'Parado, o cerco fecha mais rápido.'], ['3. Barreira', 'Fechou? Pula por cima das viaturas.']], botao: 'Pro Teatro!' });
    await j.voar({ vmax: 17, chegada: { x: 140, z: -121, h: -PI / 2 }, rota: ROTA3, inicio: { x: 128, z: 42, h: PI / 2 }, portoes: PORTOES3, cavaletes: CAVALETES3, raios: true, objetivo: 'Chega no Teatro, onde tá a máquina que quebrou o céu. Círculo verde no chão: sai de cima', falas: [
      ['ele', 'OUTRO raio em mim, seu arrombado?'], ['Victor (no rádio da polícia)', 'Mudei a regra no meio. Igual quando a gente era moleque.'], ['ele', 'Marina, eu tô chegando!'],
    ] });

    // ---------- cara a cara, na frente do Teatro ----------
    j.vira('ele'); j.sozinho(false); j.fixos(true); j.poe('ele', { ...PRACA, h: 1.0 }); j.poe('ela', ELA_RUA); j.poe('bolt', { x: 100, z: -119, h: 1.5 }); j.npc('Victor', { x: 125.2, z: -117.4, h: -PI + 1.0, fixo: 1 }); j.maquina(MAQUINA, 1); j.musica('vilao'); j.clima({ racha: .78, tempestade: .75 });
    j.plano('maquina'); await j.esperar(1.8);
    j.plano('npc', { nome: 'Victor', d: 2.4, d1: 1.8, dura: 6 });
    await j.falar('Victor', 'Quanto tempo, Gabriel.');
    j.plano('ele', { ele: 'brava', d: 1.8, d1: 1.5 });
    await j.falar('ele', 'Desliga essa merda, Victor.');
    j.plano('npc', { nome: 'Victor', d: 1.8, d1: 1.5 });
    await j.falar('Victor', 'Gostou da neve? É do Sul. Eles não pagaram a conta.');
    j.plano('ele', { ele: 'grito', d: 1.8, d1: 1.4 }); j.efeito('turbo');
    await j.falar('ele', 'Tu roubou o FRIO, porra? Tu não tem jeito mesmo!');
    // ele vai com tudo num soco, e o Victor segura o punho dele com uma mão: antes de roubar qualquer coisa ele já é muito mais forte
    j.poe('ele', { x: 121.0, z: -120.3, h: 1.0 }); await j.socoNoVictor(); j.aura('ele', .22, .3);
    await j.falar('Victor', 'Só isso?');
    j.plano('punho', { rosto: 'ele', ele: 'grito' }); await j.falar('ele', 'Eu tava... no MÁXIMO. Me solta!');
    j.plano('punho', { rosto: 'Victor' }); await j.falar('Victor', 'Tu ganhou isso faz uma hora e acha que é forte. Eu faço isso há ANOS. Me dá aqui.');
    // e rouba ali mesmo, com o punho dele na mão
    j.plano('punho', { d: 3.8, d1: 3.0, ele: 'grito' }); j.aura('ele', .7, 1.2); j.efeito('eletrico'); j.po(1.2, 1.3, 1); await j.esperar(1.0); j.efeito('zumbido2'); j.treme(.5); await j.esperar(1.2); j.aura(null, 0); j.efeito('apaga'); j.treme(1); j.po(.4, .5, 0); await j.esperar(.5);
    j.plano('punho', { rosto: 'ele', ele: 'serio' }); await j.falar('ele', 'Minha velocidade... cadê? Foi essa máquina?');
    j.plano('punho', { rosto: 'Victor' }); await j.falar('Victor', 'A máquina só rouba clima. O teu poder quem roubou fui EU.');
    await j.falar('Victor', 'Eu também tenho um fragmento. Chegou perto, eu tomo. E a minha força de verdade tu ainda nem viu.');
    j.po(.7, 1); await j.falar('Victor', 'Hm. Todo esse barulho... por ISSO? É fraco. Não me serve pra nada, igual ao dono.'); j.po(.1);
    j.plano('punho', { rosto: 'ele', ele: 'brava' }); await j.falar('ele', 'Se não te serve, por que tu tomou?');
    j.plano('punho', { rosto: 'Victor' }); await j.falar('Victor', 'Pra tu ver como é fácil. Eu não vim aqui por TI, Gabriel. Nunca foi por ti.');
    j.soltaPunho(); await j.tapaDoVictor(); await j.falar('ele', 'Ai... caralho... com UMA mão.');
    await j.tentaLevantar('Minha perna não... droga.');
    j.plano('ele', { ele: 'brava', d: 2.0, d1: 1.7 });
    await j.falar('ele', 'Tu sempre roubou, Victor! Até na corrida, quando a gente era moleque!');
    j.plano('npc', { nome: 'Victor', d: 1.9, d1: 1.5, v: -.24, dura: 9 });
    await j.falar('Victor', 'Tu estudou a vida toda por um diploma. Eu comprei a chuva.');
    await j.falar('Victor', 'Achou que tu era o primeiro? Já caiu fragmento no Brasil inteiro. Eu faço isso região por região, Gabriel.');
    await j.falar('Victor', 'Em cada uma tem alguém igual a ti. Só que esperto: trabalha pra MIM.');
    await j.falar('Victor', 'Faltava Manaus. Aqui caíram dois: o azul ficou contigo, e o vermelho com ela.');
    await j.falar('Victor', 'O vermelho é a peça que me falta. Com ele eu não ROUBO mais clima. Eu FAÇO.');
    await j.falar('Victor', 'Paiva, segura ele. E me traz o fragmento dela.');
    j.vira('ela'); j.musica(null); j.plano('ela', { ela: 'serio', d: 2.1, d1: 1.4, dura: 6 });
    await j.falar('ela', 'Não precisa procurar.');
    j.brilha(true); j.plano('cacoEla', { ela: 'caco' }); j.aura('ela', .15);
    j.plano('sentadoEla'); await j.falar('ele', 'Marina, fica LONGE dele! De perto ele rouba teu poder!');
    await j.falar('ela', 'Então eu acerto de longe. A tua mãe tá segura, Gabriel. Agora é comigo.');
    j.plano('heroina', { ela: 'caco' }); j.aura('ela', .55, 1); j.clima({ tempestade: 1, em: .8 }); j.raioEm(60, -200, 1); await j.esperar(.7); j.raioEm(ELA_RUA.x - 26, ELA_RUA.z - 34, 1); j.efeito('estalo');
    await j.falar('ela', 'No Gabriel o raio teve que cair. Comigo ele pede licença.');
    j.plano('npc', { nome: 'Victor', d: 1.6, d1: 1.35 });
    await j.falar('Victor', 'Ela só segurou... e o céu obedeceu? Então não é o fragmento. É ELA.');
    await j.falar('Victor', 'Esquece o resto, Paiva. Traz ELA pra mim. Eu espero.'); j.po(1.2, 1.3); j.efeito('rajada'); j.clarao(true); await j.esperar(.12); j.clarao(false); j.some('Victor');
    j.brilha(false); j.plano('ela', { ela: 'brava', d: 1.6, d1: 1.1, v: -.08, dura: 5 }); j.raioEm(140, -170, 1);
    await j.falar('ela', 'Tira. A mão. Dele.');
    j.solta(); j.musica('furia'); j.maquina(MAQUINA, 1);
    await j.cartao({ quem: 'ela', titulo: 'O céu obedece a Marina', texto: 'No Gabriel, o raio teve que cair. Nela, não. O fragmento vermelho faz o céu inteiro ouvir o que ela manda, e o raio cai onde ela quiser.', passos: [['1. Olha pra viatura', 'Ela fica marcada de vermelho sozinha.'], ['2. Segura Raio', 'Um fio desce da nuvem até ela, e ela vem pra cima de ti. Anda sem soltar.'], ['3. Fio encostou? SOLTA', 'O raio cai na viatura. São três. Depois, dois na máquina: de perto carrega mais rápido.']], botao: 'Tira a mão dele' });
    j.poe('ele', { ...PRACA, h: 1.0 }); j.chao(true); j.fixos(true); await j.raio({ centro: PRACA, inicio: ELA_RUA, maquina: MAQUINA, objetivo: 'Salva o Gabriel! Segura Raio na viatura. Fio encostou? Solta!' });

    // ---------- depois do estrondo ----------
    j.chao(false); j.vira('ela'); j.fixos(true); j.maquina(MAQUINA, 0); j.clarao(true); j.treme(1.6); j.musica('final'); await j.esperar(.5); j.clarao(false); j.clima({ tempestade: .6, em: 3 });
    j.npc('Paiva', { x: 116.4, z: -119, h: -PI / 2, fixo: 1 }); j.plano('npc', { nome: 'Paiva', d: 1.8, d1: 1.4 });
    await j.falar('Paiva', 'Que... que porra é você?');
    j.plano('ela', { ela: 'brava', d: 1.7, d1: 1.2, dura: 4 });
    await j.falar('ela', 'A moça que tu veio buscar. Achou.');
    j.poe('ele', { x: 104.1, z: -121, h: -PI / 2 }); j.plano('ele', { ele: 'rindo' });
    await j.falar('ele', 'ACHOU, OTÁRIO! ESSA É A MINHA MULHER!');
    j.plano('casal', { ela: null, ele: null });
    await j.falar('ela', 'Cala a boca e me abraça, Gabriel.');
    j.efeito('sintonia'); j.plano('casal', { eles: 'serio', d: 2.4, d1: 2.1 });
    await j.falar('Victor (no rádio da polícia)', 'Fica tranquila, Marina. Essa era só a máquina pequena. A grande rouba o clima do Brasil inteiro.');
    await j.falar('Victor (no rádio da polícia)', 'E pode ficar com o fragmento. Agora eu quero é TU. E da próxima vez eu chego perto.');
    await j.falar('Verena (no rádio da polícia)', 'Ele tinha prometido a máquina pra MIM, garota. A gente ainda vai se ver.');
    await j.falar('ela', 'Ah, essa daí eu vou achar.');

    // ---------- a orla ----------
    j.some('Paiva');
    await j.fade(() => { j.ouro(.9); j.vira('ele'); j.poe('ele', ORLA); j.poe('ela', { x: -28.8, z: -131.2, h: -PI / 2 }); j.poe('bolt', { x: -31.4, z: -129.6, h: 2 }); });
    j.vira('ele'); j.poe('ele', ORLA); j.poe('ela', { x: -28.8, z: -131.2, h: -PI / 2 }); j.olha('ele', 'ela'); j.musica('final'); j.clima({ tempestade: .5, em: 4 });
    j.ouro(.9); j.maquina(null); j.plano('casal', { ele: 'comemora', ela: 'serio' });
    await j.falar('ele', 'TU EXPLODIU UMA MÁQUINA COM UM RAIO!');
    await j.falar('ela', 'E três viaturas.');
    await j.falar('ele', 'A mulher da minha vida joga RAIO, porra!');
    j.plano('ele', { ele: 'serio', d: 1.8, d1: 1.5 }); j.aura('ele', .22, .8);
    await j.falar('ele', 'Longe do Victor o meu poder voltou. E voltou mais forte, caralho.'); j.aura(null, 0);
    j.plano('ela', { ela: 'serio', d: 1.6, d1: 1.3 });
    await j.falar('ela', 'Então aprende a frear, idiota.');
    j.plano('ele', { ele: 'serio', d: 1.6, d1: 1.35 }); await j.falar('ele', 'Ele nem quis o meu poder, Marina. Pegou, olhou e jogou fora. Disse que é fraco.');
    j.plano('ela', { ela: 'serio', d: 1.6, d1: 1.35 }); await j.falar('ela', 'Ótimo. Deixa ele achar.'); await j.falar('ela', 'Ninguém se defende de quem acha que é fraco.');
    j.plano('largoPe', { dura: 6 }); j.efeito('estalo'); j.treme(.4);
    await j.falar('ela', 'Olha o tamanho do rasgo no céu. Se ele ligar a máquina grande, não sobra céu.');
    j.plano('ele', { ele: 'caco' }); j.brilha(true);
    await j.falar('ele', 'Então a gente quebra a máquina grande também. Os fragmentos são nossos. Ele que se foda.');
    j.brilha(false); j.plano('ela', { ela: 'serio', d: 1.6, d1: 1.3 });
    await j.falar('ela', contou ? 'ESSE cara era teu melhor amigo, Gabriel?' : '"Ninguém", né? Quem é o Victor, Gabriel?');
    j.plano('ele', { ele: 'serio', dura: 6 });
    await j.falar('ele', contou ? 'Era. Roubava até na corrida. Aí apareceu com dinheiro esquisito e foi sumindo.' : 'Era meu amigo. Roubava até na corrida. Depois foi sumindo, cheio de dinheiro.');
    j.plano('ela', { d: 1.5, d1: 1.2 });
    await j.falar('ela', contou ? 'E tu ficou fazendo o quê?' : 'Só isso?');
    j.plano('ele', { d: 1.6, d1: 1.2 });
    await j.falar('ele', contou ? '...Estudando. Que nem otário.' : '...Só isso.');
    j.plano('ela', { ela: 'serio', d: 1.5, d1: 1.1, dura: 7 });
    await j.falar('ela', 'Engraçado. Eu ouço a cidade inteira. Só a tua cabeça que fica quieta.');
    await j.falar('ele', 'Pipi...');
    await j.falar('ela', contou ? 'Tu é honesto, idiota. Foi por isso que eu te escolhi.' : 'Não me chama de Pipi agora.');
    j.plano('costas', { d: 3.4, d1: 4.4, dura: 7 });
    await j.falar('ela', 'Tá bom, Gabriel.');
    await j.esperar(1.8); j.solta();
  },
}];
