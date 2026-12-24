// Motor de regras (sem DOM). P = jogador, B = bot.
const shuffle = (a, rnd = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Gerador pseudoaleatório com semente (modo VERSUS: os dois lados embaralham de forma idêntica nas duas máquinas)
const mulberry = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const other = k => (k === 'P' ? 'B' : 'P');
const song = c => SONG_BY_ID[c.id];
// Cartas de personagem (efeito de campo, até o fim da partida): Babylon = músicas Beginner +1; Emi = músicas da lista (qualquer nível) +3. Soma só no cálculo da rodada (não grava na carta).
const normN = n => n.toLowerCase().replace(/[^a-z0-9]/g, ''); // ignora símbolos/pontuação (♥, ~, -)
const EMI_NAMES = new Set(CHAR_CARDS.c17.songs.map(normN));
const yuniUp = x => (x > 0 ? x + 3 : x); // Yuni: +3 só nas skills com valor maior que 0
const emiUp = x => (x > 1 ? x + 3 : x); // Emi: +3 só nas skills com valor maior que 1
const isRiceSong = c => normN(SONG_BY_ID[c.id].n).startsWith('howtocookdeliciousrice'); // Restaurante do Rage
const isFestSong = c => /matsuri|festival|awa\s*odori/i.test(SONG_BY_ID[c.id].n); // Festival
// bônus de campo do próprio lado (Rage, Restaurante do Rage, Festival): soma em todas as skills da carta ativa
const isYuniSong = c => ['yunisnocturnaldays', 'sparkledreams'].includes(normN(SONG_BY_ID[c.id].n)); // carta da Yuni
const fieldAdd = (st, c) => (st.rag > 0 && SONG_BY_ID[c.id].lv === 'Basic' ? 1 : 0) + (st.rst > 0 && isRiceSong(c) ? 3 : 0) + (st.fes > 0 && isFestSong(c) ? 2 : 0) + (st.pfm > 0 ? st.pf : 0);
const isEmiSong = c => EMI_NAMES.has(normN(SONG_BY_ID[c.id].n));
const RUBY_UP = new Set(['Caribbean Queen', 'La Señorita', 'La Señorita Virtual'].map(normN)); // Ruby: +2 em tudo
const mkSide = (songs, specs, ordered, rnd) => ({ size: songs.length, specMax: specs.length, rnd, deck: ((d) => (ordered ? d : shuffle(d, rnd)))(songs.map(id => ({ id, v: [...SONG_BY_ID[id].s] }))), mine: 0, bab: 0, emi: 0, rub: 0, rag: 0, rst: 0, fes: 0, yun: 0, burn: 0, lock: null, pf: 0, pfm: 0, grave: [], specials: [...specs], used: [], cur: null, extra: null });

const Eng = {
  newGame(pS, pE, bS, bE, orderedP, o = {}) { return { P: mkSide(pS, pE, orderedP, o.rndP), B: mkSide(bS, bE, o.orderedB, o.rndB), attacker: o.attacker || 'P', round: 0, ties: 0, over: null, exMax: 0, combo: 0, maxCombo: 0, cw: 0, gw: 0, broke: false, j: { marvelous: 0, perfect: 0, great: 0, good: 0, miss: 0, ok: 0, ng: 0 } }; },
  exScore(S) { return Object.entries(S.j).reduce((a, [k, n]) => a + n * EXPTS[k], 0); },
  // tamanho do deck configurável (padrão = regra normal: 12 músicas + 5 especiais); as missões usam decks menores
  DEF: { songs: 12, specs: 5 },
  randomDeck(pool = SONGS, n = Eng.DEF.songs, ns = Eng.DEF.specs) { return { songs: shuffle(pool.map(s => s.id)).slice(0, n), specs: shuffle([...SPEC_KEYS]).slice(0, ns) }; },
  // EX score máximo possível da partida: cada rodada vale até 4 (Marvelous) + 4 (O.K.) se for rodada de FREEZE
  exPct(S) { return S.exMax ? Math.min(100, Eng.exScore(S) / S.exMax * 100) : 0; },
  draw(S) { for (const k of 'PB') if (!S[k].cur) S[k].cur = S[k].deck.shift(); }, // só compra quem não tem carta ativa
  locked: (st, i) => !!(st.lock && st.lock.left > 0 && st.lock.sk === i), // G-Genius: skill que este lado não pode escolher
  botSkill(S) {
    const lk = i => Eng.locked(S.B, i), v = S.B.cur.v, mx = Math.max(...v.filter((x, i) => !lk(i)));
    const pool = Math.random() < 0.15 ? v.map((x, i) => i).filter(i => v[i] > 0 && !lk(i)) : v.map((x, i) => i).filter(i => v[i] === mx && !lk(i));
    return pool[Math.random() * pool.length | 0] ?? 0;
  },
  botSpecial(S, sk) {
    const s = S.B; if (!s.specials.length || Math.random() > 0.45) return null;
    const v = s.cur.v[sk], lv = song(s.cur).lv, low = lv === 'Beginner' || lv === 'Basic';
    const ok = s.specials.filter(x => ({ surv: v === 0, roul: v <= 1, duo: v <= 4, slow: sk === 1, speed: sk === 2, mine: s.mine <= 0, cc_player: s.bab <= 0, cc_c17: s.emi <= 0, cc_c4: s.rub <= 0, cc_c15: s.rag <= 0 && lv === 'Basic', cc_c16: s.yun <= 0 && isYuniSong(s.cur), rest: s.rst <= 0 && isRiceSong(s.cur), fest: s.fes <= 0 && isFestSong(s.cur), thaw: sk === 4, nojump: sk === 3, worm: sk === 5, nerf: low && sk < 3, rev: v <= 2, rand: true, again: s.used.some(u => u !== 'again' && u !== 'madyuni'), ggen: true, madyuni: S.P.specials.length > 0, flame: S.P.burn <= 0, pform: s.pfm <= 0 })[x]);
    return ok.length ? ok[Math.random() * ok.length | 0] : null;
  },
  // Resolve uma rodada. sp = { P: chaveEspecial|null, B: chaveEspecial|null }
  resolve(S, sk, sp, opt = {}) {
    const R = { sk, sp, notes: [], ids: {} }, nm = k => (k === 'P' ? 'Você' : (typeof VS !== 'undefined' && VS ? 'Adversário' : 'Bot'));
    for (const k of 'PB') if (sp[k]) { const s = S[k]; s.specials.splice(s.specials.indexOf(sp[k]), 1); s.used.push(sp[k]); R.notes.push(`${nm(k)} usou ${SPECIALS[sp[k]].n}`); }
    { const spo = sp; sp = { ...spo }; // Mad Yuni: cancela o especial que o rival usou nesta rodada (volta para a mão dele)
      for (const k of 'PB') if (spo[k] === 'madyuni' && spo[other(k)] && spo[other(k)] !== 'madyuni') { { const o = other(k), s = S[o]; sp[o] = null; s.used.splice(s.used.lastIndexOf(spo[o]), 1); s.specials.push(spo[o]); } R.notes.push(`Mad Yuni (${nm(k)}): ${SPECIALS[spo[other(k)]].n} de ${nm(other(k))} foi impedido de ativar e voltou para a mão`); } }
    for (const k of 'PB') if (sp[k] === 'again') { // One More Time: o especial já usado que você escolher é ativado de novo NESTA rodada
      const s = S[k], pk = opt[k] && opt[k].again, u = s.used.slice(0, -1).filter(x => x !== 'again' && x !== 'madyuni'), x = u.includes(pk) ? pk : u[u.length - 1];
      if (x) { sp[k] = x; R.reuse = R.reuse || {}; R.reuse[k] = x; R.notes.push(`${nm(k)}: One More Time reativa ${SPECIALS[x].n} nesta rodada`); } else R.notes.push(`${nm(k)}: One More Time sem nenhum especial para reutilizar`); }
    for (const k of 'PB') if (sp[k] === 'ggen') { const o = other(k), b = Number.isInteger(opt[k] && opt[k].blk) && opt[k].blk >= 0 && opt[k].blk < 6 ? opt[k].blk : S[o].cur.v.indexOf(Math.max(...S[o].cur.v));
      S[o].lock = { sk: b, left: 6 }; R.notes.push(`G-Genius (${nm(k)}): ${nm(o)} não poderá escolher ${SK[b]} por 5 rodadas`); }
    for (const k of 'PB') if (sp[k] === 'pform') { S[k].pfm = Infinity; R.notes.push(`${nm(k)}: In Perfect Form ativo até o fim da partida (+1 em tudo por Perfect seguido)`); }
    for (const k of 'PB') if (sp[k] === 'flame') { S[other(k)].burn = 5; R.notes.push(`Flaming Victory (${nm(k)}): a carta ativa de ${nm(other(k))} queima por 5 rodadas`); }
    for (const k of 'PB') if (sp[k] === 'mine') { S[k].mine = MINE_DURATION; R.notes.push(`${nm(k)}: Shock Arrow ativo ${MINE_DURATION === Infinity ? 'até o fim da partida' : 'por ' + MINE_DURATION + ' rodadas'}`); }
    for (const k of 'PB') if (sp[k] === 'cc_player') { S[k].bab = Infinity; R.notes.push(`${nm(k)}: carta Babylon ativa até o fim da partida (músicas Beginner +1 em tudo)`); }
    for (const k of 'PB') if (sp[k] === 'cc_c17') { S[k].emi = Infinity; R.notes.push(`${nm(k)}: carta Emi ativa até o fim da partida (Graduation, Morning Glory, Sweet Sweet ♥ Magic, Carnival Day, Hana Ranman: +3 nas skills com valor maior que 1)`); }
    for (const k of 'PB') if (sp[k] === 'cc_c16') { S[k].yun = Infinity; R.notes.push(`${nm(k)}: carta Yuni ativa até o fim da partida (Yuni’s Nocturnal Days e Sparkle Dreams +3 nas skills com valor maior que 0)`); }
    for (const k of 'PB') if (sp[k] === 'cc_c15') { S[k].rag = Infinity; R.notes.push(`${nm(k)}: carta Rage ativa até o fim da partida (músicas Basic +1 em tudo)`); }
    for (const k of 'PB') if (sp[k] === 'rest') { S[k].rst = Infinity; R.notes.push(`${nm(k)}: Restaurante do Rage ativo até o fim da partida (How to cook delicious rice… +3 em tudo)`); }
    for (const k of 'PB') if (sp[k] === 'fest') { S[k].fes = Infinity; R.notes.push(`${nm(k)}: Festival ativo até o fim da partida (Matsuri / Festival / Awa Odori +2 em tudo)`); }
    for (const k of 'PB') if (sp[k] === 'cc_c4') { S[k].rub = Infinity; R.notes.push(`${nm(k)}: carta Ruby ativa até o fim da partida (músicas que não são latinas/de praia −2 em tudo; Caribbean Queen, La Señorita e La Señorita Virtual +2 em tudo)`); }
    for (const k of 'PB') if (sp[k] === 'roul') { const s = S[k], old = s.cur; old.seen = false; shuffle(s.deck, s.rnd); if (s.pref) { const i = s.pref.map(id => s.deck.findIndex(c => c.id === id)).find(j => j >= 0); if (i !== undefined) s.deck.unshift(...s.deck.splice(i, 1)); } s.cur = s.deck.length ? s.deck.shift() : old; if (s.cur !== old) { s.deck.push(old); shuffle(s.deck, s.rnd); } } // a carta atual volta ao baralho e a nova é SEMPRE outra (só repete se for a última carta)
    for (const k of 'PB') if (sp[k] === 'duo') { S[k].extra = S[k].deck.shift() || null; if (!S[k].extra) R.notes.push(`${nm(k)}: deck sem cartas para o Duo`); }
    for (const k of 'PB') if (sp[k] === 'rand') { // Random: o dado troca a skill da rodada por outra, nunca a escolhida (usa a semente do lado, igual nas duas máquinas no VERSUS)
      const o = sk, c = [0, 1, 2, 3, 4, 5].filter(i => i !== sk), fv = opt[k] && opt[k].rand; sk = Number.isInteger(fv) && fv >= 0 && fv < 6 && fv !== o ? fv : c[((S[k].rnd || Math.random)() * c.length) | 0]; // opt.rand: missão que direciona o dado R.sk = sk; R.from = R.from === undefined ? o : R.from;
      R.notes.push(`Random (${nm(k)}): o dado mudou a skill de ${SK[o]} para ${SK[sk]}`); }
    for (const k of 'PB') { const c = S[k].cur;
      if (S[k].burn > 0) { c.v = c.v.map(x => Math.max(0, x - 1)); R.notes.push(`Campo minado: ${nm(k)} perde 1 ponto em cada skill (${S[k].burn} rodada(s) restante(s))`); } }
    const V = {}, E = {}, cnt = x => (sp.P === x) + (sp.B === x);
    for (const k of 'PB') { R.ids[k] = S[k].cur.id; R.ids[k + 'x'] = S[k].extra && S[k].extra.id; V[k] = [...S[k].cur.v]; E[k] = S[k].extra ? [...S[k].extra.v] : null; }
    if (cnt('nerf')) { R.notes.push('Nerfando: STREAM, VOLTAGE e CHAOS cortados pela metade (exceto Beginner/Basic)');
      const f = (arr, c) => { const lv = song(c).lv; if (lv !== 'Beginner' && lv !== 'Basic') for (let i = 0; i < 3; i++) arr[i] = Math.floor(arr[i] / 2); };
      for (const k of 'PB') { f(V[k], S[k].cur); if (E[k]) f(E[k], S[k].extra); } }
    if (cnt('rev') === 1) { [V.P, V.B] = [V.B, V.P]; R.notes.push('Revés: skills trocadas entre as cartas'); }
    for (const k of 'PB') { const o = other(k); // Shock Arrow (duradouro): penaliza AIR = 0 do rival em toda rodada
      if (S[k].mine > 0 && V[o][3] === 0) { const mx = Math.max(...V[o]); const i = V[o][sk] === mx ? sk : V[o].indexOf(mx); V[o][i] = Math.max(0, V[o][i] - 2); R.notes.push(`Shock Arrow (${nm(k)}): ${nm(o)} perde 2 em ${SK[i]}`); } }
    for (const k of 'PB') {
      if (S[k].mine > 0 && SHOCK.includes(S[k].cur.id)) { V[k] = V[k].map(x => x + 1); R.notes.push(`Shock Arrow (${nm(k)}): música ⚡ +1 em tudo`); }
      if (S[k].bab > 0 && song(S[k].cur).lv === 'Beginner') { V[k] = V[k].map(x => x + 1); R.notes.push(`Babylon (${nm(k)}): música Beginner +1 em tudo`); }
      if (S[k].emi > 0 && isEmiSong(S[k].cur)) { V[k] = V[k].map(emiUp); R.notes.push(`Emi (${nm(k)}): música da lista +3 nas skills com valor maior que 1`);
        const o = other(k); if (cnt('rev') === 1 && !(S[o].emi > 0 && isEmiSong(S[o].cur))) { V[o] = V[o].map(emiUp); R.notes.push(`Revés: o bônus da Emi vale também para a carta de ${nm(o)}`); } } // com o Revés as skills trocam de lado; o bônus da Emi acompanha as duas cartas, para não punir quem usou o Revés
      { const fa = fieldAdd(S[k], S[k].cur); if (fa) { V[k] = V[k].map(x => x + fa); R.notes.push(`Efeito de campo (${nm(k)}): ${SONG_BY_ID[S[k].cur.id].n} +${fa} em tudo`); } }
      if (S[k].yun > 0 && isYuniSong(S[k].cur)) { V[k] = V[k].map(yuniUp); R.notes.push(`Yuni (${nm(k)}): ${SONG_BY_ID[S[k].cur.id].n} +3 nas skills com valor maior que 0`); }
      if (sp[k] === 'worm') { V[k][5] += 3; R.notes.push(`${nm(k)}: Earthworm +3 em TRICKS`); }
      if (sp[k] === 'surv' && V[k][sk] === 0) { V[k][sk] += 2; R.notes.push(`${nm(k)}: Sobrevida +2`); }
      if (sp[k] === 'duo' && E[k]) { V[k][sk] += E[k][sk]; R.notes.push(`${nm(k)}: Duo soma +${E[k][sk]}`); } }
    if (S.P.rub > 0 || S.B.rub > 0) for (const k of 'PB') { // Ruby (efeito de campo dos dois lados); com o Revés as skills trocam de lado, então o efeito segue a carta de origem
      const c = S[cnt('rev') === 1 ? other(k) : k].cur;
      if (!RUBY_THEME.has(c.id)) { V[k] = V[k].map(x => Math.max(0, x - 2)); R.notes.push(`Ruby: ${SONG_BY_ID[c.id].n} não é latina/de praia: −2 em tudo`); }
      if (RUBY_UP.has(normN(SONG_BY_ID[c.id].n))) { V[k] = V[k].map(x => x + 2); R.notes.push(`Ruby: ${SONG_BY_ID[c.id].n} +2 em tudo`); } }
    for (const k of 'PB') { const xd = S[cnt('rev') === 1 ? other(k) : k].cur.xd; if (xd) V[k] = V[k].map((x, i) => Math.max(0, x - xd[i])); } // dano que passou da base (bônus de campo gastos): desconta do valor efetivo
    // Slow Down / Boost / Jump Off / Freeze Off: cortam até 3 pontos do valor EFETIVO do rival (já com bônus de campo e desgaste), para o corte nunca ser "engolido" pelos bônus
    R.cut = {}; for (const k of 'PB') { const o = other(k), i = { slow: 1, speed: 2, nojump: 3, thaw: 4 }[sp[k]]; if (i === undefined) continue;
      R.cut[k] = Math.min(3, V[o][i]); V[o][i] -= R.cut[k]; }
    R.t = { P: V.P[sk], B: V.B[sk] };
    R.eff = { P: [...V.P], B: [...V.B] }; // valores efetivos da rodada (para exibir nas cartas)
    R.w = R.t.P > R.t.B ? 'P' : R.t.B > R.t.P ? 'B' : null;
    if (!R.w) { // desempate: Level > Max Combo > BPM (maior vence)
      const a = song(S.P.cur), b = song(S.B.cur);
      for (const [f, n] of [['lvn', 'Level'], ['cb', 'Max Combo'], ['bpm', 'BPM']]) if (a[f] !== b[f]) {
        R.w = a[f] > b[f] ? 'P' : 'B'; R.tb = `${n} (${a[f]} × ${b[f]})`; R.notes.push(`Empate em ${SK[sk]}: desempate por ${R.tb}`); break; } }
    // Sobrevida (Zero), permanente: toda skill zerada da carta ativa ganha +2 (antes dos demais efeitos permanentes)
    for (const k of 'PB') if (sp[k] === 'surv') { const c = S[k].cur; let n = 0; c.v.forEach((x, i) => { if (x === 0) { c.v[i] = 2; n++; } });
      R.notes.push(`Sobrevida: ${n} skill(s) zerada(s) ganham +2 permanente (${nm(k)})`); }
    // efeitos permanentes dos especiais (Boost, Brakes, Jump Off, Freeze Off, Waves): gravados na carta ativa, antes do dano da rodada
    for (const k of 'PB') { const x = PERM[sp[k]]; if (!x) continue; const c = x[1] > 0 ? S[k].cur : S[other(k)].cur;
      if (x[1] > 0) c.v[x[0]] += x[1];
      else { /* o corte permanente também desgasta o bônus de campo */ const d = R.cut[k] ?? 0, take = Math.min(c.v[x[0]], d); c.v[x[0]] -= take; if (d > take) { c.xd = c.xd || [0, 0, 0, 0, 0, 0]; c.xd[x[0]] += d - take; } } R.notes.push(`${SPECIALS[sp[k]].n}: ${SK[x[0]]} ${x[1] > 0 ? '+' : '−'}${Math.abs(x[1])} permanente (${x[1] > 0 ? nm(k) : nm(other(k))})`); }
    // aplica resultado: a vencedora continua ativa; a perdedora vai ao cemitério
    for (const k of 'PB') if (S[k].extra) S[k].extra.v[sk] = 0;
    if (R.w) { const w = R.w, l = other(w);
      S[l].grave.push(S[l].cur); S[l].cur = null;
      if (sp[l] === 'risky' && (R.tb || Math.abs(R.t.P - R.t.B) < 2)) { R.risky = l; S[w].grave.push(S[w].cur); S[w].cur = null; R.notes.push(`Sacrifício (${nm(l)}): ${nm(w)} venceu por pouco e a carta vencedora também vai ao cemitério`); }
      else { const c = S[w].cur, take = Math.min(c.v[sk], R.t[l]); c.v[sk] -= take; // o dano sai da base e, no que passar, do bônus de campo (xd), para o bônus também se desgastar
        if (R.t[l] > take) { c.xd = c.xd || [0, 0, 0, 0, 0, 0]; c.xd[sk] += R.t[l] - take; } S[w].cur.seen = true; } // a vencedora foi revelada nesta rodada e continua ativa
      S.attacker = w; S.ties = 0;
    } else { for (const k of 'PB') { S[k].grave.push(S[k].cur); S[k].cur = null; } R.notes.push('Empate técnico: as duas cartas vão ao cemitério'); }
    for (const k of 'PB') { const x = S[k].extra; S[k].extra = null; // 2ª carta do Duo: vira a ativa se a principal caiu; senão volta ao topo do deck
      if (x) { if (!S[k].cur) { S[k].cur = x; x.seen = false; /* nunca foi revelada */ } else S[k].deck.unshift(x); } }
    for (const k of 'PB') { if (S[k].mine > 0) S[k].mine--; if (S[k].burn > 0) S[k].burn--; if (S[k].lock && S[k].lock.left > 0) S[k].lock.left--; }
    const dead = k => !S[k].cur && !S[k].deck.length;
    if (dead('P') || dead('B')) S.over = dead('P') && dead('B') ? 'D' : dead('P') ? 'B' : 'P';
    // julgamento da rodada (do ponto de vista do jogador): vitória por margem >=5 Marvelous, 2-4 Perfect, 1 Great, desempate Good; derrota/empate técnico Miss.
    // Em rodadas de FREEZE (hold) há ainda O.K. (venceu) ou N.G. (perdeu/empate técnico).
    const d = Math.abs(R.t.P - R.t.B);
    R.judge = { step: R.w !== 'P' ? 'miss' : R.tb ? 'good' : d >= 5 ? 'marvelous' : d >= 2 ? 'perfect' : 'great', hold: sk === 4 ? (R.w === 'P' ? 'ok' : 'ng') : null };
    S.P.pf = R.judge.step === 'perfect' || R.judge.step === 'marvelous' ? S.P.pf + 1 : 0; S.B.pf = R.w === 'B' && !R.tb && d >= 2 ? S.B.pf + 1 : 0; // sequência de Perfect (ou melhor) de cada lado (In Perfect Form)
    S.j[R.judge.step]++; if (R.judge.hold) S.j[R.judge.hold]++;
    S.exMax += EXPTS.marvelous + (sk === 4 ? EXPTS.ok : 0);
    // combo (estilo DDR): sobe a cada rodada vencida (Marvelous..Good) e quebra no Miss. Cor = pior julgamento da sequência atual (0 marv, 1 perf, 2 great, 3 good)
    const rk = { marvelous: 0, perfect: 1, great: 2, good: 3 }[R.judge.step];
    if (rk === undefined) { S.combo = 0; S.cw = 0; S.broke = true; }
    else { S.combo++; S.cw = Math.max(S.cw, rk); S.gw = Math.max(S.gw, rk); S.maxCombo = Math.max(S.maxCombo, S.combo); }
    R.combo = { n: S.combo, tier: S.cw };
    return R;
  },
};
