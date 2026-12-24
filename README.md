# DECK DECK REVOLUTION — Protótipo

Abra `index.html` no navegador (Chrome/Edge/Firefox). Não precisa de servidor.

## Estrutura
- `index.html`, `css/style.css`
- `js/data.js` (43 músicas, 11 especiais) · `js/engine.js` (regras, sem DOM) · `js/ui.js` (telas) · `js/audio.js`
- `assets/cards/` – cartas (WebP) + `verso.webp`
- `assets/ui/` – logo oficial e elementos visuais (fundo, foguete, nuvens, planetas, gauge ENERGY, julgamentos, notas, banners de fase, botões)
- `assets/fonts/` – Archivo Black e Fira Sans (OFL)
- `assets/audio/` – músicas e efeitos (ver "Créditos")

## Telas
1. **Abertura** ("Pressione START") → **Menu** (Jogar / Como jogar).
2. **Deck builder** – abas Músicas/Especiais, cartas ordenadas por Level, preview ampliado à esquerda.
3. **Batalha** – READY, barras ENERGY (cartas vivas de cada lado, vira arco-íris com 12/12 e pisca vermelho com ≤3), julgamentos (Marvelous/Perfect/Great/Good/Miss/N.G.) a cada rodada.
4. **Resultados** – STAGE CLEARED/FAILED, nota (AAA…E), estrelas e estatísticas.
Header: ⌂ Menu, ↻ Reiniciar (com confirmação), ♪ Música, ◖)) Efeitos.

## Regras implementadas
- Deck: 12 músicas + 5 especiais. Quem não tem carta ativa compra a do topo do deck.
- Quem ataca escolhe a skill (você começa; depois, quem vencer a rodada). Maior valor vence.
- Perdedora → cemitério. Vencedora perde, **permanentemente**, nessa skill o valor da carta adversária e **continua ativa até ser derrotada**; só quem perdeu compra a próxima carta (`engine.js`).
- Empate na skill: desempate por **Level**, depois **Max Combo**, depois **BPM** (maior). Se tudo empatar (**empate técnico**), as duas cartas vão ao cemitério.
- Antes da revelação cada lado pode usar 1 especial (o Bot decide em segredo antes de você). A skill e o especial só valem ao CONFIRMAR; ◀ Voltar refaz a escolha da skill.
- Vence quem mandar as 12 músicas do adversário ao cemitério.
- Valores alterados (dano acumulado, Shock Arrow, especiais) aparecem em marcadores sobre os atributos da carta: vermelho = reduzido, verde = bônus.

## Interpretações de regras ambíguas (fáceis de mudar em `engine.js`)
- **Ordem dos efeitos:** Nerfando → Revés → penalidades (Slow Down, Speed Up, Sem Pular, Descongelar, Shock Arrow) → bônus (Shock +1, Earthworm, Sobrevida, Duo). Valores não ficam abaixo de 0.
- **Nerfando:** arredonda para baixo e afeta as duas cartas (exceto Beginner/Basic).
- **Shock Arrow (duradouro):** vale pelo resto da partida (`MINE_DURATION` em `data.js`): suas músicas ⚡ ganham +1 em tudo e a música do rival com AIR = 0 perde 2 na maior skill, a cada rodada.
- **Revés:** se os dois jogarem, o efeito se anula.
- **Sobrevida (Zero) permanente:** ao ser usada, toda skill com valor 0 da sua carta ativa ganha +2 e fica assim até a carta cair.
- **Efeitos permanentes:** Boost (−3 CHAOS), Brakes (−3 VOLTAGE), Jump Off (−3 AIR), Freeze Off (−3 FREEZE) e Waves (+3 TRICKS) ficam gravados na carta ativa (o redutor, na do oponente; Waves, na sua) até ela cair, nunca abaixo de 0. Os marcadores vermelho/verde continuam aparecendo nas rodadas seguintes. Tabela em `PERM` (`data.js`).
- **Fantastic Duo:** soma a skill da 2ª carta e zera essa skill nela; se a principal cair, a 2ª vira a carta ativa; senão volta ao topo do deck.
- **Segunda Chance:** sua carta atual volta ao deck, que é embaralhado, e você compra outra.

