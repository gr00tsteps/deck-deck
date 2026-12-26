/* ---------- Coleção: álbum de cartas por versão (estilo álbum de figurinhas) ----------
   Cada carta do catálogo é um espaço. Com a carta: arte colorida. Sem a carta, mas com outra dificuldade da mesma música:
   arte escurecida (o título já é conhecido). Música totalmente desconhecida: "???". */
(() => {
  const LV = ['Beginner', 'Basic', 'Difficult', 'Expert', 'Challenge'];
  const LVC = { Beginner: '#10c7ff', Basic: '#ffde00', Difficult: '#e10c0b', Expert: '#0def0d', Challenge: '#d012f9' };
  const songKey = s => s.f.replace(/-(beg|bas|dif|exp|cha)-\d+$/, ''); // "ddr-extreme/last"
  // agrupa por versão e música (as cartas já vêm ordenadas por versão → título → dificuldade)
  const BYV = {}, TOTAL = SONGS.length;
  VERSIONS.forEach(([v]) => (BYV[v] = new Map()));
  SONGS.forEach(s => { const m = BYV[s.v], k = songKey(s); if (!m.has(k)) m.set(k, []); m.get(k).push(s); });
  let tab = 'v', ver = null;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cardsOf = v => [].concat(...BYV[v].values());
  const owned = list => list.filter(s => Player.has(s.id)).length;
  const bar = (n, t) => `<i class="abar"><i style="width:${t ? n / t * 100 : 0}%"></i></i>`;

  function drawHead() {
    const n = Player.count();
    $('#aCnt').textContent = `${n}/${TOTAL}`; $('#aBarF').style.width = (n / TOTAL * 100) + '%';
    $('#aLv').innerHTML = LV.map(l => { const all = SONGS.filter(s => s.lv === l); return `<span class="alc" style="--c:${LVC[l]}"><i></i>${l} <b>${owned(all)}/${all.length}</b></span>`; }).join('');
  }
  function drawVers() {
    $('#aVers').innerHTML = VERSIONS.map(([v, name]) => {
      const all = cardsOf(v), n = owned(all), nw = all.filter(s => Player.isNew(s.id)).length, full = n === all.length && n > 0;
      return `<button class="avt${full ? ' full' : ''}" data-v="${v}" aria-label="${esc(name)}: ${n} de ${all.length}"><img src="assets/ui/versions/${v}.png" alt="" loading="lazy">` +
        `<span class="avn"><b>${n}</b>/${all.length}</span>${bar(n, all.length)}${nw ? `<em class="anew">NOVA${nw > 1 ? 'S ' + nw : ''}</em>` : ''}${full ? '<em class="afull">COMPLETA</em>' : ''}</button>`;
    }).join('');
  }
  function slot(s, known) {
    const has = Player.has(s.id), c = LVC[s.lv];
    if (has) return `<button class="asl own" data-id="${s.id}" style="--c:${c}" aria-label="${esc(s.n)} ${s.lv} ${s.lvn}"><img src="${img(s.id)}" alt="" loading="lazy">${Player.isNew(s.id) ? '<em class="anew">NOVA</em>' : ''}<small>${s.lvn}</small></button>`;
    if (known) return `<div class="asl dark" style="--c:${c}" title="${s.lv}"><img src="${img(s.id)}" alt="" loading="lazy"><small>${s.lvn}</small></div>`;
    return `<div class="asl unk" style="--c:${c}"><span>?</span></div>`;
  }
  function drawDet() {
    const name = VERSIONS.find(x => x[0] === ver)[1], all = cardsOf(ver), n = owned(all);
    $('#aDlogo').src = `assets/ui/versions/${ver}.png`; $('#aDname').textContent = name; $('#aDcnt').innerHTML = `<b>${n}</b>/${all.length} ${bar(n, all.length)}`;
    $('#aSongs').innerHTML = [...BYV[ver].values()].map(list => {
      const known = list.some(s => Player.has(s.id)), sorted = list.slice().sort((a, b) => LV.indexOf(a.lv) - LV.indexOf(b.lv));
      return `<div class="asg${known ? '' : ' unkn'}"><h4>${known ? esc(list[0].n) : '???'}</h4><p>${known ? esc(list[0].a) : '&nbsp;'}</p><div class="asr">${sorted.map(s => slot(s, known)).join('')}</div></div>`;
    }).join('');
  }
  function drawEff() {
    $('#aEff').innerHTML = [...SPEC_KEYS, ...SPEC2_KEYS].map(k => !Player.hasSpecial(k) ? '<div class="asl unk eff"><span>?</span><small>???</small></div>' : `<button class="asl own eff" data-id="${SPECIALS[k].id}" title="${esc(SPECIALS[k].n)}: ${esc(SPECIALS[k].d)}"><img src="${img(SPECIALS[k].id)}" alt="" loading="lazy"><small>${esc(SPECIALS[k].n)}</small></button>`).join('')
      + CHAR_KEYS.map(k => { const c = CHAR_CARDS[k]; return !Player.hasChar(k) ? '<div class="asl unk eff"><span>?</span><small>???</small></div>' : `<button class="asl own eff" data-id="${c.id}" title="${esc(c.n)} · ${esc(c.t)}: ${esc(CHAR_DESC(c))}"><img src="${img(c.id)}" alt="" loading="lazy"><small>${esc(c.n)}</small></button>`; }).join('');
  }
  function leaveVer() { if (ver) { cardsOf(ver).forEach(s => Player.isNew(s.id) && Player.markSeen(s.id)); ver = null; } } // viu as novas: o selo some
  function view() {
    const inDet = tab === 'v' && ver;
    $('#aVers').hidden = !(tab === 'v' && !ver); $('#aDet').hidden = !inDet; $('#aEff').hidden = tab !== 'e'; $('#aLv').hidden = tab !== 'v';
    $('#aTabV').classList.toggle('on', tab === 'v'); $('#aTabE').classList.toggle('on', tab === 'e');
    $('#aTitle').textContent = inDet ? 'Coleção · ' + VERSIONS.find(x => x[0] === ver)[1] : 'Coleção';
    $('#aHint').textContent = tab === 'e' ? 'Cartas de efeito e de personagem: conquiste-as no Modo História.' : inDet ? 'Cartas escurecidas ainda não foram conquistadas.' : 'Toque numa versão para abrir o álbum.';
    drawHead(); if (tab === 'v') (ver ? drawDet() : drawVers()); else drawEff();
    $('#aScroll').scrollTop = 0;
  }
  window.openAlbum = () => { tab = 'v'; ver = null; show('album'); view(); };
  $('#aVers').onclick = e => { const b = e.target.closest('.avt'); if (!b) return; ver = b.dataset.v; Snd.play('select', .6); view(); };
  const pv = e => { const b = e.target.closest('.asl.own'); if (!b) return; const id = +b.dataset.id; if (Player.isNew(id)) { Player.markSeen(id); const em = b.querySelector('.anew'); em && em.remove(); } openPreview(id); };
  $('#aSongs').onclick = pv; $('#aEff').onclick = pv;
  document.querySelectorAll('#album .tabs .tab').forEach(b => (b.onclick = () => { if (tab === b.dataset.t) return; leaveVer(); tab = b.dataset.t; Snd.play('select', .5); view(); }));
  $('#aBack').onclick = () => { if (tab === 'v' && ver) { leaveVer(); view(); } else { show('modes'); drawModes(); } };
  // Coleção liberada no menu de modos
  $('#pColl').onclick = () => { Snd.play('screen'); openAlbum(); };
  Player.onChange(() => { if (!$('#album').hidden) { drawHead(); if (tab === 'v' && !ver) drawVers(); } });
})();
