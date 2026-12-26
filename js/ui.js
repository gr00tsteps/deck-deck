const $ = s => document.querySelector(s);
let VS = false; // true no modo VERSUS (online)
let MISSION = null; // missão do Modo História em andamento ({ m }); null nas partidas rápidas
const nm = k => (k === 'P' ? 'Você' : VS ? 'Adversário' : 'Bot');
let DECK = Eng.DEF.songs, NSPEC = Eng.DEF.specs; // tamanho do deck da partida (12/5 no modo normal; missões podem usar menos)
const DEF0 = { ...Eng.DEF }; // regras normais (12 músicas + 5 especiais); setRules() sem argumentos volta a elas
const setRules = (n = DEF0.songs, ns = DEF0.specs) => { DECK = n; NSPEC = ns; Eng.DEF = { songs: n, specs: ns }; };

/* ---------- promises abortáveis: reiniciar/voltar ao menu cancela a partida em curso ---------- */
const ABORT = Symbol('abort'), pend = new Set();
const gp = ex => new Promise((res, rej) => { const h = { rej, t: 0 }; pend.add(h); ex(v => { pend.delete(h); res(v); }, h); });
const abortGame = () => { pend.forEach(h => { clearTimeout(h.t); h.off && h.off(); h.rej(ABORT); }); pend.clear(); $('#ready').hidden = true; };
const sleep = ms => gp((r, h) => { h.t = setTimeout(r, ms); });
const wait = btn => gp(r => (btn.onclick = () => r()));
const netWait = type => gp((r, h) => { h.off = Net.wait(type, r); }); // espera uma mensagem do adversário (abortável)

/* ---------- telas ---------- */
const zoom = $('#zoom'); zoom.src = VERSO;
const AVATARS = ['player', 'bot', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12', 'c13', 'c14', 'c15', 'c16', 'c17'], avSrc = a => (a === 'arrow' ? 'assets/ui/avatar/arrow.png' : `assets/ui/avatar/${AVATARS.includes(a) ? a : 'player'}.webp`); // 'arrow' = personagem fixo do Modo História (fora da seleção)
const AV_NAME = { player: 'Baby-Lon', bot: 'Louis-Concent III', c1: 'Alice', c2: 'Afro/Disco', c3: 'Gus', c4: 'Ruby', c5: 'Queen Zukin', c6: 'Julio', c7: 'Rinon', c8: 'Dark Pix', c9: 'Blue Pix', c10: 'Red Pix', c11: 'Green Pix', c12: 'Bonnie', c13: 'Jenny', c14: 'Zero', c15: 'Rage', c16: 'Yuni', c17: 'Emi' };
// Bust-ups dos personagens (3 poses: 0 neutro, 1 triste, 2 feliz). Quem não tem bust-up usa o avatar antigo. 'h' = recorte do rosto (círculos), sem 'h' = busto inteiro
const BUST = { player: 'baby', bot: 'robo', c1: 'alice', c2: 'disco', c3: 'gus', c4: 'ruby', c5: 'zukin', c6: 'julio', c12: 'bonnie', c13: 'jenny', c14: 'zero', c15: 'rage', c16: 'yuni', c17: 'emi' };
const bustSrc = (a, m = 0, full = false) => (BUST[a] ? `assets/ui/bustup/${BUST[a]}${m}${full ? '' : 'h'}.webp` : avSrc(a));
// Humor do personagem durante a partida: quem vence a rodada fica feliz (2), quem perde fica triste (1); no começo da rodada volta ao neutro (ou triste se restar pouca energia)
const setMood = (k, m) => { const el = $(k === 'P' ? '#mHud .av' : '#oHud .av'), src = bustSrc(k === 'P' ? myAv : oppAv, m); if (el.getAttribute('src') !== src) el.src = src; };
let myAv = 'player', oppAv = 'bot', charNext = null, charBack = null;
try { const a = localStorage.getItem('ddr-avatar'); if (AVATARS.includes(a)) myAv = a; } catch (e) {}
const MENUISH = new Set(['menu', 'modes', 'mode', 'vsel', 'vsh', 'vsj']); // telas com o visual do menu inicial
const show = id => {
  document.querySelectorAll('.scr').forEach(s => (s.hidden = s.id !== id));
  document.body.className = id + (MENUISH.has(id) ? ' menu' : '') + (VS ? ' vsm' : ''); $('#bH').hidden = MENUISH.has(id); $('#bR').hidden = id !== 'battle' || VS;
  zoom.hidden = !(id === 'build' || id === 'battle'); $('#lstats').hidden = id !== 'battle'; window.scrollTo(0, 0);
};
function modal(html, btns) {
  return new Promise(res => {
    $('#mbody').innerHTML = html; const b = $('#mbtns'); b.innerHTML = '';
    btns.forEach(([t, v, c]) => { const x = document.createElement('button'); x.textContent = t; x.className = c || ''; x.onclick = () => { $('#modal').hidden = true; res(v); }; b.append(x); });
    $('#modal').hidden = false; Snd.play('modal');
  });
}
const ask = t => modal(`<p>${t}</p>`, [['Sim', true, 'big'], ['Não', false]]);

/* ---------- sons globais de interface ---------- */
let lastH = null;
const TOUCH = matchMedia('(hover:none)').matches; // celular/tablet: sem hover, preview por toque
document.addEventListener('pointerover', e => {
  if (e.pointerType && e.pointerType !== 'mouse') return; // sem som de hover em toque
  const t = e.target.closest('button:not(:disabled),.grid .card,.sprow .card:not(.off)');
  if (t && t !== lastH) { lastH = t; Snd.play('hover', 0.35); } else if (!t) lastH = null;
});
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled && b.id !== 'bM' && b.id !== 'bS') Snd.play(b.dataset.snd || 'click'); });
$('#bM').onclick = e => (e.currentTarget.style.opacity = Snd.toggleM() ? 0.45 : 1);
$('#bS').onclick = e => (e.currentTarget.style.opacity = Snd.toggleS() ? 0.45 : 1);

