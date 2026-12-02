/* NUMI TYPE — redesign screenshot harness (not shipped with the app).
 * Boots the REAL app with a throwaway userData folder, walks every main
 * screen via the app's own navigation functions, and captures PNGs at
 * 1280x820 and at the minimum window size 1024x680 into redesign-shots/.
 * Run: xvfb-run -a npx electron --no-sandbox test/shots-electron.js
 */
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-shots-'));
app.setPath('userData', userData);
const outRoot = path.join(__dirname, '..', 'redesign-shots');

require('../main.js');

const wait = (ms) => new Promise(r => setTimeout(r, ms));

async function shot(win, dir, name) {
  await wait(450);
  const img = await win.capturePage();
  fs.writeFileSync(path.join(dir, name + '.png'), img.toPNG());
  console.log('shot:', name);
}

app.whenReady().then(async () => {
  try {
    await wait(1300);
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) { console.error('no window'); app.exit(1); return; }
    const sizes = [
      { label: '1280x820', w: 1280, h: 820 },
      { label: '1024x680', w: 1024, h: 680 }
    ];
    for (const s of sizes) {
      const dir = path.join(outRoot, s.label);
      fs.mkdirSync(dir, { recursive: true });
      win.setSize(s.w, s.h);
      await wait(400);
      const js = (code) => win.webContents.executeJavaScript(code);
      await js(`document.getElementById('app').classList.remove('sb-collapsed')`);

      await js(`go('home')`); await shot(win, dir, '01-home');
      await js(`setTrack('en')`); await shot(win, dir, '02-dashboard-en');
      await js(`go('lessons')`); await shot(win, dir, '03-lessons-en');
      await js(`go('stories')`); await shot(win, dir, '04-stories-en');
      await js(`go('books')`); await shot(win, dir, '05-books-empty-en');
      await js(`startLesson('en-l1')`); await shot(win, dir, '06-typing-en');
      // type a few correct + wrong chars so states are visible
      await js(`(function(){ var t = S.target; for (var i=0;i<14;i++){ document.dispatchEvent(new KeyboardEvent('keydown',{key:t[i]})); } document.dispatchEvent(new KeyboardEvent('keydown',{key:'x'})); })()`);
      await shot(win, dir, '07-typing-en-active');
      await js(`finishTyping()`); await shot(win, dir, '08-result-modal');
      await js(`document.getElementById('resultModal').classList.add('hidden'); go('speedtest')`);
      await shot(win, dir, '09-speedtest-en');
      await js(`go('freewrite')`); await shot(win, dir, '10-freewrite');
      await js(`(function(){ var ta = document.getElementById('fwText'); ta.value = 'i goes to school every day. my freind is very kind and he dont like teh rain.'; ta.dispatchEvent(new Event('input')); })()`);
      await wait(600); await shot(win, dir, '11-freewrite-issues');
      await js(`go('stats')`); await shot(win, dir, '12-stats-en');
      await js(`go('help')`); await shot(win, dir, '13-help');
      await js(`go('settings')`); await shot(win, dir, '14-settings');
      await js(`showConfirm('Reset everything?', 'ALL progress, books and history for both tracks on this PC will be permanently deleted. This cannot be undone.', 'Reset Everything', function(){})`);
      await shot(win, dir, '22-confirm-modal');
      await js(`document.getElementById('confirmModal').classList.add('hidden')`);
      // Urdu track
      await js(`setTrack('ur')`); await shot(win, dir, '15-dashboard-ur');
      await js(`go('lessons')`); await shot(win, dir, '16-lessons-ur');
      await js(`startLesson('ur-l1')`); await shot(win, dir, '17-typing-ur');
      await js(`go('chart')`); await shot(win, dir, '18-chart-ur');
      await js(`go('books')`); await shot(win, dir, '19-books-ur');
      // light theme dashboard + collapsed sidebar, one shot each
      await js(`settings.theme='light'; applySettings(); go('dashboard')`); await shot(win, dir, '20-dashboard-light');
      await js(`settings.theme='dark'; applySettings(); document.getElementById('app').classList.add('sb-collapsed'); go('lessons')`);
      await shot(win, dir, '21-lessons-collapsed');
    }
    console.log('SHOTS DONE');
    app.exit(0);
  } catch (e) {
    console.error('SHOTS FAIL:', e && e.message ? e.message : e);
    app.exit(1);
  }
});
