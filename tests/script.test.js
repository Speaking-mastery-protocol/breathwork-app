const test = require('node:test'), assert = require('node:assert/strict'), fake = require('./fake-sheet.js');
const work = (id, name) => ({ key: 'work:' + id, data: { id, name, steps: [{ type: 'in', sec: 4 }, { type: 'out', sec: 4 }] } });
test('only the sync code opens the data', () => {
  const f = fake();
  for (const b of ['x', '{}', 'null', { code: '' }, { code: 'null' }]) assert.equal(f.post(b).ok, false);
  assert.match(f.props.CODE, /^([a-z2-9]{5}-){3}[a-z2-9]{5}$/);
  assert.equal(f.post({ code: f.props.CODE }).ok, true);
});
test('changes, deletes and what is new since last time', () => {
  const f = fake(), code = f.props.CODE;
  let r = f.post({ code, since: 0, changes: [work('a', '=A1'), work('b', 'B'), { key: 'other:x', data: 1 }] }).data;
  assert.equal(r.rows.length, 2);
  const since = r.seq;
  assert.equal(f.post({ code, since }).data.rows.length, 0);
  f.post({ code, since, changes: [work('a', 'A2'), { key: 'work:b', data: null }, { key: 'levels:a', data: [[1, 2]] }] });
  r = f.post({ code, since }).data;
  assert.deepEqual(Object.fromEntries(r.rows.map(x => [x.key, x.data && (x.data.name || x.data)])), { 'work:a': 'A2', 'work:b': null, 'levels:a': [[1, 2]] });
  assert.equal(f.sheets.Breathworks.g.length, 3);
});
test('setup again keeps the code and the data; changing the code locks the old one out', () => {
  const f = fake(), code = f.props.CODE;
  f.post({ code, changes: [work('a', 'A')] }); f.setup();
  assert.equal(f.post({ code, since: 0 }).data.rows.length, 1);
  f.change();
  assert.equal(f.post({ code }).error, 'WRONG_CODE');
});