## Créditos e licença dos assets
- Visual (fundo, foguete, nuvens, planetas, gauge ENERGY, julgamentos, notas, banners, botões do menu) e sons de interface/BGM de menu, deck builder e resultados vêm do tema **PROJECT WORLD** (SchneiderAFX, Curilang), baseado em DanceDanceRevolution/KONAMI.
- Pelo README do tema: **não usar em locais/arcades públicos, não usar com fins monetários e não usar para ofender terceiros**. Este protótipo é só para teste interno; revise essas condições antes de qualquer divulgação.
- `bgm_battle.mp3` e os efeitos `deal`, `flip`, `win`, `lose`, `tie`, `special` foram sintetizados para o protótipo (originais).
- Fontes: Archivo Black e Fira Sans (SIL Open Font License).

## Julgamentos e EX Score
Do ponto de vista do jogador, a cada rodada (`engine.js`, final de `resolve`):
- **Marvelous** vitória com margem ≥ 5 · **Perfect** margem 2–4 · **Great** margem 1 · **Good** vitória por desempate (Level/Max Combo/BPM) · **Miss** derrota ou empate técnico.
- **O.K. / N.G.** só em rodadas de **FREEZE** (a skill "hold"), somados ao julgamento acima: O.K. se você vence, N.G. se perde.
- **EX Score** = 4×Marvelous + 3×Perfect + 2×Great + 1×Good + 0×Miss + 4×O.K. + 0×N.G. (tabela `EXPTS` em `data.js`).

## Layout mobile
O jogo é responsivo (mesmos arquivos, sem versão separada):
- **Celular em pé (≤ 700 px):** menu e builder em 3 colunas com lupa 🔍 em cada carta (toque na lupa ou na carta ativa abre o preview em tela cheia); batalha em coluna única com as duas cartas lado a lado, skills em grade 3×2, mão de especiais sempre visível e **barra de ação fixa no rodapé** (Confirmar / Voltar) ao alcance do polegar; a página rola sozinha até os especiais quando chega a hora de usá-los.
- **Celular deitado (altura ≤ 520 px):** batalha em duas colunas (cartas à esquerda; barras ENERGY, skills e especiais à direita); botões do menu lado a lado.
- **Toque:** sem efeitos de hover/som de hover, "TOQUE PARA COMEÇAR", alvos de toque ≥ 44 px, `100dvh` e áreas seguras (notch) respeitadas.
- Testado em 390×844, 844×390, 360×640 e 768×1024 (sem rolagem horizontal).

## Combo, Full Combo e bônus de nota
- **Lados:** as cartas em jogo trazem a etiqueta **BOT** (vermelho) ou **VOCÊ** (verde-menta) com moldura da mesma cor, e as barras de status seguem o mesmo código de cores.
- **Combo (estilo DDR):** sobe a cada rodada vencida (Marvelous, Perfect, Great ou Good) e zera em um Miss (derrota ou empate técnico). Aparece a partir de 2, com os números e o rótulo COMBO!!! do tema. A cor segue o pior julgamento da sequência atual: Marvelous (branco/rosa) → primeiro Perfect amarelo → primeiro Great verde → primeiro Good azul; ao quebrar, a nova sequência recomeça na cor de Marvelous.
- **Full Combo:** vitória sem perder nenhuma carta (nenhum Miss). O banner mostra o pior julgamento da partida: Marvelous Fullcombo, Perfect Fullcombo, Great Fullcombo ou Fullcombo (Good). A tela de resultados também mostra o **Max Combo**.
- **EX Score final:** EX Score × multiplicador da nota (`GRADE_MULT` em `data.js`): AAA ×10 (AAA e AAA-), AA ×5, A ×3, B ×2, C ×1,5, D ×1, E ×0 (os sinais + e − de cada letra contam como a mesma letra).

