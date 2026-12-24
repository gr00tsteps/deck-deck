/* Tutorial interativo ("Como jogar"). Usa o motor real (Eng.resolve) com as cartas
   Firestorm, Kyoufuu all back e Reverse Mode, então os números mostrados são os da regra de verdade. */
const TUT = { i: 0, g: 0, done: {} };
const byF = f => SONGS.find(s => s.f.endsWith(f)).id; // acha a carta pelo nome do arquivo
const FIRE = byF('firestorm-exp-16'), KYO = byF('kyoufuu-beg-01'), GATES = new Set([2, 8]); // passos que exigem uma ação do jogador
let TD;
const tel = id => document.getElementById(id);
const tcard = id => ({ id, v: [...SONG_BY_ID[id].s] });
const TIDS = SONGS.filter(s => s.id !== FIRE && s.id !== KYO).slice(0, 12).map(s => s.id); // 12 cartas de enchimento dos decks do tutorial
const tgame = () => Eng.newGame(TIDS, ['rev', 'slow', 'surv', 'duo', 'roul'], TIDS, []);
const tsl = (ms, g) => new Promise(r => setTimeout(() => r(g === TUT.g), ms)); // true se o passo ainda é o atual
const tStop = () => { TUT.g++; $('#judge').classList.remove('go'); };

function tData() {
  const S1 = tgame(); S1.P.cur = tcard(FIRE); S1.B.cur = tcard(KYO);               // rodada 1: você (Firestorm) ataca com VOLTAGE
  const R1 = Eng.resolve(S1, 1, { P: null, B: null }), after = [...S1.P.cur.v];
  const r2 = sp => { const S = tgame(); S.P.cur = tcard(KYO); S.B.cur = tcard(FIRE); S.combo = S1.combo; S.cw = S1.cw; return Eng.resolve(S, 0, { P: sp, B: null }); }; // rodada 2: Bot ataca com STREAM
  return { R1, after, R2: r2('rev'), R2no: r2(null) };
}

