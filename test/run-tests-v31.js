/* NUMI TYPE — v3.1 node tests: Junior Clerk pack (bank + exam verdict). */
'use strict';
const assert = require('assert');
const E = require('../src/engine.js');
const D = require('../src/data.js');

let passed = 0;
function t(name, fn) { fn(); passed++; console.log('  PASS  ' + name); }
function words(text) { return text.split(/\s+/).filter(Boolean).length; }

console.log('v3.1 — Junior Clerk bank:');
t('bank holds at least 12 documents with unique ids', () => {
  assert.ok(Array.isArray(D.EN_CLERK), 'EN_CLERK missing');
  assert.ok(D.EN_CLERK.length >= 12, 'count ' + D.EN_CLERK.length);
  const seen = new Set();
  D.EN_CLERK.forEach(d => {
    assert.ok(!seen.has(d.id), 'dup id ' + d.id);
    seen.add(d.id);
    assert.ok(d.title && d.title.length >= 8, d.id + ' title');
    assert.ok(typeof d.text === 'string' && d.text.length > 0, d.id + ' text');
  });
});
t('bank composition: 6+ letters, 5+ official documents, 3+ passages', () => {
  const byType = {};
  D.EN_CLERK.forEach(d => { byType[d.type] = (byType[d.type] || 0) + 1; });
  assert.ok((byType['Letter'] || 0) >= 6, 'letters ' + (byType['Letter'] || 0));
  assert.ok((byType['Official Document'] || 0) >= 5, 'docs ' + (byType['Official Document'] || 0));
  assert.ok((byType['Passage'] || 0) >= 3, 'passages ' + (byType['Passage'] || 0));
});
t('required documents are present (job/leave/certificate/complaint letters, memo, order, notice, minutes, email, report)', () => {
  const titles = D.EN_CLERK.map(d => d.title).join(' | ');
  ['Junior Clerk', 'Leave', 'Character Certificate', 'Complaint', 'Memorandum', 'Office Order', 'Circular', 'Minutes', 'Email', 'Progress Report'].forEach(k => {
    assert.ok(titles.indexOf(k) >= 0, 'missing document about: ' + k);
  });
});
t('every document is long enough for a real test', () => {
  D.EN_CLERK.forEach(d => {
    const w = words(d.text);
    assert.ok(w >= 100, d.id + ' too short: ' + w + ' words');
    if (d.type === 'Letter') assert.ok(w >= 120 && w <= 210, d.id + ' letter words=' + w);
    if (d.type === 'Passage') assert.ok(w >= 150 && w <= 260, d.id + ' passage words=' + w);
  });
});
t('every text is plain ASCII and typing-normalised already', () => {
  D.EN_CLERK.forEach(d => {
    assert.ok(!/[^\x00-\x7F]/.test(d.text), d.id + ' non-ascii');
    assert.ok(d.text.indexOf('\n') < 0, d.id + ' contains a line break');
    assert.strictEqual(E.normalizeForTyping(d.text, 'en'), d.text, d.id + ' changes under normalisation');
  });
});
t('letters close formally and the bank breathes Pakistan office English', () => {
  const letters = D.EN_CLERK.filter(d => d.type === 'Letter');
  letters.forEach(d => {
    assert.ok(/Yours (faithfully|obediently)/.test(d.text), d.id + ' has no formal closing');
    assert.ok(/Subject:/.test(d.text), d.id + ' has no Subject line');
  });
  const all = D.EN_CLERK.map(d => d.text).join(' ');
  ['Pakistan', 'BPS-11', 'Lahore', 'the undersigned'].forEach(k => {
    assert.ok(all.indexOf(k) >= 0, 'bank never mentions: ' + k);
  });
});

console.log('v3.1 — Junior Clerk exam verdict:');
t('benchmark is the Junior Clerk requirement of 30 net WPM', () => {
  assert.strictEqual(E.CLERK_PASS_WPM, 30);
  assert.strictEqual(E.clerkVerdict(45, 97).required, 30);
});
t('verdict threshold: 29 fails, 30 passes, above passes', () => {
  assert.strictEqual(E.clerkVerdict(0, 100).passed, false);
  assert.strictEqual(E.clerkVerdict(29, 99).passed, false);
  assert.strictEqual(E.clerkVerdict(29.4, 99).passed, false);
  assert.strictEqual(E.clerkVerdict(30, 90).passed, true);
  assert.strictEqual(E.clerkVerdict(31, 85).passed, true);
  assert.strictEqual(E.clerkVerdict(58, 96).passed, true);
});
t('verdict judges NET wpm from computeStats (correct characters only)', () => {
  // 150 correct chars in 60s = (150/5)/1 = 30 net WPM exactly -> PASS,
  // even with extra wrong characters typed on top.
  const target = 'a'.repeat(200);
  const typed = 'a'.repeat(150) + 'x'.repeat(50);
  const st = E.computeStats(target, typed, 60);
  assert.strictEqual(st.wpm, 30);
  assert.strictEqual(E.clerkVerdict(st.wpm, st.accuracy).passed, true);
  // Same gross speed but half the characters wrong -> net 15 -> TRY AGAIN.
  const typed2 = 'a'.repeat(75) + 'x'.repeat(75);
  const st2 = E.computeStats(target, typed2, 60);
  assert.strictEqual(st2.wpm, 15);
  assert.strictEqual(E.clerkVerdict(st2.wpm, st2.accuracy).passed, false);
});
t('verdict is safe on empty or junk input', () => {
  assert.strictEqual(E.clerkVerdict(undefined, undefined).passed, false);
  assert.strictEqual(E.clerkVerdict('abc', 50).passed, false);
  assert.strictEqual(E.clerkVerdict(30, undefined).netWpm, 30);
});

console.log('\nAll ' + passed + ' v3.1 tests passed.');
