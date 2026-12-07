/* NUMI TYPE — v4.0 tests (node). Run via: npm test (last suite)
 * Covers the v4.0 changes:
 *  (a) Roman Urdu track + Book Mode are gone from the shipped data/code
 *  (b) Monkeytype word generation: counts, punctuation + numbers toggles
 *  (c) TypingClub lesson stars + thresholds
 *  (d) Profile statistics computed from stored session history
 *  (e) Cloud sync stub: unconfigured by default, local stays in charge
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const Engine = require('../src/engine.js');
const Data = require('../src/data.js');
const CloudConfig = require('../src/cloud-config.js');
const Sync = require('../src/sync.js');

let passed = 0;
function ok(name, fn) { return Promise.resolve().then(fn).then(() => { passed++; console.log('  PASS  ' + name); }); }

// Deterministic rand: cycles through the given values.
function cycler(vals) { let i = 0; return () => vals[i++ % vals.length]; }

(async () => {
  console.log('v4.0 — (a) Removals:');
  await ok('data.js exports no Roman Urdu content any more', () => {
    for (const k of ['RU_LESSONS', 'RU_PARAGRAPHS', 'RU_STORIES', 'RU_NEWS', 'QUOTES_RU']) {
      assert.strictEqual(Data[k], undefined, k + ' still exported');
    }
    assert.ok(Data.EN_LESSONS.length >= 28 && Data.UR_LESSONS.length >= 10, 'kept tracks lost lessons');
    assert.ok(Data.EN_CLERK.length === 16, 'Junior Clerk pack must stay at 16 documents');
  });
  await ok('app sources contain no Book Mode / Roman Urdu wiring', () => {
    const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
    const html = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.html'), 'utf8');
    const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
    const preload = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
    assert.ok(!app.includes('renderBooks'), 'renderBooks still in app.js');
    assert.ok(!app.includes("track === 'ru'"), "ru branch still in app.js");
    assert.ok(!html.includes('data-nav="books"'), 'books nav still in index.html');
    assert.ok(!main.includes('pick-and-extract'), 'extract IPC still in main.js');
    assert.ok(!preload.includes('numiFiles'), 'numiFiles bridge still in preload.js');
    assert.ok(!fs.existsSync(path.join(__dirname, '..', 'lib', 'extract.js')), 'lib/extract.js still exists');
  });
  await ok('index.html loads the cloud config + sync stub before app.js', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.html'), 'utf8');
    assert.ok(html.includes('cloud-config.js') && html.includes('sync.js'), 'cloud scripts missing');
    assert.ok(html.indexOf('sync.js') < html.indexOf('app.js'), 'sync.js must load before app.js');
    assert.ok(html.includes('data-nav="profile"') && html.includes('data-nav="account"'), 'profile/account nav missing');
  });

  console.log('v4.0 — (b) Word generation (Monkeytype system):');
  const POOL = ['the', 'quick', 'brown', 'fox', 'jumps', 'over', 'lazy', 'dog'];
  await ok('plain generation: exact word count, pool words only, no punctuation or digits', () => {
    const text = Engine.generateWords(POOL, 50, {}, cycler([0.13, 0.57, 0.91, 0.34]));
    const words = text.split(' ');
    assert.strictEqual(words.length, 50);
    words.forEach(w => assert.ok(POOL.includes(w), 'unexpected token: ' + w));
  });
  await ok('punctuation on: capitals + sentence punctuation appear, ends with a full stop', () => {
    const text = Engine.generateWords(POOL, 60, { punctuation: true }, cycler([0.05, 0.5, 0.99, 0.2, 0.75]));
    assert.ok(/[.,!?;:]/.test(text), 'no punctuation in: ' + text);
    assert.ok(/^[A-Z]/.test(text), 'first word not capitalised: ' + text);
    assert.ok(/\.$/.test(text), 'text must end with a full stop: ' + text);
    assert.ok(!/[0-9]/.test(text), 'digits leaked in without the numbers toggle');
  });
  await ok('numbers on: number tokens are inserted, roughly 1 in 8 words', () => {
    let seed = 1234567;
    const lcg = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const text = Engine.generateWords(POOL, 200, { numbers: true }, lcg);
    const nums = text.split(' ').filter(w => /^[0-9]+$/.test(w));
    assert.ok(nums.length >= 5 && nums.length <= 55, 'implausible number count: ' + nums.length);
    nums.forEach(n => { const v = parseInt(n, 10); assert.ok(v >= 10 && v <= 999, 'number out of range: ' + n); });
  });
  await ok('both toggles together: numbers stay un-punctuated except a possible final stop', () => {
    const text = Engine.generateWords(POOL, 40, { punctuation: true, numbers: true }, cycler([0.02, 0.5, 0.15, 0.85]));
    const words = text.split(' ');
    words.slice(0, -1).forEach(w => assert.ok(!/^[0-9]+[.!?;:,]$/.test(w), 'number token carries punctuation: ' + w));
  });

  console.log('v4.0 — (c) Lesson stars:');
  await ok('star thresholds: pass gate, then accuracy + WPM steps', () => {
    assert.strictEqual(Engine.lessonStars(89, 60), 0);   // not passed
    assert.strictEqual(Engine.lessonStars(90, 5), 1);    // passed
    assert.strictEqual(Engine.lessonStars(94, 30), 1);   // fast but under 95%
    assert.strictEqual(Engine.lessonStars(95, 11), 1);   // accurate but under 12 WPM
    assert.strictEqual(Engine.lessonStars(95, 12), 2);
    assert.strictEqual(Engine.lessonStars(97, 40), 2);   // under 98%
    assert.strictEqual(Engine.lessonStars(98, 21), 2);   // under 22 WPM
    assert.strictEqual(Engine.lessonStars(98, 22), 3);
    assert.strictEqual(Engine.lessonStars(100, 80), 3);
  });

  console.log('v4.0 — (d) Profile statistics:');
  const NOW = new Date('2026-12-08T12:00:00').getTime();
  const day = 86400000;
  const mk = (agoDays, wpm, acc, sec, kind) => ({ date: NOW - agoDays * day, kind: kind || 'speedtest', title: 'T', wpm, accuracy: acc, seconds: sec, correctChars: 500, errors: 3, wrongKeys: {} });
  await ok('profileStats aggregates totals, best, last-10 average, accuracy, recent table', () => {
    const list = [];
    for (let i = 0; i < 12; i++) list.push(mk(11 - i, 40 + i, 90 + (i % 5), 60));
    const ps = Engine.profileStats(list, NOW);
    assert.strictEqual(ps.totalTests, 12);
    assert.strictEqual(ps.totalSec, 720);
    assert.strictEqual(ps.bestWpm, 51);
    assert.strictEqual(ps.avgWpmLast10, Math.round((42 + 43 + 44 + 45 + 46 + 47 + 48 + 49 + 50 + 51) / 10));
    assert.strictEqual(ps.recent.length, 10);
    assert.strictEqual(ps.recent[0].wpm, 51); // newest first
    assert.strictEqual(ps.byDay.length, 14);
    assert.strictEqual(ps.byDay[13].tests, 1); // today
    assert.strictEqual(ps.byDay[13].wpm, 51);
  });
  await ok('profileStats handles an empty history without throwing', () => {
    const ps = Engine.profileStats([], NOW);
    assert.strictEqual(ps.totalTests, 0);
    assert.strictEqual(ps.bestWpm, 0);
    assert.strictEqual(ps.avgWpmLast10, 0);
    assert.deepStrictEqual(ps.recent, []);
    assert.strictEqual(ps.byDay.length, 14);
  });
  await ok('profileStats streak counts consecutive days up to today', () => {
    const ps = Engine.profileStats([mk(0, 40, 95, 60), mk(1, 40, 95, 60), mk(2, 40, 95, 60), mk(5, 40, 95, 60)], NOW);
    assert.strictEqual(ps.streak, 3);
  });

  console.log('v4.0 — (e) Cloud sync stub (Phase 5, code side only):');
  await ok('config ships empty and sync reports not-configured', async () => {
    assert.strictEqual(CloudConfig.SUPABASE_URL, '');
    assert.strictEqual(CloudConfig.SUPABASE_ANON_KEY, '');
    assert.strictEqual(Sync.isConfigured(), false);
    assert.ok(/not set up/i.test(Sync.status()));
    const res = await Sync.syncNow();
    assert.deepStrictEqual(res, { ok: false, reason: 'not-configured' });
  });

  console.log('\nAll ' + passed + ' v4.0 tests passed.');
})().catch(e => { console.error('\nTEST FAILURE:', e); process.exit(1); });