/* ---------- preview por toque (mobile) ---------- */
const openPreview = id => { $('#pv img').src = img(id); $('#pv').hidden = false; Snd.play('modal', 0.4); };
$('#pv').onclick = () => ($('#pv').hidden = true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#pv').hidden = true; });

/* ---------- cartas ---------- */
function mkCard(id, up) {
  const d = document.createElement('div'); d.className = 'card' + (up ? ' up' : '');
  d.innerHTML = `<div class="in"><img class="bk" src="${VERSO}" alt=""><img class="fr" src="${id ? img(id) : VERSO}" alt=""></div>`;
  return d;
}
function zoomable(el, getId) {
  el.onmouseenter = () => { const id = getId(); if (id) zoom.src = img(id); };
  el.onmouseleave = () => (zoom.src = VERSO);
}
function setPile(el, n) { el.innerHTML = n ? `<img src="${VERSO}" alt=""><b>${n}</b>` : '<i>vazio</i>'; }
function setGauge(sel, n, max = DECK) {
  const g = $(sel); g.style.setProperty('--p', (n / max) * 100 + '%'); g.dataset.s = n >= max ? 'full' : n <= Math.min(3, Math.ceil(max / 4)) ? 'danger' : 'ok'; g.querySelector('b').textContent = `${n}/${max}`;
}
// Marcadores sobre os atributos da carta (posições no layout original, em %). Só aparecem onde o valor difere do impresso.
const POS = [[11, 60.5], [11, 67], [87, 61], [87, 67.2], [11, 73.5], [87, 73.8]];
function overlay(cardEl, shown, id, sk) {
  cardEl.querySelectorAll('.bd').forEach(b => b.remove());
  const printed = SONG_BY_ID[id].s;
  shown.forEach((v, i) => {
    const d = v - printed[i]; if (!d && i !== sk) return;
    const b = document.createElement('div'); b.className = 'bd ' + (d < 0 ? 'dn' : d > 0 ? 'up' : 'pk');
    b.style.left = POS[i][0] + '%'; b.style.top = POS[i][1] + '%'; b.textContent = String(v).padStart(2, '0');
    b.title = `${SK[i]}: impresso ${printed[i]}`; cardEl.append(b);
  });
}
// Valores atuais da carta ativa, com o bônus duradouro do Shock Arrow (+1 nas músicas ⚡ enquanto ativo)
const curVals = k => { const c = S[k].cur, b = (S[k].mine > 0 && SHOCK.includes(c.id) ? 1 : 0) + (S[k].bab > 0 && SONG_BY_ID[c.id].lv === 'Beginner' ? 1 : 0) + fieldAdd(S[k], c); const eb = S[k].emi > 0 && isEmiSong(c); let v = c.v.map(x => (eb ? emiUp(x + b) : x + b)); if (S[k].yun > 0 && isYuniSong(c)) v = v.map(yuniUp); if (S.P.rub > 0 || S.B.rub > 0) { if (!RUBY_THEME.has(c.id)) v = v.map(x => Math.max(0, x - 2)); if (RUBY_UP.has(normN(SONG_BY_ID[c.id].n))) v = v.map(x => x + 2); } return c.xd ? v.map((x, i) => Math.max(0, x - c.xd[i])) : v; };

/* ---------- menu ---------- */
let started = false;
const PHONE = matchMedia('(hover:none) and (pointer:coarse) and (max-width:900px), (hover:none) and (pointer:coarse) and (max-height:520px)').matches;
async function lockLandscape() {
  if (!PHONE) return;
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {}
  try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
}
function enter() {
  if (started || $('#menu').hidden) return; started = true; lockLandscape();
  Snd.play('coin'); Snd.play('logo'); Snd.bgm('menu');
  const lg = document.querySelector('.logo'), y0 = lg.getBoundingClientRect().top;
  $('#prompt').hidden = true; $('#mainmenu').hidden = false; // o grupo continua centralizado; o logo desliza suavemente para a nova posição
  const dy = y0 - lg.getBoundingClientRect().top; lg.style.transition = 'none'; lg.style.translate = `0 ${dy}px`; void lg.offsetWidth; lg.style.transition = ''; lg.style.translate = '0 0';
}
if (TOUCH) $('#prompt').textContent = 'TOQUE PARA COMEÇAR';
document.addEventListener('click', enter); document.addEventListener('keydown', enter); // 'click' (e não pointerdown): o toque que abre o menu não atinge o botão que aparece embaixo
/* ---------- tela "Modo de jogo": cada modo abre quando o jogador o libera (Player.modes) ---------- */
const MODE_BTN = { story: 'pStory', quick: 'pQuick', rank: 'pRank', tour: 'pTour', coll: 'pColl' };
const MODE_SUB = { story: 'Em breve', quick: 'Single · Versus', rank: 'Em breve', tour: 'Em breve', coll: 'Em breve' };
function drawModes() {
  for (const k of Player.MODES) { const b = $('#' + MODE_BTN[k]), open = Player.modeOpen(k); b.disabled = !open; b.querySelector('small').textContent = open ? (k === 'quick' ? MODE_SUB.quick : k === 'coll' ? 'Álbum de cartas' : k === 'story' ? (Player.state.story.chapter ? 'Capítulo ' + Player.state.story.chapter : 'Comece sua jornada') : 'Em construção') : (k === 'quick' ? 'Bloqueado' : MODE_SUB[k]); }
}
const soon = n => () => { Snd.play('screen'); modal(`<p><b>${n}</b> ainda está em construção.</p>`, [['OK', true, 'big']]); };
['rank:Rankeada', 'tour:Modo Torneio', 'coll:Coleção'].forEach(s => { const [k, n] = s.split(':'); $('#' + MODE_BTN[k]).onclick = soon(n); });
Player.onChange(drawModes); drawModes();
$('#pStory').onclick = () => { Snd.play('screen'); Story.enter(); };
$('#go').onclick = () => { MISSION = null; setRules(); Snd.play('screen'); drawModes(); show('modes'); };
$('#pBack').onclick = () => show('menu');
$('#pQuick').onclick = () => { MISSION = null; setRules(); Snd.play('screen'); show('mode'); };
$('#mBack').onclick = () => show('modes');
$('#mSingle').onclick = () => { VS = false; Snd.play('screen'); const toBuild = () => { Snd.bgm('build'); lockBuilder(false); show('build'); refresh(); };
  const toChar = () => openChar(() => openDiff(toBuild, toChar), () => show('mode')); toChar(); };
/* ---------- modalidades: limitam as músicas disponíveis (Beginner, Basic, Difficult, Expert, Challenge ou All) ---------- */
const MODES = [ // [id, nível das cartas (null = todas), cor ao selecionar]
  ['beginner', 'Beginner', '#10c7ff'], ['basic', 'Basic', '#ffde00'], ['difficult', 'Difficult', '#e10c0b'],
  ['expert', 'Expert', '#0def0d'], ['challenge', 'Challenge', '#d012f9'], ['all', null, '#ffffff'],
];
const MODE_IDS = MODES.map(m => m[0]);
let MODE = 'all'; // modalidade em uso na partida (no VERSUS é a que o anfitrião escolheu)
const modePool = (m = MODE) => MISSION ? Story.pool() : (() => { const lv = (MODES.find(x => x[0] === m) || [])[1]; const open = s => !SECRET.has(s.id) || Player.has(s.id); /* a celebrate (easter egg) só aparece para quem a ganhou */ return SONGS.filter(s => open(s) && (!lv || s.lv === lv)); })();
// Partida Rápida SINGLE: só aparecem as cartas que o jogador possui (missões e VERSUS têm regras próprias)
const ownOnly = () => !VS && !MISSION;
const hasSp = k => (SPECIALS[k].char ? Player.hasChar(SPECIALS[k].char) : Player.hasSpecial(k)); // especial que o jogador possui (inclui cartas de personagem)
const poolView = () => (ownOnly() ? modePool().filter(s => Player.has(s.id)) : modePool());
const inMode = (id, m = MODE) => modePool(m).some(s => s.id === id);
/* ---------- filtro por versão do jogo (logos em assets/ui/versions/): vale só para as músicas; especiais não entram ---------- */
let VER = null; // versão filtrada (null = todas)
const vShow = s => inMode(s.id) && (!ownOnly() || Player.has(s.id)) && (!VER || s.v === VER);
function applyFilter() { document.querySelectorAll('#gS > *').forEach(c => (c.hidden = !vShow(SONG_BY_ID[+c.dataset.k]))); }
function drawVf() {
  $('#vf').innerHTML = '<button class="vchip vall on" data-v="">Todas</button>' + VERSIONS.map(([id, n]) => `<button class="vchip" data-v="${id}" aria-label="${n}"><img src="assets/ui/versions/${id}.png" alt="${n}" loading="lazy"></button>`).join('');
}
function refreshVf(pool = poolView()) { // desativa versões sem cartas na modalidade; mostra a contagem no tooltip
  if (VER && !pool.some(s => s.v === VER)) VER = null;
  document.querySelectorAll('#vf .vchip').forEach(b => {
    const v = b.dataset.v, n = v ? pool.filter(s => s.v === v).length : pool.length, name = v ? VERSIONS.find(x => x[0] === v)[1] : 'Todas as versões';
    b.disabled = !n; b.title = `${name} · ${n} carta${n === 1 ? '' : 's'}`; b.classList.toggle('on', (VER || '') === v);
  });
}
$('#vf').onclick = e => { const b = e.target.closest('.vchip'); if (!b || b.disabled) return; const v = b.dataset.v || null; VER = v && VER === v ? null : v; refreshVf(); applyFilter(); Snd.play('select', 0.5); $('#vf').closest('.bscroll').scrollTop = 0; };
$('#vf').addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); $('#vf').scrollLeft += e.deltaY; } }, { passive: false }); // roda do mouse rola a faixa na horizontal
function applyMode() { // filtra o catálogo do montador de deck e recalcula o Groove Radar
  document.querySelectorAll('#gE > *').forEach(c => (c.hidden = MISSION ? !Story.specPool().includes(c.dataset.k) : SPECIALS[c.dataset.k].char || SPECIALS[c.dataset.k].nw ? !hasSp(c.dataset.k) : ownOnly() && !hasSp(c.dataset.k))); // missão: só especiais que o jogador tem/recebeu emprestados
  const pool = poolView();
  if (ownOnly()) setRules(Math.min(DEF0.songs, pool.length), Math.min(DEF0.specs, [...SPEC_KEYS, ...SPEC2_KEYS, ...CHAR_SPEC_KEYS].filter(hasSp).length)); // deck menor se o jogador tem poucas cartas (sem completar com cartas que ele não tem)
  refreshVf(pool); applyFilter();
  [...pick.s].forEach(id => !inMode(id) && pick.s.delete(id));
  [...pick.s].slice(DECK).forEach(id => pick.s.delete(id)); [...pick.e].slice(NSPEC).forEach(k => pick.e.delete(k));
  if (ownOnly()) { [...pick.s].filter(id => !Player.has(id)).forEach(id => pick.s.delete(id)); [...pick.e].filter(k => !hasSp(k)).forEach(k => pick.e.delete(k)); }
  else if (!MISSION) [...pick.e].filter(k => SPECIALS[k].char && !hasSp(k)).forEach(k => pick.e.delete(k)); // Versus: cartas de personagem só as que você desbloqueou // fora das missões: nada que o jogador não tem (ex.: especial emprestado numa missão não vaza para a Partida Rápida)
  else if (MISSION) { const sp = Story.specPool(); [...pick.e].filter(k => !sp.includes(k)).forEach(k => pick.e.delete(k)); }
  RAD_MAX = SK.map((_, i) => pool.map(s => s.s[i]).sort((a, b) => b - a).slice(0, DECK).reduce((a, b) => a + b, 0));
  const tag = $('#modeTag'); tag.hidden = !!MISSION; if (MISSION) return; tag.src = `assets/ui/diff/${MODE}.png`; tag.alt = MODE;
  tag.style.setProperty('--c', MODES.find(x => x[0] === MODE)[2]);
}
// Modalidades bloqueadas: só abrem se o jogador (e, no VERSUS, também o adversário) tiver cartas daquele nível. All abre com qualquer carta.
const myLevels = () => MODES.map(m => m[1]).filter(lv => lv && SONGS.some(s => s.lv === lv && Player.has(s.id)));
const lvOpen = (id, levels) => { const lv = (MODES.find(x => x[0] === id) || [])[1]; return lv ? levels.includes(lv) : levels.length > 0; };
let peerLv = null; // níveis em que o adversário tem cartas (VERSUS); null = ainda não chegou
const modeFree = id => lvOpen(id, myLevels()) && (!VS || (peerLv !== null && lvOpen(id, peerLv)));
function drawDiff(sel, locked) {
  $('#dGrid').innerHTML = MODES.map(([id, lv, col]) => { const free = modeFree(id); return `<button class="dbtn${id === sel ? ' on' : ''}${free ? '' : ' lockd'}" role="radio" aria-checked="${id === sel}" aria-label="${lv || 'All'}${free ? '' : ' (bloqueada)'}" data-m="${id}" style="--c:${col}"${locked || !free ? ' disabled' : ''}><img class="off" src="assets/ui/diff/${id}_off.png" alt=""><img class="on" src="assets/ui/diff/${id}_on.png" alt=""><small>${free ? (VS ? modePool(id).length : modePool(id).filter(s => Player.has(s.id)).length) + ' cartas' : 'bloqueada'}</small></button>`; }).join('');
}
let diffSel = 'all';
function openDiff(next, back) { // SINGLE e anfitrião do VERSUS escolhem; o convidado só aguarda
  const guest = VS && Net.role !== 'host';
  peerLv = null; diffSel = null; drawDiff(diffSel, guest);
  if (VS) { Net.send({ t: 'lvs', lv: myLevels() }); netWait('lvs').then(m => { peerLv = Array.isArray(m.lv) ? m.lv.filter(x => typeof x === 'string') : []; if (diffSel && !modeFree(diffSel)) { diffSel = null; $('#dOk').disabled = true; } drawDiff(diffSel, guest); }).catch(e => { if (e !== ABORT) throw e; }); } $('#dBack').hidden = !back; $('#dOk').hidden = guest; $('#dOk').disabled = true; $('#dWait').hidden = !guest; // nenhuma modalidade vem pré-selecionada
  $('#dNote').hidden = guest; show('diff');
  $('#dOk').onclick = () => { if (!diffSel) return; if (!VS && !SONGS.some(s => Player.has(s.id) && inMode(s.id, diffSel))) return modal('<p>Você ainda não tem cartas dessa modalidade. Ganhe mais cartas no <b>Modo História</b>.</p>', [['OK', true, 'big']]); MODE = diffSel; if (VS) Net.send({ t: 'mode', m: MODE }); applyMode(); Snd.play('start'); next(); };
  $('#dBack').onclick = () => back && back();
  if (guest) netWait('mode').then(m => { const v = MODE_IDS.includes(m.m) ? m.m : 'all'; diffSel = MODE = v; drawDiff(v, true); Snd.play('select'); setTimeout(() => { if (VS) { applyMode(); next(); } }, 1300); }).catch(e => { if (e !== ABORT) throw e; });
}
$('#dGrid').onclick = e => { const b = e.target.closest('.dbtn'); if (!b || b.disabled) return; diffSel = b.dataset.m; Snd.play('select'); drawDiff(diffSel, false); $('#dOk').disabled = false; };

