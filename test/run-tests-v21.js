/* NUMI TYPE — v2.1 node tests: multi-profile storage isolation. */
'use strict';
const assert = require('assert');
const { createNumiStore } = require('../src/storage.js');

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('  PASS  ' + name); }
function fakeScheduler() {
  const q = [];
  return { schedule: (fn) => { q.push(fn); return q.length; }, cancel: () => {}, runAll: () => { while (q.length) q.shift()(); } };
}
function makeStore(initial) {
  const saves = [];
  const bridge = { initial: initial || {}, save: j => saves.push(j), saveSync: j => { saves.push(j); return true; } };
  const sched = fakeScheduler();
  const store = createNumiStore({ bridge, local: null, schedule: sched.schedule, cancel: sched.cancel });
  return { store, saves, sched };
}

console.log('v2.1 — profiles:');
t('legacy data is adopted by Profile 1 (nothing lost on upgrade)', () => {
  const { store } = makeStore({ numitype_progress: '{"en":1}', numitype_track: '"ur"', numitype_settings: '{"userName":"Ali"}' });
  assert.strictEqual(store.getItem('numitype_track'), '"ur"');
  assert.strictEqual(store.getItem('numitype_progress'), '{"en":1}');
  assert.strictEqual(store.activeProfile().name, 'Ali'); // seeded from the old user name
  assert.strictEqual(store.getItem('numitype_settings'), '{"userName":"Ali"}'); // settings stay global
});
t('profiles are fully isolated', () => {
  const { store } = makeStore({});
  store.setItem('numitype_progress', '{"en":"P1"}');
  const id2 = store.addProfile('Second');
  store.setActiveProfile(id2);
  assert.strictEqual(store.getItem('numitype_progress'), null); // fresh profile
  store.setItem('numitype_progress', '{"en":"P2"}');
  store.setActiveProfile('p1');
  assert.strictEqual(store.getItem('numitype_progress'), '{"en":"P1"}'); // P1 untouched
  store.setActiveProfile(id2);
  assert.strictEqual(store.getItem('numitype_progress'), '{"en":"P2"}');
});
t('settings are shared across profiles', () => {
  const { store } = makeStore({});
  store.setItem('numitype_settings', '{"theme":"nord"}');
  const id2 = store.addProfile('B');
  store.setActiveProfile(id2);
  assert.strictEqual(store.getItem('numitype_settings'), '{"theme":"nord"}');
});
t('rename + delete rules (last profile cannot be deleted)', () => {
  const { store } = makeStore({});
  assert.strictEqual(store.removeProfile('p1'), false);
  const id2 = store.addProfile('Temp');
  assert.strictEqual(store.renameProfile(id2, 'Gone Soon'), true);
  assert.strictEqual(store.profiles().list[1].name, 'Gone Soon');
  store.setActiveProfile(id2);
  store.setItem('numitype_sessions', '[1]');
  assert.strictEqual(store.removeProfile(id2), true);
  assert.strictEqual(store.activeProfile().id, 'p1'); // fell back to p1
  assert.strictEqual(store.getItem('numitype_sessions'), null); // deleted profile data is gone, p1 has none
});
t('registry changes reach the saved payload (not just memory)', () => {
  const { store, saves } = makeStore({});
  const id = store.addProfile('PayloadCheck');
  store.flush();
  const last = JSON.parse(saves[saves.length - 1]);
  assert.ok(last.numitype_profiles.includes('PayloadCheck'), 'registry in saved payload');
  store.setActiveProfile(id); store.flush();
  const last2 = JSON.parse(saves[saves.length - 1]);
  assert.strictEqual(JSON.parse(last2.numitype_profiles).active, id);
});
t('registry and scoped keys persist to the file snapshot', () => {
  const { store } = makeStore({});
  const id2 = store.addProfile('Persisted');
  store.setActiveProfile(id2);
  store.setItem('numitype_books', '[]');
  store.flush();
  const snap = store._snapshot();
  assert.ok(snap.numitype_profiles.includes('Persisted'));
  assert.ok(Object.prototype.hasOwnProperty.call(snap, 'numitype_pf_' + id2 + '_books'));
});

console.log('\nAll ' + passed + ' v2.1 tests passed.');
