/***** Screens and navigation *****/
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LABEL = { in: 'Breathe in', top: 'Top-off breath', hold: 'Hold', out: 'Breathe out', rest: 'Breathe normally' };
const stepName = (steps, i) => Engine.isPreTop(steps, i) ? 'Pre Top-off breath hold' : LABEL[steps[i].type];
const betweenName = s => s.type === 'hold' ? `Hold, lungs ${s.full ? 'full' : 'empty'}` : LABEL[s.type];
const mmss = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, p = n => String(n).padStart(2, '0'); return (h ? h + ':' + p(m) : m) + ':' + p(s % 60); };
const minSec = n => `${Math.floor(n / 60)} min${n % 60 ? ` ${n % 60} s` : ''}`;
const secText = n => n > 60 ? minSec(n) : `${n} second${n > 1 ? 's' : ''}`;
const shortSec = n => n > 60 ? mmss(Math.floor(n)) + (n % 1 ? '.5' : '') : n + 's';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const dayKey = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const keyDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ROUNDS = [1, 2, 3, 4, 5];

let toastTimer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.add('hidden'), 3500); }

/* ---------- Dialogs ---------- */
let closeDialog = null;
function dialog(html, bind) {
  if (closeDialog) closeDialog(null);
  return new Promise(done => {
    const m = $('#modal'), back = document.activeElement;
    m.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true">${html}</div>`;
    m.classList.remove('hidden');
    closeDialog = v => { closeDialog = null; m.classList.add('hidden'); m.innerHTML = ''; if (back && back.isConnected) back.focus(); done(v); };
    m.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeDialog(null));
    if (bind) bind(m, v => closeDialog && closeDialog(v));
    (m.querySelector('[autofocus]') || m.querySelector('input,textarea,button')).focus();
  });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDialog ? closeDialog(null) : RUN && askStop(); });
const confirmBox = (title, text, yes, no) => dialog(`<h2>${esc(title)}</h2><p class="confirm-text">${esc(text)}</p>
  <div class="row"><button class="btn danger" data-yes>${esc(yes)}</button><button class="btn primary" data-close autofocus>${esc(no)}</button></div>`,
  (m, done) => m.querySelector('[data-yes]').onclick = () => done(true));
const askName = (title, value) => dialog(`<h2>${esc(title)}</h2><form><label>Name<input id="ask-name" maxlength="40" value="${esc(value)}" autofocus required></label>
  <div class="row"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`,
  (m, done) => m.querySelector('form').onsubmit = e => { e.preventDefault(); const v = m.querySelector('input').value.trim(); if (v) done(v); });

