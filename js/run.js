/***** A session in progress: countdown, lungs, sound, stopping *****/
let RUN = null;
const lungImgs = ['empty', 'full'].map(n => { const i = new Image(); i.src = `assets/lungs-${n}.webp`; return i; });
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* Draws the lungs: the dim artwork, with the golden artwork over it up to the fill level */
function drawLungs(cv, fill, ms) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, [empty, full] = lungImgs;
  c.clearRect(0, 0, W, H);
  if (empty.complete) c.drawImage(empty, 0, 0, W, H);
  if (fill <= 0 || !full.complete) return;
  if (fill >= 1) return c.drawImage(full, 0, 0, W, H);
  const y = H * (1 - fill), a = calm.matches ? 0 : 7 * Math.min(1, fill * 15, (1 - fill) * 15);
  const surface = () => { for (let x = 0; x <= W; x += 12) c.lineTo(x, y + a * Math.sin(x / 62 + ms / 420) + a * .5 * Math.sin(x / 29 - ms / 310)); };
  c.save();
  c.beginPath(); c.moveTo(0, H); surface(); c.lineTo(W, H); c.closePath(); c.clip();
  c.drawImage(full, 0, 0, W, H);
  c.restore();
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.beginPath(); surface(); c.strokeStyle = 'rgba(255,246,214,.85)'; c.lineWidth = 4; c.stroke();
  c.restore();
}