/* ---------- seleção de personagem (SINGLE e VERSUS): o escolhido vira o seu avatar ---------- */
// Personagens liberados por missão. Enquanto nenhum foi liberado (ex.: painel de dev), o Babylon fica disponível.
const avOpen = a => Player.hasChar(a) || (a === 'player' && !AVATARS.some(x => Player.hasChar(x)));
function drawChar() {
  if (!avOpen(myAv)) myAv = AVATARS.find(avOpen) || 'player';
  $('#cBig').src = bustSrc(myAv, 0); $('#cName').textContent = AV_NAME[myAv];
  $('#cGrid').innerHTML = AVATARS.map(a => `<button class="cav${a === myAv ? ' on' : ''}${avOpen(a) ? '' : ' lock'}"${avOpen(a) ? '' : ' disabled'} role="radio" aria-checked="${a === myAv}" data-a="${a}" title="${AV_NAME[a]}" aria-label="${AV_NAME[a]}"><img src="${avSrc(a)}" alt=""></button>`).join('');
}
function openChar(next, back) { charNext = next; charBack = back; $('#cBack').hidden = !back; drawChar(); show('char'); }
$('#cGrid').onclick = e => { const b = e.target.closest('.cav'); if (!b || b.disabled) return; myAv = b.dataset.a; Snd.play('screen'); drawChar(); };
$('#cOk').onclick = () => { try { localStorage.setItem('ddr-avatar', myAv); } catch (e) {} Snd.play('start'); charNext && charNext(); };
$('#cBack').onclick = () => charBack && charBack();
$('#mVersus').onclick = () => { Snd.play('screen'); show('vsel'); };
$('#vBack').onclick = () => show('mode');
/* ---------- Opções: configuração de tela + volumes (salvos no navegador) ---------- */
const OPT = { scr: 'auto', mus: 70, sfx: 70 };
try { Object.assign(OPT, JSON.parse(localStorage.getItem('ddr-opts') || '{}')); } catch (e) {}
const saveOpt = () => { try { localStorage.setItem('ddr-opts', JSON.stringify(OPT)); } catch (e) {} };
const SCR_NAME = { wide: 'Widescreen', sq: 'Quadrada' };
// perfil de tela efetivo: automático decide pela proporção da janela (largura/altura); só afeta o PC (janelas >= 1000px)
const autoProf = () => (innerWidth / innerHeight < 1.55 ? 'sq' : 'wide');
function applyProf() {
  const p = OPT.scr === 'auto' ? autoProf() : OPT.scr; document.body.dataset.prof = p;
  const note = $('#oScrNote'); if (note) note.textContent = (innerWidth < 1000 ? 'Esta janela é pequena (tablet/celular): o jogo já usa o layout compacto automaticamente. ' : '') + `Layout em uso: ${SCR_NAME[p]} (janela ${innerWidth}×${innerHeight}, proporção ${(innerWidth / innerHeight).toFixed(2)}:1).`;
}
function applyAudio() { Snd.setMv(OPT.mus / 70); Snd.setSv(OPT.sfx / 70); }
function drawOpts() {
  document.querySelectorAll('#oScr button').forEach(b => { const on = b.dataset.v === OPT.scr; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  $('#oMus').value = OPT.mus; $('#oSfx').value = OPT.sfx; $('#oMusV').textContent = OPT.mus + '%'; $('#oSfxV').textContent = OPT.sfx + '%';
  $('#oFull').hidden = !(document.documentElement.requestFullscreen && document.fullscreenEnabled); applyProf();
}
$('#opt').onclick = () => { drawOpts(); show('opts'); applyProf(); };
$('#oBack').onclick = () => show('menu');
$('#oScr').onclick = e => { const b = e.target.closest('button'); if (!b) return; OPT.scr = b.dataset.v; saveOpt(); drawOpts(); };
$('#oMus').oninput = e => { OPT.mus = +e.target.value; $('#oMusV').textContent = OPT.mus + '%'; applyAudio(); saveOpt(); };
$('#oSfx').oninput = e => { OPT.sfx = +e.target.value; $('#oSfxV').textContent = OPT.sfx + '%'; applyAudio(); saveOpt(); };
$('#oSfx').onchange = () => Snd.play('screen'); // amostra do volume dos efeitos
$('#oFull').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
addEventListener('resize', applyProf); applyAudio(); applyProf();
$('#how').onclick = () => startTutorial(); // "Como jogar" abre o tutorial interativo (js/tutorial.js)

/* ---------- VERSUS: criar partida / inserir PIN ---------- */
const NET_ERR = { 'peer-unavailable': 'PIN não encontrado. Confira os números e peça ao amigo para manter a tela do PIN aberta.', 'no-pin': 'Não foi possível criar um PIN agora. Tente novamente.' };
const netErr = e => NET_ERR[e && e.type] || 'Não foi possível conectar ao servidor de partidas. Verifique sua internet e tente de novo.';
const pinBoxes = t => ($('#pin').innerHTML = [...t.padEnd(4, '·')].map(c => `<i>${c}</i>`).join(''));
async function createRoom() {
  Snd.play('screen'); show('vsh'); pinBoxes(''); $('#hCopy').hidden = true; $('#hStat').textContent = 'Criando a sala…'; $('#hStat').className = 'vstat';
  try {
    const pin = await Net.host(() => enterVsBuild());
    pinBoxes(pin); $('#hCopy').hidden = false; $('#hStat').textContent = 'Aguardando o adversário entrar…'; $('#hStat').className = 'vstat wait';
  } catch (e) { $('#hStat').textContent = netErr(e); $('#hStat').className = 'vstat err'; }
}
$('#vCreate').onclick = createRoom;
$('#hCancel').onclick = () => { Net.close(); show('vsel'); };
$('#hCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#pin').textContent.replace(/\D/g, '')); $('#hCopy').textContent = 'PIN copiado!'; setTimeout(() => ($('#hCopy').textContent = 'Copiar PIN'), 1500); } catch (e) {} };
$('#vJoin').onclick = () => { Snd.play('screen'); show('vsj'); $('#pinIn').value = ''; $('#jGo').disabled = true; $('#jStat').textContent = 'Digite os 4 números do PIN do seu amigo.'; $('#jStat').className = 'vstat'; setTimeout(() => $('#pinIn').focus(), 50); };
$('#jBack').onclick = () => { Net.close(); show('vsel'); };
$('#pinIn').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); $('#jGo').disabled = e.target.value.length !== 4; };
$('#pinIn').onkeydown = e => { if (e.key === 'Enter' && !$('#jGo').disabled) joinRoom(); };
async function joinRoom() {
  const pin = $('#pinIn').value; if ($('#jGo').dataset.busy) return; $('#jGo').dataset.busy = 1; $('#jGo').disabled = true; $('#jStat').textContent = 'Conectando…'; $('#jStat').className = 'vstat wait';
  try { await Net.join(pin); enterVsBuild(); }
  catch (e) { if (e && e.type === 'stale') return; Net.close(); $('#jStat').textContent = netErr(e); $('#jStat').className = 'vstat err'; $('#jGo').disabled = false; Snd.play('invalid'); } finally { delete $('#jGo').dataset.busy; }
}
$('#jGo').onclick = joinRoom;
function enterVsBuild() { // os dois jogadores conectados: vão escolher os decks
  VS = true; Net.onClose(onNetClosed); pick.s.clear(); pick.e.clear(); lockBuilder(false);
  Snd.play('start'); Snd.bgm('build'); openChar(() => openDiff(() => { show('build'); refresh(); }, null), null);
}
function lockBuilder(on) { $('#build').classList.toggle('locked', on); ['#rnd', '#clr'].forEach(i => ($(i).disabled = on)); }
function leaveVersus() { Net.onClose(null); Net.leave(); Net.close(); VS = false; }
async function onNetClosed() { // o adversário saiu / a conexão caiu
  if (!VS) return; abortGame(); playing = false; Net.onClose(null);
  await modal('<p>O adversário saiu da partida ou a conexão caiu.</p>', [['Voltar ao menu', true, 'big']]);
  Net.close(); VS = false; show('menu'); Snd.bgm('menu');
}