## Correção: cartas do Bot reveladas antes da hora
- **Causa:** a interface mostrava virada para cima qualquer carta ativa do Bot que sobrava de uma rodada. Isso vale para a carta vencedora (já revelada), mas não para a **2ª carta do Fantastic Duo**: quando a carta principal do Bot caía, a 2ª virava a ativa e aparecia aberta já no início da rodada seguinte, antes de você escolher a skill.
- **Correção:** o motor marca `seen` apenas nas cartas realmente reveladas (vencedoras). A 2ª carta do Duo promovida (e a carta comprada via Segunda Chance) fica oculta até a fase de revelação. Também: o preview lateral é limpo a cada rodada, e a troca de carta por Segunda Chance do Bot agora é virada com animação.

## Ordem do deck e tutorial
- **Ordem de escolha:** o seu deck não é embaralhado: a 1ª música escolhida é a 1ª carta da partida, e assim por diante (a mão de especiais também segue a ordem). No deck builder as cartas escolhidas ganham um número com essa ordem. O deck do Bot continua embaralhado; "Aleatório" sorteia a ordem; Revanche e Reiniciar mantêm a sua ordem. (A Segunda Chance continua embaralhando o deck, como diz a carta.)
- **Tutorial ("Como jogar")** – `js/tutorial.js`, 12 passos com as cartas Firestorm, Kyoufuu all back e Reverse Mode. Usa o motor real (`Eng.resolve`), então os números são os da regra: objetivo e barra ENERGY, anatomia da carta, escolher a skill (ação obrigatória), especiais, revelação e dano permanente, julgamentos e combo, o Bot atacando, usar o Reverse Mode (ação obrigatória), dicas finais. Funciona em PC e celular; ◀ Anterior / Próximo ▶ e o botão Menu saem a qualquer momento.

## Ajustes finos de layout (PC)
- **Deck builder:** o painel ocupa a altura da tela (proporção fixa em qualquer monitor), com **5 cartas por fileira** (as cartas crescem com a tela) e **rolagem interna** com barra própria; título, abas e botões ficam fixos. No celular continua em 3 colunas.
- **Batalha:** "ROUND" no topo do espaço central (fonte maior); abaixo, uma área centralizada para combo, julgamentos e resultado da rodada. No canto inferior esquerdo, abaixo do preview, há o painel **Julgamentos** (Marvelous, Perfect, Great, Good, Miss, O.K., N.G.) e **MAX COMBO** em tempo real, com animação ao mudar. Só aparece em PC (≥ 1000 px de largura, ≥ 690 px de altura).
- Telas de PC menores (1280×720 a 1366×768) ganharam barras de status mais compactas para a batalha caber sem rolar.

