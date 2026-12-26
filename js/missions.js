// Modo História em dados: capítulos e missões. Sem DOM. Para criar/ajustar missões, edite só este arquivo.
// Missão: { id, name, intro, enemy:{name, songs:[ids], specs:[chaves]}, rules:{songs, specs, lv:[níveis permitidos]}, unlock:[modos], gift:[ids] }
//  · rules.songs/specs: tamanho do deck do JOGADOR (se ele tiver menos cartas válidas, usa o que tiver)
//  · rules.lv: dificuldades permitidas no deck do jogador (as cartas precisam ser dele)
//  · loan: especiais emprestados nesta missão · giveSpecials: especiais ganhos na 1ª vitória · noCard: a 1ª vitória não dá carta de música
  //  · botFirst: especial(is) que o Babylon sempre usa na 1ª rodada (se for uma lista, ele escolhe o que serve à situação)
  //  · unlockChapter: número do capítulo liberado na 1ª vitória
  //  · Os decks dos inimigos entram em campo NA ORDEM em que estão listados.
  //  · unlock: modos liberados na 1ª vitória · gift: cartas de brinde na 1ª vitória (fim de capítulo)
// A recompensa em cartas/moedas é calculada por Player.finishMission (percentual do EX score).
const STORY = (() => {
  const L1 = 'Lesson by DJ';
  const LAT_BEACH_BEG = [...new Set([...LATIN_SONGS, ...BEACH_SONGS])].filter(id => SONG_BY_ID[id].lv === 'Beginner'); // Beginner latinas ou de praia
  const bySong = (names, lv) => SONGS.filter(s => names.includes(s.n) && s.lv === lv).map(s => s.id); // ids de um nível para uma lista de nomes de música
  const LAT_OUT = ['Consuela', 'La Señorita', 'La Señorita Virtual', 'CARIBBEAN QUEEN', 'LA BAMBA', 'La Cucaracha']; // músicas latinas que não entram na escolha da Ruby
  const LAT_BEG = LATIN_SONGS.filter(id => SONG_BY_ID[id].lv === 'Beginner' && !LAT_OUT.includes(SONG_BY_ID[id].n)); // cartas Beginner da pasta latina
  // Cartas entre as quais o jogador escolhe 2 depois do tutorial
  const STARTERS = [1005, 1176, 1271, 1341, 1349]; // as 5 cartas de nível 1 (Beginner): Have You Never Been Mellow · Hunting for you · TENSHI · Sayonara heaven · Kyoufuu all back
  const LESSON = 1358;
  const chapters = [{
    id: 'c1', name: 'Capítulo 1', title: 'A Primeira Lição',
    missions: [
      { id: 'c1m1', name: 'Aquecimento', intro: 'Oba, você chegou! Eu sou o Babylon! Vou te mostrar tudo, mas antes... bora duelar! O meu deck são as 3 cartas que você deixou de lado. Vem!',
        enemy: { name: 'Babylon', av: 'player', songs: 'starters', specs: [] }, rules: { songs: 3, specs: 0, lv: ['Beginner'] } },
      { id: 'c1m2', name: 'Subindo o nível!', intro: 'Uhul, carta nova pra você! Agora eu trouxe as 2 cartas que sobraram e a minha BAG, que é nível 2! Cuidado: se der empate com ela, ganha quem tem o nível maior. E a BAG ganha! Ah, e vou guardar a sua Lesson by DJ por um tempinho: você já aprendeu com ela, agora é hora de se virar com as outras cartas!',
        enemy: { name: 'Babylon', av: 'player', songs: 'leftover', extra: [1131], specs: [] }, rules: { songs: 3, specs: 0, lv: ['Beginner'], exclude: [1358], text: 'só cartas Beginner que você possui (menos a Lesson by DJ)' } },
      { id: 'c1m3', name: 'Enfraquecendo o inimigo', intro: 'Olha só, agora você tem mais cartas do que eu! Mas presta atenção: quem ganha uma skill tira aquele valor da carta do outro, pra sempre! Usa as suas cartas pra deixar as minhas bem fraquinhas!',
        enemy: { name: 'Babylon', av: 'player', songs: [1020, 1045, 1035], specs: [] }, rules: { songs: 4, specs: 0, lv: ['Beginner'], exclude: [1358], text: 'só cartas Beginner que você possui (menos a Lesson by DJ)' } },
      { id: 'c1m4', name: 'Carta Especial', intro: 'Chegou a hora das cartas especiais, que legal! Vou te emprestar a minha Segunda Chance (Roulette). Usa na hora certa! Se você me ganhar, ela é sua!',
        enemy: { name: 'Babylon', av: 'player', songs: [1000, 1167, 1025, 1262, 1236], specs: [] }, // ordem fixa: BUTTERFLY, CURUS, BOOM BOOM DOLLAR, oarfish, A GEISHA'S DREAM (todas nível 2)
        rules: { songs: 5, specs: 1, lv: ['Beginner'], exclude: [1358], text: 'só cartas Beginner que você possui (menos a Lesson by DJ)' }, loan: ['roul'], giveSpecials: ['roul'] },
      { id: 'c1m5', name: 'Groove Radar', intro: 'Olha o Groove Radar do meu deck antes de escolher! Ele mostra onde eu sou forte e onde eu sou fraquinho. O meu deck é todo bagunçado, haha! Quem lê o radar escolhe o melhor ataque!',
        enemy: { name: 'Babylon', av: 'player', songs: [1010, 1114, 1040, 1253, 1308], specs: ['roul'] }, // ordem fixa: KUNG FU FIGHTING, LONG TRAIN RUNNIN, GET UP 'N MOVE, in love wit you, Romancing Layer (todas nível 2)
        rules: { songs: 5, specs: 1, lv: ['Beginner'], exclude: [1358], text: 'só cartas Beginner que você possui (menos a Lesson by DJ)' } },
      { id: 'c1m6', name: 'Evite o revés!', intro: 'Agora você pode levar as suas 7 cartas! Eu trouxe uma especial nova: a Random! Ela troca a skill da rodada por outra, e nunca é a que você escolheu. É sorte, ou azar! Prepara um deck bem forte!',
        enemy: { name: 'Babylon', av: 'player', songs: [1104, 1118, 1015], specs: ['rand'] }, // ordem fixa: BREAK DOWN!, Secret Rendez-vous, MAKE IT BETTER (todas nível 3)
        botFirst: 'rand', // o Babylon sempre usa a Random na 1ª rodada
        rules: { songs: 7, specs: 1, lv: ['Beginner'], exclude: [1358], text: 'só cartas Beginner que você possui (menos a Lesson by DJ)' }, giveSpecials: ['rand'] },
      { id: 'c1m7', name: 'De igual pra igual', intro: 'Uau, olha até onde a gente chegou! Agora é de igual pra igual: 5 cartas e 2 especiais pra cada um! E olha só: eu tô devolvendo a sua Lesson by DJ! Mas cuidado, agora eu sei como ela funciona, e a minha Random vai estar de olho nela! Usa tudo que você aprendeu. Vai ser demais!',
        enemy: { name: 'Babylon', av: 'player', songs: [1205, 1240, 1030, 1285, 1074], specs: ['roul', 'rand'] }, // ordem fixa: Under the Sky (2), Party Lights (2), BRILLIANT 2U (3), SNOW PRISM (3), Holic (4)
        rules: { songs: 5, specs: 2, lv: ['Beginner'] }, botRandVs: 1358 }, // se você levar a Lesson by DJ, o Babylon usa a Random para vencê-la numa skill em que tem vantagem
      { id: 'c1m8', name: 'BOSS FIGHT', boss: true, chapterEnd: true, // boss: alerta vermelho piscando no 1º clique (estilo extra stage)
         intro: 'É a última prova do capítulo, e eu tô muito animado! Eu só tenho UMA carta, mas é a Across The Nightmare, nível 7, e mais 2 especiais: a minha carta Babylon e a Random! Será que você consegue? Boa sorte!',
        enemy: { name: 'Babylon', av: 'player', songs: [1126], specs: ['cc_player', 'rand'] }, // 1 carta (Across The Nightmare, nível 7) + carta Babylon e Random
        botFirst: 'cc_player', // sempre ativa a carta Babylon na 1ª rodada (Beginner +1 em tudo até o fim)
        botAvoid: [2], // o Babylon só escolhe skills com valor acima de 0 e nunca CHAOS
        botPrio: [0, 1, 3], // depois de vencer a 1ª carta: prioriza a maior entre STREAM, VOLTAGE e AIR e alterna quando empatam, até zerarem
        rules: { songs: 10, specs: 2, lv: ['Beginner'] },
        giveSpecials: ['rev'], gift: [1177], giveChars: ['player'], // personagem Babylon liberado na Partida Rápida
        // Reverse + Hunting for you (Basic 3, 1ª carta Basic); a Across The Nightmare vem como a carta do inimigo (único deck dele)
        unlock: ['quick'], unlockChapter: 2 }, // libera a Partida Rápida e o Capítulo 2
    ],
  }, {
    id: 'c2', name: 'Capítulo 2', title: 'O Ginásio do Zero',
    // 4 desafios do Zero + o duelo pela insígnia (5º). Por enquanto só o 1º desafio está pronto.
    missions: [
      { id: 'c2m1', name: 'Sem baixas', intro: 'Então você chegou até aqui... Eu sou o Zero, líder deste ginásio. Antes de me enfrentar, você passa por 4 desafios meus. O primeiro é simples: vença o meu deck sem perder nenhuma carta. Só a Across The Nightmare, e nenhum especial. Eu também não uso. Quer provar que merece?',
        enemy: { name: 'Zero', av: 'c14', songs: [1294, 1345, 1180], specs: [] }, // Wow Wow Venus (2) · Hito mania (2) · Innocence of Silence (3)
        rules: { songs: 1, specs: 0, lv: ['Beginner'], only: [1126] } }, // única carta permitida: Across The Nightmare (nível 7)
      { id: 'c2m2', name: 'Perfeição', intro: 'Interessante... você sobreviveu. Agora quero ver precisão: vença com um Perfect Full Combo. Nenhuma rodada abaixo de Perfect, nenhuma carta perdida. A mesma Across The Nightmare, sem especiais. Um deslize, e você recomeça.',
        enemy: { name: 'Zero', av: 'c14', songs: [1091, 1171, 1060], specs: [] }, // GHOSTS (nível 2) · DoLL (nível 4) · END OF THE CENTURY (nível 4)
        rules: { songs: 1, specs: 0, lv: ['Beginner'], only: [1126] },
        goal: { pfc: true, text: 'vencer com <b>Perfect Full Combo</b> (nenhuma rodada abaixo de Perfect e nenhuma carta perdida)' } },
      { id: 'c2m3', name: 'A carta Zero', intro: 'Hora de conhecer o meu segredo: a carta ZERO. Toda skill zerada da sua carta ativa ganha +2 pontos, para sempre. Eu a empresto por enquanto... ela só será sua quando terminar o meu ginásio. Vou começar com a BURNING HEAT! atacando em TRICKS, e a sua carta tem 0 nessa skill. Se você não usar a Zero agora, já perde!',
        enemy: { name: 'Zero', av: 'c14', songs: [1109, 1275, 1326], specs: [] }, // BURNING HEAT! (nível 3) · Chronos (nível 2) · BI (nível 5)
        botStart: true, botSkill1: 5, // o Zero ataca primeiro, em TRICKS (1ª rodada): a Across The Nightmare tem 0 e só a Zero (+2) evita a derrota
        rules: { songs: 1, specs: 1, lv: ['Beginner'], only: [1126] }, loan: ['surv'] }, // só a Across The Nightmare + a carta Zero (Sobrevida) emprestada; a carta definitiva vem ao fim do capítulo
      { id: 'c2m4', name: 'Desempate', intro: 'Desta vez, eu começo. E escolho VOLTAGE. Sempre. Aceite o ataque... vai dar empate, e aí vale o desempate: primeiro o nível da música, depois o Max Combo, por fim o BPM. A sua Across The Nightmare é nível 7, a minha SAGA, nível 4. Veja quem leva.',
        enemy: { name: 'Zero', av: 'c14', songs: [1249], specs: [] }, // S·A·G·A (nível 4): VOLTAGE 4 = o mesmo da Across
        rules: { songs: 1, specs: 0, lv: ['Beginner'], only: [1126] },
        botStart: true, botSkill: 1 }, // o Zero ataca primeiro e sempre escolhe VOLTAGE (índice 1)
      { id: 'c2m5', name: 'BOSS FIGHT', boss: true, chapterEnd: true,
        intro: 'Você chegou ao fim do caminho. 10 contra 10, com algumas das cartas Beginner mais poderosas que existem. Leve os seus 3 especiais, mas a carta Zero fica de fora: ela só será sua se você me vencer. Os meus só aparecem quando eu chegar na última carta... a STULTI, e são três: Reverse, Babylon e Zero. Se tiver coragem, venha.',
        enemy: { name: 'Zero', av: 'c14', songs: [1197, 1266, 1214, 1065, 1189, 1209, 1231, 1223, 1353, 1290], specs: ['rev', 'cc_player', 'surv'] }, // MONDO STREET · smooooch · Baby's Tears · Silent Hill · Konoko no nanatsu · XEPHER · volcano · SOUL CRASH · Red. · STULTI (BOSS)
        specsFinal: true, // o Zero só usa os especiais quando chega na última carta (STULTI)
        botAI: 'zero', specsBan: ['surv'], // a carta Zero NÃO é emprestada e fica proibida para o jogador nesta luta; ela só passa a ser dele ao vencer
        rules: { songs: 10, specs: 3, lv: ['Beginner'] },
        noCard: true, unlockChapter: 3, giveSpecials: ['surv'], drawCards: 3, gift: [1290], giveChars: ['c14'], // + personagem Zero na Partida Rápida
        pickCards: { n: 2, ids: [1206, 1263, 1006, 1168, 1342], title: 'Escolha 2 cartas Basic' }, // Under the Sky · oarfish · Have You Never Been Mellow · CURUS · Sayonara heaven
        // vitória: carta Zero + 3 cartas do deck dele (sorteadas entre as que você não tem) + STULTI
        rewardText: '1ª vitória: <b>carta especial Sobrevida (Zero)</b> + <b>3 cartas do deck do Zero</b> + <b>STULTI</b> + <b>2 cartas Basic à sua escolha</b> + personagem <b>Zero</b> + moedas conforme a nota.' },
    ],
  }, {
    id: 'c3', name: 'Capítulo 3', title: 'O Ginásio da Emi',
    missions: [
      { id: 'c3m1', name: 'Sobrevivência',
        intro: 'Ah... oi! Eu sou a Emi, líder deste ginásio. D-desculpa se eu pareço nervosa! Mas eu vou me esforçar bastante, tá? Hoje o desafio é este: você só pode usar a STULTI, e mais 4 cartas especiais: Babylon, Zero, Reverse e Random. Eu vou jogar com 10 cartas, mas sem nenhum especial. Se você sobreviver até a última... eu fico muito feliz! (E se não sobreviver... eu também fico um pouquinho feliz, hihi.)',
        enemy: { name: 'Emi', av: 'c17', songs: [1184, 1321, 1100, 1079, 1257, 1193, 1280, 1299, 1140, 1145], specs: [] }, // Knock Out Regrets (3) · dadadadadadadadadada (2) · SO DEEP (3) · Abyss (3) · MEI (3) · Love Is Dreaminess (4) · FLOWER (3) · Ayakashi kakushi (4) · DAIKENKAI (4) · Heaven is a '57 (4), todas Beginner
        rules: { songs: 1, specs: 4, lv: ['Beginner'], only: [1290] }, specsOnly: ['cc_player', 'surv', 'rev', 'rand'], // só a STULTI (Beginner, nível 4) + Babylon, Zero, Reverse e Random
        noCard: true, drawLevels: [2, 3, 4], // 3 cartas do deck da Emi: 1 de cada nível (2, 3 e 4)
        rewardText: '1ª vitória: <b>3 cartas do deck da Emi</b>, uma de cada nível (2, 3 e 4) + moedas conforme a nota.' },
      { id: 'c3m2', name: 'MILAGRE!',
        intro: 'Ah, você sobreviveu... fiquei tão feliz! Agora vem o próximo desafio, e dessa vez é mais difícil, desculpa! Você só pode levar UMA carta de nível 1, mas pode usar todos os seus especiais. Eu vou com 8 cartas Basic... Só um milagre pra você ganhar, hihi. Mas eu acredito em você!',
        enemy: { name: 'Emi', av: 'c17', songs: [1206, 1263, 1006, 1168, 1342, 1177, 1036, 1115], specs: [] }, // Under the Sky (2) · oarfish (2) · Have You Never Been Mellow (3) · CURUS (3) · Sayonara heaven (3) · Hunting for you (3) · e-motion (5) · LONG TRAIN RUNNIN (4, 8ª e última), todas Basic
        rules: { songs: 1, specs: 99, lv: ['Beginner'], lvn: [1], exclude: [1358], text: 'só <b>1 carta de nível 1</b> (menos a Lesson by DJ) e <b>todos</b> os especiais que você tem' }, // 1 carta de nível 1 + todos os especiais disponíveis (inclui cartas de personagem)
        chipSpecs: 5, chipLv: ['Basic'], // informativos da lista: 1 MÚSICA · 5 ESPECIAIS · BASIC
        rewardText: '1ª vitória: <b>1 carta aleatória do deck da Emi</b> que você ainda não tem + moedas conforme a nota.' },
      { id: 'c3m3', name: 'ESTRATÉGIA',
        intro: 'Oi de novo! Agora é a hora de pensar bem, tá? Você escolhe 3 das suas cartas Basic e pode levar até 5 especiais. Eu vou com só 3 cartas, mas elas são mais fortes e eu não uso nenhum especial. Sem pressa, planeje com calma... eu espero. (Mas não demora muito, tá? Hihi.)',
        enemy: { name: 'Emi', av: 'c17', songs: [1088, 1011, 1272], specs: [] }, // THE CUBE (5) · KUNG FU FIGHTING (4) · TENSHI (Basic; na carta é nível 4), todas Basic
        rules: { songs: 3, specs: 5, lv: ['Basic'] },
        rewardText: '1ª vitória: <b>1 das 3 cartas da Emi</b> (sorteada) + moedas conforme a nota.' },
      { id: 'c3m4', name: 'BASIC VS BEGINNER',
        intro: 'Agora é a minha vez de ser direta... Você com 5 cartas Basic, e eu com 5 cartas Beginner! Mas as minhas são mais fortes que as suas, desculpa! Você pode usar todos os seus especiais, e eu só uso um: a carta Babylon, logo na primeira rodada. Será que a sua experiência vai ser suficiente? Eu espero que sim... mas espero que não também, hihi.',
        enemy: { name: 'Emi', av: 'c17', songs: [1317, 1153, 1055, 1050, 1136], specs: ['cc_player'] }, // Bad Apple (3) · Last Message (3) · DROP OUT (4) · AFRONOVA (5) · CARTOON HEROES (5), todas Beginner
        botFirst: 'cc_player', // a Emi sempre usa a carta Babylon na 1ª rodada
        rules: { songs: 5, specs: 99, lv: ['Basic'] }, // 5 cartas Basic + todos os especiais disponíveis
        chipSpecs: 5, chipLv: ['Beginner'], // informativos da lista: 5 MÚSICAS · 5 ESPECIAIS · BEGINNER
        rewardText: '1ª vitória: <b>1 das 5 cartas da Emi</b> (sorteada) + moedas conforme a nota.' },
      { id: 'c3m5', name: 'BOSS FIGHT', boss: true, chapterEnd: true,
        intro: 'Chegou a hora... Eu estou muito nervosa, mas vou dar o meu melhor! Você pode escolher 10 cartas entre todas as suas Beginner e Basic, e levar todos os seus especiais. Eu também vou com 10 cartas, e com a minha própria carta especial: a Emi. Eu só vou usá-la depois que as minhas 5 primeiras cartas caírem, e aí as minhas músicas ficam bem mais fortes, para sempre! Por favor, não pega leve comigo... mas eu também não vou pegar leve com você, hihi.',
        enemy: { name: 'Emi', av: 'c17', songs: [1362, 1366, 1375, 1371, 1122, 1361, 1365, 1374, 1370, 1123], specs: ['cc_c17'] }, // Beginner: Graduation · Morning Glory · Carnival Day · Hana Ranman · Sweet Sweet ♥ Magic; depois as 5 Basic na mesma ordem
        rules: { songs: 10, specs: 99, lv: ['Beginner', 'Basic'] }, // 10 cartas Beginner/Basic + todos os especiais
        chipLv: ['All'], // informativo da lista: ALL
        botAfter: { sp: 'cc_c17', n: 5 }, // a Emi usa a carta Emi assim que as 5 cartas Beginner dela caírem (na 6ª carta), nunca antes
        noCard: true, unlockChapter: 4, giveChars: ['c17'], drawLv: { Beginner: 2, Basic: 2 }, // personagem Emi + carta especial Emi (carta de personagem) + 2 Beginner e 2 Basic sorteadas do deck dela
        rewardText: '1ª vitória: personagem <b>Emi</b> + <b>carta especial Emi</b> + <b>2 cartas Beginner e 2 Basic</b> do deck dela (sorteadas) + moedas conforme a nota.' },
    ],
  }, {
    id: 'c4', name: 'Capítulo 4', title: 'O Ginásio da Ruby',
    missions: [
      { id: 'c4m1', name: 'Presente de Ruby',
        intro: '¡Hola, hola! Eu sou a Ruby, líder deste ginásio, e que bom que você chegou! Aqui o desafio é diferente: vamos lidar com cartas que você nunca usou antes, mas que têm tudo a ver com a minha cultura. Música latina, sol, mar e muita dança! Pra começar, um presente de coração: 4 cartas Beginner de músicas de praia! Você só pode usar elas e os seus especiais. Eu vou com as versões Basic das mesmas músicas, sem nenhum especial. ¡Vamos a bailar!',
        giveOnOpen: [1484, 1488, 1493, 1312], // presente da Ruby ao abrir a missão: My Summer Love · FUNKY SUMMER BEACH · Shakunetsu Pt.2 · Shakunetsu Beach Side Bunny (Beginner)
        enemy: { name: 'Ruby', av: 'c4', songs: [1485, 1489, 1313, 1494], specs: [] }, // as mesmas 4 músicas, em Basic (Pt.2 por último)
        rules: { songs: 4, specs: 99, lv: ['Beginner'], only: [1484, 1488, 1493, 1312], text: 'só as <b>4 cartas Beginner</b> que a Ruby te deu e os seus especiais' },
        chipLv: ['Basic'],
        noCard: true, drawCards: 1,
        rewardText: '1ª vitória: <b>1 das 4 cartas Basic da Ruby</b> (sorteada) + moedas conforme a nota.' },
      { id: 'c4m2', name: 'Sabores do Brasil',
        intro: 'Que orgulho de você! Agora vou te mostrar o meu lado brasileiro! Antes de começar, escolha 10 cartas Beginner da pasta latina, é um presente meu. Depois, leve 7 delas pra enfrentar as minhas 7 cartas Basic: tudo música ou artista do Brasil! Você pode levar só 1 carta especial, e eu não uso nenhuma. Só ritmo, tá? ¡Vamos!',
        pickOnOpen: { n: 10, ids: LAT_BEG, title: 'Escolha 10 cartas Beginner latinas' }, // presente ao abrir a missão (escolha pendente no save até confirmar)
        enemy: { name: 'Ruby', av: 'c4', songs: ['TRANCE DE JANEIRO', 'TIERRA BUENA', 'cachaca', 'Brazilian Anthem', 'VEM BRINCAR', 'BAILA! BAILA!', 'Seta Para Cima ↑ ↑'].map(n => SONGS.find(s => s.n === n && s.lv === 'Basic').id), specs: [] }, // todas Basic
        rules: { songs: 7, specs: 1, lv: ['Beginner'], only: LAT_BEG, text: '<b>7 cartas Beginner</b> da pasta latina e <b>1 especial</b>' },
        chipLv: ['Basic'], // informativos da lista: 7 MÚSICAS · 1 ESPECIAL · BASIC
        noCard: true, drawCards: 2,
        rewardText: '1ª vitória: <b>2 cartas da Ruby</b> (sorteadas) + moedas conforme a nota.' },
      { id: 'c4m3', name: 'Fiesta Latina',
        intro: '¡Qué fiesta! Você está pegando o ritmo, hein? Agora o desafio é maior: eu vou com 8 cartas Basic latinas, e você só pode levar 8 cartas Beginner, entre as latinas e as de praia, e 1 carta especial. Eu também vou usar um especial, o Random, mas só quando eu chegar na minha última carta. Prepare-se pra suar! ¡Vamos a bailar!',
        enemy: { name: 'Ruby', av: 'c4', songs: ['Baile Le Samba', 'La Camisa Negra', 'Here We Go', 'LA COPA DE LA VIDA', 'EL RITMO TROPICAL', 'La receta', 'Gamelan de Couple', 'Get me in your sight (AMD CANCUN MIX)'].map(n => SONGS.find(s => s.n === n && s.lv === 'Basic').id), specs: ['rand'] }, // todas Basic
        specsFinal: true, // a Ruby só usa o Random quando chega na última carta
        rules: { songs: 8, specs: 1, lv: ['Beginner'], only: LAT_BEACH_BEG, text: '<b>8 cartas Beginner</b> latinas ou de praia e <b>1 especial</b>' },
        chipLv: ['Basic'], // informativos da lista: 8 MÚSICAS · 1 ESPECIAL · BASIC
        noCard: true, drawCards: 2,
        rewardText: '1ª vitória: <b>2 cartas novas da Ruby</b> (sorteadas entre as 8) + moedas conforme a nota.' },
      { id: 'c4m4', name: 'Sem Rodeios',
        intro: 'Sem conversa. Cinco cartas Basic suas, as que você ganhou de mim, contra as minhas cinco. Nada de especiais. Mostre o que aprendeu.',
        enemy: { name: 'Ruby', av: 'c4', songs: ['El ritmo te controla', 'Danca de Yuka', 'Heatstroke', 'CONGA FEELING', 'Conga (Miami Sound Machine)'].map(n => SONGS.find(s => s.n === n && s.lv === 'Basic').id), specs: [] }, // todas Basic
        rules: { songs: 5, specs: 0, lv: ['Basic'], only: [], text: '<b>5 cartas Basic</b> que você ganhou da Ruby, sem especiais' }, // `only` é preenchido abaixo com as cartas Basic dos decks da Ruby nas missões 1 a 3
        chipLv: ['Basic'], // informativos da lista: 5 MÚSICAS · BASIC
        noCard: true, drawCards: 1,
        rewardText: '1ª vitória: <b>1 das 5 cartas da Ruby</b> (sorteada) + moedas conforme a nota.' },
      { id: 'c4m5', name: 'BOSS FIGHT', boss: true, chapterEnd: true,
        intro: '¡Llegó la hora! Chegou o momento final do meu ginásio. Escolha livremente 5 cartas Beginner ou Basic entre as que você conquistou neste capítulo e leve 3 cartas especiais. Eu vou com 5 cartas Basic e 3 especiais: a minha carta Ruby, que eu uso logo na primeira música, a Roulette, depois de perder duas cartas, e o Random, quando me sobrar só uma carta. ¡A bailar!',
        enemy: { name: 'Ruby', av: 'c4', songs: ['La Cucaracha', 'LA BAMBA', 'CARIBBEAN QUEEN', 'La Señorita', 'La Señorita Virtual'].map(n => SONGS.find(s => s.n === n && s.lv === 'Basic').id), specs: ['cc_c4', 'roul', 'rand'] }, // todas Basic
        botPlan: [{ sp: 'cc_c4', first: true }, { sp: 'roul', n: 2 }, { sp: 'rand', n: 4 }], // Ruby: carta Ruby na 1ª rodada · Roulette depois de perder 2 cartas · Random quando restar só 1 carta
        rules: { songs: 5, specs: 3, lv: ['Beginner', 'Basic'], only: [], text: '<b>5 cartas</b> Beginner ou Basic que você conquistou neste capítulo e <b>3 especiais</b>' }, // `only` é preenchido abaixo
        chipLv: ['All'], // informativo da lista: ALL
        noCard: true, unlockChapter: 5, giveChars: ['c4'], // personagem Ruby + carta especial Ruby · libera o Capítulo 5 (Rage)
        drawPools: [bySong(['LA BAMBA', 'La Cucaracha'], 'Beginner'), bySong(['LA BAMBA', 'La Cucaracha'], 'Basic'), bySong(['La Señorita', 'La Señorita Virtual'], 'Beginner'), bySong(['La Señorita', 'La Señorita Virtual'], 'Basic')], // 1 Beginner e 1 Basic de La Bamba/La Cucaracha · 1 Beginner e 1 Basic de La Señorita/La Señorita Virtual
        rewardText: '1ª vitória: personagem <b>Ruby</b> + <b>carta especial Ruby</b> + <b>1 Beginner e 1 Basic</b> entre La Bamba e La Cucaracha + <b>1 Beginner e 1 Basic</b> entre La Señorita Virtual e La Señorita (sorteadas) + moedas conforme a nota.' },
    ],
  }, {
    id: 'c5', name: 'Capítulo 5', title: 'A Rua do Rage',
    missions: [
      { id: 'c5m1', name: 'Esquenta da Rua',
        intro: 'Ei, ei, EI! Você é o cara que anda derrubando todo mundo por aí? Eu sou o RAGE e eu NÃO perco! Hoje eu estou sem paciência, a minha barraca de takoyaki vendeu pouco e o Izam ainda riu da minha cara! Escolha 10 cartas Beginner ou Basic, qualquer uma que você tenha, e leve 5 especiais. Eu venho com 10 Basic e as minhas especiais. Vai ser uma noite quente!',
        enemy: { name: 'Rage', av: 'c15', songs: [1141, 1232, 1026, 1110, 1105, 1185, 1198, 1354, 1085, 1224], specs: ['rand', 'roul', 'rev', 'surv', 'nerf'] }, // Basic: Daikenkai 04 · Volcano 05 · Boom Boom Dollar 04 · Burning Heat 04 · Break Down 05 · Knock Out Regrets 05 · Mondo Street 06 · Red. by Full Metal Jacket 06 · DXY! 06 · Soul Crash 07. Especiais: Random, Roulette, Reverse, Zero (surv), CUT (nerf, nunca usada)
        botAI: 'rage', // Rage decide os especiais por condição (ver rageSp em ui.js)
        rules: { songs: 10, specs: 5, lv: ['Beginner', 'Basic'], text: '<b>10 cartas</b> Beginner ou Basic que você tem e <b>5 especiais</b>' },
        chipLv: ['Basic'],
        noCard: true, drawCards: 2,
        rewardText: '1ª vitória: <b>2 cartas do Rage</b> (sorteadas entre as 10) + moedas conforme a nota.' },
      { id: 'c5m2', name: 'Revanche',
        intro: 'VOCÊ DE NOVO?! Aquilo foi sorte! Eu estava distraído com o cheiro de takoyaki queimando, tá bom?! Quero REVANCHE, agora! Mesmas regras: 10 cartas Beginner ou Basic suas, 5 especiais, e eu venho com um deck novo, 10 cartas e 5 especiais também. E desta vez eu vou usar tudo que tenho pra te vencer!',
        enemy: { name: 'Rage', av: 'c15', songs: [1331, 1336, 1084, 1046, 1016, 1041, 1075, 1163, 1250, 1332], specs: ['nojump', 'thaw', 'worm', 'slow', 'speed'] }, // Firestorm Beg 05 · Hypertwist Beg 05 · DXY! Beg 05 · Hero Bas 06 · Make It Better Bas 07 · Get Up 'N Move Bas 07 · Holic Bas 07 · Speed Over Beethoven Beg 04 · S·A·G·A Bas 07 · Firestorm Bas 08. Especiais: Jump Off (nojump), Freeze Off (thaw), Waves (worm), Brakes (slow), Boost (speed)
        botAI: 'rage2', // Rage usa cada especial quando a skill da rodada combina e o efeito compensa (ver rageSp em ui.js)
        rules: { songs: 10, specs: 5, lv: ['Beginner', 'Basic'], text: '<b>10 cartas</b> Beginner ou Basic que você tem e <b>5 especiais</b>' },
        chipLv: ['All'], // informativo da lista: 10 MÚSICAS · 5 ESPECIAIS · ALL
        noCard: true, drawPools: [[1331, 1336, 1084, 1163], [1046, 1016, 1041, 1075, 1250, 1332]], // 1 Beginner e 1 Basic sorteadas do deck do Rage
        pickSpecial: ['nojump', 'thaw', 'worm', 'slow', 'speed'], // além das cartas, o jogador escolhe 1 dos 5 especiais do Rage para ficar
        rewardText: '1ª vitória: <b>1 Beginner e 1 Basic</b> do Rage (sorteadas) + <b>1 carta especial à sua escolha</b> entre as 5 do Rage + moedas conforme a nota.' },
      { id: 'c5m3', name: 'Aula de Opções',
        intro: 'Ufa... tá, vamos com calma. Eu apanhei, mas não sou mal-agradecido. Vou te explicar uma coisa que eu aprendi na rua: as cartas especiais de OPÇÕES. Cada uma mexe numa opção do jogo e quase sempre serve pra cortar a skill mais forte do rival. Eu vou com a minha smooooch e vou atacar primeiro, na skill que a sua carta especial combina. Você vai só com a sua Lesson by DJ e com a carta que escolheu da última vez. Use a carta pra enfraquecer a minha skill e vença! Passou? A smooooch é sua!',
        enemy: { name: 'Rage', av: 'c15', songs: [1267], specs: [] }, // smooooch Basic 04
        botStart: true, botSkillBy: { nojump: 3, thaw: 4, slow: 1, speed: 2, worm: 5 }, // o Rage ataca primeiro, na skill que a carta especial do jogador combina: Jump Off → AIR · Freeze Off → FREEZE · Brakes → VOLTAGE · Boost → CHAOS · Waves → TRICKS
        rules: { songs: 1, specs: 1, lv: ['Beginner'], only: [1358], text: 'só a <b>Lesson by DJ</b> e a <b>carta especial que você escolheu</b> na Revanche' },
        specsOnly: ['nojump', 'thaw', 'worm', 'slow', 'speed'], specsFromPick: 'c5m2',
        chipLv: ['Basic'],
        noCard: true, gift: [1267],
        rewardText: '1ª vitória: a carta <b>smooooch ・∀・ (Basic 04)</b> de presente + moedas conforme a nota.' },
      { id: 'c5m4', name: 'O Deck do Festival',
        intro: 'Nada mal... até que você aprende rápido mesmo! Vejo que suas vitórias não são sorte de principiante. Sabe de uma coisa? Você é gente boa, eu gostei de você! Agora somos amigos, tá? E como amigo eu preciso de um favor: vou montar um deck novo para desafiar a Emi no próximo festival, e quero testar com alguém que tenha potencial, ou seja, você! Mesmas regras: 10 cartas Beginner ou Basic suas, 5 especiais, e eu levo 10 cartas e as minhas 5 especiais. Sem pena, hein? Se o deck não aguentar você, não aguenta a Emi!',
        enemy: { name: 'Rage', av: 'c15', songs: [1529, 1525, 1509, 1513, 1524, 1508, 1512, 1528, 1521, 1520], specs: ['roul', 'rand', 'rev', 'fest', 'nerf'] }, // Buchiage Beg · Bridal Festival Beg · Matsuri Japan Beg · Matsuri (J-Summer Mix) Beg · Bridal Basic · Matsuri Japan Basic · J-Summer Mix Basic · Buchiage Basic · Awaodori Beg · Awaodori Basic. Especiais: Roulette, Random, Reverse, Festival, CUT (nerf, nunca usada)
        botAI: 'rage3', rouletteTo: [1520, 1521], // Roulette puxa a Awaodori (Basic, depois Beginner) para a mão do Rage
        rules: { songs: 10, specs: 5, lv: ['Beginner', 'Basic'], text: '<b>10 cartas</b> Beginner ou Basic que você tem e <b>5 especiais</b>' },
        chipLv: ['All'],
        noCard: true, giveSpecials: ['fest'], drawPools: [[1529, 1525, 1509, 1513, 1521], [1524, 1508, 1512, 1528, 1520]], // 1 Beginner e 1 Basic sorteadas do deck do Rage + carta especial Festival
        rewardText: '1ª vitória: <b>1 Beginner e 1 Basic</b> do Rage (sorteadas) + a carta especial <b>Festival</b> + moedas conforme a nota.' },
      { id: 'c5m5', name: 'BOSS FIGHT', boss: true, chapterEnd: true,
        intro: 'QUE INSANO! Faz tempo que não me divirto tanto num desafio como hoje! Valeu mesmo por me ajudar a montar o deck, e valeu pelo desafio, você é demais! Mas bem... agora eu tenho que parar um pouco a brincadeira, porque chegou a hora do seu desafio final, que será... COMO FAZER UM BOM ARROZ! Você vai com 20 cartas e só a carta de opção que escolheu na Revanche, lembra da minha aula? Eu vou com apenas 2 cartas e as minhas 5 especiais. Cozinhar não é pra qualquer um, hein!',
        enemy: { name: 'Rage', av: 'c15', songs: [1517, 1516], specs: ['rest', 'cc_c15', 'rev', 'rand', 'worm'] }, // How to Cook: Beginner, depois Basic. Especiais: Restaurante do Rage, Rage, Reverse, Random, Waves
        botAI: 'rage4', // ver rageSp4 em ui.js
        rules: { songs: 20, specs: 1, lv: ['Beginner', 'Basic'], text: '<b>20 cartas</b> Beginner ou Basic que você tem e <b>1 especial</b>: a carta de opção que você escolheu na Revanche' },
        specsOnly: ['nojump', 'thaw', 'worm', 'slow', 'speed'], specsFromPick: 'c5m2', // só a carta de opção escolhida na Revanche
        chipLv: ['Difficult'], // tag da lista: 10 MÚSICAS · DIFFICULT (o capítulo seguinte passa a enfrentar cartas Difficult)
        noCard: true, unlockChapter: 6, gift: [1517, 1516], giveChars: ['c15'], giveSpecials: ['rest'], // How to Cook (Beginner e Basic) + personagem Rage e a carta Rage + Restaurante do Rage
        pickCards: { n: 3, ids: [1007, 1012, 1002, 1037, 1207, 1178], title: 'Escolha 3 cartas Difficult' }, // Have You Never Been Mellow 05 · Kung Fu Fighting 05 · Butterfly 06 · e-motion 06 · Under the Sky 05 · Hunting for you 05
        rewardText: 'BOSS: <b>How to Cook</b> (Beginner e Basic), o personagem <b>Rage</b> com a carta Rage, a carta <b>Restaurante do Rage</b> e <b>3 cartas Difficult</b> à sua escolha entre 6.' },
    ],
  }, {
    id: 'c6', name: 'Capítulo 6', title: 'A Fuga da Yuni',
    missions: [
      { id: 'c6m1', name: 'Partida Relâmpago',
        intro: 'Perdão, perdão, que pressa! Você é o desafiante, certo? Eu sou a Yuni. Sabe, ser líder é a minha desculpa perfeita para sair daquela mansão entediante sem o Akira me achar! Então vamos fazer uma partida rápida, 8 contra 8, antes que ele apareça? Só valem cartas Basic, e cada um pode levar até 3 cartas especiais. Ah, e se alguém perguntar, você nunca me viu. Combinado?',
        enemy: { name: 'Yuni', av: 'c16', songs: [1021, 1119, 1001, 1318, 1172, 1150, 1337, 1022], specs: ['rand', 'rev', 'roul'] }, // Basic: BAD GIRLS 06 · Secret Rendez-vous · BUTTERFLY · Bad Apple!! · DoLL · KISS KISS KISS · HYPERTWIST + BAD GIRLS Difficult (última). Especiais: Random, Reverse, Roulette
        botAI: 'yuni', rouletteTo: [1337], // ver yuniSp em ui.js; a Roulette puxa a Hypertwist
        rules: { songs: 8, specs: 3, lv: ['Basic'], text: '<b>8 cartas</b> Basic que você tem e <b>até 3 especiais</b>' },
        chipLv: ['Basic'],
        noCard: true, gift: [1022], drawCards: 2, // Bad Girls Difficult + 2 sorteadas entre as outras cartas que ela usou
        rewardText: '1ª vitória: <b>BAD GIRLS (Difficult)</b> + <b>2 cartas</b> da Yuni (sorteadas entre as outras 7) + moedas conforme a nota.' },
      { id: 'c6m2', name: 'Arquétipos',
        enemy: { name: 'Yuni', av: 'c16', songs: [1254], specs: [] }, // in love wit you (Basic): FREEZE 12
        rules: { songs: 1, specs: 1, lv: ['Beginner'], only: [1358], text: 'só a <b>Lesson by DJ</b> e o especial <b>Random</b>' },
        chipLv: ['Basic'], noCard: true, gift: [1254],
        rewardText: 'Ao vencer os <b>3 decks</b> seguidos: a carta <b>in love wit you (Basic)</b> + moedas conforme a nota. Perder um deck só repete aquele deck.',
        stages: [
          { intro: 'Ufa, que correria! Apesar da derrota eu estou radiante: despistamos o Akira, e foi graças a você! Agora quero te passar um conceito importante: ARQUÉTIPOS DE CARTA. Cada carta tem um perfil de atributos: as EQUILIBRADAS têm médias parecidas em tudo, as VERSÁTEIS se destacam em mais de um atributo, e as CANHÕES DE VIDRO são fortíssimas em um atributo e fracas nos outros. A minha in love wit you (Basic) é uma canhão de vidro: FREEZE 12 e quase nada no resto! E contra cada perfil existe uma estratégia. A primeira: ATACAR O PONTO FRACO. Você leva só a Lesson by DJ e o RANDOM. Eu começo a rodada, e você força o Random: o dado vai fugir do meu FREEZE e cair numa skill em que você vence!',
            introMood: 2, enemy: { name: 'Yuni', av: 'c16', songs: [1254], specs: [] }, botStart: true, botSkill: 4, randFavor: true,
            rules: { songs: 1, specs: 1, lv: ['Beginner'], only: [1358], text: 'só a <b>Lesson by DJ</b> e o especial <b>Random</b>' }, loan: ['rand'], specsOnly: ['rand'],
            stageWin: 'Viu só? Uma carta fraquinha virou a mesa! Contra uma canhão de vidro, fuja da skill forte dela: o Random tira a disputa do FREEZE e leva a rodada para onde ela é frágil.' },
          { intro: 'Segunda estratégia: USAR A FORÇA DELA CONTRA ELA! Agora você leva só 1 carta de nível 01, a que você quiser, e o Reverse. Eu começo a rodada e vou sempre de FREEZE, a minha skill mais forte. Como a minha carta é canhão de vidro, o meu ponto forte é enorme, e o Reverse troca as skills das nossas cartas: o meu FREEZE passa a ser seu. Pense bem antes de escolher a sua carta!',
            introMood: 0, botStart: true, botSkill: 4, randFavor: false,
            rules: { songs: 1, specs: 1, lv: ['Beginner'], lvn: [1], text: '<b>1 carta de nível 01</b> à sua escolha e o especial <b>Reverse</b>' }, loan: ['rev'], specsOnly: ['rev'],
            stageWin: 'Isso! O Reverse transformou o meu ponto forte na sua vitória. Quanto mais extrema é a canhão de vidro, mais o Reverse rende.' },
          { intro: 'Terceira e última estratégia: o DESGASTE! Uma canhão de vidro tem um único trunfo, e ele pode ser corroído. Agora você leva 5 cartas Beginner e pelo menos uma carta que enfraqueça a minha carta ou fortaleça as suas. Eu começo a rodada e uso sempre FREEZE. Repare: a carta que vence uma rodada perde pontos igual ao valor da skill da carta que derrotou. Então escolha bem as suas cartas, enfraqueça a minha ao máximo e continue até eu perder!',
            introMood: 0, botStart: true, botSkill: 4, randFavor: false,
            rules: { songs: 5, specs: 3, lv: ['Beginner'], text: '<b>5 cartas Beginner</b> e <b>até 3 especiais</b> que enfraqueçam a carta dela ou fortaleçam as suas' }, loan: ['thaw'],
            specsOnly: ['thaw', 'slow', 'speed', 'nojump', 'worm', 'mine', 'surv', 'cc_player'] },
        ] },
      { id: 'c6m3', name: 'Cartas Especiais',
        intro: 'Agora que você já entende os arquétipos das cartas de música, vamos às ESPECIAIS! Elas também têm perfis: existem as de UPGRADE, que fortalecem as suas cartas; as de NERF, que enfraquecem as do rival; as de EFEITO ÚNICO, que valem só naquela rodada; as DURADOURAS, que seguem valendo pela partida; as que dependem de SORTE; as SITUACIONAIS, que só brilham na hora certa... A minha coleção costuma seguir dois arquétipos: EFEITO RESIDUAL, cartas que machucam ou travam o rival ao longo da partida, e cartas que afetam OUTRAS ESPECIAIS. Para você ver isso na prática, eu vou com 10 cartas Difficult e 6 especiais. Você leva 10 cartas Beginner ou Basic e 6 especiais. Bora!',
        enemy: { name: 'Yuni', av: 'c16', songs: [1022, 1002, 1012, 1207, 1178, 1007, 1242, 1032, 1037, 1120], specs: ['again', 'ggen', 'madyuni', 'flame', 'pform', 'risky'] }, // Difficult: Bad Girls · Butterfly · Kung Fu Fighting · Under the Sky · Hunting for you · Have You Never Been Mellow · Party Lights · Brilliant 2U · e-motion · Secret Rendez-vous. Especiais: One More Time, G-Genius, Mad Yuni, Flaming Victory, In Perfect Form, Unbelievable...
        botAI: 'yuni2', // ver yuniSp2 em ui.js
        rules: { songs: 10, specs: 6, lv: ['Beginner', 'Basic'], text: '<b>10 cartas</b> Beginner ou Basic que você tem e <b>6 especiais</b>' },
        chipLv: ['Difficult'], noCard: true, drawCards: 2, pickSpecial: ['again', 'ggen', 'madyuni', 'flame', 'pform', 'risky'], bonusSpecial: true,
        rewardText: '1ª vitória: <b>2 cartas Difficult</b> da Yuni (sorteadas entre as 10) + <b>1 carta especial à sua escolha</b> entre as 6 + <b>mais 1 das 6</b> (sorteada) + moedas conforme a nota.' },
      { id: 'c6m4', name: 'Rota de Fuga',
        intro: 'Psiu! Ouvi passos... é o Akira, ele está chegando! Preciso de uma ROTA DE FUGA, e você vai me ajudar a treinar: manter uma única carta viva usando as cartas especiais certas. Você vai só com a Lesson by DJ e três especiais que eu te empresto: Reverse, Babylon e Zero. Eu vou com três cartas Hunting for you (Beginner) e abro com a minha Flaming Victory na primeira rodada. Aguente firme, escape e vença!',
        enemy: { name: 'Yuni', av: 'c16', songs: [1176, 1176, 1176], specs: ['flame'] }, // 3× Hunting for you (Beginner). Especial: Flaming Victory na 1ª rodada
        botPlan: [{ sp: 'flame', first: true }], // você começa escolhendo a skill
        rules: { songs: 1, specs: 3, lv: ['Beginner'], only: [1358], text: 'só a <b>Lesson by DJ</b> e os especiais emprestados <b>Reverse, Babylon e Zero</b>' },
        loan: ['rev', 'cc_player', 'surv'], specsOnly: ['rev', 'cc_player', 'surv'],
        chipLv: ['Beginner'], noCard: true, gift: [1047],
        rewardText: '1ª vitória: a carta <b>HERO (Difficult 08)</b> de presente + moedas conforme a nota.' },
      { id: 'c6m5', name: 'BOSS FIGHT', boss: true, chapterEnd: true,
        intro: 'Shhh! Chegou a hora do meu desafio final... e o Akira está bem atrás de nós! Mas eu não vou fugir desta partida. Vou com 15 cartas e 7 especiais: as minhas seis de sempre e também a minha carta, a YUNI! Prepare-se, porque quando as minhas músicas favoritas entrarem na pista, eu fico com tudo. Você leva 15 cartas Beginner ou Basic e 7 especiais. Vamos nessa, nos divertir enquanto dá tempo!',
        enemy: { name: 'Yuni', av: 'c16', songs: [1241, 1350, 1322, 1327, 1201, 1017, 1151, 1229, 1319, 1534, 1538, 1533, 1537, 1532, 1536], specs: ['again', 'ggen', 'madyuni', 'flame', 'pform', 'risky', 'cc_c16'] }, // Party Lights Bas 04 · Kyoufuu all back Bas 04 · Dadadada Bas 05 · BI Bas 09 · Polovtsian Beg 03 · Make it better Dif 09 · Kiss Kiss Kiss Dif 07 · Vem Brincar Dif 07 · Bad Apple Dif 08 · Yuni's Nocturnal Days Beg 03 / Sparkle Dreams Beg 03 · Yuni's Bas 06 / Sparkle Bas 08 · Yuni's Dif 10 / Sparkle Dif 13
        botAI: 'yuni2', // como a missão 3, mas ao chegar a 1ª música temática ela ativa a carta Yuni (ver yuniSp2)
        rules: { songs: 15, specs: 7, lv: ['Beginner', 'Basic'], text: '<b>15 cartas</b> Beginner ou Basic que você tem e <b>7 especiais</b>' },
        chipLv: ['All'], noCard: true, giveChars: ['c16'], giveRandomSpecial: ['again', 'ggen', 'madyuni', 'flame', 'pform', 'risky'],
        drawPools: [[1534, 1538], [1533, 1537], [1201], [1241, 1350, 1322, 1327], [1017, 1151, 1229, 1319]], // 1 Beginner e 1 Basic das temáticas · 1 Beginner, 1 Basic e 1 Difficult das demais
        rewardText: 'BOSS: a personagem <b>Yuni</b> com a carta Yuni, <b>mais 1 especial</b> da Yuni (sorteado), <b>1 Beginner e 1 Basic</b> das músicas temáticas dela e <b>1 Beginner, 1 Basic e 1 Difficult</b> das demais (sorteadas).' },
    ],
  }];
  // Missão 4 da Ruby: só vale a carta Basic que veio das missões 1 a 3 dela
  chapters[3].missions[3].rules.only = chapters[3].missions.slice(0, 3).flatMap(x => x.enemy.songs);
  // BOSS da Ruby: Beginner latinas/de praia (menos as que só vêm da recompensa dela) + as Basic dos decks da Ruby nas missões 1 a 4
  chapters[3].missions[4].rules.only = [...LAT_BEACH_BEG.filter(id => !LAT_OUT.includes(SONG_BY_ID[id].n)), ...chapters[3].missions.slice(0, 4).flatMap(x => x.enemy.songs)];
  // Deck do inimigo da missão. 'starters' = as cartas de nível 1 que o jogador NÃO escolheu no tutorial
  // 'leftover' = as cartas de nível 1 que sobraram (nem escolhidas pelo jogador, nem ganhas na missão 1) + `extra` (ex.: BAG, nível 2)
  const leftover = m => { const p = Player.state.story.picks || [], won = (Player.state.missions.c1m1 || {}).card; let s = STARTERS.filter(id => !p.includes(id) && id !== won); if (s.length !== STARTERS.length - 3) s = STARTERS.filter(id => !Player.has(id)).slice(0, 2); return s.concat(m.enemy.extra || []); };
  const enemy = m => { let s = m.enemy.songs; if (s === 'leftover') return { ...m.enemy, songs: leftover(m) }; if (s === 'starters') { const p = Player.state.story.picks || []; s = STARTERS.filter(id => !p.includes(id)); if (s.length !== STARTERS.length - 2) s = STARTERS.filter(id => !Player.has(id)).slice(0, 3); } return { ...m.enemy, songs: s }; };
  const all = () => chapters.flatMap(c => c.missions.map(m => ({ ...m, chapter: c.id })));
  const byId = id => all().find(m => m.id === id) || null;
  // Missão aberta: a 1ª sempre; as outras depois de vencer a anterior
  function isOpen(m) { const l = all(), i = l.findIndex(x => x.id === m.id); return i === 0 || !!(Player.state.missions[l[i - 1].id] || {}).done; }
  // Cartas do jogador que valem na missão
  const legal = m => SONGS.filter(s => Player.has(s.id) && m.rules.lv.includes(s.lv) && (!m.rules.only || m.rules.only.includes(s.id)) && (!m.rules.lvn || m.rules.lvn.includes(s.lvn)) && !(m.rules.exclude || []).includes(s.id));
  const deckSize = m => Math.min(m.rules.songs, legal(m).length);
  // Especiais que o jogador pode levar: os que possui + os emprestados pela missão
  const specPool = m => { const all = [...new Set([...SPEC_KEYS.filter(k => Player.hasSpecial(k)), ...SPEC2_KEYS.filter(k => Player.hasSpecial(k)), ...CHAR_SPEC_KEYS.filter(k => Player.hasChar(SPECIALS[k].char)), ...(m.loan || [])])]; const r = (m.specsOnly ? all.filter(k => m.specsOnly.includes(k)) : all).filter(k => !(m.specsBan || []).includes(k)), ch = m.specsFromPick && (Player.state.story.picked || {})[m.specsFromPick]; return typeof ch === 'string' && r.includes(ch) ? [ch] : r; }; // specsFromPick: só vale o especial que o jogador escolheu naquela missão // especiais que o jogador possui (inclui cartas de personagem já desbloqueadas) + emprestados; specsOnly restringe a lista
  const specSize = m => Math.min(m.rules.specs, specPool(m).length);
  return { chapters, enemy, specPool, specSize, STARTERS, LESSON, L1, all, byId, isOpen, legal, deckSize };
})();