/* ---------- deck builder ---------- */
const pick = { s: new Set(), e: new Set() };
function tile(id, t, key) {
  const d = mkCard(id, true); d.dataset.t = t; d.dataset.k = key;
  d.onclick = () => {
    const set = pick[t], lim = t === 's' ? DECK : NSPEC;
    if (set.has(key)) set.delete(key); else if (set.size < lim) set.add(key); else return Snd.play('invalid');
    Snd.play('select'); refresh();
  };
  zoomable(d, () => id);
  d.insertAdjacentHTML('beforeend', '<button class="lupa" aria-label="Ampliar">🔍</button>');
  d.querySelector('.lupa').onclick = e => { e.stopPropagation(); openPreview(id); };
  if (t === 'e') d.title = SPECIALS[key].n + ': ' + SPECIALS[key].d;
  return d;
}
/* ---------- Groove Radar (soma das skills das 12 músicas escolhidas) ---------- */
const RC = { x: 150, y: 124, R: 77 }, NS = 'http://www.w3.org/2000/svg';
let RAD_MAX = SK.map((_, i) => SONGS.map(s => s.s[i]).sort((a, b) => b - a).slice(0, DECK).reduce((a, b) => a + b, 0)); // deck "perfeito" = 100% do eixo
const radPt = (i, f) => { const a = (-90 + 72 * i) * Math.PI / 180; return [RC.x + RC.R * f * Math.cos(a), RC.y + RC.R * f * Math.sin(a)]; };
const radPoly = fr => fr.map((f, i) => radPt(i, Math.max(f, 0.02)).map(n => n.toFixed(1)).join(',')).join(' ');
const radLbl = [[150, 13, 62], [253, 84, 56], [240, 200, 60], [60, 200, 42], [47, 84, 70]]; // [x, y, largura] do rótulo de cada eixo (mesma ordem de RADAR_ORDER)
function svgEl(t, at, txt) { const e = document.createElementNS(NS, t); for (const k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; return e; }
/* Fábrica de Groove Radar: o da montagem (rótulos completos) e os da batalha (compactos: só o valor, em círculos coloridos). */
function mkRadar(s, pfx, { fill = '#02f5b2', stroke = '#aaffe6', compact = false } = {}) {
  const ring = f => [0, 1, 2, 3, 4].map(i => radPt(i, f).join(',')).join(' '), poly = svgEl('polygon', { id: pfx + 'poly', points: radPoly([0, 0, 0, 0, 0]), fill, 'fill-opacity': 0.72, stroke, 'stroke-width': 2, 'stroke-linejoin': 'round' });
  s.append(svgEl('defs', {}), svgEl('circle', { cx: RC.x, cy: RC.y, r: 93, fill: '#0b0b0b', stroke: '#000', 'stroke-width': 5 }), svgEl('circle', { cx: RC.x, cy: RC.y, r: 89, fill: 'none', stroke: '#6b6b6b', 'stroke-width': 2 }));
  [0.25, 0.5, 0.75].forEach(f => s.append(svgEl('polygon', { points: ring(f), fill: 'none', stroke: '#fff', 'stroke-opacity': 0.18 })));
  for (let i = 0; i < 5; i++) { const [x, y] = radPt(i, 1); s.append(svgEl('line', { x1: RC.x, y1: RC.y, x2: x, y2: y, stroke: '#fff', 'stroke-opacity': 0.55, 'stroke-dasharray': '1.5 5.5', 'stroke-width': 3 })); }
  s.append(svgEl('polygon', { points: ring(1), fill: 'none', stroke: '#fff', 'stroke-width': 1.6, 'stroke-opacity': 0.9 }), poly);
  RADAR_ORDER.forEach((k, i) => {
    const c = SK_COLOR[k];
    if (compact) { const [x, y] = radPt(i, 1.3); s.append(svgEl('circle', { cx: x, cy: y, r: 21, fill: '#111', stroke: c, 'stroke-width': 5 }), svgEl('text', { id: pfx + 'v' + k, x, y: y + 9, class: 'rval cv', 'text-anchor': 'middle' }, '0')); return; }
    const [x, y, w] = radLbl[i];
    s.append(svgEl('rect', { x: x - w / 2, y: y - 9, width: w, height: 18, rx: 9, fill: '#111', stroke: c, 'stroke-width': 2.5 }), svgEl('text', { x, y: y + 4, class: 'rn', 'text-anchor': 'middle' }, SK[k]), svgEl('text', { id: pfx + 'v' + k, x, y: y + 27, class: 'rval', 'text-anchor': 'middle' }, '0'));
  });
  let cur = [0, 0, 0, 0, 0], anim = 0;
  return { // sum = soma de cada skill (índices de SK); skulls = quantas caveiras acender
    set(sum) {
      const to = RADAR_ORDER.map(k => RAD_MAX[k] ? Math.min(1, sum[k] / RAD_MAX[k]) : 0), from = [...cur], t0 = performance.now(); cancelAnimationFrame(anim);
      SK.forEach((_, k) => k !== 5 && ($('#' + pfx + 'v' + k).textContent = sum[k]));
      const step = t => { const p = Math.min(1, (t - t0) / 350), e = 1 - (1 - p) ** 3; cur = from.map((f, i) => f + (to[i] - f) * e); poly.setAttribute('points', radPoly(cur)); if (p < 1) anim = requestAnimationFrame(step); };
      anim = requestAnimationFrame(step);
    } };
}
const skullsOn = (box, total) => { const n = Math.min(10, Math.ceil(total / TRICKS_PER_SKULL)); box.querySelectorAll('img').forEach((im, i) => im.classList.toggle('on', i < n)); };
const fillSkulls = box => { for (let i = 0; i < 10; i++) box.insertAdjacentHTML('beforeend', '<img src="assets/ui/radar/skull.png" alt="">'); };
const radB = mkRadar($('#rsvg'), 'r'); // montagem do deck
fillSkulls($('#skulls')); $('#rtog').onclick = () => { const o = $('#radar').classList.toggle('open'); $('#rtog').setAttribute('aria-expanded', o); };
const radG = { B: mkRadar($('#oRsvg'), 'o', { fill: '#ff5470', stroke: '#ffc2cc', compact: true }), P: mkRadar($('#mRsvg'), 'm', { compact: true }) }; // batalha
fillSkulls($('#oSk')); fillSkulls($('#mSk'));
function updateRadar() {
  const sum = SK.map((_, i) => [...pick.s].reduce((a, id) => a + SONG_BY_ID[id].s[i], 0));
  radB.set(sum); $('#trv').textContent = sum[5]; skullsOn($('#skulls'), sum[5]);
}
/* Radar da batalha: soma dos valores ATUAIS (com buffs/nerfs permanentes) das cartas que ainda estão vivas (baralho + ativa + 2ª do Duo). */
function updateGameRadars() {
  if (!S) return;
  for (const [k, p, t, sk] of [['B', 'o', '#oTv', '#oSk'], ['P', 'm', '#mTv', '#mSk']]) {
    const cards = [...S[k].deck, S[k].cur, S[k].extra].filter(Boolean), sum = SK.map((_, i) => cards.reduce((a, c) => a + (c.v[i] || 0), 0));
    radG[k].set(sum); $(t).textContent = sum[5]; skullsOn($(sk), sum[5]);
  }
}
/* ---------- ordem do deck (PC): reorganiza as músicas escolhidas arrastando ou com ▲ ▼ ---------- */
function moveSong(from, to) { // a ordem do Set = ordem de compra na partida
  const a = [...pick.s]; if (to < 0 || to >= a.length || from === to) return;
  a.splice(to, 0, a.splice(from, 1)[0]); pick.s = new Set(a); Snd.play('select', 0.5); refresh();
}
function drawOrd() {
  const a = [...pick.s], items = [];
  for (let i = 0; i < DECK; i++) {
    const s = SONG_BY_ID[a[i]];
    items.push(s ? `<li draggable="true" data-i="${i}" style="--c:${(MODES.find(m => m[1] === s.lv) || [])[2] || '#fff'}"><b class="on">${i + 1}</b><img src="${img(s.id)}" alt="" draggable="false"><span class="ot"><em>${s.n}</em><small>${s.lv} ${s.lvn}</small></span><span class="mv"><button data-a="up" aria-label="Subir"${i ? '' : ' disabled'}>▲</button><button data-a="dn" aria-label="Descer"${i < a.length - 1 ? '' : ' disabled'}>▼</button></span><button class="rm" data-a="rm" aria-label="Remover">✕</button></li>`
      : `<li class="empty"><b class="on">${i + 1}</b><span class="ot"><small>vazio</small></span></li>`);
  }
  $('#ordList').innerHTML = items.join('');
}
{ const L = $('#ordList'); let drag = null;
  L.onclick = e => { const b = e.target.closest('button'), li = e.target.closest('li[data-i]'); if (!b || !li) return; const i = +li.dataset.i;
    if (b.dataset.a === 'up') moveSong(i, i - 1); else if (b.dataset.a === 'dn') moveSong(i, i + 1); else if (b.dataset.a === 'rm') { pick.s.delete([...pick.s][i]); Snd.play('select', 0.5); refresh(); } };
  L.ondragstart = e => { const li = e.target.closest('li[data-i]'); if (!li) return; drag = +li.dataset.i; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(drag)); };
  L.ondragend = () => { drag = null; L.querySelectorAll('.drag,.over').forEach(x => x.classList.remove('drag', 'over')); };
  L.ondragover = e => { const li = e.target.closest('li[data-i]'); if (drag === null || !li) return; e.preventDefault(); L.querySelectorAll('.over').forEach(x => x !== li && x.classList.remove('over')); li.classList.add('over'); };
  L.ondrop = e => { const li = e.target.closest('li[data-i]'); if (drag === null || !li) return; e.preventDefault(); const from = drag; drag = null; moveSong(from, +li.dataset.i); };
}
function refresh() {
  $('#tE').hidden = !NSPEC; if (!NSPEC && $('#gS').hidden) $('#tS').click(); // sem especiais na missão: some a aba
  updateRadar(); drawOrd();
  document.querySelectorAll('#build .card').forEach(c => { // numera as cartas escolhidas na ordem de escolha (= ordem de compra na partida)
    const set = pick[c.dataset.t], key = c.dataset.t === 's' ? +c.dataset.k : c.dataset.k, has = set.has(key);
    c.classList.toggle('sel', has); if (has) c.dataset.n = [...set].indexOf(key) + 1; else delete c.dataset.n; });
  $('#tS').textContent = `Músicas ${pick.s.size}/${DECK}`; $('#tE').textContent = `Especiais ${pick.e.size}/${NSPEC}`;
  $('#tS').classList.toggle('ok', pick.s.size === DECK); $('#tE').classList.toggle('ok', pick.e.size === NSPEC);
  const ok = pick.s.size === DECK && pick.e.size === NSPEC; if (!$('#build').classList.contains('locked')) { $('#play').disabled = !ok; $('#play').textContent = VS ? 'Pronto ▶' : MISSION ? 'Iniciar missão ▶' : 'Jogar vs Bot ▶'; }
  $('#hint').textContent = ok ? 'Deck completo! As cartas virão na ordem numerada. Clique em "' + (VS ? 'Pronto' : 'Jogar vs Bot') + '".' : `Escolha ${DECK} músicas e ${NSPEC} especiais — a ordem em que você escolhe é a ordem em que serão compradas. ${TOUCH ? 'Toque na lupa 🔍 para ampliar uma carta.' : 'Passe o mouse sobre uma carta para ampliar.'}`;
  if (MISSION) $('#hint').textContent = Story.hint(ok);
}
drawVf(); refreshVf();
const VI = Object.fromEntries(VERSIONS.map((v, i) => [v[0], i]));
$('#gS').append(...SONGS.slice().sort((a, b) => VI[a.v] - VI[b.v] || a.n.localeCompare(b.n) || a.lvn - b.lvn).map(s => tile(s.id, 's', s.id))); // por versão, depois música, depois nível
$('#gE').append(...[...SPEC_KEYS, ...SPEC2_KEYS, ...CHAR_SPEC_KEYS].map(k => tile(SPECIALS[k].id, 'e', k)));
document.querySelectorAll('.tab').forEach(t => (t.onclick = () => {
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t));
  $('#gS').hidden = t.dataset.t !== 's'; $('#gE').hidden = t.dataset.t !== 'e'; $('#vf').hidden = t.dataset.t !== 's';
}));
$('#clr').onclick = () => { pick.s.clear(); pick.e.clear(); refresh(); };
// Aleatório respeita o filtro de versão quando ele tem cartas suficientes
$('#rnd').onclick = () => { const pool = poolView().filter(s => !VER || s.v === VER), r = Eng.randomDeck(pool.length >= DECK ? pool : poolView()); pick.s = new Set(r.songs); pick.e = new Set(MISSION ? Story.specPool().sort(() => Math.random() - .5).slice(0, NSPEC) : ownOnly() ? [...SPEC_KEYS, ...SPEC2_KEYS, ...CHAR_SPEC_KEYS].filter(hasSp).sort(() => Math.random() - .5).slice(0, NSPEC) : r.specs); Snd.play('select'); refresh(); }; // missão: só especiais permitidos
$('#bk').onclick = () => (MISSION ? Story.open() : goMenu(true));
$('#play').onclick = () => (VS ? vsReady() : startBattle());
async function vsReady() { // VERSUS: envia seu deck, espera o do adversário e a semente do embaralhamento
  Net.send({ t: 'deck', songs: [...pick.s], specs: [...pick.e], av: myAv }); lockBuilder(true); $('#play').disabled = true; $('#play').textContent = 'Aguardando adversário…';
  $('#hint').textContent = 'Deck enviado! Aguardando o adversário escolher o dele…';
  try { const opp = await netWait('deck'); await startVersus(opp); } catch (e) { if (e !== ABORT) throw e; }
}
async function startVersus(opp) {
  const okD = d => d && Array.isArray(d.songs) && d.songs.length === DECK && new Set(d.songs).size === DECK && d.songs.every(id => SONG_BY_ID[id] && inMode(id)) && Array.isArray(d.specs) && d.specs.length === NSPEC && new Set(d.specs).size === NSPEC && d.specs.every(k => SPECIALS[k]);
  if (!okD(opp)) { await modal('<p>O deck do adversário é inválido. A partida foi cancelada.</p>', [['OK', true, 'big']]); leaveVersus(); show('menu'); Snd.bgm('menu'); return; }
  vsOpp = opp; oppAv = AVATARS.includes(opp.av) ? opp.av : 'bot'; let seeds;
  if (Net.role === 'host') { seeds = { h: Math.random() * 2 ** 32 >>> 0, g: Math.random() * 2 ** 32 >>> 0 }; Net.send({ t: 'seeds', ...seeds }); }
  else seeds = await netWait('seeds');
  vsSeeds = seeds; return startBattle(false, true);
}

/* ---------- batalha ---------- */
let S, selSp = null, playing = false, botDeck = null, vsOpp = null, vsSeeds = null;
const msg = t => ($('#msg').textContent = t);
const alive = k => S[k].deck.length + (S[k].cur ? 1 : 0) + (S[k].extra ? 1 : 0);

