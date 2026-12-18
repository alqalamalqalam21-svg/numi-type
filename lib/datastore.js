/*
 * NUMI TYPE — data store (Electron main process + node tests).
 *
 * Owns <dir>/numitype-data.json, the single JSON file that holds the whole
 * app store (an object of "numitype_*" string keys -> JSON strings).
 *
 * v1.2 safety design (AUDIT P1-3, P1-4):
 *  - ATOMIC WRITES: every write goes to a .tmp file and is renamed over
 *    the main file, so a crash can never leave a half-written file.
 *  - ROTATING BACKUP: before a write replaces a GOOD main file, the
 *    current main file is copied to numitype-data.json.bak. There is
 *    always one last-known-good copy on disk.
 *  - RECOVERY: load() parses the main file; if it is corrupt but the .bak
 *    parses, the backup becomes the data, the main file is restored from
 *    it, and load() reports { recovered: true } so the app can tell the
 *    user. Only if BOTH are unreadable does the app start empty.
 *  - PER-KEY SAVES: saveKeys() merges a few changed keys into the cached
 *    store and writes the result — the renderer no longer re-sends (or
 *    re-serialises) the whole store on every keystroke.
 *  - EXPORT / IMPORT: exportTo(path) writes a pretty copy the user can
 *    keep anywhere; importFrom(path) validates the shape (object whose
 *    keys start with "numitype_" and whose values are strings), backs up
 *    the current data first, then replaces the store.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const FILE_NAME = 'numitype-data.json';

function isValidStore(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  var keys = Object.keys(obj);
  if (!keys.length) return false; // an empty store would wipe everything
  return keys.every(function (k) {
    if (k.indexOf('numitype_') !== 0 || typeof obj[k] !== 'string') return false;
    try { JSON.parse(obj[k]); } catch (e) { return false; } // inner JSON must parse
    return true;
  });
}

function createDataStore(dir) {
  const file = path.join(dir, FILE_NAME);
  const bak = file + '.bak';
  const tmp = file + '.tmp';
  let cache = null; // parsed store object, loaded lazily

  function readParsed(p) {
    const raw = fs.readFileSync(p, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('store is not a JSON object');
    }
    return parsed;
  }

  function writeAtomic(target, contents) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const t = target + '.tmp';
    var fd = fs.openSync(t, 'w');
    try { fs.writeSync(fd, contents, 'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(t, target);
  }

  // Persist `obj` as the whole store, rotating the previous good file
  // into .bak first.
  function persist(obj) {
    try {
      if (fs.existsSync(file)) {
        readParsed(file); // only back up a file that is actually good
        fs.copyFileSync(file, bak);
      }
    } catch (e) { /* current main unreadable: keep the older .bak as-is */ }
    writeAtomic(file, JSON.stringify(obj));
    cache = obj;
  }

  function load() {
    if (cache) return { data: cache, recovered: false };
    try {
      cache = readParsed(file);
      return { data: cache, recovered: false };
    } catch (e) {
      // Main file missing or corrupt: try the backup before giving up.
      try {
        const good = readParsed(bak);
        cache = good;
        try { writeAtomic(file, JSON.stringify(good)); } catch (e2) { /* restored on next save */ }
        return { data: cache, recovered: true };
      } catch (e3) {
        cache = {};
        return { data: cache, recovered: false };
      }
    }
  }

  // Replace the whole store (legacy full-save path + import).
  function save(obj) {
    if (!isValidStore(obj) && Object.keys(obj || {}).length) {
      // Full saves come from our own renderer; be lenient but never write
      // a non-object.
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('Invalid store');
    }
    persist(obj && typeof obj === 'object' ? obj : {});
    return true;
  }

  // Merge changed keys (value === null deletes the key) and persist.
  function saveKeys(changed) {
    load();
    const next = Object.assign({}, cache);
    Object.keys(changed || {}).forEach(function (k) {
      if (k.indexOf('numitype_') !== 0) return; // whitelist
      if (changed[k] === null) delete next[k];
      else next[k] = String(changed[k]);
    });
    persist(next);
    return true;
  }

  function exportTo(destPath) {
    load();
    writeAtomic(destPath, JSON.stringify(cache, null, 2));
    return true;
  }

  function importFrom(srcPath) {
    const raw = fs.readFileSync(srcPath, 'utf8');
    let parsed;
    try { parsed = JSON.parse(raw); } catch (e) { throw new Error('That file is not valid NUMI TYPE data (bad JSON).'); }
    if (!isValidStore(parsed)) {
      throw new Error('That file is not valid NUMI TYPE data (unexpected contents).');
    }
    persist(parsed); // persist() backs up the current data to .bak first
    return parsed;
  }

  return {
    filePath: file,
    bakPath: bak,
    load: load,
    save: save,
    saveKeys: saveKeys,
    exportTo: exportTo,
    importFrom: importFrom,
    isValidStore: isValidStore,
    _peek: function () { return cache; }
  };
}

module.exports = { createDataStore, isValidStore, FILE_NAME };
