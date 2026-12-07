/*
 * NUMI TYPE — cloud sync module (v4.0, Phase 5 — STUB).
 *
 * The sync engine is intentionally inert until the app owner configures
 * their own cloud project in cloud-config.js (see that file). Design:
 *   - Local storage (window.NumiStore) is ALWAYS the source of truth.
 *   - When configured, syncNow() will push the profile's keys up and
 *     pull newer remote keys down; conflicts resolve last-write-wins
 *     per key, exactly like the local per-key saves.
 *   - Nothing here ever blocks typing or runs on the keystroke path.
 */
'use strict';

var NumiSync = (function () {
  function config() {
    if (typeof window !== 'undefined' && window.NUMI_CLOUD_CONFIG) return window.NUMI_CLOUD_CONFIG;
    if (typeof module !== 'undefined' && module.exports) {
      try { return require('./cloud-config.js'); } catch (e) { return {}; }
    }
    return {};
  }
  function isConfigured() {
    var c = config();
    return !!(c && c.SUPABASE_URL && c.SUPABASE_ANON_KEY);
  }
  function status() {
    return isConfigured()
      ? 'Cloud configured — sign in from the Account screen to sync.'
      : 'Cloud sync is not set up yet. NUMI TYPE is working 100% offline; all data stays on this PC.';
  }
  function syncNow() {
    if (!isConfigured()) return Promise.resolve({ ok: false, reason: 'not-configured' });
    // Live sync lands here once the owner's cloud project exists:
    // authenticate (email / Google), then push/pull per-key snapshots.
    return Promise.resolve({ ok: false, reason: 'not-implemented' });
  }
  return { isConfigured: isConfigured, status: status, syncNow: syncNow, config: config };
})();

if (typeof window !== 'undefined') window.NumiSync = NumiSync;
if (typeof module !== 'undefined' && module.exports) module.exports = NumiSync;
