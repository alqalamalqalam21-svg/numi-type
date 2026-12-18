// NUMI TYPE — Electron main process.
// Owns the window, the on-disk data store (userData/numitype-data.json,
// via lib/datastore.js — atomic writes, .bak backup + recovery, per-key
// saves) and auto-update checks. (v4.0: Book Mode and its file-import IPC were removed.)
// All other app logic lives in src/.
const { app, BrowserWindow, Menu, ipcMain, dialog, Tray, globalShortcut } = require('electron');
const os = require('os');
const path = require('path');
const fs = require('fs');
const { createDataStore } = require('./lib/datastore');

// v4.1 audit: one instance only — two windows would fight over the data file.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { showMainWindow(); });
}

/* ---------------- file-backed data store ---------------- */
let store = null;
function getStore() {
  if (!store) store = createDataStore(app.getPath('userData'));
  return store;
}

// Synchronous load at renderer startup (preload uses sendSync so the app
// has its data before the first screen renders). Returns { data, recovered }.
ipcMain.on('numi:load-data', (event) => {
  try {
    const res = getStore().load();
    event.returnValue = { data: res.data, recovered: !!res.recovered };
  } catch (e) {
    event.returnValue = { data: {}, recovered: false };
  }
});
// Legacy full-store save (kept for the browser-fallback flush path).
ipcMain.on('numi:save-data', (event, json) => {
  try { getStore().save(JSON.parse(json)); } catch (e) { /* ignore */ }
});
ipcMain.on('numi:save-data-sync', (event, json) => {
  try { getStore().save(JSON.parse(json)); event.returnValue = true; }
  catch (e) { event.returnValue = false; }
});
// v1.2 per-key saves: only the keys that changed cross IPC and only those
// keys are merged into the store — typing keystrokes no longer serialise
// the whole store (books included) on every character.
ipcMain.on('numi:save-keys', (event, changed) => {
  try { getStore().saveKeys(changed || {}); } catch (e) { /* ignore */ }
});
ipcMain.on('numi:save-keys-sync', (event, changed) => {
  try { getStore().saveKeys(changed || {}); event.returnValue = true; }
  catch (e) { event.returnValue = false; }
});

/* ---------------- export / import progress (Settings) ---------------- */
ipcMain.handle('numi:export-data', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const result = await dialog.showSaveDialog(win, {
    title: 'Export NUMI TYPE progress',
    defaultPath: 'numitype-progress.json',
    filters: [{ name: 'JSON files', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePath) return false;
  try { getStore().exportTo(result.filePath); return true; }
  catch (e) { return false; }
});
ipcMain.handle('numi:import-data', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const result = await dialog.showOpenDialog(win, {
    title: 'Import NUMI TYPE progress',
    properties: ['openFile'],
    filters: [{ name: 'JSON files', extensions: ['json'] }]
  });
  if (result.canceled || !result.filePaths.length) return { ok: false, canceled: true };
  try {
    getStore().importFrom(result.filePaths[0]); // validates + backs up first
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
});

/* ---------------- auto-update (GitHub releases) ---------------- */
// electron-updater reads the publish config baked in by electron-builder
// (package.json "build.publish": GitHub alqalamalqalam21-svg/numi-type).
// Checks run ONLY in the packaged app. NOTE: the repo is currently
// PRIVATE, and GitHub release auto-update from a private repo needs an
// access token — so until the repo is public (or a token is provided),
// update checks simply find nothing / fail quietly. The mechanism is in
// place either way; nothing is ever downloaded without the user asking.
let updater = null, updaterReady = false;
function setupAutoUpdate(win) {
  if (!app.isPackaged || updaterReady) return;
  updaterReady = true;
  try {
    updater = require('electron-updater').autoUpdater;
  } catch (e) { return; }
  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = true;
  updater.on('update-available', (info) => {
    if (!win.isDestroyed()) win.webContents.send('numi:update-available', { version: info && info.version });
  });
  updater.on('update-downloaded', () => {
    if (!win.isDestroyed()) win.webContents.send('numi:update-downloaded', {});
  });
  updater.on('update-not-available', () => {
    if (!win.isDestroyed()) win.webContents.send('numi:update-none', {});
  });
  updater.on('error', () => {
    if (!win.isDestroyed()) win.webContents.send('numi:update-none', {});
  });
  ipcMain.on('numi:update-check', () => {
    try { updater.checkForUpdates(); } catch (e) { /* ignore */ }
  });
  ipcMain.on('numi:update-download', () => {
    try { updater.downloadUpdate(); } catch (e) { /* ignore */ }
  });
  ipcMain.on('numi:update-install', () => {
    isQuitting = true; // tray interceptor must not fight the installer
    try { updater.quitAndInstall(); } catch (e) { /* ignore */ }
  });
  // One gentle check shortly after startup.
  setTimeout(() => { try { updater.checkForUpdates(); } catch (e) { /* ignore */ } }, 8000);
}

/* ---------------- window ---------------- */
/* ---------------- v2.0: tray, hotkey, Windows 11 Mica ---------------- */
let tray = null, trayPref = false, isQuitting = false, mainWin = null;
const isWin11 = process.platform === 'win32' && parseInt((os.release().split('.')[2] || '0'), 10) >= 22000;
function showMainWindow() {
  const win = mainWin || BrowserWindow.getAllWindows()[0];
  if (!win) { createWindow(); return; }
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
}
function ensureTray() {
  if (tray) return;
  try {
    tray = new Tray(path.join(__dirname, 'build', 'icon.png'));
    tray.setToolTip('NUMI TYPE');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open NUMI TYPE', click: showMainWindow },
      { label: 'Quick 30-Second Test (Ctrl+Alt+T)', click: () => { showMainWindow(); const w = mainWin || BrowserWindow.getAllWindows()[0]; if (w) w.webContents.send('numi:quick-test'); } },
      { type: 'separator' },
      { label: 'Quit', click: () => { isQuitting = true; app.quit(); } }
    ]));
    tray.on('click', showMainWindow);
  } catch (e) { tray = null; /* tray is a nicety, never a blocker */ }
}
ipcMain.on('numi:tray-pref', (event, on) => { trayPref = !!on; if (trayPref) ensureTray(); });