/* ---------- Preview image, in the style of the breathwork infographics ---------- */
function previewSvg(p) {
  const cols = p.steps.map((s, i) => ({
    img: { in: 'in', top: 'top', out: 'out', hold: Engine.lungsAfter(p.steps.slice(0, i + 1)) === 'empty' ? 'empty' : 'full' }[s.type],
    label: { ...LABEL, top: 'Another breath in' }[s.type], how: s.how, time: secText(s.sec)
  }));
  if (p.retention) cols.push({ img: 'empty', label: 'Breath retention', time: secText(p.retention) });
  const per = cols.length <= 5 ? cols.length : cols.length <= 8 ? Math.ceil(cols.length / 2) : cols.length <= 10 ? 5 : 4;
  const CW = 236, RH = 318, W = Math.max(per * CW + 20, 720), rows = Math.ceil(cols.length / per), H = 104 + rows * RH + (p.cycles ? 74 : 4);
  const pill = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="url(#gold)" stroke-width="5"/>`;
  const name = 'Breathwork – ' + p.name, size = Math.min(48, (W - 130) / (name.length * .47)), tw = Math.min(W - 10, name.length * size * .47 + 110);
  let out = '';
  cols.forEach((c, i) => {
    const row = Math.floor(i / per), inRow = Math.min(per, cols.length - row * per), left = (W - inRow * CW) / 2;
    const x = left + (i % per) * CW, y = 104 + row * RH, cx = x + CW / 2, two = c.label.length > 12, cue = !two && c.how, words = c.label.split(' ');
    const lines = two ? [words.slice(0, -1).join(' '), words.at(-1)] : [c.label];
    if ((i + 1) % per && i < cols.length - 1) out += `<path d="M${x + CW - 20} ${y + 88}h18v-12l24 21l-24 21v-12h-18z" fill="url(#gold)"/>`;
    out += `<image href="assets/step-${c.img}.webp" x="${cx - 98}" y="${y}" width="196" height="196"/>` + pill(cx - 108, y + 168, 216, 82, '#28310f') +
      lines.map((l, n) => `<text x="${cx}" y="${y + (two ? 202 + n * 29 : cue ? 204 : 219)}" class="pl" font-size="${two ? 29 : cue ? 30 : 33}">${l}</text>`).join('') +
      (cue ? `<text x="${cx}" y="${y + 232}" class="pc" font-size="${Math.min(21, 360 / cue.length)}">${esc(cue)}</text>` : '') +
      pill(cx - 84, y + 244, 168, 46, '#F3E4BF') + `<text x="${cx}" y="${y + 275}" class="pt">${c.time}</text>`;
  });
  const total = p.cycles ? `${plural(p.cycles, 'breath')}, ${plural(p.rounds, 'round')}` : '';
  return `<svg class="preview" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}: ${esc(cols.map(c => c.label + ' ' + c.time + (c.how ? ' ' + c.how : '')).join(', '))}">
    <defs><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0CF7A"/><stop offset=".5" stop-color="#C8973A"/><stop offset="1" stop-color="#E3B95C"/></linearGradient></defs>
    ${pill((W - tw) / 2, 5, tw, 76, '#1d250c')}<text x="${W / 2}" y="${43 + size * .32}" class="ph" font-size="${size}">${esc(name)}</text>
    ${out}${total && pill(W * .16, H - 66, W * .68, 60, '#1d250c') + `<text x="${W / 2}" y="${H - 25}" class="pb">${total}</text>`}</svg>`;
}
/* The original image shows the original times, so changed times get a drawn preview */
const previewOf = p => {
  const o = BUILT_IN.find(w => w.img && w.img === p.img);
  return o && String(secsOf(o)) === String(secsOf(p)) ? `<img class="preview" src="${esc(o.img)}" alt="${esc(p.name)}: ${esc(stepLine(p))}">` : previewSvg(p);
};
const stepLine = p => p.steps.map(s => `${LABEL[s.type]} ${shortSec(s.sec)}`).join(', ') + (p.retention ? `, then breath retention ${shortSec(p.retention)}` : '');
const stepList = p => `<ol class="steplist">${p.steps.map((s, i) => `<li><span>${stepName(p.steps, i)}${s.how ? `<small class="muted">${esc(s.how)}</small>` : ''}</span><strong>${secText(s.sec)}</strong></li>`).join('')}
  ${p.retention ? `<li><span>Breath retention, after the last breath of a round</span><strong>${secText(p.retention)}</strong></li>` : ''}</ol>`;

const chips = (list, on, attr, text = x => x) => `<div class="chips">${list.map(n => `<button class="chip${n === on ? ' on' : ''}" ${attr}="${n}" aria-pressed="${n === on}">${text(n)}</button>`).join('')}</div>`;
const tile = (attrs, inner) => `<button class="tile-card" ${attrs}>${inner}</button>`;
const workTile = (w, to) => tile(`data-go='${esc(JSON.stringify(to))}'`,
  `${previewOf(w)}<strong>${esc(w.name)}</strong><small>${plural(levelsOf(w).length, 'level')}, ${secText(Engine.cycleSec(w))} per breath cycle</small>`);

/* ---------- Time wheel ---------- */
const WHEEL_ROW = 44;
const upTo = (max, by) => Array.from({ length: max / by + 1 }, (_, i) => i * by);
/* A kind of wheel: its columns [unit, numbers, name], and how a value is split over the columns and joined again */
const oneWheel = (unit, list, name) => ({ cols: [[unit, list, name]], split: n => [n], join: ([n]) => n });
const HOLD_WHEEL = { cols: [['min', upTo(Engine.HOLD_MAX / 60, 1), 'Minutes'], ['sec', upTo(59.5, .5), 'Seconds']],
  split: n => [Math.floor(n / 60), n % 60], join: ([m, s]) => Engine.holdSec(m, s) };
const REST_WHEEL = { cols: [['min', upTo(10, 1), 'Minutes'], ['sec', upTo(59, 1), 'Seconds']],
  split: n => [Math.floor(n / 60), n % 60], join: ([m, s]) => Math.min(600, Math.max(1, m * 60 + s)) };
const CYCLE_WHEEL = oneWheel('cycles', upTo(100, 1).slice(1), 'Breath cycles');
const TIME_WHEEL = { cols: [['h', upTo(3, 1), 'Hours'], ['min', upTo(59, 1), 'Minutes'], ['sec', upTo(59, 1), 'Seconds']],
  split: n => [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60], join: ([h, m, s]) => Math.max(1, h * 3600 + m * 60 + s) };
/* A step with a list of allowed times gets one wheel of seconds. Holds get minutes and seconds. */
const wheelKind = k => Array.isArray(k) ? oneWheel('sec', k, 'Seconds') : k || HOLD_WHEEL;
const wheelHtml = kind => `<div class="wheel${Array.isArray(kind) && kind.length < 4 ? ' short' : ''}${wheelKind(kind).cols.length > 2 ? ' three' : ''}">${wheelKind(kind).cols.map(([u, list, name]) => `<div class="wheel-part">
  <div class="wheel-col" data-unit="${u}" tabindex="0" role="spinbutton" aria-label="${name}" aria-valuemin="${list[0]}" aria-valuemax="${list.at(-1)}">${list.map((n, i) => `<div class="wheel-n" data-i="${i}">${n}</div>`).join('')}</div>
  <span>${u}</span></div>`).join('')}</div>`;
/* Starts at `value` and calls onChange(value) every time it turns */
function bindWheel(el, value, kind, onChange) {
  const { cols: defs, split, join } = wheelKind(kind);
  const cols = [...el.querySelectorAll('.wheel-col')], lists = defs.map(w => w[1]);
  const row = (i, n) => Math.min(lists[i].length - 1, Math.max(0, n));
  const rowNow = i => row(i, Math.round(cols[i].scrollTop / WHEEL_ROW));
  const at = i => lists[i][rowNow(i)];
  const turn = (i, n, smooth) => cols[i].scrollTo({ top: row(i, n) * WHEEL_ROW, behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
  /* The last time in the list that is not longer than n */
  const show = (i, n, smooth) => turn(i, lists[i].filter(x => x <= n).length - 1, smooth);
  const showAll = (n, smooth) => split(n).forEach((x, i) => show(i, x, smooth));
  const now = () => cols.map((_, i) => at(i));
  const mark = () => {
    cols.forEach((c, i) => {
      if (c.getAttribute('aria-valuenow') === String(at(i))) return;
      c.setAttribute('aria-valuenow', at(i));
      c.querySelectorAll('.on').forEach(x => x.classList.remove('on'));
      c.children[rowNow(i)].classList.add('on');
    });
    onChange(join(now()));
  };
  /* Once the wheels stop, they move to the nearest time that is allowed */
  let timer;
  const settle = () => {
    const ok = join(now());
    if (String(split(ok)) !== String(now())) showAll(ok, true);
  };
  cols.forEach((c, i) => {
    c.addEventListener('scroll', () => { mark(); clearTimeout(timer); timer = setTimeout(settle, 160); });
    c.addEventListener('click', e => { if (e.target.dataset.i) turn(i, +e.target.dataset.i, true); });
    c.addEventListener('keydown', e => {
      const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[e.key];
      if (step) { e.preventDefault(); turn(i, rowNow(i) + step); }
    });
  });
  showAll(value);
  mark();
}
const askTime = (title, value, times) => dialog(`<h2>${esc(title)}</h2>${wheelHtml(times)}
  <div class="row"><button class="btn" data-close>Cancel</button><button class="btn primary" id="set-time" autofocus>Set time</button></div>`, (m, done) => {
  let now = value;
  bindWheel(m, value, times, n => { now = n; });
  m.querySelector('#set-time').onclick = () => done(now);
});

/* ---------- Editing the time of each step (levels, and changes for one session) ---------- */
const timeNames = w => [...w.steps.map((_, i) => stepName(w.steps, i)), ...(w.retention ? ['Breath retention'] : [])];
function timesEditor(w) {
  return `<div class="card times">${timeNames(w).map((l, i) => `<div class="time-row"><span><small class="muted">${w.steps[i] ? 'Step ' + (i + 1) : 'After the last breath'}</small>${l}${w.steps[i] && w.steps[i].how ? `<small class="muted">${esc(w.steps[i].how)}</small>` : ''}</span>
    <button class="btn time-btn" data-time="${i}" aria-label="Change the time of ${esc(l.toLowerCase())}, step ${i + 1}"></button></div>`).join('')}</div>`;
}
function bindTimes(el, w, secs) {
  const names = timeNames(w);
  el.querySelectorAll('[data-time]').forEach((b, i) => {
    const show = () => { b.textContent = shortSec(secs[i]); };
    show();
    b.onclick = async () => { const n = await askTime(names[i], secs[i], Engine.timesAt(w.steps, i)); if (n) { secs[i] = n; show(); } };
  });
}

/* ---------- Navigation. A place is a small object such as {v:'item', id:'energy'} ---------- */
function go(to, replace) {
  history[replace ? 'replaceState' : 'pushState'](to, '');
  render(to);
}
window.addEventListener('popstate', e => {
  if (closeDialog) { closeDialog(null); if (RUN) { history.pushState({ v: 'run' }, ''); return; } }
  if (RUN) {
    if (RUN.preview || RUN.hold) return leaveRun();   /* the screen below is still there, at the same place */
    if (RUN.phase === 'countdown') leaveRun();
    else { history.pushState({ v: 'run' }, ''); return askStop(); }
  }
  render(e.state || { v: 'start' });
});
let drawn = 0;
async function render(at) {
  const mine = ++drawn;
  let s = VIEWS[at.v] ? await VIEWS[at.v](at) : null;
  if (mine !== drawn) return;
  if (!s) { at = { v: 'start' }; history.replaceState(at, ''); s = VIEWS.start(); }
  const crumbs = s.crumbs || [];
  $('#pane').innerHTML = (crumbs.length ? `<nav class="crumbs" aria-label="Where you are">${crumbs.map(([l, to]) => to
    ? `<button class="crumb" data-go='${esc(JSON.stringify(to))}'>${esc(l)}</button><span class="sep">›</span>` : `<span class="crumb current" aria-current="page">${esc(l)}</span>`).join('')}</nav>` : '') + s.html;
  $$('.tabbar button').forEach(b => { const on = b.dataset.tab === s.tab; b.classList.toggle('active', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  $('#pane').querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(JSON.parse(b.dataset.go)));
  if (s.bind) s.bind($('#pane'));
  window.scrollTo(0, 0);
}
const redraw = () => render(history.state || { v: 'start' });
const roundButton = (label, attrs) => `<div class="start"><button class="tap-btn start-btn" ${attrs}><b>${label}</b></button></div>`;

const NEW_DRAFT = () => ({ name: '', steps: [] });
let draft = Object.assign(NEW_DRAFT(), read(DRAFT, {}));
const keepDraft = () => write(DRAFT, draft);

/* The breathwork chosen in Start, with its level or changed times */
function chosen(at) {
  const w = getWork(at.id);
  if (!w) return null;
  const lv = at.lv || 0, secs = at.secs || levelsOf(w)[lv];
  if (!secs) return null;
  const p = { ...withSecs(w, secs), level: lv, cycles: at.cycles || w.cycles, rounds: at.rounds || w.rounds || 1 };
  p.between = p.rounds > 1 ? betweenSteps(p, at.between) : [];
  return p;
}
/* What to do between rounds: {mode: 'rest', 'hold' or '', rest: seconds, list: the steps around the breath hold}.
   The last choice for each breathwork is remembered on this device. */
const BETWEEN = 'smpb.between';
const betweenSteps = (p, b) => !b || !b.mode ? [] : b.mode === 'rest' ? [{ type: 'rest', sec: b.rest }] : Engine.fitBetween(p, b.list);
const newBetween = () => ({ mode: '', rest: 30, list: [{ type: 'hold', sec: 15, full: true }] });
const betweenOf = s => !s.between || !s.between.length ? newBetween() : s.between.length === 1 && s.between[0].type === 'rest'
  ? { ...newBetween(), mode: 'rest', rest: s.between[0].sec } : { ...newBetween(), mode: 'hold', list: s.between.filter(x => !x.auto) };
const START = ['Start', { v: 'start' }], PICK = ['Choose', { v: 'pick' }], BREATH = ['Breathwork', { v: 'breath' }], LIB = ['Library', { v: 'library' }];
const last = l => [l];

const VIEWS = {
  /* ===== Start ===== */
  start: () => ({ tab: 'start', html: roundButton('Start Session', `data-go='{"v":"pick"}'`) }),

  pick: () => ({
    tab: 'start', crumbs: [START, last('Choose')],
    html: `<h2 class="page-title">What do you need right now?</h2><div class="gallery two goals">${Object.entries(GOALS).map(([k, g]) =>
        tile(`data-go='${JSON.stringify({ v: 'goal', goal: k })}'`, `<strong>${g.name}</strong><small>${g.small}</small>`)).join('')}</div>
      <h3 class="sub">Or choose yourself</h3><div class="gallery three">
      ${tile(`data-go='{"v":"breath"}'`, `<img class="pick-img" src="assets/lungs-full.webp" alt=""><strong>Breathwork</strong><small>${plural(allWorks().length, 'session')}</small>`)}
      ${tile(`data-go='{"v":"relax"}'`, `<img class="pick-img" src="assets/logo.webp" alt=""><strong>Relaxation</strong><small>Your MP3s</small>`)}
      ${tile(`data-go='{"v":"hold"}'`, `<img class="pick-img" src="assets/step-full.webp" alt=""><strong>Breath hold</strong><small>Time yourself</small>`)}</div>`
  }),

  /* A suggestion for a goal. Each length is [breath cycles, rounds]. */
  goal: at => {
    const g = GOALS[at.goal];
    if (!g) return null;
    const w = getWork(g.id), n = at.n ?? g.pick, [cycles, rounds] = g.lengths[n], p = { ...chosen({ id: w.id, cycles, rounds }), between: [] };
    return {
      tab: 'start', crumbs: [START, PICK, last(g.name)],
      html: `<h2 class="page-title">${g.name}: try ${esc(w.name)}</h2><p>${g.why}</p>${previewOf(p)}
        <h3 class="sub">How long?</h3>${chips(g.lengths.map((_, i) => i), n, 'data-n', i => { const [c, r] = g.lengths[i]; return Math.round(Engine.totalSec({ ...p, cycles: c, rounds: r }) / 60) + ' min'; })}
        <p class="muted center">${plural(cycles, 'breath cycle')}${rounds > 1 ? ` in each of ${rounds} rounds` : ''}, ${mmss(Engine.totalSec(p))} in total.</p>
        <div class="startbar"><button class="btn primary big wide" id="start">Start session</button><button class="btn wide" id="own">Set my own length</button><button class="btn wide" data-go='${JSON.stringify({ v: 'breath', type: at.goal })}'>Choose another breathwork</button></div>`,
      bind: el => {
        el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => go({ ...at, n: +b.dataset.n }, true));
        el.querySelector('#start').onclick = () => begin(p, g.what);
        el.querySelector('#own').onclick = () => go({ v: 'cycles', id: w.id, lv: 0, what: g.what });
      }
    };
  },

  hold: at => {
    const full = at.full !== false, best = Engine.bestHold(DB.sessions, full);
    return {
      tab: 'start', crumbs: [START, PICK, last('Breath hold')],
      html: `<h2 class="page-title">How long can you hold your breath?</h2><p class="muted">The app guides one breath, then the clock runs until you tap. Sit or lie down, and never do this in water or while driving.</p>
        <h3 class="sub">Hold with</h3><div class="lung-pick" role="group" aria-label="Lungs">${[true, false].map(f => `<button class="lung${f === full ? ' on' : ''}" data-full="${f ? 1 : ''}" aria-pressed="${f === full}"><img src="assets/lungs-${f ? 'full' : 'empty'}.webp" alt="">${f ? 'Full lungs' : 'Empty lungs'}</button>`).join('')}</div>
        <div class="tile best"><small>Personal best, ${full ? 'full' : 'empty'} lungs</small><strong>${best ? mmss(best) : 'None yet'}</strong></div>
        <div class="startbar"><button class="btn primary big wide" id="start">Start breath hold</button>${best ? `<button class="btn wide" data-go='${JSON.stringify({ v: 'progress', full })}'>See my progress</button>` : ''}</div>`,
      bind: el => {
        el.querySelectorAll('[data-full]').forEach(b => b.onclick = () => go({ v: 'hold', full: !!b.dataset.full }, true));
        el.querySelector('#start').onclick = () => startHold(full);
      }
    };
  },

  breath: at => {
    const g = breathPage(at, 'work'), type = typeOf(at.type);
    return { tab: 'start', crumbs: [START, PICK, ...(type ? [BREATH, last(type.name)] : [last('Breathwork')])], html: `${type ? '' : '<h2 class="page-title">Choose your breathwork</h2>'}${g.html}`, bind: g.bind };
  },

  work: at => {
    const p = chosen(at), w = getWork(at.id);
    if (!p) return null;
    const lv = levelsOf(w);
    return {
      tab: 'start', crumbs: [START, PICK, BREATH, ...typeCrumb(w, 'breath'), last(w.name)],
      html: `<h2 class="page-title">${esc(w.name)}</h2>${aboutHtml(w)}${previewOf(p)}
        ${lv.length > 1 ? `<h3 class="sub">Level</h3>${chips(lv.map((_, i) => i), at.lv || 0, 'data-lv', i => 'Level ' + (i + 1))}` : ''}
        ${stepList(p)}
        <div class="startbar">${w.type ? `<button class="btn primary big wide" id="start">Start session, ${lengthOf(ready(w, p))}</button></div><div class="more">` : ''}<button class="btn${w.type ? '' : ' primary'} wide" id="next">${w.type ? 'Set my own length' : 'Continue'}</button><button class="btn wide" id="custom">Customize the times</button></div>`,
      bind: el => {
        if (w.type) el.querySelector('#start').onclick = () => begin(ready(w, p));
        el.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => go({ v: 'work', id: w.id, lv: +b.dataset.lv }, true));
        el.querySelector('#next').onclick = () => go({ v: 'cycles', id: w.id, lv: at.lv || 0 });
        el.querySelector('#custom').onclick = () => go({ v: 'custom', id: w.id, lv: at.lv || 0 });
      }
    };
  },

  custom: at => {
    const p = chosen(at);
    if (!p) return null;
    const secs = secsOf(p);
    return {
      tab: 'start', crumbs: [START, PICK, BREATH, [p.name, { v: 'work', id: at.id, lv: at.lv }], last('Customize')],
      html: `<h2 class="page-title">Times for this session</h2><p class="muted">The saved breathwork stays the same.</p>${timesEditor(p)}
        <div class="startbar"><button class="btn primary wide" id="next">Continue</button></div>`,
      bind: el => { bindTimes(el, p, secs); el.querySelector('#next').onclick = () => { history.replaceState({ ...at, secs }, ''); go({ v: 'cycles', id: at.id, lv: at.lv, secs }); }; }
    };
  },

  /* As a number of cycles, or as a time that is turned into whole cycles */
  cycles: at => {
    const p = chosen(at);
    if (!p) return null;
    const byTime = at.by === 'time', kind = byTime ? TIME_WHEEL : CYCLE_WHEEL;
    return {
      tab: 'start', crumbs: [START, PICK, BREATH, [p.name, { v: 'work', id: at.id, lv: at.lv }], last('Breath cycles')],
      html: `<h2 class="page-title">${byTime ? 'How long?' : 'How many breath cycles?'}</h2>
        <div class="switch">${[['cycles', 'Cycles'], ['time', 'Time']].map(([k, l]) => `<button class="btn${(k === 'time') === byTime ? ' active' : ''}" data-by="${k}" aria-pressed="${(k === 'time') === byTime}">${l}</button>`).join('')}</div>
        ${wheelHtml(kind)}<p class="muted center" id="sum" aria-live="polite"></p>
        <div class="startbar"><button class="btn primary wide" id="next">Continue</button></div>`,
      bind: el => {
        let cycles, goal = at.goal || 300;
        bindWheel(el, byTime ? goal : at.count || Math.min(100, p.cycles || 20), kind, n => {
          if (byTime) goal = n;
          cycles = byTime ? Engine.cyclesFor(p, n) : n;
          el.querySelector('#sum').textContent = `${plural(cycles, 'breath cycle')} of ${secText(Engine.cycleSec(p))}: ${mmss(cycles * Engine.cycleSec(p))} per round${p.retention ? `, plus ${secText(p.retention)} of breath retention` : ''}.`;
        });
        const keep = () => byTime ? { ...at, goal } : { ...at, count: cycles };
        el.querySelectorAll('[data-by]').forEach(b => b.onclick = () => go({ ...keep(), by: b.dataset.by }, true));
        el.querySelector('#next').onclick = () => { const to = { ...keep(), cycles }; history.replaceState(to, ''); go({ between: read(BETWEEN, {})[at.id] || betweenOf(getWork(at.id)), ...to, v: 'rounds' }); };
      }
    };
  },

  rounds: at => {
    const p = chosen(at);
    if (!p || !p.cycles) return null;
    return {
      tab: 'start', crumbs: [START, PICK, BREATH, [p.name, { v: 'work', id: at.id, lv: at.lv }], ['Breath cycles', { ...at, v: 'cycles' }], last('Rounds')],
      html: `<h2 class="page-title">How many rounds?</h2>${chips(ROUNDS, p.rounds, 'data-n')}
        ${p.rounds > 1 ? '<div id="between"></div>' : ''}
        <div class="gallery facts"><div class="tile"><small>Breath cycles</small><strong>${p.cycles} per round</strong></div>
        <div class="tile"><small>Rounds</small><strong>${p.rounds}</strong></div><div class="tile"><small>Total time</small><strong id="total"></strong></div></div>
        <div class="startbar"><button class="btn primary big wide" id="start">Start session</button></div>`,
      bind: el => {
        const b = at.between || newBetween(), total = () => { el.querySelector('#total').textContent = mmss(Engine.totalSec(p)); };
        el.querySelectorAll('[data-n]').forEach(x => x.onclick = () => go({ ...at, between: b, rounds: +x.dataset.n }, true));
        el.querySelector('#start').onclick = () => {
          if (p.rounds > 1) write(BETWEEN, { ...read(BETWEEN, {}), [at.id]: b });
          begin(p, at.what);
        };
        if (p.rounds > 1) bindBetween(el.querySelector('#between'), p, b, () => { history.replaceState({ ...at, between: b }, ''); p.between = betweenSteps(p, b); total(); });
        total();
      }
    };
  },

  done: at => {
    const s = DB.sessions.find(x => x.id === at.sid);
    if (!s) return null;
    if (s.kind === 'hold') return {
      tab: 'start',
      html: `<div class="finished"><img src="assets/lungs-${s.full ? 'full' : 'empty'}.webp" alt="" width="150" height="150"><h2 class="page-title">${s.done > (at.best || 0) ? (at.best ? 'New personal best' : 'Your first time is saved') : 'Breath hold saved'}</h2>
        <strong class="hero">${mmss(s.done)}</strong><p class="muted">${s.full ? 'Full' : 'Empty'} lungs${at.best ? `. ${s.done > at.best ? 'Your best was' : 'Your best is'} ${mmss(at.best)}` : ''}</p>
        <button class="btn primary wide" data-go='{"v":"start"}'>Done</button><button class="btn wide" data-go='${JSON.stringify({ v: 'hold', full: s.full })}'>Try again</button>
        <button class="btn wide" data-go='${JSON.stringify({ v: 'progress', full: s.full })}'>See my progress</button><button class="btn ghost wide" id="drop">Don't keep this time</button></div>`,
      bind: el => el.querySelector('#drop').onclick = () => { DB.sessions = DB.sessions.filter(x => x !== s); save(); toast('This time was removed.'); go({ v: 'hold', full: s.full }, true); }
    };
    const c = s.check;
    return {
      tab: 'start',
      bind: el => el.querySelectorAll('[data-score]').forEach(b => b.onclick = () => { c.after = +b.dataset.score; save(); redraw(); }),
      html: `<div class="finished"><img src="assets/logo.webp" alt="" width="150" height="150"><h2 class="page-title">${s.status === 'Complete' ? 'Session complete' : 'Session saved as incomplete'}</h2>
        <p class="muted">${esc(s.name)}, ${mmss(s.done)}${s.status === 'Complete' ? '' : ' of ' + mmss(s.total)}</p>
        ${c ? `<div class="card check">${c.after ? `<p>${checkText(c)}</p>` : `<h3 class="sub">${CHECK[c.what].now}</h3>${scale(c.what)}<p class="muted">Before the session: ${c.before}</p>`}</div>` : ''}
        <button class="btn${c && !c.after ? '' : ' primary'} wide" data-go='{"v":"start"}'>Done</button><button class="btn wide" data-go='{"v":"activity"}'>See my activity</button></div>`
    };
  },

  relax: () => relaxGallery('start', [START, PICK, last('Relaxation')], 'Choose your relaxation'),

  track: async at => {
    const t = await Tracks.get(at.id).catch(() => null);
    if (!t) return null;
    const fromLib = at.from === 'library';
    return {
      tab: fromLib ? 'library' : 'start',
      crumbs: fromLib ? [LIB, ['Relaxation', { v: 'library', kind: 'relax' }], last(t.name)] : [START, PICK, ['Relaxation', { v: 'relax' }], last(t.name)],
      html: `<h2 class="page-title center">${esc(t.name)}</h2><p class="muted center">${t.secs ? mmss(t.secs) : ''}</p>${roundButton('Start session', 'id="start"')}
        ${fromLib ? '<div class="row"><button class="btn" id="rename">Rename</button><button class="btn danger" id="del">Delete</button></div>' : ''}`,
      bind: el => {
        el.querySelector('#start').onclick = () => begin({ kind: 'relax', ...t });
        if (!fromLib) return;
        el.querySelector('#rename').onclick = async () => { const name = await askName('Rename', t.name); if (name) { await Tracks.put({ ...t, name }); redraw(); } };
        el.querySelector('#del').onclick = async () => { if (await confirmBox(`Delete “${t.name}”?`, 'The recording is removed from this device. Past sessions stay in your activity.', 'Delete', 'Keep it')) { await Tracks.del(t.id); go({ v: 'library', kind: 'relax' }, true); } };
      }
    };
  },

  /* ===== Create ===== */
  create: () => ({
    tab: 'create', html: roundButton('Create Breathwork session', 'id="new"'),
    bind: el => el.querySelector('#new').onclick = async () => {
      if (draft.steps.length && !await dialog(`<h2>Continue where you left off?</h2><p class="confirm-text">“${esc(draft.name)}” has ${plural(draft.steps.length, 'step')} and is not saved yet.</p>
        <div class="row"><button class="btn" data-fresh>Start over</button><button class="btn primary" data-cont autofocus>Continue it</button></div>`, (m, done) => {
        m.querySelector('[data-cont]').onclick = () => done('go');
        m.querySelector('[data-fresh]').onclick = () => { draft = NEW_DRAFT(); keepDraft(); done('go'); };
      })) return;
      go({ v: draft.steps.length ? 'step' : 'name' });
    }
  }),

  name: () => ({
    tab: 'create', crumbs: [['Create', { v: 'create' }], last('Name')],
    html: `<h2 class="page-title">Name your breathwork</h2><form class="card"><label>Name<input id="name" maxlength="40" autocomplete="off" value="${esc(draft.name)}" required></label><button class="btn primary wide">Continue</button></form>`,
    bind: el => {
      const i = el.querySelector('#name');
      i.focus();
      el.querySelector('form').onsubmit = e => { e.preventDefault(); if (!i.value.trim()) return; draft.name = i.value.trim(); keepDraft(); go({ v: 'step' }); };
    }
  }),

  step: () => {
    if (!draft.name) return null;
    const n = draft.steps.length, types = Engine.nextTypes(draft.steps), ok = Engine.canFinish(draft.steps);
    const lungs = Engine.lungsAfter(draft.steps);
    const sub = { in: 'Fill the lungs', top: 'A short pause, then one more sip of air', hold: lungs === 'empty' ? 'Lungs empty' : 'Lungs full', out: 'Empty the lungs' };
    const pic = { in: 'in', top: 'top', out: 'out', hold: lungs === 'empty' ? 'empty' : 'full' };
    return {
      tab: 'create', crumbs: [['Create', { v: 'create' }], [draft.name, { v: 'name' }], last('Steps')],
      html: `${n ? `<ol class="steplist">${draft.steps.map((s, i) => `<li><span>${stepName(draft.steps, i)}</span><strong>${secText(s.sec)}</strong>${i === n - 1 ? '<button class="btn small" id="undo">Remove</button>' : ''}</li>`).join('')}</ol><button class="btn wide" id="preview">Preview Session</button>` : ''}
        <h2 class="page-title">${types.length ? `Step ${n + 1}: ${n ? 'what comes next?' : 'how does it begin?'}` : 'That is the most steps a cycle can have'}</h2>
        <div class="gallery types-row">${types.map(t => `<button class="tile-card type" data-type="${t}" aria-pressed="false"><img src="assets/step-${pic[t]}.webp" alt=""><strong>${LABEL[t]}</strong><small>${sub[t]}</small></button>`).join('')}</div>
        <div id="time"></div>
        ${n ? `<div class="finishbar"><button class="btn primary wide" id="finish" ${ok ? '' : 'disabled'}>${ok ? 'Finish steps' : 'Add a breath in and a breath out to finish'}</button></div>` : ''}`,
      bind: el => {
        el.querySelectorAll('[data-type]').forEach(b => b.onclick = () => {
          el.querySelectorAll('[data-type]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
          const t = b.dataset.type, box = el.querySelector('#time');
          const add = (...steps) => { draft.steps.push(...steps); keepDraft(); redraw(); };
          if (t === 'top') {
            /* Its own short hold comes first and is added together with it */
            const secs = { pre: .5, top: 1 };
            box.innerHTML = `<h3 class="sub">Select the length of the pause between the breathe in and top-off breath</h3><div id="pre">${wheelHtml(Engine.SIPS)}</div>
              <h3 class="sub">Select the length of the top-off breath</h3><div id="top">${wheelHtml(Engine.SIPS)}</div><button class="btn primary wide" id="add-step">Add top-off breath</button>`;
            Object.keys(secs).forEach(k => bindWheel(box.querySelector('#' + k), secs[k], Engine.SIPS, n => { secs[k] = n; }));
            box.querySelector('#add-step').onclick = () => add({ type: 'hold', sec: secs.pre }, { type: 'top', sec: secs.top });
          } else {
            const times = Engine.isHold(t) ? null : Engine.times(t);
            let sec = times ? 4 : 5;
            box.innerHTML = `<h3 class="sub">${LABEL[t]} for how long?</h3>${wheelHtml(times)}<button class="btn primary wide" id="add-step"></button>`;
            bindWheel(box, sec, times, n => { sec = n; box.querySelector('#add-step').textContent = `Add ${LABEL[t].toLowerCase()}, ${secText(n)}`; });
            box.querySelector('#add-step').onclick = () => add({ type: t, sec });
          }
          box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
        if (!n) return;
        el.querySelector('#preview').onclick = () => startPreview(draft);
        el.querySelector('#undo').onclick = () => { const top = Engine.isPreTop(draft.steps, n - 2); draft.steps.splice(top ? -2 : -1); keepDraft(); redraw(); };
        el.querySelector('#finish').onclick = () => go({ v: 'review' });
      }
    };
  },

  review: () => {
    if (!Engine.canFinish(draft.steps)) return null;
    const p = { name: draft.name, steps: draft.steps, retention: 0 };
    return {
      tab: 'create', crumbs: [['Create', { v: 'create' }], [draft.name, { v: 'name' }], ['Steps', { v: 'step' }], last('Save')],
      html: `<h2 class="page-title">Ready to save?</h2>${previewSvg(p)}<p class="muted center">One breath cycle takes ${secText(Engine.cycleSec(p))}. You choose the breath cycles and rounds when you start a session.</p>
        <div class="startbar"><button class="btn primary big wide" id="save">Save breathwork</button></div>`,
      bind: el => el.querySelector('#save').onclick = () => {
        const w = { id: newId(), name: draft.name, steps: draft.steps, retention: 0, createdAt: Date.now() };
        DB.works.unshift(w); save(); draft = NEW_DRAFT(); keepDraft();
        toast('Saved to your library.'); go({ v: 'item', id: w.id }, true);
      }
    };
  },

  /* ===== Library ===== */
  library: async at => {
    const kind = ['relax', 'theme'].includes(at.kind) ? at.kind : 'breath', relax = kind === 'relax';
    const sw = `<div class="switch">${[['breath', 'Breathwork'], ['relax', 'Relaxation'], ['theme', 'Theme']].map(([k, l]) => `<button class="btn${k === kind ? ' active' : ''}" data-kind="${k}" aria-pressed="${k === kind}">${l}</button>`).join('')}</div>`;
    const g = kind === 'theme' ? themePage() : relax ? await relaxGallery('library', null, '') : breathPage(at, 'item'), type = kind === 'breath' && typeOf(at.type);
    if (type) return { tab: 'library', crumbs: [LIB, last(type.name)], ...g };
    return {
      tab: 'library', html: `<h2 class="page-title">Library</h2>${sw}${g.html}${SYNC_URL || kind === 'theme' ? '' : '<button class="btn ghost wide" id="move">Copy my data to another device</button>'}`,
      bind: el => {
        if (g.bind) g.bind(el);
        el.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => go({ v: 'library', kind: b.dataset.kind }, true));
        if (el.querySelector('#move')) el.querySelector('#move').onclick = moveData;
      }
    };
  },

  item: at => {
    const w = getWork(at.id);
    if (!w) return null;
    const lv = levelsOf(w), n = Math.min(at.lv || 0, lv.length - 1), mine = DB.works.includes(w), p = { ...withSecs(w, lv[n]), level: n };
    return {
      tab: 'library', crumbs: [mine ? ['Library', { v: 'library', mine: true }] : LIB, ...typeCrumb(w, 'library'), last(w.name)],
      html: `<h2 class="page-title">${esc(w.name)}</h2>${aboutHtml(w)}${previewOf(p)}
        <h3 class="sub">Levels</h3><div class="chips">${lv.map((_, i) => `<button class="chip${i === n ? ' on' : ''}" data-lv="${i}" aria-pressed="${i === n}">Level ${i + 1}</button>`).join('')}<button class="chip add" id="add">Add level</button></div>
        ${stepList(p)}<button class="btn wide" id="preview">Preview Session</button>
        <div class="startbar"><button class="btn primary wide" id="start">${w.type ? `Start session, ${lengthOf(ready(w, p))}` : 'Start this breathwork'}</button></div>${w.type ? '<div class="more"><button class="btn wide" id="own">Set my own length</button></div>' : ''}
        <div class="row">${n || mine ? '<button class="btn" id="edit">Edit times</button>' : ''}${n ? `<button class="btn danger" id="dellv">Delete level ${n + 1}</button>` : ''}
        ${mine ? '<button class="btn" id="rename">Rename</button><button class="btn danger" id="del">Delete breathwork</button>' : ''}</div>`,
      bind: el => {
        const on = (id, f) => { const b = el.querySelector(id); if (b) b.onclick = f; };
        el.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => go({ ...at, lv: +b.dataset.lv }, true));
        on('#add', () => go({ v: 'level', id: w.id, from: n }));
        on('#edit', () => go({ v: 'level', id: w.id, edit: n }));
        on('#preview', () => startPreview(p));
        on('#start', () => w.type ? begin(ready(w, p)) : go({ v: 'cycles', id: w.id, lv: n }));
        on('#own', () => go({ v: 'cycles', id: w.id, lv: n }));
        on('#dellv', async () => { if (await confirmBox(`Delete level ${n + 1}?`, 'Later levels move down by one. Past sessions stay in your activity.', 'Delete', 'Keep it')) { DB.levels[w.id].splice(n - 1, 1); save(); go({ ...at, lv: n - 1 }, true); } });
        on('#rename', async () => { const v = await askName('Rename breathwork', w.name); if (v) { w.name = v; save(); redraw(); } });
        on('#del', async () => { if (await confirmBox(`Delete “${w.name}”?`, 'All its levels are deleted too. Past sessions stay in your activity.', 'Delete', 'Keep it')) { DB.works = DB.works.filter(x => x !== w); delete DB.levels[w.id]; save(); go({ v: 'library', mine: true }, true); } });
      }
    };
  },

  level: at => {
    const w = getWork(at.id), editing = at.edit !== undefined;
    if (!w) return null;
    const lv = levelsOf(w), secs = [...(lv[editing ? at.edit : at.from] || lv[0])], title = editing ? `Edit level ${at.edit + 1}` : `Add level ${lv.length + 1}`;
    return {
      tab: 'library', crumbs: [LIB, [w.name, { v: 'item', id: w.id, lv: editing ? at.edit : at.from }], last(title)],
      html: `<h2 class="page-title">${title}</h2><p class="muted">Set the time of each step.</p>${timesEditor(w)}
        <div class="startbar"><button class="btn primary wide" id="save">${editing ? 'Save changes' : 'Save level'}</button></div>`,
      bind: el => {
        bindTimes(el, w, secs);
        el.querySelector('#save').onclick = () => {
          const n = editing ? at.edit : lv.length;
          if (!n) w.steps = w.steps.map((s, i) => ({ type: s.type, sec: secs[i] }));
          else (DB.levels[w.id] ||= [])[n - 1] = secs;
          save(); toast(editing ? 'Changes saved.' : `Level ${n + 1} saved.`);
          go({ v: 'item', id: w.id, lv: n }, true);
        };
      }
    };
  },

  /* ===== Activity: calendar, then the day, then the session ===== */
  activity: at => {
    const now = new Date(), [y, mo] = at.month || [now.getFullYear(), now.getMonth()], first = new Date(y, mo, 1), byDay = {};
    DB.sessions.forEach(s => (byDay[dayKey(new Date(s.at))] ||= []).push(s));
    let cells = DOW.map(d => `<div class="dow">${d}</div>`).join('') + '<div></div>'.repeat(first.getDay());
    for (let d = 1, n = new Date(y, mo + 1, 0).getDate(); d <= n; d++) {
      const key = dayKey(new Date(y, mo, d)), list = byDay[key] || [];
      const names = list.length === 1 ? list[0].name : list.length + ' sessions';
      cells += `<div class="day${list.length ? ' has' : ''}"${key === dayKey(now) ? ' aria-current="date"' : ''}><div class="day-num">${d}</div>
        ${list.length ? `<button class="day-single" data-day="${key}" aria-label="${d}: ${esc(names)}"><span class="day-text">${esc(names)}</span><span class="day-count" aria-hidden="true">${list.length}</span></button>` : ''}</div>`;
    }
    const inMonth = DB.sessions.filter(s => { const t = new Date(s.at); return t.getFullYear() === y && t.getMonth() === mo; });
    return {
      tab: 'activity',
      html: `${activitySwitch('activity')}<div class="cal-head"><button class="btn small" data-prev aria-label="Previous month">‹</button><strong>${first.toLocaleString(undefined, { month: 'long', year: 'numeric' })}</strong><button class="btn small" data-next aria-label="Next month">›</button></div>
        <div class="cal">${cells}</div><p class="muted note">${inMonth.length ? `${plural(inMonth.length, 'session')} this month, ${mmss(inMonth.reduce((n, s) => n + s.done, 0))} in total.` : 'No sessions this month.'}</p>`,
      bind: el => {
        const turn = n => { const m = new Date(y, mo + n, 1); go({ v: 'activity', month: [m.getFullYear(), m.getMonth()] }, true); };
        el.querySelector('[data-prev]').onclick = () => turn(-1);
        el.querySelector('[data-next]').onclick = () => turn(1);
        el.querySelectorAll('[data-day]').forEach(b => b.onclick = () => go({ v: 'day', key: b.dataset.day }));
      }
    };
  },

  /* ===== Activity: breath holds over time, and what the check-ins say ===== */
  progress: at => {
    const has = f => Engine.holdsOf(DB.sessions, f).length, full = at.full ?? (has(true) > 0 || !has(false)), list = Engine.holdsOf(DB.sessions, full);
    const best = Engine.bestHold(DB.sessions, full), what = at.what || (Engine.helped(DB.sessions, 'stress').length || !Engine.helped(DB.sessions, 'energy').length ? 'stress' : 'energy');
    const pick = (attr, on, opts) => `<div class="switch">${opts.map(([v, l]) => `<button class="btn${v === on ? ' active' : ''}" ${attr}="${v}" aria-pressed="${v === on}">${l}</button>`).join('')}</div>`;
    return {
      tab: 'activity',
      html: `${activitySwitch('progress')}
        <h2 class="page-title">Breath hold</h2>${pick('data-full', full, [[true, 'Full lungs'], [false, 'Empty lungs']])}
        ${list.length ? `<div class="card"><small class="muted">Personal best</small><strong class="hero">${mmss(best)}</strong>${holdChart(list, best)}
          <details><summary>All times</summary><ol class="times-list">${[...list].reverse().map(s => `<li><button data-go='${JSON.stringify({ v: 'session', sid: s.id })}'><span>${new Date(s.at).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}, ${timeOf(s)}</span><strong>${mmss(s.done)}</strong></button></li>`).join('')}</ol></details></div>`
          : `<p class="empty">No breath holds with ${full ? 'full' : 'empty'} lungs yet.</p>`}
        <button class="btn wide" data-go='${JSON.stringify({ v: 'hold', full })}'>Time a breath hold</button>
        <h2 class="page-title">What helps you most</h2>${pick('data-what', what, [['stress', 'Less stress'], ['energy', 'More energy']])}${helpedList(what)}`,
      bind: el => {
        const stay = to => { const y = scrollY; go({ v: 'progress', full, what, ...to }, true); requestAnimationFrame(() => scrollTo(0, y)); };
        el.querySelectorAll('button[data-full]').forEach(b => b.onclick = () => stay({ full: b.dataset.full === 'true' }));
        el.querySelectorAll('[data-what]').forEach(b => b.onclick = () => stay({ what: b.dataset.what }));
        bindHoldChart(el, list);
      }
    };
  },

  day: at => {
    const list = DB.sessions.filter(s => dayKey(new Date(s.at)) === at.key).sort((a, b) => a.at - b.at);
    return {
      tab: 'activity', crumbs: [activityCrumb(at.key), last(dayLabel(at.key))],
      html: `<h2 class="page-title">${dayLabel(at.key)}</h2>${list.map(s => `<button class="item" data-go='${esc(JSON.stringify({ v: 'session', sid: s.id }))}'>
        <span><strong>${esc(s.name)}</strong><small>${timeOf(s)}, ${mmss(s.done)}${s.level ? ', level ' + (s.level + 1) : ''}</small></span>${status(s)}</button>`).join('') || '<p class="empty">No sessions on this day.</p>'}`
    };
  },

  session: at => {
    const s = DB.sessions.find(x => x.id === at.sid);
    if (!s) return null;
    const key = dayKey(new Date(s.at)), fact = (k, v) => `<div class="tile"><small>${k}</small><strong>${v}</strong></div>`, relax = s.kind === 'relax', c = s.check;
    if (s.kind === 'hold') return {
      tab: 'activity', crumbs: [activityCrumb(key), [dayLabel(key), { v: 'day', key }], last(s.name)],
      html: `<h2 class="page-title">${esc(s.name)}</h2><div class="gallery facts">${fact('Time held', mmss(s.done))}${fact('Lungs', s.full ? 'Full' : 'Empty')}${fact('Personal best', mmss(Engine.bestHold(DB.sessions, !!s.full)))}${fact('Started', timeOf(s))}</div>
        <div class="startbar"><button class="btn primary wide" data-go='${JSON.stringify({ v: 'hold', full: !!s.full })}'>Hold again</button><button class="btn wide" data-go='${JSON.stringify({ v: 'progress', full: !!s.full })}'>See my progress</button></div>`
    };
    return {
      tab: 'activity', crumbs: [activityCrumb(key), [dayLabel(key), { v: 'day', key }], last(s.name)],
      html: `<div class="title-row"><h2 class="page-title">${esc(s.name)}</h2>${status(s)}</div>${relax ? '' : previewOf(s)}
        <div class="gallery facts">${fact('Started', timeOf(s))}${fact('Time', s.status === 'Complete' ? mmss(s.done) : `${mmss(s.done)} of ${mmss(s.total)}`)}
        ${relax ? '' : fact('Breath cycles', s.status === 'Complete' ? s.cycles * s.rounds : `${s.cyclesDone} of ${s.cycles * s.rounds}`) + fact('Rounds', s.rounds) + fact('Level', (s.level || 0) + 1)}${c ? fact(CHECK[c.what].name, c.after ? `${c.before} before, ${c.after} after` : `${c.before} before`) : ''}</div>
        ${relax ? '' : stepList(s) + (s.between ? `<h3 class="sub">Between rounds</h3><ol class="steplist">${s.between.map(x => `<li><span>${betweenName(x)}</span><strong>${secText(x.sec)}</strong></li>`).join('')}</ol>` : '') + (getWork(s.workId) ? '<div class="startbar"><button class="btn primary wide" id="again">Do this session again</button></div>' : '')}`,
      bind: el => { const b = el.querySelector('#again'); if (b) b.onclick = () => go({ v: 'rounds', id: s.workId, lv: s.level, secs: secsOf(s), cycles: s.cycles, rounds: s.rounds, between: betweenOf(s) }); }
    };
  }
};
const status = s => `<span class="status ${s.status === 'Complete' ? 'done' : 'warn'}">${s.status === 'Complete' ? 'Complete' : 'Incomplete'}</span>`;
const timeOf = s => new Date(s.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const dayLabel = k => keyDate(k).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const activityCrumb = k => { const d = keyDate(k); return ['Activity', { v: 'activity', month: [d.getFullYear(), d.getMonth()] }]; };

/* ---------- Choosing a breathwork: the suggested ones by type, or your own ---------- */
const typeOf = id => Library.types.find(t => t.id === id);
const typeCrumb = (w, v) => w.type ? [[typeOf(w.type).name, { v, type: w.type }]] : [];
/* A suggested breathwork with the length, rounds and breaks it was made with */
const ready = (w, p) => ({ ...p, cycles: w.cycles, rounds: w.rounds, between: w.between || [] });
const lengthOf = p => { const n = Engine.totalSec(p); return n < 90 ? '1 min' : Math.round(n / 60) + ' min'; };
const CARE = 'Fast breathing and long holds can make you dizzy. Stop if you feel unwell, and never do this in water or while driving. Ask a doctor first if you are pregnant or have epilepsy, glaucoma, high blood pressure, or a heart or lung condition.';
const aboutHtml = w => !w.type ? '' : `<p>${esc(w.about)}</p><p class="muted">${Library.LEVELS[w.grade - 1]}, ${w.rounds > 1 ? `${w.rounds} rounds of ${plural(w.cycles, 'breath cycle')}` : plural(w.cycles, 'breath cycle')}</p>${w.care ? `<p class="care">${CARE}</p>` : ''}`;
/* "In 4, hold 7, out 8" */
const shortLine = w => { const t = w.steps.map(s => `${{ in: 'in', top: 'top-off', hold: 'hold', out: 'out' }[s.type]} ${s.sec}`).join(', '); return t[0].toUpperCase() + t.slice(1); };
const workRow = (v, showType) => w => `<button class="item work-row" data-go='${esc(JSON.stringify({ v, id: w.id }))}'><span><strong>${esc(w.name)}</strong><small>${showType ? typeOf(w.type).name + ': ' : ''}${shortLine(w)}</small></span>
  <span class="work-side">${lengthOf(ready(w, w))}<small>${Library.LEVELS[w.grade - 1]}</small></span></button>`;
/* to: the place a breathwork opens, 'work' in Start and 'item' in the Library */
function breathPage(at, to) {
  const type = typeOf(at.type), here = { v: at.v };
  if (type) {
    const list = SUGGESTED.filter(w => w.type === type.id);
    return { html: `<h2 class="page-title">${type.name}</h2><p class="muted">${type.small}. ${plural(list.length, 'breathwork')}.</p>${list.map(workRow(to)).join('')}` };
  }
  const sw = `<div class="switch">${[['', 'Suggested'], ['1', 'Custom']].map(([k, l]) => `<button class="btn${!!k === !!at.mine ? ' active' : ''}" data-mine="${k}" aria-pressed="${!!k === !!at.mine}">${l}</button>`).join('')}</div>`;
  const bindSwitch = el => el.querySelectorAll('[data-mine]').forEach(b => b.onclick = () => go({ ...here, ...(b.dataset.mine ? { mine: true } : {}) }, true));
  if (at.mine) return {
    bind: bindSwitch,
    html: sw + (DB.works.length ? `<div class="gallery works">${DB.works.map(w => workTile(w, { v: to, id: w.id })).join('')}</div>` : '<p class="empty">The breathworks you create show here.</p>') +
      `<button class="btn wide" data-go='{"v":"create"}'>Create a breathwork</button>`
  };
  const types = () => `<div class="gallery kinds">${Library.types.map(t => tile(`data-go='${JSON.stringify({ ...here, type: t.id })}'`, `<strong>${t.name}</strong><small>${t.small}</small><small class="count">${plural(SUGGESTED.filter(w => w.type === t.id).length, 'breathwork')}</small>`)).join('')}</div>`;
  const found = q => {
    const words = q.toLowerCase().split(/\s+/), list = SUGGESTED.map(w => [w, w.name.toLowerCase(), `${w.name} ${typeOf(w.type).name} ${w.about} ${w.steps.map(s => s.how || '').join(' ')}`.toLowerCase()])
      .filter(x => words.every(t => x[2].includes(t))).sort((a, b) => b[1].includes(words[0]) - a[1].includes(words[0])).map(x => x[0]);
    return list.length ? `<p class="muted">${plural(list.length, 'breathwork')} found</p>${list.map(workRow(to, true)).join('')}` : '<p class="empty">Nothing found. Try a shorter word, such as “sleep” or “hum”.</p>';
  };
  const show = q => q.trim() ? found(q.trim()) : types();
  return {
    html: `${sw}<input id="find" type="search" maxlength="40" placeholder="Search ${SUGGESTED.length} breathworks" aria-label="Search the suggested breathworks" autocomplete="off" value="${esc(at.q || '')}"><div id="found">${show(at.q || '')}</div>`,
    bind: el => {
      bindSwitch(el);
      el.querySelector('#find').oninput = e => {
        const q = e.target.value, box = el.querySelector('#found');
        history.replaceState({ ...at, q }, '');
        box.innerHTML = show(q);
        box.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(JSON.parse(b.dataset.go)));
      };
    }
  };
}

