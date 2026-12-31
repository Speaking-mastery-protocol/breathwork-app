/***** Breathwork app: keeps your phone and laptop in sync through this Google Sheet.
 * @OnlyCurrentDoc
 *
 * Setup (once):
 *   1. Run `setup` in the editor and allow access. It adds the tabs and a "Start here" tab with your connect link.
 *   2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *   3. Put the web app address in js/config.js of the app.
 * The sync code is made by `setup` and kept in this Sheet only, never in this file.
 *****/
const APP_URL = 'https://speaking-mastery-protocol.github.io/breathwork-app/';
const BASE = ['Key', 'Seq', 'Updated', 'Deleted'];
/* One tab per kind of record. The readable columns are for you; the app reads only Data. */
const TABS = {
  work: { name: 'Breathworks', cols: ['Name', 'Steps'], show: d => [d.name, steps(d)] },
  levels: { name: 'Levels', cols: ['Breathwork', 'Levels'], show: (d, id) => [id, d.map((l, i) => 'Level ' + (i + 2) + ': ' + l.join(' / ')).join('; ')] },
  session: { name: 'Sessions', cols: ['Date', 'Name', 'Status', 'Minutes'], show: d => [Utilities.formatDate(new Date(d.at), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'), d.name, d.status, String(Math.round(d.done / 6) / 10)] }
};
const MAX_CHANGES = 2000, MAX_DATA = 45000;   /* a Sheet cell holds 50,000 characters */

const steps = d => (d.steps || []).map(s => s.type + ' ' + s.sec + 's').join(', ');
const props = () => PropertiesService.getScriptProperties();
const book = () => SpreadsheetApp.getActiveSpreadsheet();

/* Run this once. Running it again changes nothing that is already there. */
function setup() {
  Object.keys(TABS).forEach(k => {
    const t = TABS[k];
    if (book().getSheetByName(t.name)) return;
    const sh = book().insertSheet(t.name), h = BASE.concat(t.cols, 'Data');
    sh.getRange(1, 1, 1, h.length).setValues([h]);
    sh.setFrozenRows(1);
  });
  if (!props().getProperty('CODE')) props().setProperty('CODE', newCode());
  startHere();
}
/* Run this if someone else has seen your sync code. Every device must then connect again. */
function changeSyncCode() { props().setProperty('CODE', newCode()); startHere(); }

function newCode() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid());
  return bytes.slice(0, 20).map((b, i) => (i && i % 5 === 0 ? '-' : '') + abc[(b + 256) % abc.length]).join('');
}
function startHere() {
  const code = props().getProperty('CODE');
  const sh = book().getSheetByName('Start here') || book().insertSheet('Start here', 0);
  sh.getRange(1, 1, 4, 1).setValues([['Open this link on each device to connect it:'], [APP_URL + '#sync-' + code],
    ['Keep the link private. Anyone who has it can see and change your breathwork data.'], ['Sync code: ' + code]]);
  sh.setColumnWidth(1, 700);
}

function doGet() { return out({ ok: true, data: 'Breathwork sync is running.' }); }

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (_) { return out({ ok: false, error: 'BAD_REQUEST' }); }
  const code = props().getProperty('CODE');
  if (!code || !b || String(b.code) !== code) return out({ ok: false, error: 'WRONG_CODE' });
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    return out({ ok: true, data: sync(b) });
  } catch (err) {
    return out({ ok: false, error: String(err.message || err) });
  } finally { try { lock.releaseLock(); } catch (_) {} }
}
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

/* b.changes: [{key: 'work:abc', data}], where data null means deleted. Returns everything newer than b.since. */
function sync(b) {
  const changes = Array.isArray(b.changes) ? b.changes : [];
  if (changes.length > MAX_CHANGES) throw new Error('TOO_MANY');
  const since = Number(b.since) || 0, rows = [];
  let seq = Number(props().getProperty('SEQ')) || 0;
  Object.keys(TABS).forEach(kind => {
    const t = TABS[kind], sh = book().getSheetByName(t.name), width = BASE.length + t.cols.length + 1;
    if (!sh) throw new Error('Run setup first.');
    const table = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, width).getValues() : [];
    const at = {};
    table.forEach((r, i) => { at[r[0]] = i; });
    const touched = {}, before = table.length;
    changes.forEach(c => {
      const key = String(c && c.key);
      if (key.indexOf(kind + ':') !== 0 || key.length > 80) return;
      const gone = c.data === null || c.data === undefined, data = gone ? '' : JSON.stringify(c.data);
      if (data.length > MAX_DATA) throw new Error('TOO_BIG');
      const i = key in at ? at[key] : (at[key] = table.length);
      const old = table[i];
      const shown = gone ? (old ? old.slice(BASE.length, -1) : t.cols.map(() => '')) : t.show(c.data, key.slice(kind.length + 1));
      table[i] = [key, String(++seq), new Date().toISOString(), gone ? 'yes' : ''].concat(shown.map(String), data);
      touched[i] = true;
    });
    /* The number is saved before the rows, so it is never given out twice */
    props().setProperty('SEQ', String(seq));
    const put = (i, list) => {
      const range = sh.getRange(i + 2, 1, list.length, width);
      range.setNumberFormat('@');              /* plain text, so a name such as "=A1" stays a name */
      range.setValues(list);
    };
    Object.keys(touched).map(Number).filter(i => i < before).forEach(i => put(i, [table[i]]));
    if (table.length > before) put(before, table.slice(before));
    table.forEach(r => { if (Number(r[1]) > since) rows.push({ key: r[0], data: r[3] === 'yes' ? null : JSON.parse(r[width - 1]) }); });
  });
  return { seq: seq, rows: rows };
}
