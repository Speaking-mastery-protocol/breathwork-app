const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../js/engine.js');
const S = (...a) => a.map(([type, sec]) => ({ type, sec }));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const relaxation = { steps: S(['in', 5], ['hold', 1], ['top', 1], ['hold', 2], ['out', 5]), cycles: 2, rounds: 1 };

test('breathing in fills from 0% to 100%, evenly', () => {
  const x = E.timeline(relaxation)[0];
  near(E.lungsAt(x, 0).fill, 0); near(E.lungsAt(x, 2.5).fill, .5); near(E.lungsAt(x, 5).fill, 1); near(E.lungsAt(x, 5).size, 1);
});
test('a top-off grows gradually to 130%', () => {
  const x = E.timeline(relaxation)[2];
  near(E.lungsAt(x, 0).size, 1); near(E.lungsAt(x, .5).size, 1.15); near(E.lungsAt(x, 1).size, 1.3); near(E.lungsAt(x, .5).fill, 1);
});
test('breathing out empties from 100% to 0% and is back to normal size after 1 second', () => {
  const x = E.timeline(relaxation)[4];
  near(E.lungsAt(x, 0).fill, 1); near(E.lungsAt(x, 0).size, 1.3); near(E.lungsAt(x, .5).size, 1.15); near(E.lungsAt(x, 1).size, 1);
  near(E.lungsAt(x, 1).fill, .8); near(E.lungsAt(x, 5).fill, 0);
});
test('holding air pulses slightly and ends at rest; empty lungs stay still', () => {
  const t = E.timeline(relaxation), x = t[1];
  near(E.lungsAt(x, 0).size, 1); assert.ok(E.lungsAt(x, .5).size > 1.02); near(E.lungsAt(x, 1).size, 1);
  const empty = E.timeline({ steps: S(['in', 3], ['out', 3], ['hold', 5]), cycles: 1, rounds: 1 })[2];
  near(E.lungsAt(empty, 1).size, 1); near(E.lungsAt(empty, 1).fill, 0);
});
test('no phase ever starts where the one before did not end', () => {
  const doc = { steps: S(['out', 2], ['hold', 3], ['in', 4], ['hold', 4], ['out', 4], ['hold', 3]), cycles: 20, rounds: 3, retention: 30 };
  for (const p of [relaxation, doc, { steps: S(['in', 2], ['out', 2], ['in', 2], ['top', 1]), cycles: 3, rounds: 2 }]) {
    const t = E.timeline(p);
    t.slice(1).forEach((x, i) => {
      const a = E.lungsAt(t[i], t[i].dur), b = E.lungsAt(x, 0);
      near(a.fill, b.fill); near(a.size, b.size);
    });
    near(t.at(-1).start + t.at(-1).dur, E.totalSec(p));
  }
  assert.equal(E.totalSec(doc), (20 * 20 + 30) * 3);
});
test('a session set by time has whole breath cycles', () => {
  assert.deepEqual([1, 14, 20, 22, 300].map(s => E.cyclesFor(relaxation, s)), [1, 1, 1, 2, 21]);
});
test('choices for the next step follow the document', () => {
  const n = (...a) => E.nextTypes(S(...a)).join();
  assert.equal(n(), 'in,out');
  assert.equal(n(['in', 4]), 'hold,top,out');
  assert.equal(n(['in', 4], ['top', 1]), 'hold,out');
  assert.equal(n(['in', 4], ['hold', .5]), 'out', 'a top-off comes only right after a breath in');
  assert.equal(n(['in', 4], ['top', 1], ['hold', 1]), 'out');
  assert.equal(n(['out', 4]), 'hold,in');
  assert.equal(n(['out', 2], ['hold', 3]), 'in,out');
  assert.deepEqual(E.times('top'), [.5, 1]);
  const s = S(['in', 4], ['hold', 1], ['top', 1], ['hold', 9], ['out', 4]);
  assert.deepEqual([1, 2, 3].map(i => E.timesAt(s, i)), [[.5, 1], [.5, 1], null]);
  assert.deepEqual([E.times('out')[0], E.times('in')[2], E.times('out').at(-1), E.times('out').length], [.5, 1.5, 10, 20]);
  assert.deepEqual([[0, 0], [0, 7.5], [0, 45], [1, 30], [3, 0], [3, 20]].map(a => E.holdSec(...a)), [.5, 7.5, 45, 90, 180, 180]);
});

