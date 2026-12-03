// NUMI TYPE — preload bridge.
// contextIsolation stays ON and nodeIntegration stays OFF. The bridge exposes:
//   window.numiApp    — harmless app metadata
//   window.numiData   — file-backed store: the data snapshot loaded
//                       SYNCHRONOUSLY from the main process at startup,
//                       a "recovered" flag (true when the data file was
//                       corrupt and the .bak backup was used), per-key
//                       saves, full saves, and Export/Import progress.
//   window.numiFiles  — book file picker with .txt/.pdf/.docx extraction
//   window.numiUpdate — auto-update prompt bridge (packaged app only)
const { contextBridge, ipcRenderer } = require('electron');

let initialData = {};
let recovered = false;
try {
  const res = ipcRenderer.sendSync('numi:load-data') || {};
  initialData = res.data || {};
  recovered = !!res.recovered;
} catch (e) {
  initialData = {};
}

contextBridge.exposeInMainWorld('numiApp', {
  platform: process.platform,
  version: '2.0.0',
  mica: process.argv.indexOf('--numi-mica=1') >= 0
});

contextBridge.exposeInMainWorld('numiData', {
  initial: initialData,
  recovered: recovered,
  save: function (json) { ipcRenderer.send('numi:save-data', json); },
  saveSync: function (json) {
    try { return ipcRenderer.sendSync('numi:save-data-sync', json); }
    catch (e) { return false; }
  },
  // v1.2: per-key saves — `changed` is { storeKey: stringValue | null }.
  saveKeys: function (changed) { ipcRenderer.send('numi:save-keys', changed); },
  saveKeysSync: function (changed) {
    try { return ipcRenderer.sendSync('numi:save-keys-sync', changed); }
    catch (e) { return false; }
  },
  exportData: function () { return ipcRenderer.invoke('numi:export-data'); },
  importData: function () { return ipcRenderer.invoke('numi:import-data'); }
});

contextBridge.exposeInMainWorld('numiFiles', {
  // Opens the OS file dialog (filtered to .txt/.pdf/.docx), extracts the
  // text in the main process and returns { name, text } — or null when the
  // user cancels, or { name, text: '', error } when extraction fails.
  pickAndExtract: function () { return ipcRenderer.invoke('numi:pick-and-extract'); }
});

contextBridge.exposeInMainWorld('numiUpdate', {
  onAvailable: function (cb) { ipcRenderer.on('numi:update-available', function (e, info) { cb(info || {}); }); },
  onDownloaded: function (cb) { ipcRenderer.on('numi:update-downloaded', function () { cb(); }); },
  check: function () { ipcRenderer.send('numi:update-check'); },
  download: function () { ipcRenderer.send('numi:update-download'); },
  install: function () { ipcRenderer.send('numi:update-install'); }
});

// v2.0: quick-test hotkey + tray preference bridges.
contextBridge.exposeInMainWorld('numiQuick', {
  on: function (cb) { ipcRenderer.on('numi:quick-test', function () { cb(); }); }
});
contextBridge.exposeInMainWorld('numiTray', {
  set: function (on) { ipcRenderer.send('numi:tray-pref', !!on); }
});
