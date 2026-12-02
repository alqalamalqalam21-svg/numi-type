/* NUMI TYPE — logic tests (node). Run: npm test */
'use strict';
const assert = require('assert');
const Phonetic = require('../src/phonetic.js');
const Engine = require('../src/engine.js');
const Grammar = require('../src/grammar.js');
const Data = require('../src/data.js');

let passed = 0;
function ok(name, fn) { fn(); passed++; console.log('  PASS  ' + name); }

console.log('Phonetic Urdu engine:');
ok("keys 'slam' produce سلام", () => {
  assert.strictEqual(Phonetic.typeString('slam'), '\u0633\u0644\u0627\u0645');
});
ok("keys 'pakstan' produce پاکستان", () => {
  assert.strictEqual(Phonetic.typeString('pakstan'), '\u067E\u0627\u06A9\u0633\u062A\u0627\u0646');
});
ok('a=ا A=آ t=ت T=ٹ d=د D=ڈ r=ر R=ڑ', () => {
  assert.strictEqual(Phonetic.convert('a'), '\u0627');
  assert.strictEqual(Phonetic.convert('A'), '\u0622');
  assert.strictEqual(Phonetic.convert('t'), '\u062A');
  assert.strictEqual(Phonetic.convert('T'), '\u0679');
  assert.strictEqual(Phonetic.convert('D'), '\u0688');
  assert.strictEqual(Phonetic.convert('R'), '\u0691');
});
ok('extra keys: ` = ض, ; = ھ, x=ش X=ث, punctuation . -> ۔', () => {
  assert.strictEqual(Phonetic.convert('`'), '\u0636');
  assert.strictEqual(Phonetic.convert(';'), '\u06BE');
  assert.strictEqual(Phonetic.convert('x'), '\u0634');
  assert.strictEqual(Phonetic.convert('X'), '\u062B');
  assert.strictEqual(Phonetic.convert('.'), '\u06D4');
  assert.strictEqual(Phonetic.convert(','), '\u060C');
  assert.strictEqual(Phonetic.convert('?'), '\u061F');
});
ok('Shift+b is the aspirate بھ (letter + U+06BE)', () => {
  assert.strictEqual(Phonetic.convert('B'), '\u0628\u06BE');
});
ok('keyForChar finds T for ٹ and s for س', () => {
  assert.strictEqual(Phonetic.keyForChar('\u0679'), 'T');
  assert.strictEqual(Phonetic.keyForChar('\u0633'), 's');
});
ok('normalize maps Arabic ي ك ه to Urdu ی ک ہ', () => {
  assert.strictEqual(Phonetic.normalize('\u064A\u0643\u0647'), '\u06CC\u06A9\u06C1');
});
ok('every letter a-z and A-Z is mapped', () => {
  for (const c of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    assert.notStrictEqual(Phonetic.convert(c), null, 'unmapped key: ' + c);
  }
});

console.log('Typing engine:');
ok('WPM formula: 50 correct chars in 60s = 10 WPM, 100% accuracy', () => {
  const st = Engine.computeStats('a'.repeat(50), 'a'.repeat(50), 60);
  assert.strictEqual(st.wpm, 10);
  assert.strictEqual(st.accuracy, 100);
  assert.strictEqual(st.errors, 0);
});
ok('half wrong = 50% accuracy and error counts', () => {
  const st = Engine.computeStats('aaaaaaaaaa', 'aaaaabbbbb', 30);
  assert.strictEqual(st.accuracy, 50);
  assert.strictEqual(st.errors, 5);
  assert.strictEqual(st.wrongKeys['a'], 5);
});
ok('splitIntoPages: 450 words at 200/page = 3 pages (200/200/50)', () => {
  const pages = Engine.splitIntoPages(Array(450).fill('word').join(' '), 200);
  assert.strictEqual(pages.length, 3);
  assert.strictEqual(pages[2].split(' ').length, 50);
});

