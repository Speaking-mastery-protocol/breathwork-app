/* Runs apps-script/Code.gs in Node with a small stand-in for Google Sheets */
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
module.exports = function () {
  const sheets = {}, props = {};
  const sheet = name => {
    const g = [];
    return { g, setFrozenRows() {}, setColumnWidth() {}, getLastRow: () => g.length,
      getRange: (r, c, h, w) => ({ setNumberFormat() {}, getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => (g[r - 1 + i] || [])[c - 1 + j] ?? '')),
        setValues(v) { if (v.length !== h || v.some(x => x.length !== w)) throw new Error('size'); v.forEach((row, i) => { const t = g[r - 1 + i] ||= []; row.forEach((x, j) => { t[c - 1 + j] = x; }); }); } }) };
  };
  const ctx = vm.createContext({
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => sheets[n] || null, insertSheet: n => sheets[n] = sheet(n) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, Session: { getScriptTimeZone: () => 'UTC' },
    Utilities: { getUuid: () => crypto.randomUUID(), DigestAlgorithm: {}, computeDigest: (_, s) => [...new Int8Array(crypto.createHash('sha256').update(s).digest())], formatDate: d => new Date(d).toISOString() },
    ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) }
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps-script/Code.gs'), 'utf8'), ctx);
  ctx.setup();
  return { sheets, props, post: b => JSON.parse(ctx.doPost({ postData: { contents: typeof b === 'string' ? b : JSON.stringify(b) } })), setup: ctx.setup, change: ctx.changeSyncCode };
};
