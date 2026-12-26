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
const isSakura = c => normN(SONG_BY_ID[c.id].n) === 'sakura';
const SNOW_NAMES = ['eversnow', 'snowprism', 'silenthill', 'sillenthill', 'thankyoumerrychristmas', 'thankyoumerychristmas'];
const isSnowSong = c => SNOW_NAMES.includes(normN(SONG_BY_ID[c.id].n));
const isSweetSong = c => normN(SONG_BY_ID[c.id].n) === 'sweetsweetmagic';
const fieldAdd = (st, c) => (st.apose > 0 && isSakura(c) ? 2 : 0) + (st.snw > 0 && isSnowSong(c) ? 2 : 0) + (st.fine > 0 && !st.grave.length ? 2 : 0) + (st.awe > 0 && st.mv >= 3 ? 3 : 0) + (st.rag > 0 && SONG_BY_ID[c.id].lv === 'Basic' ? 1 : 0) + (st.rst > 0 && isRiceSong(c) ? 3 : 0) + (st.fes > 0 && isFestSong(c) ? 2 : 0) + (st.pfm > 0 ? st.pf : 0);
const isEmiSong = c => EMI_NAMES.has(normN(SONG_BY_ID[c.id].n));
const RUBY_UP = new Set(['Caribbean Queen', 'La Señorita', 'La Señorita Virtual'].map(normN)); // Ruby: +2 em tudo
const mkSide = (songs, specs, ordered, rnd) => ({ size: songs.length, specMax: specs.length, rnd, deck: ((d) => (ordered ? d : shuffle(d, rnd)))(songs.map(id => ({ id, v: [...SONG_BY_ID[id].s] }))), mine: 0, bab: 0, emi: 0, rub: 0, rag: 0, rst: 0, fes: 0, yun: 0, burn: 0, lock: null, pf: 0, pfm: 0, apose: 0, amir: 0, snw: 0, swt: 0, fine: 0, awe: 0, mv: 0, hold: null, ngT: null, lastWon: false, pend: [], grave: [], specials: [...specs], used: [], cur: null, extra: null });

