/* NUMI TYPE — v1.1 upgrade tests (node). Run via: npm test (second suite)
 * Covers: PDF/DOCX/TXT extraction (lib/extract.js), the file-backed
 * storage shim (src/storage.js), the app icon, and the embedded font.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const Extract = require('../lib/extract.js');
const { createNumiStore } = require('../src/storage.js');

const ROOT = path.join(__dirname, '..');
const EN_TEXT = 'Hello NUMI TYPE. The quick brown fox jumps over the lazy dog.';
const UR_TEXT = 'سلام دنیا یہ ایک کتاب ہے';

let passed = 0;
function ok(name, fn) { return Promise.resolve().then(fn).then(() => { passed++; console.log('  PASS  ' + name); }); }

function fakeLocal(initial) {
  const m = new Map(Object.entries(initial || {}));
  return {
    get length() { return m.size; },
    key(i) { const ks = [...m.keys()]; return i < ks.length ? ks[i] : null; },
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { m.set(k, String(v)); },
    removeItem(k) { m.delete(k); },
    _map: m
  };
}
function fakeScheduler() {
  let pending = null;
  return {
    schedule(fn) { pending = fn; return 1; },
    cancel() { pending = null; },
    runPending() { const f = pending; pending = null; if (f) f(); },
    hasPending() { return !!pending; }
  };
}

(async () => {
  console.log('v1.1 — Book extraction (PDF / DOCX / TXT):');
  await ok('PDF: English text extracted exactly', async () => {
    const text = await Extract.extractText('pdf', fs.readFileSync(path.join(__dirname, 'fixtures', 'sample.pdf')));
    assert.ok(text.includes(EN_TEXT), 'missing English in: ' + JSON.stringify(text));
  });
  await ok('PDF: Urdu text extracted (fixture stores it in visual order — reversed)', async () => {
    const text = await Extract.extractText('pdf', fs.readFileSync(path.join(__dirname, 'fixtures', 'sample.pdf')));
    // fpdf2 has no bidi shaping, so the fixture's Urdu line is stored in
    // visual order; extraction returns it reversed. Reversing must give
    // back the exact known Urdu phrase, word for word.
    const reversed = text.split('').reverse().join('');
    assert.ok(reversed.includes(UR_TEXT), 'Urdu not found in PDF extraction: ' + JSON.stringify(text));
    assert.ok(text.includes('باتک'), 'reversed کتاب (باتک) missing — Urdu glyphs did not extract at all');
  });
  await ok('DOCX: English AND Urdu extracted in logical order', async () => {
    const text = await Extract.extractText('docx', fs.readFileSync(path.join(__dirname, 'fixtures', 'sample.docx')));
    assert.ok(text.includes(EN_TEXT), 'missing English in: ' + JSON.stringify(text));
    assert.ok(text.includes(UR_TEXT), 'missing Urdu in: ' + JSON.stringify(text));
  });
  await ok('TXT: extracted and normalised (blank lines collapsed)', async () => {
    const text = await Extract.extractText('.txt', Buffer.from('  line1  \n\n\n\n\nline2   with    spaces  '));
    assert.strictEqual(text, 'line1\n\nline2 with spaces');
  });
  await ok('unsupported extension throws a clear error', async () => {
    await assert.rejects(() => Extract.extractText('epub', Buffer.from('x')), /Unsupported file type/);
  });

  console.log('v1.1 — File-backed storage shim:');
  await ok('migration: v1.0 localStorage numitype_ data moves into the file store', () => {
    const saves = [], syncSaves = [];
    const bridge = { initial: {}, save: j => saves.push(j), saveSync: j => { syncSaves.push(j); return true; } };
    const local = fakeLocal({ numitype_settings: '{"theme":"dark"}', numitype_track: '"ur"', other_app_key: 'keep-out' });
    const sched = fakeScheduler();
    const store = createNumiStore({ bridge, local, schedule: sched.schedule, cancel: sched.cancel });
    assert.strictEqual(store.isFileBacked, true);
    assert.strictEqual(store.migrated, true);
    assert.strictEqual(store.getItem('numitype_settings'), '{"theme":"dark"}');
    assert.strictEqual(store.getItem('numitype_track'), '"ur"');
    assert.strictEqual(store.getItem('other_app_key'), null); // only numitype_ keys migrate
    assert.strictEqual(syncSaves.length, 1); // migrated data written to disk immediately
    const written = JSON.parse(syncSaves[0]);
    // v2.1: legacy keys are adopted by Profile 1 under scoped names
    assert.strictEqual(written.numitype_pf_p1_track, '"ur"');
    assert.ok(JSON.parse(written.numitype_profiles).list[0].id === 'p1');
  });
  await ok('set/get roundtrip + debounced async persist', () => {
    const saves = [];
    const bridge = { initial: { numitype_a: '1' }, save: j => saves.push(j), saveSync: () => true };
    const sched = fakeScheduler();
    const store = createNumiStore({ bridge, local: fakeLocal(), schedule: sched.schedule, cancel: sched.cancel });
    assert.strictEqual(store.migrated, false);
    store.setItem('numitype_b', '2');
    assert.strictEqual(store.getItem('numitype_b'), '2'); // in-memory immediately
    assert.strictEqual(saves.length, 0); // not yet persisted (debounced)
    assert.ok(sched.hasPending());
    sched.runPending();
    assert.strictEqual(saves.length, 1);
    assert.strictEqual(JSON.parse(saves[0]).numitype_b, '2');
    store.removeItem('numitype_b');
    assert.strictEqual(store.getItem('numitype_b'), null);
  });
  await ok('flush() persists synchronously and cancels the debounce', () => {
    const syncSaves = [];
    const bridge = { initial: {}, save: () => {}, saveSync: j => { syncSaves.push(j); return true; } };
    const sched = fakeScheduler();
    const store = createNumiStore({ bridge, local: fakeLocal(), schedule: sched.schedule, cancel: sched.cancel });
    // v2.1: creating the store writes the new profile registry immediately
    assert.strictEqual(syncSaves.length, 1);
    assert.ok(JSON.parse(syncSaves[0]).numitype_profiles);
    syncSaves.length = 0;
    store.setItem('numitype_c', '3');
    assert.ok(sched.hasPending());
    store.flush();
    assert.strictEqual(sched.hasPending(), false);
    assert.strictEqual(syncSaves.length, 1);
    assert.strictEqual(JSON.parse(syncSaves[0]).numitype_c, '3');
  });
  await ok('no migration when the file store already has data (file wins)', () => {
    const bridge = { initial: { numitype_x: 'from-file' }, save: () => {}, saveSync: () => true };
    const local = fakeLocal({ numitype_x: 'from-local', numitype_y: 'local-only' });
    const store = createNumiStore({ bridge, local, schedule: fakeScheduler().schedule, cancel: () => {} });
    assert.strictEqual(store.migrated, false);
    assert.strictEqual(store.getItem('numitype_x'), 'from-file');
    assert.strictEqual(store.getItem('numitype_y'), null);
  });
  await ok('browser fallback: no bridge -> delegates to real localStorage', () => {
    const local = fakeLocal();
    const store = createNumiStore({ bridge: null, local });
    assert.strictEqual(store.isFileBacked, false);
    store.setItem('numitype_z', '9');
    assert.strictEqual(local.getItem('numitype_z'), '9');
    assert.strictEqual(store.getItem('numitype_z'), '9');
    store.removeItem('numitype_z');
    assert.strictEqual(store.getItem('numitype_z'), null);
  });

  console.log('v1.1 — App icon:');
  await ok('icon.png is a real 512x512 PNG', () => {
    const buf = fs.readFileSync(path.join(ROOT, 'build', 'icon.png'));
    assert.deepStrictEqual([...buf.slice(0, 4)], [0x89, 0x50, 0x4E, 0x47]);
    assert.strictEqual(buf.readUInt32BE(16), 512);
    assert.strictEqual(buf.readUInt32BE(20), 512);
  });
  await ok('icon.ico contains the 7 required sizes (16..256)', () => {
    const buf = fs.readFileSync(path.join(ROOT, 'build', 'icon.ico'));
    assert.strictEqual(buf.readUInt16LE(0), 0);
    assert.strictEqual(buf.readUInt16LE(2), 1); // icon type
    const count = buf.readUInt16LE(4);
    assert.ok(count >= 7, 'only ' + count + ' images');
    const sizes = new Set();
    for (let i = 0; i < count; i++) {
      const w = buf[6 + i * 16];
      sizes.add(w === 0 ? 256 : w);
    }
    for (const s of [16, 24, 32, 48, 64, 128, 256]) assert.ok(sizes.has(s), 'missing size ' + s);
  });

  console.log('v1.1 — Embedded Urdu font + package wiring:');
  await ok('Noto Nastaliq Urdu TTF embedded (>500 KB, TrueType, OFL license alongside)', () => {
    const fontPath = path.join(ROOT, 'src', 'assets', 'fonts', 'NotoNastaliqUrdu.ttf');
    const buf = fs.readFileSync(fontPath);
    assert.ok(buf.length > 500 * 1024, 'only ' + buf.length + ' bytes');
    const magic = buf.readUInt32BE(0);
    assert.ok(magic === 0x00010000 || buf.toString('ascii', 0, 4) === 'OTTO' || buf.toString('ascii', 0, 4) === 'true',
      'not a TrueType/OpenType file, magic: ' + buf.toString('ascii', 0, 4));
    const ofl = fs.readFileSync(path.join(ROOT, 'src', 'assets', 'fonts', 'OFL.txt'), 'utf8');
    assert.ok(/Open Font License/i.test(ofl));
  });
  await ok('@font-face in styles.css points at the embedded file', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8');
    assert.ok(css.includes('@font-face'), 'no @font-face');
    assert.ok(css.includes('assets/fonts/NotoNastaliqUrdu.ttf'), 'font file not referenced');
    assert.ok(css.indexOf('@font-face') < css.indexOf('.urdu-text'), '@font-face should be declared before use');
  });
  await ok('package.json: version, runtime deps, icon + lib/** wired', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const preloadSrc = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
    const pv = /version: '([0-9.]+)'/.exec(preloadSrc);
    assert.ok(pv, 'preload version found');
    assert.strictEqual(pkg.version, pv[1]); // package.json and preload must agree
    assert.ok(pkg.dependencies && pkg.dependencies['pdf-parse'], 'pdf-parse must be a runtime dependency');
    assert.ok(pkg.dependencies && pkg.dependencies.mammoth, 'mammoth must be a runtime dependency');
    assert.strictEqual(pkg.build.win.icon, 'build/icon.ico');
    assert.strictEqual(pkg.build.nsis.installerIcon, 'build/icon.ico');
    assert.ok(pkg.build.files.includes('lib/**/*'), 'lib/** missing from build files');
    assert.ok(pkg.build.files.includes('src/**/*'), 'src/** missing from build files');
  });

  console.log('\nAll ' + passed + ' v1.1 tests passed.');
})().catch(e => { console.error('\nTEST FAILURE:', e); process.exit(1); });
