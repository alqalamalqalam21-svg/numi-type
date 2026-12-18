/* NUMI TYPE — v4.0.1 tests (node). Run via: npm test (last suite)
 * User report 2026-12-18: "agar word ghalat ho to red mark hota hai —
 * jab tak ghalat hai red mark ho, lekin jab theek ho to mark hatna
 * chahiye." A corrected character/word must lose its red mark.
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const Engine = require('../src/engine.js');

let passed = 0;
function ok(name, fn) { return Promise.resolve().then(fn).then(() => { passed++; console.log('  PASS  ' + name); }); }

(async () => {
  console.log('v4.0.1 — red mark only while wrong:');

  await ok('wrong character is marked bad (red)', () => {
    assert.strictEqual(Engine.charMark('cat', 'cut', 1), 'bad');
    assert.strictEqual(Engine.charMark('cat', 'x', 0), 'bad');
  });

  await ok('correct character is ok, untyped is cur/todo', () => {
    assert.strictEqual(Engine.charMark('cat', 'ca', 0), 'ok');
    assert.strictEqual(Engine.charMark('cat', 'ca', 1), 'ok');
    assert.strictEqual(Engine.charMark('cat', 'ca', 2), 'cur');
    assert.strictEqual(Engine.charMark('cat', 'c', 2), 'todo');
  });

  await ok('backspace + correct removes the red mark (the reported bug)', () => {
    const target = 'the cat';
    let typed = 'txe';                       // x is wrong -> red
    assert.strictEqual(Engine.charMark(target, typed, 1), 'bad');
    typed = typed.slice(0, 1);               // backspace back to "t"
    typed += 'he';                           // retype correctly: "the"
    assert.strictEqual(Engine.charMark(target, typed, 1), 'ok', 'corrected char must not stay marked');
    assert.strictEqual(Engine.charMark(target, typed, 2), 'ok');
  });

  await ok('still wrong after retyping stays red', () => {
    const target = 'the cat';
    let typed = 'txe';
    typed = typed.slice(0, 1) + 'ze';        // corrected to another wrong letter
    assert.strictEqual(Engine.charMark(target, typed, 1), 'bad');
  });

  await ok('finished word with a mistake has the word error tint', () => {
    assert.strictEqual(Engine.wordHasError('the cat sat', 'txe ', 0, 3), true);
    assert.strictEqual(Engine.wordHasError('the cat sat', 'the cxt ', 4, 7), true);
  });

  await ok('word corrected before finishing has NO tint', () => {
    // typed "txe", backspaced, fixed to "the", then space finishes the word
    assert.strictEqual(Engine.wordHasError('the cat', 'the ', 0, 3), false);
  });

  await ok('word fixed after finishing loses the tint when re-finished', () => {
    const target = 'the cat';
    assert.strictEqual(Engine.wordHasError(target, 'txe ', 0, 3), true);  // finished wrong
    assert.strictEqual(Engine.wordHasError(target, 'the ', 0, 3), false); // went back, fixed, re-finished
  });

  await ok('app.js has no permanent ever-wrong marking left', () => {
    const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
    const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'styles.css'), 'utf8');
    assert.ok(!app.includes('_everWrong'), '_everWrong still in app.js');
    assert.ok(!app.includes('ok fixed'), "'ok fixed' class still in app.js");
    assert.ok(!css.includes('.ch.fixed'), '.ch.fixed style still in styles.css');
    assert.ok(app.includes('TypingEngine.charMark'), 'app.js must use the shared charMark');
    assert.ok(app.includes('TypingEngine.wordHasError'), 'app.js must use the shared wordHasError');
  });

  console.log('v4.0.1: ' + passed + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
