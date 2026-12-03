/* NUMI TYPE — v2.1 profiles electron test (not shipped).
 * Boots the real app: creates progress in Profile 1, adds a second
 * profile via the real Home UI, switches (reload), verifies isolation,
 * switches back and verifies the original data is intact.
 * Run: xvfb-run -a npx electron --no-sandbox test/profiles-electron.js
 */
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-profiles-'));
app.setPath('userData', userData);
require('../main.js');

function fail(msg) { console.error('PROFILES FAIL: ' + msg); app.exit(1); }
const wait = (ms) => new Promise(r => setTimeout(r, ms));

async function untilReady(win) {
  for (let i = 0; i < 40; i++) {
    try {
      const ok = await win.webContents.executeJavaScript(`!!(window.NumiStore && window.NumiStore.profiles && document.getElementById('view'))`);
      if (ok) return true;
    } catch (e) { /* page still loading */ }
    await wait(300);
  }
  return false;
}

app.whenReady().then(async () => {
  try {
    await wait(1300);
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) return fail('no window');
    const js = (c) => win.webContents.executeJavaScript(c);

    // Profile 1: record a finished word sprint (creates real progress)
    await js(`setTrack('en'); startWordSprint(10);`);
    await wait(80);
    await js(`(async () => { for (const ch of S.target) document.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true, cancelable: true })); })()`);
    await wait(200);
    const p1 = await js(`({ sessions: sessions.en.length, active: NumiStore.activeProfile().name, card: !!document.querySelector('.profiles-card') })`);
    // hide result modal, go home, create Profile 2 through the UI
    await js(`document.getElementById('resultModal').classList.add('hidden'); go('home');`);
    await wait(150);
    const cardBefore = await js(`!!document.querySelector('.profiles-card')`);
    await js(`document.getElementById('profName').value = 'Second User'; document.getElementById('btnProfNew').click();`);
    // the click reloads the page — wait for the app to come back
    await wait(800);
    if (!await untilReady(win)) return fail('app did not come back after profile switch');
    const p2 = await js(`({ sessions: sessions.en.length, active: NumiStore.activeProfile().name, count: NumiStore.profiles().list.length })`);
    // switch back to Profile 1 from the Home card
    await js(`go('home');`);
    await wait(150);
    await js(`document.querySelector('[data-prof="p1"]').click();`);
    await wait(800);
    if (!await untilReady(win)) return fail('app did not come back after switching back');
    const back = await js(`({ sessions: sessions.en.length, active: NumiStore.activeProfile().name })`);

    console.log(JSON.stringify({ p1, cardBefore, p2, back }));
    if (!p1 || p1.sessions < 1) return fail('profile 1 has no recorded session');
    if (!cardBefore) return fail('profiles card missing on Home');
    if (!p2 || p2.active !== 'Second User' || p2.count !== 2) return fail('profile 2 not active after creation: ' + JSON.stringify(p2));
    if (p2.sessions !== 0) return fail('profile 2 should start empty, has ' + p2.sessions + ' sessions');
    if (!back || back.sessions !== p1.sessions) return fail('profile 1 data lost after switch back');
    console.log('PROFILES TEST: ALL CHECKS PASS');
    app.exit(0);
  } catch (e) { fail(e && e.message ? e.message : String(e)); }
});