test('between rounds: breaths that a hold needs are added, and the lungs never jump', () => {
  const p = { steps: S(['in', 4], ['out', 4]), cycles: 2, rounds: 3 }, H = (sec, full) => ({ type: 'hold', sec, full });
  const line = l => l.map(s => s.type + s.sec + (s.auto ? '*' : '')).join(' ');
  assert.equal(line(E.fitBetween(p, [H(15, true)])), 'in3 hold15 out3*');
  assert.equal(line(E.fitBetween(p, [H(15, false)])), 'hold15');
  assert.equal(line(E.fitBetween(p, [])), '');
  assert.equal(line(E.fitBetween(p, S(['out', 2]).concat(H(5, true)))), 'in3 hold5 out3*');
  /* The example from the request */
  const list = [...S(['in', 3]), H(15, true), ...S(['out', 3]), H(60, false), ...S(['in', 3]), H(15, true), ...S(['rest', 20])];
  assert.deepEqual(E.fitBetween(p, list), list);
  const top = { steps: S(['out', 2], ['in', 4], ['hold', 1], ['top', 1]), cycles: 2, rounds: 2 };
  for (const [q, l] of [[p, list], [p, [H(9, true)]], [p, [H(9, false)]], [p, S(['rest', 1])], [p, S(['rest', 7], ['in', 3], ['rest', 30])], [top, list], [top, [H(5, false)]], [top, S(['rest', 9])]]) {
    const s = { ...q, between: E.fitBetween(q, l) }, t = E.timeline(s);
    t.slice(1).forEach((x, i) => { const a = E.lungsAt(t[i], t[i].dur), b = E.lungsAt(x, 0); near(a.fill, b.fill); near(a.size, b.size); });
    t.forEach(x => { for (let k = 0; k <= 20; k++) { const f = E.lungsAt(x, x.dur * k / 20).fill; assert.ok(f >= -1e-9 && f <= 1 + 1e-9); } });
    near(t.at(-1).start + t.at(-1).dur, E.totalSec(s));
    assert.equal(t.filter(x => x.between).length, s.between.length * (s.rounds - 1));
    /* The preview: one breath cycle, then the break, without jumps and without anything of round 2 */
    const v = E.betweenPreview(s);
    assert.deepEqual(v.map(x => x.type), [...q.steps, ...s.between].map(x => x.type));
    v.slice(1).forEach((x, i) => { const a = E.lungsAt(v[i], v[i].dur), b = E.lungsAt(x, 0); near(a.fill, b.fill); near(a.size, b.size); near(x.start, v[i].start + v[i].dur); });
  }
});

test('breath holds keep full and empty apart, and check-ins rank what helps most', () => {
  const h = (at, full, done) => ({ kind: 'hold', at, full, done });
  const s = [h(3, true, 40), h(1, true, 62), h(2, false, 20), { at: 4, name: 'Other', done: 300 }];
  assert.deepEqual(E.holdsOf(s, true).map(x => x.done), [62, 40]);
  assert.deepEqual([E.bestHold(s, true), E.bestHold(s, false), E.bestHold([], true)], [62, 20, 0]);
  const c = (workId, name, what, before, after, at = 1) => ({ workId, name, at, check: { what, before, after } });
  const l = [c('a', 'Old', 'stress', 8, 4), c('a', 'New', 'stress', 6, 5, 2), c('b', 'B', 'stress', 5, 7), c('b', 'B', 'energy', 3, 9), c('b', 'B', 'stress', 9)];
  assert.deepEqual(E.helped(l, 'stress'), [{ name: 'New', n: 2, by: 2.5 }, { name: 'B', n: 1, by: -2 }]);
  assert.deepEqual(E.helped(l, 'energy'), [{ name: 'B', n: 1, by: 6 }]);
});
