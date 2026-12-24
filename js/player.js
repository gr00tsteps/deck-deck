// Estado do jogador: cartas possuídas, moedas, missões, modos liberados e progresso da história.
// Sem DOM. Tudo passa por operações (give, addCoins, finishMission...), registradas em `log`:
// quando existirem contas, cada operação vira um evento validado no servidor, sem reescrever o jogo.
const Player = (() => {
  const KEY = 'ddr-player', VER = 3;
  const CHARS = ['player', 'bot', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12', 'c13', 'c14', 'c15', 'c16', 'c17']; // personagens (avatares) que podem ser liberados; 'player' = Babylon
  const MODES = ['story', 'quick', 'rank', 'tour', 'coll'];
  // Valores iniciais dos modos: a História começa aberta; Partida Rápida e Rankeada abrem por missão; Coleção abre ao fim do tutorial.
  const MODE_DEFAULT = { story: true, quick: false, rank: false, tour: false, coll: false };
  const fresh = () => ({ v: VER, created: Date.now(), cards: {}, specs: {}, chars: {}, fx: {}, coins: 0, missions: {}, modes: { ...MODE_DEFAULT }, story: { chapter: 0, mission: 0, picks: [] }, log: [] });
  let S = fresh(), store = null; const subs = [];
  try { store = window.localStorage; } catch (e) {}

  const int0 = n => (Number.isFinite(+n) && +n > 0 ? Math.floor(+n) : 0);
  // Valida o que veio do disco: nada de ids que não existem, números negativos ou campos faltando.
  function sanitize(o) {
    const s = fresh();
    if (!o || typeof o !== 'object') return s;
    s.created = int0(o.created) || s.created;
    if (o.cards && typeof o.cards === 'object') for (const [id, c] of Object.entries(o.cards)) if (typeof SONG_BY_ID !== 'undefined' && SONG_BY_ID[id]) s.cards[id] = { t: int0(c && c.t) || Date.now(), seen: !!(c && c.seen) };
    if (o.specs && typeof o.specs === 'object') for (const [k, c] of Object.entries(o.specs)) if (typeof SPECIALS !== 'undefined' && SPECIALS[k]) s.specs[k] = { t: int0(c && c.t) || Date.now() };
    if (o.chars && typeof o.chars === 'object') for (const k of Object.keys(o.chars)) if (CHARS.includes(k)) s.chars[k] = { t: int0(o.chars[k] && o.chars[k].t) || Date.now() };
    if (o.fx && typeof o.fx === 'object') for (const k of Object.keys(o.fx).slice(0, 40)) if (o.fx[k]) s.fx[String(k).slice(0, 40)] = 1;
    s.coins = int0(o.coins);
    if (o.missions && typeof o.missions === 'object') for (const [id, m] of Object.entries(o.missions)) if (m && typeof m === 'object') s.missions[id] = { done: !!m.done, best: Math.min(100, Math.max(0, +m.best || 0)), stars: Math.min(3, int0(m.stars)), tries: int0(m.tries), card: typeof SONG_BY_ID !== 'undefined' && SONG_BY_ID[m.card] ? +m.card : null };
    if (o.modes && typeof o.modes === 'object') for (const k of MODES) if (typeof o.modes[k] === 'boolean') s.modes[k] = o.modes[k];
    if (o.story && typeof o.story === 'object') s.story = { chapter: int0(o.story.chapter), mission: int0(o.story.mission), picks: Array.isArray(o.story.picks) ? o.story.picks.map(Number).filter(id => typeof SONG_BY_ID !== 'undefined' && SONG_BY_ID[id]).slice(0, 8) : [], pend: sanPend(o.story.pend), stg: o.story.stg && typeof o.story.stg === 'object' ? Object.fromEntries(Object.keys(o.story.stg).filter(k => /^c\d+m\d+$/.test(k)).map(k => [k, Math.min(9, int0(o.story.stg[k]))])) : {}, picked: o.story.picked && typeof o.story.picked === 'object' ? Object.fromEntries(Object.keys(o.story.picked).filter(k => /^c\d+m\d+$/.test(k)).map(k => [k, typeof o.story.picked[k] === 'string' && /^[a-z_0-9]{2,12}$/.test(o.story.picked[k]) ? o.story.picked[k] : 1])) : {} };
    if (Array.isArray(o.log)) s.log = o.log.slice(-60).filter(e => e && typeof e === 'object');
    return s;
  }
  // Migrações futuras entram aqui (v1 → v2...), sem perder o progresso de quem já jogou.
  const migrate = o => {
    if (o && typeof o === 'object' && (o.v || 1) < 2 && o.modes) o.modes.story = true; // v1 → v2: Modo História passa a vir liberado
    if (o && typeof o === 'object' && (o.v || 1) < 3 && o.missions && typeof o.missions === 'object') { // v2 → v3: estrelas/recorde passam a seguir a NOTA (C 50 · B 75 · A 80 · AA 90 · AAA 100), não o EX score
      for (const m of Object.values(o.missions)) if (m && m.done) { const b = +m.best || 0; m.best = b >= 95 ? 90 : b >= 80 ? 75 : 50; m.stars = m.best >= 80 ? 3 : m.best >= 75 ? 2 : 1; } // ≥95 → AA (3★) · ≥80 → B (2★) · resto → C (1★)
    }
    return o;
  };

  function load() {
    let old = false;
    try { const raw = store && store.getItem(KEY); const o = raw ? JSON.parse(raw) : null; old = !!o && (o.v || 1) < VER; S = raw ? sanitize(migrate(o)) : fresh(); } catch (e) { S = fresh(); }
    if (old) save(); // grava já migrado
    return S;
  }
  function save() { try { store && store.setItem(KEY, JSON.stringify(S)); } catch (e) {} subs.forEach(f => { try { f(S); } catch (e) {} }); }
  const note = (type, d = {}) => { S.log.push({ t: Date.now(), type, ...d }); if (S.log.length > 60) S.log.shift(); };

  const has = id => !!S.cards[id];
  const count = () => Object.keys(S.cards).length;
  const isNew = id => !!S.cards[id] && !S.cards[id].seen;
  const newCount = () => Object.values(S.cards).filter(c => !c.seen).length;

  function give(id, why = 'reward') { id = +id; if (!SONG_BY_ID[id] || has(id)) return false; S.cards[id] = { t: Date.now(), seen: false }; note('card', { id, why }); save(); return true; }
  // Cartas de efeito (especiais) que o jogador possui
  const hasSpecial = k => !!S.specs[k];
  function revokeSpecial(k) { if (!S.specs[k]) return false; delete S.specs[k]; note('special-revoked', { k }); save(); return true; }
  function giveSpecial(k, why = 'reward') { if (!SPECIALS[k] || S.specs[k]) return false; S.specs[k] = { t: Date.now() }; note('special', { k, why }); save(); return true; }
  // efeitos que só acontecem uma vez (ex.: alerta vermelho da missão de chefe)
  const fxSeen = k => !!S.fx[k];
  function fxMark(k) { if (!S.fx[k]) { S.fx[k] = 1; save(); } }
  const hasChar = k => !!S.chars[k];
  function giveChar(k, why = 'reward') { if (!CHARS.includes(k) || S.chars[k]) return false; S.chars[k] = { t: Date.now() }; note('char', { k, why }); save(); return true; }
  function giveMany(ids, why) { let n = 0; ids.forEach(id => { id = +id; if (SONG_BY_ID[id] && !has(id)) { S.cards[id] = { t: Date.now(), seen: false }; note('card', { id, why }); n++; } }); if (n) save(); return n; }
  function markSeen(id) { if (id === undefined) Object.values(S.cards).forEach(c => (c.seen = true)); else if (S.cards[id]) S.cards[id].seen = true; save(); }
  function addCoins(n, why = 'reward') { n = int0(n); if (!n) return 0; S.coins += n; note('coins', { n, why }); save(); return n; }
  function spendCoins(n, why = 'spend') { n = int0(n); if (n > S.coins) return false; S.coins -= n; note('spend', { n, why }); save(); return true; }
  function unlock(mode, on = true) { if (!MODES.includes(mode)) return; if (S.modes[mode] !== !!on) { S.modes[mode] = !!on; note('mode', { mode, on: !!on }); save(); } }
  const modeOpen = mode => !!S.modes[mode];
  // escolha de cartas pendente (ex.: 2 de 5 ao fim do capítulo): fica salva até o jogador escolher
  const sanPend = p => (p && Array.isArray(p.ids) ? { ids: p.ids.map(Number).filter(id => typeof SONG_BY_ID !== 'undefined' && SONG_BY_ID[id]).slice(0, 40), n: Math.min(12, Math.max(1, int0(p.n) || 1)), title: String(p.title || '').slice(0, 80) } : null);
  function setPend(p) { S.story.pend = sanPend(p); save(); }
  function setPicks(ids) { S.story.picks = ids.map(Number).filter(id => SONG_BY_ID[id]).slice(0, 8); note('picks', { ids: S.story.picks }); save(); } // cartas iniciais escolhidas no tutorial
  function setChapter(n) { n = int0(n); if (n > S.story.chapter) { S.story.chapter = n; note('chapter', { n }); save(); } }

  // Sorteia uma carta do inimigo que o jogador AINDA não tem. Se não sobrar nenhuma, a recompensa vira moedas.
  function drawCard(pool, rnd = Math.random) {
    const cand = [...new Set(pool.map(Number))].filter(id => SONG_BY_ID[id] && !has(id));
    return cand.length ? cand[rnd() * cand.length | 0] : null;
  }

  // Recompensas por missão (valores iniciais; ajuste conforme o teste de sensação).
  const CFG = {
    minCoins: 2,                                  // tentativa perdida
    maxCoins: 20,                                 // moedas da 1ª vitória com nota máxima (AAA = 100%); as outras notas pagam a % da nota
    repeatBase: 2,                                // repetição sem superar o recorde
    fallbackCoins: 15,                            // vitória sem carta nova possível
  };
  const bandCoins = pct => Math.round(CFG.maxCoins * Math.min(100, Math.max(0, pct)) / 100); // pct = nota da partida em %: C 50 · B 75 · A 80 · AA 90 · AAA 100
  const starsFor = (win, pct) => (!win ? 0 : pct >= 80 ? 3 : pct >= 75 ? 2 : 1); // C = 1 estrela · B = 2 · A, AA e AAA = 3

  // Fecha uma missão. { win, pct (nota da partida em %: C 50 · B 75 · A 80 · AA 90 · AAA 100), pool (ids das cartas do inimigo), cardReward (padrão true) }
  function finishMission(id, { win, pct = 0, pool = [], cardReward = true, rnd = Math.random } = {}) {
    pct = Math.min(100, Math.max(0, +pct || 0));
    const m = S.missions[id] || (S.missions[id] = { done: false, best: 0, stars: 0, tries: 0, card: null });
    m.tries++;
    const r = { win: !!win, pct, firstClear: false, newBest: false, card: null, coins: 0, stars: starsFor(win, pct) };
    if (!win) { r.coins = CFG.minCoins; }
    else {
      r.firstClear = !m.done; r.newBest = pct > m.best;
      if (r.firstClear) {
        if (cardReward) { const c = drawCard(pool, rnd); if (c !== null) { give(c, 'mission:' + id); r.card = c; m.card = c; } else r.coins += CFG.fallbackCoins; }
        r.coins += bandCoins(pct);
      } else r.coins = r.newBest ? bandCoins(pct) : CFG.repeatBase;
      m.done = true; m.best = Math.max(m.best, pct); m.stars = Math.max(m.stars, r.stars);
    }
    if (r.coins) addCoins(r.coins, 'mission:' + id);
    note('mission', { id, win: !!win, pct: Math.round(pct) });
    save();
    return r;
  }

  const reset = () => { S = fresh(); save(); };
  const export_ = () => JSON.stringify(S);
  const import_ = txt => { try { S = sanitize(migrate(JSON.parse(txt))); save(); return true; } catch (e) { return false; } };
  const onChange = f => subs.push(f);

  load();
  return { MODES, CFG, get state() { return S; }, load, save, has, count, isNew, newCount, give, giveMany, hasSpecial, giveSpecial, revokeSpecial, hasChar, giveChar, CHARS, fxSeen, fxMark, markSeen, addCoins, spendCoins, unlock, modeOpen, setChapter, setPicks, setPend, drawCard, finishMission, reset, exportJSON: export_, importJSON: import_, onChange, _sanitize: sanitize };
})();