## Groove Radar do deck (seleção de cartas)
- **PC:** painel fixo no canto inferior esquerdo, abaixo do preview. Soma, em tempo real, STREAM, VOLTAGE, CHAOS, AIR e FREEZE das músicas escolhidas e desenha o pentágono no padrão DDR (STREAM no topo, depois CHAOS, FREEZE, AIR e VOLTAGE no sentido horário; cor #02f5b2 do tema). Cada rótulo mostra o valor somado; o contorno externo (100%) é o "deck perfeito" (as 12 melhores cartas do catálogo naquela skill — `RAD_MAX` em `ui.js`, recalculado se o catálogo mudar).
- **TRICKS** fica fora do radar: rótulo + total à direita e 10 caveiras (a caveira enviada, convertida para branco/transparente em `assets/ui/radar/skull.png`). Regra: **uma caveira por faixa de 10 pontos** (0 = nenhuma · 1–10 = 1 · 11–20 = 2 · 21–30 = 3 …, até 10 caveiras; `TRICKS_PER_SKULL` em `data.js`).
- **Celular / janelas estreitas:** o radar entra no painel como bloco recolhível ("Groove Radar do deck ▾"). Em PC com altura < 680 px o radar é omitido para não espremer o preview.

## Mobile em paisagem
- No celular o jogo é jogado **na horizontal**. Em pé (celular, toque, ≤700px) aparece a tela "Gire o celular"; tablets e PCs não são afetados.
- No primeiro toque o jogo tenta tela cheia + travar a orientação em paisagem (Android/Chrome). O iOS Safari não permite travar, então depende da tela de aviso.
- Layouts próprios em paisagem: montagem de deck em 2 colunas (Groove Radar fixo à esquerda), batalha sem rolagem (cartas à esquerda; status, skills e especiais à direita), resultados em uma tela só. Testado de 568×320 até 932×430.

### Especiais na batalha (toque)
Cada especial da sua mão tem uma lupa 🔍 pequena no canto: toque nela para ver a carta ampliada (toque em qualquer lugar para fechar). Tocar na carta em si continua selecionando o especial.

## Fotos dos jogadores
Na tela de jogo cada HUD tem uma foto redonda embaixo do nome (Bot = robô azul, Você = bebê astronauta), em `assets/ui/avatar/`. Os demais itens (baralho, cemitério, especiais) ficam à direita da foto, em PC, tablet e celular em paisagem.

## Groove Radar na batalha
Cada lado (Bot e Você) tem um Groove Radar compacto junto da sua carta ativa: soma, em tempo real, STREAM/VOLTAGE/CHAOS/AIR/FREEZE das cartas **ainda vivas** (baralho + carta ativa + 2ª carta do Duo), já com os buffs/nerfs permanentes; TRICKS aparece em barra de caveiras (1 por faixa de 10). O contorno externo é o mesmo "deck perfeito" da montagem, então o radar encolhe conforme as cartas vão ao cemitério. PC: radar ao lado da carta. Tablet/celular em paisagem: abaixo da carta (no celular a arena ocupa toda a coluna esquerda e a mensagem desce para o rodapé). Código: `mkRadar` / `updateGameRadars` em `ui.js`.

### Tutorial no celular em paisagem
O "Como jogar" usa duas colunas: cena (cartas, ROUND, resultado) à esquerda; texto do passo, skills, mão de especiais e botão de ação à direita; Anterior/Próximo fixos embaixo. Passos sem cena (boas-vindas, julgamentos, dicas) usam a largura toda. Testado de 568×320 a 844×390, sem rolagem da página.

## Modos de jogo: SINGLE e VERSUS (online)
Em **JOGAR** o jogador escolhe o modo. **SINGLE** é o jogo contra o Bot. **VERSUS** é 2 jogadores online:
**Criar partida** mostra um PIN de 4 números; o outro jogador usa **Inserir PIN**. Depois de conectados, cada um monta o seu deck e clica em **Pronto**; a partida começa quando os dois estiverem prontos. O anfitrião ataca primeiro. A revanche precisa ser aceita pelos dois.
- **Transporte**: conexão direta navegador↔navegador (WebRTC) com [PeerJS](https://peerjs.com) (`js/vendor/peerjs.min.js`, MIT). O PIN é só o endereço da sala no servidor de encontro público do PeerJS (0.peerjs.com). Para usar um servidor próprio: `window.DDR_NET = {host, port, path, secure}` antes de carregar `js/net.js`.
- **Sincronização**: os dois navegadores rodam o mesmo motor (`engine.js`) com sorteios determinísticos (semente por lado, trocada no início). Só trafegam o deck, a skill, o especial de cada rodada e a revanche (`js/net.js`).
- **Limitações**: não há anti-cheat (cada navegador conhece o deck do outro; modo de confiança entre amigos); não há servidor TURN, então algumas redes (corporativas, 4G com NAT restrito) podem não conectar; depende do servidor público do PeerJS. No VERSUS não existe "◀ Voltar" depois de confirmar a skill. Se alguém sair ou a conexão cair, o outro jogador é avisado.

## Seleção de personagem
Depois de escolher o modo (SINGLE) ou de conectar (VERSUS) aparece a tela **Escolha seu personagem** (8 personagens em `assets/ui/avatar/`: `player`, `bot`, `c1`…`c6`). O escolhido vira o seu avatar no HUD da batalha e fica salvo no navegador (`localStorage`). No VERSUS o avatar viaja junto com o deck e aparece no HUD do adversário (valor validado contra a lista). No SINGLE o Bot usa o robô (ou o astronauta, se você escolher o robô). O tutorial continua usando os avatares padrão.

## Opções (menu inicial)
- **Configuração de tela**: *Automático* (padrão), *Widescreen* (16:9 · 16:10 · 21:9) ou *Quadrada* (4:3 · 5:4 · 3:2). No automático o jogo escolhe pela proporção da janela (largura/altura < 1,55 = quadrada). O perfil vale para janelas de PC (≥ 1000 px) e vira o atributo `body[data-prof]`; a arena da batalha (tamanho das cartas e do Groove Radar) passa a ser calculada pela largura realmente disponível. Em tablet/celular o layout compacto continua automático. Há também o botão **Tela cheia**.
- **Áudio**: volume de **Música** e de **Efeitos** (0–100 %, padrão 70 %; os botões ♪/◖)) do topo continuam silenciando).
- As escolhas ficam salvas no navegador (`localStorage`, chave `ddr-opts`).