/* ---------- Goals ---------- */
const GOALS = {
  calm: { name: 'Calm down', small: 'Let the stress go', id: 'relaxation', what: 'stress', pick: 1, lengths: [[13, 1], [21, 1], [43, 1]],
    why: 'Slow, deep breaths with a long breath out.' },
  sleep: { name: 'Sleep', small: 'Wind down for the night', id: 'relaxation', what: 'stress', pick: 1, lengths: [[21, 1], [43, 1], [64, 1]],
    why: 'The same slow breaths for longer, so you have time to wind down.' },
  focus: { name: 'Focus', small: 'Clear your head', id: 'five-step', what: 'energy', pick: 1, lengths: [[10, 1], [17, 1], [33, 1]],
    why: 'A steady pattern with two holds gives your attention one thing to follow.' },
  energy: { name: 'Energy', small: 'Wake yourself up', id: 'energy', what: 'energy', pick: 0, lengths: [[30, 1], [30, 2], [30, 3]],
    why: 'Fast breaths, then a 60-second hold with empty lungs. Sit or lie down for this one.' }
};

/* ---------- Check-in before and after a session ---------- */
const CHECK = {
  stress: { name: 'Stress', now: 'How stressed are you now?', low: 'Very calm', high: 'Very stressed' },
  energy: { name: 'Energy', now: 'How much energy do you have now?', low: 'Very tired', high: 'Full of energy' }
};
const scale = what => `<div class="scale">${upTo(10, 1).slice(1).map(n => `<button class="chip" data-score="${n}" aria-label="${n} out of 10">${n}</button>`).join('')}</div>
  <div class="scale-ends muted"><span>1: ${CHECK[what].low}</span><span>10: ${CHECK[what].high}</span></div>`;
