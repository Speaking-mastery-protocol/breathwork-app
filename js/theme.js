/***** The colours of the app, chosen in Library > Theme. The same options as in GainzTracker.
Loaded in the page's head, so the app opens in the chosen colours at once. Kept on this device only. *****/
const Theme = (() => {
  const KEY = 'smpb.theme';
  /* name, primary (background), secondary (cards and buttons), accent */
  const PRESETS = [
    ['Speaking Mastery', '#1B2413', '#28351B', '#D4AF61'], ['Chalk', '#F4F2EC', '#FFFFFF', '#C8442B'],
    ['Midnight pool', '#0D1B2E', '#163150', '#5FD0E6'], ['Iron red', '#1C1413', '#33211F', '#F0644B'],
    ['Clay court', '#F3E3D3', '#FFF6EC', '#A8431F'], ['Plum', '#22132B', '#3A2247', '#F2A7C3'], ['Concrete', '#26282A', '#37393C', '#E8F05A']
  ];
  const lum = x => { const v = [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const LIGHT = '#F5F3EA', DARK = '#171A14';
  /* The text colour that reads best on a background */
  const best = b => ratio(b, LIGHT) > ratio(b, DARK) ? LIGHT : DARK;
  const ok = t => Array.isArray(t) && t.length === 3 && t.every(x => /^#[0-9a-f]{6}$/i.test(x));
  const same = (a, b) => a.join().toLowerCase() === b.join().toLowerCase();
  const brand = PRESETS[0].slice(1);
  let now = brand;
  try { const t = JSON.parse(localStorage.getItem(KEY)); if (ok(t)) now = t; } catch (_) {}
  const VARS = ['bg', 'surface', 'accent', 'accent-2', 'olive', 'ink', 'ink-muted', 'sink', 'sink-muted', 'on', 'danger', 'danger-line', 'warn-bg'];
  function apply() {
    const root = document.documentElement, [p, s, a] = now, own = !same(now, brand);
    root.classList.toggle('themed', own);          /* the olive marble picture belongs to the brand colours */
    root.style.colorScheme = best(p) === LIGHT ? 'dark' : 'light';
    const mix = (x, n, y) => `color-mix(in srgb, ${x} ${n}%, ${y})`, ink = best(p), sink = best(s);
    const v = [p, s, a, mix(a, 75, p), mix(ink, 20, p), ink, mix(ink, 78, p), sink, mix(sink, 78, s), best(a), mix('#D8412B', 55, sink), '#B5503F', mix(a, 28, s)];
    VARS.forEach((k, i) => own ? root.style.setProperty('--' + k, v[i]) : root.style.removeProperty('--' + k));
    document.querySelector('meta[name=theme-color]').content = p;
  }
  apply();
  return {
    PRESETS, same, get: () => [...now],
    set(t) { if (!ok(t)) return; now = t; try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (_) {} apply(); },
    hardToRead: () => ratio(now[2], now[0]) < 3 || ratio(now[2], now[1]) < 3
  };
})();