## Modalidades
Antes de montar o deck (SINGLE e VERSUS) o jogador escolhe a modalidade: **Beginner, Basic, Difficult, Expert, Challenge** (só cartas daquele nível) ou **All** (todas). A escolha filtra o catálogo do montador, o botão Aleatório, o deck do Bot e o Groove Radar do deck. No VERSUS quem criou a sala escolhe e o convidado aguarda; o deck do adversário é validado contra a modalidade. Os rótulos (`assets/ui/diff/*.png`) foram extraídos das artes dos níveis; o "All" foi criado com uma fonte slab itálica semelhante.

## Modalidades
Depois do personagem (SINGLE e VERSUS) o jogador escolhe a modalidade, que limita as músicas disponíveis na montagem do deck (e no deck aleatório/do Bot): **Beginner, Basic, Difficult, Expert, Challenge** (só cartas daquele nível) ou **All** (todas). No VERSUS quem criou a sala escolhe e o convidado aguarda; os decks recebidos são validados contra a modalidade. Arte dos botões em `assets/ui/diff/<modo>_off.png` / `_on.png` (cor do nível a 75 % de opacidade ao selecionar (branco para All)).

## Cartas novas e filtro por versão
- **Catálogo:** 359 cartas (80 músicas × dificuldades Beginner/Basic/Difficult/Expert/Challenge) em `assets/cards/<versao>/<musica>-<dif>-<nivel>.webp` (ex.: `ddr-1st-mix/butterfly-bas-05.webp`), 20 versões, de 1st Mix a WORLD. Especiais em `assets/cards/especiais/`, carta da lição em `assets/cards/tutorial/` (ainda sem uso).
- **Dados:** `js/data.js` (`SONGS`, `META`, `VERSIONS`, `SPEC_FILE`). Cada carta tem `v` (versão) e `f` (arquivo); skills, Max Combo e BPM foram lidos das próprias imagens (OCR + conferência). Quando a carta mostra faixa de BPM (ex.: 143 - 172), vale o **maior** valor (desempate).
- **Filtro de versão** no montador de deck: faixa de logos (`assets/ui/versions/<versao>.png`) acima das cartas de música (especiais não entram). Clique filtra, novo clique limpa; versões sem cartas na modalidade escolhida ficam apagadas. "Aleatório" respeita a versão filtrada. Combina com as modalidades (Beginner…All).
- **Shock Arrow:** `SHOCK` aponta para Boom Boom Dollar (Challenge) e smooooch (Challenge), como antes.
- **Tutorial:** usa Firestorm (Expert) e Kyoufuu all back (Beginner) das novas cartas.