const checkText = c => `${CHECK[c.what].name} ${c.after === c.before ? `stayed at ${c.before}` : `went ${c.after > c.before ? 'up' : 'down'} from ${c.before} to ${c.after}`}.`;
/* Asks for the rating, then starts. Choosing a number starts at once, so the tap also allows sound. What was last rated is remembered. */
const CHECKED = 'smpb.check';
async function begin(cfg, what) {
  what = what || read(CHECKED, {})[cfg.id] || (['energy', 'focus', 'morning', 'sport'].includes(cfg.type) ? 'energy' : 'stress');
  const before = await dialog('', (m, done) => {
    const draw = () => {
      m.firstChild.innerHTML = `<h2>Before you start</h2><div class="switch">${Object.keys(CHECK).map(k => `<button class="btn${k === what ? ' active' : ''}" data-what="${k}" aria-pressed="${k === what}">${CHECK[k].name}</button>`).join('')}</div>
        <p class="confirm-text">${CHECK[what].now}</p>${scale(what)}<div class="row"><button class="btn" data-cancel>Cancel</button><button class="btn" data-skip>Skip and start</button></div>`;
      m.querySelectorAll('[data-what]').forEach(b => b.onclick = () => { what = b.dataset.what; draw(); });
      m.querySelectorAll('[data-score]').forEach(b => b.onclick = () => done(+b.dataset.score));
      m.querySelector('[data-skip]').onclick = () => done('skip');
      m.querySelector('[data-cancel]').onclick = () => done(null);
    };
    draw();
  });
  if (!before) return;
  if (before === 'skip') return startRun(cfg);
  write(CHECKED, { ...read(CHECKED, {}), [cfg.id]: what });
  startRun({ ...cfg, check: { what, before } });
}

