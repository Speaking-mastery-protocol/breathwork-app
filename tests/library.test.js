const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../js/engine.js'), L = require('../js/library.js');
const min = w => E.totalSec(w) / 60;

test('more than 200 breathworks, every type filled, no name or id twice', () => {
  assert.ok(L.works.length >= 200, L.works.length + ' works');
  L.types.forEach(t => assert.ok(L.works.filter(w => w.type === t.id).length >= 10, t.name));
  const twice = k => L.works.map(w => w[k]).filter((x, i, a) => a.indexOf(x) !== i);
  assert.deepEqual([twice('id'), twice('name'), twice('about')], [[], [], []]);
});
test('every one can be done: a breath in and out, allowed times, lungs that never jump', () => {
  const bad = [];
  L.works.forEach(w => {
    const say = t => bad.push(`${w.name}: ${t}`);
    if (!E.canFinish(w.steps)) say('needs a breath in and a breath out');
    let full = w.steps[0].type === 'out';
    w.steps.forEach((s, i) => {
      if (s.type === 'in' || s.type === 'out') { if (s.sec < .5 || s.sec > 10) say('breath of ' + s.sec); }
      if (s.type === 'top' && (!E.SIPS.includes(s.sec) || !full)) say('top-off');
      if (s.how && s.how.length > 30) say('long cue ' + s.how);
      if (s.type === 'in') full = true; if (s.type === 'out') full = false;
    });
    if (w.between && E.fitBetween(w, w.between).filter(s => !s.auto).length !== w.between.length) say('steps between rounds do not fit');
    if (w.between && w.rounds < 2) say('nothing to be between');
    const t = E.timeline({ ...w, between: w.between ? E.fitBetween(w, w.between) : [] });
    t.slice(1).forEach((x, i) => { const a = E.lungsAt(t[i], t[i].dur), b = E.lungsAt(x, 0); if (Math.abs(a.fill - b.fill) + Math.abs(a.size - b.size) > 1e-9) say('jump'); });
    if (![1, 2, 3].includes(w.grade)) say('level');
    const m = min(w);
    if (w.type === 'quick' ? m < .8 || m > 2.1 : m < 2 || m > 10) say(`takes ${m.toFixed(1)} min`);
  });
  assert.deepEqual(bad, []);
});
test('safe limits', () => {
  const bad = [];
  L.works.forEach(w => {
    const say = t => bad.push(`${w.name}: ${t}`), all = [...w.steps, ...(w.between || [])], holds = all.filter(s => s.type === 'hold').map(s => s.sec).concat(w.retention);
    const breaths = w.steps.filter((s, i) => s.type === 'in' && (w.steps[i - 1] || w.steps.at(-1)).type !== 'in').length, perMin = breaths * 60 / E.cycleSec(w);
    if (Math.max(...holds) > (w.type === 'hold' ? 60 : 30)) say('hold too long');
    if (Math.max(...holds) >= 20 && w.grade < 2) say('a long hold is not easy');
    if (perMin >= 20 && (w.grade < 2 || w.cycles * E.cycleSec(w) > 110) && !/steps/.test(w.steps[0].how) && !w.steps.some(s => s.sec >= 4)) say('fast for too long, or marked easy');
    if (['sleep', 'relax', 'calm'].includes(w.type) && (perMin > 12 || Math.max(...holds) > 7)) say('not calm');
  });
  assert.deepEqual(bad, []);
});
test('no two are the same pattern at another speed', () => {
  const seen = {}, same = [];
  L.works.forEach(w => {
    const r = n => +(n / w.steps[0].sec).toFixed(2);
    const k = JSON.stringify([w.steps.map(s => [s.type, r(s.sec), s.how || '']), w.retention ? 1 : 0, (w.between || []).map(s => s.type + s.full)]);
    if (seen[k]) same.push(`${w.name} = ${seen[k]}`); else seen[k] = w.name;
  });
  assert.deepEqual(same, []);
});