## Cache (GitHub Pages)
O `index.html` carrega CSS e JS com `?v=AAAAMMDDx`. **Ao subir mudanças no CSS/JS, troque esse valor** (em `index.html`, 7 ocorrências) para forçar os navegadores a baixarem os arquivos novos, evitando páginas com HTML novo e CSS/JS antigo.

## Tamanho de deck variável (base para o Modo História)
- `Eng.DEF = {songs, specs}` define o tamanho do deck (padrão 12 músicas + 5 especiais). `Eng.randomDeck(pool, n, ns)` aceita tamanhos diferentes.
- `setRules(n, ns)` (em `js/ui.js`) ajusta montagem de deck, validação, barras de vida e resultados para a partida/missão.
- Cada lado guarda `size` e `specMax`; vitória, barras, nota (rank) e tela de resultados usam esses valores.
- `Eng.exPct(S)` devolve o EX score em % do máximo possível da partida (`S.exMax`: 4 por rodada + 4 nas rodadas de FREEZE).

## Estado do jogador (passo 2)
- `js/player.js` (`Player`): cartas possuídas, moedas, missões, modos liberados e progresso da história, salvos em `localStorage` (`ddr-player`, com versão para migrações e validação de dados corrompidos).
- Operações: `give`, `giveMany`, `addCoins`, `spendCoins`, `unlock`, `drawCard` (só sorteia cartas que o jogador ainda não tem), `finishMission` (1ª vitória = carta do inimigo + moedas por faixa de EX%; repetição = moedas; derrota = mínimo). Valores em `Player.CFG`.
- A tela de modos lê `Player.modeOpen(...)`. Hoje só a Partida Rápida vem liberada.
- `js/dev.js`: painel de testes (Ctrl+Shift+D ou 3 toques no logo) para dar cartas/moedas, liberar modos e zerar o progresso. Remover ao publicar.

## Coleção (passo 3)
- `js/album.js` + tela `#album`: álbum por versão (20 versões com logo, contador e barra), detalhe com as músicas agrupadas e um espaço por dificuldade. Carta possuída = colorida; música conhecida mas carta faltando = escurecida; música desconhecida = `???`. Selo NOVA some ao ver a carta ou sair da versão. Aba "Cartas de efeito" mostra as 11 cartas especiais de efeito.
- Abre pelo botão Coleção do menu de modos quando `Player.modeOpen('coll')` (use o painel de testes: Ctrl+Shift+D).

## Passo 4 — Modo História (Capítulo 1)
- **`js/missions.js`** (`STORY`): capítulos/missões em dados — inimigo (nome, músicas, especiais), regras do deck do jogador (`songs`, `specs`, `lv`), `unlock` (modos liberados na 1ª vitória) e `gift` (cartas de brinde de fim de capítulo). Também define os 5 iniciais (`STARTERS`) e a carta `LESSON` (id 1358, "Lesson by DJ", versão `tutorial`).
- **`js/story.js`** (`Story`): 1ª vez em "Modo História" → tutorial → recebe Lesson by DJ → escolhe 2 de 5 → Coleção liberada → lista de missões. Cada missão: briefing → personagem → montador de deck **só com cartas que o jogador tem** e do nível permitido → batalha → recompensa (carta do inimigo que ele ainda não tem + moedas pelo % do EX score; derrota = moedas mínimas e nenhuma carta perdida).
- Partida Rápida só abre ao vencer a missão 5 (`unlock:['quick']`). Player passou para a versão 2 (a História já vem liberada; saves antigos migram).
- Especiais ainda não são colecionáveis: nas missões todos estão disponíveis.
- Valores provisórios para ajustar: `Player.CFG` (faixas de moedas), decks inimigos e iniciais em `missions.js`.