/* ---------- Progress ---------- */
const activitySwitch = on => `<div class="switch">${[['activity', 'Calendar'], ['progress', 'Progress']].map(([v, l]) => `<button class="btn${v === on ? ' active' : ''}" data-go='{"v":"${v}"}' aria-pressed="${v === on}">${l}</button>`).join('')}</div>`;
/* One line, oldest to newest, evenly spaced. Only the best and the newest times are written in it; the rest show on touch. */
const CH = { w: 340, h: 190, l: 40, r: 22, t: 26, b: 26 };
const chartX = (i, n) => n === 1 ? (CH.l + CH.w - CH.r) / 2 : CH.l + i * (CH.w - CH.l - CH.r) / (n - 1);
const shortDate = s => new Date(s.at).toLocaleDateString([], { day: 'numeric', month: 'short' });
function holdChart(list, best) {
  const n = list.length, step = [5, 10, 15, 30, 60, 120, 300].find(s => best / s <= 4) || 300, top = Math.ceil(best * 1.02 / step) * step;
  const y = v => CH.h - CH.b - v / top * (CH.h - CH.t - CH.b), pts = list.map((s, i) => [chartX(i, n), y(s.done)]);
  const iBest = list.findIndex(s => s.done === best), edge = i => i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle';
  const label = i => `<text class="val" x="${pts[i][0]}" y="${pts[i][1] - 10}" text-anchor="${edge(i)}">${mmss(list[i].done)}</text>`;
  return `<div class="chart" id="hold-chart"><svg viewBox="0 0 ${CH.w} ${CH.h}" tabindex="0" role="img" aria-label="Your breath holds over time. ${plural(n, 'hold')}, best ${mmss(best)}, newest ${mmss(list[n - 1].done)}.">
    ${upTo(top / step, 1).map(k => `<line class="grid" x1="${CH.l}" x2="${CH.w - 8}" y1="${y(k * step)}" y2="${y(k * step)}"/><text x="${CH.l - 8}" y="${y(k * step) + 4}" text-anchor="end">${mmss(k * step)}</text>`).join('')}
    <line class="cross" y1="${CH.t}" y2="${CH.h - CH.b}" visibility="hidden"/>
    ${n > 1 ? `<polyline points="${pts.map(p => p.join()).join(' ')}"/>` : ''}
    ${pts.map(([a, b], i) => n <= 20 || i === iBest || i === n - 1 ? `<circle cx="${a}" cy="${b}" r="4.5"/>` : '').join('')}<circle class="at" r="6" visibility="hidden"/>
    ${label(iBest)}${n - 1 !== iBest && pts[n - 1][0] - pts[iBest][0] > 44 ? label(n - 1) : ''}
    <text x="${pts[0][0]}" y="${CH.h - 6}" text-anchor="${n > 1 ? 'start' : 'middle'}">${shortDate(list[0])}</text>${n > 1 && shortDate(list[0]) !== shortDate(list[n - 1]) ? `<text x="${pts[n - 1][0]}" y="${CH.h - 6}" text-anchor="end">${shortDate(list[n - 1])}</text>` : ''}
  </svg><p class="tip muted" aria-live="polite">${n > 1 ? 'Touch the line to see each time.' : 'Do another hold to see your line grow.'}</p></div>`;
}
function bindHoldChart(el, list) {
  const box = el.querySelector('#hold-chart'), n = list.length;
  if (!box || n < 2) return;
  const svg = box.querySelector('svg'), cross = svg.querySelector('.cross'), dot = svg.querySelector('.at'), best = Math.max(...list.map(s => s.done));
  const pts = svg.querySelector('polyline').getAttribute('points').split(' ').map(p => p.split(',').map(Number));
  let now = n - 1;
  const show = i => {
    now = Math.min(n - 1, Math.max(0, i));
    const [x, y] = pts[now], s = list[now];
    cross.setAttribute('x1', x); cross.setAttribute('x2', x); dot.setAttribute('cx', x); dot.setAttribute('cy', y);
    cross.setAttribute('visibility', 'visible'); dot.setAttribute('visibility', 'visible');
    box.querySelector('.tip').textContent = `${shortDate(s)}, ${timeOf(s)}: ${mmss(s.done)}${s.done === best ? ', your best' : ''}`;
  };
  const near = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * CH.w; show(Math.round((x - CH.l) / (CH.w - CH.l - CH.r) * (n - 1))); };
  svg.onpointermove = svg.onpointerdown = near;
  svg.onfocus = () => show(now);   /* the marker shows where the focus is */
  svg.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(now + d); } };
}
function helpedList(what) {
  const list = Engine.helped(DB.sessions, what), max = Math.max(1, ...list.map(x => x.by)), one = n => String(Math.round(Math.abs(n) * 10) / 10);
  if (!list.length) return `<p class="empty">Rate your ${what} before and after a session, and it shows here which one helps you most.</p>`;
  const words = x => { const n = one(x.by); return n === '0' ? 'No change' : `${(x.by > 0) === (what === 'energy') ? 'Up' : 'Down'} ${n}`; };
  return `<ol class="card helped">${list.map(x => `<li><div><strong>${esc(x.name)}</strong><span>${words(x)}</span></div><div class="track"><i style="width:${Math.max(0, x.by) / max * 100}%"></i></div><small class="muted">Average of ${plural(x.n, 'session')}</small></li>`).join('')}</ol>`;
}