function createWindow() {
  const winOpts = {
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#0C1322',
    title: 'NUMI TYPE',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: ['--numi-mica=' + (isWin11 ? '1' : '0')]
    }
  };
  if (isWin11) winOpts.backgroundMaterial = 'mica'; // Windows 11 material; Win10 keeps the solid colour
  const win = new BrowserWindow(winOpts);
  mainWin = win;
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => { e.preventDefault(); });
  win.webContents.session.setPermissionRequestHandler((wc, perm, cb) => cb(false));
  win.on('close', (e) => {
    if (trayPref && !isQuitting) { e.preventDefault(); win.hide(); }
  });
  win.on('closed', () => { if (mainWin === win) mainWin = null; });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));

  // v1.3.1 window zoom (AUDIT P3-21): Ctrl +/-/0 steps the page zoom for
  // small screens / weak eyes. Handled in the main process so it works
  // on every screen — the typing screen's own key handler ignores
  // Ctrl combos, so nothing conflicts.
  const ZOOMS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
  win.webContents.on('before-input-event', (event, input) => {
    if (!(input.control || input.meta) || input.type !== 'keyDown') return;
    const cur = win.webContents.getZoomFactor();
    let idx = ZOOMS.findIndex(z => Math.abs(z - cur) < 0.01);
    if (idx < 0) idx = ZOOMS.indexOf(1);
    if (input.key === '=' || input.key === '+') { event.preventDefault(); win.webContents.setZoomFactor(ZOOMS[Math.min(ZOOMS.length - 1, idx + 1)]); }
    else if (input.key === '-' || input.key === '_') { event.preventDefault(); win.webContents.setZoomFactor(ZOOMS[Math.max(0, idx - 1)]); }
    else if (input.key === '0') { event.preventDefault(); win.webContents.setZoomFactor(1); }
  });
  setupAutoUpdate(win);
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  try {
    globalShortcut.register('CommandOrControl+Alt+T', () => {
      showMainWindow();
      const w = mainWin || BrowserWindow.getAllWindows()[0];
      if (w) w.webContents.send('numi:quick-test');
    });
  } catch (e) { /* hotkey is optional */ }
  getStore().load(); // warm the store + run any .bak recovery up front
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => { try { globalShortcut.unregisterAll(); } catch (e) { /* ignore */ } });
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
