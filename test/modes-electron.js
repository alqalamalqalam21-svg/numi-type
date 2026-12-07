/* NUMI TYPE — v2.0 modes/UI electron test (not shipped).
 * Boots the real app and verifies, in the live renderer:
 *   - Game Modes screen renders; Word Sprint finishes with Deep Analytics
 *   - Sudden Death ends on the first wrong key
 *   - Racing: your car and the AI cars move
 *   - Ghost Race: a recorded best pace becomes a visible ghost marker
 *   - Themes apply, Zen mode fades chrome, Esc exits full focus (v4.0), Tab+Enter restarts
 *   - v4.0: Roman Urdu track + Book Mode removed; Monkeytype quick test, lesson path, Profile + Account screens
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

        // --- v4.0: Esc leaves full focus (text NOT reset); Tab+Enter restarts ---
        const typedBeforeEsc = typedStr().length;
        out.focusDuringRace = document.body.classList.contains('focus-mode');
        key('Escape');
        await sleep(50);
        out.escExitsFocus = !document.body.classList.contains('focus-mode') && typedStr().length === typedBeforeEsc;
        key('Tab'); key('Enter');
        await sleep(50);
        out.tabEnterRestarts = typedStr().length === 0;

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

        // --- v4.0: Roman Urdu track + Book Mode are gone ---
        out.noRuCard = !document.getElementById('pickRu');
        out.noBooksNav = !document.querySelector('[data-nav="books"]');
        out.ruDataGone = typeof ContentData.RU_LESSONS === 'undefined' && typeof ContentData.QUOTES_RU === 'undefined';
        setTrack('ru'); // must be a no-op now
        out.ruRejected = track === 'en';

        // --- v4.0: Monkeytype quick-settings bar + generated test ---
        go('speedtest');
        out.qtBar = !!document.getElementById('qtModeTime') && !!document.getElementById('qtModeWords') && !!document.getElementById('qtPunct');
        startQuickTest();
        await sleep(60);
        out.qtTarget = S.target.length;
        out.qtFocus = document.body.classList.contains('focus-mode');
        key('Escape');
        await sleep(30);
        out.qtEscExitsFocus = !document.body.classList.contains('focus-mode');

        // --- v4.0: lesson path with stars, profile + account screens ---
        go('lessons');
        out.lessonPath = !!document.querySelector('.lesson-node') && !!document.querySelector('.level-badge');
        out.starsShown = !!document.querySelector('.stars');
        go('profile');
        out.profileOk = document.getElementById('view').innerHTML.includes('Total Tests');
        go('account');
        const gb = document.getElementById('btnGoogleLogin');
        out.accountOk = !!gb && gb.disabled === true;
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
      ['focus mode during race', out.focusDuringRace], ['Esc exits full focus, keeps text', out.escExitsFocus], ['Tab+Enter restarts', out.tabEnterRestarts], ['paragraph pace recorded', out.paraRecorded],
      ['ghost listed in modes', out.ghostListed], ['ghost session started', out.ghostSession], ['ghost marker visible', out.ghostVisible],
      ['dracula theme applies', out.draculaOn], ['glide caret exists', out.caretExists],
      ['zen fades on typing', out.zenOn], ['zen returns on mouse move', out.zenOffOnMouse],
      ['RU card gone', out.noRuCard], ['books nav gone', out.noBooksNav], ['RU data gone', out.ruDataGone], ['setTrack(ru) rejected', out.ruRejected],
      ['quick-settings bar renders', out.qtBar], ['quick test target generated', out.qtTarget > 200], ['quick test enters focus', out.qtFocus], ['Esc exits focus on test', out.qtEscExitsFocus],
      ['lesson path nodes render', out.lessonPath], ['stars render', out.starsShown], ['profile screen renders', out.profileOk], ['account screen: Google sign-in disabled', out.accountOk]
    ];
    const bad = checks.filter(c => !c[1]);
    if (bad.length) return fail('failed checks: ' + bad.map(c => c[0]).join(' | '));
    console.log('MODES TEST: ALL ' + checks.length + ' CHECKS PASS');
    app.exit(0);
  } catch (e) {
    fail(e && e.message ? e.message : String(e));
  }
});
