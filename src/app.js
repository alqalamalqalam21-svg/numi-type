/*
 * NUMI TYPE — renderer application.
 * Plain JavaScript, no framework. All state persists under the "numitype_"
 * prefix, fully separate per track ('en' | 'ur'). Since v1.1 the store is
 * the file-backed window.NumiStore (see storage.js — a JSON file in the
 * app's userData folder, no localStorage size cap); it falls back to real
 * localStorage when the app is opened outside Electron.
 */
'use strict';

/* ---------------- storage ---------------- */
var _backing = (typeof window !== 'undefined' && window.NumiStore) || localStorage;
var Store = {
  get: function (k, d) { try { var v = _backing.getItem('numitype_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set: function (k, v) { try { _backing.setItem('numitype_' + k, JSON.stringify(v)); } catch (e) { /* storage full: ignore */ } updateSaveStatus(); }
};

/* ---- v1.3 redesign: presentational shell helpers (no logic changes) ---- */
var PAGE_TITLES = { home: 'Home', dashboard: 'Dashboard', lessons: 'Lessons', stories: 'Stories', freewrite: 'Free Write', speedtest: 'Speed Test', modes: 'Game Modes', endless: 'Endless Mode', clerk: 'Junior Clerk', chart: 'Phonetic Chart', stats: 'Statistics', profile: 'Profile', account: 'Account', help: 'Help', settings: 'Settings', typing: 'Typing' };
function setPageTitle(t) { var el = document.getElementById('pageTitle'); if (el) el.textContent = t; }
var _saveStatusTimer = null;
function updateSaveStatus() {
  var el = document.getElementById('statusSave');
  if (!el) return;
  el.classList.add('saving');
  el.innerHTML = '<span class="save-dot"></span>Saving…';
  clearTimeout(_saveStatusTimer);
  _saveStatusTimer = setTimeout(function () {
    el.classList.remove('saving');
    el.innerHTML = '<span class="save-dot"></span>All changes saved';
  }, 700);
}
// v4.1 audit: modal focus — focus first button, trap Tab, Esc closes.
var _modalReturnFocus = null;
function focusModal(id) {
  var m = document.getElementById(id); if (!m) return;
  _modalReturnFocus = document.activeElement;
  var btns = m.querySelectorAll('button:not([disabled])');
  if (btns.length) btns[0].focus();
}
function closeModal(id) {
  var m = document.getElementById(id); if (m) m.classList.add('hidden');
  if (_modalReturnFocus && _modalReturnFocus.focus) _modalReturnFocus.focus();
  _modalReturnFocus = null;
}
document.addEventListener('keydown', function (e) {
  var open = ['resultModal', 'confirmModal'].map(function (id) { return document.getElementById(id); })
    .filter(function (m) { return m && !m.classList.contains('hidden'); })[0];
  if (!open) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    if (open.id === 'confirmModal') _confirmCb = null;
    closeModal(open.id);
  } else if (e.key === 'Tab') {
    var btns = Array.prototype.slice.call(open.querySelectorAll('button:not([disabled]), input, textarea, select, a[href]'));
    if (!btns.length) return;
    var first = btns[0], last = btns[btns.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
// One consistent confirmation modal for destructive actions.
var _confirmCb = null;
function showConfirm(title, text, confirmLabel, cb) {
  var m = document.getElementById('confirmModal');
  if (!m) { if (cb) cb(); return; }
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmText').textContent = text;
  document.getElementById('btnConfirmYes').textContent = confirmLabel;
  _confirmCb = cb;
  m.classList.remove('hidden');
  focusModal('confirmModal');
}

var settings = Object.assign({
  theme: 'midnight', fontSize: 26, sound: false, dailyGoal: 15, userName: '',
  keySounds: true, errorSounds: false, volume: 70,
  // v2.0
  soundPack: 'brown', typingFont: 'default', caretStyle: 'line', zen: true,
  lineHeight: 'normal', tray: false,
  cloudSync: false // v4.0 Phase 5: stays OFF until a cloud project is configured
}, Store.get('settings', {}));
if (settings.theme === 'dark') settings.theme = 'midnight'; // v1 theme name
if (['midnight', 'dracula', 'matrix', 'nord', 'light'].indexOf(settings.theme) < 0) settings.theme = 'midnight';
// v1.2 sound settings: key click sounds ON by default, error sounds keep
// the old "sound" toggle's value, plus a volume level (0-100).
if (settings.keySounds === undefined) settings.keySounds = true;
if (settings.errorSounds === undefined) settings.errorSounds = !!settings.sound;
if (settings.volume === undefined) settings.volume = 70;
var track = Store.get('track', null); // 'en' | 'ur'
// v4.0: the Roman Urdu track and Book Mode were removed. A stored 'ru'
// track choice falls back to the Home screen; any old 'books' /
// 'bookState' / 'ru' data stays harmlessly orphaned in the data file —
// it is never read again and never crashes anything.
if (track !== 'en' && track !== 'ur') track = null;
var progress = Store.get('progress', { en: { lessons: {}, stories: {}, paragraphs: {} }, ur: { lessons: {}, stories: {}, paragraphs: {} } });
var sessions = Store.get('sessions', { en: [], ur: [] });
['en', 'ur'].forEach(function (t) {
  if (!progress[t]) progress[t] = { lessons: {}, stories: {}, paragraphs: {} };
  if (!sessions[t]) sessions[t] = [];
});

// Granular saves (v1.2): each Store.set marks ONLY that key dirty in the
// storage shim, and only that key is sent to disk — see storage.js.
function saveSettings() { Store.set('settings', settings); }
function saveProgress() { Store.set('progress', progress); }
function saveSessions() { Store.set('sessions', sessions); }
function saveAll() {
  saveSettings(); Store.set('track', track);
  saveProgress(); saveSessions();
}
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function $(id) { return document.getElementById(id); }
function view(html) {
  $('view').innerHTML = html;
  var m = $('main'); if (m) m.scrollTop = 0; // #main is the scroll container
  // v4.1 audit: click-only rows must work from the keyboard too.
  document.querySelectorAll('.clickable, .issue').forEach(function (el) {
    if (el.tagName === 'BUTTON') return;
    el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button');
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
    });
  });
}
function trackName() { return track === 'ur' ? 'Urdu Typing (Phonetic)' : 'English Typing'; }
function lessonsOf() { return track === 'ur' ? ContentData.UR_LESSONS : ContentData.EN_LESSONS; }
function storiesOf() { return track === 'ur' ? ContentData.UR_STORIES : ContentData.EN_STORIES; }
function paragraphsOf() { return track === 'ur' ? ContentData.UR_PARAGRAPHS : ContentData.EN_PARAGRAPHS; }
function newsOf() { return track === 'ur' ? ContentData.UR_NEWS : ContentData.EN_NEWS; }

/* ---------------- navigation ---------------- */
var currentScreen = 'home';
function setTrack(t) {
  if (t !== 'en' && t !== 'ur') return; // v4.0: only two tracks remain
  track = t; saveAll(); refreshNav(); go(track ? 'dashboard' : 'home');
}
function refreshNav() {
  $('trackBadge').textContent = track ? trackName() : 'Choose a track';
  var stt = $('statusTrack'); if (stt) stt.textContent = track ? trackName() : 'No track selected';
  $('navChart').classList.toggle('disabled', track !== 'ur');
  $('navSpeedTest').classList.toggle('disabled', !track);
  $('navFreeWrite').classList.toggle('disabled', track !== 'en');
  var nm = $('navModes'); if (nm) nm.classList.toggle('disabled', !track);
  var ne = $('navEndless'); if (ne) ne.classList.toggle('disabled', !track);
  var ncl = $('navClerk'); if (ncl) ncl.classList.toggle('disabled', track !== 'en');
  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-nav') === currentScreen);
    b.disabled = b.classList.contains('disabled'); // real disabled, not just CSS
  });
}
function go(screen) {
  if (!track && ['dashboard','lessons','stories','freewrite','speedtest','modes','endless','clerk','chart','stats'].indexOf(screen) >= 0) screen = 'home';
  currentScreen = screen;
  setPageTitle(PAGE_TITLES[screen] || 'NUMI TYPE');
  if (S && screen !== 'typing') { persistTypedNow(); stopTimer(); }
  if (screen !== 'typing') { document.body.classList.remove('focus-mode'); document.body.classList.remove('zen'); }
  refreshNav();
  if (screen === 'home') renderHome();
  else if (screen === 'help') renderHelp();
  else if (screen === 'settings') renderSettings();
  else if (screen === 'profile') renderProfile();
  else if (screen === 'account') renderAccount();
  else if (!track) renderHome();
  else if (screen === 'dashboard') renderDashboard();
  else if (screen === 'lessons') renderLessons();
  else if (screen === 'stories') renderStories();
  else if (screen === 'freewrite') renderFreeWrite();
  else if (screen === 'speedtest') renderSpeedTest();
  else if (screen === 'modes') renderModes();
  else if (screen === 'endless') renderEndless();
  else if (screen === 'clerk') renderClerk();
  else if (screen === 'chart') renderChart();
  else if (screen === 'stats') renderStats();
}
document.querySelectorAll('.nav-btn').forEach(function (b) {
  b.addEventListener('click', function () { go(b.getAttribute('data-nav')); });
});

/* ---------------- home / dashboard ---------------- */
function profileApi() {
  return (typeof window !== 'undefined' && window.NumiStore && typeof window.NumiStore.profiles === 'function') ? window.NumiStore : null;
}
function renderHome() {
  var api = profileApi();
  var greetName = api ? api.activeProfile().name : settings.userName;
  var profilesHtml = '';
  if (api) {
    var reg = api.profiles();
    profilesHtml =
      '<div class="card profiles-card"><div class="rowflex"><strong>Profile: ' + esc(api.activeProfile().name) + '</strong>' +
      reg.list.map(function (p) {
        return '<button class="btn' + (p.id === reg.active ? ' gradient' : '') + '" data-prof="' + p.id + '"' + (p.id === reg.active ? ' disabled' : '') + '>' + esc(p.name) + '</button>';
      }).join('') + '</div>' +
      '<div class="rowflex mt"><input class="txtin" id="profName" type="text" placeholder="Profile name" style="max-width:220px">' +
      '<button class="btn" id="btnProfNew">New Profile</button>' +
      '<button class="btn" id="btnProfRename">Rename Current</button>' +
      '<button class="btn danger" id="btnProfDelete">Delete Current</button></div>' +
      '<p class="small-note">Every profile has its OWN progress and history — like separate users on this PC. Theme and sound settings are shared. Switching reloads the app.</p></div>';
  }
  view(
    '<h1>Welcome to NUMI TYPE' + (greetName && greetName !== 'Profile 1' ? ', ' + esc(greetName) : '') + '</h1>' +
    profilesHtml +
    '<p class="sub">Improve your typing speed and accuracy with level-by-level lessons, full stories and Monkeytype-style speed tests — in English and in Phonetic Urdu. Choose your track:</p>' +
    '<div class="track-cards">' +
      '<div class="card clickable track-card" id="pickEn"><div class="mark">EN</div><h2>English Typing</h2>' +
      '<p class="sub">Structured lessons, stories, a Junior Clerk exam pack and a Grammar Coach for your own writing.</p>' +
      '<button class="btn gradient">Start English Track</button></div>' +
      '<div class="card clickable track-card" id="pickUr"><div class="mark urdu-mark">اردو</div><h2>Urdu Typing — Phonetic</h2>' +
      '<p class="sub urdu-text" dir="rtl" style="text-align:right">انگریزی کی بورڈ سے اردو لکھیں</p>' +
      '<p class="sub">Type on the normal English keyboard and Urdu letters appear. Separate lessons, stories and stats.</p>' +
      '<button class="btn gradient">Start Urdu Track</button></div>' +
    '</div>' +
    '<h2>Why NUMI TYPE is different</h2>' +
    '<div class="grid">' +
      '<div class="card"><div class="feat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.5h12.5v17H8z"/><path d="M8 16.5H5.5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2H8"/></svg></div><div><strong>Monkeytype Tests</strong> — timed and word-count tests with punctuation and numbers, plus Custom Text: practise on your own words.</div></div>' +
      '<div class="card"><div class="feat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7.5 18.5 3 20l1.5-4.5L16.4 3.6z"/></svg></div><div><strong>Grammar Coach</strong> — learn grammar while you write your own English.</div></div>' +
      '<div class="card"><div class="feat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.9M10.5 10h3M17.1 10H18M6 14h.9M17.1 14H18M9.5 14h5"/></svg></div><div><strong>Phonetic Urdu</strong> — full Urdu typing without an Urdu keyboard.</div></div>' +
    '</div>'
  );
  var api2 = profileApi();
  if (api2) {
    document.querySelectorAll('[data-prof]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (api2.setActiveProfile(b.getAttribute('data-prof'))) { window._numiNoPersist = true; api2.flush(); location.reload(); }
      });
    });
    $('btnProfNew').addEventListener('click', function () {
      var name = $('profName').value.trim();
      if (!name) { $('profName').focus(); return; }
      var id = api2.addProfile(name);
      api2.setActiveProfile(id); window._numiNoPersist = true; api2.flush(); location.reload();
    });
    $('btnProfRename').addEventListener('click', function () {
      var name = $('profName').value.trim();
      if (!name) { $('profName').focus(); return; }
      api2.renameProfile(api2.profiles().active, name); api2.flush(); renderHome();
    });
    $('btnProfDelete').addEventListener('click', function () {
      var reg2 = api2.profiles();
      if (reg2.list.length <= 1) return;
      showConfirm('Delete this profile?', 'The current profile and ALL its progress and history will be permanently deleted. This cannot be undone.', 'Delete Profile', function () {
        api2.removeProfile(reg2.active); window._numiNoPersist = true; api2.flush(); location.reload();
      });
    });
  }
  $('pickEn').addEventListener('click', function () { setTrack('en'); });
  $('pickUr').addEventListener('click', function () { setTrack('ur'); });
}

function trackStats(t) {
  var ss = sessions[t];
  var totalSec = ss.reduce(function (a, s) { return a + (s.seconds || 0); }, 0);
  var totalWords = ss.reduce(function (a, s) { return a + Math.round((s.correctChars || 0) / 5); }, 0);
  var best = ss.reduce(function (a, s) { return Math.max(a, s.wpm || 0); }, 0);
  var avgAcc = ss.length ? Math.round(ss.reduce(function (a, s) { return a + s.accuracy; }, 0) / ss.length * 10) / 10 : 0;
  var today = new Date().toDateString();
  var todaySec = ss.filter(function (s) { return new Date(s.date).toDateString() === today; })
                   .reduce(function (a, s) { return a + (s.seconds || 0); }, 0);
  // v1.2 (AUDIT P1-5): day streak, level and weekly data, from session dates.
  var streak = TypingEngine.computeStreak(ss.map(function (s) { return s.date; }), Date.now());
  var totalCorrectWords = ss.reduce(function (a, s) { return a + (s.correctChars || 0) / 5; }, 0);
  var level = TypingEngine.levelInfo(totalCorrectWords);
  var weekly = TypingEngine.weeklyData(ss, Date.now());
  return { count: ss.length, totalSec: totalSec, totalWords: totalWords, best: best, avgAcc: avgAcc, todayMin: Math.round(todaySec / 60), streak: streak, level: level, weekly: weekly };
}

// Small notice shown once when the data file had to be restored from backup.
function recoveredNoticeHtml() {
  if (typeof window === 'undefined' || !window.NumiStore || !window.NumiStore.recovered) return '';
  return '<div class="notice notice-warn"><strong>Your progress was restored from a backup.</strong>' +
    '<p class="small-note">The main data file was damaged, so NUMI TYPE loaded the last good backup copy automatically. Nothing important should be missing. You can make your own extra copy any time in Settings → Export Progress.</p></div>';
}

function renderDashboard() {
  var st = trackStats(track);
  var lessons = lessonsOf();
  var nextLesson = lessons.find(function (l, i) { return lessonUnlocked(i) && !(progress[track].lessons[l.id] && progress[track].lessons[l.id].best >= 90); }) || lessons[0];
  var goalPct = Math.min(100, Math.round((st.todayMin / Math.max(1, settings.dailyGoal)) * 100));
  var maxWeeklyWords = Math.max(1, st.weekly.reduce(function (a, d) { return Math.max(a, d.words); }, 0));
  var weeklyHtml = st.weekly.map(function (d) {
    return '<div class="bar-row"><span style="width:40px">' + d.label + '</span><div class="bar"><div style="width:' + Math.round((d.words / maxWeeklyWords) * 100) + '%"></div></div><span>' + d.words + ' words • ' + d.minutes + ' min</span></div>';
  }).join('');
  view(
    recoveredNoticeHtml() +
    '<h1>' + trackName() + ' — Dashboard</h1>' +
    '<p class="sub">Daily goal: ' + settings.dailyGoal + ' minutes &nbsp;•&nbsp; Today: ' + st.todayMin + ' min</p>' +
    '<div class="progress-wrap mb"><div class="progress-fill" style="width:' + goalPct + '%"></div></div>' +
    '<div class="stat-grid">' +
      '<div class="card"><div class="big">' + st.best + '</div><div class="lbl">Best WPM</div></div>' +
      '<div class="card"><div class="big">' + st.avgAcc + '%</div><div class="lbl">Average Accuracy</div></div>' +
      '<div class="card"><div class="big">' + st.totalWords + '</div><div class="lbl">Total Words Typed</div></div>' +
      '<div class="card"><div class="big">' + st.count + '</div><div class="lbl">Practice Sessions</div></div>' +
      '<div class="card"><div class="big">' + st.streak + (st.streak === 1 ? ' day' : ' days') + '</div><div class="lbl">Day Streak — practise every day to grow it</div></div>' +
      '<div class="card"><div class="big">Level ' + st.level.level + '</div><div class="lbl">' + st.level.intoLevel + ' / ' + st.level.nextAt + ' words to Level ' + (st.level.level + 1) + '</div>' +
      '<div class="progress-wrap mt"><div class="progress-fill" style="width:' + st.level.pct + '%"></div></div></div>' +
    '</div>' +
    '<h2>This Week</h2><div class="card">' + weeklyHtml + '</div>' +
    '<h2>Continue</h2><div class="grid">' +
      '<div class="card clickable" id="contLesson"><h2 style="margin-top:0">Next Lesson</h2><p class="sub">' + esc(nextLesson.title) + '</p><button class="btn gradient">Continue Lesson</button></div>' +
      '<div class="card clickable" id="contStories"><h2 style="margin-top:0">Stories</h2><p class="sub">Type full stories, chapter by chapter.</p><button class="btn">Open Stories</button></div>' +
      (track === 'en'
        ? '<div class="card clickable" id="contFw"><h2 style="margin-top:0">Free Write</h2><p class="sub">Write your own English with the Grammar Coach.</p><button class="btn">Start Writing</button></div>'
        : '') +
      '<div class="card clickable" id="contTest"><h2 style="margin-top:0">Speed Test</h2><p class="sub">Monkeytype style: time or word-count tests, punctuation and numbers, or your own custom text.</p><button class="btn">Start Test</button></div>' +
      '<div class="card clickable" id="contEndless"><h2 style="margin-top:0">Endless Mode</h2><p class="sub">Newspaper paragraphs in an endless loop — live WPM always on screen.</p><button class="btn">Start the Loop</button></div>' +
      (track === 'en'
        ? '<div class="card clickable" id="contClerk"><h2 style="margin-top:0">Junior Clerk</h2><p class="sub">Professional letters, office documents and a real exam test — pass at 30 WPM net.</p><button class="btn">Open Junior Clerk</button></div>'
        : '') +
    '</div>'
  );
  $('contLesson').addEventListener('click', function () { startLesson(nextLesson.id); });
  $('contStories').addEventListener('click', function () { go('stories'); });
  var fw = $('contFw'); if (fw) fw.addEventListener('click', function () { go('freewrite'); });
  var tst = $('contTest'); if (tst) tst.addEventListener('click', function () { go('speedtest'); });
  var enl = $('contEndless'); if (enl) enl.addEventListener('click', function () { go('endless'); });
  var clk = $('contClerk'); if (clk) clk.addEventListener('click', function () { go('clerk'); });
}