function renderPiles() {
  updateGameRadars();
  setPile($('#oD'), S.B.deck.length); setPile($('#oG'), S.B.grave.length);
  setPile($('#mD'), S.P.deck.length); setPile($('#mG'), S.P.grave.length);
  setGauge('#oGauge', alive('B'), S.B.size); setGauge('#mGauge', alive('P'), S.P.size);
  for (const [k, e] of [['P', '#mF'], ['B', '#oF']]) $(e).textContent = [S[k].mine > 0 ? '⚡ SHOCK ARROW ATIVO' : '', S[k].bab > 0 ? '★ BABYLON ATIVA' : '', S[k].emi > 0 ? '★ EMI ATIVA' : '', S[k].rub > 0 ? '★ RUBY ATIVA' : '', S[k].rag > 0 ? '★ RAGE ATIVA' : '', S[k].yun > 0 ? '★ YUNI ATIVA' : '', S[k].rst > 0 ? '★ RESTAURANTE ATIVO' : '', S[k].fes > 0 ? '★ FESTIVAL ATIVO' : '', S[k].pfm > 0 ? '★ PERFECT FORM (+' + S[k].pf + ')' : '', S[k].burn > 0 ? '🔥 CAMPO MINADO (' + S[k].burn + ')' : '', S[k].apose > 0 ? '★ ALICE’S POSE' : '', S[k].amir > 0 ? '★ ALICE’S MIRROR' : '', S[k].snw > 0 ? '★ SNOW DAYS' : '', S[k].swt > 0 ? '★ SWEET +1/rodada' : '', S[k].fine > 0 ? '★ DOING FINE' : '', S[k].awe > 0 ? '★ AWESOME!' + (S[k].mv >= 3 ? ' (+3)' : '') : '', Eng.held(S[k]) ? '🔒 O.K.!!! (preso em FREEZE)' : '', S[k].ngT && S[k].ngT === S[k].cur ? '⛔ N.G.' : '', S.oni && k === 'P' ? '👹 ONI MODE' : '', S.sortM && k === 'P' ? '↕ SORT BY ' + (S.sortM.m === 'bpm' ? 'BPM' : 'LEVEL') + ' (' + S.sortM.left + ')' : '', S[k].lock && S[k].lock.left > 0 ? '🚫 ' + SK[S[k].lock.sk] + ' BLOQUEADA (' + S[k].lock.left + ')' : ''].filter(Boolean).join(' · ');
  const o = $('#oSp'); o.innerHTML = '';
  S.B.specials.forEach(() => { const c = mkCard(0, false); c.classList.add('sm'); o.append(c); });
  if (!S.B.specials.length) o.innerHTML = '<i>sem especiais</i>';
}
function renderMySp(enabled) {
  const el = $('#mSp'); el.innerHTML = '';
  S.P.specials.forEach(k => {
    const c = mkCard(SPECIALS[k].id, true); c.classList.add('sm'); c.title = SPECIALS[k].n + ': ' + SPECIALS[k].d;
    c.classList.toggle('sel', selSp === k); c.classList.toggle('off', !enabled);
    zoomable(c, () => SPECIALS[k].id);
    if (TOUCH) { // toque: lupa pequena em cada especial abre a carta ampliada (o toque na carta continua selecionando)
      c.insertAdjacentHTML('beforeend', '<button class="lupa mini" aria-label="Ampliar especial">🔍</button>');
      c.querySelector('.lupa').onclick = e => { e.stopPropagation(); openPreview(SPECIALS[k].id); };
    }
    if (enabled) c.onclick = () => {
      selSp = selSp === k ? null : k; Snd.play('select'); renderMySp(true);
      $('#ok').textContent = selSp ? `Usar ${SPECIALS[k].n} ▶` : 'Sem especial ▶';
      msg(selSp ? `${SPECIALS[k].n}: ${SPECIALS[k].d}` : 'Use um especial (opcional) e confirme.');
    };
    el.append(c);
  });
  if (!S.P.specials.length) el.innerHTML = '<i>sem especiais</i>';
}
function renderSkills(sel, locked, onPick) {
  const box = $('#skills'), cur = S.P.cur, base = song(cur).s, vals = curVals('P'); box.innerHTML = '';
  SK.forEach((n, i) => {
    const b = document.createElement('button'), d = base[i] - vals[i];
    b.className = `sk s${i}` + (sel === i ? ' sel' : ''); b.dataset.snd = 'select';
    b.innerHTML = `<small>${n}</small><b>${vals[i]}</b>${d ? `<i class="${d < 0 ? 'bf' : ''}">${d < 0 ? '+' + -d : '−' + d}</i>` : ''}`;
    const lk = Eng.locked(S.P, i); if (lk) { b.classList.add('blk'); b.title = 'Bloqueada pelo G-Genius'; b.insertAdjacentHTML('beforeend', '<i class="bf">🚫</i>'); }
    b.disabled = locked || lk; box.append(b);
    if (!locked && !lk) b.onclick = () => onPick(i);
  });
}
function pickSkill() {
  return gp(r => {
    let sel = null; const ok = $('#ok'); ok.hidden = false; ok.disabled = true; ok.textContent = 'Escolha uma skill';
    const draw = () => renderSkills(sel, false, i => {
      sel = sel === i ? null : i; ok.disabled = sel === null;
      ok.textContent = sel === null ? 'Escolha uma skill' : `Confirmar ${SK[sel]} ▶`; draw(); });
    draw();
    ok.onclick = () => { ok.hidden = true; ok.disabled = false; r(sel); };
  });
}
// Fase dos especiais: seleciona/desseleciona; "Voltar" (só se você atacou) refaz a escolha da skill.
function pickSpecial(canBack, sk) {
  return gp(r => {
    selSp = null; renderMySp(true); msg(`Skill: ${SK[sk]}. Use um especial (opcional) e confirme.`);
    if (TOUCH) $('#mHud').scrollIntoView({ behavior: 'smooth', block: 'end' }); // celular baixo: traz a mão de especiais para a tela
    const ok = $('#ok'), un = $('#undo'); ok.hidden = false; ok.disabled = false; ok.textContent = 'Sem especial ▶'; un.hidden = !canBack;
    const end = v => { ok.hidden = un.hidden = true; renderMySp(false); r(v); };
    ok.onclick = () => end(selSp); un.onclick = () => end('back');
  });
}
const CT = ['marv', 'perf', 'great', 'good']; // cor do combo: Marvelous / Perfect (amarelo) / Great (verde) / Good (azul)
function showCombo(c, el = $('#combo')) {
  if (!c || c.n < 2) { el.hidden = true; return; }
  el.hidden = false; el.querySelector('.cn').innerHTML = String(c.n).split('').map(d => `<img src="assets/ui/combo/${CT[c.tier]}_${d}.png" alt="${d}">`).join('');
  el.querySelector('.cl').src = `assets/ui/combo/label_${c.tier}.png`;
  el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
}
// Painel de julgamentos e Max Combo em tempo real (canto inferior esquerdo da batalha, só PC)
const JK = ['marvelous', 'perfect', 'great', 'good', 'miss', 'ok', 'ng'];
function updateStats(quiet) {
  const vals = { ...Object.fromEntries(JK.map(k => [k, S ? S.j[k] : 0])), max: S ? S.maxCombo : 0 };
  Object.entries(vals).forEach(([k, v]) => { const el = $('#j-' + k); if (!quiet && +el.textContent !== v) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } el.textContent = v; });
}
function judge(R) {
  const { step, hold } = R.judge, el = $('#judge'); el.classList.remove('go');
  el.innerHTML = `<img src="assets/ui/judge/${step}.png" alt="">` + (hold ? `<img class="hold" src="assets/ui/judge/${hold}.png" alt="">` : '');
  void el.offsetWidth; el.classList.add('go');
}