/* ---------- Between rounds ---------- */
/* Changes b (see newBetween) and calls changed() after every change */
function bindBetween(el, p, b, changed) {
  const start = Engine.fullAtEnd(p);
  /* The steps as shown and saved. The automatic last breath is worked out again each time. */
  const setList = list => { b.list = Engine.fitBetween(p, list).filter(s => !s.auto); };
  const without = i => b.list.filter((_, n) => n !== i);
  const breath = full => ({ type: full ? 'out' : 'in', sec: Engine.BREATH_SEC });
  const holdRow = (s, i) => `<div class="lung-pick" role="group" aria-label="Lungs">${[true, false].map(f => `<button class="lung${s.full === f ? ' on' : ''}" data-full="${i}" data-to="${f ? 1 : ''}" aria-pressed="${s.full === f}"><img src="assets/lungs-${f ? 'full' : 'empty'}.webp" alt="">${f ? 'Full' : 'Empty'}</button>`).join('')}</div>`;
  function draw() {
    const all = Engine.fitBetween(p, b.list), last = b.list.at(-1), room = b.list.length <= Engine.MAX_BETWEEN - 2;
    const holds = b.list.filter(s => s.type === 'hold').length;
    el.innerHTML = `<h2 class="page-title">What to do in between rounds?</h2>
      <div class="gallery two between-pick">${[['rest', 'Breathe normally'], ['hold', 'Breath hold']].map(([k, l]) => `<button class="btn${b.mode === k ? ' active' : ''}" data-mode="${k}" aria-pressed="${b.mode === k}">${l}</button>`).join('')}</div>
      ${b.mode ? '' : '<p class="muted">Nothing chosen: the next round starts right away.</p>'}
      ${b.mode === 'rest' ? `<h3 class="sub">How long is the break?</h3>${wheelHtml(REST_WHEEL)}` : ''}
      ${b.mode === 'hold' ? `<button class="btn wide add-breath" data-add="first"${room ? '' : ' disabled'}>+ Add 1 breath</button>
        <ol class="between-list">${all.map((s, i) => `<li class="card${s.auto ? ' auto' : ''}"><div class="between-row"><span>${s.type === 'hold' ? 'Hold' : LABEL[s.type]}${s.auto ? '<small class="muted">Added so the next round can start</small>' : ''}</span>
          <button class="btn time-btn" data-time="${i}" aria-label="Change the time of step ${i + 1}, ${betweenName(s).toLowerCase()}">${shortSec(s.sec)}</button>
          ${!s.auto && !(s.type === 'hold' && holds === 1) && Engine.fitBetween(p, without(i)).filter(x => !x.auto).length < b.list.length ? `<button class="btn ghost" data-del="${i}" aria-label="Remove step ${i + 1}, ${betweenName(s).toLowerCase()}">✕</button>` : ''}</div>
          ${s.type === 'hold' ? holdRow(s, i) : ''}</li>`).join('')}</ol>
        <div class="between-add"><button class="btn add-breath" data-add="breath"${room ? '' : ' disabled'}>+ Add 1 breath</button>${last.type === 'hold' ? '' : `<button class="btn" data-add="hold"${room ? '' : ' disabled'}>+ Add hold</button>`}${last.type === 'rest' ? '' : `<button class="btn" data-add="rest"${room ? '' : ' disabled'}>+ Breathe normally</button>`}</div>` : ''}
      ${b.mode ? '<button class="btn wide" id="preview-between">Preview the pause</button>' : ''}`;
    if (b.mode) el.querySelector('#preview-between').onclick = () => startBetweenPreview({ ...p, between: betweenSteps(p, b) });
    const on = (attr, f) => el.querySelectorAll(`[data-${attr}]`).forEach(x => x.onclick = () => f(x.dataset[attr], x));
    const update = () => { changed(); draw(); };
    on('mode', k => { b.mode = b.mode === k ? '' : k; if (b.mode === 'hold') setList(b.list); update(); });
    if (b.mode === 'rest') bindWheel(el, b.rest, REST_WHEEL, n => { if (n !== b.rest) { b.rest = n; changed(); } });
    on('add', k => {
      const full = Engine.fullAfter(start, b.list);
      setList(k === 'first' ? [breath(start), breath(!start), ...b.list] : [...b.list, k === 'breath' ? breath(full) : k === 'hold' ? { type: 'hold', sec: 15, full } : { type: 'rest', sec: 20 }]);
      update();
    });
    on('time', async i => {
      const all = Engine.fitBetween(p, b.list), s = all[i], kind = { hold: null, rest: REST_WHEEL }[s.type], n = await askTime(betweenName(s), s.sec, kind === undefined ? Engine.times(s.type) : kind);
      /* The automatic last breath becomes a normal step once its time is chosen */
      if (n && el.isConnected) { setList(all.filter(x => x === s || !x.auto).map(x => x === s ? { type: s.type, sec: n, ...(s.type === 'hold' ? { full: s.full } : {}) } : x)); update(); }
    });
    on('del', i => { setList(without(+i)); update(); });
    /* Changing between full and empty also takes away the breath that led to the hold, if there is one */
    on('full', (i, x) => {
      const n = +i, full = !!x.dataset.to;
      if (b.list[n].full === full) return;
      setList(b.list.map((s, j) => j === n ? { ...s, full } : s).filter((s, j) => !(j === n - 1 && (s.type === 'in' || s.type === 'out'))));
      update();
    });
  }
  draw();
}

