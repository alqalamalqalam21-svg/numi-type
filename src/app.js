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
var PAGE_TITLES = { home: 'Home', dashboard: 'Dashboard', lessons: 'Lessons', stories: 'Stories', books: 'Book Library', freewrite: 'Free Write', speedtest: 'Speed Test', chart: 'Phonetic Chart', stats: 'Statistics', help: 'Help', settings: 'Settings', typing: 'Typing' };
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
}

var settings = Store.get('settings', { theme: 'dark', fontSize: 26, sound: false, dailyGoal: 15, userName: '' });
// v1.2 sound settings: key click sounds ON by default, error sounds keep
// the old "sound" toggle's value, plus a volume level (0-100).
if (settings.keySounds === undefined) settings.keySounds = true;
if (settings.errorSounds === undefined) settings.errorSounds = !!settings.sound;
if (settings.volume === undefined) settings.volume = 70;
var track = Store.get('track', null); // 'en' | 'ur'
var progress = Store.get('progress', { en: { lessons: {}, stories: {}, paragraphs: {} }, ur: { lessons: {}, stories: {}, paragraphs: {} } });
var sessions = Store.get('sessions', { en: [], ur: [] });
var books = Store.get('books', { en: [], ur: [] });
// v1.2: per-book typing state (pageTyped / donePages / currentPage) lives
// in its OWN store key, separate from the book texts. Typing a page then
// persists only this small object — never the full text of every book
// (AUDIT P1-4). Book objects keep only { id, title, pages }.
var bookState = Store.get('bookState', { en: {}, ur: {} });
(function migrateBookState() {
  var changed = false;
  ['en', 'ur'].forEach(function (t) {
    bookState[t] = bookState[t] || {};
    (books[t] || []).forEach(function (b) {
      if (b.pageTyped || b.donePages || b.currentPage) {
        if (!bookState[t][b.id]) {
          bookState[t][b.id] = { pageTyped: b.pageTyped || {}, donePages: b.donePages || {}, currentPage: b.currentPage || 0 };
        }
        delete b.pageTyped; delete b.donePages; delete b.currentPage;
        changed = true;
      }
      if (!bookState[t][b.id]) bookState[t][b.id] = { pageTyped: {}, donePages: {}, currentPage: 0 };
    });
  });
  if (changed) { Store.set('books', books); Store.set('bookState', bookState); }
})();
function bookSt(b) { return bookState[track][b.id] || { pageTyped: {}, donePages: {}, currentPage: 0 }; }
// v1.2 one-time cleanup: books imported before v1.2 can contain characters
// that cannot be typed (curly quotes, Urdu diacritics…). Re-normalise the
// stored pages in place — this never changes the number of pages or words.
(function renormalizeStoredBooks() {
  var changed = false;
  ['en', 'ur'].forEach(function (t) {
    (books[t] || []).forEach(function (b) {
      b.pages = b.pages.map(function (p) {
        var np = TypingEngine.normalizeForTyping(p, t);
        if (np !== p) changed = true;
        return np;
      });
    });
  });
  if (changed) Store.set('books', books);
})();

// Granular saves (v1.2): each Store.set marks ONLY that key dirty in the
// storage shim, and only that key is sent to disk — see storage.js.
function saveSettings() { Store.set('settings', settings); }
function saveProgress() { Store.set('progress', progress); }
function saveSessions() { Store.set('sessions', sessions); }
function saveBooks() { Store.set('books', books); }
function saveBookState() { Store.set('bookState', bookState); }
function saveAll() {
  saveSettings(); Store.set('track', track);
  saveProgress(); saveSessions(); saveBooks(); saveBookState();
}
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function $(id) { return document.getElementById(id); }
function view(html) { $('view').innerHTML = html; window.scrollTo(0, 0); }
function trackName() { return track === 'ur' ? 'Urdu Typing (Phonetic)' : 'English Typing'; }
function lessonsOf() { return track === 'ur' ? ContentData.UR_LESSONS : ContentData.EN_LESSONS; }
function storiesOf() { return track === 'ur' ? ContentData.UR_STORIES : ContentData.EN_STORIES; }
function paragraphsOf() { return track === 'ur' ? ContentData.UR_PARAGRAPHS : ContentData.EN_PARAGRAPHS; }

/* ---------------- navigation ---------------- */
var currentScreen = 'home';
function setTrack(t) {
  track = t; saveAll(); refreshNav(); go(track ? 'dashboard' : 'home');
}
function refreshNav() {
  $('trackBadge').textContent = track ? trackName() : 'Choose a track';
  var stt = $('statusTrack'); if (stt) stt.textContent = track ? trackName() : 'No track selected';
  $('navChart').classList.toggle('disabled', track !== 'ur');
  $('navSpeedTest').classList.toggle('disabled', !track);
  $('navFreeWrite').classList.toggle('disabled', track === 'ur');
  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-nav') === currentScreen);
  });
}
function go(screen) {
  currentScreen = screen;
  setPageTitle(PAGE_TITLES[screen] || 'NUMI TYPE');
  if (S && screen !== 'typing') stopTimer();
  refreshNav();
  if (screen === 'home') renderHome();
  else if (screen === 'help') renderHelp();
  else if (screen === 'settings') renderSettings();
  else if (!track) renderHome();
  else if (screen === 'dashboard') renderDashboard();
  else if (screen === 'lessons') renderLessons();
  else if (screen === 'stories') renderStories();
  else if (screen === 'books') renderBooks();
  else if (screen === 'freewrite') renderFreeWrite();
  else if (screen === 'speedtest') renderSpeedTest();
  else if (screen === 'chart') renderChart();
  else if (screen === 'stats') renderStats();
}
document.querySelectorAll('.nav-btn').forEach(function (b) {
  b.addEventListener('click', function () { go(b.getAttribute('data-nav')); });
});

