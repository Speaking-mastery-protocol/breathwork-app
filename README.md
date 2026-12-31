# Breathwork

Installable breathwork app for phone and laptop. It works offline.
Address: https://speaking-mastery-protocol.github.io/breathwork-app/

- **Android:** open the address in Chrome and tap Install.
- **Laptop:** open the address in Chrome or Edge, and use Install in the address bar or just use the page.
- **iPhone/iPad:** open it in Safari, Share, Add to Home Screen.

## Syncing
Breathworks, levels and sessions sync through a private Google Sheet (`apps-script/Code.gs`, setup steps at the top of that file). MP3s stay on the device where they were added.
Each device connects once with the private link in the "Start here" tab of the Sheet. **Never add the sync code to this repository.**

## Files
- `js/engine.js`: the breathing rules and the lungs' timing (fill, pulse, 30% top-off, 1-second return).
- `js/run.js`: a session in progress (countdown, lungs, breath sound, stopping).
- `js/store.js`: saved data and the three built-in breathworks.
- `js/sync.js`, `js/config.js`: syncing, and the address it uses.
- `js/app.js`: the screens.
- `js/theme.js`: the color themes.
- `css/styles.css` and `css/mobile.css` started as copies from the pronunciation phone app. Changes for this app are in `css/app.css`.
- `sw.js`: keeps the app's files on the device. New files must be added to its list. Updates show the second time the app is opened.

Tests: `node --test tests/*.test.js`