/* ---------- Colours ---------- */
function themePage() {
  const now = Theme.get(), preset = Theme.PRESETS.some(p => Theme.same(p.slice(1), now));
  return {
    html: `<div class="gallery themes">${Theme.PRESETS.map((p, i) => { const on = Theme.same(p.slice(1), now); return `<button class="tile-card${on ? ' on' : ''}" data-theme="${i}" aria-pressed="${on}">
        <span class="swatches">${p.slice(1).map(c => `<i style="background:${c}"></i>`).join('')}</span><strong>${p[0]}</strong></button>`; }).join('')}</div>
      <div class="card"><h3 class="sub" style="margin-top:0">Use my own colors${preset ? '' : ' (in use)'}</h3><div class="own">${['Primary', 'Secondary', 'Accent'].map((l, i) => `<label>${l}<input type="color" data-own="${i}" value="${now[i]}"></label>`).join('')}</div>
        <p class="error" id="own-note"></p></div>`,
    bind: el => {
      const note = () => { el.querySelector('#own-note').textContent = Theme.hardToRead() ? 'The accent is hard to read on these colors.' : ''; };
      el.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => { Theme.set(Theme.PRESETS[b.dataset.theme].slice(1)); const y = scrollY; redraw().then(() => scrollTo(0, y)); });
      el.querySelectorAll('[data-own]').forEach(c => {
        c.oninput = () => { const t = Theme.get(); t[c.dataset.own] = c.value; Theme.set(t); note(); };
        c.onchange = () => { const y = scrollY; redraw().then(() => scrollTo(0, y)); };
      });
      note();
    }
  };
}