/* ---------------- home / dashboard ---------------- */
function renderHome() {
  view(
    '<h1>Welcome to NUMI TYPE' + (settings.userName ? ', ' + esc(settings.userName) : '') + '</h1>' +
    '<p class="sub">Improve your typing speed and accuracy with lessons, full stories and entire books — in English and in Phonetic Urdu. Choose your track:</p>' +
    '<div class="track-cards">' +
      '<div class="card clickable track-card" id="pickEn"><div class="mark">EN</div><h2>English Typing</h2>' +
      '<p class="sub">Structured lessons, stories, Book Mode and a Grammar Coach for your own writing.</p>' +
      '<button class="btn gradient">Start English Track</button></div>' +
      '<div class="card clickable track-card" id="pickUr"><div class="mark urdu-mark">اردو</div><h2>Urdu Typing — Phonetic</h2>' +
      '<p class="sub urdu-text" dir="rtl" style="text-align:right">انگریزی کی بورڈ سے اردو لکھیں</p>' +
      '<p class="sub">Type on the normal English keyboard and Urdu letters appear. Separate lessons, stories, books and stats.</p>' +
      '<button class="btn gradient">Start Urdu Track</button></div>' +
    '</div>' +
    '<h2>Why NUMI TYPE is different</h2>' +
    '<div class="grid">' +
      '<div class="card"><div class="feat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.5h12.5v17H8z"/><path d="M8 16.5H5.5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2H8"/></svg></div><div><strong>Book Mode</strong> — type huge books page by page, progress always saved.</div></div>' +
      '<div class="card"><div class="feat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7.5 18.5 3 20l1.5-4.5L16.4 3.6z"/></svg></div><div><strong>Grammar Coach</strong> — learn grammar while you write your own English.</div></div>' +
      '<div class="card"><div class="feat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.9M10.5 10h3M17.1 10H18M6 14h.9M17.1 14H18M9.5 14h5"/></svg></div><div><strong>Phonetic Urdu</strong> — full Urdu typing without an Urdu keyboard.</div></div>' +
    '</div>'
  );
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
      '<div class="card clickable" id="contBooks"><h2 style="margin-top:0">Book Library</h2><p class="sub">' + books[track].length + ' book(s) — type huge books page by page.</p><button class="btn">Open Books</button></div>' +
      (track === 'en'
        ? '<div class="card clickable" id="contFw"><h2 style="margin-top:0">Free Write</h2><p class="sub">Write your own English with the Grammar Coach.</p><button class="btn">Start Writing</button></div>'
        : '') +
      '<div class="card clickable" id="contTest"><h2 style="margin-top:0">Speed Test</h2><p class="sub">1 / 2 / 5 minute timed typing tests.</p><button class="btn">Start Test</button></div>' +
    '</div>'
  );
  $('contLesson').addEventListener('click', function () { startLesson(nextLesson.id); });
  $('contStories').addEventListener('click', function () { go('stories'); });
  $('contBooks').addEventListener('click', function () { go('books'); });
  var fw = $('contFw'); if (fw) fw.addEventListener('click', function () { go('freewrite'); });
  var tst = $('contTest'); if (tst) tst.addEventListener('click', function () { go('speedtest'); });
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
    var status = p && p.best ? '<span class="pill done">Best ' + p.best + '%</span>'
      : '<span class="pill">' + (unlocked ? 'Not started' : 'Locked — pass the previous lesson at 90%+') + '</span>';
    var prog = p && p.typed ? ' <span class="pill">In progress — saved</span>' : '';
    return '<div class="list-row ' + (unlocked ? 'clickable' : 'locked') + '" data-lesson="' + l.id + '">' +
      (unlocked ? '' : LOCK_SVG) +
      '<div class="row-main"><div class="row-title">' + esc(l.title) + '</div>' +
      '<div class="row-meta">Lesson ' + (i + 1) + ' of ' + lessons.length + '</div></div>' +
      '<div class="row-side">' + status + prog + (unlocked ? CHEV_SVG : '') + '</div></div>';
  }).join('');
  var paras = paragraphsOf().map(function (p) {
    return '<div class="list-row clickable" data-para="' + p.id + '"><div class="row-main"><div class="row-title">' + esc(p.title) + '</div>' +
      '<div class="row-meta">Free practice — no lock, position auto-saved</div></div>' +
      '<div class="row-side"><span class="pill">Paragraph</span>' + CHEV_SVG + '</div></div>';
  }).join('');
  view('<h1>Lessons — ' + trackName() + '</h1><p class="sub">Pass a lesson with 90%+ accuracy to unlock the next one. Your position is auto-saved.</p>' +
    '<div class="list">' + rows + '</div><h2>Practice Paragraphs</h2><div class="list">' + paras + '</div>');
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
  var saved = progress[track].lessons[id] && progress[track].lessons[id].typed;
  startTyping({ kind: 'lesson', id: id, title: l.title, target: l.text, savedTyped: saved || '' });
}
function startParagraph(id) {
  var p = paragraphsOf().filter(function (x) { return x.id === id; })[0];
  if (!p) return;
  var saved = progress[track].paragraphs[id] && progress[track].paragraphs[id].typed;
  startTyping({ kind: 'paragraph', id: id, title: p.title, target: p.text, savedTyped: saved || '' });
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
  var saved = sp && sp.chapters && sp.chapters[idx] && sp.chapters[idx].typed;
  startTyping({ kind: 'story', id: storyId + ':' + idx, storyId: storyId, chapter: idx, title: s.title + ' — ' + s.chapters[idx].title, target: s.chapters[idx].text, savedTyped: saved || '' });
}

