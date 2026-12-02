// NUMI TYPE — preload bridge.
// contextIsolation stays ON and nodeIntegration stays OFF. The bridge exposes:
//   window.numiApp    — harmless app metadata
//   window.numiData   — file-backed store: the data snapshot loaded
//                       SYNCHRONOUSLY from the main process at startup, plus
//                       async + sync save functions (used by src/storage.js)
//   window.numiFiles  — book file picker with .txt/.pdf/.docx extraction
const { contextBridge, ipcRenderer } = require('electron');

let initialData = {};
try {
  initialData = ipcRenderer.sendSync('numi:load-data') || {};
} catch (e) {
  initialData = {};
}

contextBridge.exposeInMainWorld('numiApp', {
  platform: process.platform,
  version: '1.1.0'
});

contextBridge.exposeInMainWorld('numiData', {
  initial: initialData,
  save: function (json) { ipcRenderer.send('numi:save-data', json); },
  saveSync: function (json) {
    try { return ipcRenderer.sendSync('numi:save-data-sync', json); }
    catch (e) { return false; }
  }
});

contextBridge.exposeInMainWorld('numiFiles', {
  // Opens the OS file dialog (filtered to .txt/.pdf/.docx), extracts the
  // text in the main process and returns { name, text } — or null when the
  // user cancels, or { name, text: '', error } when extraction fails.
  pickAndExtract: function () { return ipcRenderer.invoke('numi:pick-and-extract'); }
});
