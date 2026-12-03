/* NUMI TYPE — v2.0 screenshot harness (not shipped). */
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-shots20-'));
app.setPath('userData', userData);
const outDir = path.join(__dirname, '..', 'v20-shots');
fs.mkdirSync(outDir, { recursive: true });
require('../main.js');

const wait = (ms) => new Promise(r => setTimeout(r, ms));
async function shot(win, name) {
  await wait(500);
  const img = await win.capturePage();
  fs.writeFileSync(path.join(outDir, name + '.png'), img.toPNG());
  console.log('shot:', name);
}

app.whenReady().then(async () => {
  try {
    await wait(1300);
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) { console.error('no window'); app.exit(1); return; }
    win.setSize(1280, 820);
    await wait(400);
    const js = (code) => win.webContents.executeJavaScript(code);

    await js(`go('home')`); await shot(win, '01-home-3tracks');
    await js(`setTrack('en')`);
    await js(`go('modes')`); await shot(win, '02-modes');
    // race, mid-action
    await js(`(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      startRace(); await sleep(80);
      for (const ch of S.target.slice(0, 60)) document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true, cancelable: true }));
      await sleep(900);
    })()`);
    await shot(win, '03-race');
    // result with analytics: finish the race text
    await js(`(async () => {
      const rest = S.target.slice(typedStr().length);
      for (const ch of rest) document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 300));
    })()`);
    await shot(win, '04-result-analytics');
    await js(`document.getElementById('resultModal').classList.add('hidden')`);
    // dracula + mono font typing
    await js(`settings.theme = 'dracula'; settings.typingFont = 'mono'; settings.zen = false; applySettings(); startWordSprint(25);`);
    await js(`(async () => { for (const ch of S.target.slice(0, 18)) document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 350)); })()`);
    await shot(win, '05-typing-dracula-mono');
    await js(`settings.theme = 'matrix'; applySettings();`);
    await shot(win, '06-typing-matrix');
    await js(`settings.theme = 'midnight'; settings.typingFont = 'default'; applySettings(); go('settings')`);
    await shot(win, '07-settings');
    console.log('SHOTS DONE');
    app.exit(0);
  } catch (e) { console.error('SHOTS FAIL', e && e.message); app.exit(1); }
});
