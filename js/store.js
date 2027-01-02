/***** What is saved on this device. Breathworks, levels and sessions are in localStorage; MP3 files are in IndexedDB. *****/
const KEY = 'smpb.data', DRAFT = 'smpb.draft', RUNNING = 'smpb.running';

/* The three breathworks from the app document. They come first in their type of the suggested ones (js/library.js). Levels added to them are saved in DB.levels. */
const BUILT_IN = [
  { id: 'relaxation', name: 'Relaxation', type: 'relax', grade: 1, about: 'A deep breath with a small top-up, then a slow breath out. 21 of these take about 5 minutes.', img: 'assets/relaxation.webp', cycles: 21, rounds: 1, retention: 0,
    steps: [{ type: 'in', sec: 5 }, { type: 'hold', sec: 1 }, { type: 'top', sec: 1 }, { type: 'hold', sec: 2 }, { type: 'out', sec: 5 }] },
  { id: 'energy', name: 'Energy Boost', type: 'energy', grade: 3, care: true, about: '30 quick breaths, then a 60-second hold with empty lungs.', img: 'assets/energy.webp', cycles: 30, rounds: 1, retention: 60,
    steps: [{ type: 'in', sec: 2 }, { type: 'out', sec: 2 }] },
  { id: 'five-step', name: 'Five-Step Breathing', type: 'focus', grade: 2, about: 'In, a top-up, a hold, a long breath out and a hold with empty lungs. Five steps to keep your mind on.', img: 'assets/five.webp', cycles: 20, rounds: 1, retention: 0,
    steps: [{ type: 'in', sec: 3 }, { type: 'top', sec: 1 }, { type: 'hold', sec: 3 }, { type: 'out', sec: 6 }, { type: 'hold', sec: 5 }] }
];

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };
const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
/* works: made by you, without breath cycles and rounds: those are chosen at the start of a session (older ones may have them).
   levels: {workId: [[seconds of each step, then retention if it has one]]}, from level 2 up. sessions: history. */
const DB = Object.assign({ works: [], levels: {}, sessions: [] }, read(KEY, {}));
const save = () => { if (!write(KEY, DB)) toast('This could not be saved. The storage on this device may be full or turned off.'); Sync.soon(); };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const SUGGESTED = [...BUILT_IN, ...Library.works.map(w => w.between ? { ...w, between: Engine.fitBetween(w, w.between) } : w)];
const allWorks = () => [...DB.works, ...SUGGESTED];
const getWork = id => allWorks().find(w => w.id === id);
const levelsOf = w => [secsOf(w), ...(DB.levels[w.id] || [])];
const secsOf = p => [...p.steps.map(s => s.sec), ...(p.retention ? [p.retention] : [])];
/* A breathwork with other times for its steps */
function withSecs(w, secs) {
  return { ...w, steps: w.steps.map((s, i) => ({ ...s, sec: secs[i] })), retention: w.retention ? secs[w.steps.length] : 0 };
}

/* Moving data to another device: adds what is missing, never removes anything */
const exportData = () => JSON.stringify({ app: 'breathwork', v: 1, works: DB.works, levels: DB.levels, sessions: DB.sessions });
function importData(text) {
  const d = JSON.parse(text);
  const okSec = n => typeof n === 'number' && n >= 0.5 && n <= 600;
  const okWork = w => w && typeof w.name === 'string' && Array.isArray(w.steps) && w.steps.length &&
    w.steps.every(s => ['in', 'top', 'hold', 'out'].includes(s.type) && okSec(s.sec) && (s.how === undefined || typeof s.how === 'string' && s.how.length <= 40));
  const okCount = w => w.cycles >= 1 && w.rounds >= 1 && w.cycles <= 20000 && w.rounds <= 50;
  const okBetween = b => b === undefined || Array.isArray(b) && b.every(s => ['in', 'out', 'hold', 'rest'].includes(s.type) && okSec(s.sec));
  const score = n => Number.isInteger(n) && n >= 1 && n <= 10;
  const okCheck = c => c === undefined || c && ['stress', 'energy'].includes(c.what) && score(c.before) && (c.after === undefined || score(c.after));
  const okSession = s => s && s.at && okCheck(s.check) && (s.kind === 'relax' || (s.kind === 'hold' ? s.done >= 1 && s.done <= 3600 : okWork(s) && okCount(s) && okBetween(s.between)));
  if (!d || d.app !== 'breathwork' || !Array.isArray(d.works) || !Array.isArray(d.sessions)) throw new Error('format');
  let n = 0;
  d.works.filter(w => okWork(w) && (w.cycles === undefined || okCount(w))).forEach(w => { if (!getWork(w.id)) { DB.works.push(w); n++; } });
  d.sessions.filter(okSession).forEach(s => { if (!DB.sessions.some(x => x.id === s.id)) { DB.sessions.push(s); n++; } });
  Object.entries(d.levels || {}).forEach(([id, list]) => {
    const w = getWork(id);
    if (!w || !Array.isArray(list)) return;
    const mine = DB.levels[id] ||= [];
    list.forEach(l => { if (Array.isArray(l) && l.length === secsOf(w).length && l.every(okSec) && !mine.some(m => String(m) === String(l))) { mine.push(l); n++; } });
  });
  save();
  return n;
}

/* Relaxation MP3s */
let idb = null;
const openIdb = () => idb ||= new Promise((ok, no) => {
  const r = indexedDB.open('smpb', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('tracks', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { idb = null; no(r.error); };
});
async function tracks(mode, fn) {
  const db = await openIdb();
  return new Promise((ok, no) => {
    const tx = db.transaction('tracks', mode), r = fn(tx.objectStore('tracks'));
    tx.oncomplete = () => ok(r.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
}
const Tracks = {
  all: () => tracks('readonly', s => s.getAll()).then(l => l.sort((a, b) => a.name.localeCompare(b.name))),
  get: id => tracks('readonly', s => s.get(id)),
  put: t => tracks('readwrite', s => s.put(t)),
  del: id => tracks('readwrite', s => s.delete(id))
};
