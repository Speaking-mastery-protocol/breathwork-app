/***** Breathing rules and timing. No screens here, so it can be tested on its own (tests/engine.test.js).
A step is {type, sec}. Types: in (breathe in), top (top-off breath), hold, out (breathe out). *****/
(function (root) {
  const EXPAND = 1.3;        /* a top-off breath makes the lungs 30% larger */
  const SHRINK_SEC = 1;      /* breathing out brings them back to normal size within 1 second */
  const MAX_STEPS = 12;
  const SIPS = [0.5, 1];     /* seconds for a top-off breath, and for the short hold that comes before it */

  /* What the lungs hold after these steps: empty, full, or topped (full plus a top-off) */
  function lungsAfter(steps) {
    return steps.reduce((s, x) => ({ in: s === 'topped' ? s : 'full', top: 'topped', out: 'empty' })[x.type] || s,
      steps[0] && steps[0].type === 'out' ? 'full' : 'empty');
  }

  /* The hold that belongs to a top-off breath: the short pause between the breath in and the top-off */
  const isPreTop = (steps, i) => !!steps[i + 1] && steps[i].type === 'hold' && steps[i + 1].type === 'top';

  /* Which steps may come next when building a breathwork */
  function nextTypes(steps) {
    if (!steps.length) return ['in', 'out'];
    if (steps.length >= MAX_STEPS) return [];
    const last = steps[steps.length - 1].type, lungs = lungsAfter(steps);
    /* A top-off is only possible right after a breath in. Choosing it adds its own short hold first, so it takes two steps. */
    if (last === 'in') return steps.length <= MAX_STEPS - 2 ? ['hold', 'top', 'out'] : ['hold', 'out'];
    if (last === 'top') return ['hold', 'out'];
    if (last === 'out') return ['hold', 'in'];
    return lungs === 'topped' ? ['out'] : lungs === 'full' ? ['out'] : ['in', 'out'];
  }
  const canFinish = steps => steps.some(s => s.type === 'in') && steps.some(s => s.type === 'out');
  const BREATHS = Array.from({ length: 20 }, (_, i) => (i + 1) / 2);   /* 0.5 to 10 seconds, in half seconds */
  const times = type => type === 'top' ? SIPS : BREATHS;
  /* The times step i of a breathwork may have, or null when it is set on the wheel */
  const timesAt = (steps, i) => !steps[i] ? null : isPreTop(steps, i) ? SIPS : steps[i].type === 'hold' ? null : times(steps[i].type);
  /* Holds are set on a minutes and seconds wheel, from half a second to 3 minutes, in half seconds */
  const HOLD_MAX = 180;
  const isHold = type => type === 'hold' || type === 'retention';
  const holdSec = (min, sec) => Math.min(HOLD_MAX, Math.max(0.5, min * 60 + sec));

  /* Between two rounds: a list of in, out, hold ({full: true or false}) and rest (breathe normally).
     The lungs can only be held full after a breath in and empty after a breath out, so `fitBetween` adds a breath that
     is missing and drops one that is not possible. The last one may be marked `auto`: it gets the lungs ready for the
     next round. After breathing normally the lungs count as empty. */
  const BREATH_SEC = 3, MAX_BETWEEN = 20;
  const fullAfter = (full, list) => list.reduce((f, s) => ({ in: true, out: false, rest: false })[s.type] ?? f, full);
  const fullAtEnd = p => lungsAfter(p.steps) !== 'empty';
  function fitBetween(p, list) {
    let full = fullAtEnd(p);
    const out = [], breath = extra => { out.push({ type: full ? 'out' : 'in', sec: BREATH_SEC, ...extra }); full = !full; };
    list.forEach(s => {
      if (s.type === 'in' || s.type === 'out') { if ((s.type === 'in') === full) return; full = !full; }
      if (s.type === 'hold' && s.full !== full) breath();
      if (s.type === 'rest') full = false;
      out.push(s);
    });
    if (out.length && out.at(-1).type !== 'rest' && full !== (p.steps[0].type === 'out')) breath({ auto: true });
    return out;
  }

  const cycleSec = p => p.steps.reduce((n, s) => n + s.sec, 0);
  const totalSec = p => (cycleSec(p) * p.cycles + (p.retention || 0)) * p.rounds + (p.between || []).reduce((n, s) => n + s.sec, 0) * (p.rounds - 1);

  /* A round of about `sec` seconds, in whole breath cycles, so a session never stops in the middle of a breath */
  const cyclesFor = (p, sec) => Math.max(1, Math.round(sec / cycleSec(p)));

  /* Every phase of a whole session, with where the lungs start and end.
     Two breaths in the same direction with no opposite breath between them (for example a cycle that ends with
     "breathe out, hold" and begins with "breathe out") share one filling or emptying, so the lungs never jump. */
  function timeline(p) {
    const list = [];
    for (let round = 1; round <= p.rounds; round++) {
      for (let cycle = 1; cycle <= p.cycles; cycle++)
        p.steps.forEach((s, step) => list.push({ type: s.type, dur: s.sec, round, cycle, step }));
      if (p.retention) list.push({ type: 'hold', retention: true, dur: p.retention, round, cycle: p.cycles, step: p.steps.length });
      if (round < p.rounds) (p.between || []).forEach(s => list.push({ type: s.type, between: true, dur: s.sec, round, cycle: p.cycles, step: -1 }));
    }
    /* how much of its shared breath each in/out covers */
    let group = null;
    const groups = [];
    list.forEach(x => {
      if (x.type === 'rest') group = null;
      if (x.type !== 'in' && x.type !== 'out') return;
      if (!group || group.type !== x.type) groups.push(group = { type: x.type, sum: 0, items: [] });
      group.sum += x.dur; group.items.push(x);
    });
    groups.forEach(g => {
      let done = 0;
      g.items.forEach(x => {
        const a = done / g.sum, b = (done += x.dur) / g.sum;
        x.from = g.type === 'in' ? a : 1 - a;
        x.to = g.type === 'in' ? b : 1 - b;
      });
    });
    let fill = list[0].type === 'out' ? 1 : 0, size = 1, t = 0;
    list.forEach((x, i) => {
      if (x.type === 'rest') { x.from = fill; x.to = list[i + 1].type === 'out' ? 1 : 0; }
      if (x.from === undefined) x.from = x.to = fill;
      fill = x.to;
      x.sizeFrom = size;
      if (x.type === 'top') size = EXPAND;
      if (x.type === 'out' || x.type === 'rest') size = 1;
      x.sizeTo = size;
      x.start = t; t += x.dur;
    });
    return list;
  }

  /* The last breath cycle of round 1 and what comes after it, up to the start of round 2. The breath retention is left out. */
  const betweenPreview = p => timeline({ ...p, retention: 0, cycles: 1, rounds: 2 }).filter(x => x.round === 1);

  /* The lungs at `sec` seconds into a phase: fill 0..1 and size (1 = normal) */
  function lungsAt(x, sec) {
    const k = Math.min(1, Math.max(0, sec / x.dur));
    let fill = x.from + (x.to - x.from) * k;
    if (x.type === 'rest') {
      /* Quiet breaths of about 5 seconds, half as deep, starting and ending where the lungs need to be */
      const calmSec = Math.min(2, x.dur / 3), breaths = Math.max(1, Math.round(x.dur / 5));
      fill = Math.min(1, x.from * Math.max(0, 1 - sec / calmSec) + x.to * Math.max(0, 1 - (x.dur - sec) / calmSec) + .25 * (1 - Math.cos(2 * Math.PI * breaths * k)));
    }
    let size = x.sizeFrom;
    if (x.type === 'top') size += (x.sizeTo - x.sizeFrom) * k;
    if (x.type === 'out' || x.type === 'rest') size += (x.sizeTo - x.sizeFrom) * Math.min(1, sec / Math.min(SHRINK_SEC, x.dur));
    /* Holding air: a slight pulse that starts and ends at rest. Empty lungs stay still. */
    if (x.type === 'hold' && x.from > 0) {
      const beats = Math.max(1, Math.round(x.dur / 1.5));
      size *= 1 + 0.02 * (1 - Math.cos(2 * Math.PI * beats * k));
    }
    return { fill, size };
  }

  /* Breath holds: the ones done with full or with empty lungs, oldest first, and the longest */
  const holdsOf = (sessions, full) => sessions.filter(s => s.kind === 'hold' && !!s.full === full).sort((a, b) => a.at - b.at);
  const bestHold = (sessions, full) => holdsOf(sessions, full).reduce((n, s) => Math.max(n, s.done), 0);

  /* How much each session type helped, from the check-ins: less stress or more energy, on average. Most helpful first. */
  const better = c => c.what === 'stress' ? c.before - c.after : c.after - c.before;
  function helped(sessions, what) {
    const by = {};
    sessions.filter(s => s.check && s.check.what === what && s.check.after).forEach(s => {
      const g = by[s.workId || s.name] ||= { at: 0, sum: 0, n: 0 };
      g.sum += better(s.check); g.n++;
      if (s.at >= g.at) { g.at = s.at; g.name = s.name; }
    });
    return Object.values(by).map(g => ({ name: g.name, n: g.n, by: g.sum / g.n })).sort((a, b) => b.by - a.by || b.n - a.n);
  }

  const api = { holdsOf, bestHold, helped, EXPAND, MAX_STEPS, lungsAfter, nextTypes, isPreTop, canFinish, SIPS, times, timesAt, HOLD_MAX, isHold, holdSec, BREATH_SEC, MAX_BETWEEN, fullAfter, fullAtEnd, fitBetween, cyclesFor, cycleSec, totalSec, timeline, betweenPreview, lungsAt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