async function round() {
  S.round++; const kp = !!S.P.cur, kb = !!(S.B.cur && S.B.cur.seen); Eng.draw(S); selSp = null; // kp/kb: carta vencedora que continua ativa e já revelada (a 2ª carta do Duo do Bot fica oculta até a revelação)
  zoom.src = VERSO; // o preview não pode manter a imagem de uma carta de rodada anterior
  if (TOUCH) window.scrollTo({ top: 0, behavior: 'smooth' });
  for (const k of 'PB') setMood(k, alive(k) <= S[k].size / 4 ? 1 : 0);
  $('#rd').textContent = `ROUND ${S.round}`; $('#pl').innerHTML = ''; $('#calc').innerHTML = ''; $('#ok').hidden = true; $('#undo').hidden = true;
  const oC = $('#oC'), mC = $('#mC'); oC.innerHTML = mC.innerHTML = ''; oC.className = mC.className = 'slot';
  const oc = mkCard(kb ? S.B.cur.id : 0, kb), mc = mkCard(S.P.cur.id, kp); oC.append(oc); mC.append(mc);
  const myId = S.P.cur.id; oc.dataset.id = kb ? S.B.cur.id : '';
  zoomable(mC, () => (mc.classList.contains('up') ? mc.dataset.id || myId : 0)); zoomable(oC, () => +oc.dataset.id || 0);
  if (TOUCH) { mC.onclick = () => mc.classList.contains('up') && openPreview(+mc.dataset.id || myId); oC.onclick = () => +oc.dataset.id && openPreview(+oc.dataset.id); }
  renderPiles(); renderMySp(false); $('#skills').innerHTML = '';
  if (!kp || !kb) Snd.play('deal');
  await sleep(kp && kb ? 200 : 350);
  if (!kp) { mc.classList.add('up'); Snd.play('flip'); await sleep(650); }
  overlay(mc, curVals('P'), myId); if (kb) overlay(oc, curVals('B'), S.B.cur.id);

  let sk, ps = null;
  for (;;) {
    if (S.attacker === 'P' && Eng.held(S.P)) { sk = 4; msg('O.K.!!!: você está preso em FREEZE até perder a carta.'); renderSkills(4, true); await sleep(900); if (VS) Net.send({ t: 'skill', sk }); }
    else if (S.attacker === 'P') { msg('Sua vez de atacar! Escolha uma skill e confirme.'); sk = await pickSkill(); if (VS) Net.send({ t: 'skill', sk }); } // no VERSUS a skill já vai para o adversário (não dá para voltar)
    else if (sk === undefined) {
      if (VS) { msg('Aguardando o adversário escolher a skill…'); const m = await netWait('skill'); sk = Number.isInteger(m.sk) && m.sk >= 0 && m.sk < 6 ? m.sk : 0; }
      else sk = Eng.held(S.B) ? 4 : MISSION && MISSION.m.botSkill1 !== undefined && S.round === 1 ? MISSION.m.botSkill1 : MISSION && MISSION.m.botSkillBy ? MISSION.m.botSkillBy[Object.keys(MISSION.m.botSkillBy).find(k => S.P.specials.includes(k))] ?? Eng.botSkill(S) : MISSION && MISSION.m.botSkill !== undefined ? MISSION.m.botSkill : botPickSkill(); // missão pode fixar a skill do inimigo
      msg(`${VS ? 'O adversário' : MISSION ? MISSION.m.enemy.name : 'O Bot'} escolheu ${SK[sk]}.`); renderSkills(sk, true); await sleep(1100);
    }
    renderSkills(sk, true);
    if (!S.P.specials.length) break;
    ps = await pickSpecial(S.attacker === 'P' && !VS, sk);
    if (ps !== 'back') break;
  }
  let myBk, myAg; // G-Genius: você escolhe a skill que o adversário não poderá usar
  if (ps === 'again') { const us = [...new Set(S.P.used.filter(u => u !== 'again' && u !== 'madyuni'))]; if (us.length) myAg = await modal('<h3 class="stm">One More Time</h3><p>Escolha o especial já usado para ativar de novo <b>nesta rodada</b>:</p>', us.map(u => [SPECIALS[u].n, u])); }
  if (ps === 'ggen') { const bt = SK.map((n, i) => [n, i]); myBk = await modal('<h3 class="stm">G-Genius</h3><p>Escolha a skill que o adversário ficará <b>impedido de escolher por 5 rodadas</b>:</p>', bt); }
  let myJk, myRev; // cartas novas com escolha: skill do bônus (Marvelous!/Perfect!/Great!/Good!/Miss...) e carta a reviver (Alice). No VERSUS vale a escolha automática.
  if (!VS && ['jmarv', 'jperf', 'jgreat', 'jgood', 'miss'].includes(ps)) myJk = await modal(`<h3 class="stm">${SPECIALS[ps].n}</h3><p>${ps === 'miss' ? 'Escolha a skill que receberá <b>+5 na sua próxima carta</b> se você perder esta rodada:' : 'Escolha a skill que receberá o <b>bônus permanente</b> se a condição for cumprida:'}</p>`, SK.map((n, i) => [n, i]));
  if (!VS && ps === 'cc_c1' && S.P.grave.length) myRev = await modal('<h3 class="stm">Alice</h3><p>Escolha a carta do cemitério que volta ao <b>topo do seu baralho</b>:</p>', S.P.grave.map(c => [`${SONG_BY_ID[c.id].n} (${SONG_BY_ID[c.id].lv})`, c.id]));
  let bs, bkOpp, agOpp, brf; // especial do rival: decidido em segredo, depois que você confirma
  if (VS) {
    Net.send({ t: 'sp', sp: ps, bk: myBk, ag: myAg }); msg('Aguardando o adversário confirmar…'); const m = await netWait('sp');
    bs = S.B.specials.includes(m.sp) ? m.sp : null; bkOpp = Number.isInteger(m.bk) ? m.bk : undefined; agOpp = typeof m.ag === 'string' ? m.ag : undefined;
  } else if (MISSION && MISSION.m.botRandVs && S.B.specials.includes('rand') && S.P.cur.id === MISSION.m.botRandVs && (brf = (() => { const pv = curVals('P'), bv = curVals('B'); if (bv[sk] >= pv[sk]) return undefined; const w = [0, 1, 2, 3, 4, 5].filter(i => i !== sk && bv[i] >= pv[i]); return w.length ? w[Math.random() * w.length | 0] : undefined; })()) !== undefined) bs = 'rand'; // missão: contra a carta indicada, o Babylon usa a Random para cair numa skill em que ele tem vantagem
  else if (MISSION && MISSION.m.specsFinal && S.B.deck.length > 0) bs = null; // missão: o inimigo só usa especiais na última carta
  else if (MISSION && MISSION.m.botAI === 'zero') bs = zeroSp(sk, ps); // Zero, boss do capítulo 2
  else if (MISSION && MISSION.m.botAI === 'yuni2') bs = yuniSp2(sk, ps); // Yuni, capítulo 6, missão 3
  else if (MISSION && MISSION.m.botAI === 'yuni') bs = yuniSp(sk); // Yuni, capítulo 6
  else if (MISSION && MISSION.m.botAI === 'rage4') bs = rageSp4(sk, ps); // boss do Rage
  else if (MISSION && MISSION.m.botAI === 'rage3') bs = rageSp3(sk); // deck do festival do Rage
  else if (MISSION && MISSION.m.botAI === 'rage2') bs = rageSp2(sk); // revanche do Rage
  else if (MISSION && MISSION.m.botAI === 'rage') bs = rageSp(sk); // missão do Rage: especiais por condição (ver rageSp)
  else if (MISSION && MISSION.m.botPlan) bs = (MISSION.m.botPlan.find(e => S.B.specials.includes(e.sp) && (e.first ? S.round === 1 : S.B.grave.length >= e.n)) || {}).sp || null; // missão: o inimigo usa cada especial numa condição fixa (1ª rodada ou depois de N cartas caídas)
  else if (MISSION && MISSION.m.botAfter) bs = S.B.grave.length >= MISSION.m.botAfter.n && S.B.specials.includes(MISSION.m.botAfter.sp) ? MISSION.m.botAfter.sp : null; // missão: o inimigo usa o especial assim que N cartas dele caírem (e nunca antes)
  else bs = MISSION && MISSION.m.botFirst && S.round === 1 && [].concat(MISSION.m.botFirst).some(k => S.B.specials.includes(k)) ? botFirstSp([].concat(MISSION.m.botFirst), sk) : Eng.botSpecial(S, sk); // missão pode forçar o especial do Babylon na 1ª rodada
  let rf; if (MISSION && MISSION.m.randFavor && ps === 'rand') { const pv = curVals('P'), bv = curVals('B'), w = [0, 1, 2, 3, 4, 5].filter(i => i !== sk && pv[i] > bv[i]); if (w.length) rf = w[Math.random() * w.length | 0]; } // missão: o dado cai numa skill em que você vence
  const R = Eng.resolve(S, sk, { P: ps, B: bs }, { P: { blk: myBk, again: myAg, rand: rf, jk: myJk, rev: myRev }, B: VS ? { blk: bs === 'ggen' ? bkOpp : undefined, again: agOpp } : { blk: aiOpt.blk, again: aiOpt.again, rand: bs === 'rand' ? brf : undefined } }); selSp = null; renderMySp(false);
  for (const k of 'PB') { const c = S[k].cur; if (c && R.w === k) c.ws = c.ws && c.ws.sk === R.sk ? { sk: R.sk, n: c.ws.n + 1 } : { sk: R.sk, n: 1 }; } // sequência de vitórias na mesma skill (G-Genius da Yuni)
  const pl = $('#pl');
  for (const [k, sk2] of ['P', 'B'].flatMap(k => [[k, R.sp[k]], [k, R.reuse && R.reuse[k]]]).filter(e => e[1])) {
    const c = mkCard(SPECIALS[sk2].id, true); c.classList.add('pop'); c.title = nm(k); pl.append(c);
    const l = document.createElement('small'); l.textContent = nm(k); c.append(l); Snd.play(sk2 === 'mine' ? 'shock' : 'special'); await sleep(550);
  }
  if (R.sk !== sk) { msg(`🎲 O dado girou: a skill da rodada mudou de ${SK[sk]} para ${SK[R.sk]}!`); Snd.play('select'); document.querySelectorAll('#skills .sk').forEach((x, i) => x.classList.toggle('sel', i === R.sk)); sk = R.sk; await sleep(1400); } // Random
  if (R.ids.P !== myId) { mc.classList.remove('up'); await sleep(450); mc.querySelector('.fr').src = img(R.ids.P); mc.dataset.id = R.ids.P; mc.classList.add('up'); Snd.play('flip'); await sleep(650); }
  if (oc.classList.contains('up') && +oc.dataset.id !== R.ids.B) { oc.classList.remove('up'); await sleep(450); } // Segunda Chance do Bot: a carta antiga some e a nova é virada
  oc.querySelector('.fr').src = img(R.ids.B); oc.dataset.id = R.ids.B;
  if (!oc.classList.contains('up')) { oc.classList.add('up'); Snd.play('flip'); await sleep(800); }

  overlay(mc, R.eff.P, R.ids.P, sk); overlay(oc, R.eff.B, R.ids.B, sk); // bônus/penalidades da rodada
  const cls = R.w === 'P' ? 'w' : R.w === 'B' ? 'l' : 't';
  $('#calc').innerHTML = `<div class="vs"><span>${SK[sk]}</span><b class="${R.w === 'B' ? 'lose' : 'win'}">${R.t.P}</b> × <b class="${R.w === 'P' ? 'lose' : 'win'}">${R.t.B}</b></div>` +
    `<ul>${R.notes.map(n => `<li>${n}</li>`).join('')}</ul><div class="res ${cls}">${R.w === 'P' ? 'VOCÊ VENCEU!' : R.w === 'B' ? nm('B').toUpperCase() + ' VENCEU' : 'EMPATE TÉCNICO'}${R.tb ? '<small> (desempate)</small>' : ''}</div>`;
  setMood('P', R.w === 'P' ? 2 : R.w === 'B' ? 1 : 0); setMood('B', R.w === 'B' ? 2 : R.w === 'P' ? 1 : 0);
  judge(R); showCombo(R.combo); updateStats(); Snd.play(R.w === 'P' ? 'win' : R.w === 'B' ? 'lose' : 'tie');
  const [wc, lc] = R.w === 'P' ? [mC, oC] : R.w === 'B' ? [oC, mC] : [null, null];
  if (wc) { wc.classList.add('win'); lc.classList.add(lc === oC ? 'dieUp' : 'dieDn'); } else { oC.classList.add('dieUp'); mC.classList.add('dieDn'); }
  await sleep(1000); renderPiles();
  msg(R.risky ? `Sacrifício: ${R.risky === 'P' ? 'o adversário venceu por pouco e a carta dele também vai' : 'você venceu por pouco e a sua carta também vai'} para o cemitério.` : R.w ? `${R.w === 'P' ? (VS ? 'A carta do adversário vai' : 'A carta do Bot vai') : 'Sua carta vai'} para o cemitério. A vencedora continua ativa na próxima rodada.` : 'Empate técnico: as duas cartas vão para o cemitério.');
  if (R.phantom && R.phantom.P) { const n = R.phantom.P, sg = SONG_BY_ID[n.id]; await modal(`<h3 class="stm">Phantom</h3><p>Próxima carta do adversário:</p><p><b>${sg.n}</b> (${sg.lv}) · Level ${sg.lvn} · ${sg.cb} combos · BPM ${sg.bpm}</p><p>${SK.map((k, i) => `${k} <b>${n.v[i]}</b>`).join(' · ')}</p>`, [['OK', true, 'big']]); }
  if (!S.over) { const ok = $('#ok'); ok.hidden = false; ok.disabled = false; ok.textContent = 'Próxima rodada ▶'; await wait(ok); ok.hidden = true; }
  else await sleep(1100);
}

