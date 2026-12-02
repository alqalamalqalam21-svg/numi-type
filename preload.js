// NUMI TYPE — preload bridge.
// The renderer is fully self-contained (localStorage persistence), so the
// bridge only exposes harmless app metadata. contextIsolation stays ON and
// nodeIntegration stays OFF.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('numiApp', {
  platform: process.platform,
  version: '1.0.0'
});
