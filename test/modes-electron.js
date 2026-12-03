/* NUMI TYPE — v2.0 modes/UI electron test (not shipped).
 * Boots the real app and verifies, in the live renderer:
 *   - Game Modes screen renders; Word Sprint finishes with Deep Analytics
 *   - Sudden Death ends on the first wrong key
 *   - Racing: your car and the AI cars move
 *   - Ghost Race: a recorded best pace becomes a visible ghost marker
 *   - Themes apply, Zen mode fades chrome, Esc restarts instantly
 *   - Roman Urdu track works end to end
 * Run: xvfb-run -a npx electron --no-sandbox test/modes-electron.js
 */
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'numi-modes-'));
app.setPath('userData', userData);
require('../main.js');

function fail(msg) { console.error('MODES FAIL: ' + msg); app.exit(1); }

app.whenReady().then(async () => {
  try {
    await new Promise(r => setTimeout(r, 1200));
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) return fail('no window created');
    const run = (code) => win.webContents.executeJavaScript(code);

    const out = await run(`
      (async () => {
        const out = {};
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        const hideResult = () => document.getElementById("resultModal").classList.add("hidden");
        const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
        const typeText = async (txt, delayMs) => { for (const ch of txt) { key(ch); if (delayMs) await sleep(delayMs); } };

        setTrack('en');
        // --- modes screen renders ---
        go('modes');
        out.modesHasRace = !!document.getElementById('btnRace');
        out.modesHasSmart = !!document.getElementById('btnSmart');

        // --- word sprint + analytics ---
        startWordSprint(10);
        await sleep(60);
        out.sprintTarget = S.target.length;
        await typeText(S.target, 0);
        await sleep(120);
        out.sprintFinished = S.finished === true;
        out.modalShown = !document.getElementById('resultModal').classList.contains('hidden');
        out.analyticsShown = document.getElementById('resultBody').innerHTML.includes('Deep Analytics');
        out.rawWpmShown = document.getElementById('resultBody').innerHTML.includes('Raw WPM');
        hideResult();

        // --- sudden death ---
        startSuddenDeath();
        await sleep(60);
        const wrongCh = S.target[0] === 'x' ? 'y' : 'x';
        key(wrongCh);
        await sleep(80);
        out.suddenDied = S.finished === true && S.died === true;
        hideResult();

        // --- racing ---
        startRace();
        await sleep(60);
        out.raceLanes = !!document.getElementById('raceYou');
        await typeText(S.target.slice(0, 30), 0);
        await sleep(600); // let ticks run
        out.yourCarMoved = parseFloat((document.getElementById('raceYou').style.left || '0')) > 0;
        out.aiCarMoved = parseFloat((document.getElementById('raceAi2').style.left || '0')) > 0;
        out.raceProg = S.race.aiProg.slice();

        // --- Esc restart (inside the race session) ---
        key('Escape');
        await sleep(50);
        out.escRestarted = typedStr().length === 0;

        // --- ghost: record a paced paragraph session, then race it ---
        go('dashboard');
        const para = paragraphsOf()[0];
        startTyping({ kind: 'paragraph', id: para.id, title: para.title, target: para.text, savedTyped: '' });
        await sleep(60);
        await typeText(S.target, 6);
        await sleep(150);
        out.paraRecorded = sessions.en.some(s => s.title === para.title && Array.isArray(s.pace) && s.pace.length >= 2);
        hideResult();
        go('modes');
        await sleep(60);
        const grow = document.querySelector('[data-ghost]');
        out.ghostListed = !!grow;
        if (grow) {
          grow.click();
          await sleep(80);
          out.ghostSession = !!(S && S.ghost);
          key(S.target[0]);
          await sleep(1400); // ghost advances on the recorded pace
          const gc = document.getElementById('ghostCaret');
          out.ghostVisible = !!gc && gc.style.opacity === '1';
        }

        // --- themes + caret + zen ---
        settings.theme = 'dracula'; applySettings();
        out.draculaOn = document.body.classList.contains('th-dracula');
        settings.theme = 'midnight'; settings.zen = true; applySettings();
        go('dashboard'); startWordSprint(10);
        await sleep(60);
        out.caretExists = !!document.getElementById('glideCaret');
        key(S.target[0]);
        await sleep(60);
        out.zenOn = document.body.classList.contains('zen');
        document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
        out.zenOffOnMouse = !document.body.classList.contains('zen');
        key('Escape');

        // --- Roman Urdu track ---
        setTrack('ru');
        out.ruLessons = lessonsOf().length;
        out.ruName = trackName();
        const rl = lessonsOf()[0];
        startLesson(rl.id);
        await sleep(60);
        await typeText(S.target.slice(0, 12), 0);
        out.ruTyped = typedStr().length === 12;
        return out;
      })()
    `);
    console.log(JSON.stringify(out, null, 1));
    const checks = [
      ['modes screen has Racing', out.modesHasRace], ['modes screen has Smart Practice', out.modesHasSmart],
      ['word sprint target generated', out.sprintTarget > 20], ['word sprint finished', out.sprintFinished],
      ['result modal shown', out.modalShown], ['Deep Analytics in result', out.analyticsShown], ['Raw WPM in result', out.rawWpmShown],
      ['sudden death ends run', out.suddenDied], ['race lanes rendered', out.raceLanes],
      ['your car moves', out.yourCarMoved], ['AI cars move', out.aiCarMoved],
      ['Esc restarts instantly', out.escRestarted], ['paragraph pace recorded', out.paraRecorded],
      ['ghost listed in modes', out.ghostListed], ['ghost session started', out.ghostSession], ['ghost marker visible', out.ghostVisible],
      ['dracula theme applies', out.draculaOn], ['glide caret exists', out.caretExists],
      ['zen fades on typing', out.zenOn], ['zen returns on mouse move', out.zenOffOnMouse],
      ['RU lessons present', out.ruLessons >= 8], ['RU track name', out.ruName === 'Roman Urdu Typing'], ['RU typing works', out.ruTyped]
    ];
    const bad = checks.filter(c => !c[1]);
    if (bad.length) return fail('failed checks: ' + bad.map(c => c[0]).join(' | '));
    console.log('MODES TEST: ALL ' + checks.length + ' CHECKS PASS');
    app.exit(0);
  } catch (e) {
    fail(e && e.message ? e.message : String(e));
  }
});
