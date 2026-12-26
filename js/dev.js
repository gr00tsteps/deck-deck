// Painel de desenvolvedor (testes): Ctrl+Shift+D, ou 3 toques rápidos no logo do menu.
// Dá cartas, libera modos e zera o progresso sem precisar passar pelo Modo História. Remova este arquivo ao publicar.
(() => {
  let box = null;
  const row = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { f(); draw(); }; return b; };
  function draw() {
    if (!box) return;
    const s = Player.state;
    box.querySelector('.dv-info').innerHTML = `Cartas: <b>${Player.count()}/${SONGS.length}</b> · novas: <b>${Player.newCount()}</b> · moedas: <b>${s.coins}</b> · missões: <b>${Object.values(s.missions).filter(m => m.done).length}</b>`;
    const m = box.querySelector('.dv-modes'); m.innerHTML = '';
    const names = { story: 'História', quick: 'Partida Rápida', rank: 'Rankeada', tour: 'Torneio', coll: 'Coleção' };
    Player.MODES.forEach(k => { const l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.checked = Player.modeOpen(k); c.onchange = () => { Player.unlock(k, c.checked); draw(); }; l.append(c, ' ' + names[k]); m.append(l); });
  }
  function open() {
    if (box) { box.hidden = !box.hidden; draw(); return; }
    box = document.createElement('div'); box.id = 'dev';
    box.innerHTML = '<b>DEV · estado do jogador</b><div class="dv-info"></div><div class="dv-modes"></div><div class="dv-btns"></div><small>Ctrl+Shift+D fecha</small>';
    const bt = box.querySelector('.dv-btns');
    const rnd = n => { const ids = SONGS.map(s => s.id).filter(id => !Player.has(id)).sort(() => Math.random() - .5).slice(0, n); Player.giveMany(ids, 'dev'); };
    bt.append(
      row('+12 cartas', () => rnd(12)), row('+50 cartas', () => rnd(50)), row('Todas as cartas', () => { Player.giveMany(SONGS.map(s => s.id), 'dev'); [...SPEC_KEYS, ...SPEC2_KEYS].forEach(k => Player.giveSpecial(k, 'dev')); }),
      row('+100 moedas', () => Player.addCoins(100, 'dev')), row('Liberar todos os modos', () => { Player.MODES.forEach(k => Player.unlock(k, true)); Player.CHARS.forEach(k => Player.giveChar(k, 'dev')); }),
      row('Marcar cartas como vistas', () => Player.markSeen()), row('Zerar progresso', () => { Player.reset(); })
    );
    document.body.append(box); draw();
  }
  addEventListener('keydown', e => { if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) { e.preventDefault(); open(); } });
  let taps = [];
  document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('.logo')) return; const n = Date.now(); taps = taps.filter(t => n - t < 700); taps.push(n); if (taps.length >= 3) { taps = []; open(); } });
  Player.onChange(draw);
  window.DDR = { Player, open };
})();