// Missão: especial que o Babylon usa na 1ª rodada. Escolhe o que resolve a situação (empata/vence no desempate por nível) e, se já estiver ganhando, um que não o atrapalhe.
// Rage (capítulo 5): Zero na 1ª carta com CHAOS 0 · Reverse só na última carta (e só se ajuda) · Random a partir da 2ª carta perdida, quando há chance de vitória em outra skill · Roulette depois da 5ª carta perdida, se há carta no deck que vence · CUT nunca é usada
function rageSp(sk) {
  const B = S.B, c = B.cur, first = !c.zChk, bv = curVals('B'), pv = curVals('P'), has = k => B.specials.includes(k), lost = B.grave.length, loses = bv[sk] <= pv[sk];
  c.zChk = true;
  if (has('rev') && B.deck.length === 0 && pv[sk] > bv[sk]) return 'rev';
  if (has('surv') && first && c.v[2] === 0) return 'surv';
  if (has('rand') && lost >= 2 && loses && bv.some((x, i) => i !== sk && x > pv[i])) return 'rand';
  if (has('roul') && lost >= 5 && loses && B.deck.some(d => d.v[sk] > pv[sk])) return 'roul';
  return null;
}
// Yuni (capítulo 6, missão 1): Reverse depois de perder 4 cartas, sempre que puder vencer · Roulette para forçar a Hypertwist (quando perde e ela venceria) · Random quando perde na skill mas há outra skill vantajosa
function yuniSp(sk) {
  const B = S.B, bv = curVals('B'), pv = curVals('P'), has = k => B.specials.includes(k), loses = bv[sk] <= pv[sk];
  if (has('rev') && B.grave.length >= 4 && pv[sk] > bv[sk]) return 'rev';
  const hy = B.deck.find(d => d.id === 1337);
  if (has('roul') && loses && B.cur.id !== 1337 && hy && hy.v[sk] > pv[sk]) return 'roul';
  if (has('rand') && loses && bv.some((x, i) => i !== sk && x > pv[i])) return 'rand';
  return null;
}
// Yuni (capítulo 6, missão 3): Flaming Victory na 1ª rodada · Mad Yuni quando você usa o seu 1º especial · Unbelievable... quando você vai vencer por Good/Great · In Perfect Form quando ela garante Perfect · G-Genius quando uma carta tem 2 vitórias seguidas na mesma skill · One More Time para repetir um especial útil já gasto
let aiOpt = {};
function zeroSp(sk, ps) { // Zero (boss do cap. 2), só na última carta (STULTI): Zero numa skill zerada · Reverse quando for perder · Babylon logo após a 1ª vitória da STULTI
  const B = S.B, P = S.P, bv = curVals('B'), pv = curVals('P'), has = k => B.specials.includes(k);
  const a = ps === 'rev' ? bv[sk] : pv[sk], b = ps === 'rev' ? pv[sk] : bv[sk]; // com Reverse do jogador, os valores trocam
  if (has('surv') && b === 0) return 'surv';
  if (has('rev') && ps !== 'rev' && a > b) return 'rev';
  if (has('cc_player') && B.bab <= 0 && B.cur.ws) return 'cc_player';
  return null;
}
function yuniSp2(sk, ps) {
  const B = S.B, P = S.P, bv = curVals('B'), pv = curVals('P'), has = k => B.specials.includes(k); aiOpt = {};
  const a = ps === 'rev' ? bv[sk] : pv[sk], b = ps === 'rev' ? pv[sk] : bv[sk]; // com Reverse do jogador, os valores trocam
  const sa = SONG_BY_ID[P.cur.id], sb = SONG_BY_ID[B.cur.id], tbP = (() => { for (const f of ['lvn', 'cb', 'bpm']) if (sa[f] !== sb[f]) return sa[f] > sb[f]; return false; })();
  const narrow = a - b === 1 || (a === b && tbP), ws = P.cur.ws, hot = ws && ws.n >= 2;
  if (has('cc_c16') && B.yun <= 0 && isYuniSong(B.cur)) return 'cc_c16'; // chegou a 1ª música temática: carta Yuni obrigatória
  if (has('flame') && S.round === 1) return 'flame';
  if (has('madyuni') && ps && P.used.length === 0) return 'madyuni';
  if (has('risky') && narrow) return 'risky';
  if (has('pform') && B.pfm <= 0 && b - a >= 2) return 'pform';
  if (has('ggen') && hot) { aiOpt.blk = ws.sk; return 'ggen'; }
  if (has('again')) {
    const u = B.used.filter(x => x !== 'again');
    if (hot && u.includes('ggen')) { aiOpt.again = 'ggen'; aiOpt.blk = ws.sk; return 'again'; }
    if (narrow && u.includes('risky')) { aiOpt.again = 'risky'; return 'again'; }
    if (u.includes('flame') && P.burn <= 0 && S.round > 5 && alive('P') > 1) { aiOpt.again = 'flame'; return 'again'; }
  }
  return null;
}
// Escolha de skill do bot. O Rage (missões do capítulo 5) nunca usa a mesma skill 3 vezes seguidas: depois de 2 usos seguidos ele troca para a melhor das outras
function botPickSkill() {
  if (MISSION && MISSION.m.botPrio && S.P.grave.length >= 1) { // missão: depois de vencer a 1ª carta, o inimigo prioriza a maior das skills da lista; quando empatam (os valores vão caindo), alterna entre elas, a menos usada primeiro
    const v = curVals('B'), ids = MISSION.m.botPrio.filter(i => v[i] > 0 && !Eng.locked(S.B, i));
    if (ids.length) { const mx = Math.max(...ids.map(i => v[i])), hist = S.B.skHist || (S.B.skHist = []), c = ids.filter(i => v[i] === mx).sort((a, b) => hist.lastIndexOf(a) - hist.lastIndexOf(b) || Math.random() - .5)[0]; hist.push(c); return c; }
  }
  if (MISSION && MISSION.m.botAvoid) { const v = curVals('B'), ids = v.map((_, i) => i).filter(i => v[i] > 0 && !MISSION.m.botAvoid.includes(i) && !Eng.locked(S.B, i)); if (ids.length) return ids[Math.random() * ids.length | 0]; } // missão: o inimigo só escolhe skills com valor acima de 0 e fora da lista (ex.: CHAOS)
  if (!(MISSION && MISSION.m.enemy.av === 'c15')) return Eng.botSkill(S);
  const h = S.B.skRun || (S.B.skRun = { sk: -1, n: 0 }), v = curVals('B'), all = v.map((_, i) => i);
  let ids = all.filter(i => v[i] > 0 && !Eng.locked(S.B, i) && !(h.n >= 2 && i === h.sk));
  if (!ids.length) ids = all.filter(i => v[i] > 0 && !Eng.locked(S.B, i));
  if (!ids.length) ids = all.filter(i => !Eng.locked(S.B, i));
  const mx = Math.max(...ids.map(i => v[i])), pool = Math.random() < 0.15 ? ids : ids.filter(i => v[i] === mx), sk = pool[Math.random() * pool.length | 0];
  if (sk === h.sk) h.n++; else { h.sk = sk; h.n = 1; }
  return sk;
}
// Boss do Rage (How to Cook): Restaurante do Rage na 1ª rodada · Waves quando o jogador escolhe TRICKS e o Rage perde nela · Reverse com a carta Basic quando a troca vira a rodada · carta Rage na 1ª rodada da Basic · Random quando perde na skill mas ganha em outra
function rageSp4(sk, ps) { // ps: especial que o jogador usou nesta rodada; se usou, o Rage só joga Restaurante ou carta Rage
  const B = S.B, bv = curVals('B'), pv = curVals('P'), has = k => B.specials.includes(k), loses = bv[sk] <= pv[sk], basic = SONG_BY_ID[B.cur.id].lv === 'Basic';
  if (has('rest') && S.round === 1) return 'rest';
  if (!ps && has('worm') && sk === 5 && S.attacker === 'P' && loses) return 'worm';
  const nb = B.deck.find(d => SONG_BY_ID[d.id].lv === 'Basic'), nbv = nb && nb.v.map((x, i) => x + fieldAdd(B, nb) + (has('cc_c15') && B.rag <= 0 ? 1 : 0) + (has('rest') && B.rst <= 0 && isRiceSong(nb) ? 3 : 0)); // How to Cook Basic que vem aí (com os bônus que ele terá)
  const threat = !basic && nbv && pv.some((x, i) => x > nbv[i]); // exceção: a carta ativa do jogador pode vencer a How to Cook Basic mais adiante
  if (!ps && has('rev') && (basic || threat) && pv[sk] > bv[sk]) return 'rev'; // vira a rodada e elimina a carta ameaçadora antes da hora
  if (has('cc_c15') && basic && B.rag <= 0) return 'cc_c15';
  if (!ps && has('rand') && loses && bv.some((x, i) => i !== sk && x > pv[i])) return 'rand';
  return null;
}
// Deck do Festival do Rage: Festival na 1ª rodada · Reverse como último recurso (barra no vermelho = 3 cartas ou menos) se a troca ajuda · Roulette nas 4 primeiras rodadas, quando perde e a Awaodori (que a Roulette puxa) venceria · Random quando perde nesta skill mas vence em outra · CUT nunca é usada
function rageSp3(sk) {
  const B = S.B, bv = curVals('B'), pv = curVals('P'), has = k => B.specials.includes(k), loses = bv[sk] <= pv[sk];
  if (has('fest') && S.round === 1) return 'fest';
  if (has('rev') && alive('B') <= 3 && pv[sk] > bv[sk]) return 'rev';
  const awa = (MISSION.m.rouletteTo || []).map(id => B.deck.find(d => d.id === id)).find(Boolean);
  if (has('roul') && S.round <= 4 && loses && awa && awa.v[sk] + fieldAdd(B, awa) + (B.yun > 0 && isYuniSong(awa) && awa.v[sk] > 0 ? 3 : 0) > pv[sk]) return 'roul';
  if (has('rand') && loses && bv.some((x, i) => i !== sk && x > pv[i])) return 'rand';
  return null;
}
// Revanche do Rage: cada especial de skill (Jump Off/AIR, Freeze Off/FREEZE, Brakes/VOLTAGE, Boost/CHAOS) entra quando a skill da rodada combina e o corte vale a pena (valor do rival ≥ 2); Waves (TRICKS +3) só quando vira a rodada
function rageSp2(sk) {
  const B = S.B, bv = curVals('B'), pv = curVals('P'), has = k => B.specials.includes(k);
  if (sk === 5) return has('worm') && bv[5] <= pv[5] && bv[5] + 3 > pv[5] ? 'worm' : null;
  const sp = { 3: 'nojump', 4: 'thaw', 1: 'slow', 2: 'speed' }[sk];
  return sp && has(sp) && pv[sk] >= 2 ? sp : null;
}
function botFirstSp(list, sk) {
  const av = list.filter(k => S.B.specials.includes(k)), has = k => av.includes(k), vb = S.B.cur.v[sk], vp = S.P.cur.v[sk];
  if (sk === 4 && has('thaw')) return 'thaw'; if (sk === 2 && has('speed')) return 'speed';
  if (vb <= vp && has('rev')) return 'rev';
  return av.find(k => k !== 'rev') || av[0];
}
async function startBattle(sameBot, versus) {
  abortGame(); playing = true; Net.flush(['skill', 'sp']);
  if (versus) { // VERSUS: os dois decks seguem a ordem de escolha; cada lado embaralha com a sua semente (idêntica nas duas máquinas)
    const host = Net.role === 'host', mine = host ? vsSeeds.h : vsSeeds.g, theirs = host ? vsSeeds.g : vsSeeds.h;
    S = Eng.newGame([...pick.s], [...pick.e], vsOpp.songs, vsOpp.specs, true, { orderedB: true, rndP: mulberry(mine), rndB: mulberry(theirs), attacker: host ? 'P' : 'B' });
  } else {
    botDeck = sameBot && botDeck ? botDeck : MISSION ? { songs: [...STORY.enemy(MISSION.m).songs], specs: [...MISSION.m.enemy.specs] } : Eng.randomDeck(modePool()); const b = botDeck;
    S = Eng.newGame([...pick.s], [...pick.e], b.songs, b.specs, true, { orderedB: !!MISSION, attacker: MISSION && MISSION.m.botStart ? 'B' : 'P' });
    if (MISSION && MISSION.m.rouletteTo) S.B.pref = MISSION.m.rouletteTo; // Roulette do inimigo puxa estas cartas primeiro // missões: o inimigo joga na ordem definida · true: seu deck segue a ordem em que você escolheu as cartas
  }
  if (!VS) oppAv = MISSION ? (MISSION.m.enemy.av || 'bot') : myAv === 'bot' ? 'player' : 'bot'; // o Bot usa o robô (ou o astronauta, se você escolheu o robô)
  for (const a of [myAv, oppAv]) for (let m = 0; m < 3; m++) new Image().src = bustSrc(a, m); // pré-carrega as poses
  $('#mHud .av').src = bustSrc(myAv, 0); $('#oHud .av').src = bustSrc(oppAv, 0);
  $('#oHud .who').textContent = VS ? 'ADVERSÁRIO' : MISSION ? MISSION.m.enemy.name.toUpperCase() : 'BOT';
  show('battle'); Snd.bgm('battle'); $('#oC').innerHTML = $('#mC').innerHTML = $('#calc').innerHTML = $('#pl').innerHTML = ''; $('#skills').innerHTML = ''; $('#rd').textContent = '';
  renderPiles(); renderMySp(false); msg(''); showCombo(null); updateStats(true);
  try {
    $('#ready').hidden = false; Snd.play('start'); await sleep(1500); $('#ready').hidden = true;
    while (!S.over) await round();
  } catch (err) { if (err === ABORT) return; throw err; }
  playing = false; results(S.over).catch(e => { if (e !== ABORT) throw e; });
}