/* ---------- Groove Radar do tutorial (mesmo desenho da batalha) ---------- */
const radT = { B: mkRadar(tel('toRsvg'), 'to', { fill: '#ff5470', stroke: '#ffc2cc', compact: true }), P: mkRadar(tel('tmRsvg'), 'tm', { compact: true }) };
fillSkulls(tel('toSk')); fillSkulls(tel('tmSk'));
const OTH = TIDS.slice(0, 11).map(tcard); // as outras 11 cartas de cada deck do tutorial
function tRad(b, m) { // b / m: cartas vivas de cada lado (null = esconde o radar daquele lado)
  [['B', 'to', b], ['P', 'tm', m]].forEach(([k, p, cards]) => {
    tel(p + 'Rad').hidden = !cards; if (!cards) return;
    const sum = SK.map((_, i) => cards.reduce((a, c) => a + (c.v[i] || 0), 0));
    radT[k].set(sum); tel(p + 'Tv').textContent = sum[5]; skullsOn(tel(p + 'Sk'), sum[5]);
  });
}
/* ---------- peças de cena ---------- */
function tReset() {
  ['tarena', 'tskills', 'thand', 'tfree', 'tact'].forEach(id => (tel(id).hidden = true));
  [['toC', 'sBot'], ['tmC', 'sMe']].forEach(([id, c]) => { const e = tel(id); e.innerHTML = ''; e.className = 'slot ' + c; e.style.display = ''; });
  ['tinfo', 'tskills', 'thand', 'tact', 'tfree'].forEach(id => (tel(id).innerHTML = '')); tRad(null, null);
  showCombo(null, tel('tcombo')); $('#judge').classList.remove('go');
}
function tArena(botId, botUp, myId, myUp) {
  tel('tarena').hidden = false; const o = mkCard(botId, botUp), m = mkCard(myId, myUp);
  tel('toC').append(o); tel('tmC').append(m); return [o, m];
}
function tMark(cardEl, id) { // destaca as 6 skills impressas
  cardEl.querySelectorAll('.bd').forEach(b => b.remove());
  SONG_BY_ID[id].s.forEach((v, i) => { const b = document.createElement('div'); b.className = 'bd pk'; b.style.left = POS[i][0] + '%'; b.style.top = POS[i][1] + '%'; b.textContent = String(v).padStart(2, '0'); cardEl.append(b); });
}
function tSkills(vals, o) { // o.sel: skill marcada · o.only: única habilitada (-1 = todas travadas) · o.onPick
  const box = tel('tskills'); box.hidden = false; box.innerHTML = '';
  SK.forEach((n, i) => {
    const b = document.createElement('button'); b.className = `sk s${i}` + (o.sel === i ? ' sel' : '') + (o.only === i && o.sel !== i ? ' hl' : ''); b.dataset.snd = 'select';
    b.innerHTML = `<small>${n}</small><b>${vals[i]}</b>`; b.disabled = o.only !== i; if (!b.disabled) b.onclick = () => o.onPick(i); box.append(b);
  });
}
function tHand(o = {}) {
  const h = tel('thand'); h.hidden = false; h.innerHTML = '';
  const c = mkCard(SPECIALS.rev.id, true); c.classList.add('sm'); c.title = 'Reverse Mode: ' + SPECIALS.rev.d;
  if (o.hl) c.classList.add('hl'); if (o.sel) c.classList.add('sel'); if (o.onTap) c.onclick = o.onTap; else c.classList.add('off');
  const l = document.createElement('small'); l.className = 'tl'; l.textContent = o.label || 'Sua mão de especiais'; h.append(c, l);
}
function tAction(label, disabled, fn, extra) {
  const a = tel('tact'); a.hidden = false; a.innerHTML = '';
  [[label, disabled, fn, 'big'], ...(extra ? [extra] : [])].forEach(([t, d, f, c]) => { const b = document.createElement('button'); b.className = c || ''; b.textContent = t; b.disabled = !!d; b.onclick = f; a.append(b); });
}
const tInfo = html => (tel('tinfo').innerHTML = html);
const tVs = (sk, a, b, res) => `<div class="vs"><span>${sk}</span><b class="${a > b ? 'win' : 'lose'}">${a}</b> × <b class="${b > a ? 'win' : 'lose'}">${b}</b></div>${res}`;
const tComboHTML = (n, t) => `<div class="combo" style="min-height:0"><div class="cn">${String(n).split('').map(d => `<img src="assets/ui/combo/${CT[t]}_${d}.png" alt="">`).join('')}</div><img class="cl" src="assets/ui/combo/label_${t}.png" alt=""></div>`;
function tDone(i) { TUT.done[i] = true; Snd.play('start', 0.5); tGo(i + 1); }

