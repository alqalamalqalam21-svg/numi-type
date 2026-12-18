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

    // ---- v2.1 PROFILES ----
    // Progress-like keys are stored per profile under
    // 'numitype_pf_<id>_<key>'; settings stay shared. The registry lives
    // in 'numitype_profiles'. Existing (pre-profile) data is adopted by
    // the first profile, so an upgrade loses nothing.
    var PROFILE_KEYS = ['progress', 'sessions', 'books', 'bookState', 'fwHistory', 'freewrite_text', 'track', 'testcfg'];
    var REG_KEY = 'numitype_profiles';
    var profiles = null;
    var profileDirty = [];
    function saveRegistry() {
      data[REG_KEY] = JSON.stringify(profiles);
      profileDirty.push(REG_KEY);
      // after start-up, `dirty` is the live persist queue — mark it there
      // too, or registry changes would never reach the file.
      if (typeof dirty !== 'undefined' && dirty) dirty[REG_KEY] = true;
    }
    function scopedKey(k) {
      if (!profiles || k.indexOf(PREFIX) !== 0) return k;
      var suffix = k.slice(PREFIX.length);
      if (PROFILE_KEYS.indexOf(suffix) < 0) return k;
      return PREFIX + 'pf_' + profiles.active + '_' + suffix;
    }
    (function initProfiles() {
      try { profiles = data[REG_KEY] ? JSON.parse(data[REG_KEY]) : null; } catch (e) { profiles = null; }
      if (!profiles || !Array.isArray(profiles.list) || !profiles.list.length) {
        var nm = 'Profile 1';
        try {
          var st = data[PREFIX + 'settings'] ? JSON.parse(data[PREFIX + 'settings']) : null;
          if (st && st.userName) nm = String(st.userName);
        } catch (e) { /* keep default name */ }
        profiles = { list: [{ id: 'p1', name: nm }], active: 'p1' };
        PROFILE_KEYS.forEach(function (suffix) {
          var legacy = PREFIX + suffix, scoped = PREFIX + 'pf_p1_' + suffix;
          if (Object.prototype.hasOwnProperty.call(data, legacy)) {
            data[scoped] = data[legacy];
            delete data[legacy];
            profileDirty.push(scoped); profileDirty.push(legacy);
          }
        });
        saveRegistry();
      }
      if (!profiles.list.some(function (p) { return p.id === profiles.active; })) profiles.active = profiles.list[0].id;
    })();

    var dirty = {}; // key -> true (value read from `data` at flush; absent = deleted)
    profileDirty.forEach(function (k) { dirty[k] = true; });
    Object.keys(data).forEach(function (k) { if (migrated) dirty[k] = true; });

    var timer = null;
    function collectChanged() {
      var changed = {};
      Object.keys(dirty).forEach(function (k) {
        changed[k] = Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null;
      });
      return changed;
    }
    function persistNow(sync) {
      if (bridge.saveKeys && (sync ? bridge.saveKeysSync : true)) {
        var changed = collectChanged();
        var keys = Object.keys(changed);
        if (!keys.length) return;
        var markClean = function () { keys.forEach(function (k) { delete dirty[k]; }); };
        if (sync && bridge.saveKeysSync) {
          var okSync = false;
          try { okSync = bridge.saveKeysSync(changed) !== false; } catch (e) { okSync = false; }
          if (okSync) markClean(); // failed save stays dirty and retries
          return;
        }
        if (!sync) {
          var p;
          try { p = bridge.saveKeys(changed); } catch (e) { return; }
          if (p && p.then) p.then(function (ok) { if (ok !== false) markClean(); }, function () { /* stays dirty */ });
          else markClean();
          return;
        }
      }
      var json = JSON.stringify(data);
      if (sync && bridge.saveSync) { try { if (bridge.saveSync(json) !== false) dirty = {}; } catch (e) { /* retry later */ } }
      else if (bridge.save) { bridge.save(json); dirty = {}; }
    }
    function persistSoon() {
      if (timer !== null) cancel(timer);
      timer = schedule(function () { timer = null; persistNow(false); }, debounceMs);
    }
    if (migrated || profileDirty.length) persistNow(true); // write migrated / profile-adopted data to disk immediately

    return {
      isFileBacked: true,
      recovered: !!bridge.recovered,
      migrated: migrated,
      getItem: function (k) { var sk = scopedKey(k); return Object.prototype.hasOwnProperty.call(data, sk) ? data[sk] : null; },
      setItem: function (k, v) { var sk = scopedKey(k); data[sk] = String(v); dirty[sk] = true; persistSoon(); },
      removeItem: function (k) { var sk = scopedKey(k); if (sk in data) { delete data[sk]; dirty[sk] = true; persistSoon(); } },
      // v2.1 profile API (file-backed store)
      profiles: function () { return JSON.parse(JSON.stringify(profiles)); },
      activeProfile: function () { return profiles.list.find(function (p) { return p.id === profiles.active; }) || profiles.list[0]; },
      addProfile: function (name) {
        var id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        profiles.list.push({ id: id, name: String(name || 'Profile').slice(0, 40) || 'Profile' });
        saveRegistry(); persistSoon();
        return id;
      },
      renameProfile: function (id, name) {
        var p = profiles.list.find(function (x) { return x.id === id; });
        if (!p) return false;
        p.name = String(name || p.name).slice(0, 40) || p.name;
        saveRegistry(); persistSoon();
        return true;
      },
      removeProfile: function (id) {
        if (profiles.list.length <= 1) return false;
        if (!profiles.list.some(function (x) { return x.id === id; })) return false;
        PROFILE_KEYS.forEach(function (suffix) {
          var sk = PREFIX + 'pf_' + id + '_' + suffix;
          if (sk in data) { delete data[sk]; dirty[sk] = true; }
        });
        profiles.list = profiles.list.filter(function (x) { return x.id !== id; });
        if (profiles.active === id) profiles.active = profiles.list[0].id;
        saveRegistry(); persistSoon();
        return true;
      },
      setActiveProfile: function (id) {
        if (!profiles.list.some(function (x) { return x.id === id; })) return false;
        profiles.active = id;
        saveRegistry();
        return true;
      },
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
