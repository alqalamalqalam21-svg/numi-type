/* NUMI TYPE — v1.2 tests (node). Run via: npm test (third suite)
 * Covers the AUDIT P1/P2 fixes:
 *  (a) torture test — untypable characters can never survive normalisation
 *  (b) pass gate (95% typed to count, 90% accuracy to pass)
 *  (c) day-streak computation from session dates
 *  (d) content counts (EN lessons >= 28, EN stories >= 5)
 *  (e) Urdu lessons practise ، ؟ and teach the real Urdu digits
 *  (f) data store: .bak rotation, corruption recovery, per-key saves,
 *      export/import validation (lib/datastore.js)
 *  (g) import size guard (lib/extract.js) + missing-punctuation grammar rule
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const Phonetic = require('../src/phonetic.js');
const Engine = require('../src/engine.js');
const Grammar = require('../src/grammar.js');
const Data = require('../src/data.js');
const Extract = require('../lib/extract.js');
const { createDataStore } = require('../lib/datastore.js');
const { createNumiStore } = require('../src/storage.js');

let passed = 0;
function ok(name, fn) { return Promise.resolve().then(fn).then(() => { passed++; console.log('  PASS  ' + name); }); }

// Every character of `t` must be producible by the phonetic map (or be a
// space / part of a 2-codepoint aspirate value).
function assertUrduTypable(t, label) {
  const singles = new Set(), pairs = new Set();
  Object.values(Phonetic.MAP).forEach(v => (v.length === 2 ? pairs : singles).add(v));
  Object.values(Phonetic.PUNCT).forEach(v => singles.add(v));
  Object.values(Phonetic.DIGITS).forEach(v => singles.add(v));
  for (const ch of Phonetic.IDENTITY) singles.add(ch);
  singles.add(' ');
  let i = 0;
  while (i < t.length) {
    if (pairs.has(t.substr(i, 2))) { i += 2; continue; }
    if (singles.has(t[i])) { i += 1; continue; }
    throw new Error(label + ': untypable char U+' + t.codePointAt(i).toString(16) +
      ' (' + t[i] + ') at ' + i + ' in: ' + JSON.stringify(t.slice(0, 60)));
  }
}

(async () => {
  console.log('v1.2 — (a) Torture test: nothing untypable survives normalisation:');
  await ok('English: curly quotes/dashes/ellipsis/NBSP all become plain ASCII', () => {
    const raw = '‘Hello’ — she said… “it’s ﬁne”\u00A0– really «yes»';
    const out = Engine.normalizeForTyping(raw, 'en');
    for (const ch of out) {
      assert.ok(ch.codePointAt(0) < 128, 'non-ASCII survived: U+' + ch.codePointAt(0).toString(16) + ' in ' + JSON.stringify(out));
    }
    assert.ok(out.includes("'Hello'"), 'curly single quotes not converted: ' + out);
    assert.ok(out.includes('"'), 'curly double quotes not converted: ' + out);
    assert.ok(out.includes('...'), 'ellipsis not converted: ' + out);
    assert.ok(!out.includes('—') && !out.includes('–'), 'dash survived: ' + out);
  });
  await ok('Urdu: torture string fully typable after Phonetic.normalize', () => {
    // curly quotes, em dash, ellipsis, Urdu + Arabic-Indic + ASCII digits,
    // diacritics (zabar/shadda), tatweel, : ؛ « » ( ) - ، ؟ and more
    const raw = '“سَلَام” — دنیا… سال ۲۰۲۶ و ١٢٣ و 2026: قیمت (۵۰٪)؛ «کتاب» - اچّھا، ٹھیک ہے؟ ء';
    const out = Phonetic.normalize(raw);
    assertUrduTypable(out, 'Phonetic.normalize');
    assert.ok(!/[\u0640\u064B-\u0652\u0670]/.test(out), 'diacritic/tatweel survived: ' + JSON.stringify(out));
    assert.ok(out.includes('۲۰۲۶'), 'Urdu digits missing: ' + out);
    assert.ok(out.includes('۱۲۳'), 'Arabic-Indic digits not converted to Urdu digits: ' + out);
  });
  await ok('Urdu: same torture string fully typable after Engine.normalizeForTyping(ur)', () => {
    const raw = '“سَلَام” — دنیا… سال ۲۰۲۶ و ١٢٣ و 2026: قیمت (۵۰٪)؛ «کتاب» - اچّھا، ٹھیک ہے؟';
    assertUrduTypable(Engine.normalizeForTyping(raw, 'ur'), 'Engine.normalizeForTyping');
  });
  await ok('Urdu digits are typable: number keys produce ۰۱۲۳۴۵۶۷۸۹', () => {
    assert.strictEqual(Phonetic.typeString('0123456789'), '۰۱۲۳۴۵۶۷۸۹');
    assert.strictEqual(Phonetic.keyForChar('۵'), '5');
  });
  await ok('Urdu punctuation keys: = ؛, + ٪, < «, > », colon/brackets/dash type as themselves', () => {
    assert.strictEqual(Phonetic.convert('='), '؛');
    assert.strictEqual(Phonetic.convert('+'), '٪');
    assert.strictEqual(Phonetic.convert('<'), '«');
    assert.strictEqual(Phonetic.convert('>'), '»');
    for (const ch of [':', '(', ')', '-', '/', "'", '"']) {
      assert.strictEqual(Phonetic.convert(ch), ch, ch + ' not typable');
      assert.strictEqual(Phonetic.keyForChar(ch), ch, 'no key for ' + ch);
    }
  });

  console.log('v1.2 — (b) Pass gate (95% counts, +90% accuracy passes):');
  await ok('full text + 100% = counted + passed', () => {
    assert.deepStrictEqual(Engine.passGate(100, 100, 100), { counted: true, passed: true });
  });
  await ok('exactly 95% typed + 90% accuracy = counted + passed', () => {
    assert.deepStrictEqual(Engine.passGate(95, 100, 90), { counted: true, passed: true });
  });
  await ok('94% typed + 100% accuracy = practice only (the old 1-char exploit is dead)', () => {
    assert.deepStrictEqual(Engine.passGate(94, 100, 100), { counted: false, passed: false });
    assert.deepStrictEqual(Engine.passGate(1, 100, 100), { counted: false, passed: false });
  });
  await ok('100% typed + 89% accuracy = counted but NOT passed', () => {
    assert.deepStrictEqual(Engine.passGate(100, 100, 89), { counted: true, passed: false });
  });

  console.log('v1.2 — (c) Day streak from session dates:');
  const NOW = new Date(2026, 0, 10, 12, 0, 0).getTime(); // Sat 10 Jan 2026, noon
  const day = (back, h) => new Date(2026, 0, 10 - back, h || 9).getTime();
  await ok('today + yesterday + day before = streak 3', () => {
    assert.strictEqual(Engine.computeStreak([day(0), day(1), day(2)], NOW), 3);
  });
  await ok('gap yesterday, session today only = streak 1', () => {
    assert.strictEqual(Engine.computeStreak([day(0), day(2)], NOW), 1);
  });
  await ok('no session today but yesterday + day before = streak 2 (still alive)', () => {
    assert.strictEqual(Engine.computeStreak([day(1), day(2)], NOW), 2);
  });
  await ok('last session 3 days ago = streak 0; no sessions = 0', () => {
    assert.strictEqual(Engine.computeStreak([day(3)], NOW), 0);
    assert.strictEqual(Engine.computeStreak([], NOW), 0);
  });
  await ok('level: 0 words = L1, 999 = L1, 1000 = L2, 2500 = L3 with 500 into level', () => {
    assert.strictEqual(Engine.levelInfo(0).level, 1);
    assert.strictEqual(Engine.levelInfo(999).level, 1);
    assert.strictEqual(Engine.levelInfo(1000).level, 2);
    const l3 = Engine.levelInfo(2500);
    assert.strictEqual(l3.level, 3); assert.strictEqual(l3.intoLevel, 500); assert.strictEqual(l3.pct, 50);
  });
  await ok('weekly data: 7 days, words/minutes land on the right days', () => {
    const sessions = [
      { date: day(0), correctChars: 250, seconds: 600 },  // today: 50 words, 10 min
      { date: day(6), correctChars: 50, seconds: 120 }    // 6 days ago: 10 words, 2 min
    ];
    const w = Engine.weeklyData(sessions, NOW);
    assert.strictEqual(w.length, 7);
    assert.strictEqual(w[6].words, 50); assert.strictEqual(w[6].minutes, 10);
    assert.strictEqual(w[0].words, 10); assert.strictEqual(w[0].minutes, 2);
    assert.strictEqual(w[3].words, 0);
  });

  console.log('v1.2 — (d) Content counts:');
  await ok('English lessons >= 28 and English stories >= 5 (3 chapters each)', () => {
    assert.ok(Data.EN_LESSONS.length >= 28, 'EN lessons: ' + Data.EN_LESSONS.length);
    assert.ok(Data.EN_STORIES.length >= 5, 'EN stories: ' + Data.EN_STORIES.length);
    Data.EN_STORIES.forEach(s => assert.ok(s.chapters.length >= 3, s.id + ' chapters: ' + s.chapters.length));
  });
  await ok('all new English lesson/story text is plain ASCII', () => {
    const texts = Data.EN_LESSONS.map(l => l.text)
      .concat(Data.EN_STORIES.reduce((a, s) => a.concat(s.chapters.map(c => c.text)), []));
    for (const t of texts) assert.ok(!/[^\x20-\x7E]/.test(t), 'non-ASCII in: ' + t.slice(0, 40));
  });
  await ok('Lesson 10 sentence starts are capitalised (audit defect fixed)', () => {
    const l10 = Data.EN_LESSONS.find(l => l.id === 'en-l10');
    assert.ok(l10.text.startsWith('Call me'), l10.text);
    assert.ok(!/\. [a-z]/.test(l10.text), 'lowercase sentence start remains: ' + l10.text);
  });

  console.log('v1.2 — (e) Urdu practice coverage:');
  await ok('Urdu lessons practise ، (comma) and ؟ (question mark)', () => {
    const all = Data.UR_LESSONS.map(l => l.text).join(' ');
    assert.ok(all.includes('،'), 'no ، in Urdu lessons');
    assert.ok(all.includes('؟'), 'no ؟ in Urdu lessons');
  });
  await ok('Urdu digits lesson teaches the actual digits ۰۱۲۳۴۵۶۷۸۹', () => {
    const digitsLesson = Data.UR_LESSONS.find(l => l.id === 'ur-l10');
    assert.ok(digitsLesson, 'ur-l10 missing');
    for (const d of '۰۱۲۳۴۵۶۷۸۹') assert.ok(digitsLesson.text.includes(d), 'digit ' + d + ' missing');
  });

  console.log('v1.2 — (f) Data store safety (backup, recovery, per-key saves):');
  await ok('.bak rotation: second save backs up the first; corrupt main recovers from .bak', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-ds-'));
    const ds = createDataStore(dir);
    ds.save({ numitype_a: '"one"' });
    ds.save({ numitype_a: '"two"' });
    assert.strictEqual(JSON.parse(fs.readFileSync(ds.bakPath, 'utf8')).numitype_a, '"one"');
    assert.strictEqual(JSON.parse(fs.readFileSync(ds.filePath, 'utf8')).numitype_a, '"two"');
    fs.writeFileSync(ds.filePath, '{corrupt json!!!', 'utf8');
    const ds2 = createDataStore(dir); // fresh instance = fresh process view
    const res = ds2.load();
    assert.strictEqual(res.recovered, true);
    assert.strictEqual(res.data.numitype_a, '"one"'); // last GOOD data, not {}
    // and the main file was restored to valid JSON
    assert.strictEqual(JSON.parse(fs.readFileSync(ds.filePath, 'utf8')).numitype_a, '"one"');
  });
  await ok('per-key saves merge without touching other keys; null deletes', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-ds-'));
    const ds = createDataStore(dir);
    ds.save({ numitype_books: '"BIG"', numitype_progress: '"p1"' });
    ds.saveKeys({ numitype_progress: '"p2"' });
    let onDisk = JSON.parse(fs.readFileSync(ds.filePath, 'utf8'));
    assert.strictEqual(onDisk.numitype_progress, '"p2"');
    assert.strictEqual(onDisk.numitype_books, '"BIG"'); // untouched, not re-sent
    ds.saveKeys({ numitype_books: null });
    onDisk = JSON.parse(fs.readFileSync(ds.filePath, 'utf8'));
    assert.ok(!('numitype_books' in onDisk));
  });
  await ok('export writes a readable copy; import validates shape and rejects junk', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-ds-'));
    const ds = createDataStore(dir);
    ds.save({ numitype_x: '"42"' });
    const exp = path.join(dir, 'export.json');
    ds.exportTo(exp);
    assert.strictEqual(JSON.parse(fs.readFileSync(exp, 'utf8')).numitype_x, '"42"');
    const ds2 = createDataStore(fs.mkdtempSync(path.join(os.tmpdir(), 'numi-ds-')));
    const imported = ds2.importFrom(exp);
    assert.strictEqual(imported.numitype_x, '"42"');
    const junk = path.join(dir, 'junk.json');
    fs.writeFileSync(junk, '{"evil": 123}', 'utf8');
    assert.throws(() => ds2.importFrom(junk), /not valid NUMI TYPE data/);
    fs.writeFileSync(junk, 'not json at all', 'utf8');
    assert.throws(() => ds2.importFrom(junk), /not valid NUMI TYPE data/);
  });
  await ok('storage shim: per-key bridge receives ONLY the changed keys', () => {
    const keySaves = [];
    const bridge = {
      initial: { numitype_books: '"BIG"', numitype_progress: '"p1"' },
      save: () => { throw new Error('full save must not be used when saveKeys exists'); },
      saveSync: () => { throw new Error('full saveSync must not be used when saveKeysSync exists'); },
      saveKeys: c => keySaves.push(c),
      saveKeysSync: c => { keySaves.push(c); return true; },
      recovered: true
    };
    let pending = null;
    const store = createNumiStore({ bridge, local: null, schedule: fn => { pending = fn; return 1; }, cancel: () => { pending = null; } });
    assert.strictEqual(store.recovered, true); // recovery flag is surfaced
    // v2.1: the one-time profile adoption is written synchronously at startup
    assert.ok(keySaves.some(function (c) { return !!c.numitype_profiles; }), 'profile registry persisted');
    keySaves.length = 0;
    store.setItem('numitype_progress', '"p2"');
    assert.strictEqual(keySaves.length, 0); // debounced
    pending();
    assert.strictEqual(keySaves.length, 1);
    assert.deepStrictEqual(keySaves[0], { numitype_pf_p1_progress: '"p2"' }); // books NOT re-sent
    store.flush();
  });

  console.log('v1.2 — (g) Import guard + grammar rule + copy-mode notes:');
  await ok('extract: text over 5M chars is rejected with a clear message', async () => {
    const big = Buffer.from('word '.repeat(1100000)); // 5.5M chars of .txt
    await assert.rejects(() => Extract.extractText('txt', big), /too much text/);
  });
  await ok('grammar: missing end punctuation detected, fixed, and named', () => {
    const text = 'I went to school and played with my friends';
    const issue = Grammar.check(text).find(i => i.rule === 'Missing end punctuation');
    assert.ok(issue, 'rule did not fire');
    assert.strictEqual(Grammar.applyFix(text, issue), text + '.');
    assert.strictEqual(Grammar.check('This ends properly.').filter(i => i.rule === 'Missing end punctuation').length, 0);
    assert.strictEqual(Grammar.check('Short note').filter(i => i.rule === 'Missing end punctuation').length, 0); // <3 words: no nag
  });
  await ok('grammar: every issue carries a rule name for the history', () => {
    const issues = Grammar.check('i have a apple. teh cat is happy');
    assert.ok(issues.length > 0);
    issues.forEach(i => assert.ok(i.rule && i.rule.length > 1, 'issue without rule: ' + JSON.stringify(i)));
  });
  await ok('copy-mode notes: missed capitals and punctuation are counted', () => {
    const notes = Engine.copyModeNotes('Ali is Happy. Sara, come here!', 'ali is happy. sara come here!');
    assert.ok(notes.capitals.some(c => c.char === 'A'), JSON.stringify(notes));
    assert.ok(notes.capitals.some(c => c.char === 'H'), JSON.stringify(notes));
    assert.ok(notes.punctuation.some(c => c.char === ','), JSON.stringify(notes));
  });

  console.log('\nAll ' + passed + ' v1.2 tests passed.');
})().catch(e => { console.error('\nTEST FAILURE:', e); process.exit(1); });