/* ---------- Relaxation recordings ---------- */
async function relaxGallery(tab, crumbs, title) {
  let list = [], fail = false;
  try { list = await Tracks.all(); } catch (_) { fail = true; }
  return {
    tab, crumbs,
    html: `${title ? `<h2 class="page-title">${title}</h2>` : ''}${fail ? '<p class="error">Recordings cannot be stored in this browser. Private browsing can cause this.</p>' : ''}
      <div class="gallery">${list.map(t => tile(`data-go='${esc(JSON.stringify({ v: 'track', id: t.id, from: tab }))}'`, `<strong>${esc(t.name)}</strong><small>${t.secs ? mmss(t.secs) : 'MP3'}</small>`)).join('')}</div>
      ${list.length || fail ? '' : '<p class="empty">No relaxations yet. Add an MP3 from this device and it will be ready here, even offline.</p>'}
      <label class="btn wide addfile">Add an MP3<input type="file" id="mp3" accept="audio/*,.mp3" multiple></label>`,
    bind: el => el.querySelector('#mp3').onchange = async e => {
      let n = 0;
      for (const f of e.target.files) {
        const secs = await audioLength(f);
        if (!secs) { toast(`“${f.name}” is not a sound file this device can play.`); continue; }
        try { await Tracks.put({ id: newId(), name: f.name.replace(/\.\w+$/, '').replace(/_/g, ' ').slice(0, 60), secs, blob: f, addedAt: Date.now() }); n++; }
        catch (_) { toast('This recording could not be saved. The storage on this device may be full.'); }
      }
      if (n) { toast(n === 1 ? 'Relaxation added.' : `${n} relaxations added.`); redraw(); }
    }
  };
}
const audioLength = f => new Promise(ok => {
  const url = URL.createObjectURL(f), a = new Audio(), end = v => { URL.revokeObjectURL(url); ok(v); };
  a.preload = 'metadata'; a.onloadedmetadata = () => end(isFinite(a.duration) ? a.duration : 1); a.onerror = () => end(0); a.src = url;
});

/* ---------- Copying data to another device ---------- */
const moveData = () => dialog(`<h2>Copy my data to another device</h2>
  <p class="muted">Your breathworks, levels and sessions are kept on this device. Copy them here, then paste them in the app on your other device. MP3s are not included.</p>
  <button class="btn primary wide" id="copy">Copy my data</button>
  <label>Paste data from your other device<textarea id="paste" rows="4" spellcheck="false"></textarea></label><p class="error" id="move-err" role="alert"></p>
  <div class="row"><button class="btn" data-close>Close</button><button class="btn primary" id="add-data">Add pasted data</button></div>`, (m, done) => {
  m.querySelector('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(exportData()); toast('Copied. Paste it in the app on your other device.'); }
    catch (_) { const t = m.querySelector('#paste'); t.value = exportData(); t.select(); m.querySelector('#move-err').textContent = 'Copying was blocked. Copy the selected text below instead.'; }
  };
  m.querySelector('#add-data').onclick = () => {
    try { const n = importData(m.querySelector('#paste').value); done(); toast(n ? `Added ${plural(n, 'item')}.` : 'Everything was already here.'); redraw(); }
    catch (_) { m.querySelector('#move-err').textContent = 'This is not data from the breathwork app. Copy it again on your other device and paste all of it.'; }
  };
});

/* ---------- Installing ---------- */
let installPrompt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installButton = () => $('#install').classList.toggle('hidden', standalone() || window.top !== window || !(installPrompt || isIOS()));
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; installButton(); });
window.addEventListener('appinstalled', () => { installPrompt = null; installButton(); });
$('#install').onclick = async () => {
  if (installPrompt) { const p = installPrompt; installPrompt = null; p.prompt(); await p.userChoice; return installButton(); }
  dialog(`<h2>Install on iPhone or iPad</h2><ol class="steps"><li>Open this page in Safari.</li><li>Tap the <b>Share</b> button.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>
    <div class="row"><button class="btn primary" data-close>Got it</button></div>`);
};

/* ---------- Start-up ---------- */
$$('.tabbar button').forEach(b => b.onclick = () => go({ v: b.dataset.tab }));
if ('serviceWorker' in navigator && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
installButton();
const cut = read(RUNNING, null);
if (cut && cut.id) {
  if (!DB.sessions.some(s => s.id === cut.id)) { DB.sessions.push(cut); save(); toast('Your last session was interrupted. It is saved as incomplete.'); }
  write(RUNNING, null);
}
Sync.start();
render(history.state && VIEWS[history.state.v] ? history.state : { v: 'start' });
