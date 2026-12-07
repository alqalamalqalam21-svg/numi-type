/* NUMI TYPE — v3.0 node tests: Endless Mode (newspaper bank, queue, analytics). */
'use strict';
const assert = require('assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');
const P = require('../src/phonetic.js');

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('  PASS  ' + name); }
// deterministic rand for shuffle tests
function lcg(seed) { let s = seed; return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

console.log('v3.0 — newspaper bank:');
t('English bank: 40+ paragraphs across all six sections', () => {
  assert.ok(D.EN_NEWS.length >= 40, 'count ' + D.EN_NEWS.length);
  const cats = {};
  D.EN_NEWS.forEach(x => { cats[x.cat] = (cats[x.cat] || 0) + 1; });
  ['News', 'Sports', 'Weather', 'City Life', 'Science', 'Business'].forEach(c => {
    assert.ok(cats[c] >= 5, c + ' has ' + (cats[c] || 0));
  });
});
t('English bank: every paragraph is plain-ASCII and typing-normalised already', () => {
  D.EN_NEWS.forEach(x => {
    assert.ok(!/[^\x00-\x7F]/.test(x.text), x.id + ' non-ascii');
    assert.strictEqual(E.normalizeForTyping(x.text, 'en'), x.text, x.id + ' changes under normalisation');
    const words = x.text.split(/\s+/).length;
    assert.ok(words >= 40 && words <= 110, x.id + ' words=' + words);
    assert.ok(x.title && x.title.length >= 8, x.id + ' headline');
  });
});
t('Roman Urdu bank: 10+ paragraphs, Latin-only and normalised', () => {
  assert.ok(D.RU_NEWS.length >= 10, 'count ' + D.RU_NEWS.length);
  D.RU_NEWS.forEach(x => {
    assert.ok(!/[^\x00-\x7F]/.test(x.text), x.id + ' non-ascii');
    assert.strictEqual(E.normalizeForTyping(x.text, 'en'), x.text, x.id + ' changes under normalisation');
  });
});
t('Urdu bank: every character is producible on the phonetic keyboard', () => {
  assert.ok(D.UR_NEWS.length >= 6, 'count ' + D.UR_NEWS.length);
  const ok = new Set();
  [P.MAP, P.PUNCT, P.DIGITS].forEach(tbl => Object.keys(tbl).forEach(k => tbl[k].split('').forEach(c => ok.add(c))));
  ok.add(' ');
  D.UR_NEWS.forEach(x => {
    const n = P.normalize(x.text);
    for (const ch of n) assert.ok(ok.has(ch), x.id + ' untypable U+' + ch.codePointAt(0).toString(16));
  });
});
t('all bank ids are unique across tracks', () => {
  const seen = new Set();
  D.EN_NEWS.concat(D.RU_NEWS, D.UR_NEWS).forEach(x => {
    assert.ok(!seen.has(x.id), 'dup ' + x.id);
    seen.add(x.id);
  });
});

console.log('v3.0 — endless queue:');
t('shuffleIndices returns a true permutation', () => {
  const out = E.shuffleIndices(10, lcg(42));
  assert.strictEqual(out.length, 10);
  assert.deepStrictEqual(out.slice().sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});
t('queue serves every item once before repeating', () => {
  const st = { order: null, pos: 0, last: -1 };
  const served = [];
  for (let i = 0; i < 6; i++) served.push(E.nextEndlessIndex(st, 6, lcg(7)));
  assert.deepStrictEqual(served.slice().sort((a, b) => a - b), [0, 1, 2, 3, 4, 5]);
});
t('reshuffle never serves the just-finished item first', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const st = { order: null, pos: 0, last: -1 };
    let last = -1;
    for (let i = 0; i < 4; i++) last = E.nextEndlessIndex(st, 4, lcg(seed * 100 + i));
    const firstOfNextCycle = E.nextEndlessIndex(st, 4, lcg(seed * 7 + 1));
    assert.notStrictEqual(firstOfNextCycle, last, 'seed ' + seed);
  }
});
t('queue handles a one-item bank and an empty bank', () => {
  const st = { order: null, pos: 0, last: -1 };
  assert.strictEqual(E.nextEndlessIndex(st, 1, lcg(3)), 0);
  assert.strictEqual(E.nextEndlessIndex(st, 1, lcg(3)), 0);
  assert.strictEqual(E.nextEndlessIndex({ order: null, pos: 0, last: -1 }, 0), -1);
});

console.log('v3.0 — endless analytics:');
t('totals add up across paragraphs', () => {
  const segs = [
    { target: 'aaaaaaaaaa', typed: 'aaaaaaaaaa', seconds: 10 },  // 10 correct
    { target: 'bbbbbbbbbb', typed: 'bbbbxbbbbb', seconds: 10 }   // 9 correct, 1 error
  ];
  const a = E.endlessAnalytics(segs, [], 20);
  assert.strictEqual(a.correctChars, 19);
  assert.strictEqual(a.typedChars, 20);
  assert.strictEqual(a.errors, 1);
  assert.strictEqual(a.accuracy, 95);
  // net wpm = (19/5) / (20/60) = 11.4 -> 11 ; raw = (20/5)/(20/60) = 12
  assert.strictEqual(a.wpm, 11);
  assert.strictEqual(a.rawWpm, 12);
  assert.strictEqual(a.segments.length, 2);
  assert.strictEqual(a.wrongKeys.b, 1); // wrong keys are counted by the expected character
  assert.strictEqual(a.topWrongKeys[0].key, 'b');
});
t('per-second pace spans the whole session and is monotonic', () => {
  const log = [];
  for (let i = 0; i < 30; i++) log.push({ t: i * 200, pos: i % 10, exp: 'a', ok: true });
  const segs = [{ target: 'a'.repeat(30), typed: 'a'.repeat(30), seconds: 6 }];
  const a = E.endlessAnalytics(segs, log, 6);
  assert.ok(a.perSecond.length >= 6);
  for (let i = 1; i < a.pace.length; i++) assert.ok(a.pace[i] >= a.pace[i - 1]);
  assert.strictEqual(a.pace[a.pace.length - 1], 30);
  assert.ok(a.consistency >= 0 && a.consistency <= 100);
});
t('empty session is safe (no NaN, accuracy 100)', () => {
  const a = E.endlessAnalytics([], [], 1);
  assert.strictEqual(a.wpm, 0);
  assert.strictEqual(a.accuracy, 100);
  assert.strictEqual(a.typedChars, 0);
});

console.log('\nAll ' + passed + ' v3.0 tests passed.');
