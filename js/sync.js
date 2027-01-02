/***** Keeps devices the same through the Google Sheet (apps-script/Code.gs).
The app always works from what is saved on the device. This file compares it with what was last synced, sends the
differences and takes in what other devices changed. If two devices change the same thing, the last to sync wins. *****/
const Sync = (() => {
  /* DB.sync = {code, since, seen: {key: mark}}. It is saved together with the data, so the two never disagree. */
  const st = () => DB.sync;
  let busy = false, again = false, problem = '', timer;
  const mark = v => { const s = JSON.stringify(v); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return s.length + '.' + h; };
  const records = () => {
    const r = {};
    DB.works.forEach(w => { r['work:' + w.id] = w; });
    Object.entries(DB.levels).forEach(([id, l]) => { r['levels:' + id] = l; });
    DB.sessions.forEach(s => { r['session:' + s.id] = s; });
    return r;
  };
  function changes() {
    const now = records(), seen = st().seen, list = [];
    Object.keys(now).forEach(key => { if (seen[key] !== mark(now[key])) list.push({ key, data: now[key] }); });
    Object.keys(seen).forEach(key => { if (!(key in now)) list.push({ key, data: null }); });
    return list;
  }
  function put(key, data) {
    const i = key.indexOf(':'), kind = key.slice(0, i), id = key.slice(i + 1);
    if (kind === 'levels') { if (data) DB.levels[id] = data; else delete DB.levels[id]; return; }
    const list = kind === 'work' ? 'works' : 'sessions', at = DB[list].findIndex(x => x.id === id);
    if (!data) { if (at >= 0) DB[list].splice(at, 1); } else if (at >= 0) DB[list][at] = data; else DB[list].push(data);
  }
  async function call(body) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 60000);
    try {
      /* text/plain avoids a preflight request, which Apps Script cannot answer */
      const r = await fetch(SYNC_URL, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
      return await r.json();
    } finally { clearTimeout(t); }
  }
  async function run() {
    if (!SYNC_URL || !st() || (typeof RUN !== 'undefined' && RUN)) return;
    if (busy) { again = true; return; }
    if (!navigator.onLine) return pill();
    busy = true; problem = ''; pill();
    const mine = st();
    try {
      const sent = changes().slice(0, 500), marks = {};
      sent.forEach(c => { marks[c.key] = c.data === null ? null : mark(c.data); });
      const r = await call({ code: mine.code, since: mine.since, changes: sent });
      if (st() !== mine) return;
      if (!r.ok) { problem = r.error === 'WRONG_CODE' ? 'code' : 'server'; return; }
      const seen = mine.seen;
      sent.forEach(c => { if (c.data === null) delete seen[c.key]; else seen[c.key] = marks[c.key]; });
      /* Take in the rest, except what was changed here while waiting: that is sent next time */
      const now = records();
      let fresh = false;
      r.data.rows.forEach(x => {
        const local = x.key in now ? mark(now[x.key]) : undefined;
        if (local !== seen[x.key]) return;
        if (x.data === null) { if (local !== undefined) { put(x.key, null); fresh = true; } delete seen[x.key]; return; }
        const m = mark(x.data);
        if (local !== m) { put(x.key, x.data); fresh = true; }
        seen[x.key] = m;
      });
      mine.since = r.data.seq;
      if (fresh) DB.works.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      write(KEY, DB);
      if (changes().length) again = true;
      if (fresh) refresh();
    } catch (_) { problem = 'offline'; }
    finally {
      busy = false; pill();
      if (again) { again = false; if (!problem) soon(); }
    }
  }
  /* New data shows at once, but never while something is being filled in or a session runs */
  const refresh = () => { if (!RUN && !closeDialog && document.activeElement.tagName !== 'INPUT' && ['breath', 'work', 'library', 'item', 'activity', 'progress', 'day', 'session'].includes((history.state || {}).v)) redraw(); };
  const soon = () => { clearTimeout(timer); timer = setTimeout(run, 800); };
  function pill() {
    const p = $('#sync-pill');
    p.classList.toggle('hidden', !SYNC_URL);
    if (!SYNC_URL) return;
    const set = (kind, text) => { p.className = 'pill ' + kind; p.textContent = text; };
    if (!st()) return set('', 'Not synced');
    if (problem === 'code') return set('warn', 'Reconnect');
    if (!navigator.onLine || problem === 'offline') return set('off', 'Offline');
    if (busy) return set('', 'Syncing…');
    if (problem || changes().length) return set('warn', 'Waiting to sync');
    set('ok', 'Synced');
  }
  async function connect(code) {
    code = String(code).trim().toLowerCase().replace(/^.*#sync-/, '');
    if (!navigator.onLine) throw new Error('You are offline. Connect to the internet and try again.');
    let r;
    try { r = await call({ code, since: 0, changes: [] }); } catch (_) { throw new Error('The Google Sheet could not be reached. Try again in a minute.'); }
    if (!r.ok) throw new Error(r.error === 'WRONG_CODE' ? 'This sync code is not right. Copy it again from the “Start here” tab of your Google Sheet.' : 'The Google Sheet answered with an error: ' + r.error);
    /* What the sheet already has comes first, then this device adds its own */
    const seen = {};
    r.data.rows.forEach(x => { put(x.key, x.data); if (x.data !== null) seen[x.key] = mark(x.data); });
    DB.sync = { code, since: r.data.seq, seen }; problem = ''; save();
    await run();
  }
  async function panel() {
    const on = st() && problem !== 'code';
    const act = await dialog(on ? `<h2>Sync</h2><p class="confirm-text">This device syncs with your Google Sheet. MP3s stay on the device where you added them.</p>
      <div class="row"><button class="btn danger" data-off>Disconnect</button><button class="btn primary" data-now autofocus>Sync now</button></div>`
      : `<h2>Sync your devices</h2><p class="confirm-text">Open the “Start here” tab of your Breathwork Google Sheet and paste the link or the sync code here.</p>
      <form><label>Link or sync code<input id="sync-code" autocomplete="off" autocapitalize="none" spellcheck="false" autofocus required></label><p class="error" role="alert"></p>
      <div class="row"><button type="button" class="btn" data-close>Not now</button><button class="btn primary">Connect</button></div></form>`, (m, done) => {
      if (on) { m.querySelector('[data-now]').onclick = () => done('now'); m.querySelector('[data-off]').onclick = () => done('off'); return; }
      m.querySelector('form').onsubmit = async e => {
        e.preventDefault();
        const b = m.querySelector('.btn.primary'); b.disabled = true; m.querySelector('.error').textContent = '';
        try { await connect(m.querySelector('input').value); done('connected'); } catch (x) { m.querySelector('.error').textContent = x.message; b.disabled = false; }
      };
    });
    if (act === 'connected') { toast('Connected. Your devices now stay the same.'); redraw(); }
    if (act === 'now') { await run(); toast(problem || !navigator.onLine ? 'The sheet could not be reached. Everything is saved on this device.' : 'Everything is synced.'); }
    if (act === 'off') { delete DB.sync; problem = ''; save(); pill(); toast('Disconnected. Your data stays on this device.'); }
  }
  /* The private link from the "Start here" tab ends in #sync-code. The code does not stay in the address. */
  async function fromLink() {
    const m = location.hash.match(/^#sync-([a-z0-9-]+)$/i);
    if (!m) return;
    history.replaceState(history.state, '', location.pathname);
    if (!SYNC_URL || (st() && st().code === m[1] && !problem)) return;
    try { await connect(m[1]); toast('Connected. Your devices now stay the same.'); refresh(); } catch (x) { toast(x.message); }
  }
  async function start() {
    $('#sync-pill').onclick = panel;
    window.addEventListener('hashchange', fromLink);
    window.addEventListener('online', run); window.addEventListener('offline', pill);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
    pill();
    await fromLink();
    run();
  }
  return { start, soon: () => { pill(); if (st()) soon(); } };
})();