/* ---------- passos ---------- */
const STEPS = [
  { t: 'Bem-vindo ao Deck Deck Revolution!', p: () => 'Este é um duelo de cartas de música. Cada jogador entra com <b>12 músicas</b> e <b>5 cartas especiais</b>. Vence quem mandar as <b>12 músicas do rival ao cemitério</b>. A barra <b>ENERGY</b> mostra quantas músicas ainda estão vivas.',
    run: async () => {
      tel('tfree').hidden = false;
      tel('tfree').innerHTML = `<div class="tdecks">${['VOCÊ', 'BOT'].map((w, k) => `<div class="tdk ${k ? 'bot' : 'me'}"><img class="tav2" src="assets/ui/avatar/${k ? 'bot' : 'player'}.webp" alt=""><div class="who" style="color:${k ? '#ff5470' : 'var(--mint)'}">${w}</div>
        <div class="gauge" data-s="full" style="--p:100%"><i class="gb"></i><i class="gf"></i><img class="gfr" src="assets/ui/gauge/frame.png" alt=""><b>12/12</b></div>
        <div class="tpiles"><div class="pw"><div class="pile"><img src="${VERSO}" alt=""><b>12</b></div><small>Deck</small></div><div class="pw"><div class="pile"><i>vazio</i></div><small>Cemitério</small></div></div></div>`).join('')}</div>`;
    } },
  { t: 'Conheça uma carta', p: () => 'Esta é a <b>Firestorm</b>. Cada música tem <b>6 skills</b> — STREAM, VOLTAGE, CHAOS, AIR, FREEZE e TRICKS (os números destacados). Também tem <b>Level</b>, <b>Max Combo</b> e <b>BPM</b>, usados no desempate: primeiro o Level, depois o Max Combo, depois o BPM. O <b>Groove Radar</b> ao lado soma as skills de todas as suas cartas ainda vivas (TRICKS vira caveiras).',
    run: async () => { const [o, m] = tArena(0, false, FIRE, true); tel('toC').style.display = 'none'; tMark(m, FIRE); tRad(null, [tcard(FIRE), ...OTH]); } },
  { t: 'Sua vez: escolha a skill', p: () => 'Em cada rodada, quem <b>ataca</b> escolhe a skill. Você começa! A carta do Bot está virada: você não sabe qual é. Escolha a skill em que a sua carta é mais forte: toque em <b>VOLTAGE (10)</b> e confirme. Dá para desmarcar ou trocar antes de confirmar.',
    run: async () => {
      tArena(0, false, FIRE, true); tRad([tcard(KYO), ...OTH], [tcard(FIRE), ...OTH]); let sel = null;
      const draw = () => { tSkills(SONG_BY_ID[FIRE].s, { sel, only: 1, onPick: i => { sel = sel === i ? null : i; draw(); }}); tAction(sel === null ? 'Toque em VOLTAGE' : 'Confirmar VOLTAGE ▶', sel === null, () => tDone(2)); };
      draw();
    } },
  { t: 'Cartas especiais', p: () => 'Antes da revelação, cada lado pode usar <b>1 carta especial</b> (opcional). Elas ficam na sua mão, embaixo; o Bot também tem as dele e decide em segredo. Agora vamos seguir sem especial — mais adiante você usa o <b>Reverse Mode</b>.',
    run: async () => { tArena(0, false, FIRE, true); tRad([tcard(KYO), ...OTH], [tcard(FIRE), ...OTH]); tSkills(SONG_BY_ID[FIRE].s, { sel: 1, only: -1 }); tHand({ hl: true }); } },
  { t: 'Revelação!', p: () => `As cartas são reveladas e o <b>maior valor vence</b>: sua VOLTAGE ${TD.R1.t.P} contra ${TD.R1.t.B}. Vitória por ${TD.R1.t.P - TD.R1.t.B} pontos de diferença: julgamento <b>MARVELOUS!!!</b>`,
    run: async g => {
      const [o, m] = tArena(0, false, FIRE, true); tRad([tcard(KYO), ...OTH], [tcard(FIRE), ...OTH]); tInfo('<div class="rdl">ROUND 1</div>');
      if (!await tsl(600, g)) return; o.querySelector('.fr').src = img(KYO); o.classList.add('up'); Snd.play('flip');
      if (!await tsl(800, g)) return; overlay(o, TD.R1.eff.B, KYO, 1); overlay(m, TD.R1.eff.P, FIRE, 1);
      tInfo('<div class="rdl">ROUND 1</div>' + tVs('VOLTAGE', TD.R1.t.P, TD.R1.t.B, '<div class="res w">VOCÊ VENCEU!</div>'));
      judge(TD.R1); Snd.play('win');
    } },
  { t: 'Depois da rodada', p: () => `A carta perdedora vai para o <b>cemitério</b>. A vencedora <b>continua ativa</b>, mas perde, na skill disputada, o valor da carta do rival: VOLTAGE ${TD.R1.t.P} − ${TD.R1.t.B} = ${TD.after[1]} (marcador vermelho). Esse desgaste é permanente. Quem perdeu compra a próxima carta do deck. Repare no Groove Radar: o do Bot encolheu (ele perdeu uma carta) e o seu perdeu VOLTAGE.`,
    run: async g => {
      const [o, m] = tArena(KYO, true, FIRE, true); overlay(m, TD.after, FIRE); tel('tmC').classList.add('win'); tRad(OTH, [{ id: FIRE, v: TD.after }, ...OTH]); tInfo(`<div class="rdl">ROUND 1</div><div class="res w">VOLTAGE ${TD.R1.t.P} → ${TD.after[1]}</div>`);
      if (!await tsl(700, g)) return; tel('toC').classList.add('dieUp'); Snd.play('lose', 0.4);
    } },
  { t: 'Julgamentos e combo', p: () => 'Cada rodada gera um <b>julgamento</b>. A sequência de vitórias forma o <b>COMBO</b>: a cor mostra o pior julgamento da sequência e ele quebra em um Miss. Terminar sem perder nenhuma carta é <b>FULL COMBO</b>!',
    run: async () => {
      const rows = [['marvelous', 'Vitória por 5 ou mais pontos de diferença'], ['perfect', 'Vitória por 2 a 4 pontos'], ['great', 'Vitória por 1 ponto'], ['good', 'Vitória decidida no desempate (Level → Max Combo → BPM)'], ['miss', 'Você perdeu a rodada (ou empate técnico)'], ['ok', 'Rodada de FREEZE: você venceu (O.K.) ou perdeu (N.G.)']];
      tel('tfree').hidden = false;
      tel('tfree').innerHTML = rows.map(([k, t]) => `<div class="jrow"><img src="assets/ui/judge/${k}.png" alt="${k}"><span>${t}</span></div>`).join('') +
        `<div class="tcs">${[['Só Marvelous', 0], ['1º Perfect: amarelo', 1], ['1º Great: verde', 2], ['1º Good: azul', 3]].map(([l, t]) => `<div>${tComboHTML(12, t)}<small>${l}</small></div>`).join('')}</div>`;
    } },
  { t: 'Quando o Bot ataca', p: () => `Agora é outra situação: você está com a <b>Kyoufuu all back</b>, bem fraca, e o Bot escolheu <b>STREAM</b> com uma carta que você não vê. Sem ajuda, sua STREAM (${TD.R2no.t.P}) perde para a dele (${TD.R2no.t.B}): seria um Miss. Hora de usar um especial!`,
    run: async () => { tArena(0, false, KYO, true); tRad([tcard(FIRE), ...OTH], [tcard(KYO), ...OTH]); tInfo('<div class="rdl">ROUND 2</div><div class="res t">O Bot escolheu STREAM</div>'); tSkills(SONG_BY_ID[KYO].s, { sel: 0, only: -1 }); tHand({ hl: true }); } },
  { t: 'Use o Reverse Mode', p: () => '<b>Reverse Mode (Revés)</b> inverte as suas skills com as da carta do adversário nesta rodada. Toque na carta do especial e confirme o uso.',
    run: async () => {
      tArena(0, false, KYO, true); tRad([tcard(FIRE), ...OTH], [tcard(KYO), ...OTH]); tInfo('<div class="rdl">ROUND 2</div><div class="res t">O Bot escolheu STREAM</div>'); tSkills(SONG_BY_ID[KYO].s, { sel: 0, only: -1 }); let sel = false;
      const draw = () => { tHand({ hl: !sel, sel, onTap: () => { sel = !sel; Snd.play('select'); draw(); }, label: sel ? SPECIALS.rev.d : 'Toque na carta para selecionar' }); tAction(sel ? 'Usar Reverse Mode ▶' : 'Selecione o Reverse Mode', !sel, () => tDone(8)); };
      draw();
    } },
  { t: 'O jogo virou!', p: () => `Cartas reveladas: o Bot tinha a Firestorm! Com o Revés as skills foram trocadas: sua STREAM vale ${TD.R2.t.P} e a dele só ${TD.R2.t.B}. Os marcadores <b>verdes</b> mostram bônus e os <b>vermelhos</b> reduções nesta rodada. Vitória MARVELOUS e combo ×${TD.R2.combo.n}!`,
    run: async g => {
      const [o, m] = tArena(0, false, KYO, true); tRad([tcard(FIRE), ...OTH], [tcard(KYO), ...OTH]); tSkills(SONG_BY_ID[KYO].s, { sel: 0, only: -1 });
      const pop = mkCard(SPECIALS.rev.id, true); pop.classList.add('pop', 'sm'); tInfo('<div class="rdl">ROUND 2</div>'); tel('tinfo').append(pop); Snd.play('special');
      if (!await tsl(900, g)) return; o.querySelector('.fr').src = img(FIRE); o.classList.add('up'); Snd.play('flip');
      if (!await tsl(800, g)) return; overlay(o, TD.R2.eff.B, FIRE, 0); overlay(m, TD.R2.eff.P, KYO, 0);
      tInfo('<div class="rdl">ROUND 2</div>' + tVs('STREAM', TD.R2.t.P, TD.R2.t.B, '<div class="res w">VOCÊ VENCEU!</div>')); tel('tinfo').prepend(pop);
      judge(TD.R2); showCombo(TD.R2.combo, tel('tcombo')); Snd.play('win'); tRad(OTH, [tcard(KYO), ...OTH]);
    } },
  { t: 'Dicas finais', p: () => 'Algumas regras que valem a pena lembrar:',
    run: async () => {
      tel('tfree').hidden = false;
      tel('tfree').innerHTML = `<ul class="ttips">
        <li><b>Ordem do deck:</b> as cartas são compradas na ordem em que você as escolheu (a 1ª escolhida é a primeira da partida).</li>
        <li><b>Desempate:</b> Level → Max Combo → BPM. Se tudo empatar (empate técnico), as duas cartas vão ao cemitério.</li>
        <li><b>Efeitos permanentes:</b> Boost, Brakes, Jump Off, Freeze Off, Waves e Zero ficam gravados na carta; o <b>Shock Arrow</b> dura o resto da partida.</li>
        <li><b>Duo e Segunda Chance:</b> o Duo soma uma 2ª carta do deck; a Segunda Chance troca a sua carta por outra, com o deck embaralhado.</li>
        <li><b>Pontuação:</b> o EX Score soma os julgamentos e é multiplicado pela nota final (AAA ×10, AA ×5, A ×3, B ×2, C ×1,5, D ×1, E ×0).</li></ul>`;
    } },
  { t: 'Pronto para jogar!', p: () => 'Monte seu deck de <b>12 músicas</b> e <b>5 especiais</b> e desafie o Bot. Boa sorte!',
    run: async () => { tAction('Montar meu deck ▶', false, tFinish, ['Rever o tutorial', false, () => tGo(0)]); } },
];

function tFinish() { if (Story.inTut()) { tStop(); return Story.tutorialDone(); } tStop(); Snd.play('screen'); Snd.bgm('build'); show('build'); refresh(); }
async function tGo(i) {
  i = Math.max(0, Math.min(STEPS.length - 1, i)); const g = ++TUT.g; TUT.i = i; const s = STEPS[i];
  tel('tt').textContent = s.t; tel('tp').innerHTML = s.p(); tel('tdots').textContent = `${i + 1}/${STEPS.length}`;
  tel('tprev').disabled = i === 0; tel('tnext').disabled = GATES.has(i) && !TUT.done[i]; tel('tnext').textContent = i === STEPS.length - 1 ? (Story.inTut() ? 'Concluir lição ▶' : 'Montar meu deck ▶') : 'Próximo ▶';
  tReset(); window.scrollTo({ top: 0 });
  try { await s.run(g); } catch (e) { console.error(e); }
}
function startTutorial() { TUT.done = {}; TD = tData(); Snd.play('screen'); show('tutorial'); tGo(0); }
tel('tprev').onclick = () => tGo(TUT.i - 1);
tel('tnext').onclick = () => (TUT.i === STEPS.length - 1 ? tFinish() : tGo(TUT.i + 1));
