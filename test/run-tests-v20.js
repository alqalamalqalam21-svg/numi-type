/* NUMI TYPE — v2.0 node tests: session analytics + new content integrity. */
'use strict';
const assert = require('assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('  PASS  ' + name); }

console.log('v2.0 — analytics:');
t('analyzeSession: raw WPM counts every key, net counts correct only', () => {
  const target = 'aaaaaaaaaa'; // 10 chars
  const typed = 'aaaaabaaaa';  // 9 correct, 1 wrong
  const log = typed.split('').map((ch, i) => ({ t: i * 1000, pos: i, exp: 'a', ok: ch === 'a' }));
  const a = E.analyzeSession(target, typed, log, 10);
  // 10 seconds: raw = (10/5)/(10/60) = 12, net = (9/5)/(10/60) = 10.8 -> 11
  assert.strictEqual(a.rawWpm, 12);
  assert.strictEqual(a.netWpm, 11);
});
t('analyzeSession: per-second pace is cumulative and monotonic', () => {
  const target = 'x'.repeat(60);
  const log = [];
  for (let i = 0; i < 60; i++) log.push({ t: i * 100, pos: i, exp: 'x', ok: true });
  const a = E.analyzeSession(target, target, log, 6);
  assert.ok(a.perSecond.length >= 6);
  for (let i = 1; i < a.pace.length; i++) assert.ok(a.pace[i] >= a.pace[i - 1]);
  assert.strictEqual(a.pace[a.pace.length - 1], 60);
});
t('analyzeSession: wrong bigrams are found from the target context', () => {
  const target = 'the cat';
  const typed = 'txe cat';
  const log = typed.split('').map((ch, i) => ({ t: i * 200, pos: i, exp: target[i], ok: ch === target[i] }));
  const a = E.analyzeSession(target, typed, log, 2);
  assert.ok(a.wrongBigrams.some(b => b.key === 'th'));
});
t('analyzeSession: steady typing scores high consistency, bursty scores lower', () => {
  const mk = (times) => times.map((ms, i) => ({ t: ms, pos: i, exp: 'a', ok: true }));
  const target = 'a'.repeat(40);
  const steady = E.analyzeSession(target, target, mk(Array.from({ length: 40 }, (_, i) => i * 250)), 10);
  const burstyTimes = [];
  for (let i = 0; i < 20; i++) burstyTimes.push(i * 50);            // 20 keys in 1s
  for (let i = 20; i < 40; i++) burstyTimes.push(1000 + (i - 20) * 450); // then slow
  const bursty = E.analyzeSession(target, target, mk(burstyTimes), 10);
  assert.ok(steady.consistency >= bursty.consistency, steady.consistency + ' vs ' + bursty.consistency);
});
t('analyzeSession: key latency averages per expected key', () => {
  const log = [
    { t: 0, pos: 0, exp: 'a', ok: true },
    { t: 300, pos: 1, exp: 'z', ok: true },
    { t: 400, pos: 2, exp: 'a', ok: true },
    { t: 700, pos: 3, exp: 'z', ok: true }
  ];
  const a = E.analyzeSession('azaz', 'azaz', log, 1);
  const z = a.keyLatency.find(k => k.key === 'z');
  assert.ok(z && z.ms === 300, JSON.stringify(a.keyLatency));
});

console.log('v2.0 — content:');
t('Roman Urdu track content exists and is Latin-only', () => {
  assert.ok(D.RU_LESSONS.length >= 8 && D.RU_PARAGRAPHS.length >= 5 && D.RU_STORIES.length >= 1);
  const all = D.RU_LESSONS.concat(D.RU_PARAGRAPHS).map(x => x.text).join(' ');
  assert.ok(!/[^\x00-\x7F]/.test(all), 'RU content must be plain Latin (keyboard-typable)');
});
t('quotes and code snippets are present and typable', () => {
  assert.ok(D.QUOTES.length >= 10 && D.QUOTES_RU.length >= 4);
  ['python', 'javascript', 'cpp', 'html'].forEach(lang => {
    assert.ok(D.CODE_SNIPPETS[lang].length >= 3, lang);
    D.CODE_SNIPPETS[lang].forEach(s => assert.ok(!/[^\x00-\x7F]/.test(s.replace(/\\n/g, '')), lang + ' ascii'));
  });
  assert.ok(D.COMMON_WORDS.length >= 200);
});

console.log('\nAll ' + passed + ' v2.0 tests passed.');
