/* Modo VERSUS (online, 2 jogadores): conexão direta navegador ↔ navegador (WebRTC) via PeerJS.
   O PIN de 4 dígitos é só o "endereço" da sala no servidor de encontro público do PeerJS (0.peerjs.com).
   Depois de conectados, os jogadores trocam mensagens pequenas diretamente. Para testes/hospedagem própria, defina
   window.DDR_NET = { host, port, path, secure } antes de carregar este arquivo (aponta para um PeerServer seu). */
const Net = (() => {
  const PFX = 'deckdeckrev-', cfg = () => ({ debug: 0, ...(window.DDR_NET || {}) });
  let peer = null, conn = null, inbox = [], waiters = [], closeCb = null, role = null, gen = 0;
  const dispatch = m => { const i = waiters.findIndex(w => w.type === m.t); if (i >= 0) waiters.splice(i, 1)[0].r(m); else inbox.push(m); };
  const setConn = c => { conn = c; c.on('data', m => { if (!m || !m.t) return; if (m.t === 'leave') { closeCb && closeCb(); return; } dispatch(m); }); c.on('close', () => { if (conn === c) { conn = null; closeCb && closeCb(); } }); c.on('error', () => {}); };
  const openPeer = id => new Promise((res, rej) => {
    const p = new Peer(id, cfg()), to = setTimeout(() => { p.destroy(); rej({ type: 'timeout' }); }, 12000);
    p.on('open', () => { clearTimeout(to); peer = p; res(p); });
    p.on('error', e => { clearTimeout(to); rej(e); });
  });
  const reset = () => { inbox = []; waiters.forEach(w => w.off()); waiters = []; };
  return {
    get connected() { return !!(conn && conn.open); }, get role() { return role; },
    onClose(cb) { closeCb = cb; },
    /* cria a sala: devolve o PIN; onGuest() é chamado quando o outro jogador entra */
    async host(onGuest) {
      this.close(); role = 'host';
      for (let i = 0; i < 25; i++) {
        const pin = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
        try { await openPeer(PFX + pin); } catch (e) { if (e.type === 'unavailable-id') continue; throw e; }
        peer.on('connection', c => {
          if (conn) { c.on('open', () => { c.send({ t: 'busy' }); setTimeout(() => c.close(), 300); }); return; }
          c.on('open', () => { setConn(c); onGuest(); });
        });
        peer.on('error', () => {});
        return pin;
      }
      throw { type: 'no-pin' };
    },
    /* entra na sala do PIN; resolve quando a conexão abre, rejeita com {type:'peer-unavailable'|'timeout'|...} */
    async join(pin) {
      this.close(); role = 'guest'; const my = gen; await openPeer(undefined);
      if (my !== gen) throw { type: 'stale' };
      return new Promise((res, rej) => { // 'stale': tentativa antiga, já substituída/cancelada (a UI ignora)
        const p = peer, c = p.connect(PFX + pin, { reliable: true }), to = setTimeout(() => { c.close(); rej(my === gen ? { type: 'timeout' } : { type: 'stale' }); }, 12000);
        p.on('error', e => { clearTimeout(to); rej(my === gen ? e : { type: 'stale' }); });
        c.on('open', () => { clearTimeout(to); if (my !== gen) { c.close(); rej({ type: 'stale' }); return; } setConn(c); res(); });
      });
    },
    send(m) { if (conn && conn.open) conn.send(m); },
    /* espera a próxima mensagem do tipo `type`; r(msg) é chamada uma vez. Devolve a função que cancela a espera. */
    wait(type, r) {
      const i = inbox.findIndex(m => m.t === type); if (i >= 0) { r(inbox.splice(i, 1)[0]); return () => {}; }
      const w = { type, r, off: () => { const k = waiters.indexOf(w); if (k >= 0) waiters.splice(k, 1); } }; waiters.push(w); return w.off;
    },
    flush(types) { inbox = inbox.filter(m => !types.includes(m.t)); },
    leave() { try { this.send({ t: 'leave' }); } catch (e) {} },
    close() { gen++; reset(); const c = conn, p = peer; conn = peer = null; role = null; setTimeout(() => { try { c && c.close(); } catch (e) {} try { p && p.destroy(); } catch (e) {} }, 300); }, // pequeno atraso: deixa a mensagem 'leave' sair
  };
})();
