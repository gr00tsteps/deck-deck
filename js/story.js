// Modo História: tela de missões, tutorial do capítulo 1 (Lesson by DJ + escolha de 2 iniciais), montagem do deck da missão
// e recompensas. Os dados das missões ficam em js/missions.js; o estado do jogador, em js/player.js.
const Story = (() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let tut = false, reward = null, savedAv = null;
  const restoreAv = () => { if (savedAv) { myAv = savedAv; savedAv = null; } }; // o personagem escolhido na Partida Rápida volta ao sair da missão
  const LVC = { Beginner: '#10c7ff', Basic: '#ffde00', Difficult: '#e10c0b', Expert: '#0def0d', Challenge: '#d012f9', All: '#ffffff' };
  const star = n => '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i>';
  const cardImg = (id, w = 110) => `<img class="stc" src="${img(id)}" width="${w}" alt="${esc(SONG_BY_ID[id].n)}">`;
  const cur = () => MISSION && MISSION.m;

  /* ---------- entrada: 1ª vez = tutorial do capítulo 1; depois, a lista de missões ---------- */
  function enter() { if (Player.state.story.chapter) return open(); intro(); }
  async function intro() {
    const go = await modal(`<h3 class="stm">Capítulo 1 · A Primeira Lição</h3><div class="stbab"><img src="${bustSrc('player', 2)}" alt="Babylon"><p><b>Babylon:</b> Oi, oi! Seja bem-vindo! Eu sou o Babylon e vou te mostrar o caminho! Primeiro, uma lição: vem ver como as batalhas funcionam!</p></div><p>Ao concluir, você recebe a sua primeira carta, escolhe mais duas e libera o seu <b>álbum de cartas</b>.</p>`, [['Começar a lição ▶', true, 'big'], ['Voltar', false]]);
    if (go) { tut = true; startTutorial(); }
  }
  const inTut = () => tut;
  const leave = () => { tut = false; reward = null; restoreAv(); };
  async function tutorialDone() { // o jogador chegou ao fim da lição
    tut = false; Snd.play('start');
    Player.give(STORY.LESSON, 'story:c1');
    await modal(`<h3 class="stm">Você ganhou uma carta!</h3><div class="strow">${cardImg(STORY.LESSON, 150)}</div><p><b>${esc(SONG_BY_ID[STORY.LESSON].n)}</b> é a sua primeira carta. Agora escolha mais <b>2</b> entre as 5 cartas de nível 1. As 3 que sobrarem ficam com o Babylon, e serão o deck dele no primeiro duelo.</p>`, [['Escolher ▶', true, 'big']]);
    const sel = new Set(); let warn = '';
    for (;;) {
      const p = modal(`<h3 class="stm">Escolha 2 cartas</h3><div class="strow pick" id="stPick">${STORY.STARTERS.map(id => `<button class="stpk${sel.has(id) ? ' on' : ''}" data-id="${id}" aria-pressed="${sel.has(id)}">${cardImg(id, 104)}<small>${esc(SONG_BY_ID[id].n)}</small></button>`).join('')}</div><p class="stwarn">${warn || `Escolhidas: ${sel.size}/2`}</p>`, [['Confirmar ▶', true, 'big']]);
      $('#stPick').onclick = e => { const b = e.target.closest('.stpk'); if (!b) return; const id = +b.dataset.id; if (sel.has(id)) sel.delete(id); else if (sel.size < 2) sel.add(id); else return; Snd.play('select', 0.6);
        b.classList.toggle('on', sel.has(id)); b.setAttribute('aria-pressed', sel.has(id)); document.querySelectorAll('#stPick .stpk').forEach(x => !sel.has(+x.dataset.id) && x.classList.toggle('full', sel.size >= 2)); document.querySelector('.stwarn').textContent = `Escolhidas: ${sel.size}/2`; };
      await p; if (sel.size === 2) break; warn = 'Escolha exatamente 2 cartas para continuar.';
    }
    Player.giveMany([...sel], 'story:c1:start'); Player.setPicks([...sel]); Player.setChapter(1); Player.unlock('coll');
    await modal(`<h3 class="stm">Álbum liberado!</h3><div class="strow">${[STORY.LESSON, ...sel].map(id => cardImg(id, 96)).join('')}</div><div class="stbab"><img src="${bustSrc('player', 2)}" alt="Babylon"><p><b>Babylon:</b> Pronto, deu certo! Agora vamos duelar! Toda vez que você me ganhar, leva uma carta do meu deck, e o seu deck vai crescendo! Dá uma olhada na <b>Coleção</b>!</p></div>`, [['Ir para as missões ▶', true, 'big']]);
    open();
  }

  /* ---------- lista de missões ---------- */
  // Saves antigos: recompensas fixas (personagens, especiais, brindes) de missões já concluídas que o jogador ainda não recebeu
  let backNotice = null; // recompensas recuperadas ao carregar o save, avisadas na próxima vez que abrir o Modo História
  function grantBack() {
    if (Player.hasSpecial('surv') && !(Player.state.missions.c2m5 || {}).done) Player.revokeSpecial('surv'); // a carta Zero só é sua depois de vencer o BOSS FIGHT do Zero (corrige saves que a receberam antes)
    const got = { chars: [], specials: [], cards: [] };
    STORY.all().filter(m => (Player.state.missions[m.id] || {}).done).forEach(m => {
      if (m.unlockChapter) Player.setChapter(m.unlockChapter); // capítulo liberado por missão já concluída (saves antigos)
      (m.giveChars || []).forEach(k => Player.giveChar(k, 'backfill:' + m.id) && got.chars.push(k));
      (m.giveSpecials || []).forEach(k => Player.giveSpecial(k, 'backfill:' + m.id) && got.specials.push(k));
      (m.gift || []).concat(m.giveOnOpen || []).forEach(id => Player.give(id, 'backfill:' + m.id) && got.cards.push(id));
    });
    if (got.chars.length || got.specials.length || got.cards.length) backNotice = { chars: [...(backNotice ? backNotice.chars : []), ...got.chars], specials: [...(backNotice ? backNotice.specials : []), ...got.specials], cards: [...(backNotice ? backNotice.cards : []), ...got.cards] };
  }
  async function backfill() {
    grantBack(); const got = backNotice; backNotice = null; if (!got) return;
    const parts = [...got.chars.map(k => `personagem <b>${esc(AV_NAME[k])}</b>${CHAR_CARDS[k] ? ' e a carta de personagem' : ''}`), ...got.specials.map(k => `carta especial <b>${esc(SPECIALS[k].n)}</b>`), ...got.cards.map(id => `carta <b>${esc(SONG_BY_ID[id].n)}</b>`)];
    await modal(`<h3 class="stm">Recompensas recebidas</h3><p>Missões que você já concluiu rendem recompensas novas: ${parts.join(', ')}.</p>`, [['OK', true, 'big']]);
    drawModes();
  }
  function open() {
    backfill().then(() => pendingPick()).then(() => STORY.all().filter(m => m.pickSpecial && (Player.state.missions[m.id] || {}).done && !(Player.state.story.picked || {})[m.id]).reduce((p, m) => p.then(() => offerSpecial(m)), Promise.resolve()));
    abortGame(); playing = false; MISSION = null; VS = false; setRules(); tut = false; reward = null; restoreAv(); Snd.bgm('menu'); draw(); show('story');
  }
  function draw() {
    const st = Player.state, ms = STORY.all(), next = ms.find(m => STORY.isOpen(m) && !(st.missions[m.id] || {}).done);
    $('#stCoin').textContent = st.coins; $('#stCards').textContent = Player.count();
    $('#stList').innerHTML = STORY.chapters.filter(c => st.story.chapter >= +c.id.slice(1)).map(c => `<h3 class="stch">${esc(c.name)} · ${esc(c.title)}</h3>` + (c.missions.length ? '' : '<p class="hint">Os desafios deste capítulo ainda estão em construção.</p>') + c.missions.map(m => {
      const i = c.missions.findIndex(x => x.id === m.id), s = st.missions[m.id] || {}, open = STORY.isOpen(m), isNext = next && next.id === m.id;
      const chipSp = m.stages ? 0 : m.chipSpecs !== undefined ? m.chipSpecs : m.rules.specs >= 99 ? STORY.specPool(m).length : m.rules.specs; // informativos da lista (podem diferir das regras reais)
      const lvs = (m.chipLv || m.rules.lv).map(l => `<span class="stlv" style="--c:${LVC[l]}">${l}</span>`).join('');
      return `<button class="stm-row${s.done ? ' done' : ''}${isNext ? ' next' : ''}${m.boss ? ' boss' : ''}" data-m="${m.id}" ${open ? '' : 'disabled'}>
        <b class="stn">${i + 1}</b>
        <span class="stt"><em>${esc(m.name)}</em><small>vs ${esc(m.enemy.name)}</small></span>
        <span class="stch2">${m.stages ? `<span class="stlv n">${m.stages.length} DECKS</span>` : `<span class="stlv n">${m.rules.songs} música${m.rules.songs > 1 ? 's' : ''}</span>`}${m.goal ? '<span class="stlv n">PFC</span>' : ''}${chipSp ? `<span class="stlv n">${chipSp} especia${chipSp > 1 ? 'is' : 'l'}</span>` : ''}${lvs}</span>
        <span class="sts">${s.done ? `<span class="stars">${star(s.stars || 1)}</span><small>melhor ${Math.round(s.best)}%</small>` : open ? '<small>Nova</small>' : '<small>Bloqueada</small>'}</span></button>`;
    }).join('')).join('');
    const done = ms.filter(m => (st.missions[m.id] || {}).done).length;
    $('#stSub').textContent = `${done}/${ms.length} missões concluídas · cada vitória rende uma carta do inimigo e moedas pela sua nota.`;
  }
  // Missões em etapas (m.stages): cada etapa tem as suas regras/inimigo/diálogo; o progresso fica salvo em story.stg. eff() devolve a missão "efetiva" da etapa atual
  const eff = (m, i) => { if (!m || !m.stages) return m; i = Math.min(i === undefined ? ((Player.state.story.stg || {})[m.id] | 0) : i, m.stages.length - 1); const g = m.stages[i];
    return { ...m, ...g, enemy: { ...m.enemy, ...g.enemy }, rules: g.rules || m.rules, name: `${m.name} · Deck ${i + 1}/${m.stages.length}`, stageNo: i }; };
  async function brief(m) {
    m = eff(m);
    const pk = Player.state.story.picked || (Player.state.story.picked = {});
    if (m.pickOnOpen && !pk[m.id]) { pk[m.id] = 1; Player.setPend(m.pickOnOpen); await pendingPick(); } // escolha de cartas oferecida ao abrir a missão
    const gv = (m.giveOnOpen || []).filter(id => !Player.has(id));
    if (gv.length) { gv.forEach(id => Player.give(id, 'open:' + m.id)); await modal(`<h3 class="stm">Presente!</h3><div class="stbab"><img src="${bustSrc(m.enemy.av || 'bot', 2)}" alt="${esc(m.enemy.name)}"><p><b>${esc(m.enemy.name)}:</b> Toma, é pra você! Cuida bem delas, tá?</p></div><div class="strow">${gv.map(id => cardImg(id, 96)).join('')}</div>`, [['OK', true, 'big']]); drawModes(); }
    const st = Player.state.missions[m.id] || {}, legal = STORY.legal(m), n = STORY.deckSize(m), lvs = m.rules.lv.join(' / ');
    const rw = st.done ? 'Repetir a missão rende moedas (mais se você superar o seu recorde).' : m.rewardText ? m.rewardText : (m.noCard ? '1ª vitória: ' + (m.giveSpecials ? '<b>carta especial ' + m.giveSpecials.map(k => esc(SPECIALS[k].n)).join(', ') + '</b>' : '') + ' + moedas conforme a nota.' : '1ª vitória: <b>1 carta nova</b> do deck do inimigo' + (m.giveSpecials ? ' + <b>carta especial ' + m.giveSpecials.map(k => esc(SPECIALS[k].n)).join(', ') + '</b>' : '') + ' + moedas conforme a nota.') + (m.unlock ? ' Libera: <b>Partida Rápida</b>.' : '') + (m.gift ? ' Brinde de fim de capítulo: <b>' + m.gift.length + (m.gift.length > 1 ? ' cartas' : ' carta') + '</b>.' : '') + (m.giveChars ? ' Libera o personagem <b>' + m.giveChars.map(k => esc(AV_NAME[k])).join(', ') + '</b>' + (m.giveChars.some(k => CHAR_CARDS[k]) ? ' e a carta de personagem' : '') + '.' : '') + (m.unlockChapter ? ' Libera o <b>Capítulo ' + m.unlockChapter + '</b>.' : '');
    const en = STORY.enemy(m), go = await modal(`<h3 class="stm">${esc(m.name)}</h3><div class="stbab"><img src="${bustSrc(m.enemy.av || 'bot', m.introMood || 0)}" alt="${esc(m.enemy.name)}"><p><b>${esc(m.enemy.name)}:</b> ${esc(m.intro)}</p></div><p class="stinfo">Inimigo: <b>${esc(m.enemy.name)}</b> (${en.songs.length} músicas${m.enemy.specs.length ? ', ' + m.enemy.specs.length + (m.enemy.specs.length > 1 ? ' especiais' : ' especial') : ''})<br>Seu deck: <b>${n} música${n > 1 ? 's' : ''}</b> · <b>${STORY.specSize(m)}</b> especia${STORY.specSize(m) === 1 ? 'l' : 'is'}${m.loan ? ' (emprestado pelo ' + esc(m.enemy.name) + ')' : ''} · ${m.rules.only ? 'só a carta <b>' + esc(SONG_BY_ID[m.rules.only[0]].n) + '</b> (' + SONG_BY_ID[m.rules.only[0]].lv + ' ' + SONG_BY_ID[m.rules.only[0]].lvn + ')' : m.rules.text ? m.rules.text : 'só cartas ' + lvs}${n < m.rules.songs ? `<br><span class="stwarn">${m.rules.only ? 'Você ainda não tem a carta obrigatória desta missão.' : 'Você tem só ' + legal.length + ' carta(s) válida(s); o deck será menor.'}</span>` : ''}</p>${m.goal ? `<p class="stinfo">Objetivo: ${m.goal.text}.</p>` : ''}<p class="stinfo">${rw}</p>`,
      [['Montar deck ▶', true, 'big'], ['Voltar', false]]);
    if (go) start(m);
  }
  $('#stList').onclick = e => { const b = e.target.closest('.stm-row'); if (!b || b.disabled) return; const m = STORY.byId(b.dataset.m);
    Snd.play('screen');
    brief(m); };
  $('#stBack').onclick = () => { drawModes(); show('modes'); Snd.bgm('menu'); };

  /* ---------- montagem do deck e batalha ---------- */
  function start(m) {
    MISSION = { m }; VS = false; setRules(STORY.deckSize(m), STORY.specSize(m)); pick.s.clear(); pick.e.clear(); VER = null; (m.loan || []).slice(0, STORY.specSize(m)).forEach(k => pick.e.add(k)); // especial emprestado já vem selecionado
    if (!savedAv) savedAv = myAv; myAv = 'arrow'; // História: personagem fixo (os outros serão liberados por capítulo)
    Snd.play('start'); Snd.bgm('build'); lockBuilder(false); applyMode(); show('build'); refresh();
  }
  const pool = () => (cur() ? STORY.legal(cur()) : []);
  const specPool = () => (cur() ? STORY.specPool(cur()) : []);
  const hint = ok => `Missão "${cur().name}" vs ${cur().enemy.name}: ${DECK} música${DECK > 1 ? 's' : ''}${NSPEC ? ' e ' + NSPEC + ' especia' + (NSPEC > 1 ? 'is' : 'l') : ''} (${cur().rules.text ? cur().rules.text.replace(/<\/?b>/g, '') : 'só cartas ' + cur().rules.lv.join('/') + ' que você possui'}${(cur().loan || []).length ? '; especial emprestado: ' + cur().loan.map(k => SPECIALS[k].n).join(', ') : ''}). ${ok ? 'Deck completo! Clique em "Iniciar missão".' : `Faltam ${DECK - pick.s.size} música(s)${NSPEC - pick.e.size > 0 ? ' e ' + (NSPEC - pick.e.size) + ' especial(is)' : ''}.`}`;

  /* ---------- fim da partida ---------- */
  function finish(r) {
    if (cur() && cur().stages && r === 'P' && cur().stageNo < cur().stages.length - 1) { // etapa intermediária vencida: só avança (sem recompensa até a última)
      const m = cur(), st = Player.state.story; (st.stg || (st.stg = {}))[m.id] = m.stageNo + 1; Player.save(); return { stage: true, m, next: eff(STORY.byId(m.id)) };
    }
    const m = cur(), duel = r === 'P', goalMiss = duel && !!(m.goal && m.goal.pfc && (S.broke || S.gw > 1)), win = duel && !goalMiss, tier = gradeTier(r), letter = GRADE_LETTER(tier), pct = { AAA: 100, AA: 90, A: 80, B: 75, C: 50 }[letter] || 0, res = Player.finishMission(m.id, { win, pct, pool: STORY.enemy(m).songs, cardReward: !m.noCard }), extra = { cards: [], modes: [], specials: [], chars: [] };
    if (win && res.firstClear) {
      (m.unlock || []).forEach(k => { if (!Player.modeOpen(k)) { Player.unlock(k); extra.modes.push(k); } });
      if (m.drawLv) Object.entries(m.drawLv).forEach(([lv, n]) => { const pool = STORY.enemy(m).songs.filter(id => SONG_BY_ID[id].lv === lv); for (let i = 0; i < n; i++) { const c = Player.drawCard(pool); if (c === null) Player.addCoins(Player.CFG.fallbackCoins); else if (Player.give(c, 'mission:' + m.id)) extra.cards.push(c); } }); // N cartas sorteadas do deck do inimigo para cada dificuldade listada
      if (m.drawLevels) m.drawLevels.forEach(L => { const c = Player.drawCard(STORY.enemy(m).songs.filter(id => SONG_BY_ID[id].lvn === L)); if (c === null) Player.addCoins(Player.CFG.fallbackCoins); else if (Player.give(c, 'mission:' + m.id)) extra.cards.push(c); }); // 1 carta sorteada do deck do inimigo para cada nível listado
      if (m.drawPools) m.drawPools.forEach(pool => { const c = Player.drawCard(pool); if (c === null) Player.addCoins(Player.CFG.fallbackCoins); else if (Player.give(c, 'mission:' + m.id)) extra.cards.push(c); }); // 1 carta sorteada de cada grupo
      if (m.drawCards) { const pool = STORY.enemy(m).songs.filter(id => !(m.gift || []).includes(id)); for (let n = 0; n < m.drawCards; n++) { const c = Player.drawCard(pool); if (c === null) Player.addCoins(Player.CFG.fallbackCoins); else if (Player.give(c, 'mission:' + m.id)) extra.cards.push(c); } } // N cartas sorteadas do deck do inimigo (sem repetir as que já tem)
      (m.gift || []).forEach(id => Player.give(id, 'gift:' + m.id) && extra.cards.push(id));
      (m.giveChars || []).forEach(k => Player.giveChar(k, 'mission:' + m.id) && extra.chars.push(k));
      (m.giveSpecials || []).forEach(k => Player.giveSpecial(k, 'mission:' + m.id) && extra.specials.push(k));
      if (m.giveRandomSpecial) { const rest = m.giveRandomSpecial.filter(k => !Player.hasSpecial(k)); if (rest.length) { const k = rest[Math.random() * rest.length | 0]; Player.giveSpecial(k, 'mission:' + m.id) && extra.specials.push(k); } else Player.addCoins(Player.CFG.fallbackCoins); } // 1 especial sorteado entre os que o jogador ainda não tem
    }
    if (win && m.stages) { const st = Player.state.story; (st.stg || (st.stg = {}))[m.id] = 0; Player.save(); } // missão em etapas concluída: recomeça da etapa 1 nas repetições
    if (win && res.firstClear && m.unlockChapter) { Player.setChapter(m.unlockChapter); extra.chapter = m.unlockChapter; }
    if (win && res.firstClear && m.pickCards) Player.setPend(m.pickCards); // escolha de cartas fica pendente até o jogador confirmar
    extra.chapterEnd = win && res.firstClear && !!m.chapterEnd; extra.chapterNo = +String(m.chapter || 'c1').slice(1);
    return { m, res, extra, win, goalMiss, letter, worst: S.broke ? -1 : S.gw };
  }
  async function showReward(rw) {
    if (rw.stage) { const { m, next } = rw; const go = await modal(`<h3 class="stm">${esc(m.name)} concluído!</h3><div class="stbab"><img src="${bustSrc(m.enemy.av || 'bot', 1)}" alt="${esc(m.enemy.name)}"><p><b>${esc(m.enemy.name)}:</b> ${esc(m.stageWin || 'Muito bem!')}</p></div><p class="stinfo">Próximo: <b>${esc(next.name)}</b></p>`, [['Próximo deck ▶', true, 'big'], ['Voltar', false]]); if (go) await brief(STORY.byId(m.id)); return; }
    const { m, res, extra, win, goalMiss, letter, worst } = rw;
    const NAMES = { quick: 'Partida Rápida', rank: 'Rankeada', tour: 'Modo Torneio', coll: 'Coleção' };
    const lines = [];
    lines.push(`<p class="stinfo">Nota: <b>${letter}</b> (${Math.round(res.pct)}%)${win ? ` · <span class="stars">${star(res.stars)}</span>` : ''}</p>`);
    if (res.card !== null) lines.push(`<p>Nova carta!</p><div class="strow">${cardImg(res.card, 120)}</div><p><b>${esc(SONG_BY_ID[res.card].n)}</b> · ${SONG_BY_ID[res.card].lv} ${SONG_BY_ID[res.card].lvn}</p>`);
    else if (win && res.firstClear && !m.noCard) lines.push('<p>Você já tem todas as cartas desse inimigo, então a recompensa virou moedas.</p>');
    lines.push(`<p class="stcoins">+${res.coins} moedas</p>`);
    if (extra.specials.length) lines.push(`<p>Nova carta especial!</p><div class="strow">${extra.specials.map(k => `<img class="stc" src="${img(SPECIALS[k].id)}" width="120" alt="${esc(SPECIALS[k].n)}">`).join('')}</div><p><b>${esc(extra.specials.map(k => SPECIALS[k].n).join(', '))}</b></p>`);
    if (extra.cards.length) lines.push(`<p>Cartas recebidas:</p><div class="strow">${extra.cards.map(id => cardImg(id, 96)).join('')}</div>`);
    if (extra.chars.length) lines.push(`<p>Novo personagem${extra.chars.some(k => CHAR_CARDS[k]) ? ' e carta de personagem' : ''}!</p><div class="strow">${extra.chars.map(k => `<img class="stc stcav" src="${bustSrc(k, 2)}" width="96" height="96" alt="${esc(AV_NAME[k])}">${CHAR_CARDS[k] ? `<img class="stc" src="${img(CHAR_CARDS[k].id)}" width="120" alt="Carta ${esc(CHAR_CARDS[k].n)}">` : ''}`).join('')}</div><p><b>${esc(extra.chars.map(k => AV_NAME[k]).join(', '))}</b> já pode ser escolhido na Partida Rápida.</p>`);
    extra.modes.forEach(k => lines.push(`<p class="stunl">🔓 ${NAMES[k]} liberada!</p>`));
    if (extra.chapterEnd) lines.push(`<p class="stunl">Capítulo ${extra.chapterNo} concluído!${extra.chapter ? ' Capítulo ' + extra.chapter + ' desbloqueado!' : ''}</p>`);
    await modal(`<h3 class="stm">${win ? 'Missão cumprida!' : 'Tente de novo'}</h3><div class="stbab"><img src="${bustSrc(m.enemy.av || 'bot', win ? 1 : 2)}" alt="${esc(m.enemy.name)}"><p><b>${esc(m.enemy.name)}</b></p></div>${win ? '' : goalMiss ? `<p>Você venceu o duelo, mas o desafio pedia <b>Perfect Full Combo</b>. Pior julgamento da partida: <b>${['Marvelous', 'Perfect', 'Great', 'Good'][worst] || 'Miss'}</b>. Vença cada rodada por uma margem de pelo menos 2 pontos.</p>` : '<p>Nenhuma carta foi perdida. Ajuste o deck e volte à pista.</p>'}${lines.join('')}`, [['OK', true, 'big']]);
    drawModes();
    await pendingPick();
    if (win && res.firstClear && m.pickSpecial) await offerSpecial(m);
  }
  // Escolha de 1 carta especial entre as do inimigo (m.pickSpecial); registra em story.picked para não repetir
  async function offerSpecial(m) {
    const st = Player.state.story; st.picked = st.picked || {}; if (st.picked[m.id]) return;
    const ks = m.pickSpecial.filter(k => !Player.hasSpecial(k)); let sel = null, warn = '';
    if (ks.length) {
      for (;;) {
        const p = modal(`<h3 class="stm">${esc(m.enemy.name)} dá o braço a torcer</h3><p>Escolha <b>1 carta especial</b> para ficar com você:</p><div class="strow pick" id="stPick">${ks.map(k => `<button class="stpk${sel === k ? ' on' : ''}" data-k="${k}" aria-pressed="${sel === k}"><img class="stc" src="${img(SPECIALS[k].id)}" width="104" alt="${esc(SPECIALS[k].n)}"><small>${esc(SPECIALS[k].n)}</small></button>`).join('')}</div><p class="stwarn">${warn || 'Toque numa carta para escolher.'}</p>`, [['CONFIRMAR', true, 'big']]);
        $('#stPick').onclick = e => { const b = e.target.closest('.stpk'); if (!b) return; sel = b.dataset.k; Snd.play('select', 0.6); document.querySelectorAll('#stPick .stpk').forEach(x => { x.classList.toggle('on', x.dataset.k === sel); x.setAttribute('aria-pressed', x.dataset.k === sel); }); document.querySelector('.stwarn').textContent = SPECIALS[sel].n + ': ' + SPECIALS[sel].d; };
        await p; if (sel) break; warn = 'Escolha uma carta para continuar.';
      }
      Player.giveSpecial(sel, 'pick:' + m.id); Snd.play('start');
      await modal(`<h3 class="stm">Carta especial nova!</h3><div class="strow"><img class="stc" src="${img(SPECIALS[sel].id)}" width="120" alt="${esc(SPECIALS[sel].n)}"></div><p><b>${esc(SPECIALS[sel].n)}</b> já está na sua coleção.</p>`, [['OK', true, 'big']]);
      if (m.bonusSpecial) { const rest = ks.filter(k => k !== sel && !Player.hasSpecial(k)); if (rest.length) { const bk = rest[Math.random() * rest.length | 0]; Player.giveSpecial(bk, 'bonus:' + m.id); await modal(`<h3 class="stm">Bônus!</h3><div class="strow"><img class="stc" src="${img(SPECIALS[bk].id)}" width="120" alt="${esc(SPECIALS[bk].n)}"></div><p>${esc(m.enemy.name)} também te deu <b>${esc(SPECIALS[bk].n)}</b>!</p>`, [['OK', true, 'big']]); } }
    }
    st.picked[m.id] = sel || 1; Player.save(); drawModes(); // guarda a carta escolhida (a missão seguinte usa só ela)
  }
  // Tela "escolha N das cartas" (recompensa de fim de capítulo). Fica pendente no save até o jogador confirmar
  let picking = false;
  async function pendingPick() {
    const pd = Player.state.story.pend; if (!pd || picking) return; picking = true;
    const ids = pd.ids.filter(id => !Player.has(id)), n = Math.min(pd.n, ids.length), sel = new Set(); let warn = '';
    if (n > 0) {
      for (;;) {
        const p = modal(`<h3 class="stm">${esc(pd.title || 'Escolha ' + n + ' cartas')}</h3><div class="strow pick" id="stPick">${ids.map(id => `<button class="stpk${sel.has(id) ? ' on' : ''}" data-id="${id}" aria-pressed="${sel.has(id)}">${cardImg(id, 104)}<small>${esc(SONG_BY_ID[id].n)} · ${SONG_BY_ID[id].lv} ${SONG_BY_ID[id].lvn}</small></button>`).join('')}</div><p class="stwarn">${warn || `Escolhidas: ${sel.size}/${n}`}</p>`, [['Confirmar ▶', true, 'big']]);
        $('#stPick').onclick = e => { const b = e.target.closest('.stpk'); if (!b) return; const id = +b.dataset.id; if (sel.has(id)) sel.delete(id); else if (sel.size < n) sel.add(id); else return; Snd.play('select', 0.6);
          b.classList.toggle('on', sel.has(id)); b.setAttribute('aria-pressed', sel.has(id)); document.querySelectorAll('#stPick .stpk').forEach(x => !sel.has(+x.dataset.id) && x.classList.toggle('full', sel.size >= n)); document.querySelector('.stwarn').textContent = `Escolhidas: ${sel.size}/${n}`; };
        await p; if (sel.size === n) break; warn = `Escolha exatamente ${n} carta${n > 1 ? 's' : ''} para continuar.`;
      }
      Player.giveMany([...sel], 'pick:' + (pd.title || '')); Snd.play('start');
      await modal(`<h3 class="stm">Cartas novas!</h3><div class="strow">${[...sel].map(id => cardImg(id, 110)).join('')}</div><p>${[...sel].map(id => '<b>' + esc(SONG_BY_ID[id].n) + '</b>').join(' e ')} já estão na sua coleção.</p>`, [['OK', true, 'big']]);
    }
    Player.setPend(null); picking = false; drawModes();
  }
  grantBack(); // saves antigos: já libera personagens/cartas devidos (o aviso vem ao abrir o Modo História)
  return { enter, open, inTut, leave, tutorialDone, pool, specPool, hint, finish, showReward };
})();
