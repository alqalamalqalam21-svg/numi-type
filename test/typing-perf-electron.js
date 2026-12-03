/* NUMI TYPE — v1.3.1 typing-path functional + performance test (not shipped).
 * Boots the real app, starts a session on a LONG target (2000 chars),
 * dispatches real keydown events and verifies:
 *   - typed/ref span classes land on the right characters
 *   - wrong keys count as errors, backspace restores state
 *   - live bar (WPM/accuracy/errors/progress) is correct
 *   - average per-keystroke cost (handler + forced layout) stays low
 * Run: xvfb-run -a npx electron --no-sandbox test/typing-perf-electron.js
 */
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-perf-'));
app.setPath('userData', userData);
require('../main.js');

function fail(msg) { console.error('PERF FAIL: ' + msg); app.exit(1); }

app.whenReady().then(async () => {
  try {
    await new Promise(r => setTimeout(r, 1200));
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) return fail('no window created');

    const result = await win.webContents.executeJavaScript(`
      (async () => {
        const out = {};
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        // Long target: 2000 chars of varied text.
        const base = 'the quick brown fox jumps over the lazy dog and runs far away. ';
        let target = '';
        while (target.length < 2000) target += base;
        target = target.slice(0, 2000);
        if (!progress.en) progress.en = { lessons: {}, stories: {}, paragraphs: {} };
        track = 'en'; // the real app always picks a track before typing
                startTyping({ kind: 'paragraph', id: 'perf-test', title: 'Perf Test', target: target, savedTyped: '' });
        await sleep(50);
        const ref = document.getElementById('refText');
        const typed = document.getElementById('typedText');
        out.refSpans = ref.querySelectorAll('.ch').length;
        function key(k) {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
        }
        // Type the first 300 chars correctly; measure handler + layout cost.
        let total = 0, worst = 0;
        const N = 300;
        for (let i = 0; i < N; i++) {
          const t0 = performance.now();
          key(target[i]);
          void document.body.offsetHeight; // force layout, like a real paint
          const dt = performance.now() - t0;
          total += dt; if (dt > worst) worst = dt;
        }
        out.avgKeyMs = Math.round((total / N) * 100) / 100;
        out.worstKeyMs = Math.round(worst * 100) / 100;
        out.typedSpans = typed.querySelectorAll('.ch:not(.cur)').length;
        out.cursorInRef = ref.querySelectorAll('.cur').length;
        out.cursorIdxOk = ref.children[300] && ref.children[300].classList.contains('cur');
        out.okCount = ref.querySelectorAll('.ch.ok').length;
        out.wpm = document.getElementById('tWpm').textContent;
        out.acc = document.getElementById('tAcc').textContent;
        out.err = document.getElementById('tErr').textContent;
        out.prog = document.getElementById('tProg').textContent;
        // One wrong key at position 300.
        const wrong = target[300] === 'x' ? 'z' : 'x';
        key(wrong);
        out.errAfterWrong = document.getElementById('tErr').textContent;
        out.badAt300 = ref.children[300].classList.contains('bad');
        // Backspace removes it and restores the cursor.
        key('Backspace');
        out.errAfterBs = document.getElementById('tErr').textContent;
        out.cursorBackAt300 = ref.children[300].classList.contains('cur');
        out.typedAfterBs = typed.querySelectorAll('.ch:not(.cur)').length;
        // Resume path: a fresh session with savedTyped renders pre-typed state.
        startTyping({ kind: 'paragraph', id: 'perf-test-2', title: 'Perf Test 2', target: target, savedTyped: target.slice(0, 50) });
        await sleep(30);
        const ref2 = document.getElementById('refText');
        out.resumeOk = ref2.querySelectorAll('.ch.ok').length;
        out.resumeCursor = ref2.children[50].classList.contains('cur');
        return out;
      })()
    `);
    console.log('perf probe:', JSON.stringify(result, null, 1));
    if (result.refSpans !== 2000) return fail('ref spans ' + result.refSpans);
    if (result.typedSpans !== 300) return fail('typed spans ' + result.typedSpans);
    if (!result.cursorIdxOk) return fail('cursor not at index 300');
    if (result.okCount !== 300) return fail('ok count ' + result.okCount);
    if (result.acc !== '100%') return fail('accuracy ' + result.acc);
    if (result.err !== '0') return fail('errors ' + result.err);
    if (result.prog !== '15%') return fail('progress ' + result.prog);
    if (result.errAfterWrong !== '1' || !result.badAt300) return fail('wrong key not marked');
    if (result.errAfterBs !== '0' || !result.cursorBackAt300 || result.typedAfterBs !== 300) return fail('backspace restore wrong');
    if (result.resumeOk !== 50 || !result.resumeCursor) return fail('resume render wrong');
    if (result.avgKeyMs > 16) return fail('avg keystroke cost too high: ' + result.avgKeyMs + 'ms');
    console.log('PERF OK — avg keystroke ' + result.avgKeyMs + 'ms, worst ' + result.worstKeyMs + 'ms on a 2000-char target');
    app.exit(0);
  } catch (e) {
    fail(e && e.message ? e.message : String(e));
  }
});