/* ---------- resultados ---------- */
function gradeTier(r) {
  const a = alive('P'), killed = S.B.grave.length, NP = S.P.size, NB = S.B.size;
  if (r === 'P') { const th = [1, .92, .83, .75, .67, .58, .5, .42, .33, .25, .17]; const i = th.findIndex(x => a / NP >= x - 1e-9); return i < 0 ? 12 : i + 1; }
  if (r === 'D') return 13;
  const f = killed / NB; return f >= .75 ? 15 : f >= .4 ? 16 : 17;
}
function countUp(el, to, ms) {
  const t0 = performance.now(), f = t => { const p = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * p); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
async function results(r) {
  const tier = gradeTier(r), stars = tier <= 8 ? 3 : tier <= 11 ? 2 : tier <= 14 ? 1 : 0;
  const mult = GRADE_MULT(tier), base = Eng.exScore(S), fin = Math.round(base * mult), fc = r === 'P' && !S.broke; // Full Combo: vitória sem perder nenhuma carta (nenhum Miss)
  $('#banner').src = `assets/ui/banner/stage_${r === 'B' ? 'failed' : 'cleared'}.png`; $('#banner').style.opacity = r === 'D' ? .75 : 1;
  $('#gradeImg').src = `assets/ui/grades/${String(tier).padStart(2, '0')}.png`; $('#starsOn').style.setProperty('--st', stars / 3 * 100 + '%');
  $('#fc').hidden = !fc; if (fc) $('#fc').src = `assets/ui/combo/fc_${S.gw}.png`; // 0 Marvelous FC · 1 Perfect FC · 2 Great FC · 3 Full Combo
  const rows = [['Rodadas', S.round], ['Max Combo', S.maxCombo], ['Suas cartas restantes', `${alive('P')}/${S.P.size}`], [`Cartas d${VS ? 'o adversário' : 'o Bot'} derrotadas`, `${S.B.grave.length}/${S.B.size}`], ['Especiais usados', `${S.P.used.length}/${S.P.specMax}`]];
  $('#stats').innerHTML = rows.map(([a, b], i) => `<div class="row" style="animation-delay:${1.2 + i * .2}s"><span>${a}</span><b>${b}</b></div>`).join('') +
    `<div class="jlist">${['marvelous', 'perfect', 'great', 'good', 'miss', 'ok', 'ng'].map((k, i) => `<div class="jr" style="animation-delay:${2.3 + i * .12}s"><img src="assets/ui/judge/${k}.png" alt="${k}"><b>${S.j[k]}</b></div>`).join('')}</div>` +
    `<div class="ex sm" style="animation-delay:3.4s"><span>EX SCORE</span><b id="exb">0</b></div>` +
    `<div class="ex bonus" style="animation-delay:4.4s"><span>BÔNUS DA NOTA (${GRADE_LETTER(tier)})</span><b>×${String(mult).replace('.', ',')}</b></div>` +
    `<div class="ex" style="animation-delay:5.2s"><span>EX SCORE FINAL</span><b id="exv">0</b></div>`;
  $('#again').textContent = MISSION ? 'Jogar de novo ▶' : 'Revanche ▶'; $('#again').disabled = false; $('#chg').hidden = VS; $('#mn').textContent = MISSION ? 'Missões' : 'Menu';
  const egg = !VS && !MISSION && r === 'B' && GRADE_LETTER(gradeTier(r)) === 'E' && CELEBRATE[MODE] && !Player.has(CELEBRATE[MODE]) && Player.give(CELEBRATE[MODE], 'egg:celebrate') ? CELEBRATE[MODE] : null; // easter egg: rank E no Single libera a celebrate do nível jogado
  const cq = !MISSION && r === 'P' && S.P.grave.length === 0 && myAv === 'c4' && CARIB_DROP[MODE] && !Player.has(CARIB_DROP[MODE]) && Player.give(CARIB_DROP[MODE], 'ruby:caribbean') ? CARIB_DROP[MODE] : null; // Caribbean Queen: vitória perfeita com a Ruby na Partida Rápida (Single/Versus)
  const zo = !MISSION && myAv === 'c14' && ZERO_ONE_DROP[MODE] && !Player.has(ZERO_ONE_DROP[MODE]) && Player.give(ZERO_ONE_DROP[MODE], 'zero:one') ? ZERO_ONE_DROP[MODE] : null; // ZERO-ONE: jogar com o Zero (Single/Versus), qualquer resultado
  const zr = !MISSION && r === 'P' && S.P.grave.length === 0 && ZERO_DROP[MODE] && !Player.has(ZERO_DROP[MODE]) && Player.give(ZERO_DROP[MODE], 'zero:zero') ? ZERO_DROP[MODE] : null; // ZERO: vitória sem perder nenhuma carta
  const emiLv = (MODES.find(x => x[0] === MODE) || [])[1], emiPool = EMI_SONG_IDS.filter(id => !Player.has(id) && (!emiLv || SONG_BY_ID[id].lv === emiLv)); // Emi: vitória com a carta Emi usada e uma música dela como carta vencedora sorteia uma carta ainda não desbloqueada
  const ec = !MISSION && r === 'P' && S.P.used.includes('cc_c17') && isEmiSong(S.P.cur) && emiPool.length ? emiPool[Math.floor(Math.random() * emiPool.length)] : null;
  if (ec) Player.give(ec, 'emi:unlock');
  const yuniPool = YUNI_SONG_IDS.filter(id => !Player.has(id) && (!emiLv || SONG_BY_ID[id].lv === emiLv)); // Yuni: vitória jogando com a Yuni e usando algum especial da coleção dela sorteia uma música dela ainda não desbloqueada (do nível jogado)
  const yc = !MISSION && r === 'P' && myAv === 'c16' && S.P.used.some(k => YUNI_SPECS.includes(k)) && yuniPool.length ? yuniPool[Math.floor(Math.random() * yuniPool.length)] : null;
  if (yc) Player.give(yc, 'yuni:unlock');
  const rwd = MISSION ? Story.finish(r) : null; // grava a recompensa já aqui: sair da tela antes do fim da animação não a perde
  show('end'); Snd.stop(); Snd.play(r === 'P' ? 'cleared' : r === 'B' ? 'gameover' : 'draw');
  if (fc) Snd.play('fullcombo');
  await sleep(900); Snd.play('resultin'); await sleep(600); Snd.play('score'); await sleep(1900);
  Snd.play('score'); countUp($('#exb'), base, 900); await sleep(1000);
  Snd.play('select'); await sleep(800);
  Snd.play('score'); countUp($('#exv'), fin, 1200); await sleep(1800); Snd.bgm('results');
  if (rwd) await Story.showReward(rwd);
  if (ec) await modal(`<h3 class="stm">Carta secreta!</h3><p>A força da Emi te recompensou: você ganhou <b>${SONG_BY_ID[ec].n}</b> (${SONG_BY_ID[ec].lv})!</p><div class="strow"><img class="stc" src="${img(ec)}" width="120" alt="${SONG_BY_ID[ec].n}"></div>`, [['Que sorte!', true, 'big']]);
  if (yc) await modal(`<h3 class="stm">Carta secreta!</h3><p>A energia noturna da Yuni te recompensou: você ganhou <b>${SONG_BY_ID[yc].n}</b> (${SONG_BY_ID[yc].lv})!</p><div class="strow"><img class="stc" src="${img(yc)}" width="120" alt="${SONG_BY_ID[yc].n}"></div>`, [['Que noite! 🌙', true, 'big']]);
  if (zo) await modal(`<h3 class="stm">Carta secreta!</h3><p>Jogar com o Zero revelou um segredo: você ganhou a carta <b>ZERO-ONE</b> (${SONG_BY_ID[zo].lv})!</p><div class="strow"><img class="stc" src="${img(zo)}" width="120" alt="ZERO-ONE"></div>`, [['Incrível!', true, 'big']]);
  if (zr) await modal(`<h3 class="stm">Carta secreta!</h3><p>Nenhuma carta perdida! Você ganhou a carta <b>ZERO</b> (${SONG_BY_ID[zr].lv})!</p><div class="strow"><img class="stc" src="${img(zr)}" width="120" alt="ZERO"></div>`, [['Incrível!', true, 'big']]);
  if (cq) await modal(`<h3 class="stm">Carta secreta!</h3><p>Vitória perfeita com a Ruby! Você ganhou a carta <b>Caribbean Queen</b> (${SONG_BY_ID[cq].lv})!</p><div class="strow"><img class="stc" src="${img(cq)}" width="120" alt="Caribbean Queen"></div>`, [['¡Olé! 🎉', true, 'big']]);
  if (egg) await modal(`<h3 class="stm">Carta secreta!</h3><p>Perder feio também tem seu prêmio... Você ganhou a carta <b>celebrate</b> (${SONG_BY_ID[egg].lv})!</p><div class="strow"><img class="stc" src="${img(egg)}" width="120" alt="celebrate"></div>`, [['Celebrar! 🎉', true, 'big']]);
}
$('#again').onclick = () => (VS ? vsRematch() : startBattle());
async function vsRematch() { // os dois precisam aceitar; o anfitrião sorteia novas sementes
  Net.send({ t: 'rematch' }); $('#again').disabled = true; $('#again').textContent = 'Aguardando adversário…';
  try { await netWait('rematch'); let seeds;
    if (Net.role === 'host') { seeds = { h: Math.random() * 2 ** 32 >>> 0, g: Math.random() * 2 ** 32 >>> 0 }; Net.send({ t: 'seeds', ...seeds }); } else seeds = await netWait('seeds');
    vsSeeds = seeds; startBattle(false, true);
  } catch (e) { if (e !== ABORT) throw e; }
}
$('#chg').onclick = () => { abortGame(); Snd.bgm('build'); lockBuilder(false); show('build'); }; // (só no SINGLE; o personagem continua o mesmo)
$('#mn').onclick = () => (MISSION ? Story.open() : goMenu(true));

/* ---------- Menu / Reiniciar ---------- */
async function goMenu(force) {
  if (!force && playing && !(await ask(VS ? 'Sair da partida? O adversário será avisado e você perde a partida.' : 'Voltar ao menu inicial? A partida atual será perdida.'))) return;
  abortGame(); tStop(); playing = false; if (VS) leaveVersus(); MISSION = null; setRules(); Story.leave(); show('menu'); Snd.bgm('menu');
}
$('#bH').onclick = () => goMenu(!playing);
$('#bR').onclick = async () => { if (await ask('Reiniciar a partida? O progresso atual será perdido (mesmo deck, mesmos decks do Bot).')) startBattle(true); };
