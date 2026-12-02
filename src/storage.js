/*
 * NUMI TYPE — storage shim (loaded BEFORE app.js).
 *
 * Provides window.NumiStore with the same getItem / setItem / removeItem
 * interface as localStorage, but backed by a JSON file in Electron's
 * userData folder (via the preload bridge), so app data is no longer
 * limited by the localStorage size cap.
 *
 * How it works:
 *  - The preload bridge (window.numiData) hands us the file's contents,
 *    loaded synchronously in the main process before the page starts.
 *  - Reads/writes hit an in-memory snapshot (instant, no typing lag).
 *  - v1.2 DIRTY-KEY PERSISTENCE (AUDIT P1-4): writes only mark the keys
 *    that actually changed. The debounced flush sends JUST those keys to
 *    the main process (bridge.saveKeys), which merges them into the
 *    store — a typing keystroke no longer re-serialises the whole store
 *    (book texts included) on every character. A synchronous flush runs
 *    on window 'beforeunload' so nothing is lost when the app closes.
 *    Bridges without saveKeys (older tests) fall back to a full save.
 *  - RECOVERY FLAG: if the main process had to restore the data file
 *    from its .bak backup, bridge.recovered is true and the store
 *    exposes it as NumiStore.recovered so the app can tell the user.
 *  - MIGRATION: if the file store is empty but the old localStorage has
 *    numitype_ data (a v1.0 user), that data is copied into the file store
 *    on first v1.1+ run and persisted immediately.
 *  - Outside Electron (plain browser / dev), it falls back to the real
 *    localStorage, which already has the identical interface.
 *
 * The factory is exported for the node tests; app.js only touches this
 * through its Store object.
 */
(function (global) {
  'use strict';

  var PREFIX = 'numitype_';

  function createNumiStore(env) {
    env = env || {};
    var bridge = env.bridge || null;
    var local = env.local || null;
    var schedule = env.schedule || function (fn, ms) { return setTimeout(fn, ms); };
    var cancel = env.cancel || function (id) { clearTimeout(id); };
    var debounceMs = env.debounceMs == null ? 300 : env.debounceMs;

    // ---- plain-browser fallback: real localStorage already fits ----
    if (!bridge) {
      return {
        isFileBacked: false,
        recovered: false,
        getItem: function (k) { return local ? local.getItem(k) : null; },
        setItem: function (k, v) { if (local) local.setItem(k, v); },
        removeItem: function (k) { if (local) local.removeItem(k); },
        flush: function () {}
      };
    }

    // ---- file-backed store ----
    var data = {};
    var initial = bridge.initial || {};
    Object.keys(initial).forEach(function (k) { data[k] = String(initial[k]); });

    var hasAppData = Object.keys(data).some(function (k) { return k.indexOf(PREFIX) === 0; });

    // Migration from v1.0 localStorage (only when the file store is empty).
    var migrated = false;
    if (!hasAppData && local) {
      try {
        for (var i = 0; i < local.length; i++) {
          var key = local.key(i);
          if (key && key.indexOf(PREFIX) === 0) {
            var val = local.getItem(key);
            if (val != null) { data[key] = String(val); migrated = true; }
          }
        }
      } catch (e) { /* localStorage unavailable: nothing to migrate */ }
    }

    var dirty = {}; // key -> true (value read from `data` at flush; absent = deleted)
    Object.keys(data).forEach(function (k) { if (migrated) dirty[k] = true; });

    var timer = null;
    function collectChanged() {
      var changed = {};
      Object.keys(dirty).forEach(function (k) {
        changed[k] = Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null;
      });
      dirty = {};
      return changed;
    }
    function persistNow(sync) {
      if (bridge.saveKeys && (sync ? bridge.saveKeysSync : true)) {
        var changed = collectChanged();
        if (!Object.keys(changed).length) return;
        if (sync && bridge.saveKeysSync) { bridge.saveKeysSync(changed); return; }
        if (!sync) { bridge.saveKeys(changed); return; }
        // sync requested but no saveKeysSync: fall through to full sync save
      }
      var json = JSON.stringify(data);
      dirty = {};
      if (sync && bridge.saveSync) bridge.saveSync(json);
      else if (bridge.save) bridge.save(json);
    }
    function persistSoon() {
      if (timer !== null) cancel(timer);
      timer = schedule(function () { timer = null; persistNow(false); }, debounceMs);
    }
    if (migrated) persistNow(true); // write migrated data to disk immediately

    return {
      isFileBacked: true,
      recovered: !!bridge.recovered,
      migrated: migrated,
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
      setItem: function (k, v) { data[k] = String(v); dirty[k] = true; persistSoon(); },
      removeItem: function (k) { if (k in data) { delete data[k]; dirty[k] = true; persistSoon(); } },
      flush: function () {
        if (timer !== null) { cancel(timer); timer = null; }
        persistNow(true);
      },
      _snapshot: function () { return data; } // for tests / debugging
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createNumiStore: createNumiStore };
    return;
  }

  // Browser/Electron startup: build the store and flush on unload.
  var safeLocal = null;
  try { safeLocal = global.localStorage; } catch (e) { safeLocal = null; }
  var store = createNumiStore({ bridge: global.numiData || null, local: safeLocal });
  global.NumiStore = store;
  if (store.isFileBacked && global.addEventListener) {
    global.addEventListener('beforeunload', function () { store.flush(); });
  }
})(typeof window !== 'undefined' ? window : this);
