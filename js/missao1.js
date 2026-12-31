// MDP 2, missão 1: "O atalho". Roteiro em /mdp2/historia_v4. Só usa os métodos de `j` (jogo.js).
// Rio: x -300..300, z -330..-150. Encontro das Águas em (190,-262). Canal a oeste, entrada em (-205,-292).
const LARGADA = { x: -40, z: -200, h: Math.PI / 2 }, BOCA = { x: -196, z: -290 }, MEIO = { x: -246, z: -297 }, ENCONTRO = { x: 130, z: -305 };
const CORRIDA = [[40, -206], [104, -214], [136, -221], [160, -240], [190, -245], [208, -272], [200, -299], [168, -302], [112, -298], [84, -298], [52, -276], [-16, -276], [-84, -268], [-146, -278]].map(([x, z]) => ({ x, z, r: 11 }));
const FUGA = [[-276, -300], [-291, -284], [-286, -258], [-236, -226], [-176, -208], [-108, -206], [-78, -210], [-48, -238], [2, -267], [52, -278], [84, -297], [130, -305]].map(([x, z]) => ({ x, z, r: 13 }));

export const MISSOES = [{
  id: 'atalho', titulo: 'O atalho', resumo: 'O Gabriel marcou um jantar surpresa do outro lado do rio. Só esqueceu de um detalhe: como chegar.',
  abertura: { texto: 'Vocês tão num jet ski no meio do Rio Negro, em Manaus. O Gabriel marcou um jantar surpresa num restaurante flutuante, do outro lado. A lancha era cara, então vocês tão indo por conta própria.', passos: [['Quem é tu', 'A Marina. Ela pilota, e o Gabriel vai na garupa.'], ['O que fazer', 'Atravessar o rio e chegar no jantar antes das 6.'], ['Como', 'Segura Acelera e vira com as setas. A seta azul lá em cima mostra o caminho.']] }, hora: 'tarde', inicio: 'pier', quem: 'ela',
  async rodar(j) {
    // ---------- por que a gente tá no meio do rio ----------
    j.clima({ racha: 0, tempestade: 0, apagao: 0 }); j.noRio(LARGADA); j.musica('tarde'); j.adianta(['tarde', 'corrida', 'suspense', 'tensa', 'ceu', 'resgate', 'final']);
    j.plano('casal', { dura: 9 });
    await j.falar('ela', 'Gabriel. Me explica de novo por que a gente tá num jet ski no meio do Rio Negro.');
    j.plano('ele');
    await j.falar('ele', 'Porque eu marquei um jantar pra gente. Surpresa. No flutuante, lá do outro lado. Seis horas.');
    j.plano('ela');
    await j.falar('ela', 'Que lindo. E a lancha que leva todo mundo pra lá?');
    j.plano('ele', { h: Math.PI + .4, h1: Math.PI + .55 });
    await j.falar('ele', 'Cento e vinte reais de cada um, porra! Isso é assalto. O jet ski saiu pela metade.');
    j.plano('casal', { h: Math.PI + .5, h1: Math.PI + .3 });
    await j.falar('ela', 'Tá bom, Gabriel. E que horas são?');
    await j.falar('ele', 'Quinze pras seis.');
    await j.falar('ela', 'QUINZE PRAS SEIS? Segura firme.');
    j.solta(); j.objetivo('Atravessa o rio até o flutuante, onde é o jantar das 6. Segue as setas azuis');
    await j.irAte({ x: 4, z: -201 }, { raio: 9 });

    // ---------- o Boto ----------
    j.objetivo(''); j.encosta({ x: 8, z: -196, h: Math.PI / 2 }); j.plano('casal', { dura: 4 });
    await j.falar('ele', 'Amor... aquilo ali é um boto? Pilotando um jet ski?');
    j.plano('boto');
    await j.falar('Boto', 'Boa tarde, minha princesa. Larga esse mala aí e vem na minha garupa.');
    j.plano('ele', { d: 2, d1: 1.75, ele: 'brava' });
    await j.falar('ele', 'Ei, ei, ei! Tá falando o quê aí, ô filho da puta? Ela tá comigo, porra!');
    j.plano('boto', { h: Math.PI + .5, h1: Math.PI + .35 });
    await j.falar('Boto', 'Calma, garupa. Quem pilota é ela. Tu é a bagagem.');
    j.plano('ele', { h: Math.PI + .4, h1: Math.PI + .3, d: 1.9, d1: 1.65, ele: 'brava' });
    await j.falar('ele', 'Bagagem é o teu cu, seu peixe tarado!');
    j.plano('boto', { d: 2.8, d1: 2.4 });
    await j.falar('Boto', 'Peixe não. Mamífero. Estuda.');
    j.plano('ela');
    await j.falar('ela', 'Deixa comigo, amor. Ô boto: corrida até a última boia. Se eu ganhar, tu some da minha frente.');
    j.plano('boto', { h: Math.PI + .5, h1: Math.PI + .4 });
    await j.falar('Boto', 'E se eu ganhar, tu janta comigo.');
    j.plano('casal', { d: 2.8, d1: 2.4, ele: 'grito' });
    await j.falar('ele', 'Vai jantar é a minha poeira, arrombado! Acelera, Marina!');
    j.solta(); j.objetivo('Ganha a corrida do Boto até a última boia. Na curva, segura Curva e a seta'); j.musica('corrida');
    await j.cartao({ quem: 'ela', titulo: 'Corrida até a última boia', texto: 'Tu pilota o jet. O Boto conhece esse rio melhor que tu, então ganha na curva.', passos: [['1. Acelera', 'Deixa o dedo no Acelera e vira com as setas.'], ['2. Curva', 'Segura Curva junto com a seta: o jet escorrega e sai com impulso.'], ['3. Passa nas boias', 'O feixe azul mostra a próxima. Rampa e onda te jogam pra frente.']], botao: 'Valendo!' });
    await j.corrida({ rota: CORRIDA, inicio: { x: 4, z: -201, h: Math.PI / 2 }, falas: [
      ['Boto', 'Pilota olhando pra mim, princesa?'], ['ele', 'Olha pra frente, seu merda, senão tu bate!'], ['ele', 'Amor, aqui a água muda de cor. Ela puxa pro lado!'], ['ela', 'Eu vi, Gabriel. Tô pilotando.'], ['Boto', 'Eu nasci nesse rio, meu bem!'], ['ele', 'E vai chorar nele hoje!'],
    ] });
    // acabou a corrida: primeiro o jet para, depois a conversa. Ninguém passa reto pro canal
    j.musica('tarde'); j.teto(6); j.parando = true; j.objetivo('Ganhou! Agora desacelera: solta o Acelera ou segura Freio'); j.falar('ela', 'Chega de correr, Gabriel. Vou parar um pouquinho.');
    for (let k = 0; k < 90 && !j.pulando && j.velocidade > 9; k++) await j.esperar(.1);
    j.parando = false; j.objetivo(''); j.plano('ele', { ele: 'grito' });
    await j.falar('ele', 'CHUPA, BOTO! Volta pro aquário, desgraça!');
    j.plano('casal', { d: 2.9, d1: 2.5, eles: null }); await j.falar('Boto', 'Eu deixei. Cavalheirismo.');
    j.plano('ela'); await j.falar('ela', 'Deixou comendo espuma.');

    // ---------- o atalho ----------
    j.plano('casal', { d: 2.8, d1: 2.4 }); await j.falar('ela', 'Que horas são, Gabriel?');
    j.plano('ele'); await j.falar('ele', 'Cinco e cinquenta e cinco. Se der a volta toda, a gente perde a mesa.');
    j.plano('ela'); await j.falar('ela', 'E tem outro jeito?');
    j.plano('ele', { d: 1.9 }); await j.falar('ele', 'Tem um canal ali na frente. Pelo mapa, sai direto no flutuante.');
    j.solta(); j.teto(0); j.falar('ela', 'Tu já passou por ele?');
    j.objetivo('Faltam 5 minutos pro jantar. Corta caminho pelo canal, onde a seta azul aponta');
    await j.irAte(BOCA, { raio: 11 });
    // entram sem saber de nada. O aviso chega tarde, e ninguém escuta direito
    j.musica('suspense'); j.clima({ tempestade: .25, em: 9 });
    const papo = (async () => {
      await j.falar('Boto', 'EI! PRINCESA! NESSE CANAL NÃO! QUEM ENTRA AÍ NÃO...');
      await j.falar('ela', 'O que foi que ele gritou?');
      await j.falar('ele', 'Sei lá, não deu pra ouvir. Deve ser outra cantada, aquele safado.');
    })().catch(() => {});
    j.objetivo('Atravessa o canal até o outro lado, devagar pra não bater');
    await j.irAte(MEIO, { raio: 8 });
    j.para(); j.objetivo('Espera, tem alguma coisa ali na margem...'); // o jet para sozinho e fica parado até a fuga
    await papo; // se chegou rápido, a conversa do Boto termina antes da cena começar
    await j.esperar(1.2);

    // ---------- o que tem nos caixotes ----------
    // cada fala mostra na tela a coisa de que ela tá falando
    j.objetivo(''); j.plano('armas', { d: -11, d1: -9, h: .34, h1: .20, fov: 46, dura: 7, eles: 'serio' });
    await j.falar('ela', 'Gabriel, olha a margem. Esses caixotes todos são da CLARÃO, a empresa de luz de Manaus.');
    j.plano('casal', { d: 2.9, d1: 2.5, eles: 'serio' });
    await j.falar('ele', 'Deve ser gerador. Falta luz na cidade todo dia.');
    j.plano('ela', { d: 2.0, d1: 1.7 });
    await j.falar('ela', 'E por que uma empresa de luz ia esconder gerador no meio do mato, com guarda tomando conta?');
    j.plano('armas', { d: -7.5, d1: -5.6 }); await j.falar('ela', 'Olha aquele caixote aberto. O que tem ali dentro não é gerador.');
    j.plano('armas'); j.efeito('metal'); await j.esperar(1.2);
    await j.falar('ele', 'Caralho... é arma. O caixote tá cheio de arma, Marina.');
    j.plano('armas2'); await j.falar('ela', 'E essas aqui do lado brilham verde. Eu nunca vi arma assim.');
    j.plano('tampa'); await j.falar('ela', 'E na tampa tá escrito "Gerador, frágil". É mentira. A empresa de LUZ tá escondendo arma aqui, Gabriel.');
    j.plano('ele', { d: 1.9, d1: 1.6 }); await j.falar('ele', 'E eu pagando a conta de luz em dia, que nem otário!');
    j.plano('ela', { d: 1.9, d1: 1.6 });
    await j.falar('ela', 'Era ISSO que o Boto tava gritando lá atrás: pra gente não entrar nesse canal.');
    j.plano('casal', { d: 2.7, d1: 2.3, eles: 'serio' });
    await j.falar('ele', 'Puta merda. E eu achando que era cantada.');
    await j.falar('ela', 'A gente não viu nada. Dá ré. Devagarinho.');
    j.solta(); j.clima({ tempestade: .8, em: 8 }); j.musica('tensa');
    j.falar('Vigia', 'EI! Tem gente no canal! Eles viram as armas! NÃO DEIXA SAIR!');
    j.objetivo('Vocês viram as armas escondidas e os guardas sabem. FOGE com o jet!');
    await j.cartao({ quem: 'ela', titulo: 'Foge da lancha!', texto: 'Vocês viram as armas da CLARÃO. A lancha deles vai vir atrás e não vai parar.', passos: [['1. Não encosta', 'O casco do jet aguenta poucas batidas. Olha as bolinhas na tela.'], ['2. Olha a distância', 'Se a lancha colar, sai de perto antes dela te bater.'], ['3. Segue o feixe', 'Ele mostra a saída, e desvia dos troncos.']], botao: 'Vai!' });
    await j.fuga({ rota: FUGA, inicio: { ...MEIO, h: -Math.PI / 2 }, falas: [
      ['ele', 'A gente não viu nada, moço! Nem arma, nem caixote, nem...'], ['ela', 'CALA A BOCA, GABRIEL!'], ['Vigia', 'Ninguém sai daqui pra contar!'], ['ele', 'Tronco! TRONCO, PORRA!'], ['ela', '"Sai direto no flutuante", né? BELO ATALHO!'], ['Vigia', 'Fecha a saída! O chefe quer os dois!'], ['ele', 'Vai se foder, lancha!'],
    ] });

    // ---------- o céu ----------
    j.noRio(ENCONTRO, true); j.objetivo(''); j.musica(null);
    await j.falar('ela', 'A lancha parou de seguir a gente. Por que eles pararam?');
    await j.ceuRacha();
    j.objetivo('A onda jogou o Gabriel na água. Busca ele antes que acabe o fôlego!'); j.musica('resgate');
    await j.cartao({ quem: 'ela', titulo: 'O Gabriel caiu na água', texto: 'A onda jogou ele longe e ele não aguenta muito tempo.', passos: [['1. Vai na luz', 'O feixe azul marca onde ele tá.'], ['2. Olha o fôlego', 'A barra é o ar dele. Chega antes dela acabar.'], ['3. Chega devagar', 'Freia perto dele pra conseguir puxar.']], botao: 'Tô indo!' });
    await j.resgate({ onde: { x: ENCONTRO.x + 40, z: ENCONTRO.z - 8 }, inicio: { ...ENCONTRO, h: Math.PI / 2 }, falas: [['ele', 'MARINA! AQUI!'], ['ela', 'Aguenta, amor! Tô indo!'], ['ele', 'Tô engolindo o rio todo, caralho!']] });
    j.objetivo(''); j.musica('final'); j.plano('casal', { d: 2.6, d1: 2.2, dura: 8, eles: 'serio' });
    await j.falar('ela', 'Tu tá inteiro? Fala comigo. Fala comigo!');
    await j.falar('ele', 'Tô. Bebi metade do Rio Negro, mas tô.');
    j.plano('ela');
    await j.falar('ela', 'Nunca mais faz isso comigo.');
    j.plano('ele');
    await j.falar('ele', 'Eu? Foi o céu, pô! E ainda veio um negócio grudado na minha mão, olha.');
    j.plano('cacoEle', { ele: 'caco' }); j.brilha(true);
    await j.esperar(1.6);
    await j.falar('ela', 'Gabriel... isso é um pedaço do céu.');
    j.plano('cacoEla', { ela: 'caco' }); j.efeito('brilho');
    await j.esperar(1.6);
    await j.falar('ele', 'A tua mão também. Tá... tá quente?');
    await j.falar('ela', 'Tá. E parece que tá viva.');
    j.plano('casal', { h: Math.PI - .35, h1: Math.PI - .1, v: .04, d: 2.9, d1: 2.4, dura: 6 });
    await j.esperar(2.4);
    j.falar('ele', 'Marina. Olha a cidade.');
    await j.cidadeApaga();
    j.plano('casal', { d: 2.7, d1: 2.2, dura: 9, eles: 'caco' });
    await j.falar('ela', 'Foi aquela luz verde que saiu do canal. A máquina da CLARÃO quebrou o céu.');
    await j.falar('ele', 'E só a gente viu.');
    await j.falar('ela', 'Então agora eles vão vir atrás da gente.');
    j.plano('ele', { h: Math.PI - .6, h1: Math.PI - .45 });
    await j.falar('ele', 'Pelo menos a gente economizou a travessia.');
    j.plano('ela');
    await j.falar('ela', 'Tá bom, Gabriel.');
    await j.esperar(1.6); j.solta();
  },
}];
