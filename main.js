// NUMI TYPE — Electron main process.
// Owns the window, the on-disk data file (userData/numitype-data.json) and
// book-file extraction (.txt/.pdf/.docx) for Book Mode. All other app logic
// lives in src/.
const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const extract = require('./lib/extract');

/* ---------------- file-backed data store ---------------- */
function dataFilePath() {
  return path.join(app.getPath('userData'), 'numitype-data.json');
}

function readDataFile() {
  try {
    const raw = fs.readFileSync(dataFilePath(), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {}; // first run or unreadable file: start empty (renderer migrates)
  }
}

function writeDataFile(json) {
  const file = dataFilePath();
  const tmp = file + '.tmp';
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, String(json), 'utf8');
  fs.renameSync(tmp, file); // atomic replace: never a half-written data file
}

// Synchronous load at renderer startup (preload uses sendSync so the app has
// its data before the first screen renders).
ipcMain.on('numi:load-data', (event) => {
  event.returnValue = readDataFile();
});
ipcMain.on('numi:save-data', (event, json) => {
  try { writeDataFile(json); } catch (e) { /* reported via sync path on unload */ }
});
ipcMain.on('numi:save-data-sync', (event, json) => {
  try { writeDataFile(json); event.returnValue = true; }
  catch (e) { event.returnValue = false; }
});

/* ---------------- book file picker + extraction ---------------- */
ipcMain.handle('numi:pick-and-extract', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const result = await dialog.showOpenDialog(win, {
    title: 'Choose a book file',
    properties: ['openFile'],
    filters: [
      { name: 'Book files', extensions: ['txt', 'pdf', 'docx'] },
      { name: 'All files', extensions: ['*'] }
    ]
  });
  if (result.canceled || !result.filePaths.length) return null;
  const filePath = result.filePaths[0];
  try {
    const buffer = fs.readFileSync(filePath);
    const text = await extract.extractText(extract.extOf(filePath), buffer);
    return { name: path.basename(filePath), text };
  } catch (err) {
    return { name: path.basename(filePath), text: '', error: String((err && err.message) || err) };
  }
});

/* ---------------- window ---------------- */
function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#0F172A',
    title: 'NUMI TYPE',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