const Eng = {
  newGame(pS, pE, bS, bE, orderedP, o = {}) { return { P: mkSide(pS, pE, orderedP, o.rndP), B: mkSide(bS, bE, o.orderedB, o.rndB), attacker: o.attacker || 'P', round: 0, ties: 0, over: null, exMax: 0, combo: 0, maxCombo: 0, cw: 0, gw: 0, broke: false, j: { marvelous: 0, perfect: 0, great: 0, good: 0, miss: 0, ok: 0, ng: 0 } }; },
  exScore(S) { return Object.entries(S.j).reduce((a, [k, n]) => a + n * EXPTS[k], 0); },
  // tamanho do deck configurável (padrão = regra normal: 12 músicas + 5 especiais); as missões usam decks menores
  DEF: { songs: 12, specs: 5 },
  randomDeck(pool = SONGS, n = Eng.DEF.songs, ns = Eng.DEF.specs) { return { songs: shuffle(pool.map(s => s.id)).slice(0, n), specs: shuffle([...SPEC_KEYS]).slice(0, ns) }; },
  // EX score máximo possível da partida: cada rodada vale até 4 (Marvelous) + 4 (O.K.) se for rodada de FREEZE
  exPct(S) { return S.exMax ? Math.min(100, Eng.exScore(S) / S.exMax * 100) : 0; },
  draw(S) { for (const k of 'PB') { if (!S[k].cur) S[k].cur = S[k].deck.shift(); Eng.applyPend(S[k]); } },
  // Miss... (+N numa skill) e Sorry (zera uma skill): efeitos pendentes aplicados na próxima carta que ficar ativa
  applyPend(s) { if (!s.cur || !s.pend.length) return; for (const p of s.pend) { if (p.t === 'miss') s.cur.v[p.sk] += p.n; else s.cur.v[p.sk] = 0; } s.pend = []; },
  held: st => !!(st.hold && st.hold === st.cur), // O.K.!!!: preso na skill FREEZE enquanto a carta não cair
  // tira n pontos da base e, no que passar, do bônus de campo (xd)
  hurt(c, i, n) { const take = Math.min(c.v[i], n); c.v[i] -= take; if (n > take) { c.xd = c.xd || [0, 0, 0, 0, 0, 0]; c.xd[i] += n - take; } }, // só compra quem não tem carta ativa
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
    { const spc = sp; sp = { ...spc }; // Cleared: se venceu a rodada anterior, anula o especial do adversário (gasto)
      for (const k of 'PB') if (spc[k] === 'cleared') { const o = other(k); if (S[k].lastWon && sp[o]) { R.notes.push(`Cleared (${nm(k)}): ${SPECIALS[sp[o]].n} de ${nm(o)} foi anulado`); sp[o] = null; } else R.notes.push(`Cleared (${nm(k)}): sem efeito (${S[k].lastWon ? 'o adversário não usou especial' : 'você não venceu a rodada anterior'})`); } }
    { const spo = sp; sp = { ...spo }; // Mad Yuni: cancela o especial que o rival usou nesta rodada (volta para a mão dele)
      for (const k of 'PB') if (spo[k] === 'madyuni' && spo[other(k)] && spo[other(k)] !== 'madyuni') { { const o = other(k), s = S[o]; sp[o] = null; s.used.splice(s.used.lastIndexOf(spo[o]), 1); s.specials.push(spo[o]); } R.notes.push(`Mad Yuni (${nm(k)}): ${SPECIALS[spo[other(k)]].n} de ${nm(other(k))} foi impedido de ativar e voltou para a mão`); } }
    { const spt = sp; sp = { ...spt }; // Thanks!: rouba o efeito do especial do adversário
      for (const k of 'PB') if (spt[k] === 'thanks') { const o = other(k); if (sp[o] && sp[o] !== 'thanks') { R.notes.push(`Thanks! (${nm(k)}): roubou ${SPECIALS[sp[o]].n} de ${nm(o)}`); sp[k] = sp[o]; sp[o] = null; R.reuse = R.reuse || {}; R.reuse[k] = sp[k]; } else R.notes.push(`Thanks! (${nm(k)}): o adversário não ativou nenhum especial`); } }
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
    for (const k of 'PB') if (sp[k] === 'cc_c1') { const s = S[k], pk = opt[k] && opt[k].rev, sc = c => SONG_BY_ID[c.id].s.reduce((a, b) => a + b, 0), g = s.grave.find(c => c.id === pk) || [...s.grave].sort((a, b) => sc(b) - sc(a))[0]; // Alice: revive uma carta do cemitério (topo do baralho, valores originais)
      if (g) { s.grave.splice(s.grave.indexOf(g), 1); s.deck.unshift({ id: g.id, v: [...SONG_BY_ID[g.id].s] }); R.notes.push(`Alice (${nm(k)}): ${SONG_BY_ID[g.id].n} (${SONG_BY_ID[g.id].lv}) voltou ao topo do baralho`); } else R.notes.push(`Alice (${nm(k)}): cemitério vazio`); }
    for (const [x, f, t] of [['apose', 'apose', "Alice's Pose: SAKURA +2 em tudo"], ['amir', 'amir', "Alice's Mirror: com SAKURA, o BPM maior vence a rodada"], ['snow', 'snw', 'Snow Days: Ever Snow, Snow Prism, Silent Hill e Thank You Merry Christmas +2 em tudo'], ['hardwork', 'swt', 'Sweet Sweet ♥ Magic ganha +1 em tudo por rodada ativa'], ['fine', 'fine', 'OK, Doing Fine: +2 em tudo enquanto nenhuma carta sua caiu'], ['awesome', 'awe', 'Awesome!: +3 em tudo com 3 Marvelous seguidos']])
      for (const k of 'PB') if (sp[k] === x) { S[k][f] = Infinity; R.notes.push(`${nm(k)}: ${t} (até o fim da partida)`); }
    for (const k of 'PB') { const o = other(k);
      if (sp[k] === 'okhold') { S[k].hold = S[k].cur; R.notes.push(`O.K.!!! (${nm(k)}): FREEZE +2 por rodada, preso nessa skill até a carta cair`); }
      if (sp[k] === 'nghold') { S[o].ngT = S[o].cur; R.notes.push(`N.G. (${nm(k)}): a carta de ${nm(o)} perde 2 de FREEZE por rodada até cair`); }
      if (sp[k] === 'oni') { S.oni = true; R.notes.push(`Oni Mode (${nm(k)}): cartas que não são Challenge perdem 1 em tudo por rodada`); }
      if (sp[k] === 'sortbpm' || sp[k] === 'sortlv') { S.sortM = { m: sp[k] === 'sortbpm' ? 'bpm' : 'lv', left: 3 }; R.notes.push(`${SPECIALS[sp[k]].n} (${nm(k)}): por 3 rodadas vence a música de maior ${sp[k] === 'sortbpm' ? 'BPM' : 'nível'}`); } }
    for (const k of 'PB') if (sp[k] === 'roul') { const s = S[k], old = s.cur; old.seen = false; shuffle(s.deck, s.rnd); if (s.pref) { const i = s.pref.map(id => s.deck.findIndex(c => c.id === id)).find(j => j >= 0); if (i !== undefined) s.deck.unshift(...s.deck.splice(i, 1)); } s.cur = s.deck.length ? s.deck.shift() : old; if (s.cur !== old) { s.deck.push(old); shuffle(s.deck, s.rnd); } } // a carta atual volta ao baralho e a nova é SEMPRE outra (só repete se for a última carta)
    for (const k of 'PB') if (sp[k] === 'duo') { S[k].extra = S[k].deck.shift() || null; if (!S[k].extra) R.notes.push(`${nm(k)}: deck sem cartas para o Duo`); }
    for (const k of 'PB') if (sp[k] === 'rand') { // Random: o dado troca a skill da rodada por outra, nunca a escolhida (usa a semente do lado, igual nas duas máquinas no VERSUS)
      const o = sk, c = [0, 1, 2, 3, 4, 5].filter(i => i !== sk), fv = opt[k] && opt[k].rand; sk = Number.isInteger(fv) && fv >= 0 && fv < 6 && fv !== o ? fv : c[((S[k].rnd || Math.random)() * c.length) | 0]; // opt.rand: missão que direciona o dado R.sk = sk; R.from = R.from === undefined ? o : R.from;
      R.notes.push(`Random (${nm(k)}): o dado mudou a skill de ${SK[o]} para ${SK[sk]}`); }
    for (const k of 'PB') if (sp[k] === 'x05' || sp[k] === 'x2') { const c = S[k].cur; c.m = c.m || { c0: c.v[2], v0: c.v[1] }; const t = sp[k] === 'x05' ? '05' : '2';
      if (c.m.t === t) { R.notes.push(`${SPECIALS[sp[k]].n} (${nm(k)}): a carta já está com esse efeito`); continue; }
      c.m.t = t; if (t === '05') { c.v[2] *= 2; c.v[1] = Math.floor(c.v[1] / 2); } else { c.v[1] *= 2; c.v[2] = Math.floor(c.v[2] / 2); }
      R.notes.push(`${SPECIALS[sp[k]].n} (${nm(k)}): ${t === '05' ? 'CHAOS dobrada, VOLTAGE pela metade' : 'VOLTAGE dobrada, CHAOS pela metade'}`); }
    for (const k of 'PB') if (sp[k] === 'x1') { const c = S[k].cur;
      if ([...S.P.used, ...S.B.used].some(u => u === 'x05' || u === 'x2')) { c.v[1] = SONG_BY_ID[c.id].s[1]; c.v[2] = SONG_BY_ID[c.id].s[2]; if (c.xd) c.xd[1] = c.xd[2] = 0; delete c.m; R.notes.push(`1X (${nm(k)}): CHAOS e VOLTAGE voltaram ao normal`); } else R.notes.push(`1X (${nm(k)}): nenhum 0.5x/2x foi usado antes`); }
    for (const k of 'PB') { const o = other(k), c = S[o].cur;
      if (sp[k] === 'sudden') { if (c.m && c.m.t === '05') { c.v[2] = Math.min(c.v[2], c.m.c0); c.m.t = null; R.notes.push(`Sudden (${nm(k)}): o upgrade de CHAOS de ${nm(o)} foi cortado (o nerf continua)`); } else R.notes.push(`Sudden (${nm(k)}): a carta de ${nm(o)} não está com 0.5x`); }
      if (sp[k] === 'hidden') { if (c.m && c.m.t === '2') { c.v[1] = Math.min(c.v[1], c.m.v0); c.m.t = null; R.notes.push(`Hidden (${nm(k)}): o upgrade de VOLTAGE de ${nm(o)} foi cortado (o nerf continua)`); } else R.notes.push(`Hidden (${nm(k)}): a carta de ${nm(o)} não está com 2x`); }
      if (sp[k] === 'allin') { const m = S[k].cur, tot = m.v.reduce((a, b) => a + b, 0); m.v = m.v.map((x, i) => (i === sk ? tot : 0)); if (m.xd) m.xd = [0, 0, 0, 0, 0, 0]; R.notes.push(`Now, Go Towards It! (${nm(k)}): ${SK[sk]} agora vale ${tot}; as outras skills ficaram zeradas`); } }
    for (const k of 'PB') { const c = S[k].cur, st = S[k]; // efeitos por rodada: O.K.!!! (+2 FREEZE), N.G. (−2 FREEZE do alvo), Sweet Sweet (+1 em tudo)
      if (st.hold === c) { c.v[4] += 2; R.notes.push(`O.K.!!! (${nm(k)}): FREEZE +2`); }
      if (st.ngT === c) { Eng.hurt(c, 4, 2); R.notes.push(`N.G.: ${nm(k)} perde 2 de FREEZE`); } }
    if (S.oni) { if (S.P.cur.id && ['P', 'B'].some(k => song(S[k].cur).lv === 'Challenge')) { S.oni = false; R.notes.push('Oni Mode terminou: uma carta Challenge foi ativada'); } else for (const k of 'PB') { const c = S[k].cur; c.v = c.v.map(x => Math.max(0, x - 1)); R.notes.push(`Oni Mode: ${nm(k)} perde 1 ponto em cada skill`); } }
    for (const k of 'PB') { const c = S[k].cur;
      if (S[k].burn > 0) { c.v = c.v.map(x => Math.max(0, x - 1)); R.notes.push(`Campo minado: ${nm(k)} perde 1 ponto em cada skill (${S[k].burn} rodada(s) restante(s))`); } }
    const V = {}, E = {}, cnt = x => (sp.P === x) + (sp.B === x);
    for (const k of 'PB') { R.ids[k] = S[k].cur.id; R.ids[k + 'x'] = S[k].extra && S[k].extra.id; V[k] = [...S[k].cur.v]; E[k] = S[k].extra ? [...S[k].extra.v] : null; }
    if (cnt('nerf')) { R.notes.push('Nerfando: STREAM, VOLTAGE e CHAOS cortados pela metade (exceto Beginner/Basic)');
      const f = (arr, c) => { const lv = song(c).lv; if (lv !== 'Beginner' && lv !== 'Basic') for (let i = 0; i < 3; i++) arr[i] = Math.floor(arr[i] / 2); };
      for (const k of 'PB') { f(V[k], S[k].cur); if (E[k]) f(E[k], S[k].extra); } }
    for (const k of 'PB') { const o = other(k); // Shock Arrow (duradouro): penaliza AIR = 0 do rival em toda rodada
      if (S[k].mine > 0 && V[o][3] === 0) { const mx = Math.max(...V[o]); const i = V[o][sk] === mx ? sk : V[o].indexOf(mx); V[o][i] = Math.max(0, V[o][i] - 2); R.notes.push(`Shock Arrow (${nm(k)}): ${nm(o)} perde 2 em ${SK[i]}`); } }
    for (const k of 'PB') {
      if (S[k].mine > 0 && SHOCK.includes(S[k].cur.id)) { V[k] = V[k].map(x => x + 1); R.notes.push(`Shock Arrow (${nm(k)}): música ⚡ +1 em tudo`); }
      if (S[k].bab > 0 && song(S[k].cur).lv === 'Beginner') { V[k] = V[k].map(x => x + 1); R.notes.push(`Babylon (${nm(k)}): música Beginner +1 em tudo`); }
      if (S[k].emi > 0 && isEmiSong(S[k].cur)) { V[k] = V[k].map(emiUp); R.notes.push(`Emi (${nm(k)}): música da lista +3 nas skills com valor maior que 1`); }
      { const fa = fieldAdd(S[k], S[k].cur); if (fa) { V[k] = V[k].map(x => x + fa); R.notes.push(`Efeito de campo (${nm(k)}): ${SONG_BY_ID[S[k].cur.id].n} +${fa} em tudo`); } }
      if (S[k].yun > 0 && isYuniSong(S[k].cur)) { V[k] = V[k].map(yuniUp); R.notes.push(`Yuni (${nm(k)}): ${SONG_BY_ID[S[k].cur.id].n} +3 nas skills com valor maior que 0`); }
      if (sp[k] === 'worm') { V[k][5] += 3; R.notes.push(`${nm(k)}: Earthworm +3 em TRICKS`); }
      if (sp[k] === 'surv' && V[k][sk] === 0) { V[k][sk] += 2; R.notes.push(`${nm(k)}: Sobrevida +2`); }
      if (sp[k] === 'duo' && E[k]) { V[k][sk] += E[k][sk]; R.notes.push(`${nm(k)}: Duo soma +${E[k][sk]}`); } }
    if (S.P.rub > 0 || S.B.rub > 0) for (const k of 'PB') { // Ruby (efeito de campo dos dois lados)
      const c = S[k].cur;
      if (!RUBY_THEME.has(c.id)) { V[k] = V[k].map(x => Math.max(0, x - 2)); R.notes.push(`Ruby: ${SONG_BY_ID[c.id].n} não é latina/de praia: −2 em tudo`); }
      if (RUBY_UP.has(normN(SONG_BY_ID[c.id].n))) { V[k] = V[k].map(x => x + 2); R.notes.push(`Ruby: ${SONG_BY_ID[c.id].n} +2 em tudo`); } }
    for (const k of 'PB') { const xd = S[k].cur.xd; if (xd) V[k] = V[k].map((x, i) => Math.max(0, x - xd[i])); } // dano que passou da base (bônus de campo gastos): desconta do valor efetivo
    for (const k of 'PB') { const o = other(k); // Good Morning / Good Night / Stomp / Focus
      if (sp[k] === 'gmorn' && V[o][0] > V[k][0]) { V[k][0] *= 2; R.notes.push(`Good Morning (${nm(k)}): STREAM dobrada`); }
      if (sp[k] === 'gnight' && V[o][0] > V[k][0]) { V[o][0] = 0; R.notes.push(`Good Night (${nm(k)}): STREAM de ${nm(o)} zerada`); }
      if (sp[k] === 'stomp' && V[k][1] < V[o][1]) { V[k][1] *= 2; R.notes.push(`Stomp! (${nm(k)}): VOLTAGE dobrada`); }
      if (sp[k] === 'focus') { if (normN(song(S[k].cur).n) === normN(song(S[o].cur).n)) { V[o][sk] = 0; R.notes.push(`Focus (${nm(k)}): ${SK[sk]} de ${nm(o)} zerada (mesma música)`); } else R.notes.push(`Focus (${nm(k)}): as músicas são diferentes`); } }
    // Slow Down / Boost / Jump Off / Freeze Off: cortam até 3 pontos do valor EFETIVO do rival (já com bônus de campo e desgaste), para o corte nunca ser "engolido" pelos bônus
    R.cut = {}; for (const k of 'PB') { const o = other(k), i = { slow: 1, speed: 2, nojump: 3, thaw: 4, tired: 0 }[sp[k]]; if (i === undefined) continue;
      R.cut[k] = Math.min(sp[k] === 'tired' ? 2 : 3, V[o][i]); V[o][i] -= R.cut[k]; }
    if (cnt('rev') === 1) { [V.P, V.B] = [V.B, V.P]; R.notes.push('Revés: os valores finais das skills (com todos os bônus) foram trocados entre as cartas, sem novos bônus depois'); } // a troca é o ÚLTIMO passo: cada carta recebe exatamente o valor que o adversário tinha
    R.t = { P: V.P[sk], B: V.B[sk] };
    R.eff = { P: [...V.P], B: [...V.B] }; // valores efetivos da rodada (para exibir nas cartas)
    // modos de comparação: Alice's Mirror (BPM) > Groove Radar > Let's Play > Fast/Slow > Sort by > skill normal
    const sA = song(S.P.cur), sB = song(S.B.cur), SG = { P: sA, B: sB }; let cmp = [R.t.P, R.t.B], forceTie = false;
    const mir = ['P', 'B'].find(k => S[k].amir > 0 && isSakura(S[k].cur) && SG[k].bpm > SG[other(k)].bpm);
    if (mir) { R.mode = 'mirror'; R.w = mir; R.notes.push(`Alice's Mirror (${nm(mir)}): SAKURA tem BPM maior (${SG[mir].bpm} × ${SG[other(mir)].bpm}) e vence a rodada`); }
    else if (cnt('radar')) { R.mode = 'radar'; R.t = { P: V.P.reduce((x, y) => x + y, 0), B: V.B.reduce((x, y) => x + y, 0) }; cmp = [R.t.P, R.t.B]; R.notes.push(`Groove Radar: soma das 6 skills ${R.t.P} × ${R.t.B}`); }
    else if (cnt('letsplay')) { R.mode = 'lv'; cmp = [sA.lvn, sB.lvn]; R.notes.push(`Let's Play: vence o maior nível (${sA.lvn} × ${sB.lvn})`); }
    else if (cnt('fastbpm') && cnt('slowbpm')) { R.mode = 'tie'; forceTie = true; R.notes.push('Fast e Slow na mesma rodada: vai para o desempate'); }
    else if (cnt('fastbpm')) { R.mode = 'bpm'; cmp = [sA.bpm, sB.bpm]; R.notes.push(`Fast: vence o maior BPM (${sA.bpm} × ${sB.bpm})`); }
    else if (cnt('slowbpm')) { R.mode = 'bpm'; cmp = [sB.bpm, sA.bpm]; R.notes.push(`Slow: vence o MENOR BPM (${sA.bpm} × ${sB.bpm})`); }
    else if (S.sortM && S.sortM.left > 0) { R.mode = 'sort'; cmp = S.sortM.m === 'bpm' ? [sA.bpm, sB.bpm] : [sA.lvn, sB.lvn]; R.notes.push(`Sort by ${S.sortM.m === 'bpm' ? 'BPM' : 'Difficulty'}: vence o maior ${S.sortM.m === 'bpm' ? 'BPM' : 'nível'} (${cmp[0]} × ${cmp[1]}), ${S.sortM.left} rodada(s) restante(s)`); }
    else if (cnt('meeting') && V.P.some((x, i) => x > 0 && V.B.some(y => y === x))) { R.mode = 'meet'; forceTie = true; R.notes.push("It's a Meeting: há skills empatadas, vai para o desempate"); }
    if (!mir) R.w = forceTie || cmp[0] === cmp[1] ? null : cmp[0] > cmp[1] ? 'P' : 'B';
    if (!R.w && !mir) { // desempate: Level > Max Combo > BPM (maior vence). Up! Up! garante a vitória; Down! Down! inverte (menor vence)
      const up = sp.P === 'upup' && sp.B !== 'upup' ? 'P' : sp.B === 'upup' && sp.P !== 'upup' ? 'B' : null;
      if (up) { R.w = up; R.tb = 'Up! Up!'; R.notes.push(`Up! Up! (${nm(up)}): vitória garantida no empate`); }
      else { const inv = cnt('downdown') > 0;
        for (const [f, n] of [['lvn', 'Level'], ['cb', 'Max Combo'], ['bpm', 'BPM']]) if (sA[f] !== sB[f]) {
          R.w = (sA[f] > sB[f]) !== inv ? 'P' : 'B'; R.tb = `${n} (${sA[f]} × ${sB[f]})${inv ? ' – Down! Down!: menor vence' : ''}`; R.notes.push(`Empate em ${R.mode === 'radar' ? 'Groove Radar' : SK[sk]}: desempate por ${R.tb}`); break; } } }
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
      else if (R.mode === 'mirror') S[w].cur.seen = true; // BPM não gasta pontos
      else if (R.mode === 'radar') { const c = S[w].cur; V[l].forEach((x, i) => Eng.hurt(c, i, x)); c.seen = true; R.notes.push(`Groove Radar: ${nm(w)} perde o valor de cada skill de ${nm(l)}`); }
      else { const c = S[w].cur, take = Math.min(c.v[sk], R.t[l]); c.v[sk] -= take; // o dano sai da base e, no que passar, do bônus de campo (xd), para o bônus também se desgastar
        if (R.t[l] > take) { c.xd = c.xd || [0, 0, 0, 0, 0, 0]; c.xd[sk] += R.t[l] - take; } S[w].cur.seen = true; } // a vencedora foi revelada nesta rodada e continua ativa
      S.attacker = w; S.ties = 0;
    } else { for (const k of 'PB') { S[k].grave.push(S[k].cur); S[k].cur = null; } R.notes.push('Empate técnico: as duas cartas vão ao cemitério'); }
    for (const k of 'PB') if (sp[k] === 'master') { S.attacker = k; R.notes.push(`Understood Master (${nm(k)}): ${nm(k)} escolhe a skill da próxima rodada`); }
    for (const k of 'PB') { const x = S[k].extra; S[k].extra = null; // 2ª carta do Duo: vira a ativa se a principal caiu; senão volta ao topo do deck
      if (x) { if (!S[k].cur) { S[k].cur = x; x.seen = false; /* nunca foi revelada */ } else S[k].deck.unshift(x); } }
    for (const k of 'PB') { if (S[k].mine > 0) S[k].mine--; if (S[k].burn > 0) S[k].burn--; if (S[k].lock && S[k].lock.left > 0) S[k].lock.left--; }
    const dead = k => !S[k].cur && !S[k].deck.length;
    if (dead('P') || dead('B')) S.over = dead('P') && dead('B') ? 'D' : dead('P') ? 'B' : 'P';
    // julgamento da rodada (do ponto de vista do jogador): vitória por margem >=5 Marvelous, 2-4 Perfect, 1 Great, desempate Good; derrota/empate técnico Miss.
    // Em rodadas de FREEZE (hold) há ainda O.K. (venceu) ou N.G. (perdeu/empate técnico).
    const d = R.mode === 'mirror' ? 1 : R.mode && R.mode !== 'radar' ? 1 : Math.abs(R.t.P - R.t.B); // modos de BPM/nível: vitória simples (Great)
    R.judge = { step: R.w !== 'P' ? 'miss' : R.tb ? 'good' : d >= 5 ? 'marvelous' : d >= 2 ? 'perfect' : 'great', hold: sk === 4 ? (R.w === 'P' ? 'ok' : 'ng') : null };
    S.P.pf = R.judge.step === 'perfect' || R.judge.step === 'marvelous' ? S.P.pf + 1 : 0; S.B.pf = R.w === 'B' && !R.tb && d >= 2 ? S.B.pf + 1 : 0; // sequência de Perfect (ou melhor) de cada lado (In Perfect Form)
    const stepB = R.w === 'B' ? (R.tb ? 'good' : d >= 5 ? 'marvelous' : d >= 2 ? 'perfect' : 'great') : 'miss', stepOf = { P: R.judge.step, B: stepB };
    R.steps = stepOf;
    for (const k of 'PB') { S[k].mv = stepOf[k] === 'marvelous' ? S[k].mv + 1 : 0; S[k].lastWon = R.w === k; }
    const RK = ['good', 'great', 'perfect', 'marvelous'];
    for (const [x, need, n] of [['jmarv', 'marvelous', 5], ['jperf', 'perfect', 3], ['jgreat', 'great', 2], ['jgood', 'good', 1]]) for (const k of 'PB') if (sp[k] === x) { // cartas de julgamento: bônus permanente na carta vencedora
      const c = S[k].cur, mx = c ? c.v.indexOf(Math.max(...c.v)) : 0, jk = Number.isInteger(opt[k] && opt[k].jk) && opt[k].jk >= 0 && opt[k].jk < 6 ? opt[k].jk : mx;
      if (R.w === k && c && RK.indexOf(stepOf[k]) >= RK.indexOf(need)) { c.v[jk] += n; R.notes.push(`${SPECIALS[x].n} (${nm(k)}): ${stepOf[k].toUpperCase()}! ${SONG_BY_ID[c.id].n} ganha +${n} em ${SK[jk]} (permanente)`); } else R.notes.push(`${SPECIALS[x].n} (${nm(k)}): a condição não foi cumprida`); }
    for (const k of 'PB') { const o = other(k);
      if (sp[k] === 'miss') { if (R.w === o) { const jk = Number.isInteger(opt[k] && opt[k].jk) && opt[k].jk >= 0 && opt[k].jk < 6 ? opt[k].jk : sk; S[k].pend.push({ t: 'miss', sk: jk, n: 5 }); R.notes.push(`Miss... (${nm(k)}): a próxima carta ganha +5 em ${SK[jk]}`); } else R.notes.push(`Miss... (${nm(k)}): você não perdeu a rodada`); }
      if (sp[k] === 'sorry' && R.w === o) { S[k].pend.push({ t: 'zero', sk }); R.notes.push(`Sorry (${nm(k)}): ${SK[sk]} ficará zerada na próxima carta`); }
      if (S[k].swt > 0 && S[k].cur && isSweetSong(S[k].cur)) { S[k].cur.v = S[k].cur.v.map(x => x + 1); R.notes.push(`Thanks for your hard work (${nm(k)}): Sweet Sweet ♥ Magic +1 em tudo`); }
      if (sp[k] === 'phantom') { const n = S[o].deck[0]; R.phantom = R.phantom || {}; R.phantom[k] = n ? { id: n.id, v: [...n.v] } : null; R.notes.push(`Phantom (${nm(k)}): ${n ? 'próxima carta de ' + nm(o) + ' revelada' : nm(o) + ' não tem mais cartas no baralho'}`); } }
    if (S.sortM) { S.sortM.left--; if (S.sortM.left <= 0) S.sortM = null; }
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
