/* NUMI TYPE — headless Electron smoke test (not shipped with the app).
 * Boots the REAL main.js + preload.js + src/index.html with a throwaway
 * userData folder and verifies the v1.1 wiring end to end:
 *   - the file-backed store is live (window.NumiStore.isFileBacked)
 *   - the preload bridge reports version 4.0.1
 *   - window.numiFiles is GONE (Book Mode removed in v4.0)
 *   - a store write + flush lands in <userData>/numitype-data.json
 *   - the embedded Noto Nastaliq Urdu @font-face loads
 * Run: xvfb-run -a npx electron --no-sandbox test/smoke-electron.js
 */
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-smoke-'));
app.setPath('userData', userData);

require('../main.js'); // registers the real IPC handlers + creates the window

function fail(msg) { console.error('SMOKE FAIL: ' + msg); app.exit(1); }

app.whenReady().then(async () => {
  try {
    await new Promise(r => setTimeout(r, 1200));
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) return fail('no window created');
    const probe = await win.webContents.executeJavaScript(`({
      hasStore: !!window.NumiStore,
      fileBacked: !!(window.NumiStore && window.NumiStore.isFileBacked),
      version: window.numiApp && window.numiApp.version,
      hasPick: !!(window.numiFiles && typeof window.numiFiles.pickAndExtract === 'function'), // must be false in v4.0
      hasUpdate: !!(window.numiUpdate && typeof window.numiUpdate.check === 'function'),
      hasSounds: !!(window.NumiSounds && typeof window.NumiSounds.click === 'function'),
      hasSaveKeys: !!(window.numiData && typeof window.numiData.saveKeys === 'function'),
      sidebar: (document.querySelector('.sidebar-foot') || {}).textContent || '',
      appTitle: document.title
    })`);
    console.log('probe:', JSON.stringify(probe));
    if (!probe.hasStore) return fail('window.NumiStore missing');
    if (!probe.fileBacked) return fail('store is not file-backed in Electron');
    if (probe.version !== '4.0.1') return fail('bridge version is ' + probe.version);
    if (probe.hasPick) return fail('numiFiles.pickAndExtract still exists — Book Mode should be gone');
    if (!probe.hasUpdate) return fail('numiUpdate bridge missing');
    if (!probe.hasSounds) return fail('NumiSounds missing');
    if (!probe.hasSaveKeys) return fail('numiData.saveKeys missing');
    if (!/v4\.0\.1/.test(probe.sidebar)) return fail('sidebar does not show v4.0.1');

    await win.webContents.executeJavaScript(`NumiStore.setItem('numitype_smoke', '"ok"'); NumiStore.flush();`);
    const dataFile = path.join(userData, 'numitype-data.json');
    const written = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    if (written.numitype_smoke !== '"ok"') return fail('data file missing smoke key: ' + JSON.stringify(written));
    console.log('data file roundtrip OK:', dataFile);

    const fontOk = await win.webContents.executeJavaScript(
      `document.fonts.load('24px "Noto Nastaliq Urdu"', 'سلام').then(() => document.fonts.check('24px "Noto Nastaliq Urdu"', 'سلام'))`);
    console.log('embedded Nastaliq font loaded:', fontOk);
    if (!fontOk) return fail('embedded Noto Nastaliq Urdu font did not load');

    console.log('SMOKE OK');
    app.exit(0);
  } catch (e) {
    fail(e && e.message ? e.message : String(e));
  }
});