/* Breath sound: noise shaped into a breath, from the earlier breathwork pages */
let soundOn = read('smpb.sound', true);
function breathSound(run, type, dur) {
  hush(run);
  if (!soundOn || !run.ctx || type === 'hold' || type === 'rest') return;
  const ctx = run.ctx, t = ctx.currentTime;
  if (!run.noise) {
    run.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = run.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  src.buffer = run.noise; src.loop = true;
  filter.type = 'bandpass'; filter.Q.value = .8;
  const [f1, f2] = { out: [1400, 450], top: [900, 1800], in: [500, 1500] }[type];
  filter.frequency.setValueAtTime(f1, t);
  filter.frequency.linearRampToValueAtTime(f2, t + dur);
  const k = { out: .6, top: 1, in: 1.5 }[type], vol = { out: .3, top: .25, in: .35 }[type], curve = new Float32Array(200);
  for (let i = 0; i < 200; i++) curve[i] = vol * Math.sin(Math.PI * Math.pow(i / 199, k));
  gain.gain.setValueCurveAtTime(curve, t, dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t); src.stop(t + dur + .05);
  run.src = src;
}
function hush(run) { try { if (run.src) run.src.stop(); } catch (_) {} run.src = null; }

/* Guidance with eyes closed: a voice from the device says each step, and the phone vibrates at each change */
const SAY = { in: 'Breathe in', top: 'Top off', hold: 'Hold', out: 'Breathe out', rest: 'Breathe normally' };
const BUZZ = { in: [250], top: [70], hold: [70], out: [110, 90, 110], rest: [400] };
const canSpeak = 'speechSynthesis' in window, canBuzz = 'vibrate' in navigator && navigator.maxTouchPoints > 0;
let voiceOn = read('smpb.voice', true), buzzOn = read('smpb.buzz', true), spoken = null;
if (canSpeak) speechSynthesis.getVoices();   /* the list loads in the background */
function say(text) {
  if (!canSpeak || !voiceOn) return;
  const s = speechSynthesis, voices = s.getVoices().filter(v => /^en/i.test(v.lang));
  if (s.speaking || s.pending) s.cancel();
  spoken = new SpeechSynthesisUtterance(text);
  spoken.lang = 'en-US';
  /* A voice on the device starts faster and works offline */
  const v = voices.find(v => v.localService && /US/.test(v.lang)) || voices.find(v => v.localService) || voices[0];
  if (v) { spoken.voice = v; spoken.lang = v.lang; }
  s.speak(spoken);
}
const quiet = () => { if (canSpeak) speechSynthesis.cancel(); };
const buzz = pattern => { if (canBuzz && buzzOn) navigator.vibrate(pattern); };
/* The short hold before a top-off has no words, because "Hold" would run into "Top off" */
function guide(x, next, prev, how, always) {
  buzz(x.dur < 1 ? [40] : BUZZ[x.type]);
  if (x.dur < .8 || x.type === 'hold' && next && next.type === 'top') return;
  /* A cue such as "left nostril" is said while there is time. One that never changes is said in the first two breaths only. */
  const cue = how && x.dur >= 1.6 && (always || x.cycle <= 2) ? how.replace(/"/g, '') : '';
  const words = x.dur < 1.6 && { in: 'In', out: 'Out' }[x.type] || SAY[x.type];
  say(!cue ? words : prev && prev.type === x.type ? cue : x.dur >= 2.5 ? `${words}, ${cue}` : words);
}
const cueOf = (cfg, x) => x && !x.between && cfg.steps[x.step] && cfg.steps[x.step].how || '';
/* Do breaths of the same kind have different cues, such as left and right? */
const cuesVary = steps => ['in', 'hold', 'out'].some(t => new Set(steps.filter(s => s.type === t).map(s => s.how)).size > 1);
const GUIDES = {
  sound: { name: 'Sound', on: () => soundOn, set: v => { soundOn = v; write('smpb.sound', v); if (!v) hush(RUN); } },
  voice: { name: 'Voice', on: () => voiceOn, set: v => { voiceOn = v; write('smpb.voice', v); v ? say('Voice on') : quiet(); } },
  buzz: { name: 'Vibration', on: () => buzzOn, set: v => { buzzOn = v; write('smpb.buzz', v); v ? buzz([120]) : canBuzz && navigator.vibrate(0); } }
};
const guideButtons = () => `<div class="row guides">${Object.keys(GUIDES).filter(k => k === 'voice' ? canSpeak : k !== 'buzz' || canBuzz).map(k => `<button class="btn small" data-guide="${k}"></button>`).join('')}</div>`;
function bindGuides() {
  document.querySelectorAll('#run [data-guide]').forEach(b => {
    const g = GUIDES[b.dataset.guide], show = () => { b.textContent = `${g.name} ${g.on() ? 'on' : 'off'}`; b.setAttribute('aria-pressed', g.on()); b.classList.toggle('active', g.on()); };
    show(); b.onclick = () => { g.set(!g.on()); show(); };
  });
}

let wake = null;
async function keepAwake(on) {
  try {
    if (!on) { if (wake) await wake.release(); wake = null; }
    else if (navigator.wakeLock && !document.hidden) wake = await navigator.wakeLock.request('screen');
  } catch (_) { wake = null; }
}

/* One breath cycle of the animation, to see what a breathwork looks like. It starts at once and is not saved. */
const startPreview = p => startRun({ ...p, retention: 0, cycles: 1, rounds: 1, preview: true });
/* The last breath cycle of round 1, then what was chosen to do between rounds */
const startBetweenPreview = p => startRun({ ...p, retention: 0, cycles: 1, rounds: 2, preview: true, pause: true });
function replayPreview() {
  const r = RUN;
  hush(r);
  Object.assign(r, { phase: 'on', clock: 0, i: -1, last: performance.now() });
  $('#run-replay').classList.remove('primary');
}
function endPreview() {
  RUN.phase = 'ended';
  hush(RUN); say('End of preview'); if ($('#run-how')) setText('#run-how', '');
  const x = RUN.list.at(-1), end = Engine.lungsAt(x, x.dur);
  paintLungs(end.fill, end.size, 0);
  setText('#run-label', 'End of preview'); setText('#run-count', '0'); setText('#run-left', '0:00 left');
  $('#run-bar').style.width = '100%';
  $('#run-replay').classList.add('primary'); $('#run-replay').focus();
}

const LAST_CYCLE = 'Last breath cycle before the pause between round 1 and round 2';

/* A hold that lasts until the person taps. A breath gets the lungs full or empty first. */
const startHold = full => startRun({ kind: 'hold', full, name: 'Breath hold', cycles: 1, rounds: 1, retention: 0, best: Engine.bestHold(DB.sessions, full),
  steps: [{ type: 'in', sec: 4 }, ...(full ? [] : [{ type: 'out', sec: 4 }])] });
const HOLD_LIMIT = 900;
function beginHold(r, now) {
  Object.assign(r, { phase: 'holding', holdAt: now, startedAt: Date.now() });
  hush(r); guide({ type: 'hold', dur: 9 });
  setText('#run-label', 'Hold'); setText('#run-where', 'Tap anywhere when you need to breathe');
  setText('#run-left', r.cfg.best ? 'Personal best ' + mmss(r.cfg.best) : 'Your first time');
  $('#run .run-foot').classList.add('holding');
  $('#run .guides').remove();
  $('#run-stop').className = 'btn primary big'; $('#run-stop').textContent = 'I need to breathe'; $('#run-stop').focus();
  $('#run-stop').onclick = null;
  $('#run').onclick = endHold;
}
function holdFrame(r, now) {
  const t = Math.max(0, now - r.holdAt) / 1000;
  if (t > HOLD_LIMIT) { cancelRun(); return toast('This hold was not saved, because it ran for 15 minutes.'); }
  paintLungs(r.cfg.full ? 1 : 0, r.cfg.full && !calm.matches ? 1 + .02 * (1 - Math.cos(2 * Math.PI * t / 1.5)) : 1, now);
  setText('#run-count', mmss(Math.floor(t)));
  if (r.cfg.best && t >= r.cfg.best + 1) setText('#run-left', 'New personal best');
}
function endHold() {
  const r = RUN, sec = Math.floor((performance.now() - r.holdAt) / 1000);
  if (!r || r.phase !== 'holding' || sec < 1) return;
  const s = { id: newId(), kind: 'hold', full: r.cfg.full, name: r.cfg.name, at: r.startedAt, status: 'Complete', done: sec, total: sec };
  DB.sessions.push(s); save();
  leaveRun(); buzz(BUZZ.in); say(SAY[r.cfg.full ? 'out' : 'in']);
  go({ v: 'done', sid: s.id, best: r.cfg.best }, true);
}
const cancelRun = () => { leaveRun(); history.back(); };

/* cfg: a breathwork {id, name, level, steps, retention, cycles, rounds, img} a relaxation {kind:'relax', id, name, blob},
   or a breath hold (see startHold). check: the rating given before it, {what, before} */
function startRun(cfg) {
  const relax = cfg.kind === 'relax', hold = cfg.kind === 'hold', { preview } = cfg;
  RUN = { cfg, relax, hold, preview, phase: preview ? 'on' : 'countdown', clock: 0, last: performance.now(), paused: false, i: -1, cycles: 0 };
  if (relax) {
    RUN.url = URL.createObjectURL(cfg.blob);
    RUN.audio = new Audio(RUN.url);
    RUN.audio.onended = () => finishRun(true);
    RUN.audio.onerror = () => { if (RUN && RUN.relax) { leaveRun(); history.back(); toast('This file could not be played.'); } };
    /* The tap allows sound now, so it can start by itself after the countdown */
    const a = RUN.audio; a.muted = true;
    a.play().then(() => { if (RUN && RUN.phase === 'countdown') { a.pause(); a.currentTime = 0; } a.muted = false; }).catch(() => { a.muted = false; });
  } else {
    RUN.list = cfg.pause ? Engine.betweenPreview(cfg) : Engine.timeline(cfg);
    RUN.total = RUN.list.at(-1).start + RUN.list.at(-1).dur;
    try { RUN.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {}
  }
  history.pushState({ v: 'run' }, '');
  const first = cfg.pause ? LAST_CYCLE : preview ? 'Preview, 1 breath cycle' : relax ? '' : `First: ${LABEL[cfg.steps[0].type].toLowerCase()} for ${secText(cfg.steps[0].sec)}`;
  $('#run').innerHTML = `
    <div class="run-head"><p class="run-name">${esc(cfg.name)}</p><p class="muted" id="run-where">${first}</p></div>
    <div class="lungs-box"><div class="halo" id="halo"></div>${relax ? '<img class="run-logo" src="assets/logo.webp" alt="">' : '<canvas id="lungs" width="720" height="722" role="img" aria-label="Lungs"></canvas>'}</div>
    <p class="run-label" id="run-label" aria-live="polite">${preview ? '' : 'Get ready'}</p>
    ${!relax && cfg.steps.some(s => s.how) ? '<p class="run-how" id="run-how"></p>' : ''}
    <div class="timer" id="run-count">${preview ? '' : 10}</div>
    <div class="run-foot"><div class="bar"><div class="fill" id="run-bar"></div></div><p class="muted" id="run-left">${relax ? '' : hold ? 'Breathe normally until the countdown ends' : 'Total ' + mmss(RUN.total)}</p>
    ${relax ? '' : guideButtons()}
    <div class="row">${relax ? '<button class="btn" id="run-pause" disabled>Pause</button>' : ''}
      ${preview ? '<button class="btn" id="run-replay">Replay</button><button class="btn" id="run-stop">Exit</button>' : `<button class="btn danger" id="run-stop">${hold ? 'Cancel' : 'Stop'}</button>`}</div></div>`;
  $('#run').classList.remove('hidden');
  document.body.classList.add('in-session');
  $('#run-stop').onclick = askStop;
  if (preview) $('#run-replay').onclick = replayPreview;
  if (relax) $('#run-pause').onclick = () => pauseRun(!RUN.paused);
  else {
    bindGuides();
    if (!preview) say('Get ready');   /* said on the tap, which also allows the voice to speak later */
    paintLungs(cfg.steps[0].type === 'out' ? 1 : 0, 1, 0);
  }
  keepAwake(true);
  RUN.raf = requestAnimationFrame(frame);
}

function paintLungs(fill, size, ms) {
  const cv = $('#lungs');
  drawLungs(cv, fill, ms);
  cv.style.transform = `scale(${size})`;
  cv.dataset.fill = fill.toFixed(3); cv.dataset.size = size.toFixed(3);
  $('#halo').style.opacity = (.12 + fill * .6).toFixed(3);
  $('#halo').style.transform = `scale(${size})`;
}
const setText = (sel, t) => { const e = $(sel); if (e.textContent !== t) e.textContent = t; };

function frame(now) {
  const r = RUN;
  if (!r) return;
  r.raf = requestAnimationFrame(frame);
  const dt = (now - r.last) / 1000; r.last = now;
  if (r.paused || r.phase === 'ended') return;
  if (r.phase === 'holding') return holdFrame(r, now);
  if (r.phase === 'countdown') {
    r.clock += Math.min(1, Math.max(0, dt));
    if (r.clock < 10) return setText('#run-count', String(Math.ceil(10 - r.clock)));
    r.phase = 'on'; r.clock = 0; r.startedAt = Date.now();
    if (r.relax) {
      $('#run-pause').disabled = false; setText('#run-label', 'Relax');
      r.audio.play().catch(() => { r.paused = true; setText('#run-pause', 'Play'); });
    }
  } else if (!r.relax) r.clock += Math.min(1, Math.max(0, dt));

  if (r.relax) {
    const a = r.audio, left = isFinite(a.duration) ? a.duration - a.currentTime : 0;
    r.clock = a.currentTime; r.total = isFinite(a.duration) ? a.duration : r.cfg.secs || 0;
    setText('#run-count', mmss(Math.ceil(left)));
    $('#run-bar').style.width = (r.total ? r.clock / r.total * 100 : 0) + '%';
    $('#halo').style.opacity = .4 + (calm.matches ? 0 : .2 * Math.sin(now / 2000));
  } else {
    let i = Math.max(0, r.i);
    while (i < r.list.length && r.clock >= r.list[i].start + r.list[i].dur - 1e-9) i++;
    if (i >= r.list.length) return r.hold ? beginHold(r, now) : r.preview ? endPreview() : finishRun(true);
    const x = r.list[i], at = Math.max(0, r.clock - x.start);
    if (i !== r.i) {
      r.i = i;
      r.cycles = (x.round - 1) * r.cfg.cycles + (x.retention || x.between ? r.cfg.cycles : x.cycle - 1);
      setText('#run-label', x.retention ? 'Breath retention' : LABEL[x.type]);
      if (r.hold) setText('#run-where', `Then hold with ${r.cfg.full ? 'full' : 'empty'} lungs`);
      else if (x.between) setText('#run-where', `Between round ${x.round} and round ${x.round + 1}`);
      else if (r.cfg.pause) setText('#run-where', LAST_CYCLE);
      else if (!r.preview) setText('#run-where', (r.cfg.rounds > 1 ? `Round ${x.round} of ${r.cfg.rounds}, ` : '') +
        (x.retention ? 'lungs empty' : `${r.cfg.rounds > 1 ? 'breath' : 'Breath'} ${x.cycle} of ${r.cfg.cycles}`));
      breathSound(r, x.type, Math.max(.1, x.dur - at));
      if ($('#run-how')) setText('#run-how', cueOf(r.cfg, x));
      guide(x, r.list[i + 1], r.list[i - 1], cueOf(r.cfg, x), r.vary ??= cuesVary(r.cfg.steps));
    }
    const L = Engine.lungsAt(x, at);
    paintLungs(L.fill, L.size, now);
    const left = Math.max(1, Math.ceil(x.dur - at - .001));
    setText('#run-count', x.dur > 60 ? mmss(left) : String(left));
    $('#run-bar').style.width = r.clock / r.total * 100 + '%';
    setText('#run-left', mmss(Math.ceil(r.total - r.clock)) + ' left');
  }
  /* If the phone closes the app, this is saved as an incomplete session the next time it opens */
  if (!r.preview && !r.hold && now - (r.savedAt || 0) > 2000) { r.savedAt = now; write(RUNNING, record('Incomplete')); }
}

function pauseRun(on) {
  const r = RUN;
  if (!r) return;
  r.paused = on; r.last = performance.now();
  if (r.relax) {
    if (r.phase === 'on') on ? r.audio.pause() : r.audio.play().catch(() => {});
    setText('#run-pause', on ? 'Play' : 'Pause');
  } else if (r.ctx) on ? r.ctx.suspend() : r.ctx.resume();
}

function record(status) {
  const { cfg, relax } = RUN;
  return {
    id: RUN.id ||= newId(), kind: relax ? 'relax' : 'breath', workId: cfg.id, name: cfg.name, at: RUN.startedAt, status,
    done: Math.round(RUN.clock), total: Math.round(RUN.total || 0), ...(cfg.check ? { check: cfg.check } : {}),
    ...(relax ? {} : { level: cfg.level || 0, img: cfg.img || '', steps: cfg.steps, retention: cfg.retention, cycles: cfg.cycles, rounds: cfg.rounds, ...(cfg.between && cfg.between.length ? { between: cfg.between } : {}), cyclesDone: RUN.cycles })
  };
}

async function askStop() {
  if (!RUN || RUN.asking) return;
  if (RUN.preview || RUN.hold || RUN.phase === 'countdown') return cancelRun();
  const r = RUN, was = r.paused;
  r.asking = true; pauseRun(true);
  const stop = await confirmBox('Stop this session?', 'It will be saved as incomplete in your activity.', 'Stop and save', 'Keep going');
  r.asking = false;
  if (RUN !== r) return;
  if (stop) finishRun(false); else if (!was) pauseRun(false);
}

function finishRun(complete) {
  if (!RUN) return;
  if (complete) { RUN.clock = RUN.total || RUN.clock; if (!RUN.relax) RUN.cycles = RUN.cfg.cycles * RUN.cfg.rounds; }
  const s = record(complete ? 'Complete' : 'Incomplete');
  DB.sessions.push(s); save(); write(RUNNING, null);
  const spoke = !RUN.relax;
  leaveRun();
  if (complete && spoke) { buzz([250, 150, 250]); say('Session complete'); }
  go({ v: 'done', sid: s.id }, true);
}
function leaveRun() {
  const r = RUN;
  RUN = null;
  if (!r) return;
  cancelAnimationFrame(r.raf); hush(r); quiet(); $('#run').onclick = null;
  if (r.ctx) r.ctx.close().catch(() => {});
  if (r.audio) { r.audio.onerror = r.audio.onended = null; r.audio.pause(); r.audio.removeAttribute('src'); URL.revokeObjectURL(r.url); }
  write(RUNNING, null); keepAwake(false);
  $('#run').classList.add('hidden'); $('#run').innerHTML = '';
  document.body.classList.remove('in-session');
}

/* Leaving the app pauses a breathwork, so no breaths are missed. A relaxation keeps playing. */
document.addEventListener('visibilitychange', async () => {
  if (!RUN) return;
  if (RUN.hold) { if (document.hidden) { cancelRun(); toast('The breath hold stopped because you left the app.'); } return; }
  if (RUN.preview) pauseRun(document.hidden);
  if (!document.hidden) return keepAwake(true);
  if (RUN.preview || RUN.relax || RUN.phase !== 'on' || RUN.asking) return;
  const r = RUN;
  write(RUNNING, record('Incomplete'));
  r.asking = true; pauseRun(true);
  const stop = await confirmBox('Session paused', 'You left the app during your session.', 'Stop and save', 'Continue');
  r.asking = false;
  if (RUN !== r) return;
  stop ? finishRun(false) : pauseRun(false);
});