/* ---------------- lessons ---------------- */
function lessonUnlocked(idx) {
  if (idx === 0) return true;
  var prev = lessonsOf()[idx - 1];
  var p = progress[track].lessons[prev.id];
  return !!(p && p.best >= 90);
}
var LOCK_SVG = '<span class="lock-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/></svg></span>';
var CHEV_SVG = '<span class="row-chev"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span>';
function renderLessons() {
  var lessons = lessonsOf();
  var rows = lessons.map(function (l, i) {
    var p = progress[track].lessons[l.id];
    var unlocked = lessonUnlocked(i);
    var stars = (p && p.stars) || 0;
    var starHtml = '<span class="stars" title="' + stars + ' of 3 stars">' + [1, 2, 3].map(function (n) {
      return '<span class="star' + (n <= stars ? ' on' : '') + '">&#9733;</span>';
    }).join('') + '</span>';
    var status = p && p.best ? '<span class="pill done">Best ' + p.best + '%' + (p.bestWpm ? ' • ' + p.bestWpm + ' WPM' : '') + '</span>'
      : '<span class="pill">' + (unlocked ? 'Not started' : 'Locked — pass the previous level at 90%+') + '</span>';
    var prog = p && p.typed ? ' <span class="pill">In progress — saved</span>' : '';
    return '<div class="list-row lesson-node ' + (unlocked ? 'clickable' : 'locked') + '" data-lesson="' + l.id + '">' +
      '<div class="level-badge' + (stars ? ' done' : '') + '">' + (i + 1) + '</div>' +
      (unlocked ? '' : LOCK_SVG) +
      '<div class="row-main"><div class="row-title">' + esc(l.title) + '</div>' +
      '<div class="row-meta">Level ' + (i + 1) + ' of ' + lessons.length + '</div></div>' +
      '<div class="row-side">' + starHtml + status + prog + (unlocked ? CHEV_SVG : '') + '</div></div>';
  }).join('');
  var paras = paragraphsOf().map(function (p) {
    return '<div class="list-row clickable" data-para="' + p.id + '"><div class="row-main"><div class="row-title">' + esc(p.title) + '</div>' +
      '<div class="row-meta">Free practice — no lock, position auto-saved</div></div>' +
      '<div class="row-side"><span class="pill">Paragraph</span>' + CHEV_SVG + '</div></div>';
  }).join('');
  view('<h1>Lessons — ' + trackName() + '</h1><p class="sub">Your level path: pass a level with 90%+ accuracy to unlock the next. Earn up to 3 stars per level — 2 stars at 95%+ accuracy and 12+ WPM, 3 stars at 98%+ and 22+ WPM. Your position is auto-saved.</p>' +
    '<div class="list lesson-path">' + rows + '</div><h2>Practice Paragraphs</h2><div class="list">' + paras + '</div>');
  document.querySelectorAll('[data-lesson]').forEach(function (el) {
    el.addEventListener('click', function () { if (!el.classList.contains('locked')) startLesson(el.getAttribute('data-lesson')); });
  });
  document.querySelectorAll('[data-para]').forEach(function (el) {
    el.addEventListener('click', function () { startParagraph(el.getAttribute('data-para')); });
  });
}
function startLesson(id) {
  var l = lessonsOf().filter(function (x) { return x.id === id; })[0];
  if (!l) return;
  var lp = progress[track].lessons[id] || {};
  startTyping({ kind: 'lesson', id: id, title: l.title, target: l.text, savedTyped: lp.typed || '', savedSecs: lp.secs || 0 });
}
function startParagraph(id) {
  var p = paragraphsOf().filter(function (x) { return x.id === id; })[0];
  if (!p) return;
  var pp2 = progress[track].paragraphs[id] || {};
  startTyping({ kind: 'paragraph', id: id, title: p.title, target: p.text, savedTyped: pp2.typed || '', savedSecs: pp2.secs || 0 });
}

/* ---------------- stories ---------------- */
function chapterUnlocked(story, idx) {
  if (idx === 0) return true;
  var sp = progress[track].stories[story.id];
  return !!(sp && sp.chapters && sp.chapters[idx - 1] && sp.chapters[idx - 1].done);
}
function renderStories() {
  var html = storiesOf().map(function (s) {
    var sp = progress[track].stories[s.id] || { chapters: {} };
    var chs = s.chapters.map(function (c, i) {
      var cp = (sp.chapters || {})[i];
      var unlocked = chapterUnlocked(s, i);
      var status = cp && cp.done ? '<span class="pill done">Completed — best ' + cp.best + '%</span>'
        : cp && cp.typed ? '<span class="pill">In progress — saved</span>'
        : '<span class="pill">' + (unlocked ? 'Not started' : 'Finish the previous chapter') + '</span>';
      return '<div class="list-row ' + (unlocked ? 'clickable' : 'locked') + '" data-story="' + s.id + '" data-ch="' + i + '">' +
        (unlocked ? '' : LOCK_SVG) +
        '<div class="row-main"><div class="row-title">' + esc(c.title) + '</div>' +
        '<div class="row-meta">Chapter ' + (i + 1) + ' of ' + s.chapters.length + '</div></div>' +
        '<div class="row-side">' + status + (unlocked ? CHEV_SVG : '') + '</div></div>';
    }).join('');
    return '<h2>' + esc(s.title) + '</h2><div class="list">' + chs + '</div>';
  }).join('');
  view('<h1>Stories — ' + trackName() + '</h1><p class="sub">Type the story chapter by chapter. Progress is saved — continue tomorrow from the same place.</p>' + html);
  document.querySelectorAll('[data-story]').forEach(function (el) {
    el.addEventListener('click', function () {
      if (el.classList.contains('locked')) return;
      startChapter(el.getAttribute('data-story'), parseInt(el.getAttribute('data-ch'), 10));
    });
  });
}
function startChapter(storyId, idx) {
  var s = storiesOf().filter(function (x) { return x.id === storyId; })[0];
  if (!s) return;
  var sp = progress[track].stories[storyId];
  var chp = (sp && sp.chapters && sp.chapters[idx]) || {};
  startTyping({ kind: 'story', id: storyId + ':' + idx, storyId: storyId, chapter: idx, title: s.title + ' — ' + s.chapters[idx].title, target: s.chapters[idx].text, savedTyped: chp.typed || '', savedSecs: chp.secs || 0 });
}

/* ---------------- typing engine (2-part screen) ---------------- */
var S = null; // active typing session
var lastResult = null;

function segmentTyped(str) {
  if (track !== 'ur') return str.split('');
  var values = Object.keys(PhoneticUrdu.MAP).map(function (k) { return PhoneticUrdu.MAP[k]; })
    .concat(Object.keys(PhoneticUrdu.PUNCT).map(function (k) { return PhoneticUrdu.PUNCT[k]; }))
    .sort(function (a, b) { return b.length - a.length; });
  var units = [], i = 0;
  while (i < str.length) {
    var matched = null;
    for (var v = 0; v < values.length; v++) { if (str.substr(i, values[v].length) === values[v]) { matched = values[v]; break; } }
    units.push(matched || str[i]); i += (matched ? matched.length : 1);
  }
  return units;
}

function startTyping(opts) {
  if (S && !S.finished) persistTypedNow(); // never lose a debounced save on switch
  var target = track === 'ur' ? PhoneticUrdu.normalize(opts.target) : TypingEngine.normalizeForTyping(opts.target, 'en');
  S = {
    track: track, kind: opts.kind, id: opts.id, title: opts.title,
    storyId: opts.storyId, chapter: opts.chapter, bookId: opts.bookId, page: opts.page,
    target: target, units: segmentTyped(opts.savedTyped || ''),
    startedAt: null, elapsedBase: opts.savedTyped ? (opts.savedSecs || 0) : 0, paused: false, finished: false,
    timeLimit: opts.timeLimit || 0, lastKey: null
  };
  S._typed = S.units.join(''); // v1.3.1: cached typed string (no join per keystroke)
  // v2.0 session extras
  S.keyLog = [];
  S.suddenDeath = !!opts.suddenDeath;
  S.died = false;
  S.ghost = opts.ghost || null;         // { pace: [cumCorrect per second], label }
  S.onTick = opts.onTick || null;
  S.race = opts.race || null;
  S.clerkExam = opts.clerkExam || null; // v3.1: { docId, docTitle, minutes } on exam sessions
  S.testBar = !!opts.testBar; // v4.1 Monkeytype mode bar on the test screen
  S._opts = opts; // v4.1: Retry replays the exact session (mode, race, ghost…)
  S.origin = currentScreen === 'typing' ? (S.origin || 'dashboard') : currentScreen;
  S.bannerHtml = opts.bannerHtml || '';
  currentScreen = 'typing'; refreshNav();
  document.body.classList.add('focus-mode'); // v4.0 full focus: chrome hides while typing
  setPageTitle(opts.title);
  var rtl = track === 'ur';
  view(
    '<h1>' + esc(S.title) + '</h1>' +
    (opts.testBar ? '<div id="testBarSlot"></div>' : '') +
    // v4.1: sticky HUD — WPM/accuracy/time stay fixed at the top while
    // the text scrolls underneath (user report: HUD hid when typing down).
    '<div class="hud-sticky"><div class="livebar">' +
      '<div class="stat-chip wpm-chip"><div class="v" id="tWpm">0</div><div class="k"><span class="live-dot"></span>WPM — Live</div></div>' +
      '<div class="stat-chip"><div class="v" id="tAcc">100%</div><div class="k">Accuracy</div></div>' +
      '<div class="stat-chip"><div class="v" id="tErr">0</div><div class="k">Errors</div></div>' +
      '<div class="stat-chip"><div class="v" id="tTime">0:00</div><div class="k">Time</div></div>' +
      '<div class="stat-chip"><div class="v" id="tProg">0%</div><div class="k">Progress</div></div>' +
      (S.timeLimit ? '<div class="stat-chip"><div class="v" id="tLeft">' + S.timeLimit + 's</div><div class="k">Time Left</div></div>' : '') +
    '</div>' +
    '<div class="progress-wrap typing-progress"><div class="progress-fill" id="tBar" style="width:0%"></div></div></div>' +
    '<div id="capsWarn" class="caps-warn hidden"></div>' +
    (S.bannerHtml ? '<div id="sessionBanner">' + S.bannerHtml + '</div>' : '') +
    '<div class="panel ref-panel"><div class="panel-title">Text to type</div><div class="type-text ' + (rtl ? 'urdu-text' : '') + '" id="refText" ' + (rtl ? 'dir="rtl"' : '') + '></div><div id="glideCaret" class="glide-caret"></div><div id="ghostCaret" class="ghost-caret"></div></div>' +
    '<div class="panel typed-panel"><div class="panel-title">Your typing — click here and start typing</div><div class="type-text ' + (rtl ? 'urdu-text' : '') + '" id="typedText" ' + (rtl ? 'dir="rtl"' : '') + '></div></div>' +
    '<div class="rowflex typing-actions"><button class="btn" id="btnPause">Pause</button><button class="btn" id="btnRestart">Restart</button><button class="btn" id="btnFocus">Focus</button><button class="btn gradient" id="btnFinish">Finish Now</button><span class="small-note">Full focus is on — Esc brings the menus back. Your position saves automatically on every keystroke.</span></div>' +
    '<div class="kb" id="kbWrap"></div>'
  );
  renderKb();
  buildKbMap();
  if (opts.testBar) renderTestBar();
  renderTyping();
  $('btnPause').addEventListener('click', togglePause);
  $('btnFocus').addEventListener('click', function () { document.body.classList.add('focus-mode'); focusCapture(); });
  $('btnRestart').addEventListener('click', function () { restartSession(); });
  $('btnFinish').addEventListener('click', function () {
    if (S && S.kind === 'endless') S._endlessEndRequested = true; // v3.0: the button ENDS an endless session
    finishTyping();
  });
  if (S.kind === 'endless') $('btnFinish').textContent = 'End Session';
  if (S.kind === 'clerk-exam') { $('btnPause').style.display = 'none'; $('btnFinish').textContent = 'End Exam Early (practice)'; }
  document.querySelectorAll('.panel').forEach(function (p) { p.addEventListener('click', focusCapture); });
  focusCapture();
  // v2.0: a webfont (JetBrains Mono / Nastaliq) finishing after first paint
  // shifts char offsets — re-place the caret once fonts are ready.
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { if (S && !S.finished && currentScreen === 'typing') queueCaretMove(); });
  }
}
function restartSession() {
  if (!S) return;
  S.units = []; S._typed = ''; S.died = false; S._curWord = null; S._lastCaretTop = null;
  if (S.kind === 'endless' && S.endless) {
    S.endless.combinedLog.length = S.endless.logAtParaStart || 0; // drop this paragraph's keys
    S.keyLog = S.endless.combinedLog;
    S.elapsedBase = elapsedSec(); // session clock keeps running across restart
    S.endless.secondsBase = S.elapsedBase;
  } else { S.keyLog = []; S.elapsedBase = 0; }
  S.startedAt = null; S._everStarted = false; S.paused = false;
  var pb = $('btnPause'); if (pb) pb.textContent = 'Pause';
  if (S.race) { // cars back to the start line immediately
    S.race.aiProg = [0, 0, 0]; S.race.place = 0;
    ['raceYou', 'raceAi0', 'raceAi1', 'raceAi2'].forEach(function (id) { var c = $(id); if (c) c.style.left = '0%'; });
    ['raceYouPct', 'raceAiPct0', 'raceAiPct1', 'raceAiPct2'].forEach(function (id) { var c = $(id); if (c) c.textContent = '0%'; });
    var rp = $('racePos'); if (rp) rp.textContent = 'Position: 4th of 4';
  }
  S._ghostIdx = -1; positionGhostCaret(true);
  persistTypedNow(); renderTyping(); focusCapture();
}
function focusCapture() { var c = $('capture'); if (c) { c.focus({ preventScroll: true }); } }
function typedStr() { return S ? (S._typed != null ? S._typed : S.units.join('')) : ''; }
function elapsedSec() {
  if (!S) return 0;
  var run = S.startedAt ? (performance.now() / 1000 - S.startedAt) : 0;
  return S.elapsedBase + run;
}
function stopTimer() { if (S) { S.elapsedBase = elapsedSec(); S.startedAt = null; } }
function togglePause() {
  if (S && S.kind === 'clerk-exam') return; // exam clock never pauses
  if (!S || S.finished) return;
  if (S.paused) {
    S.paused = false;
    if (S._everStarted) S.startedAt = performance.now() / 1000; // clock starts on first key, not on Resume
    $('btnPause').textContent = 'Pause'; focusCapture();
  } else { stopTimer(); S.paused = true; persistTypedNow(); $('btnPause').textContent = 'Resume'; focusCapture(); }
}
setInterval(function () {
  if (!S || S.finished || S.paused || currentScreen !== 'typing') return;
  if (S.startedAt) {
    updateLiveBar();
    updateGhost();
    if (S.onTick) { try { S.onTick(); } catch (e) { /* mode tick must never break the session */ } }
    if (S.timeLimit && elapsedSec() >= S.timeLimit) finishTyping();
  }
}, 250);

function buildTypeDom() {
  var r = $('refText'), t = $('typedText');
  if (!r || !t || !S) return false;
  var target = S.target, frag = document.createDocumentFragment(), spans = [];
  for (var i = 0; i < target.length; i++) {
    var sp = document.createElement('span');
    sp.className = 'ch todo'; sp.textContent = target[i];
    frag.appendChild(sp); spans.push(sp);
  }
  r.innerHTML = ''; r.appendChild(frag);
  t.innerHTML = '';
  S._refEl = r; S._typedEl = t; S._refSpans = spans; S._typedSpans = [];
  S._cursorEl = null; S._placeholderEl = null; S._rendered = null;
  S._correct = 0; S._errors = 0; S._curIdx = null; S._domTarget = target;
  S._ghostIdx = -1; positionGhostCaret(true);
  return true;
}
// v1.3.1 SPEED FIX: the old renderTyping rebuilt the innerHTML of BOTH
// text panes on every keystroke (one span per character, whole page) —
// that full DOM rebuild was the typing lag the user felt, worst on long
// book pages. Now the character spans are built ONCE per session and a
// keystroke only touches the few spans that changed (common-prefix diff),
// keeping correct/error counts incrementally as it goes.
function renderTyping() {
  if (!S) return;
  var r = $('refText'), t = $('typedText');
  if (!r || !t) return;
  if (!S._refSpans || S._refEl !== r || S._domTarget !== S.target) { if (!buildTypeDom()) return; }
  var typed = typedStr(), target = S.target, prev = S._rendered || '';
  var p = 0, maxP = Math.min(prev.length, typed.length);
  while (p < maxP && prev[p] === typed[p]) p++;
  var i, sp;
  for (i = prev.length - 1; i >= p; i--) {
    sp = S._typedSpans[i];
    if (sp && sp.parentNode) sp.parentNode.removeChild(sp);
    S._typedSpans.length = i;
    if (i < target.length) {
      if (prev[i] === target[i]) S._correct--; else S._errors--;
      S._refSpans[i].className = 'ch todo';
    }
  }
  if (S._placeholderEl && typed.length > 0) { S._placeholderEl.remove(); S._placeholderEl = null; }
  for (i = p; i < typed.length; i++) {
    sp = document.createElement('span');
    var okc = i < target.length && typed[i] === target[i];
    // v4.0.1: red only while wrong — a corrected char is plain 'ok' again.
    var cls2 = okc ? 'ok' : 'bad';
    sp.className = 'ch ' + cls2;
    sp.textContent = typed[i];
    t.appendChild(sp);
    S._typedSpans[i] = sp;
    if (i < target.length) {
      if (okc) S._correct++; else S._errors++;
      S._refSpans[i].className = 'ch ' + cls2;
    }
  }
  // reference-pane cursor
  if (S._curIdx != null && S._curIdx !== typed.length && S._curIdx < target.length && S._curIdx >= typed.length) S._refSpans[S._curIdx].className = 'ch todo';
  if (typed.length < target.length) S._refSpans[typed.length].className = 'ch cur';
  S._curIdx = typed.length;
  // typed-pane: blinking cursor, or the start placeholder when empty
  if (typed.length === 0) {
    if (S._cursorEl) { S._cursorEl.remove(); S._cursorEl = null; }
    if (!S._placeholderEl) {
      S._placeholderEl = document.createElement('span');
      S._placeholderEl.className = 'small-note'; S._placeholderEl.textContent = 'Start typing\u2026';
      t.appendChild(S._placeholderEl);
    }
  } else if (typed.length < target.length) {
    if (!S._cursorEl) {
      S._cursorEl = document.createElement('span');
      S._cursorEl.className = 'ch cur blink'; S._cursorEl.textContent = '\u258c';
    }
    t.appendChild(S._cursorEl); // appendChild moves it to the end if present
  } else if (S._cursorEl) { S._cursorEl.remove(); S._cursorEl = null; }
  S._rendered = typed;
  updateWordTint(typed);
  queueCaretMove();
  updateLiveBar();
  updateKb();
}
// v3.0 word-level error tint (Monkeytype style): when a word is finished
// — its closing space typed, or the text ends — the WHOLE word is tinted
// while any letter in it is currently wrong (v4.0.1: correcting the word
// removes the tint; it is not kept for words that were once wrong). The flow never stops; the user just
// sees which words went wrong. Only the current word and the most recent
// completed word are touched per keystroke, so the keystroke path stays
// light. The tint is paint-only (underline / background on Latin text),
// never a box property — Urdu Nastaliq shaping is unaffected.
function refSpanClass(i, typed) {
  return TypingEngine.charMark(S.target, typed, i);
}
function paintWord(start, end, typed, bad, cur) {
  for (var i = start; i < end; i++) {
    var sp = S._refSpans[i]; if (!sp) continue;
    sp.className = 'ch ' + refSpanClass(i, typed) + (bad ? ' wbad' : '') + (cur ? ' curword' : '');
  }
}
function updateWordTint(typed) {
  if (!S || !S._refSpans || S._domTarget !== S.target) return;
  var target = S.target;
  // the word the cursor is in is not judged yet — clear any old tint
  var curStart = typed.length;
  while (curStart > 0 && target[curStart - 1] !== ' ') curStart--;
  var curEnd = curStart;
  while (curEnd < target.length && target[curEnd] !== ' ') curEnd++;
  // v4.1 Monkeytype current-word highlight: clear the previous word's
  // highlight, then paint the whole current word (typed + untyped part).
  if (S._curWord && (S._curWord[0] !== curStart || S._curWord[1] !== curEnd)) {
    paintWord(S._curWord[0], S._curWord[1], typed, TypingEngine.wordHasError(target, typed, S._curWord[0], S._curWord[1]) && typed.length > S._curWord[1], false);
  }
  S._curWord = [curStart, curEnd];
  paintWord(curStart, curEnd, typed, false, true);
  // judge the most recently completed word (ends at the last typed space,
  // or at the end of the text when everything is typed)
  var sp = typed.length - 1;
  if (sp < 0 || target[sp] !== ' ') {
    if (typed.length === target.length && target.length) sp = target.length;
    else return;
  }
  var wStart = sp - 1;
  while (wStart > 0 && target[wStart - 1] !== ' ') wStart--;
  if (sp === target.length) wStart = curStart;
  var bad = TypingEngine.wordHasError(target, typed, wStart, Math.min(sp, target.length));
  paintWord(wStart, Math.min(sp, target.length), typed, bad);
}
function updateLiveBar() {
  if (!S) return;
  var st;
  if (S.kind === 'endless' && S.endless && S._correct != null) {
    // v3.0: the Endless HUD shows SESSION totals (all paragraphs so far
    // plus the current one) over the session's continuous clock, while
    // Progress stays per-paragraph so the bar still fills each time.
    var tot = S.endless.totals;
    var allCorrect = tot.correct + S._correct;
    var allTyped = tot.typed + typedStr().length;
    var secsE = Math.max(1, elapsedSec());
    st = {
      wpm: Math.round((allCorrect / 5) / (secsE / 60)),
      accuracy: allTyped ? Math.round((allCorrect / allTyped) * 1000) / 10 : 100,
      errors: tot.errors + (S._errors || 0),
      progress: S.target.length ? Math.round((typedStr().length / S.target.length) * 1000) / 10 : 0
    };
  } else if (S._correct != null) {
    // v1.3.1: incremental counts maintained by renderTyping — no full-text scan per keystroke.
    var typedLen = typedStr().length, secs = Math.max(1, elapsedSec());
    st = { wpm: Math.round((S._correct / 5) / (secs / 60)), accuracy: typedLen ? Math.round((S._correct / typedLen) * 1000) / 10 : 100, errors: S._errors || 0, progress: S.target.length ? Math.round((typedLen / S.target.length) * 1000) / 10 : 0 };
  } else {
    st = TypingEngine.computeStats(S.target, typedStr(), Math.max(1, elapsedSec()), S.keyLog);
  }
  if ($('tWpm')) { $('tWpm').textContent = st.wpm; $('tAcc').textContent = st.accuracy + '%'; $('tErr').textContent = st.errors; $('tProg').textContent = Math.floor(st.progress) + '%'; $('tBar').style.width = st.progress + '%'; }
  var s = Math.floor(elapsedSec());
  if ($('tTime')) $('tTime').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  if ($('tLeft')) $('tLeft').textContent = Math.max(0, Math.ceil(S.timeLimit - elapsedSec())) + 's';
}
// v1.2 Caps Lock detection (AUDIT P2-12): Caps Lock silently flips every
// Urdu letter to its Shift variant and makes every English letter a wrong
// capital. Warn on the typing screen as soon as it is seen ON.
function updateCapsWarn(e) {
  var warn = $('capsWarn');
  if (!warn || !e || typeof e.getModifierState !== 'function') return;
  var on = false;
  try { on = e.getModifierState('CapsLock'); } catch (err) { on = false; }
  warn.classList.toggle('hidden', !on);
  if (on) {
    warn.textContent = S && S.track === 'ur'
      ? 'Caps Lock is ON — in Urdu mode Caps Lock changes every letter to its Shift form (a becomes آ). Please turn Caps Lock OFF.'
      : 'Caps Lock is ON — every letter will be typed as a CAPITAL. Please turn Caps Lock OFF.';
    warn.classList.toggle('caps-strong', S && S.track === 'ur');
  }
}
window.addEventListener('beforeunload', function () { if (!window._numiNoPersist) persistTypedNow(); });
document.addEventListener('keyup', function (e) {
  if (e.key === 'Tab') window._tabHeld = false;
  if (S && currentScreen === 'typing') { updateCapsWarn(e); clearKbActive(); }
});

