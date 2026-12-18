/* NUMI TYPE — v4.1 tests (node). Run via: npm test (last suite)
 * User feedback 2026-12-18: WPM bar must stay fixed at top while
 * typing down; Monkeytype-style interface + modes (words / time /
 * paragraph / letters / Junior Clerk).
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const Engine = require('../src/engine.js');
const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'styles.css'), 'utf8');

let passed = 0;
function ok(name, fn) { return Promise.resolve().then(fn).then(() => { passed++; console.log('  PASS  ' + name); }); }
const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };

(async () => {
  console.log('v4.1 — sticky HUD + Monkeytype modes:');

  await ok('sticky HUD: livebar wrapped in .hud-sticky with position:sticky', () => {
    assert.ok(app.includes('class="hud-sticky"'), 'hud-sticky wrapper missing in app.js');
    assert.ok(/\.hud-sticky\s*\{[^}]*position:\s*sticky/.test(css), '.hud-sticky is not sticky in styles.css');
    assert.ok(!/body\.zen \.livebar/.test(css), 'zen mode must never hide the live HUD');
  });

  await ok('caret follow-scroll keeps the typing line visible', () => {
    assert.ok(app.includes('_lastCaretTop'), 'caret follow-scroll missing');
    assert.ok(app.includes("document.querySelector('.hud-sticky')"), 'scroll must account for HUD height');
  });

  await ok('current-word highlight painted and cleared', () => {
    assert.ok(app.includes("' curword'"), 'curword class not painted');
    assert.ok(css.includes('.ch.curword'), 'curword style missing');
    assert.ok(app.includes('S._curWord'), 'previous word highlight not tracked/cleared');
  });

  await ok('mode bar has time/words/paragraph/letters/custom/clerk', () => {
    ['time', 'words', 'paragraph', 'letters', 'custom', 'clerk'].forEach(m => {
      assert.ok(app.includes("id: '" + m + "'"), 'mode missing: ' + m);
    });
    assert.ok(app.includes('renderTestBar'), 'mode bar on typing screen missing');
    assert.ok(app.includes('testBar: true'), 'tests must show the mode bar');
  });

  await ok('time mode: enough words + time limit', () => {
    const r = Engine.buildTestText({ mode: 'time', time: 30 }, { wordPool: ['cat', 'dog'], latin: true }, seq([0.1, 0.6]));
    assert.strictEqual(r.timeLimit, 30);
    assert.ok(r.target.split(' ').length >= 60, 'time test text too short');
  });

  await ok('words mode: exact word count, no time limit', () => {
    const r = Engine.buildTestText({ mode: 'words', words: 25 }, { wordPool: ['cat', 'dog'], latin: true }, seq([0.1, 0.6]));
    assert.strictEqual(r.timeLimit, 0);
    assert.strictEqual(r.target.split(' ').length, 25);
  });

  await ok('paragraph mode: full paragraphs joined', () => {
    const paras = ['One two three.', 'Four five six.', 'Seven eight nine.'];
    const r = Engine.buildTestText({ mode: 'paragraph', paragraphs: 2 }, { paragraphTexts: paras }, () => 0);
    assert.strictEqual(r.target, 'One two three. Four five six.');
    assert.strictEqual(r.timeLimit, 0);
  });

  await ok('letters mode: letter groups only from the pool', () => {
    const r = Engine.buildTestText({ mode: 'letters', letters: 10 }, { letterPool: 'asdf' }, seq([0, 0.3, 0.6, 0.9]));
    const groups = r.target.split(' ');
    assert.strictEqual(groups.length, 10);
    groups.forEach(g => assert.ok(/^[asdf]{4,6}$/.test(g), 'bad letter group: ' + g));
  });

  await ok('custom mode: own text used as-is', () => {
    const r = Engine.buildTestText({ mode: 'custom', customText: '  hello brave world ' }, {});
    assert.strictEqual(r.target, 'hello brave world');
    assert.strictEqual(r.timeLimit, 0);
  });

  await ok('punctuation/numbers toggles still work in words mode', () => {
    const r = Engine.buildTestText(
      { mode: 'words', words: 40, punctuation: true, numbers: true },
      { wordPool: ['cat'], latin: true }, seq([0.05, 0.5, 0.9, 0.2]));
    assert.ok(/\d/.test(r.target), 'numbers toggle produced no numbers');
    assert.ok(/[.,!?;:]/.test(r.target), 'punctuation toggle produced no punctuation');
  });

  await ok('junior clerk verdict: PASS at 30 net WPM', () => {
    assert.strictEqual(Engine.clerkVerdict(30, 95).passed, true);
    assert.strictEqual(Engine.clerkVerdict(29, 99).passed, false);
    assert.ok(app.includes("testCfg.mode = 'clerk'"), 'clerk exam must set clerk mode');
  });

  await ok('red-mark rule still intact (v4.0.1)', () => {
    assert.strictEqual(Engine.charMark('cat', 'cut', 1), 'bad');
    assert.strictEqual(Engine.charMark('cat', 'cat', 1), 'ok');
    assert.strictEqual(Engine.wordHasError('the cat', 'the ', 0, 3), false);
  });

  
// ---- v4.1 audit regression tests ----
await ok('audit: saved custom text does not hijack words/time modes', () => {
  var w = Engine.buildTestText({ mode: 'words', words: 10, customText: 'hello world' }, { wordPool: ['cat','dog'], latin: true }, seq([0.1,0.6]));
  assert.strictEqual(w.target.split(' ').length, 10);
  var tm = Engine.buildTestText({ mode: 'time', time: 15, customText: 'hello world' }, { wordPool: ['cat','dog'], latin: true }, seq([0.1,0.6]));
  assert.strictEqual(tm.timeLimit, 15);
  assert.ok(tm.target.split(' ').length > 10);
});
await ok('audit: custom text whitespace collapsed (typable)', () => {
  var c = Engine.buildTestText({ mode: 'custom', customText: 'one\n\ntwo\t three  ' }, { wordPool: ['cat','dog'], latin: true }, seq([0.1,0.6]));
  assert.strictEqual(c.target, 'one two three');
});
await ok('audit: smart practice uses local buildDrill', () => {
  assert.ok(app.indexOf('buildDrill(fakeStats, track)') >= 0);
  assert.ok(app.indexOf('TypingEngine.buildDrill') < 0);
});
await ok('audit: bigram drill button wired after result render', () => {
  assert.ok(app.indexOf("var bg = $('btnBigramDrill')") >= 0);
});
await ok('audit: navigation resets #main scroll + zen cleared', () => {
  assert.ok(app.indexOf("m.scrollTop = 0") >= 0);
  assert.ok((app.match(/classList\.remove\('zen'\)/g) || []).length >= 4);
});
await ok('audit: clerk mode guarded on Urdu track', () => {
  assert.ok(app.indexOf("testCfg.mode === 'clerk' && track === 'ur'") >= 0);
});
await ok('audit: empty tests not counted as sessions', () => {
  assert.ok(app.indexOf('stats.typedChars >= 10') >= 0);
  assert.ok(app.indexOf('stats.progress >= 95') >= 0);
});
await ok('audit: retry replays original session opts', () => {
  assert.ok(app.indexOf('s._opts') >= 0);
});
await ok('audit: ghost runs use distinct kind', () => {
  assert.ok(app.indexOf("t.kind = 'ghost'") >= 0);
});
await ok('audit: modal focus trap + Esc', () => {
  assert.ok(app.indexOf('function focusModal') >= 0);
  assert.ok(app.indexOf("open.id === 'confirmModal'") >= 0);
});
await ok('audit: pause/resume does not start clock early', () => {
  assert.ok(app.indexOf('if (S._everStarted) S.startedAt') >= 0);
});
await ok('audit: esc() escapes quotes', () => {
  assert.ok(app.indexOf("&quot;") >= 0);
});


  await ok('audit2: corrected mistakes count in accuracy/errors/raw', () => {
    const log = [{ok:true},{ok:false},{ok:false},{ok:true},{ok:true}];
    const st = Engine.computeStats('cat', 'cat', 60, log);
    assert.strictEqual(st.errors, 2);
    assert.strictEqual(st.accuracy, 60);
    assert.strictEqual(st.keystrokes, 5);
  });
  await ok('audit2: buildTestText validates and caps config', () => {
    const r = Engine.buildTestText({ mode: 'words', words: 'abc' }, { wordPool: ['cat'], latin: true }, seq([0]));
    assert.strictEqual(r.target.split(' ').length, 25);
    const big = Engine.buildTestText({ mode: 'words', words: 10000 }, { wordPool: ['cat'], latin: true }, seq([0]));
    assert.strictEqual(big.target.split(' ').length, 500);
  });
  await ok('audit2: custom text strips untypable characters (latin)', () => {
    const r = Engine.buildTestText({ mode: 'custom', customText: 'café £100 ok' }, { latin: true });
    assert.ok(/^[\x20-\x7E]+$/.test(r.target), r.target);
  });
  await ok('audit2: resume keeps elapsed time; clerk exam integrity', () => {
    assert.ok(app.includes('savedSecs'));
    assert.ok(app.includes("S.kind === 'clerk-exam') return; // exam clock never pauses"));
    assert.ok(app.includes('elapsedSec() >= S.timeLimit - 2'));
  });
  await ok('audit2: single instance + navigation deny in main', () => {
    const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
    assert.ok(main.includes('requestSingleInstanceLock'));
    assert.ok(main.includes('setWindowOpenHandler'));
  });
  await ok('audit2: datastore import rejects empty/bad-inner stores', () => {
    const { createDataStore } = require('../lib/datastore');
    const os = require('os');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-ds-'));
    const ds = createDataStore(dir);
    const bad = path.join(dir, 'bad.json');
    fs.writeFileSync(bad, '{}');
    assert.throws(() => ds.importFrom(bad));
    fs.writeFileSync(bad, JSON.stringify({ numitype_sessions: 'not json' }));
    assert.throws(() => ds.importFrom(bad));
    ds.saveKeys({ evil: 'x', numitype_ok: '"1"' });
    assert.ok(!('evil' in ds.load().data));
  });

  console.log('v4.1: ' + passed + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
