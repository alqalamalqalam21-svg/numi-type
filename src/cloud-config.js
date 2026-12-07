/*
 * NUMI TYPE — cloud sync configuration (v4.0, Phase 5 — CODE SIDE ONLY).
 *
 * Cloud login/sync is NOT live yet. To switch it on, the app owner must
 * first create their OWN free account at a cloud provider (the plan
 * names Supabase), create a project there, and paste its two public
 * values below:
 *
 *   SUPABASE_URL      — e.g. 'https://abcdefgh.supabase.co'
 *   SUPABASE_ANON_KEY — the project's "anon public" key
 *
 * Until BOTH values are filled in, the Account screen's sign-in buttons
 * stay disabled, the "Cloud sync" setting stays OFF, and NUMI TYPE
 * keeps working 100% offline with local storage as the only source of
 * truth. NEVER put a service-role / secret key in this file — only the
 * public anon key belongs in a desktop app.
 */
'use strict';

var NUMI_CLOUD_CONFIG = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: ''
};

if (typeof window !== 'undefined') window.NUMI_CLOUD_CONFIG = NUMI_CLOUD_CONFIG;
if (typeof module !== 'undefined' && module.exports) module.exports = NUMI_CLOUD_CONFIG;