document.addEventListener('keydown', function (e) {
  if (!S || S.finished || S.paused || currentScreen !== 'typing') return;
  if (!$('resultModal').classList.contains('hidden')) return;
  var tag = (e.target && e.target.tagName) || '';
  if ((tag === 'INPUT' && e.target.id !== 'capture') || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  updateCapsWarn(e);
  if (e.key === 'Backspace') {
    e.preventDefault();
    if (S.units.length) { var popped = S.units.pop(); S._typed = S._typed.slice(0, S._typed.length - popped.length); persistTyped(); renderTyping(); }
    return;
  }
  if (e.key.length !== 1) return; // Shift, CapsLock, arrows… do nothing
  e.preventDefault();
  if (settings.zen) document.body.classList.add('zen'); // v2.0 Zen: chrome fades while typing
  if (!S.startedAt) { S.startedAt = performance.now() / 1000; S._everStarted = true; }
  var unit;
  if (S.track === 'ur') {
    unit = PhoneticUrdu.convert(e.key);
    if (unit === null) return; // unmapped key: nothing typeable (references are normalised, so this cannot block a page)
  } else unit = e.key;
  var pos = typedStr().length;
  if (pos + unit.length > S.target.length) return;
  S.units.push(unit);
  S._typed += unit;
  S.lastKey = e.key;
  // v2.0: per-key log for analytics (raw/net WPM, consistency, latency, bigrams)
  var keyOk = true;
  for (var ci = 0; ci < unit.length; ci++) {
    var expCh = pos + ci < S.target.length ? S.target[pos + ci] : '';
    var thisOk = expCh === unit[ci];
    if (!thisOk) keyOk = false;
    S.keyLog.push({ t: Math.round(elapsedSec() * 1000), pos: pos + ci, exp: expCh, ok: thisOk });
  }
  // v1.2 keyboard sounds: click on a correct key, soft error sound on a
  // wrong one (both fire-and-forget via NumiSounds; see sounds.js).
  if (S.target.substr(pos, unit.length) !== unit) { if (window.NumiSounds) NumiSounds.error(); }
  else if (window.NumiSounds) NumiSounds.click();
  persistTyped();
  renderTyping();
  if (S.suddenDeath && !keyOk) { S.died = true; finishTyping(); return; }
  if (typedStr().length >= S.target.length) finishTyping();
});

var _persistTimer = null;
// v1.3.1: persisting serialised the whole progress object on EVERY
// keystroke — part of the typing lag. Now keystrokes only schedule a
// save (~0.7s after the last key); pause/finish/restart/unload flush
// immediately via persistTypedNow(), so no position is ever lost.
function persistTyped() {
  if (!S) return;
  if (_persistTimer) clearTimeout(_persistTimer);
  _persistTimer = setTimeout(function () { _persistTimer = null; persistTypedNow(); }, 700);
}
function persistTypedNow() {
  if (_persistTimer) { clearTimeout(_persistTimer); _persistTimer = null; }
  if (!S) return;
  // v1.3.1 hardening: a stored progress object from an older version may
  // lack a track bucket — create what's missing instead of throwing
  // (a throw here once froze the typing screen before it could render).
  var tp = progress[S.track];
  if (!tp) { tp = progress[S.track] = { lessons: {}, stories: {}, paragraphs: {} }; }
  if (!tp.lessons) tp.lessons = {};
  if (!tp.stories) tp.stories = {};
  if (!tp.paragraphs) tp.paragraphs = {};
  var typed = typedStr();
  // v1.2 (AUDIT P1-4): persist ONLY the small progress key that changed.
  var secs = Math.round(elapsedSec() * 10) / 10;
  if (S.kind === 'lesson') { var l = progress[S.track].lessons[S.id] || {}; l.typed = typed; l.secs = secs; progress[S.track].lessons[S.id] = l; saveProgress(); }
  else if (S.kind === 'paragraph') { var p = progress[S.track].paragraphs[S.id] || {}; p.typed = typed; p.secs = secs; progress[S.track].paragraphs[S.id] = p; saveProgress(); }
  else if (S.kind === 'story') {
    var sp = progress[S.track].stories[S.storyId] || { chapters: {} };
    sp.chapters = sp.chapters || {}; sp.chapters[S.chapter] = sp.chapters[S.chapter] || {}; sp.chapters[S.chapter].typed = typed; sp.chapters[S.chapter].secs = secs;
    progress[S.track].stories[S.storyId] = sp; saveProgress();
  }
  // speedtest / drill: nothing to resume, nothing to persist per keystroke.
}


/* ---------------- v2.0 gliding caret + ghost marker ---------------- */
var _caretState = null, _caretRaf = 0;
function caretTargets() {
  if (!S || !S._refSpans) return null;
  var idx = typedStr().length;
  var el = $('glideCaret'); if (!el) return null;
  if (idx >= S.target.length) return { el: el, hide: true };
  var sp = S._refSpans[idx]; if (!sp) return { el: el, hide: true };
  var rt = $('refText'); // spans are positioned inside refText; carets live in the panel
  var ox = rt ? rt.offsetLeft : 0, oy = rt ? rt.offsetTop : 0;
  return { el: el, hide: false, x: ox + sp.offsetLeft, y: oy + sp.offsetTop, w: Math.max(2, sp.offsetWidth), h: sp.offsetHeight };
}
function queueCaretMove() {
  var tg = caretTargets(); if (!tg) return;
  // v4.1: keep the caret on screen — when typing moves to a line below
  // the visible area, scroll #main so the line sits under the sticky HUD.
  if (!tg.hide && S && S._refSpans && S.target.length) {
    var spEl = S._refSpans[Math.min(typedStr().length, S.target.length - 1)];
    if (spEl) { // check every keystroke: manual scroll-away also recovers
      S._lastCaretTop = spEl.offsetTop;
      var main = $('main'), hud = document.querySelector('.hud-sticky');
      if (main && spEl.getBoundingClientRect) {
        var r = spEl.getBoundingClientRect(), mr = main.getBoundingClientRect();
        var hudH = hud ? hud.getBoundingClientRect().height : 0;
        if (r.bottom > mr.bottom - 90 || r.top < mr.top + hudH + 8) {
          main.scrollTop += (r.top - mr.top) - hudH - 90;
        }
      }
    }
  }
  if (tg.hide) { tg.el.style.opacity = '0'; _caretState = null; return; }
  tg.el.style.opacity = '1';
  if (!_caretState) {
    _caretState = { x: tg.x, y: tg.y, w: tg.w, h: tg.h };
    paintCaret(tg.el, _caretState);
  }
  _caretState.tx = tg.x; _caretState.ty = tg.y; _caretState.tw = tg.w; _caretState.th = tg.h;
  if (!_caretRaf) {
    var step = function () {
      _caretRaf = 0;
      if (!_caretState || currentScreen !== 'typing') return;
      var c = _caretState, dx = c.tx - c.x, dy = c.ty - c.y;
      c.x += dx * 0.35; c.y += dy * 0.35; c.w = c.tw; c.h = c.th;
      var el2 = $('glideCaret'); if (!el2) { _caretState = null; return; }
      paintCaret(el2, c);
      if (Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4) _caretRaf = requestAnimationFrame(step);
    };
    _caretRaf = requestAnimationFrame(step);
  }
}
function paintCaret(el, c) {
  var style = settings.caretStyle || 'line';
  var x = c.x, y = c.y, w = 3, h = c.h;
  if (style === 'block') { w = Math.max(8, c.w); }
  else if (style === 'underline') { w = Math.max(8, c.w); h = 3; y = c.y + c.h - 3; }
  else { x = c.x - 1; }
  el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  el.style.width = w + 'px';
  el.style.height = h + 'px';
}
function ghostIndex() {
  if (!S || !S.ghost || !S.ghost.pace || !S.ghost.pace.length) return -1;
  var sec = Math.floor(elapsedSec());
  if (sec < 1) return 0;
  return S.ghost.pace[Math.min(sec - 1, S.ghost.pace.length - 1)];
}
function positionGhostCaret(snap) {
  var el = $('ghostCaret'); if (!el || !S) return;
  var idx = S._ghostIdx;
  if (!S.ghost || idx == null || idx < 0 || idx >= S.target.length || !S._refSpans || !S._refSpans[idx]) { el.style.opacity = '0'; return; }
  var sp = S._refSpans[idx];
  var rt2 = $('refText');
  var ox2 = rt2 ? rt2.offsetLeft : 0, oy2 = rt2 ? rt2.offsetTop : 0;
  el.style.opacity = '1';
  el.style.transform = 'translate(' + (ox2 + sp.offsetLeft - 1) + 'px,' + (oy2 + sp.offsetTop) + 'px)';
  el.style.height = sp.offsetHeight + 'px';
}
function updateGhost() {
  if (!S || !S.ghost) return;
  var idx = ghostIndex();
  if (idx !== S._ghostIdx) { S._ghostIdx = idx; positionGhostCaret(false); }
}
// Zen mode: any mouse movement brings the chrome back until the next key.
document.addEventListener('mousemove', function () {
  if (document.body.classList.contains('zen')) document.body.classList.remove('zen');
});
// Quick restart: Tab+Enter on the typing screen (v2.0). v4.0: Esc now
// leaves full-focus mode instead of restarting (the plan's rule: typing
// hides all chrome, Esc brings it back).
document.addEventListener('keydown', function (e) {
  if (!S || currentScreen !== 'typing' || S.finished) return;
  if (!$('resultModal').classList.contains('hidden')) return;
  if (e.key === 'Escape') {
    if (document.body.classList.contains('focus-mode')) { e.preventDefault(); document.body.classList.remove('focus-mode'); }
    return;
  }
  if (e.key === 'Escape') document.body.classList.remove('zen');
  var restart = (e.key === 'Enter' && e.shiftKey === false && window._tabHeld);
  if (e.key === 'Tab') {
    window._tabHeld = true;
    if (document.body.classList.contains('focus-mode')) e.preventDefault();
    return;
  }
  if (restart) { e.preventDefault(); restartSession(); }
});

/* ---------------- on-screen keyboards ---------------- */
var KB_ROWS_EN = ['qwertyuiop', 'asdfghjkl;', 'zxcvbnm,.'];
var KB_ROW_NUM = '1234567890';
// v1.2 finger guide (AUDIT P2-10): which finger presses each key.
// Zones: lp/rp = pinkies, lr/rr = ring, lm/rm = middle, li/ri = index,
// th = thumbs (space). Keys are colour-coded by finger + a legend.
var FINGER_OF = {};
(function buildFingers() {
  var zones = {
    lp: '1qaz', lr: '2wsx', lm: '3edc', li: '45rtfgvb',
    ri: '67yuhjnm', rm: '8ik,', rr: '9ol.', rp: '0p;\''
  };
  Object.keys(zones).forEach(function (z) {
    zones[z].split('').forEach(function (k) { FINGER_OF[k] = z; });
  });
  FINGER_OF[' '] = 'th';
})();
var FINGER_LABEL = { lp: 'Left Pinky', lr: 'Left Ring', lm: 'Left Middle', li: 'Left Index', ri: 'Right Index', rm: 'Right Middle', rr: 'Right Ring', rp: 'Right Pinky', th: 'Thumbs' };
function fingerClass(k) { var f = FINGER_OF[k]; return f ? ' fing-' + f : ''; }
function fingerLegendHtml() {
  return '<div class="finger-legend">' + ['lp', 'lr', 'lm', 'li', 'ri', 'rm', 'rr', 'rp', 'th'].map(function (z) {
    return '<span class="fleg fing-' + z + '">' + FINGER_LABEL[z] + '</span>';
  }).join('') + '</div>';
}
function spaceKeyHtml(extra) {
  return '<div class="kb-row"><div class="key space-key' + fingerClass(' ') + '" data-key=" ">' + (extra || 'Space — both thumbs') + '</div></div>';
}
function renderKb() {
  var wrap = $('kbWrap'); if (!wrap) return;
  if (track === 'ur') {
    var digitRow = '<div class="kb-row">' + KB_ROW_NUM.split('').map(function (k) {
      var u = PhoneticUrdu.convert(k) || k;
      return '<div class="key' + fingerClass(k) + '" data-key="' + esc(k) + '">' + esc(k) + '<span class="u">' + esc(u) + '</span></div>';
    }).join('') + '</div>';
    wrap.innerHTML = digitRow + KB_ROWS_EN.map(function (row) {
      return '<div class="kb-row">' + row.split('').map(function (k) {
        var u = PhoneticUrdu.convert(k) || k;
        return '<div class="key' + fingerClass(k) + '" data-key="' + esc(k) + '">' + esc(k) + '<span class="u">' + esc(u) + '</span></div>';
      }).join('') + '</div>';
    }).join('') + spaceKeyHtml('Space') + fingerLegendHtml() +
    '<p class="small-note" style="text-align:center">Phonetic keyboard — hold Shift for the second letter on each key (see Phonetic Chart). Number keys type Urdu digits. Next needed key glows cyan; key colours show which finger to use.</p>';
  } else {
    var numRow = '<div class="kb-row">' + KB_ROW_NUM.split('').map(function (k) {
      return '<div class="key' + fingerClass(k) + '" data-key="' + esc(k) + '">' + esc(k) + '</div>';
    }).join('') + '</div>';
    wrap.innerHTML = numRow + KB_ROWS_EN.map(function (row) {
      return '<div class="kb-row">' + row.split('').map(function (k) {
        return '<div class="key' + fingerClass(k) + '" data-key="' + esc(k) + '">' + esc(k.toUpperCase()) + '</div>';
      }).join('') + '</div>';
    }).join('') + spaceKeyHtml() + fingerLegendHtml() +
    '<p class="small-note" style="text-align:center">Key colours show which FINGER presses each key — learn the colours and your fingers will find the keys without looking.</p>';
  }
}
var KB_MAP = null, KB_PREV = { next: null, active: null };
function buildKbMap() {
  var wrap = $('kbWrap'); KB_MAP = {}; KB_PREV = { next: null, active: null };
  if (!wrap) return;
  wrap.querySelectorAll('.key').forEach(function (el) { KB_MAP[el.getAttribute('data-key')] = el; });
}
var KB_SYMBOL_BASE = { '!':'1','@':'2','#':'3','$':'4','%':'5','^':'6','&':'7','*':'8','(':'9',')':'0','_':'-','+':'=','{':'[','}':']','|':'\\',':':';','"':"'",'<':',','>':'.','?':'/','~':'`' };
function kbBaseKey(ch) {
  if (!ch) return null;
  var k = ch.toLowerCase();
  return KB_SYMBOL_BASE[ch] || k;
}
function clearKbActive() {
  if (KB_MAP && KB_PREV.active && KB_MAP[KB_PREV.active]) KB_MAP[KB_PREV.active].classList.remove('active');
  KB_PREV.active = null;
  if (S) S.lastKey = null;
}
function updateKb() {
  var wrap = $('kbWrap'); if (!wrap || !S) return;
  var nextChar = S.target[typedStr().length];
  var nextKey = null;
  if (nextChar) nextKey = S.track === 'ur' ? PhoneticUrdu.keyForChar(nextChar) : (nextChar === ' ' ? ' ' : kbBaseKey(nextChar));
  var activeKey = S.lastKey ? kbBaseKey(S.lastKey) : null;
  if (!KB_MAP) { // fallback for any keyboard not built by renderKb
    wrap.querySelectorAll('.key').forEach(function (el) {
      var k = el.getAttribute('data-key');
      el.classList.toggle('next', !!nextKey && k === nextKey);
      el.classList.toggle('active', !!activeKey && k === activeKey);
    });
    return;
  }
  // v1.3.1: touch only the keys whose highlight actually changed.
  if (KB_PREV.next !== nextKey) {
    if (KB_PREV.next && KB_MAP[KB_PREV.next]) KB_MAP[KB_PREV.next].classList.remove('next');
    if (nextKey && KB_MAP[nextKey]) KB_MAP[nextKey].classList.add('next');
    KB_PREV.next = nextKey;
  }
  if (KB_PREV.active !== activeKey) {
    if (KB_PREV.active && KB_MAP[KB_PREV.active]) KB_MAP[KB_PREV.active].classList.remove('active');
    if (activeKey && KB_MAP[activeKey]) KB_MAP[activeKey].classList.add('active');
    KB_PREV.active = activeKey;
  }
}

/* ---------------- finish + result report ---------------- */
function finishTyping() {
  if (!S || S.finished) return;
  // v3.0 Endless Mode: finishing a paragraph never stops the loop — the
  // next newspaper paragraph loads at once. Only the End Session button
  // (which sets _endlessEndRequested) closes the session with a summary.
  if (S.kind === 'endless') {
    if (S._endlessEndRequested) finishEndlessSession();
    else advanceEndless();
    return;
  }
  persistTypedNow();
  stopTimer(); S.finished = true;
  var typed = typedStr();
  var stats = TypingEngine.computeStats(S.target, typed, Math.max(1, elapsedSec()), S.keyLog);
  // v1.2 pass gate (AUDIT P1-2): a session COUNTS (recorded in Stats and
  // history) only when >= 95% of the text was typed; it PASSES (best
  // recorded, next item unlocked, chapter/page done) only when it counts
  // AND accuracy >= 90%. Speed tests always count (they end by timer).
  // "Finish Now" below 95% is practice only — nothing is recorded.
  // v2.0 analytics from the per-key log
  var analytics = null;
  if (S.keyLog && S.keyLog.length > 1) {
    try { analytics = TypingEngine.analyzeSession(S.target, typed, S.keyLog, Math.max(1, elapsedSec())); } catch (e) { analytics = null; }
  }
  // v2.0 race result: place = 1 + AI cars ahead of your correct-char progress
  if (S.race && S.race.aiProg) {
    var myProg = S.target.length ? stats.correctChars / S.target.length : 0;
    var ahead = 0;
    S.race.aiProg.forEach(function (p) { if (p > myProg) ahead++; });
    S.race.place = ahead + 1;
  }
  var gate;
  if (S.kind === 'speedtest' || S.kind === 'clerk-exam') {
    // Timed tests count once real typing happened; untimed modes
    // (words/paragraph/letters/custom) must be (nearly) finished.
    var countedTest = S.timeLimit ? stats.typedChars >= 10 : stats.progress >= 95;
    if (S.kind === 'clerk-exam') {
      // Exam verdict only after the full exam time (or full text typed);
      // finishing early is practice, never a PASS.
      countedTest = stats.typedChars >= 10 && (elapsedSec() >= S.timeLimit - 2 || stats.progress >= 99);
    }
    gate = { counted: countedTest, passed: countedTest };
  } else {
    gate = TypingEngine.passGate(stats.typedChars, S.target.length, stats.accuracy);
  }
  lastResult = { session: S, stats: stats, gate: gate, analytics: analytics };
  if (gate.counted) {
    var rec = { date: Date.now(), kind: S.kind, title: S.title, wpm: stats.wpm, accuracy: stats.accuracy, errors: stats.errors, seconds: stats.seconds, correctChars: stats.correctChars, wrongKeys: stats.wrongKeys };
    if (analytics) { rec.rawWpm = analytics.rawWpm; rec.consistency = analytics.consistency; rec.pace = analytics.pace; rec.bigrams = analytics.wrongBigrams; }
    rec.ref = { kind: S.kind, id: S.id, storyId: S.storyId, chapter: S.chapter, bookId: S.bookId, page: S.page, targetLen: S.target.length };
    if (S.race && S.race.place) rec.place = S.race.place;
    if (S.clerkExam) { // v3.1: tag exam runs so Statistics can identify them
      var cv = TypingEngine.clerkVerdict(stats.wpm, stats.accuracy);
      rec.examPass = cv.passed; rec.examMinutes = S.clerkExam.minutes; rec.examDoc = S.clerkExam.docTitle;
    }
    if (S.ghost && analytics) rec.ghostDiff = stats.correctChars - (S.ghost.pace.length ? S.ghost.pace[S.ghost.pace.length - 1] : 0);
    sessions[S.track].push(rec);
    saveSessions();
  }
  // progress bookkeeping — best / done / unlocks only on a PASS.
  if (S.kind === 'lesson') {
    var l = progress[S.track].lessons[S.id] || {};
    if (gate.passed) {
      l.best = Math.max(l.best || 0, stats.accuracy); l.typed = '';
      // v4.0: stars (TypingClub style) + best WPM per lesson, per profile
      l.bestWpm = Math.max(l.bestWpm || 0, stats.wpm);
      var earned = TypingEngine.lessonStars(stats.accuracy, stats.wpm);
      if (earned > (l.stars || 0)) l.stars = earned;
    }
    progress[S.track].lessons[S.id] = l; saveProgress();
  } else if (S.kind === 'paragraph') {
    var pp = progress[S.track].paragraphs[S.id] || {};
    if (gate.passed) { pp.best = Math.max(pp.best || 0, stats.accuracy); pp.typed = ''; }
    progress[S.track].paragraphs[S.id] = pp; saveProgress();
  } else if (S.kind === 'story') {
    var sp = progress[S.track].stories[S.storyId] || { chapters: {} }; sp.chapters = sp.chapters || {};
    var cp = sp.chapters[S.chapter] || {};
    if (gate.passed) { cp.done = true; cp.typed = ''; cp.best = Math.max(cp.best || 0, stats.accuracy); }
    sp.chapters[S.chapter] = cp; progress[S.track].stories[S.storyId] = sp; saveProgress();
  }
  if (gate.counted && window.NumiSounds) NumiSounds.success();
  showResult(stats, gate);
}
function heatClass(n) { return n >= 5 ? 'heat3' : n >= 3 ? 'heat2' : n >= 1 ? 'heat1' : ''; }
function buildHeatmap(wrongKeys, forTrack) {
  if (forTrack === 'ur') {
    var byKey = {};
    Object.keys(wrongKeys).forEach(function (ch) { var k = PhoneticUrdu.keyForChar(ch); if (k) byKey[k.toLowerCase()] = (byKey[k.toLowerCase()] || 0) + wrongKeys[ch]; });
    return '<div class="kb">' + KB_ROWS_EN.slice(0, 3).map(function (row) {
      return '<div class="kb-row">' + row.split('').map(function (k) {
        var u = PhoneticUrdu.convert(k) || k;
        return '<div class="key ' + heatClass(byKey[k] || 0) + '">' + esc(k) + '<span class="u">' + esc(u) + '</span></div>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }
  var byKeyEn = {};
  Object.keys(wrongKeys).forEach(function (ch) { var k = ch.toLowerCase(); byKeyEn[k] = (byKeyEn[k] || 0) + wrongKeys[ch]; });
  return '<div class="kb">' + KB_ROWS_EN.map(function (row) {
    return '<div class="kb-row">' + row.split('').map(function (k) {
      return '<div class="key ' + heatClass(byKeyEn[k] || 0) + '">' + esc(k.toUpperCase()) + '</div>';
    }).join('') + '</div>';
  }).join('') + '</div>';
}
// What "Next" means for the finished session (v1.2, AUDIT P2-9).
// Returns { label, start } or null. Next is offered only after a PASS.
function nextItemFor(s) {
  if (s.kind === 'lesson') {
    var lessons = lessonsOf();
    var idx = lessons.findIndex(function (l) { return l.id === s.id; });
    if (idx >= 0 && idx + 1 < lessons.length) {
      var nl = lessons[idx + 1];
      return { label: 'Next Lesson →', start: function () { startLesson(nl.id); } };
    }
  } else if (s.kind === 'story') {
    var story = storiesOf().filter(function (x) { return x.id === s.storyId; })[0];
    if (story && s.chapter + 1 < story.chapters.length) {
      return { label: 'Next Chapter →', start: function () { startChapter(s.storyId, s.chapter + 1); } };
    }
    } else if (s.kind === 'paragraph') {
    var paras = paragraphsOf();
    var pi = paras.findIndex(function (p) { return p.id === s.id; });
    if (pi >= 0 && pi + 1 < paras.length) {
      var np = paras[pi + 1];
      return { label: 'Next Paragraph →', start: function () { startParagraph(np.id); } };
    }
  } else if (s.kind === 'clerk') {
    var docs = clerkDocs();
    var ci = docs.findIndex(function (d) { return d.id === s.id; });
    if (ci >= 0 && ci + 1 < docs.length) {
      var nd = docs[ci + 1];
      return { label: 'Next Document →', start: function () { startClerkDoc(nd.id); } };
    }
  }
  return null;
}
function showResult(stats, gate) {
  document.body.classList.remove('focus-mode'); document.body.classList.remove('zen');
  var wrongKeysHtml = stats.topWrongKeys.length
    ? stats.topWrongKeys.map(function (w) { return '<span class="pill">' + esc(w.key === ' ' ? 'Space' : w.key) + ' × ' + w.count + '</span>'; }).join(' ')
    : 'None — perfect keys!';
  var wrongWordsHtml = stats.topWrongWords.length
    ? stats.topWrongWords.map(function (w) { return '<span class="pill">' + esc(w.key) + ' × ' + w.count + '</span>'; }).join(' ')
    : 'None!';
  var statusHtml;
  if (S.clerkExam) {
    // v3.1 Junior Clerk exam verdict: net WPM (stats.wpm counts correct
    // characters only) against the 30 WPM Junior Clerk requirement.
    var grossWpm = stats.seconds > 0 ? Math.round((stats.typedChars / 5) / (stats.seconds / 60)) : 0;
    var verdict = TypingEngine.clerkVerdict(stats.wpm, stats.accuracy);
    statusHtml = '<div class="notice ' + (verdict.passed ? 'notice-success' : 'notice-warn') + '"><strong>Junior Clerk Exam: ' + (verdict.passed ? 'PASS' : 'TRY AGAIN') + '</strong>' +
      '<p class="small-note">Junior Clerk requirement: 30 WPM net speed. Your result on <strong>' + esc(S.clerkExam.docTitle) + '</strong> (' + S.clerkExam.minutes + ' minutes): <strong>Net ' + stats.wpm + ' WPM</strong> • Gross ' + grossWpm + ' WPM • Accuracy ' + stats.accuracy + '% • ' + stats.errors + ' errors. ' +
      (verdict.passed ? 'You meet the Junior Clerk typing requirement — this result is saved in your Statistics.' : 'You need ' + (verdict.required - stats.wpm) + ' more net WPM to pass. Practise the document below and try the exam again — this result is saved in your Statistics.') + '</p></div>';
  } else if (S.died) {
    statusHtml = '<div class="notice notice-warn"><strong>Sudden Death!</strong>' +
      '<p class="small-note">One wrong key ended the run at ' + Math.floor(stats.progress) + '% of the text. In Sudden Death there are no second chances — try again and type carefully.</p></div>';
  } else if (!gate.counted) {
    statusHtml = '<div class="notice notice-warn"><strong>Practice — not counted.</strong>' +
      '<p class="small-note">You typed ' + Math.floor(stats.progress) + '% of the text. A session only counts (and can pass) when you type at least 95% of it. Your position is saved — continue any time.</p></div>';
  } else if (gate.passed && S.kind !== 'speedtest') {
    statusHtml = '<div class="notice notice-success"><strong>Passed.</strong>' +
      '<p class="small-note">This session is saved in your Statistics' + (S.kind === 'lesson' ? ' and the next lesson is unlocked.' : '.') + '</p></div>';
  } else if (gate.counted) {
    statusHtml = '<div class="notice notice-info"><strong>Session saved.</strong>' +
      '<p class="small-note">' + (S.kind === 'speedtest' ? 'Speed test result recorded.' : 'To PASS and unlock the next item you need 90%+ accuracy — your accuracy was ' + stats.accuracy + '%. Your typed position is saved, so you can continue and improve it.') + '</p></div>';
  }
  // Copy-mode grammar notes: capitals / punctuation missed vs the original.
  var notes = TypingEngine.copyModeNotes(S.target, typedStr());
  var notesHtml = '';
  if (notes.capitals.length || notes.punctuation.length) {
    var parts = [];
    if (notes.capitals.length) parts.push('missed capital letter' + (notes.capitals.reduce(function (a, c) { return a + c.count; }, 0) > 1 ? 's' : '') + ': ' + notes.capitals.map(function (c) { return '<strong>' + esc(c.char) + '</strong> × ' + c.count; }).join(', '));
    if (notes.punctuation.length) parts.push('missed punctuation: ' + notes.punctuation.map(function (c) { return '<strong>' + esc(c.char) + '</strong> × ' + c.count; }).join(', '));
    notesHtml = '<p><strong>Grammar notes:</strong> you ' + parts.join(' and ') + ' compared with the original text.</p>';
  }
  // v2.0: race / ghost outcome lines
  var outcomeHtml = '';
  if (S.race && S.race.place) {
    var myProg2 = S.target.length ? stats.correctChars / S.target.length : 0;
    var aheadNames = S.race.ai.filter(function (r, i) { return S.race.aiProg && S.race.aiProg[i] > myProg2; }).map(function (r) { return r.name + ' (' + r.wpm + ' WPM)'; }).join(', ');
    // v4.0: podium-style finish — all four racers ranked by final progress
    var standings = [{ name: 'You', prog: myProg2, color: '#34d399', you: true }]
      .concat(S.race.ai.map(function (r, i) { return { name: r.name, prog: (S.race.aiProg && S.race.aiProg[i]) || 0, color: r.color, you: false }; }))
      .sort(function (a, b) { return b.prog - a.prog; });
    var heights = [64, 46, 32];
    var podium = '<div class="podium">' + standings.slice(0, 3).map(function (r, i) {
      return '<div class="podium-step' + (r.you ? ' you' : '') + '"><div class="podium-car" style="color:' + r.color + '">' + CAR_SVG + '</div>' +
        '<div class="podium-name">' + esc(r.name) + '</div><div class="podium-bar" style="height:' + heights[i] + 'px">' + (i + 1) + '</div></div>';
    }).join('') + '</div>' +
    '<p class="small-note podium-4th">4th: ' + esc(standings[3].name) + ' — ' + Math.round(standings[3].prog * 100) + '% of the text</p>';
    outcomeHtml += '<div class="notice ' + (S.race.place === 1 ? 'notice-ok' : '') + '"><strong>Race result: you finished #' + S.race.place + ' of 4.</strong>' +
      (S.race.place === 1 ? '<p class="small-note">You beat Bolt, Comet and Vortex. Champion!</p>' : '<p class="small-note">Ahead of you: ' + aheadNames + '.</p>') + podium + '</div>';
  }
  if (S.ghost) {
    var gFinal = S.ghost.pace && S.ghost.pace.length ? S.ghost.pace[S.ghost.pace.length - 1] : 0;
    var gDiff = stats.correctChars - gFinal;
    outcomeHtml += '<div class="notice ' + (gDiff >= 0 ? 'notice-ok' : '') + '"><strong>Ghost race: ' + (gDiff >= 0 ? 'you BEAT your best pace by ' + gDiff + ' characters!' : 'your best pace was ' + (-gDiff) + ' characters ahead this time.') + '</strong></div>';
  }
  // v2.0: deep analytics (raw vs net, consistency, chart, latency, bigrams)
  var analyticsHtml = '';
  var an = lastResult && lastResult.analytics;
  if (an) {
    var maxW = Math.max(10, Math.max.apply(null, an.perSecond.map(function (b) { return b.wpm; })));
    var xFor = function (i) { return an.perSecond.length > 1 ? Math.round((i / (an.perSecond.length - 1)) * 500) + 10 : 260; };
    var pts = an.perSecond.map(function (b, i) { return xFor(i) + ',' + Math.round(105 - (b.wpm / maxW) * 90); }).join(' ');
    var dots = an.perSecond.map(function (b, i) {
      if (!b.errors) return '';
      return '<circle cx="' + xFor(i) + '" cy="' + Math.round(105 - (b.wpm / maxW) * 90) + '" r="4" fill="#f87171"><title>Second ' + b.s + ': ' + b.errors + ' error(s)</title></circle>';
    }).join('');
    analyticsHtml =
      '<h3 class="result-sub">Deep Analytics</h3>' +
      '<div class="stat-grid">' +
        '<div class="card"><div class="big">' + an.rawWpm + '</div><div class="lbl">Raw WPM (all keys)</div></div>' +
        '<div class="card"><div class="big">' + an.netWpm + '</div><div class="lbl">Net WPM (correct only)</div></div>' +
        '<div class="card"><div class="big">' + an.consistency + '%</div><div class="lbl">Consistency (steady rhythm)</div></div>' +
      '</div>' +
      '<div class="card chart-card"><div class="panel-title">Speed over time — red dots = seconds with errors</div>' +
      '<svg viewBox="0 0 520 120" class="wpm-chart" role="img" aria-label="WPM chart"><polyline points="' + pts + '" fill="none" stroke="var(--accent)" stroke-width="2"/>' + dots + '</svg></div>' +
      (an.keyLatency.length ? '<p><strong>Slowest keys</strong> (thinking time before the key): ' + an.keyLatency.map(function (k) { return '<span class="pill">' + esc(k.key === ' ' ? 'Space' : k.key) + ' — ' + k.ms + 'ms</span>'; }).join(' ') + '</p>' : '') +
      (an.wrongBigrams.length ? '<p><strong>Weak letter pairs:</strong> ' + an.wrongBigrams.map(function (b) { return '<span class="pill">“' + esc(b.key) + '” × ' + b.count + '</span>'; }).join(' ') + '</p>' +
        '<button class="btn gradient" id="btnBigramDrill">Practise These Letter Pairs</button>' : '');
  }
  var heroHtml = '';
  if (S.kind === 'speedtest' || S.clerkExam) {
    // v4.1 Monkeytype result hero: WPM, accuracy, consistency up top.
    var cons = an ? an.consistency : null;
    heroHtml = '<div class="mt-hero"><div class="mt-wpm">' + stats.wpm + '<span> WPM</span></div>' +
      '<div class="mt-acc">' + stats.accuracy + '%<span> accuracy</span></div>' +
      (cons != null ? '<div class="mt-acc">' + cons + '%<span> consistency</span></div>' : '') + '</div>';
  }
  $('resultBody').innerHTML =
    heroHtml + statusHtml + outcomeHtml + analyticsHtml +
    '<div class="result-grid">' +
      '<div class="card"><div class="big">' + stats.wpm + '</div><div class="lbl">WPM</div></div>' +
      '<div class="card"><div class="big">' + stats.accuracy + '%</div><div class="lbl">Accuracy</div></div>' +
      '<div class="card"><div class="big">' + stats.errors + '</div><div class="lbl">Errors</div></div>' +
      '<div class="card"><div class="big">' + stats.seconds + 's</div><div class="lbl">Time</div></div>' +
    '</div>' +
    '<p><strong>Top wrong keys:</strong> ' + wrongKeysHtml + '</p>' +
    '<p><strong>Top wrong words:</strong> ' + wrongWordsHtml + '</p>' +
    notesHtml +
    '<p class="small-note">Best correct streak: ' + stats.bestStreak + ' characters. Keyboard heatmap (yellow → red = more mistakes):</p>' +
    buildHeatmap(stats.wrongKeys, S.track);
  var nextBtn = $('btnResultNext');
  var next = gate.passed ? nextItemFor(S) : null;
  if (nextBtn) {
    nextBtn.classList.toggle('hidden', !next);
    if (next) nextBtn.textContent = next.label;
    lastResult.next = next;
  }
  $('resultModal').classList.remove('hidden');
  var bg = $('btnBigramDrill');
  if (bg) bg.addEventListener('click', function () { $('resultModal').classList.add('hidden'); startSmartPractice(); });
  focusModal('resultModal');
}
$('btnResultPrint').addEventListener('click', function () {
  if (!lastResult) return;
  var st = lastResult.stats, s = lastResult.session, sheet = $('printSheet');
  if (!sheet) return;
  var d = new Date();
  sheet.innerHTML =
    '<div class="cert">' +
      '<div class="cert-logo">NUMI TYPE</div>' +
      '<div class="cert-sub">Typing Result Certificate</div>' +
      '<div class="cert-title">' + esc(s.title) + '</div>' +
      '<div class="cert-date">' + d.toLocaleDateString() + ' &middot; ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</div>' +
      '<div class="cert-grid">' +
        '<div><div class="cert-big">' + st.wpm + '</div><div class="cert-lbl">Words Per Minute</div></div>' +
        '<div><div class="cert-big">' + st.accuracy + '%</div><div class="cert-lbl">Accuracy</div></div>' +
        '<div><div class="cert-big">' + st.errors + '</div><div class="cert-lbl">Errors</div></div>' +
        '<div><div class="cert-big">' + st.seconds + 's</div><div class="cert-lbl">Time</div></div>' +
      '</div>' +
      '<p class="cert-note">Best correct streak: ' + st.bestStreak + ' characters &middot; Result: ' + (lastResult.gate.passed ? 'PASSED' : (lastResult.gate.counted ? 'Completed' : 'Practice')) + '</p>' +
      '<p class="cert-foot">Generated by NUMI TYPE &mdash; keep practising, every keystroke counts.</p>' +
    '</div>';
  window.print();
});
$('btnResultNext').addEventListener('click', function () {
  $('resultModal').classList.add('hidden');
  if (lastResult && lastResult.next) lastResult.next.start();
});
$('btnResultClose').addEventListener('click', function () {
  $('resultModal').classList.add('hidden');
  if (!lastResult) return;
  var s = lastResult.session;
  if (s.kind === 'story') go('stories');
  else if (s.kind === 'lesson' || s.kind === 'paragraph' || s.kind === 'drill') go('lessons');
  else if (s.kind === 'clerk' || s.kind === 'clerk-exam') go('clerk');
  else if (s.kind === 'speedtest') go('speedtest');
  else if (s.kind === 'endless') go('endless');
  else if (s.origin && s.origin !== 'typing') go(s.origin);
  else go('dashboard');
});
$('btnResultRetry').addEventListener('click', function () {
  $('resultModal').classList.add('hidden');
  if (!lastResult) return;
  var s = lastResult.session;
  if (s.kind === 'endless') { startEndless(endlessCtx ? endlessCtx.cat : 'all'); return; }
  if (s._opts) { var o = Object.assign({}, s._opts); o.savedTyped = ''; startTyping(o); return; }
  startTyping({ kind: s.kind, id: s.id, storyId: s.storyId, chapter: s.chapter, bookId: s.bookId, page: s.page, title: s.title, target: s.target, savedTyped: '', timeLimit: s.timeLimit, clerkExam: s.clerkExam });
});
$('btnResultDrill').addEventListener('click', function () {
  $('resultModal').classList.add('hidden');
  if (!lastResult) return;
  var drill = buildDrill(lastResult.stats, lastResult.session.track);
  startTyping({ kind: 'drill', id: 'drill' + Date.now(), title: 'Weak-Key Drill (auto-created)', target: drill, savedTyped: '' });
});
var DRILL_WORDS_EN = 'the quick brown fox jumps lazy dog typing speed accuracy keyboard practice finger rhythm window letter word world work hard daily goal'.split(' ');
function buildDrill(stats, forTrack) {
  var weak = stats.topWrongKeys.slice(0, 3).map(function (w) { return w.key; }).filter(function (c) { return c !== ' ' && c !== '(extra)'; });
  if (!weak.length) weak = ['e', 't'];
  if (forTrack === 'ur') {
    var words = ContentData.UR_LESSONS[6].text.split(' ').concat(ContentData.UR_PARAGRAPHS[0].text.split(' '));
    var picked = words.filter(function (w) { return weak.some(function (c) { return w.indexOf(c) >= 0; }); });
    var parts = [];
    weak.forEach(function (c) { parts.push(c + 'ا ' + c + 'ا ' + c + 'ا'); });
    var drillUr = (picked.length ? picked.join(' ') + ' ' : '') + parts.join(' ');
    return PhoneticUrdu.normalize(drillUr);
  }
  var pickedEn = DRILL_WORDS_EN.filter(function (w) { return weak.some(function (c) { return w.indexOf(c.toLowerCase()) >= 0; }); });
  var seq = weak.map(function (c) { return c + 'a ' + c + 'e ' + c + 'i ' + c + 'o ' + c + 'u'; }).join(' ');
  return ((pickedEn.length ? pickedEn.join(' ') + ' ' : '') + seq).trim();
}

/* ---------------- free write (English grammar coach) ---------------- */
var fwIssues = [], fwSelected = -1, fwTimer = null;
// v1.2 (AUDIT P2-8): Free Write issue history — which rules the user
// breaks most often, saved across sessions (English track only).
var fwHistory = Store.get('fwHistory', {});
var fwCounted = {}; // per-visit dedupe so one issue is not counted 100 times
function recordFwIssues() {
  var changed = false;
  fwIssues.forEach(function (it) {
    var sig = it.rule + '|' + it.text;
    if (fwCounted[sig]) return;
    fwCounted[sig] = true;
    fwHistory[it.rule] = (fwHistory[it.rule] || 0) + 1;
    changed = true;
  });
  if (changed) { Store.set('fwHistory', fwHistory); renderFwHistory(); }
}
function topFwRules(n) {
  return Object.keys(fwHistory).map(function (r) { return { rule: r, count: fwHistory[r] }; })
    .sort(function (a, b) { return b.count - a.count; }).slice(0, n || 5);
}
function renderFwHistory() {
  var el = $('fwHistory'); if (!el) return;
  var top = topFwRules(5);
  el.innerHTML = top.length
    ? top.map(function (r) { return '<span class="pill">' + esc(r.rule) + ' × ' + r.count + '</span>'; }).join(' ')
    : '<span class="small-note">Nothing recorded yet — mistakes you make here will be remembered so you can see your pattern.</span>';
}
function renderFreeWrite() {
  if (track === 'ur') { view('<h1>Free Write</h1><p class="sub">Free Write with the Grammar Coach is part of the English track. Switch to English Typing from Home.</p>'); return; }
  fwCounted = {};
  view('<h1>Free Write — Grammar Coach</h1>' +
    '<p class="sub">Write your own English. The coach checks spelling and grammar live, explains every mistake in simple words, and fixes it with one click.</p>' +
    '<div class="fw-wrap"><div>' +
    '<textarea class="fw" id="fwText" placeholder="Start writing here… e.g. i goes to school every day. my freind is very kind."></textarea>' +
    '<p class="small-note">Your text is saved on this PC automatically.</p></div>' +
    '<div><div class="card" style="text-align:center"><div class="score-ring" id="fwScore">100</div><div class="lbl">Grammar Score</div>' +
    '<div class="lbl" id="fwCount">0 issues</div></div>' +
    '<h2>Rules You Break Most Often</h2><div id="fwHistory"></div>' +
    '<h2>Issues</h2><div id="fwIssues"><p class="small-note">No issues yet. Start writing!</p></div><div id="fwDetail"></div></div></div>');
  var ta = $('fwText');
  ta.value = Store.get('freewrite_text', '');
  ta.addEventListener('input', function () {
    Store.set('freewrite_text', ta.value);
    clearTimeout(fwTimer); fwTimer = setTimeout(function () { runGrammar(true); }, 250);
  });
  renderFwHistory();
  runGrammar(false); // opening the page must not recount old mistakes
}
function runGrammar(fromInput) {
  var ta = $('fwText'); if (!ta) return;
  fwIssues = GrammarCoach.check(ta.value);
  if (fromInput) recordFwIssues();
  fwSelected = -1;
  $('fwScore').textContent = GrammarCoach.score(ta.value, fwIssues);
  $('fwCount').textContent = fwIssues.length + (fwIssues.length === 1 ? ' issue' : ' issues');
  $('fwDetail').innerHTML = '';
  $('fwIssues').innerHTML = fwIssues.length ? fwIssues.map(function (it, i) {
    return '<div class="issue" data-issue="' + i + '"><span class="tag">' + esc(it.type) + '</span><br>' + esc(it.message) + '<div class="fixline">Fix: "' + esc(it.text) + '" → "' + esc(it.fix) + '"</div></div>';
  }).join('') : '<p class="small-note">No issues found. Well done!</p>';
  document.querySelectorAll('[data-issue]').forEach(function (el) {
    el.addEventListener('click', function () { selectIssue(parseInt(el.getAttribute('data-issue'), 10)); });
  });
}
function selectIssue(i) {
  fwSelected = i;
  var it = fwIssues[i]; if (!it) return;
  document.querySelectorAll('[data-issue]').forEach(function (el) { el.classList.toggle('sel', parseInt(el.getAttribute('data-issue'), 10) === i); });
  var ta = $('fwText'); ta.focus(); ta.setSelectionRange(it.start, it.end);
  $('fwDetail').innerHTML = '<div class="card"><strong>Why is this wrong?</strong><p>' + esc(it.explanation) + '</p>' +
    '<button class="btn gradient small" id="btnFix">Fix it: "' + esc(it.text) + '" → "' + esc(it.fix) + '"</button></div>';
  $('btnFix').addEventListener('click', function () {
    ta.value = GrammarCoach.applyFix(ta.value, it);
    Store.set('freewrite_text', ta.value);
    runGrammar(false);
    ta.focus(); ta.setSelectionRange(it.start, it.start);
  });
}

/* ---------------- speed test (both tracks, v1.2) ---------------- */
function startTimedTest(secs) {
  var label = track === 'ur' ? 'Urdu' : 'English';
  var base = track === 'ur' ? ContentData.UR_PARAGRAPHS[2].text
    : paragraphsOf().map(function (p) { return p.text; }).join(' ');
  var target = base;
  while (target.length < secs * 25) target += ' ' + base;
  startTyping({ kind: 'speedtest', id: 'speedtest', title: label + ' Speed Test — ' + (secs >= 60 ? (secs / 60) + ' min' : secs + ' sec'), target: target, savedTyped: '', timeLimit: secs });
}
/* ---------------- v4.1 Monkeytype-style test system ----------------
 * Mode bar (like Monkeytype): Time | Words | Paragraph | Letters |
 * Custom | Junior Clerk, preset chips + custom value, Punctuation and
 * Numbers toggles. The same bar sits on the typing screen itself, so
 * the mode can be changed mid-test without going back. Settings
 * persist per profile in the 'testcfg' store key. Text building is
 * TypingEngine.buildTestText (pure, tested). */
var TEST_MODES = [
  { id: 'time', label: 'Time' }, { id: 'words', label: 'Words' },
  { id: 'paragraph', label: 'Paragraph' }, { id: 'letters', label: 'Letters' },
  { id: 'custom', label: 'Custom' }, { id: 'clerk', label: 'Junior Clerk' }
];
var testCfg = Object.assign(
  { mode: 'time', time: 30, words: 25, paragraphs: 1, letters: 25, punctuation: false, numbers: false, customText: '', clerkMinutes: 5 },
  Store.get('testcfg', {}));
if (!TEST_MODES.some(function (m) { return m.id === testCfg.mode; })) testCfg.mode = 'time';
function saveTestCfg() { Store.set('testcfg', testCfg); }
function testValues() {
  if (testCfg.mode === 'time') return { vals: [15, 30, 60, 120], cur: testCfg.time, suffix: 's', key: 'time', max: 3600 };
  if (testCfg.mode === 'words') return { vals: [10, 25, 50, 100], cur: testCfg.words, suffix: '', key: 'words', max: 10000 };
  if (testCfg.mode === 'paragraph') return { vals: [1, 2, 3, 5], cur: testCfg.paragraphs, suffix: '', key: 'paragraphs', max: 10 };
  if (testCfg.mode === 'letters') return { vals: [10, 25, 50, 100], cur: testCfg.letters, suffix: '', key: 'letters', max: 500 };
  if (testCfg.mode === 'clerk') return { vals: [5, 10], cur: testCfg.clerkMinutes, suffix: ' min', key: 'clerkMinutes', max: 10 };
  return null; // custom: no chips
}
function testBarHtml() {
  var isUr = track === 'ur';
  var modes = TEST_MODES.filter(function (m) { return m.id !== 'clerk' || !isUr; }).map(function (m) {
    return '<button class="qt-btn' + (testCfg.mode === m.id ? ' on' : '') + '" data-qt-mode="' + m.id + '">' + m.label + '</button>';
  }).join('');
  var tv = testValues();
  var chips = tv ? tv.vals.map(function (v) {
    return '<button class="qt-btn' + (tv.cur === v ? ' on' : '') + '" data-qt-val="' + v + '">' + v + tv.suffix + '</button>';
  }).join('') + (testCfg.mode === 'clerk' ? '' :
    '<input class="qt-custom" id="qtCustomVal" type="number" min="1" max="' + tv.max + '" placeholder="custom" value="' + (tv.vals.indexOf(tv.cur) < 0 ? tv.cur : '') + '">') : '';
  var toggles = (testCfg.mode === 'time' || testCfg.mode === 'words')
    ? '<div class="qt-group"><button class="qt-btn' + (testCfg.punctuation ? ' on' : '') + '" id="qtPunct"' + (isUr ? ' disabled title="English only"' : '') + '>Punctuation</button>' +
      '<button class="qt-btn' + (testCfg.numbers ? ' on' : '') + '" id="qtNums"' + (isUr ? ' disabled title="English only"' : '') + '>Numbers</button></div>' : '';
  return '<div class="qt-bar" id="qtBar">' +
    '<div class="qt-group">' + modes + '</div>' +
    (chips ? '<div class="qt-group" id="qtValues">' + chips + '</div>' : '') + toggles + '</div>';
}
function wireTestBar(onChange) {
  document.querySelectorAll('[data-qt-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      testCfg.mode = b.getAttribute('data-qt-mode'); saveTestCfg(); onChange();
    });
  });
  document.querySelectorAll('[data-qt-val]').forEach(function (b) {
    b.addEventListener('click', function () {
      var tv = testValues(); if (!tv) return;
      testCfg[tv.key] = parseInt(b.getAttribute('data-qt-val'), 10); saveTestCfg(); onChange();
    });
  });
  var cv = $('qtCustomVal');
  if (cv) cv.addEventListener('change', function () {
    var tv = testValues(), v = parseInt(cv.value, 10);
    if (tv && v > 0) { testCfg[tv.key] = Math.min(tv.max, v); saveTestCfg(); onChange(); }
  });
  var qp = $('qtPunct'); if (qp && !qp.disabled) qp.addEventListener('click', function () { testCfg.punctuation = !testCfg.punctuation; saveTestCfg(); onChange(); });
  var qn = $('qtNums'); if (qn && !qn.disabled) qn.addEventListener('click', function () { testCfg.numbers = !testCfg.numbers; saveTestCfg(); onChange(); });
}
// Mode bar on the typing screen: changing anything restarts the test
// in the new mode immediately, Monkeytype-style.
function renderTestBar() {
  var slot = $('testBarSlot'); if (!slot) return;
  slot.innerHTML = testBarHtml();
  wireTestBar(function () { startQuickTest(); });
}
function startQuickTest() {
  if (testCfg.mode === 'clerk' && track === 'ur') { testCfg.mode = 'time'; saveTestCfg(); }
  if (testCfg.mode === 'clerk') {
    var docs = clerkDocs();
    if (docs.length) { startClerkExam(docs[Math.floor(Math.random() * docs.length)].id, testCfg.clerkMinutes * 60); return; }
  }
  var built = TypingEngine.buildTestText(testCfg, {
    wordPool: wordPool(),
    paragraphTexts: paragraphsOf().map(function (p) { return p.text; }),
    letterPool: track === 'ur' ? 'ابپتٹثجچحخدڈذرڑزژسشصضطظعغفقکگلمنوہیے' : 'asdfjkl;qwertyuiopzxcvbnm',
    latin: track !== 'ur'
  });
  startTyping({
    kind: 'speedtest', id: 'speedtest', testBar: true,
    title: (track === 'ur' ? 'Urdu ' : '') + 'Speed Test — ' + built.label,
    target: built.target, savedTyped: '', timeLimit: built.timeLimit
  });
}
function renderSpeedTest() {
  var isUr = track === 'ur';
  if (isUr && testCfg.mode === 'clerk') { testCfg.mode = 'time'; saveTestCfg(); }
  var clerkNote = testCfg.mode === 'clerk'
    ? '<p class="sub">Junior Clerk exam: an official letter/document, ' + testCfg.clerkMinutes + ' minutes on the clock, PASS at <strong>30 net WPM</strong>. A random document is chosen; for a specific document use the Junior Clerk page.</p>' : '';
  var customBox = testCfg.mode === 'custom'
    ? '<label class="qt-custom-label">Your text — paste or type anything, then start' +
      '<textarea class="paste" id="qtCustom" placeholder="Paste your own text here…">' + esc(testCfg.customText || '') + '</textarea></label>' : '';
  view('<h1>' + (isUr ? 'Urdu' : 'English') + ' Speed Test</h1>' +
    '<p class="sub">Monkeytype style: pick a mode — Time, Words, Paragraph, Letters, your own Custom text' + (isUr ? '' : ', or the Junior Clerk exam') + '. The live WPM bar stays fixed at the top while you type. Results are saved in your Statistics.</p>' +
    '<div class="card qt-card">' + testBarHtml() + clerkNote + customBox +
      (isUr && (testCfg.mode === 'time' || testCfg.mode === 'words') ? '<p class="small-note">Punctuation and Numbers toggles apply to the English word pool; Urdu tests are generated from Urdu words.</p>' : '') +
      '<div class="rowflex mt"><button class="btn gradient" id="btnStartTest">' + (testCfg.mode === 'clerk' ? 'Start Exam' : 'Start Test') + '</button>' +
      '<span class="small-note" id="qtSummary"></span></div>' +
    '</div>');
  function summary() {
    var el = $('qtSummary'); if (!el) return;
    var tv = testValues();
    el.textContent = testCfg.mode === 'custom'
      ? 'Custom text: ' + ((testCfg.customText || '').trim() ? testCfg.customText.trim().split(/\s+/).length + ' word(s)' : 'write your text above')
      : testCfg.mode === 'clerk' ? 'Exam: ' + testCfg.clerkMinutes + ' minutes, PASS at 30 net WPM'
      : TEST_MODES.filter(function (m) { return m.id === testCfg.mode; })[0].label + ': ' + tv.cur + tv.suffix +
        (testCfg.punctuation && (testCfg.mode === 'time' || testCfg.mode === 'words') ? ' • punctuation on' : '') +
        (testCfg.numbers && (testCfg.mode === 'time' || testCfg.mode === 'words') ? ' • numbers on' : '');
  }
  wireTestBar(function () {
    var c = $('qtCustom'); if (c) testCfg.customText = c.value;
    saveTestCfg(); renderSpeedTest();
  });
  var qc = $('qtCustom');
  if (qc) qc.addEventListener('input', function () { testCfg.customText = qc.value; saveTestCfg(); summary(); });
  summary();
  $('btnStartTest').addEventListener('click', function () {
    var c = $('qtCustom'); if (c) testCfg.customText = c.value;
    if (testCfg.mode === 'custom' && !(testCfg.customText || '').trim()) {
      $('qtSummary').textContent = 'Please write or paste your text first.';
      if (c) c.focus();
      return;
    }
    var cv = $('qtCustomVal');
    if (cv && cv.value) { var tv = testValues(), v = parseInt(cv.value, 10); if (tv && v > 0) testCfg[tv.key] = Math.min(tv.max, v); }
    saveTestCfg();
    startQuickTest();
  });
}
/* ---------------- v3.1 Junior Clerk pack ----------------
 * Professional letters, official documents and clerk-test passages
 * (built-in bank: ContentData.EN_CLERK, English track only), typed in
 * the ordinary practice flow — plus an EXAM mode: a fixed 5 or 10
 * minute countdown on one chosen document, judged against the typical
 * Junior Clerk (BPS-11) requirement of 30 net WPM. Exam results are
 * saved to Statistics with kind 'clerk-exam' and an examPass flag. */
function clerkDocs() { return ContentData.EN_CLERK || []; }
function renderClerk() {
  if (track !== 'en') {
    view('<h1>Junior Clerk</h1><div class="card"><p>The Junior Clerk pack — professional letters, office documents and the exam test — is in <strong>English</strong>. Please choose the <strong>English Typing</strong> track on the Home screen to use it.</p>' +
      '<button class="btn gradient" id="btnClerkHome">Go to Home</button></div>');
    $('btnClerkHome').addEventListener('click', function () { go('home'); });
    return;
  }
  var docs = clerkDocs();
  function groupHtml(type, heading, blurb) {
    var rows = docs.filter(function (d) { return d.type === type; }).map(function (d) {
      var words = d.text.split(/\s+/).length;
      return '<div class="list-row clickable" data-clerk="' + d.id + '"><div class="row-main"><div class="row-title">' + esc(d.title) + '</div>' +
        '<div class="row-meta">' + words + ' words — official Pakistan office English</div></div>' +
        '<div class="row-side"><span class="pill">' + esc(type) + '</span>' + CHEV_SVG + '</div></div>';
    }).join('');
    return '<h2>' + heading + '</h2><p class="sub">' + blurb + '</p><div class="list">' + rows + '</div>';
  }
  view('<h1>Junior Clerk — Typing Test Preparation</h1>' +
    '<p class="sub">Real office documents to practise on: job applications, leave applications, office orders, memos, circulars, minutes and test passages — the kind of English a Junior Clerk (BPS-11) types every day. Click any document to type it in the normal practice flow, or take the exam below.</p>' +
    '<div class="card"><h2 style="margin-top:0">Exam Test — Junior Clerk Requirement: 30 WPM</h2>' +
    '<p class="sub">Pick a document and a time. The clock counts down, your live WPM stays on screen, and at the end you get a clear <strong>PASS</strong> or <strong>TRY AGAIN</strong> verdict: pass means a net speed of <strong>30 WPM or more</strong> — the typical Junior Clerk typing-test requirement. The document repeats if you finish it, exactly like the real test hall supply of text. The result is saved in your Statistics.</p>' +
    '<div class="rowflex"><label>Document: <select class="sel" id="ckDoc">' +
    docs.map(function (d) { return '<option value="' + d.id + '">' + esc(d.title) + '</option>'; }).join('') +
    '</select></label>' +
    '<label>Time: <select class="sel" id="ckMinutes"><option value="300">5 minutes</option><option value="600">10 minutes</option></select></label>' +
    '<button class="btn gradient" id="btnStartClerkExam">Start Exam</button></div></div>' +
    groupHtml('Letter', 'Professional Letters', 'Applications and letters exactly as they are written in Pakistan government offices — practise them until the format feels automatic.') +
    groupHtml('Official Document', 'Official Documents', 'Memorandums, office orders, circulars, meeting minutes, an official email and a monthly progress report.') +
    groupHtml('Passage', 'Test Passages', 'General English passages on office and administration themes, of the kind used in clerk typing tests.'));
  document.querySelectorAll('[data-clerk]').forEach(function (el) {
    el.addEventListener('click', function () { startClerkDoc(el.getAttribute('data-clerk')); });
  });
  $('btnStartClerkExam').addEventListener('click', function () {
    startClerkExam($('ckDoc').value, parseInt($('ckMinutes').value, 10));
  });
}
function startClerkDoc(id) {
  var d = clerkDocs().filter(function (x) { return x.id === id; })[0];
  if (!d) return;
  startTyping({ kind: 'clerk', id: d.id, title: 'Junior Clerk — ' + d.title, target: d.text, savedTyped: '' });
}
function startClerkExam(docId, secs) {
  var d = clerkDocs().filter(function (x) { return x.id === docId; })[0] || clerkDocs()[0];
  if (!d) return;
  var target = d.text;
  while (target.length < secs * 25) target += ' ' + d.text; // never run out of text, like the Speed Test
  testCfg.mode = 'clerk'; testCfg.clerkMinutes = Math.round(secs / 60); saveTestCfg();
  startTyping({
    kind: 'clerk-exam', id: d.id, testBar: true, title: 'Junior Clerk Exam — ' + d.title, target: target, savedTyped: '', timeLimit: secs,
    clerkExam: { docId: d.id, docTitle: d.title, minutes: Math.round(secs / 60) }
  });
}

/* ---------------- v3.0 Endless Mode — the newspaper loop ----------------
 * A chain of ordinary typing sessions over the built-in newspaper bank.
 * The session clock (elapsedBase), the per-key log and the HUD totals are
 * carried across paragraphs, so WPM / accuracy / time are SESSION figures
 * and the result graph spans the whole loop. Finishing a paragraph loads
 * the next one immediately (see finishTyping); only "End Session" stops. */
var endlessCtx = null;

function endlessCategories() {
  var cats = [];
  newsOf().forEach(function (n) { if (cats.indexOf(n.cat) < 0) cats.push(n.cat); });
  return cats;
}
function renderEndless() {
  var bank = newsOf();
  var cats = endlessCategories();
  view('<h1>Endless Mode — The Newspaper Loop</h1>' +
    '<p class="sub">Newspaper paragraphs, one after another, with no finish line. The moment you complete a paragraph, the next one loads by itself — the clock and your speed keep running across the whole session, and your live WPM is always on screen. Stop whenever you like with the End Session button and get a full report.</p>' +
    '<div class="card"><div class="rowflex"><label>Section: <select class="sel" id="endCat">' +
    '<option value="all">All sections (' + bank.length + ' paragraphs)</option>' +
    cats.map(function (c) {
      var n = bank.filter(function (x) { return x.cat === c; }).length;
      return '<option value="' + esc(c) + '">' + esc(c) + ' (' + n + ')</option>';
    }).join('') +
    '</select></label>' +
    '<button class="btn gradient" id="btnStartEndless">Start the Loop</button></div>' +
    '<p class="small-note">Paragraphs arrive in a shuffled order — every paragraph appears once before any repeats. Everything is built into the app; no internet is needed.</p></div>');
  $('btnStartEndless').addEventListener('click', function () { startEndless($('endCat').value); });
}
function startEndless(cat) {
  var bank = newsOf().filter(function (n) { return cat === 'all' || n.cat === cat; });
  if (!bank.length) bank = newsOf().slice();
  endlessCtx = {
    cat: cat, bank: bank,
    queue: { order: null, pos: 0, last: -1 },
    totals: { correct: 0, errors: 0, typed: 0 },
    done: [],          // { item, target, typed, seconds } per finished paragraph
    combinedLog: [],   // one key log for the whole session (absolute ms)
    secondsBase: 0,    // session elapsed seconds when this paragraph began
    current: null
  };
  launchEndlessItem();
}
function endlessBannerHtml() {
  var c = endlessCtx;
  return '<div class="card endless-card"><strong>Endless Mode</strong> — <span class="small-note">Paragraph ' + (c.done.length + 1) + ' • <span id="endDone">' + c.done.length + ' finished</span> • <span id="endWords">' + Math.round(c.totals.correct / 5) + ' words so far</span>. The next paragraph loads by itself — just keep typing. Press <strong>End Session</strong> for your report.</span></div>';
}
function launchEndlessItem() {
  var c = endlessCtx; if (!c) return;
  var item = c.bank[TypingEngine.nextEndlessIndex(c.queue, c.bank.length)];
  c.current = item;
  startTyping({
    kind: 'endless', id: 'endless-' + item.id, title: 'Endless — ' + item.title, target: item.text, savedTyped: '',
    bannerHtml: endlessBannerHtml(),
    onTick: function () {
      var d = $('endDone'), w = $('endWords');
      if (d) d.textContent = endlessCtx.done.length + ' finished';
      if (w) w.textContent = Math.round((endlessCtx.totals.correct + (S ? (S._correct || 0) : 0)) / 5) + ' words so far';
    }
  });
  // continuity across paragraphs: same clock, same key log, HUD context
  S.endless = c;
  S.elapsedBase = c.secondsBase;
  S.keyLog = c.combinedLog;
  c.logAtParaStart = c.combinedLog.length;
  if (c.done.length) { S.startedAt = performance.now() / 1000; S._everStarted = true; } // clock keeps running between paragraphs
}
function advanceEndless() {
  var c = endlessCtx; if (!c || !S) return;
  stopTimer();
  var totalElapsed = elapsedSec();
  var paraSecs = Math.max(1, totalElapsed - c.secondsBase);
  var stats = TypingEngine.computeStats(S.target, typedStr(), paraSecs);
  c.done.push({ item: c.current, target: S.target, typed: typedStr(), seconds: paraSecs });
  c.totals.correct += stats.correctChars;
  c.totals.errors += stats.errors;
  c.totals.typed += stats.typedChars;
  c.secondsBase = totalElapsed;
  launchEndlessItem();
}
function finishEndlessSession() {
  var c = endlessCtx; if (!c || !S) return;
  stopTimer(); S.finished = true;
  var totalElapsed = elapsedSec();
  var segments = c.done.map(function (d) { return { target: d.target, typed: d.typed, seconds: d.seconds }; });
  var curTyped = typedStr();
  if (curTyped.length) {
    segments.push({ target: S.target, typed: curTyped, seconds: Math.max(1, totalElapsed - c.secondsBase) });
  }
  var agg = TypingEngine.endlessAnalytics(segments, c.combinedLog, Math.max(1, totalElapsed));
  var counted = agg.typedChars >= 50;
  var gate = { counted: counted, passed: counted };
  lastResult = {
    session: { kind: 'endless', id: 'endless', title: 'Endless Mode — Newspaper Loop', track: S.track, target: S.target },
    stats: { wpm: agg.wpm, accuracy: agg.accuracy, errors: agg.errors, seconds: agg.seconds, correctChars: agg.correctChars, typedChars: agg.typedChars, progress: 100, bestStreak: agg.bestStreak, topWrongKeys: agg.topWrongKeys, topWrongWords: agg.topWrongWords, wrongKeys: agg.wrongKeys },
    gate: gate, analytics: agg, next: null
  };
  if (counted) {
    var rec = { date: Date.now(), kind: 'endless', title: 'Endless Mode — Newspaper Loop', wpm: agg.wpm, accuracy: agg.accuracy, errors: agg.errors, seconds: agg.seconds, correctChars: agg.correctChars, wrongKeys: agg.wrongKeys, rawWpm: agg.rawWpm, consistency: agg.consistency, pace: agg.pace };
    rec.ref = { kind: 'endless', id: 'endless', targetLen: agg.typedChars };
    sessions[S.track].push(rec);
    saveSessions();
    if (window.NumiSounds) NumiSounds.success();
  }
  showEndlessResult(agg, counted);
}
function showEndlessResult(agg, counted) {
  document.body.classList.remove('focus-mode'); document.body.classList.remove('zen');
  var statusHtml = counted
    ? '<div class="notice notice-success"><strong>Endless session saved.</strong>' +
      '<p class="small-note">You completed ' + endlessCtx.done.length + ' full paragraph(s) in one unbroken loop. This session is recorded in your Statistics.</p></div>'
    : '<div class="notice notice-warn"><strong>Practice — not counted.</strong>' +
      '<p class="small-note">An Endless session is saved in your Statistics once you have typed at least 50 characters.</p></div>';
  var maxW = Math.max(10, Math.max.apply(null, agg.perSecond.map(function (b) { return b.wpm; })));
  var xFor = function (i) { return agg.perSecond.length > 1 ? Math.round((i / (agg.perSecond.length - 1)) * 500) + 10 : 260; };
  var pts = agg.perSecond.map(function (b, i) { return xFor(i) + ',' + Math.round(105 - (b.wpm / maxW) * 90); }).join(' ');
  var dots = agg.perSecond.map(function (b, i) {
    if (!b.errors) return '';
    return '<circle cx="' + xFor(i) + '" cy="' + Math.round(105 - (b.wpm / maxW) * 90) + '" r="4" fill="#f87171"><title>Second ' + b.s + ': ' + b.errors + ' error(s)</title></circle>';
  }).join('');
  var maxSegWpm = Math.max(10, Math.max.apply(null, agg.segments.map(function (s) { return s.wpm; })));
  var segHtml = endlessCtx.done.map(function (d, i) {
    var st = agg.segments[i];
    return '<div class="bar-row"><span style="width:86px">' + esc(d.item.cat) + '</span><div class="bar"><div style="width:' + Math.round((st.wpm / maxSegWpm) * 100) + '%"></div></div><span>' + st.wpm + ' WPM • ' + st.accuracy + '%</span></div>';
  }).join('');
  var wrongKeysHtml = agg.topWrongKeys.length
    ? agg.topWrongKeys.map(function (w) { return '<span class="pill">' + esc(w.key === ' ' ? 'Space' : w.key) + ' × ' + w.count + '</span>'; }).join(' ')
    : 'None — perfect keys!';
  $('resultBody').innerHTML =
    statusHtml +
    '<div class="result-grid">' +
      '<div class="card"><div class="big">' + agg.wpm + '</div><div class="lbl">Session WPM</div></div>' +
      '<div class="card"><div class="big">' + agg.accuracy + '%</div><div class="lbl">Accuracy</div></div>' +
      '<div class="card"><div class="big">' + Math.round(agg.correctChars / 5) + '</div><div class="lbl">Words Typed</div></div>' +
      '<div class="card"><div class="big">' + agg.seconds + 's</div><div class="lbl">Total Time</div></div>' +
    '</div>' +
    '<div class="stat-grid">' +
      '<div class="card"><div class="big">' + agg.rawWpm + '</div><div class="lbl">Raw WPM (all keys)</div></div>' +
      '<div class="card"><div class="big">' + agg.consistency + '%</div><div class="lbl">Consistency (steady rhythm)</div></div>' +
      '<div class="card"><div class="big">' + agg.errors + '</div><div class="lbl">Errors</div></div>' +
    '</div>' +
    '<div class="card chart-card"><div class="panel-title">Speed over time — the whole session, red dots = seconds with errors</div>' +
    '<svg viewBox="0 0 520 120" class="wpm-chart" role="img" aria-label="WPM chart"><polyline points="' + pts + '" fill="none" stroke="var(--accent)" stroke-width="2"/>' + dots + '</svg></div>' +
    (segHtml ? '<h3 class="result-sub">Paragraph by paragraph</h3>' + segHtml : '') +
    '<p><strong>Top wrong keys:</strong> ' + wrongKeysHtml + '</p>' +
    '<p class="small-note">Best correct streak: ' + agg.bestStreak + ' characters. Keyboard heatmap (yellow → red = more mistakes):</p>' +
    buildHeatmap(agg.wrongKeys, track);
  var nextBtn = $('btnResultNext');
  if (nextBtn) nextBtn.classList.add('hidden');
  $('resultModal').classList.remove('hidden');
}

/* ---------------- v2.0 game modes ---------------- */
function wordPool() {
  if (track === 'en') return ContentData.COMMON_WORDS.slice();
  var up = [];
  ContentData.UR_LESSONS.forEach(function (x) { x.text.split(/\s+/).forEach(function (w) { if (w) up.push(w); }); });
  return up;
}
function shuffledWords(n) {
  var pool = wordPool(), out = [];
  for (var i = 0; i < n; i++) out.push(pool[Math.floor(Math.random() * pool.length)]);
  return out.join(' ');
}
function startWordSprint(n) {
  startTyping({ kind: 'wordsprint', id: 'words' + n, title: 'Word Sprint — ' + n + ' words', target: shuffledWords(n), savedTyped: '' });
}
function startQuoteMode() {
  var qs = ContentData.QUOTES;
  var q = qs[Math.floor(Math.random() * qs.length)];
  startTyping({ kind: 'quote', id: 'quote', title: 'Quote — ' + q.by, target: q.text, savedTyped: '' });
}
function startCodeMode(lang) {
  var snips = ContentData.CODE_SNIPPETS[lang] || ContentData.CODE_SNIPPETS.python;
  var text = snips[Math.floor(Math.random() * snips.length)].replace(/\s*\n\s*/g, ' ').replace(/ {2,}/g, ' ');
  var names = { python: 'Python', javascript: 'JavaScript', cpp: 'C++', html: 'HTML' };
  startTyping({ kind: 'code', id: 'code-' + lang, title: 'Code Mode — ' + (names[lang] || lang), target: text, savedTyped: '' });
}
function startSuddenDeath() {
  var p = paragraphsOf()[0];
  startTyping({ kind: 'sudden', id: 'sudden', title: 'Sudden Death — one mistake ends it', target: p.text, savedTyped: '', suddenDeath: true });
}
function aggregateWeak() {
  var keys = {}, bigrams = {};
  sessions[track].slice(-30).forEach(function (s) {
    Object.keys(s.wrongKeys || {}).forEach(function (k) { keys[k] = (keys[k] || 0) + s.wrongKeys[k]; });
    (s.bigrams || []).forEach(function (b) { bigrams[b.key] = (bigrams[b.key] || 0) + b.count; });
  });
  function top(obj, n) {
    return Object.keys(obj).map(function (k) { return { key: k, count: obj[k] }; })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, n);
  }
  return { keys: top(keys, 5), bigrams: top(bigrams, 5) };
}
function startSmartPractice() {
  var weak = aggregateWeak();
  var pool = wordPool();
  var picked = [];
  weak.bigrams.forEach(function (b) {
    pool.forEach(function (w) { if (w.indexOf(b.key) >= 0 && picked.length < 60) picked.push(w); });
  });
  if (picked.length >= 12) {
    // shuffle lightly and join into a drill text
    picked.sort(function () { return Math.random() - 0.5; });
    startTyping({ kind: 'smart', id: 'smart', title: 'Smart Practice — your weak letter pairs', target: picked.slice(0, 40).join(' '), savedTyped: '' });
    return;
  }
  if (weak.keys.length) {
    var fakeStats = { topWrongKeys: weak.keys };
    var drill = buildDrill(fakeStats, track);
    startTyping({ kind: 'smart', id: 'smart', title: 'Smart Practice — your weak keys', target: drill, savedTyped: '' });
    return;
  }
  startWordSprint(25);
}
var CAR_SVG = '<svg viewBox="0 0 26 18" width="30" height="21" aria-hidden="true"><path d="M2 12 L5.5 6.5 Q6.5 4.8 9 4.8 L15.5 4.8 Q18.5 4.8 20.3 7.6 L22 10 Q24 10.8 24 12.6 L24 14 L2 14 Z" fill="currentColor"/><circle cx="7.5" cy="14.5" r="2.3" fill="#0b0f16"/><circle cx="18.5" cy="14.5" r="2.3" fill="#0b0f16"/><circle cx="7.5" cy="14.5" r="1" fill="#cfd8e3"/><circle cx="18.5" cy="14.5" r="1" fill="#cfd8e3"/></svg>';
function startRace() {
  var target = track === 'ur' ? ContentData.UR_PARAGRAPHS[0].text : shuffledWords(55);
  var ai = [
    { name: 'Bolt', wpm: 36, color: '#f59e0b', phase: 0.4 },
    { name: 'Comet', wpm: 50, color: '#38bdf8', phase: 1.7 },
    { name: 'Vortex', wpm: 64, color: '#a78bfa', phase: 3.1 }
  ];
  var lanes = ai.map(function (r, i) {
    return '<div class="race-lane"><span class="race-name">' + r.name + '</span><div class="race-track"><div class="race-car" id="raceAi' + i + '" style="color:' + r.color + '">' + CAR_SVG + '</div></div><span class="race-pct" id="raceAiPct' + i + '">0%</span></div>';
  }).join('');
  // v4.0 TypeRush-style: your lane first and highlighted, live position chip
  var banner = '<div class="card race-card"><div class="race-head"><strong>Typing Race</strong><span class="race-pos" id="racePos">Position: 4th of 4</span><span class="small-note">Correct letters move your car. First to the finish wins!</span></div>' +
    '<div class="race-lane you"><span class="race-name">You</span><div class="race-track"><div class="race-car" id="raceYou" style="color:#34d399">' + CAR_SVG + '</div></div><span class="race-pct" id="raceYouPct">0%</span></div>' +
    lanes + '</div>';
  startTyping({
    kind: 'race', id: 'race', title: 'Typing Race', target: target, savedTyped: '',
    bannerHtml: banner,
    race: { ai: ai, aiProg: [0, 0, 0], place: 0 },
    onTick: function () {
      var el = elapsedSec();
      var mine = S.target.length ? S._correct / S.target.length : 0;
      var myCar = $('raceYou'), myPct = $('raceYouPct');
      if (myCar) { myCar.style.left = (mine * 94) + '%'; myPct.textContent = Math.round(mine * 100) + '%'; }
      S.race.ai.forEach(function (r, i) {
        var chars = (r.wpm * 5 / 60) * (el + 0.08 * (1 - Math.cos(el * 0.6 + r.phase * 2))); // monotonic pace
        var p = Math.min(1, chars / S.target.length);
        S.race.aiProg[i] = p;
        var car = $('raceAi' + i), pct = $('raceAiPct' + i);
        if (car) { car.style.left = (p * 94) + '%'; pct.textContent = Math.round(p * 100) + '%'; }
      });
      // v4.0: live position (1st–4th) from current progress
      var posEl = $('racePos');
      if (posEl) {
        var ahead = 0;
        S.race.aiProg.forEach(function (p) { if (p > mine) ahead++; });
        var ord = ['1st', '2nd', '3rd', '4th'][ahead] || '4th';
        posEl.textContent = 'Position: ' + ord + ' of 4';
        posEl.classList.toggle('leading', ahead === 0);
      }
    }
  });
}
function ghostCandidates() {
  var byTitle = {};
  sessions[track].forEach(function (s) {
    if (!s.pace || !s.ref || ['lesson', 'paragraph', 'story'].indexOf(s.ref.kind) < 0) return;
    if (!byTitle[s.title] || s.wpm > byTitle[s.title].wpm) byTitle[s.title] = s;
  });
  return Object.keys(byTitle).map(function (k) { return byTitle[k]; }).slice(-5).reverse();
}
function targetForRef(ref) {
  if (!ref) return null;
  if (ref.kind === 'lesson') {
    var l = lessonsOf().find(function (x) { return x.id === ref.id; });
    return l ? { kind: 'lesson', id: l.id, title: l.title, target: l.text } : null;
  }
  if (ref.kind === 'paragraph') {
    var p = paragraphsOf().find(function (x) { return x.id === ref.id; });
    return p ? { kind: 'paragraph', id: p.id, title: p.title, target: p.text } : null;
  }
  if (ref.kind === 'story') {
    var st = storiesOf().find(function (x) { return x.id === ref.storyId; });
    if (st && st.chapters[ref.chapter]) return { kind: 'story', id: st.id, storyId: st.id, chapter: ref.chapter, title: st.title + ' — ' + st.chapters[ref.chapter].title, target: st.chapters[ref.chapter].text };
    return null;
  }
  return null;
}
function startGhostRace(rec) {
  var t = targetForRef(rec.ref);
  if (!t) { go('modes'); return; }
  t.savedTyped = '';
  t.kind = 'ghost'; // never overwrites saved lesson/story progress
  t.ghost = { pace: rec.pace, label: rec.title };
  t.bannerHtml = '<div class="card ghost-card"><strong>Ghost Race</strong> — <span class="small-note">The violet marker is the pace of your best run (' + rec.wpm + ' WPM). Stay ahead of it!</span></div>';
  startTyping(t);
}
function renderModes() {
  var ghosts = ghostCandidates();
  var ghostHtml = ghosts.length
    ? ghosts.map(function (g, i) {
        return '<div class="list-row clickable" data-ghost="' + i + '"><div class="row-main"><div class="row-title">' + esc(g.title) + '</div><div class="row-meta">Your best: ' + g.wpm + ' WPM — race its pace</div></div><button class="btn">Race Ghost</button></div>';
      }).join('')
    : '<p class="small-note">Finish any lesson, paragraph or story chapter first — its best pace becomes your ghost.</p>';
  view('<h1>Game Modes — ' + trackName() + '</h1>' +
    '<p class="sub">Short, focused ways to practise. Every finished run is saved in your Statistics with full analytics.</p>' +
    '<div class="grid">' +
      '<div class="card"><h2 style="margin-top:0">Endless Mode</h2><p class="sub">The newspaper loop — paragraph after paragraph with live speed on screen and no finish line.</p><button class="btn gradient" id="btnEndless">Start the Loop</button></div>' +
      '<div class="card"><h2 style="margin-top:0">Time Attack</h2><p class="sub">How much can you type before the clock runs out?</p><div class="rowflex"><select class="sel" id="modeSecs"><option value="15">15 seconds</option><option value="30" selected>30 seconds</option><option value="60">60 seconds</option><option value="120">120 seconds</option></select><button class="btn gradient" id="btnTimeAttack">Start</button></div></div>' +
      '<div class="card"><h2 style="margin-top:0">Word Sprint</h2><p class="sub">A fixed set of words — finish them as fast as you can.</p><div class="rowflex"><select class="sel" id="modeWords"><option value="10">10 words</option><option value="25" selected>25 words</option><option value="50">50 words</option><option value="100">100 words</option></select><button class="btn gradient" id="btnWordSprint">Start</button></div></div>' +
      '<div class="card"><h2 style="margin-top:0">Racing</h2><p class="sub">You against three AI cars. Correct typing moves your car!</p><button class="btn gradient" id="btnRace">Start Race</button></div>' +
      '<div class="card"><h2 style="margin-top:0">Sudden Death</h2><p class="sub">One wrong key ends the run instantly. How far can you get?</p><button class="btn gradient" id="btnSudden">Start</button></div>' +
      (track === 'ur' ? '' : '<div class="card"><h2 style="margin-top:0">Quote Mode</h2><p class="sub">Type a famous quote, word for word.</p><button class="btn gradient" id="btnQuote">Start</button></div>') +
      (track === 'ur' ? '' : '<div class="card"><h2 style="margin-top:0">Code Mode</h2><p class="sub">Real code snippets with symbols and brackets.</p><div class="rowflex"><select class="sel" id="modeLang"><option value="python">Python</option><option value="javascript">JavaScript</option><option value="cpp">C++</option><option value="html">HTML</option></select><button class="btn gradient" id="btnCode">Start</button></div></div>') +
      '<div class="card"><h2 style="margin-top:0">Smart Practice</h2><p class="sub">Built from YOUR mistakes — the letter pairs and keys you miss most.</p><button class="btn gradient" id="btnSmart">Build My Practice</button></div>' +
    '</div>' +
    '<h2>Ghost Race — beat your own best</h2><div class="card">' + ghostHtml + '</div>');
  $('btnEndless').addEventListener('click', function () { go('endless'); });
  $('btnTimeAttack').addEventListener('click', function () { startTimedTest(parseInt($('modeSecs').value, 10)); });
  $('btnWordSprint').addEventListener('click', function () { startWordSprint(parseInt($('modeWords').value, 10)); });
  $('btnRace').addEventListener('click', startRace);
  $('btnSudden').addEventListener('click', startSuddenDeath);
  var bq = $('btnQuote'); if (bq) bq.addEventListener('click', startQuoteMode);
  var bc = $('btnCode'); if (bc) bc.addEventListener('click', function () { startCodeMode($('modeLang').value); });
  $('btnSmart').addEventListener('click', startSmartPractice);
  document.querySelectorAll('[data-ghost]').forEach(function (row) {
    row.addEventListener('click', function () { startGhostRace(ghosts[parseInt(row.getAttribute('data-ghost'), 10)]); });
  });
}

/* ---------------- phonetic chart ---------------- */
function renderChart() {
  var rows = 'abcdefghijklmnopqrstuvwxyz'.split('').map(function (k) {
    var lo = PhoneticUrdu.convert(k), hi = PhoneticUrdu.convert(k.toUpperCase());
    return '<tr><td><strong>' + k + '</strong></td><td class="u">' + esc(lo) + '</td><td><strong>Shift + ' + k + '</strong></td><td class="u">' + esc(hi) + '</td></tr>';
  }).join('');
  var digitRows = '1234567890'.split('').map(function (k) {
    return '<tr><td><strong>' + k + '</strong></td><td class="u">' + esc(PhoneticUrdu.convert(k)) + '</td></tr>';
  }).join('');
  view('<h1>Phonetic Urdu Chart</h1>' +
    '<p class="sub">Type on the normal English keyboard — these Urdu letters appear. This chart is the exact map the app uses.</p>' +
    '<table class="chart"><tr><th>Key</th><th>Urdu</th><th>Shift + Key</th><th>Urdu</th></tr>' + rows + '</table>' +
    '<h2>Extra keys</h2><table class="chart">' +
    '<tr><td><strong>`</strong></td><td class="u">ض</td><td><strong>~ (Shift + `)</strong></td><td class="u">ژ</td></tr>' +
    '<tr><td><strong>;</strong></td><td class="u">ھ</td><td><strong>, . ?</strong> in Urdu mode</td><td class="u">، ۔ ؟</td></tr>' +
    '<tr><td><strong>=</strong></td><td class="u">؛</td><td><strong>+ (Shift + =)</strong></td><td class="u">٪</td></tr>' +
    '<tr><td><strong>&lt; (Shift + ,)</strong></td><td class="u">«</td><td><strong>&gt; (Shift + .)</strong></td><td class="u">»</td></tr>' +
    '<tr><td colspan="2"><strong>: ( ) - / \' " ! and the other symbols</strong></td><td colspan="2">type exactly as on a normal keyboard</td></tr></table>' +
    '<h2>Numbers in Urdu mode</h2>' +
    '<p class="sub">The number keys type <strong>Urdu digits</strong>. Shift + a number key gives the usual symbol (! @ # $ % ^ &amp; * ( )) — exactly like a normal keyboard. English digits in Urdu texts are shown as Urdu digits when you type.</p>' +
    '<table class="chart"><tr><th>Key</th><th>Urdu digit</th></tr>' + digitRows + '</table>' +
    '<h2>Zabar / zer / pesh (diacritics)</h2>' +
    '<p class="sub">Urdu books for children and religious books often print small marks (zabar َ, zer ِ, pesh ُ, shadda ّ) above the letters. Those marks have no key on the phonetic keyboard, so Urdu lesson and story texts in NUMI TYPE are written without them — every text can be typed to the end.</p>' +
    '<p class="small-note">Try it: press the keys s-l-a-m and you get <span class="urdu-text">سلام</span>. Aspirate letters like بھ چھ ٹھ are on Shift (بھ = Shift+b).</p>');
}

/* ---------------- stats ---------------- */
function renderStats() {
  var t = track, ss = sessions[t];
  var st = trackStats(t);
  var weak = {};
  ss.forEach(function (s) { Object.keys(s.wrongKeys || {}).forEach(function (k) { weak[k] = (weak[k] || 0) + s.wrongKeys[k]; }); });
  var weakList = Object.keys(weak).map(function (k) { return { key: k, count: weak[k] }; }).sort(function (a, b) { return b.count - a.count; }).slice(0, 8);
  var maxWpm = Math.max(1, ss.reduce(function (a, s) { return Math.max(a, s.wpm); }, 0));
  var bars = ss.slice(-12).map(function (s) {
    return '<div class="bar-row"><span style="width:86px">' + new Date(s.date).toLocaleDateString() + '</span><div class="bar"><div style="width:' + Math.round((s.wpm / maxWpm) * 100) + '%"></div></div><span>' + s.wpm + ' WPM • ' + s.accuracy + '%</span></div>';
  }).join('');
  var lessonsDone = lessonsOf().filter(function (l) { var p = progress[t].lessons[l.id]; return p && p.best >= 90; }).length;
  var badges = [];
  if (ss.length) badges.push('First Session');
  if (st.best >= 40) badges.push('40+ WPM');
  if (ss.some(function (s) { return s.accuracy >= 98; })) badges.push('98% Accuracy Session');
  if (lessonsDone >= 5) badges.push('5 Lessons Passed');
  if (st.streak >= 7) badges.push('7-Day Streak');
  if (ss.some(function (s) { return s.wpm >= 100; })) badges.push('Speed Demon — 100+ WPM');
  if (ss.some(function (s) { return s.accuracy === 100 && s.correctChars >= 100; })) badges.push('Perfectionist — 100% Accuracy');
  if (ss.some(function (s) { return s.kind === 'race' && s.place === 1; })) badges.push('Race Winner');
  if (ss.some(function (s) { return s.kind === 'clerk-exam' && s.examPass; })) badges.push('Junior Clerk Ready — Exam Passed at 30+ WPM');
  if (ss.some(function (s) { return (s.consistency || 0) >= 90; })) badges.push('Metronome — 90%+ Consistency');
  var grammarHtml = '';
  if (t === 'en') {
    var topRules = topFwRules(5);
    grammarHtml = '<h2>Grammar — Rules You Break Most Often (Free Write)</h2><p>' +
      (topRules.length ? topRules.map(function (r) { return '<span class="pill">' + esc(r.rule) + ' × ' + r.count + '</span>'; }).join(' ') : 'No grammar mistakes recorded yet. Use Free Write and the coach will remember your pattern here.') + '</p>';
  }
  view('<h1>Statistics — ' + trackName() + '</h1><p class="sub">All numbers below belong to this track only.</p>' +
    '<div class="stat-grid">' +
    '<div class="card"><div class="big">' + ss.length + '</div><div class="lbl">Sessions</div></div>' +
    '<div class="card"><div class="big">' + st.totalWords + '</div><div class="lbl">Total Words Typed</div></div>' +
    '<div class="card"><div class="big">' + Math.round(st.totalSec / 60) + ' min</div><div class="lbl">Total Practice Time</div></div>' +
    '<div class="card"><div class="big">' + st.best + '</div><div class="lbl">Best WPM</div></div>' +
    '<div class="card"><div class="big">' + st.avgAcc + '%</div><div class="lbl">Average Accuracy</div></div>' +
    '<div class="card"><div class="big">' + lessonsDone + ' / ' + lessonsOf().length + '</div><div class="lbl">Lessons Passed (90%+)</div></div>' +
    '</div>' +
    '<h2>Recent Sessions — WPM &amp; Accuracy</h2>' + (bars || '<div class="empty"><div class="empty-title">No sessions yet</div><p>Finish a lesson, story chapter or speed test and your progress graph will appear here.</p></div>') +
    '<h2>Weakest Keys (all time)</h2><p>' + (weakList.length ? weakList.map(function (w) { return '<span class="pill">' + esc(w.key === ' ' ? 'Space' : w.key) + ' × ' + w.count + '</span>'; }).join(' ') : 'No mistakes recorded yet.') + '</p>' +
    grammarHtml +
    '<h2>Achievements</h2><p>' + (badges.length ? badges.map(function (b) { return '<span class="pill done">' + b + '</span>'; }).join(' ') : 'No badges yet — finish your first session!') + '</p>');
}

/* ---------------- v4.0 Profile (Monkeytype style) ----------------
 * One professional page for the CURRENT profile, computed from the
 * stored session history of BOTH tracks (Statistics stays per-track).
 * Everything comes from TypingEngine.profileStats over the recorded
 * sessions; nothing new is stored. */
function fmtDur(sec) {
  sec = Math.round(sec || 0);
  var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h > 0 ? h + 'h ' + m + 'm' : m + ' min';
}
function renderProfile() {
  var api = profileApi();
  var name = api ? api.activeProfile().name : (settings.userName || 'Profile 1');
  var all = (sessions.en || []).concat(sessions.ur || []);
  var ps = TypingEngine.profileStats(all, Date.now());
  var maxW = Math.max(10, Math.max.apply(null, ps.byDay.map(function (d) { return d.wpm; })));
  var plotDays = [];
  ps.byDay.forEach(function (d, i) { if (d.tests) plotDays.push({ d: d, i: i }); });
  var xFor = function (i) { return Math.round((i / 13) * 500) + 10; };
  var pts = plotDays.map(function (p) { return xFor(p.i) + ',' + Math.round(105 - (p.d.wpm / maxW) * 90); }).join(' ');
  var dots = plotDays.map(function (p) {
    return '<circle cx="' + xFor(p.i) + '" cy="' + Math.round(105 - (p.d.wpm / maxW) * 90) + '" r="4" fill="var(--accent)"><title>' + p.d.date + ': ' + p.d.wpm + ' WPM avg, ' + p.d.tests + ' test(s)</title></circle>';
  }).join('');
  var graphHtml = plotDays.length
    ? '<div class="card chart-card"><div class="panel-title">Average WPM per day — last 14 days</div>' +
      '<svg viewBox="0 0 520 120" class="wpm-chart" role="img" aria-label="WPM over days chart">' +
      (plotDays.length > 1 ? '<polyline points="' + pts + '" fill="none" stroke="var(--accent)" stroke-width="2"/>' : '') + dots + '</svg>' +
      '<div class="rowflex">' + ps.byDay.map(function (d) { return '<span class="small-note" style="flex:1;text-align:center">' + d.label + '</span>'; }).join('') + '</div></div>'
    : '<div class="empty"><div class="empty-title">No tests yet</div><p>Finish any lesson, test or race and your WPM graph will appear here.</p></div>';
  var recentHtml = ps.recent.length
    ? '<table class="chart profile-table"><tr><th>Date</th><th>Test</th><th>WPM</th><th>Accuracy</th></tr>' +
      ps.recent.map(function (r) {
        var dt = new Date(r.date);
        return '<tr><td>' + dt.toLocaleDateString() + ' ' + dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</td><td>' + esc(r.title || r.kind) + '</td><td><strong>' + r.wpm + '</strong></td><td>' + r.accuracy + '%</td></tr>';
      }).join('') + '</table>'
    : '<p class="small-note">No results yet.</p>';
  view('<h1>Profile — ' + esc(name) + '</h1>' +
    '<p class="sub">All tracks combined, for this profile only. The Statistics screen still shows each track separately.</p>' +
    '<div class="stat-grid">' +
      '<div class="card"><div class="big">' + ps.totalTests + '</div><div class="lbl">Total Tests</div></div>' +
      '<div class="card"><div class="big">' + fmtDur(ps.totalSec) + '</div><div class="lbl">Total Typing Time</div></div>' +
      '<div class="card"><div class="big">' + ps.bestWpm + '</div><div class="lbl">Best WPM</div></div>' +
      '<div class="card"><div class="big">' + ps.avgWpmLast10 + '</div><div class="lbl">Average WPM (last 10 tests)</div></div>' +
      '<div class="card"><div class="big">' + ps.avgAccuracy + '%</div><div class="lbl">Average Accuracy</div></div>' +
      '<div class="card"><div class="big">' + ps.streak + (ps.streak === 1 ? ' day' : ' days') + '</div><div class="lbl">Current Streak</div></div>' +
    '</div>' +
    '<h2>WPM Over Time</h2>' + graphHtml +
    '<h2>Recent Results</h2><div class="card">' + recentHtml + '</div>');
}

/* ---------------- v4.0 Account + cloud sync (Phase 5, code side) ----
 * The sign-in UI exists, but cloud accounts are NOT live: they need
 * the app owner's own free cloud project (Supabase) — see
 * src/cloud-config.js. Until it is configured, the buttons stay
 * disabled and local storage remains the only source of truth. */
function renderAccount() {
  var api = profileApi();
  var name = api ? api.activeProfile().name : (settings.userName || 'Profile 1');
  var sync = (typeof window !== 'undefined' && window.NumiSync) ? window.NumiSync : null;
  var configured = sync ? sync.isConfigured() : false;
  var status = sync ? sync.status() : 'Cloud sync is not set up yet. NUMI TYPE is working 100% offline; all data stays on this PC.';
  view('<h1>Account</h1>' +
    '<div class="card"><h2 style="margin-top:0">Sign in</h2>' +
    '<p class="sub">Signed in locally as <strong>' + esc(name) + '</strong> — no account needed. Cloud sign-in (email or Google) will let your progress follow you to another PC.</p>' +
    '<p class="small-note">' + esc(status) + '</p>' +
    '<label>Email<br><input class="txtin" id="accEmail" type="email" placeholder="you@example.com" disabled></label>' +
    '<div class="rowflex mt"><button class="btn gradient" id="btnEmailLogin" disabled>Sign in with Email</button>' +
    '<button class="btn" id="btnGoogleLogin" disabled>Sign in with Google</button></div>' +
    '<p class="small-note">Sign-in is not wired up yet — it needs the app owner\'s own free cloud project first. Everything works offline on this PC; nothing is sent anywhere.</p>' +
    '</div>' +
    '<div class="card"><h2 style="margin-top:0">Cloud sync</h2>' +
    '<p class="sub">Local storage on this PC is always the source of truth. Cloud sync, when set up, only mirrors it.</p>' +
    '<label><input type="checkbox" id="accCloudSync"' + (settings.cloudSync && configured ? ' checked' : '') + (configured ? '' : ' disabled') + '> Cloud sync' + (configured ? '' : ' (needs setup first)') + '</label></div>');
  var cb = $('accCloudSync');
  if (cb && configured) cb.addEventListener('change', function () { settings.cloudSync = cb.checked; saveSettings(); });
  // Sign-in buttons stay disabled until real auth is implemented (v4.1 audit).
}

/* ---------------- help / how to use (v1.2) ---------------- */
function renderHelp() {
  view('<h1>Help — How to Use NUMI TYPE</h1>' +
    '<p class="sub">Everything in simple words. NUMI TYPE works 100% offline — no internet is needed.</p>' +

    '<h2>1. Getting started</h2><div class="card">' +
    '<p>On the <strong>Home</strong> screen, choose a track: <strong>English Typing</strong> or <strong>Urdu Typing (Phonetic)</strong>. The two tracks are fully separate — separate lessons, progress and statistics.</p>' +
    '<p><strong>WPM</strong> means "words per minute" — how fast you type. <strong>Accuracy</strong> means how much of your typing was correct, as a percentage.</p></div>' +

    '<h2>2. The typing screen</h2><div class="card">' +
    '<p>The screen has <strong>two parts</strong>: the top panel shows the text to type (letters turn <span style="color:var(--green)">green</span> when correct and <span style="color:var(--red)">red</span> when wrong), and the bottom panel shows your own typing. The bar on top shows your WPM, accuracy, errors, time and progress — live.</p>' +
    '<p>Just click on the screen and start typing. Your position <strong>saves automatically on every keystroke</strong> — close the app and continue tomorrow from the same letter.</p>' +
    '<p><strong>Counting and passing:</strong> a session only <em>counts</em> when you type at least <strong>95%</strong> of the text. It <em>passes</em> (best score saved, next lesson unlocked) at <strong>90% accuracy</strong> or more. Pressing <strong>Finish Now</strong> early gives you a practice report — it does not count and does not pass.</p>' +
    '<p>The coloured keyboard under the text shows <strong>which finger</strong> presses each key, and the next key you need glows cyan.</p></div>' +

    '<h2>3. Lessons and Stories</h2><div class="card">' +
    '<p>Lessons open one by one: pass a lesson (type 95%+ of it with 90%+ accuracy) to unlock the next. Stories are typed chapter by chapter the same way. Practice paragraphs and auto-created <strong>weak-key drills</strong> (from the Result Report) have no locks.</p></div>' +

    '<h2>4. The Lesson Path and Stars (new in v4)</h2><div class="card">' +
    '<p>Lessons form a <strong>path of levels</strong>, TypingClub style. Pass a level (type 95%+ of it with 90%+ accuracy) to unlock the next one, and earn <strong>stars</strong> for quality: 1 star for passing, 2 stars at 95%+ accuracy and 12+ WPM, 3 stars at 98%+ accuracy and 22+ WPM. Your stars are saved on the Lessons screen and in your Profile.</p>' +
    '<p><strong>Full Focus:</strong> the moment any typing starts, the sidebar and menus hide so only the text and the live speed bar remain. Press <strong>Esc</strong> to bring the menus back (Esc no longer restarts — <strong>Tab+Enter</strong> is the quick restart). Finishing a session also restores everything.</p></div>' +

    '<h2>5. Urdu Typing (Phonetic)</h2><div class="card">' +
    '<p>Type on your normal English keyboard and Urdu letters appear: press <strong>s l a m</strong> and you get <span class="urdu-text">سلام</span>. Hold <strong>Shift</strong> for the second letter on each key. The full map is on the <strong>Phonetic Chart</strong> screen. Number keys type <strong>Urdu digits</strong> (۵ ۴ ۳ ۲ ۱). Urdu has its own lessons (including ، ؟ punctuation and Urdu digits), stories and speed tests.</p>' +
    '<p><strong>Note:</strong> if Urdu letters suddenly look wrong, check <strong>Caps Lock</strong> — in Urdu mode Caps Lock changes every letter to its Shift form. The app shows a warning when Caps Lock is on.</p></div>' +

    '<h2>6. Free Write and the Grammar Coach (English)</h2><div class="card">' +
    '<p>In <strong>Free Write</strong> you write your own English. The coach underlines nothing in your text but lists every issue on the right: click an issue to see a simple explanation and a one-click <strong>Fix</strong>. Your Grammar Score and the <strong>rules you break most often</strong> are remembered and shown there and in Statistics.</p></div>' +

    '<h2>7. Speed Tests — Monkeytype style (v4.1)</h2><div class="card">' +
    '<p>Sidebar → Speed Test. Pick a mode from the bar: <strong>Time</strong> (15/30/60/120 seconds or your own), <strong>Words</strong> (10/25/50/100 words), <strong>Paragraph</strong> (full paragraphs), <strong>Letters</strong> (letter drills), <strong>Custom</strong> (your own text) or the <strong>Junior Clerk</strong> exam. Punctuation and Numbers can be switched on for Time/Words tests. The same mode bar is on the test screen itself, so you can change mode without going back.</p>' +
    '<p>The <strong>live WPM bar stays fixed at the top</strong> while you type — it never hides when the text scrolls down. The word you are typing is highlighted, a wrong word is underlined red only while the mistake is still there, and the result shows WPM, accuracy, consistency and your speed graph. Results are saved in Statistics.</p></div>' +

    '<h2>8. Sounds</h2><div class="card">' +
    '<p>The app can play a soft keyboard <strong>click</strong> for each correct key, a gentle <strong>error sound</strong> for a wrong key, and a small chime when a session is counted. Turn them on or off and set the volume in <strong>Settings</strong>.</p></div>' +

    '<h2>9. Your data — where it lives, backup, new PC</h2><div class="card">' +
    '<p>All progress and history are saved in one file on this PC:<br><code>%APPDATA%\\NUMI TYPE\\numitype-data.json</code></p>' +
    '<p>The app also keeps an automatic backup copy (<code>numitype-data.json.bak</code>) and restores it by itself if the main file is ever damaged.</p>' +
    '<p><strong>Moving to a new PC?</strong> In <strong>Settings</strong>, use <strong>Export Progress</strong> to save a copy anywhere (for example a USB stick), then <strong>Import Progress</strong> on the new PC. Reinstalling the app does <strong>not</strong> delete your data. Two people using <strong>different Windows accounts</strong> on the same PC automatically get fully separate progress.</p></div>' +

    '<h2>10. Game Modes, Ghost &amp; Racing</h2><div class="card">' +
    '<p><strong>Game Modes</strong> (in the sidebar) adds Time Attack, Word Sprint, Quote Mode, Code Mode, Sudden Death and Smart Practice — which builds a drill from the letter pairs YOU miss most. <strong>Racing</strong> pits you against three AI cars: correct letters move your car. <strong>Ghost Race</strong> lets you race the pace of your own best run on any lesson, paragraph or story chapter.</p>' +
    '<p>After every run, the result shows <strong>Deep Analytics</strong>: Raw vs Net WPM, a Consistency score, a speed graph, your slowest keys and your weak letter pairs. Handy shortcuts: <strong>Tab+Enter</strong> restarts a test instantly, <strong>Esc</strong> leaves full-focus mode, and <strong>Ctrl+Alt+T</strong> anywhere in Windows opens a quick 30-second test. Zen mode (Settings) hides the menus while you type so nothing distracts you.</p></div>' +

    '<h2>11. Endless Mode — the newspaper loop</h2><div class="card">' +
    '<p><strong>Endless Mode</strong> (in the sidebar) gives you newspaper-style paragraphs — news, sports, weather, city life, science and business — in an endless loop. The moment you finish one paragraph, the next loads by itself. The clock never resets between paragraphs, and the bar at the top always shows your <strong>live session WPM</strong>, accuracy and time, Monkeytype style.</p>' +
    '<p>A word that still contains a mistake is underlined in red when you finish it. Go back and fix the word and the red mark disappears. When you have had enough, press <strong>End Session</strong>: you get a full report with your session speed graph, a paragraph-by-paragraph breakdown and your wrong keys. A session counts in Statistics once you have typed at least 50 characters.</p></div>' +

    '<h2>12. Junior Clerk — exam preparation (English)</h2><div class="card">' +
    '<p><strong>Junior Clerk</strong> (in the sidebar, English track) is a practice pack for government Junior Clerk (BPS-11) typing tests. It holds real office documents: job and leave applications, an office memorandum, an office order, a circular, meeting minutes, an official email and test passages — click any document to type it like a normal practice text.</p>' +
    '<p>The <strong>Exam Test</strong> at the top of that screen works like the real test: choose a document, take a fixed <strong>5 or 10 minute</strong> countdown with your live WPM on screen, and receive a <strong>PASS / TRY AGAIN</strong> verdict. The Junior Clerk requirement is a net speed of <strong>30 WPM</strong> — net means only your correct words count. Exam results are saved in Statistics with an exam badge when you pass.</p></div>' +

    '<h2>13. Updates</h2><div class="card">' +
    '<p>When a new version is available, the packaged app can offer it with a small <strong>Download / Later</strong> message (Settings also has a "Check for Updates" button). Nothing is ever downloaded without you asking.</p></div>');
}

/* ---------------- settings ---------------- */
function applySettings() {
  var themes = ['midnight', 'dracula', 'matrix', 'nord', 'light'];
  themes.forEach(function (t) { document.body.classList.toggle('th-' + t, settings.theme === t); });
  document.body.classList.toggle('light', settings.theme === 'light');
  document.body.setAttribute('data-caret', settings.caretStyle || 'line');
  document.body.classList.toggle('font-mono', settings.typingFont === 'mono');
  document.body.classList.toggle('lh-relaxed', settings.lineHeight === 'relaxed');
  document.documentElement.style.setProperty('--typing-size', settings.fontSize + 'px');
}
function renderSettings() {
  var hasBridge = typeof window !== 'undefined' && !!window.numiData && !!window.numiData.exportData;
  view('<h1>Settings</h1>' +
    '<div class="card"><label>Your name<br><input class="txtin" id="setName" type="text" value="' + esc(settings.userName) + '" placeholder="Your name"></label>' +
    '<div class="mt rowflex"><label>Theme: <select class="sel" id="setTheme">' +
    [['midnight', 'Midnight (dark blue)'], ['dracula', 'Dracula'], ['matrix', 'Matrix Green'], ['nord', 'Nord'], ['light', 'Light']].map(function (t) { return '<option value="' + t[0] + '"' + (settings.theme === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
    '<label>Typing font size: <input type="range" id="setFont" min="20" max="36" value="' + settings.fontSize + '"> <span id="fontVal">' + settings.fontSize + 'px</span></label></div>' +
    '<div class="mt rowflex"><label>Daily goal (minutes): <input class="txtin" style="width:90px" id="setGoal" type="number" min="1" max="300" value="' + settings.dailyGoal + '"></label></div>' +
    '<div class="mt"><strong>Typing Feel</strong><div class="rowflex mt">' +
    '<label>Typing font: <select class="sel" id="setTypingFont"><option value="default"' + (settings.typingFont === 'default' ? ' selected' : '') + '>Default</option><option value="mono"' + (settings.typingFont === 'mono' ? ' selected' : '') + '>JetBrains Mono</option></select></label>' +
    '<label>Cursor style: <select class="sel" id="setCaret"><option value="line"' + (settings.caretStyle === 'line' ? ' selected' : '') + '>Line (gliding)</option><option value="block"' + (settings.caretStyle === 'block' ? ' selected' : '') + '>Block</option><option value="underline"' + (settings.caretStyle === 'underline' ? ' selected' : '') + '>Underline</option></select></label>' +
    '<label>Line spacing: <select class="sel" id="setLineHeight"><option value="normal"' + (settings.lineHeight === 'normal' ? ' selected' : '') + '>Normal</option><option value="relaxed"' + (settings.lineHeight === 'relaxed' ? ' selected' : '') + '>Relaxed</option></select></label>' +
    '<label><input type="checkbox" id="setZen"' + (settings.zen ? ' checked' : '') + '> Zen mode (hide menus while typing)</label>' +
    '</div></div>' +
    '<div class="mt"><strong>Windows</strong><div class="rowflex mt">' +
    '<label><input type="checkbox" id="setTray"' + (settings.tray ? ' checked' : '') + '> Close button minimises to the system tray (reopen from the tray icon, or press Ctrl+Alt+T for a quick 30-second test)</label>' +
    '</div></div>' +
    '<div class="mt"><strong>Sounds</strong><div class="rowflex mt">' +
    '<label><input type="checkbox" id="setKeySounds"' + (settings.keySounds ? ' checked' : '') + '> Keyboard click sounds</label>' +
    '<label><input type="checkbox" id="setErrorSounds"' + (settings.errorSounds ? ' checked' : '') + '> Error sounds</label>' +
    '<label>Sound pack: <select class="sel" id="setPack">' +
    [['blue', 'Cherry MX Blue (clicky)'], ['brown', 'Cherry MX Brown (soft)'], ['typewriter', 'Typewriter'], ['pop', 'Pop']].map(function (t) { return '<option value="' + t[0] + '"' + (settings.soundPack === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
    '<label>Volume: <input type="range" id="setVolume" min="0" max="100" value="' + settings.volume + '"> <span id="volVal">' + settings.volume + '%</span></label></div></div>' +
    '<div class="mt"><button class="btn gradient" id="btnSaveSettings">Save Settings</button></div></div>' +
    '<h2>Cloud Sync</h2><div class="card">' +
    '<label><input type="checkbox" id="setCloudSync"' + (settings.cloudSync ? ' checked' : '') + ((typeof window !== 'undefined' && window.NumiSync && window.NumiSync.isConfigured()) ? '' : ' disabled') + '> Cloud sync</label>' +
    '<p class="small-note">' + esc((typeof window !== 'undefined' && window.NumiSync) ? window.NumiSync.status() : 'Cloud sync is not set up yet.') + ' The toggle stays off until the app owner configures their own cloud project (see the Account screen). Local storage is always the source of truth.</p></div>' +
    '<h2>Backup &amp; Restore</h2><div class="card"><div class="rowflex">' +
    '<button class="btn" id="btnExportData"' + (hasBridge ? '' : ' disabled') + '>Export Progress</button>' +
    '<button class="btn" id="btnImportData"' + (hasBridge ? '' : ' disabled') + '>Import Progress</button>' +
    '<span class="small-note" id="backupMsg"></span></div>' +
    '<p class="small-note">Export saves ALL your progress and history into one small file — keep it on a USB stick or anywhere safe. Import loads such a file (for example on a new PC) and replaces the current data. Your current data is backed up automatically before an import. The app also keeps its own backup copy (numitype-data.json.bak) next to the data file at all times.</p></div>' +
    '<h2>Updates</h2><div class="card"><div class="rowflex">' +
    '<button class="btn" id="btnCheckUpdate">Check for Updates</button><span class="small-note" id="updateMsg"></span></div>' +
    '<p class="small-note">Updates are checked against the NUMI TYPE GitHub releases. Nothing is downloaded without you asking.</p></div>' +
    '<h2>Reset Progress</h2><div class="card"><div class="rowflex">' +
    '<button class="btn danger" id="btnResetEn">Reset English Track</button>' +
    '<button class="btn danger" id="btnResetUr">Reset Urdu Track</button>' +
    '<button class="btn danger" id="btnResetAll">Reset EVERYTHING</button></div>' +
    '<p class="small-note">Reset deletes saved progress and history for that track on this PC. It cannot be undone.</p></div>');
  $('setFont').addEventListener('input', function () { $('fontVal').textContent = $('setFont').value + 'px'; });
  $('setVolume').addEventListener('input', function () { $('volVal').textContent = $('setVolume').value + '%'; });
  $('btnSaveSettings').addEventListener('click', function () {
    settings.userName = $('setName').value.trim();
    settings.theme = $('setTheme').value;
    settings.fontSize = parseInt($('setFont').value, 10);
    settings.dailyGoal = Math.max(1, parseInt($('setGoal').value, 10) || 15);
    settings.keySounds = $('setKeySounds').checked;
    settings.errorSounds = $('setErrorSounds').checked;
    settings.sound = settings.errorSounds; // keep the legacy field in sync
    settings.volume = parseInt($('setVolume').value, 10);
    settings.soundPack = $('setPack').value;
    settings.typingFont = $('setTypingFont').value;
    settings.caretStyle = $('setCaret').value;
    settings.lineHeight = $('setLineHeight').value;
    settings.zen = $('setZen').checked;
    var csEl = $('setCloudSync'); if (csEl && !csEl.disabled) settings.cloudSync = csEl.checked;
    settings.tray = $('setTray').checked;
    if (typeof window !== 'undefined' && window.numiTray) window.numiTray.set(settings.tray);
    saveSettings(); applySettings(); applySoundSettings(); renderSettings();
  });
  if (hasBridge) {
    $('btnExportData').addEventListener('click', function () {
      persistTypedNow();
      var api3 = profileApi(); if (api3 && api3.flush) api3.flush();
      window.numiData.exportData().then(function (ok) {
        $('backupMsg').textContent = ok ? 'Progress exported.' : 'Export cancelled.';
      });
    });
    $('btnImportData').addEventListener('click', function () {
      showConfirm('Import progress?', 'Importing replaces ALL current progress and history on this PC with the imported file. Your current data is backed up automatically first.', 'Import', function () {
        window.numiData.importData().then(function (res) {
          if (res && res.ok) { $('backupMsg').textContent = 'Progress imported — restarting the app view…'; window._numiNoPersist = true; setTimeout(function () { location.reload(); }, 600); }
          else if (res && res.canceled) { $('backupMsg').textContent = 'Import cancelled.'; }
          else { $('backupMsg').textContent = 'Import failed: ' + ((res && res.error) || 'unknown error.'); }
        });
      });
    });
  }
  $('btnCheckUpdate').addEventListener('click', function () {
    if (typeof window !== 'undefined' && window.numiUpdate) {
      window.numiUpdate.check();
      $('updateMsg').textContent = 'Checking… if an update is available, a message will appear here in the app.';
      if (window.numiUpdate.onNone) window.numiUpdate.onNone(function () {
        var um = $('updateMsg'); if (um) um.textContent = 'You are on the latest version (or update server unreachable).';
      });
    } else {
      $('updateMsg').textContent = 'Update checks work in the installed app.';
    }
  });
  function resetTrack(t) {
    progress[t] = { lessons: {}, stories: {}, paragraphs: {} }; sessions[t] = [];
    saveProgress(); saveSessions(); renderSettings();
  }
  $('btnResetEn').addEventListener('click', function () {
    showConfirm('Reset the English track?', 'All English progress and history on this PC will be permanently deleted. This cannot be undone.', 'Reset English', function () { resetTrack('en'); });
  });
  $('btnResetUr').addEventListener('click', function () {
    showConfirm('Reset the Urdu track?', 'All Urdu progress and history on this PC will be permanently deleted. This cannot be undone.', 'Reset Urdu', function () { resetTrack('ur'); });
  });
  $('btnResetAll').addEventListener('click', function () {
    showConfirm('Reset everything?', 'ALL progress and history for all tracks on this PC will be permanently deleted. This cannot be undone.', 'Reset Everything', function () { resetTrack('en'); resetTrack('ur'); });
  });
}

/* ---------------- sounds + updates init (v1.2) ---------------- */
function applySoundSettings() {
  if (typeof window !== 'undefined' && window.NumiSounds) {
    NumiSounds.configure({ keySounds: settings.keySounds, errorSounds: settings.errorSounds, volume: settings.volume / 100, pack: settings.soundPack || 'brown' });
  }
}
function initUpdateBanner() {
  if (typeof window === 'undefined' || !window.numiUpdate) return;
  var banner = document.createElement('div');
  banner.id = 'updateBanner';
  banner.className = 'update-banner hidden';
  document.body.appendChild(banner);
  window.numiUpdate.onAvailable(function (info) {
    banner.innerHTML = '<span><strong>Update available.</strong> NUMI TYPE ' + esc(info.version || '') + ' is ready to download.</span>' +
      '<button class="btn gradient small" id="btnUpdDownload">Download</button>' +
      '<button class="btn small" id="btnUpdLater">Later</button>';
    banner.classList.remove('hidden');
    $('btnUpdDownload').addEventListener('click', function () {
      banner.innerHTML = '<span>Downloading the update… you will be asked when it is ready.</span>';
      window.numiUpdate.download();
    });
    $('btnUpdLater').addEventListener('click', function () { banner.classList.add('hidden'); });
  });
  window.numiUpdate.onDownloaded(function () {
    banner.innerHTML = '<span><strong>Update downloaded.</strong></span>' +
      '<button class="btn gradient small" id="btnUpdInstall">Restart &amp; Install</button>' +
      '<button class="btn small" id="btnUpdLater2">Later</button>';
    banner.classList.remove('hidden');
    $('btnUpdInstall').addEventListener('click', function () { window.numiUpdate.install(); });
    $('btnUpdLater2').addEventListener('click', function () { banner.classList.add('hidden'); });
  });
}

/* ---------------- init ---------------- */
// v2.0: tray preference + Ctrl+Alt+T quick test from the main process.
if (typeof window !== 'undefined' && window.numiTray) window.numiTray.set(!!settings.tray);
if (typeof window !== 'undefined' && window.numiApp && window.numiApp.mica) document.body.classList.add('mica');
if (typeof window !== 'undefined' && window.numiQuick) {
  window.numiQuick.on(function () {
    if (!track) setTrack('en');
    if (currentScreen === 'typing' && S && !S.finished) return;
    if (!$('resultModal').classList.contains('hidden') || !$('confirmModal').classList.contains('hidden')) return;
    startTimedTest(30);
  });
}
applySettings();
applySoundSettings();
window.addEventListener('resize', function () {
  if (currentScreen === 'typing' && S) { queueCaretMove(); positionGhostCaret(true); }
});
refreshNav();
renderHome();
initUpdateBanner();

/* ---- v1.3 redesign: confirm modal + collapsible sidebar wiring ---- */
(function initShell() {
  var yes = $('btnConfirmYes'), no = $('btnConfirmNo'), modal = $('confirmModal');
  if (yes) yes.addEventListener('click', function () {
    modal.classList.add('hidden');
    var cb = _confirmCb; _confirmCb = null;
    if (cb) cb();
  });
  if (no) no.addEventListener('click', function () { modal.classList.add('hidden'); _confirmCb = null; });
  if (modal) modal.addEventListener('click', function (e) {
    if (e.target === modal) { modal.classList.add('hidden'); _confirmCb = null; }
  });
  var app = $('app'), btn = $('btnCollapse');
  try { if (localStorage.getItem('numitypeui_sidebar') === 'collapsed') app.classList.add('sb-collapsed'); } catch (e) { /* ignore */ }
  function toggleSidebar() {
    app.classList.toggle('sb-collapsed');
    try { localStorage.setItem('numitypeui_sidebar', app.classList.contains('sb-collapsed') ? 'collapsed' : 'open'); } catch (e) { /* ignore */ }
    if (btn) btn.title = app.classList.contains('sb-collapsed') ? 'Expand sidebar' : 'Collapse sidebar';
  }
  if (btn) btn.addEventListener('click', toggleSidebar);
  var mark = document.querySelector('.logo-mark');
  if (mark) mark.addEventListener('click', function () { if (app.classList.contains('sb-collapsed')) toggleSidebar(); });
})();