## Personagens
- `assets/ui/avatar/`: `player` (Babylon), `bot`, `c1`–`c6` e, na ordem de desbloqueio planejada, `c7` Rinon · `c8` Dark Pix · `c9` Blue Pix · `c10` Red Pix · `c11` Green Pix · `c12` Bonnie · `c13` Jenny · `c14` Zero · `c15` Rage · `c16` Yuni · `c17` Emi. Padrão: WebP 160×160 com fundo transparente, só do busto para cima (a seleção recorta em círculo).
- Liberados por missão (`giveChars` em `js/missions.js`; `Player.giveChar`). Hoje só o Babylon (fim do Capítulo 1).

## Capítulo 2 · Ginásio do Zero
- Líder: Zero (avatar `c14`). 4 desafios + duelo pela insígnia (5º). Hoje só o desafio 1 existe: `c2m1` "Sem baixas" (js/missions.js).
- Novo campo de regra `rules.only: [ids]`: restringe o jogador a essas cartas (aqui só a Across The Nightmare, 1126).
- Missão de fim de capítulo usa `chapterEnd: true` (c1m8).
- `c2m2` "Perfeição": objetivo `goal: { pfc: true }`: vencer sem perder carta e sem nenhum julgamento pior que Perfect (`!S.broke && S.gw <= 1`). Se vencer o duelo sem cumprir, a missão não conta e o modal explica o pior julgamento.
- `c2m3` "A carta Zero": empresta a carta especial Zero (chave `surv`, 'Sobrevida'); ela só vira do jogador ao fim do capítulo (a missão final do capítulo deve ter `giveSpecials: ['surv']`).
- `c2m4` "Desempate": `botStart: true` (o inimigo ataca primeiro) e `botSkill: 1` (sempre escolhe VOLTAGE). Ensina o desempate por Level (Across 7 × SAGA 4).
- `c2m5` BOSS FIGHT (fim do Cap. 2): 10 × 10 Beginner, o Zero só usa especiais na última carta (`specsFinal: true`). Recompensa: carta especial Zero/Sobrevida (`giveSpecials`), 3 cartas sorteadas do deck dele que o jogador não tem (`drawCards: 3`) e a STULTI (`gift`). `rewardText` substitui o texto de recompensa do briefing.
- Ao vencer a c2m5: personagem Zero (`giveChars: ['c14']`) e tela "escolha 2 de 5 cartas Basic" (`pickCards`). A escolha fica pendente no save (`story.pend`, `Player.setPend`) até o jogador confirmar, mesmo se recarregar a página.

## Cartas de personagem
- Arte em `assets/cards/especiais/char-*.webp` (Babylon, Rage, Disco, Gus, Louis); dados em `CHAR_CARDS` (js/data.js, chave = id do avatar, ids 300–304). Aparecem na aba "Cartas de efeito" da Coleção quando o personagem é liberado (`Player.hasChar`). Babylon vem ao fim do Cap. 1 (junto do personagem). O bônus (+1 em cada skill das músicas do nível indicado) ainda NÃO é aplicado nas partidas.
- Saves antigos: `grantBack()` (js/story.js) entrega ao carregar o que missões já concluídas deveriam ter dado (personagens, especiais, brindes) e avisa ao abrir o Modo História.
- Missões: a nota da partida (AAA/AA/A/B/C) define estrelas e moedas: C = 1★ e 50% · B = 2★ e 75% · A = 3★ e 80% · AA = 3★ e 90% · AAA = 3★ e 100%. Moedas da 1ª vitória = 20 × % da nota (`Player.CFG.maxCoins`). O % também é o "melhor" mostrado na lista.
- Save v3: migra recordes antigos em EX% para a nota (≥95 → AA 90 · ≥80 → B 75 · resto → C 50) e refaz as estrelas.
- Partida Rápida: modalidade só abre se o jogador (e, no VERSUS, também o adversário, via mensagem `lvs`) tiver cartas daquele nível; All abre com qualquer carta. No Single a contagem mostra só as cartas que o jogador possui.