/* ---------------- books ---------------- */
function bookPercent(b) {
  if (!b.pages.length) return 0;
  var done = Object.keys(bookSt(b).donePages || {}).length;
  return Math.round((done / b.pages.length) * 100);
}
function renderBooks() {
  var list = books[track].map(function (b) {
    return '<div class="list-row"><div class="row-main"><div class="row-title">' + esc(b.title) + '</div>' +
      '<div class="row-meta">' + b.pages.length + ' pages • ' + bookPercent(b) + '% complete • current page ' + ((bookSt(b).currentPage || 0) + 1) + '</div></div>' +
      '<div class="row-progress"><div class="progress-wrap"><div class="progress-fill" style="width:' + bookPercent(b) + '%"></div></div></div>' +
      '<div class="row-side"><button class="btn gradient small" data-open-book="' + b.id + '">Open Book</button>' +
      '<button class="btn small danger" data-del-book="' + b.id + '">Delete</button></div></div>';
  }).join('');
  var canPick = typeof window !== 'undefined' && !!window.numiFiles;
  view('<h1>Book Library — ' + trackName() + '</h1>' +
    '<p class="sub">Import a huge text or book (.txt, .pdf or .docx) and type it page by page (about 200 words per page). Only the current page is loaded, so even a 1,000-page book stays fast. Every page position is saved.</p>' +
    (list ? '<div class="list">' + list + '</div>'
      : '<div class="empty"><div class="empty-title">No books yet</div><p>Your library is empty. Add your first book below — import a .txt, .pdf or .docx file, or paste a long text, and type it page by page.</p></div>') +
    '<h2>Add a Book</h2><div class="card">' +
    '<label>Book title<br><input class="txtin" id="bookTitle" type="text" placeholder="e.g. My Novel"></label>' +
    (canPick ? '<p class="small-note">Option 1 — choose a book file (.txt, .pdf or .docx). PDF and Word files are read by the app itself:</p><button class="btn gradient" id="btnPickFile">Choose Book File…</button>' : '') +
    '<p class="small-note">Option ' + (canPick ? '2' : '1') + ' — choose a .txt file:</p><input type="file" id="bookFile" accept=".txt,text/plain">' +
    '<p class="small-note">Option ' + (canPick ? '3' : '2') + ' — or paste a huge text here:</p><textarea class="paste" id="bookPaste" placeholder="Paste the full text of the book here…"></textarea>' +
    '<div class="mt"><button class="btn gradient" id="btnAddBook">Add Book</button> <span class="small-note" id="bookMsg"></span></div></div>');
  document.querySelectorAll('[data-open-book]').forEach(function (el) {
    el.addEventListener('click', function () { renderBookPages(el.getAttribute('data-open-book')); });
  });
  document.querySelectorAll('[data-del-book]').forEach(function (el) {
    el.addEventListener('click', function () {
      var id = el.getAttribute('data-del-book');
      var bk = books[track].filter(function (b) { return b.id === id; })[0];
      showConfirm('Delete this book?', '"' + (bk ? bk.title : 'This book') + '" and all its saved typing progress will be permanently deleted from this PC.', 'Delete Book', function () {
        books[track] = books[track].filter(function (b) { return b.id !== id; });
        delete bookState[track][id];
        saveBooks(); saveBookState(); renderBooks();
      });
    });
  });
  var MAX_BOOK_TEXT_CHARS = 5000000; // mirrors lib/extract.js (AUDIT P2-14)
  var MAX_BOOK_FILE_BYTES = 20 * 1024 * 1024;
  function addBookWithText(text, suggestedTitle) {
    // v1.2 size guard: never load an enormous text into memory / the store.
    if (text && text.length > MAX_BOOK_TEXT_CHARS) {
      $('bookMsg').textContent = 'That text is too large (' + text.length.toLocaleString('en-US') + ' characters). The limit is ' +
        MAX_BOOK_TEXT_CHARS.toLocaleString('en-US') + ' characters — please split the book into smaller parts and add them one by one.';
      return;
    }
    // Normalise like the main-process extractor does (excess blank lines out).
    text = String(text || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    // v1.2 (AUDIT P1-1): remove/replace every character that cannot be
    // typed on this track BEFORE the text is split into pages, so no
    // imported page is impossible to finish.
    text = TypingEngine.normalizeForTyping(text, track);
    var title = $('bookTitle').value.trim() || suggestedTitle || 'Untitled Book';
    var pages = TypingEngine.splitIntoPages(text, 200);
    if (!pages.length) { $('bookMsg').textContent = 'No text found — paste text or choose a file first.'; return; }
    var id = 'book' + Date.now();
    books[track].push({ id: id, title: title, pages: pages });
    bookState[track][id] = { pageTyped: {}, donePages: {}, currentPage: 0 };
    saveBooks(); saveBookState(); renderBooks();
  }
  var pickBtn = $('btnPickFile');
  if (pickBtn) pickBtn.addEventListener('click', function () {
    $('bookMsg').textContent = 'Opening file picker…';
    window.numiFiles.pickAndExtract().then(function (res) {
      if (!res) { $('bookMsg').textContent = ''; return; } // user cancelled
      if (res.error) { $('bookMsg').textContent = 'Could not read that file: ' + res.error; return; }
      if (!res.text || !res.text.trim()) { $('bookMsg').textContent = 'No readable text found in "' + res.name + '". (A scanned-image PDF has no text to extract.)'; return; }
      addBookWithText(res.text, res.name.replace(/\.[^.]+$/, ''));
    }).catch(function (err) { $('bookMsg').textContent = 'Could not read that file: ' + err; });
  });
  $('btnAddBook').addEventListener('click', function () {
    var pasted = $('bookPaste').value.trim();
    var file = $('bookFile').files[0];
    if (file) {
      if (file.size > MAX_BOOK_FILE_BYTES) {
        $('bookMsg').textContent = 'That file is too large (' + Math.round(file.size / (1024 * 1024)) + ' MB). The limit is 20 MB — please split the book into smaller parts.';
        return;
      }
      var reader = new FileReader();
      reader.onload = function () { addBookWithText(String(reader.result)); };
      reader.readAsText(file);
    } else if (pasted) addBookWithText(pasted);
    else $('bookMsg').textContent = 'Please choose a book file, a .txt file, or paste some text.';
  });
}
function renderBookPages(bookId) {
  var b = books[track].filter(function (x) { return x.id === bookId; })[0];
  if (!b) { renderBooks(); return; }
  var st = bookSt(b);
  var btns = b.pages.map(function (p, i) {
    var done = st.donePages && st.donePages[i];
    var partial = st.pageTyped && st.pageTyped[i];
    return '<button class="btn small page-btn' + (done ? ' page-done' : partial ? ' page-partial' : '') + '" data-page="' + i + '">Page ' + (i + 1) + '</button>';
  }).join(' ');
  view('<h1>' + esc(b.title) + '</h1><p class="sub">' + b.pages.length + ' pages • ' + bookPercent(b) + '% complete. Green = typed and passed, amber = in progress (saved).</p>' +
    '<div class="progress-wrap mb"><div class="progress-fill" style="width:' + bookPercent(b) + '%"></div></div>' +
    '<div class="rowflex">' + btns + '</div>' +
    '<div class="mt"><button class="btn" id="btnBackBooks">← Back to Library</button> ' +
    '<button class="btn gradient" id="btnContinueBook">Continue at Page ' + ((st.currentPage || 0) + 1) + '</button></div>');
  document.querySelectorAll('[data-page]').forEach(function (el) {
    el.addEventListener('click', function () { startBookPage(bookId, parseInt(el.getAttribute('data-page'), 10)); });
  });
  $('btnBackBooks').addEventListener('click', renderBooks);
  $('btnContinueBook').addEventListener('click', function () { startBookPage(bookId, st.currentPage || 0); });
}
function startBookPage(bookId, pageIdx) {
  var b = books[track].filter(function (x) { return x.id === bookId; })[0];
  if (!b) return;
  var st = bookSt(b);
  bookState[track][bookId] = st;
  st.currentPage = pageIdx; saveBookState();
  startTyping({ kind: 'book', id: bookId + ':' + pageIdx, bookId: bookId, page: pageIdx, title: b.title + ' — Page ' + (pageIdx + 1) + ' of ' + b.pages.length, target: b.pages[pageIdx], savedTyped: (st.pageTyped && st.pageTyped[pageIdx]) || '' });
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
  var target = track === 'ur' ? PhoneticUrdu.normalize(opts.target) : TypingEngine.normalizeForTyping(opts.target, 'en');
  S = {
    track: track, kind: opts.kind, id: opts.id, title: opts.title,
    storyId: opts.storyId, chapter: opts.chapter, bookId: opts.bookId, page: opts.page,
    target: target, units: segmentTyped(opts.savedTyped || ''),
    startedAt: null, elapsedBase: 0, paused: false, finished: false,
    timeLimit: opts.timeLimit || 0, lastKey: null
  };
  S._typed = S.units.join(''); // v1.3.1: cached typed string (no join per keystroke)
  currentScreen = 'typing'; refreshNav();
  setPageTitle(opts.title);
  var rtl = track === 'ur';
  view(
    '<h1>' + esc(S.title) + '</h1>' +
    '<div class="livebar">' +
      '<div class="stat-chip"><div class="v" id="tWpm">0</div><div class="k">WPM</div></div>' +
      '<div class="stat-chip"><div class="v" id="tAcc">100%</div><div class="k">Accuracy</div></div>' +
      '<div class="stat-chip"><div class="v" id="tErr">0</div><div class="k">Errors</div></div>' +
      '<div class="stat-chip"><div class="v" id="tTime">0:00</div><div class="k">Time</div></div>' +
      '<div class="stat-chip"><div class="v" id="tProg">0%</div><div class="k">Progress</div></div>' +
      (S.timeLimit ? '<div class="stat-chip"><div class="v" id="tLeft">' + S.timeLimit + 's</div><div class="k">Time Left</div></div>' : '') +
    '</div>' +
    '<div class="progress-wrap typing-progress"><div class="progress-fill" id="tBar" style="width:0%"></div></div>' +
    '<div id="capsWarn" class="caps-warn hidden"></div>' +
    '<div class="panel"><div class="panel-title">Text to type</div><div class="type-text ' + (rtl ? 'urdu-text' : '') + '" id="refText" ' + (rtl ? 'dir="rtl"' : '') + '></div></div>' +
    '<div class="panel typed-panel"><div class="panel-title">Your typing — click here and start typing</div><div class="type-text ' + (rtl ? 'urdu-text' : '') + '" id="typedText" ' + (rtl ? 'dir="rtl"' : '') + '></div></div>' +
    '<div class="rowflex typing-actions"><button class="btn" id="btnPause">Pause</button><button class="btn" id="btnRestart">Restart</button><button class="btn gradient" id="btnFinish">Finish Now</button><span class="small-note">Your position saves automatically on every keystroke.</span></div>' +
    '<div class="kb" id="kbWrap"></div>'
  );
  renderKb();
  buildKbMap();
  renderTyping();
  $('btnPause').addEventListener('click', togglePause);
  $('btnRestart').addEventListener('click', function () {
    S.units = []; S._typed = ''; S.elapsedBase = 0; S.startedAt = null; S.paused = false; $('btnPause').textContent = 'Pause';
    persistTypedNow(); renderTyping();
  });
  $('btnFinish').addEventListener('click', function () { finishTyping(); });
  document.querySelectorAll('.panel').forEach(function (p) { p.addEventListener('click', focusCapture); });
  focusCapture();
}
function focusCapture() { var c = $('capture'); if (c) { c.focus({ preventScroll: true }); } }
function typedStr() { return S ? (S._typed != null ? S._typed : S.units.join('')) : ''; }
function elapsedSec() {
  if (!S) return 0;
  var run = S.startedAt ? (Date.now() - S.startedAt) / 1000 : 0;
  return S.elapsedBase + run;
}
function stopTimer() { if (S) { S.elapsedBase = elapsedSec(); S.startedAt = null; } }
function togglePause() {
  if (!S || S.finished) return;
  if (S.paused) { S.paused = false; S.startedAt = Date.now(); $('btnPause').textContent = 'Pause'; focusCapture(); }
  else { stopTimer(); S.paused = true; persistTypedNow(); $('btnPause').textContent = 'Resume'; }
}
setInterval(function () {
  if (!S || S.finished || S.paused || currentScreen !== 'typing') return;
  if (S.startedAt) {
    updateLiveBar();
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
    sp.className = 'ch ' + (okc ? 'ok' : 'bad');
    sp.textContent = typed[i];
    t.appendChild(sp);
    S._typedSpans[i] = sp;
    if (i < target.length) {
      if (okc) S._correct++; else S._errors++;
      S._refSpans[i].className = 'ch ' + (okc ? 'ok' : 'bad');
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
  updateLiveBar();
  updateKb();
}
function updateLiveBar() {
  if (!S) return;
  var st;
  if (S._correct != null) {
    // v1.3.1: incremental counts maintained by renderTyping — no full-text scan per keystroke.
    var typedLen = typedStr().length, secs = Math.max(1, elapsedSec());
    st = { wpm: Math.round((S._correct / 5) / (secs / 60)), accuracy: typedLen ? Math.round((S._correct / typedLen) * 1000) / 10 : 100, errors: S._errors || 0, progress: S.target.length ? Math.round((typedLen / S.target.length) * 1000) / 10 : 0 };
  } else {
    st = TypingEngine.computeStats(S.target, typedStr(), Math.max(1, elapsedSec()));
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
window.addEventListener('beforeunload', function () { persistTypedNow(); });
document.addEventListener('keyup', function (e) {
  if (S && currentScreen === 'typing') updateCapsWarn(e);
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
  if (!S.startedAt) S.startedAt = Date.now();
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
  // v1.2 keyboard sounds: click on a correct key, soft error sound on a
  // wrong one (both fire-and-forget via NumiSounds; see sounds.js).
  if (S.target.substr(pos, unit.length) !== unit) { if (window.NumiSounds) NumiSounds.error(); }
  else if (window.NumiSounds) NumiSounds.click();
  persistTyped();
  renderTyping();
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
  // v1.2 (AUDIT P1-4): persist ONLY the small state key that changed.
  // The books key (which holds every book's full text) is never written
  // from a typing keystroke — book typing state lives in bookState.
  if (S.kind === 'lesson') { var l = progress[S.track].lessons[S.id] || {}; l.typed = typed; progress[S.track].lessons[S.id] = l; saveProgress(); }
  else if (S.kind === 'paragraph') { var p = progress[S.track].paragraphs[S.id] || {}; p.typed = typed; progress[S.track].paragraphs[S.id] = p; saveProgress(); }
  else if (S.kind === 'story') {
    var sp = progress[S.track].stories[S.storyId] || { chapters: {} };
    sp.chapters = sp.chapters || {}; sp.chapters[S.chapter] = sp.chapters[S.chapter] || {}; sp.chapters[S.chapter].typed = typed;
    progress[S.track].stories[S.storyId] = sp; saveProgress();
  } else if (S.kind === 'book') {
    var st = bookState[S.track] && bookState[S.track][S.bookId];
    if (st) { st.pageTyped = st.pageTyped || {}; st.pageTyped[S.page] = typed; saveBookState(); }
  }
  // speedtest / drill: nothing to resume, nothing to persist per keystroke.
}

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
function updateKb() {
  var wrap = $('kbWrap'); if (!wrap || !S) return;
  var nextChar = S.target[typedStr().length];
  var nextKey = null;
  if (nextChar) nextKey = S.track === 'ur' ? PhoneticUrdu.keyForChar(nextChar) : (nextChar === ' ' ? ' ' : nextChar.toLowerCase());
  var activeKey = S.lastKey ? S.lastKey.toLowerCase() : null;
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
  persistTypedNow();
  stopTimer(); S.finished = true;
  var typed = typedStr();
  var stats = TypingEngine.computeStats(S.target, typed, Math.max(1, elapsedSec()));
  // v1.2 pass gate (AUDIT P1-2): a session COUNTS (recorded in Stats and
  // history) only when >= 95% of the text was typed; it PASSES (best
  // recorded, next item unlocked, chapter/page done) only when it counts
  // AND accuracy >= 90%. Speed tests always count (they end by timer).
  // "Finish Now" below 95% is practice only — nothing is recorded.
  var gate = S.kind === 'speedtest'
    ? { counted: true, passed: true }
    : TypingEngine.passGate(stats.typedChars, S.target.length, stats.accuracy);
  lastResult = { session: S, stats: stats, gate: gate };
  if (gate.counted) {
    sessions[S.track].push({ date: Date.now(), kind: S.kind, title: S.title, wpm: stats.wpm, accuracy: stats.accuracy, errors: stats.errors, seconds: stats.seconds, correctChars: stats.correctChars, wrongKeys: stats.wrongKeys });
    saveSessions();
  }
  // progress bookkeeping — best / done / unlocks only on a PASS.
  if (S.kind === 'lesson') {
    var l = progress[S.track].lessons[S.id] || {};
    if (gate.passed) { l.best = Math.max(l.best || 0, stats.accuracy); l.typed = ''; }
    progress[S.track].lessons[S.id] = l; saveProgress();
  } else if (S.kind === 'story') {
    var sp = progress[S.track].stories[S.storyId] || { chapters: {} }; sp.chapters = sp.chapters || {};
    var cp = sp.chapters[S.chapter] || {};
    if (gate.passed) { cp.done = true; cp.typed = ''; cp.best = Math.max(cp.best || 0, stats.accuracy); }
    sp.chapters[S.chapter] = cp; progress[S.track].stories[S.storyId] = sp; saveProgress();
  } else if (S.kind === 'book') {
    var st = bookState[S.track][S.bookId];
    if (st && gate.passed) {
      st.donePages = st.donePages || {}; st.donePages[S.page] = true; st.pageTyped[S.page] = '';
      var b = books[S.track].filter(function (x) { return x.id === S.bookId; })[0];
      if (b && S.page + 1 < b.pages.length) st.currentPage = S.page + 1;
      saveBookState();
    }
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
  } else if (s.kind === 'book') {
    var b = books[s.track].filter(function (x) { return x.id === s.bookId; })[0];
    if (b && s.page + 1 < b.pages.length) {
      return { label: 'Next Page →', start: function () { startBookPage(s.bookId, s.page + 1); } };
    }
  } else if (s.kind === 'paragraph') {
    var paras = paragraphsOf();
    var pi = paras.findIndex(function (p) { return p.id === s.id; });
    if (pi >= 0 && pi + 1 < paras.length) {
      var np = paras[pi + 1];
      return { label: 'Next Paragraph →', start: function () { startParagraph(np.id); } };
    }
  }
  return null;
}
function showResult(stats, gate) {
  var wrongKeysHtml = stats.topWrongKeys.length
    ? stats.topWrongKeys.map(function (w) { return '<span class="pill">' + esc(w.key === ' ' ? 'Space' : w.key) + ' × ' + w.count + '</span>'; }).join(' ')
    : 'None — perfect keys!';
  var wrongWordsHtml = stats.topWrongWords.length
    ? stats.topWrongWords.map(function (w) { return '<span class="pill">' + esc(w.key) + ' × ' + w.count + '</span>'; }).join(' ')
    : 'None!';
  var statusHtml;
  if (!gate.counted) {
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
  $('resultBody').innerHTML =
    statusHtml +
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
  if (s.kind === 'book') renderBookPages(s.bookId);
  else if (s.kind === 'story') go('stories');
  else if (s.kind === 'lesson' || s.kind === 'paragraph' || s.kind === 'drill') go('lessons');
  else go('dashboard');
});
$('btnResultRetry').addEventListener('click', function () {
  $('resultModal').classList.add('hidden');
  if (!lastResult) return;
  var s = lastResult.session;
  startTyping({ kind: s.kind, id: s.id, storyId: s.storyId, chapter: s.chapter, bookId: s.bookId, page: s.page, title: s.title, target: s.target, savedTyped: '', timeLimit: s.timeLimit });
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
    var sig = it.rule + '|' + it.text + '|' + it.start;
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
    clearTimeout(fwTimer); fwTimer = setTimeout(runGrammar, 250);
  });
  renderFwHistory();
  runGrammar();
}
function runGrammar() {
  var ta = $('fwText'); if (!ta) return;
  fwIssues = GrammarCoach.check(ta.value);
  recordFwIssues();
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
    runGrammar();
  });
}

/* ---------------- speed test (both tracks, v1.2) ---------------- */
function renderSpeedTest() {
  var isUr = track === 'ur';
  view('<h1>' + (isUr ? 'Urdu' : 'English') + ' Speed Test</h1><p class="sub">Choose a time, then type the text as fast and as correctly as you can. The test ends when the time is up, and the result is saved in your Statistics.</p>' +
    '<div class="card"><div class="rowflex"><label>Test length: <select class="sel" id="stMinutes"><option value="60">1 minute</option><option value="120">2 minutes</option><option value="300">5 minutes</option></select></label>' +
    '<button class="btn gradient" id="btnStartTest">Start Test</button></div>' +
    '<p class="small-note">The text repeats so you never run out of words.</p></div>');
  $('btnStartTest').addEventListener('click', function () {
    var secs = parseInt($('stMinutes').value, 10);
    var base = isUr ? ContentData.UR_PARAGRAPHS[2].text
      : ContentData.EN_PARAGRAPHS.map(function (p) { return p.text; }).join(' ');
    // Repeat enough text for the whole test at a fast typing speed.
    var target = base;
    while (target.length < secs * 25) target += ' ' + base;
    startTyping({ kind: 'speedtest', id: 'speedtest', title: (isUr ? 'Urdu' : 'English') + ' Speed Test — ' + (secs / 60) + ' min', target: target, savedTyped: '', timeLimit: secs });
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
    '<p class="sub">The number keys type <strong>Urdu digits</strong>. Shift + a number key gives the usual symbol (! @ # $ % ^ &amp; * ( )) — exactly like a normal keyboard. English digits inside an imported Urdu book are shown as Urdu digits, so every page can be finished.</p>' +
    '<table class="chart"><tr><th>Key</th><th>Urdu digit</th></tr>' + digitRows + '</table>' +
    '<h2>Books with zabar / zer / pesh (diacritics)</h2>' +
    '<p class="sub">Urdu books for children and religious books often print small marks (zabar َ, zer ِ, pesh ُ, shadda ّ) above the letters. Those marks have no key on the phonetic keyboard, so NUMI TYPE removes them from book text when you import it — the words stay the same and every page can be typed to the end.</p>' +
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
  var booksDone = books[t].filter(function (b) { return bookPercent(b) === 100; }).length;
  var badges = [];
  if (ss.length) badges.push('First Session');
  if (st.best >= 40) badges.push('40+ WPM');
  if (ss.some(function (s) { return s.accuracy >= 98; })) badges.push('98% Accuracy Session');
  if (booksDone) badges.push('First Book Finished');
  if (lessonsDone >= 5) badges.push('5 Lessons Passed');
  if (st.streak >= 7) badges.push('7-Day Streak');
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

/* ---------------- help / how to use (v1.2) ---------------- */
function renderHelp() {
  view('<h1>Help — How to Use NUMI TYPE</h1>' +
    '<p class="sub">Everything in simple words. NUMI TYPE works 100% offline — no internet is needed.</p>' +

    '<h2>1. Getting started</h2><div class="card">' +
    '<p>On the <strong>Home</strong> screen, choose a track: <strong>English Typing</strong> or <strong>Urdu Typing (Phonetic)</strong>. The two tracks are fully separate — separate lessons, books, progress and statistics.</p>' +
    '<p><strong>WPM</strong> means "words per minute" — how fast you type. <strong>Accuracy</strong> means how much of your typing was correct, as a percentage.</p></div>' +

    '<h2>2. The typing screen</h2><div class="card">' +
    '<p>The screen has <strong>two parts</strong>: the top panel shows the text to type (letters turn <span style="color:var(--green)">green</span> when correct and <span style="color:var(--red)">red</span> when wrong), and the bottom panel shows your own typing. The bar on top shows your WPM, accuracy, errors, time and progress — live.</p>' +
    '<p>Just click on the screen and start typing. Your position <strong>saves automatically on every keystroke</strong> — close the app and continue tomorrow from the same letter.</p>' +
    '<p><strong>Counting and passing:</strong> a session only <em>counts</em> when you type at least <strong>95%</strong> of the text. It <em>passes</em> (best score saved, next lesson unlocked) at <strong>90% accuracy</strong> or more. Pressing <strong>Finish Now</strong> early gives you a practice report — it does not count and does not pass.</p>' +
    '<p>The coloured keyboard under the text shows <strong>which finger</strong> presses each key, and the next key you need glows cyan.</p></div>' +

    '<h2>3. Lessons and Stories</h2><div class="card">' +
    '<p>Lessons open one by one: pass a lesson (type 95%+ of it with 90%+ accuracy) to unlock the next. Stories are typed chapter by chapter the same way. Practice paragraphs and auto-created <strong>weak-key drills</strong> (from the Result Report) have no locks.</p></div>' +

    '<h2>4. Book Mode — type whole books</h2><div class="card">' +
    '<p>1. Open <strong>Book Library</strong> and give your book a title.<br>' +
    '2. Choose a book file (<strong>.txt, .pdf or .docx</strong>, up to 20 MB), or paste a huge text.<br>' +
    '3. The app splits the book into pages of about 200 words. Open the book and type page by page — every page position is saved, and the library shows your % complete.</p>' +
    '<p>Characters that cannot be typed (curly quotes from PDFs, Urdu diacritics like zabar/zer/pesh) are cleaned automatically when a book is added, so <strong>every page can always be finished</strong>.</p></div>' +

    '<h2>5. Urdu Typing (Phonetic)</h2><div class="card">' +
    '<p>Type on your normal English keyboard and Urdu letters appear: press <strong>s l a m</strong> and you get <span class="urdu-text">سلام</span>. Hold <strong>Shift</strong> for the second letter on each key. The full map is on the <strong>Phonetic Chart</strong> screen. Number keys type <strong>Urdu digits</strong> (۵ ۴ ۳ ۲ ۱). Urdu has its own lessons (including ، ؟ punctuation and Urdu digits), stories, Book Mode and speed tests.</p>' +
    '<p><strong>Note:</strong> if Urdu letters suddenly look wrong, check <strong>Caps Lock</strong> — in Urdu mode Caps Lock changes every letter to its Shift form. The app shows a warning when Caps Lock is on.</p></div>' +

    '<h2>6. Free Write and the Grammar Coach (English)</h2><div class="card">' +
    '<p>In <strong>Free Write</strong> you write your own English. The coach underlines nothing in your text but lists every issue on the right: click an issue to see a simple explanation and a one-click <strong>Fix</strong>. Your Grammar Score and the <strong>rules you break most often</strong> are remembered and shown there and in Statistics.</p></div>' +

    '<h2>7. Speed Tests</h2><div class="card">' +
    '<p>Both tracks have <strong>1, 2 and 5 minute</strong> timed tests (sidebar → Speed Test). Type as much as you can before the time ends; the result is saved in Statistics.</p></div>' +

    '<h2>8. Sounds</h2><div class="card">' +
    '<p>The app can play a soft keyboard <strong>click</strong> for each correct key, a gentle <strong>error sound</strong> for a wrong key, and a small chime when a session is counted. Turn them on or off and set the volume in <strong>Settings</strong>.</p></div>' +

    '<h2>9. Your data — where it lives, backup, new PC</h2><div class="card">' +
    '<p>All progress, books and history are saved in one file on this PC:<br><code>%APPDATA%\\NUMI TYPE\\numitype-data.json</code></p>' +
    '<p>The app also keeps an automatic backup copy (<code>numitype-data.json.bak</code>) and restores it by itself if the main file is ever damaged.</p>' +
    '<p><strong>Moving to a new PC?</strong> In <strong>Settings</strong>, use <strong>Export Progress</strong> to save a copy anywhere (for example a USB stick), then <strong>Import Progress</strong> on the new PC. Reinstalling the app does <strong>not</strong> delete your data. Two people using <strong>different Windows accounts</strong> on the same PC automatically get fully separate progress.</p></div>' +

    '<h2>10. Updates</h2><div class="card">' +
    '<p>When a new version is available, the packaged app can offer it with a small <strong>Download / Later</strong> message (Settings also has a "Check for Updates" button). Nothing is ever downloaded without you asking.</p></div>');
}

/* ---------------- settings ---------------- */
function applySettings() {
  document.body.classList.toggle('light', settings.theme === 'light');
  document.documentElement.style.setProperty('--typing-size', settings.fontSize + 'px');
}
function renderSettings() {
  var hasBridge = typeof window !== 'undefined' && !!window.numiData && !!window.numiData.exportData;
  view('<h1>Settings</h1>' +
    '<div class="card"><label>Your name<br><input class="txtin" id="setName" type="text" value="' + esc(settings.userName) + '" placeholder="Your name"></label>' +
    '<div class="mt rowflex"><label>Theme: <select class="sel" id="setTheme"><option value="dark"' + (settings.theme === 'dark' ? ' selected' : '') + '>Dark (modern cool)</option><option value="light"' + (settings.theme === 'light' ? ' selected' : '') + '>Light</option></select></label>' +
    '<label>Typing font size: <input type="range" id="setFont" min="20" max="36" value="' + settings.fontSize + '"> <span id="fontVal">' + settings.fontSize + 'px</span></label></div>' +
    '<div class="mt rowflex"><label>Daily goal (minutes): <input class="txtin" style="width:90px" id="setGoal" type="number" min="1" max="300" value="' + settings.dailyGoal + '"></label></div>' +
    '<div class="mt"><strong>Sounds</strong><div class="rowflex mt">' +
    '<label><input type="checkbox" id="setKeySounds"' + (settings.keySounds ? ' checked' : '') + '> Keyboard click sounds</label>' +
    '<label><input type="checkbox" id="setErrorSounds"' + (settings.errorSounds ? ' checked' : '') + '> Error sounds</label>' +
    '<label>Volume: <input type="range" id="setVolume" min="0" max="100" value="' + settings.volume + '"> <span id="volVal">' + settings.volume + '%</span></label></div></div>' +
    '<div class="mt"><button class="btn gradient" id="btnSaveSettings">Save Settings</button></div></div>' +
    '<h2>Backup &amp; Restore</h2><div class="card"><div class="rowflex">' +
    '<button class="btn" id="btnExportData"' + (hasBridge ? '' : ' disabled') + '>Export Progress</button>' +
    '<button class="btn" id="btnImportData"' + (hasBridge ? '' : ' disabled') + '>Import Progress</button>' +
    '<span class="small-note" id="backupMsg"></span></div>' +
    '<p class="small-note">Export saves ALL your progress, books and history into one small file — keep it on a USB stick or anywhere safe. Import loads such a file (for example on a new PC) and replaces the current data. Your current data is backed up automatically before an import. The app also keeps its own backup copy (numitype-data.json.bak) next to the data file at all times.</p></div>' +
    '<h2>Updates</h2><div class="card"><div class="rowflex">' +
    '<button class="btn" id="btnCheckUpdate">Check for Updates</button><span class="small-note" id="updateMsg"></span></div>' +
    '<p class="small-note">Updates are checked against the NUMI TYPE GitHub releases. Nothing is downloaded without you asking.</p></div>' +
    '<h2>Reset Progress</h2><div class="card"><div class="rowflex">' +
    '<button class="btn danger" id="btnResetEn">Reset English Track</button>' +
    '<button class="btn danger" id="btnResetUr">Reset Urdu Track</button>' +
    '<button class="btn danger" id="btnResetAll">Reset EVERYTHING</button></div>' +
    '<p class="small-note">Reset deletes saved progress, books and history for that track on this PC. It cannot be undone.</p></div>');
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
    saveSettings(); applySettings(); applySoundSettings(); renderSettings();
  });
  if (hasBridge) {
    $('btnExportData').addEventListener('click', function () {
      window.numiData.exportData().then(function (ok) {
        $('backupMsg').textContent = ok ? 'Progress exported.' : 'Export cancelled.';
      });
    });
    $('btnImportData').addEventListener('click', function () {
      showConfirm('Import progress?', 'Importing replaces ALL current progress, books and history on this PC with the imported file. Your current data is backed up automatically first.', 'Import', function () {
        window.numiData.importData().then(function (res) {
          if (res && res.ok) { $('backupMsg').textContent = 'Progress imported — restarting the app view…'; setTimeout(function () { location.reload(); }, 600); }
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
    } else {
      $('updateMsg').textContent = 'Update checks work in the installed app.';
    }
  });
  function resetTrack(t) {
    progress[t] = { lessons: {}, stories: {}, paragraphs: {} }; sessions[t] = []; books[t] = []; bookState[t] = {};
    saveProgress(); saveSessions(); saveBooks(); saveBookState(); renderSettings();
  }
  $('btnResetEn').addEventListener('click', function () {
    showConfirm('Reset the English track?', 'All English progress, books and history on this PC will be permanently deleted. This cannot be undone.', 'Reset English', function () { resetTrack('en'); });
  });
  $('btnResetUr').addEventListener('click', function () {
    showConfirm('Reset the Urdu track?', 'All Urdu progress, books and history on this PC will be permanently deleted. This cannot be undone.', 'Reset Urdu', function () { resetTrack('ur'); });
  });
  $('btnResetAll').addEventListener('click', function () {
    showConfirm('Reset everything?', 'ALL progress, books and history for both tracks on this PC will be permanently deleted. This cannot be undone.', 'Reset Everything', function () { resetTrack('en'); resetTrack('ur'); });
  });
}

/* ---------------- sounds + updates init (v1.2) ---------------- */
function applySoundSettings() {
  if (typeof window !== 'undefined' && window.NumiSounds) {
    NumiSounds.configure({ keySounds: settings.keySounds, errorSounds: settings.errorSounds, volume: settings.volume / 100 });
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
applySettings();
applySoundSettings();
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