console.log('Grammar coach:');
ok('misspellings dictionary has at least 150 entries', () => {
  assert.ok(Object.keys(Grammar.MISSPELLINGS).length >= 150, 'only ' + Object.keys(Grammar.MISSPELLINGS).length);
});
ok('detects spelling, a/an, capital-after-stop and standalone i', () => {
  const issues = Grammar.check('i have a apple. teh cat is happy');
  const types = issues.map(i => i.message).join(' | ');
  assert.ok(issues.some(i => i.fix === 'an'), 'a->an missing: ' + types);
  assert.ok(issues.some(i => i.fix === 'the'), 'teh->the missing: ' + types);
  assert.ok(issues.some(i => i.fix === 'I'), 'i->I missing: ' + types);
  // capital-after-stop on a correctly spelled word (one issue per position by design)
  const capIssues = Grammar.check('The cat sat. the dog ran.');
  assert.ok(capIssues.some(i => i.fix === 'T' && i.type === 'Capitalisation'), 'capital after full stop missing');
});
ok('detects repeated word and double space', () => {
  const issues = Grammar.check('The the  cat sat');
  assert.ok(issues.some(i => i.type === 'Grammar' && /repeated/.test(i.message)));
  assert.ok(issues.some(i => i.type === 'Spacing'));
});
ok('applyFix replaces the right slice', () => {
  const text = 'This is teh end';
  const issue = Grammar.check(text).find(i => i.fix === 'the');
  assert.strictEqual(Grammar.applyFix(text, issue), 'This is the end');
});
ok("detects your welcome -> you're", () => {
  const issues = Grammar.check('Your welcome my friend');
  assert.ok(issues.some(i => i.fix.toLowerCase() === "you're"), 'fix was: ' + issues.map(i => i.fix).join(','));
});

console.log('Content:');
ok('at least 12 English lessons, 8 Urdu lessons, 3 EN stories, 2 UR stories', () => {
  assert.ok(Data.EN_LESSONS.length >= 12, 'EN lessons: ' + Data.EN_LESSONS.length);
  assert.ok(Data.UR_LESSONS.length >= 8, 'UR lessons: ' + Data.UR_LESSONS.length);
  assert.ok(Data.EN_STORIES.length >= 3);
  assert.ok(Data.UR_STORIES.length >= 2);
  Data.EN_STORIES.forEach(s => assert.ok(s.chapters.length >= 2));
  Data.UR_STORIES.forEach(s => assert.ok(s.chapters.length >= 2));
});
ok('EVERY Urdu content string can be typed with the phonetic chart', () => {
  const singles = new Set(), pairs = new Set();
  Object.values(Phonetic.MAP).forEach(v => (v.length === 2 ? pairs : singles).add(v));
  Object.values(Phonetic.PUNCT).forEach(v => singles.add(v));
  // v1.2 map additions: Urdu digits + identity punctuation keys
  Object.values(Phonetic.DIGITS || {}).forEach(v => singles.add(v));
  for (const ch of (Phonetic.IDENTITY || '')) singles.add(ch);
  singles.add(' ');
  const texts = [];
  Data.UR_LESSONS.forEach(l => texts.push(l.text));
  Data.UR_PARAGRAPHS.forEach(p => texts.push(p.text));
  Data.UR_STORIES.forEach(s => s.chapters.forEach(c => texts.push(c.text)));
  for (const raw of texts) {
    const t = Phonetic.normalize(raw);
    let i = 0;
    while (i < t.length) {
      if (pairs.has(t.substr(i, 2))) { i += 2; continue; }
      if (singles.has(t[i]) || /[0-9]/.test(t[i])) { i += 1; continue; }
      throw new Error('Untypable char U+' + t.codePointAt(i).toString(16) + ' in: ' + raw.slice(0, 40));
    }
  }
});

console.log('\nAll ' + passed + ' tests passed.');
