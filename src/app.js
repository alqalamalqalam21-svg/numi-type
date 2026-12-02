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
  set: function (k, v) { try { _backing.setItem('numitype_' + k, JSON.stringify(v)); } catch (e) { /* storage full: ignore */ } }
};

var settings = Store.get('settings', { theme: 'dark', fontSize: 26, sound: false, dailyGoal: 15, userName: '' });
var track = Store.get('track', null); // 'en' | 'ur'
var progress = Store.get('progress', { en: { lessons: {}, stories: {}, paragraphs: {} }, ur: { lessons: {}, stories: {}, paragraphs: {} } });
var sessions = Store.get('sessions', { en: [], ur: [] });
var books = Store.get('books', { en: [], ur: [] });

function saveAll() {
  Store.set('settings', settings); Store.set('track', track);
  Store.set('progress', progress); Store.set('sessions', sessions); Store.set('books', books);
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
  $('trackBadge').textContent = track ? ('Current track: ' + trackName()) : 'Choose a track';
  $('navChart').classList.toggle('disabled', track !== 'ur');
  $('navSpeedTest').classList.toggle('disabled', track !== 'ur');
  $('navFreeWrite').classList.toggle('disabled', track === 'ur');
  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-nav') === currentScreen);
  });
}
function go(screen) {
  currentScreen = screen;
  if (S && screen !== 'typing') stopTimer();
  refreshNav();
  if (screen === 'home') renderHome();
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
    '<h1>Welcome to NUMI TYPE' + (settings.userName ? ', ' + esc(settings.userName) : '') + ' 👋</h1>' +
    '<p class="sub">Improve your typing speed and accuracy with lessons, full stories and entire books — in English and in Phonetic Urdu. Choose your track:</p>' +
    '<div class="track-cards">' +
      '<div class="card clickable track-card" id="pickEn"><div class="emoji">🇬🇧</div><h2>English Typing</h2>' +
      '<p class="sub">Structured lessons, stories, Book Mode and a Grammar Coach for your own writing.</p>' +
      '<button class="btn gradient">Start English Track →</button></div>' +
      '<div class="card clickable track-card" id="pickUr"><div class="emoji">🇵🇰</div><h2>Urdu Typing — Phonetic</h2>' +
      '<p class="sub urdu-text" dir="rtl" style="text-align:right">انگریزی کی بورڈ سے اردو لکھیں</p>' +
      '<p class="sub">Type on the normal English keyboard and Urdu letters appear. Separate lessons, stories, books and stats.</p>' +
      '<button class="btn gradient">Start Urdu Track →</button></div>' +
    '</div>' +
    '<h2>Why NUMI TYPE is different</h2>' +
    '<div class="grid">' +
      '<div class="card"><div class="big">📕</div><div>Book Mode — type HUGE books page by page, progress always saved.</div></div>' +
      '<div class="card"><div class="big">✍️</div><div>Grammar Coach — learn grammar while you write your own English.</div></div>' +
      '<div class="card"><div class="big">⌨️</div><div>Phonetic Urdu — full Urdu typing without an Urdu keyboard.</div></div>' +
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
  return { count: ss.length, totalSec: totalSec, totalWords: totalWords, best: best, avgAcc: avgAcc, todayMin: Math.round(todaySec / 60) };
}

function renderDashboard() {
  var st = trackStats(track);
  var lessons = lessonsOf();
  var nextLesson = lessons.find(function (l, i) { return lessonUnlocked(i) && !(progress[track].lessons[l.id] && progress[track].lessons[l.id].best >= 90); }) || lessons[0];
  var goalPct = Math.min(100, Math.round((st.todayMin / Math.max(1, settings.dailyGoal)) * 100));
  view(
    '<h1>' + trackName() + ' — Dashboard</h1>' +
    '<p class="sub">Daily goal: ' + settings.dailyGoal + ' minutes &nbsp;•&nbsp; Today: ' + st.todayMin + ' min</p>' +
    '<div class="progress-wrap mb"><div class="progress-fill" style="width:' + goalPct + '%"></div></div>' +
    '<div class="grid">' +
      '<div class="card"><div class="big">' + st.best + '</div><div class="lbl">Best WPM</div></div>' +
      '<div class="card"><div class="big">' + st.avgAcc + '%</div><div class="lbl">Average Accuracy</div></div>' +
      '<div class="card"><div class="big">' + st.totalWords + '</div><div class="lbl">Total Words Typed</div></div>' +
      '<div class="card"><div class="big">' + st.count + '</div><div class="lbl">Practice Sessions</div></div>' +
    '</div>' +
    '<h2>Continue</h2><div class="grid">' +
      '<div class="card clickable" id="contLesson"><h2 style="margin-top:0">📚 Next Lesson</h2><p class="sub">' + esc(nextLesson.title) + '</p><button class="btn gradient">Continue Lesson</button></div>' +
      '<div class="card clickable" id="contStories"><h2 style="margin-top:0">📖 Stories</h2><p class="sub">Type full stories, chapter by chapter.</p><button class="btn">Open Stories</button></div>' +
      '<div class="card clickable" id="contBooks"><h2 style="margin-top:0">📕 Book Library</h2><p class="sub">' + books[track].length + ' book(s) — type huge books page by page.</p><button class="btn">Open Books</button></div>' +
      (track === 'en'
        ? '<div class="card clickable" id="contFw"><h2 style="margin-top:0">✍️ Free Write</h2><p class="sub">Write your own English with the Grammar Coach.</p><button class="btn">Start Writing</button></div>'
        : '<div class="card clickable" id="contTest"><h2 style="margin-top:0">⏱️ Speed Test</h2><p class="sub">1 / 2 / 5 minute Urdu typing tests.</p><button class="btn">Start Test</button></div>') +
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
function renderLessons() {
  var lessons = lessonsOf();
  var cards = lessons.map(function (l, i) {
    var p = progress[track].lessons[l.id];
    var unlocked = lessonUnlocked(i);
    return '<div class="card ' + (unlocked ? 'clickable' : 'locked') + '" data-lesson="' + l.id + '">' +
      '<h2 style="margin-top:0;font-size:17px">' + (unlocked ? '' : '🔒 ') + esc(l.title) + '</h2>' +
      (p && p.best ? '<span class="pill done">Best accuracy: ' + p.best + '%</span>' : '<span class="pill">' + (unlocked ? 'Not started' : 'Score 90%+ on the previous lesson to unlock') + '</span>') +
      (p && p.typed ? ' <span class="pill">In progress — saved</span>' : '') + '</div>';
  }).join('');
  var paras = paragraphsOf().map(function (p) {
    return '<div class="card clickable" data-para="' + p.id + '"><h2 style="margin-top:0;font-size:17px">' + esc(p.title) + '</h2><span class="pill">Practice paragraph</span></div>';
  }).join('');
  view('<h1>Lessons — ' + trackName() + '</h1><p class="sub">Pass a lesson with 90%+ accuracy to unlock the next one. Your position is auto-saved.</p>' +
    '<div class="grid">' + cards + '</div><h2>Practice Paragraphs</h2><div class="grid">' + paras + '</div>');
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
      return '<div class="card ' + (unlocked ? 'clickable' : 'locked') + '" data-story="' + s.id + '" data-ch="' + i + '">' +
        '<strong>' + (unlocked ? '' : '🔒 ') + esc(c.title) + '</strong><br>' +
        (cp && cp.done ? '<span class="pill done">Completed — best ' + cp.best + '%</span>' : cp && cp.typed ? '<span class="pill">In progress — saved</span>' : '<span class="pill">' + (unlocked ? 'Not started' : 'Finish the previous chapter') + '</span>') + '</div>';
    }).join('');
    return '<h2>' + esc(s.title) + '</h2><div class="grid">' + chs + '</div>';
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
  var done = Object.keys(b.donePages || {}).length;
  return Math.round((done / b.pages.length) * 100);
}
function renderBooks() {
  var list = books[track].map(function (b) {
    return '<div class="card"><h2 style="margin-top:0;font-size:18px">📕 ' + esc(b.title) + '</h2>' +
      '<p class="sub">' + b.pages.length + ' pages • ' + bookPercent(b) + '% complete • current page ' + ((b.currentPage || 0) + 1) + '</p>' +
      '<div class="progress-wrap mb"><div class="progress-fill" style="width:' + bookPercent(b) + '%"></div></div>' +
      '<div class="rowflex"><button class="btn gradient small" data-open-book="' + b.id + '">Open Book</button>' +
      '<button class="btn small danger" data-del-book="' + b.id + '">Delete</button></div></div>';
  }).join('');
  var canPick = typeof window !== 'undefined' && !!window.numiFiles;
  view('<h1>Book Library — ' + trackName() + '</h1>' +
    '<p class="sub">Import a huge text or book (.txt, .pdf or .docx) and type it page by page (about 200 words per page). Only the current page is loaded, so even a 1,000-page book stays fast. Every page position is saved.</p>' +
    '<div class="grid">' + (list || '<div class="card">No books yet. Add your first book below.</div>') + '</div>' +
    '<h2>Add a Book</h2><div class="card">' +
    '<label>Book title<br><input class="txtin" id="bookTitle" type="text" placeholder="e.g. My Novel"></label>' +
    (canPick ? '<p class="small-note">Option 1 — choose a book file (.txt, .pdf or .docx). PDF and Word files are read by the app itself:</p><button class="btn gradient" id="btnPickFile">📂 Choose Book File…</button>' : '') +
    '<p class="small-note">Option ' + (canPick ? '2' : '1') + ' — choose a .txt file:</p><input type="file" id="bookFile" accept=".txt,text/plain">' +
    '<p class="small-note">Option ' + (canPick ? '3' : '2') + ' — or paste a huge text here:</p><textarea class="paste" id="bookPaste" placeholder="Paste the full text of the book here…"></textarea>' +
    '<div class="mt"><button class="btn gradient" id="btnAddBook">Add Book</button> <span class="small-note" id="bookMsg"></span></div></div>');
  document.querySelectorAll('[data-open-book]').forEach(function (el) {
    el.addEventListener('click', function () { renderBookPages(el.getAttribute('data-open-book')); });
  });
  document.querySelectorAll('[data-del-book]').forEach(function (el) {
    el.addEventListener('click', function () {
      books[track] = books[track].filter(function (b) { return b.id !== el.getAttribute('data-del-book'); });
      saveAll(); renderBooks();
    });
  });
  function addBookWithText(text, suggestedTitle) {
    // Normalise like the main-process extractor does (excess blank lines out).
    text = String(text || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    text = track === 'ur' ? PhoneticUrdu.normalize(text) : text;
    var title = $('bookTitle').value.trim() || suggestedTitle || 'Untitled Book';
    var pages = TypingEngine.splitIntoPages(text, 200);
    if (!pages.length) { $('bookMsg').textContent = 'No text found — paste text or choose a file first.'; return; }
    books[track].push({ id: 'book' + Date.now(), title: title, pages: pages, pageTyped: {}, donePages: {}, currentPage: 0 });
    saveAll(); renderBooks();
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
  var btns = b.pages.map(function (p, i) {
    var done = b.donePages && b.donePages[i];
    var partial = b.pageTyped && b.pageTyped[i];
    return '<button class="btn small" data-page="' + i + '">Page ' + (i + 1) + (done ? ' ✅' : partial ? ' ✏️' : '') + '</button>';
  }).join(' ');
  view('<h1>📕 ' + esc(b.title) + '</h1><p class="sub">' + b.pages.length + ' pages • ' + bookPercent(b) + '% complete. ✅ = typed, ✏️ = in progress (saved).</p>' +
    '<div class="progress-wrap mb"><div class="progress-fill" style="width:' + bookPercent(b) + '%"></div></div>' +
    '<div class="rowflex">' + btns + '</div>' +
    '<div class="mt"><button class="btn" id="btnBackBooks">← Back to Library</button> ' +
    '<button class="btn gradient" id="btnContinueBook">Continue at Page ' + ((b.currentPage || 0) + 1) + '</button></div>');
  document.querySelectorAll('[data-page]').forEach(function (el) {
    el.addEventListener('click', function () { startBookPage(bookId, parseInt(el.getAttribute('data-page'), 10)); });
  });
  $('btnBackBooks').addEventListener('click', renderBooks);
  $('btnContinueBook').addEventListener('click', function () { startBookPage(bookId, b.currentPage || 0); });
}
function startBookPage(bookId, pageIdx) {
  var b = books[track].filter(function (x) { return x.id === bookId; })[0];
  if (!b) return;
  b.currentPage = pageIdx; saveAll();
  startTyping({ kind: 'book', id: bookId + ':' + pageIdx, bookId: bookId, page: pageIdx, title: b.title + ' — Page ' + (pageIdx + 1) + ' of ' + b.pages.length, target: b.pages[pageIdx], savedTyped: (b.pageTyped && b.pageTyped[pageIdx]) || '' });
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
  var target = track === 'ur' ? PhoneticUrdu.normalize(opts.target) : opts.target;
  S = {
    track: track, kind: opts.kind, id: opts.id, title: opts.title,
    storyId: opts.storyId, chapter: opts.chapter, bookId: opts.bookId, page: opts.page,
    target: target, units: segmentTyped(opts.savedTyped || ''),
    startedAt: null, elapsedBase: 0, paused: false, finished: false,
    timeLimit: opts.timeLimit || 0, lastKey: null
  };
  currentScreen = 'typing'; refreshNav();
  var rtl = track === 'ur';
  view(
    '<h1 style="font-size:23px">' + esc(S.title) + '</h1>' +
    '<div class="livebar">' +
      '<div class="stat-chip"><div class="v" id="tWpm">0</div><div class="k">WPM</div></div>' +
      '<div class="stat-chip"><div class="v" id="tAcc">100%</div><div class="k">Accuracy</div></div>' +
      '<div class="stat-chip"><div class="v" id="tErr">0</div><div class="k">Errors</div></div>' +
      '<div class="stat-chip"><div class="v" id="tTime">0:00</div><div class="k">Time</div></div>' +
      '<div class="stat-chip"><div class="v" id="tProg">0%</div><div class="k">Progress</div></div>' +
      (S.timeLimit ? '<div class="stat-chip"><div class="v" id="tLeft">' + S.timeLimit + 's</div><div class="k">Time Left</div></div>' : '') +
    '</div>' +
    '<div class="progress-wrap mb"><div class="progress-fill" id="tBar" style="width:0%"></div></div>' +
    '<div class="panel"><div class="panel-title">📖 Text to type</div><div class="type-text ' + (rtl ? 'urdu-text' : '') + '" id="refText" ' + (rtl ? 'dir="rtl"' : '') + '></div></div>' +
    '<div class="panel typed-panel"><div class="panel-title">⌨️ Your typing — click here and start typing</div><div class="type-text ' + (rtl ? 'urdu-text' : '') + '" id="typedText" ' + (rtl ? 'dir="rtl"' : '') + '></div></div>' +
    '<div class="rowflex mb"><button class="btn" id="btnPause">⏸ Pause</button><button class="btn" id="btnRestart">↻ Restart</button><button class="btn gradient" id="btnFinish">✔ Finish Now</button><span class="small-note">Your position saves automatically on every keystroke.</span></div>' +
    '<div class="kb" id="kbWrap"></div>'
  );
  renderKb();
  renderTyping();
  $('btnPause').addEventListener('click', togglePause);
  $('btnRestart').addEventListener('click', function () {
    S.units = []; S.elapsedBase = 0; S.startedAt = null; S.paused = false; $('btnPause').textContent = '⏸ Pause';
    persistTyped(); renderTyping();
  });
  $('btnFinish').addEventListener('click', function () { finishTyping(); });
  document.querySelectorAll('.panel').forEach(function (p) { p.addEventListener('click', focusCapture); });
  focusCapture();
}
function focusCapture() { var c = $('capture'); if (c) { c.focus({ preventScroll: true }); } }
function typedStr() { return S ? S.units.join('') : ''; }
function elapsedSec() {
  if (!S) return 0;
  var run = S.startedAt ? (Date.now() - S.startedAt) / 1000 : 0;
  return S.elapsedBase + run;
}
function stopTimer() { if (S) { S.elapsedBase = elapsedSec(); S.startedAt = null; } }
function togglePause() {
  if (!S || S.finished) return;
  if (S.paused) { S.paused = false; S.startedAt = Date.now(); $('btnPause').textContent = '⏸ Pause'; focusCapture(); }
  else { stopTimer(); S.paused = true; $('btnPause').textContent = '▶ Resume'; }
}
setInterval(function () {
  if (!S || S.finished || S.paused || currentScreen !== 'typing') return;
  if (S.startedAt) {
    updateLiveBar();
    if (S.timeLimit && elapsedSec() >= S.timeLimit) finishTyping();
  }
}, 250);

function renderTyping() {
  if (!S) return;
  var typed = typedStr(), target = S.target;
  var refHtml = '', typedHtml = '';
  for (var i = 0; i < target.length; i++) {
    var cls = 'todo';
    if (i < typed.length) cls = typed[i] === target[i] ? 'ok' : 'bad';
    else if (i === typed.length) cls = 'cur';
    refHtml += '<span class="ch ' + cls + '">' + esc(target[i]) + '</span>';
    if (i < typed.length) typedHtml += '<span class="ch ' + (typed[i] === target[i] ? 'ok' : 'bad') + '">' + esc(typed[i]) + '</span>';
  }
  if (typed.length >= target.length) typedHtml += '';
  else typedHtml += '<span class="ch cur blink">▌</span>';
  var r = $('refText'), t = $('typedText');
  if (r) r.innerHTML = refHtml;
  if (t) t.innerHTML = typedHtml || '<span class="small-note">Start typing…</span>';
  updateLiveBar();
  updateKb();
}
function updateLiveBar() {
  if (!S) return;
  var st = TypingEngine.computeStats(S.target, typedStr(), Math.max(1, elapsedSec()));
  if ($('tWpm')) { $('tWpm').textContent = st.wpm; $('tAcc').textContent = st.accuracy + '%'; $('tErr').textContent = st.errors; $('tProg').textContent = Math.floor(st.progress) + '%'; $('tBar').style.width = st.progress + '%'; }
  var s = Math.floor(elapsedSec());
  if ($('tTime')) $('tTime').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  if ($('tLeft')) $('tLeft').textContent = Math.max(0, Math.ceil(S.timeLimit - elapsedSec())) + 's';
}
function beep() {
  if (!settings.sound) return;
  try {
    var ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 180; g.gain.value = 0.06; o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.07);
  } catch (e) { /* no audio */ }
}

document.addEventListener('keydown', function (e) {
  if (!S || S.finished || S.paused || currentScreen !== 'typing') return;
  if (!$('resultModal').classList.contains('hidden')) return;
  var tag = (e.target && e.target.tagName) || '';
  if ((tag === 'INPUT' && e.target.id !== 'capture') || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Backspace') {
    e.preventDefault();
    if (S.units.length) { S.units.pop(); persistTyped(); renderTyping(); }
    return;
  }
  if (e.key.length !== 1) return; // Shift, CapsLock, arrows… do nothing
  e.preventDefault();
  if (!S.startedAt) S.startedAt = Date.now();
  var unit;
  if (S.track === 'ur') {
    unit = PhoneticUrdu.convert(e.key);
    if (unit === null) unit = /^[0-9]$/.test(e.key) ? e.key : null;
    if (unit === null) return;
  } else unit = e.key;
  var pos = typedStr().length;
  if (pos + unit.length > S.target.length) return;
  S.units.push(unit);
  S.lastKey = e.key;
  if (S.target.substr(pos, unit.length) !== unit) beep();
  persistTyped();
  renderTyping();
  if (typedStr().length >= S.target.length) finishTyping();
});

function persistTyped() {
  if (!S) return;
  var typed = typedStr();
  if (S.kind === 'lesson') { var l = progress[S.track].lessons[S.id] || {}; l.typed = typed; progress[S.track].lessons[S.id] = l; }
  else if (S.kind === 'paragraph') { var p = progress[S.track].paragraphs[S.id] || {}; p.typed = typed; progress[S.track].paragraphs[S.id] = p; }
  else if (S.kind === 'story') {
    var sp = progress[S.track].stories[S.storyId] || { chapters: {} };
    sp.chapters = sp.chapters || {}; sp.chapters[S.chapter] = sp.chapters[S.chapter] || {}; sp.chapters[S.chapter].typed = typed;
    progress[S.track].stories[S.storyId] = sp;
  } else if (S.kind === 'book') {
    var b = books[S.track].filter(function (x) { return x.id === S.bookId; })[0];
    if (b) { b.pageTyped = b.pageTyped || {}; b.pageTyped[S.page] = typed; }
  }
  saveAll();
}

/* ---------------- on-screen keyboards ---------------- */
var KB_ROWS_EN = ['qwertyuiop', 'asdfghjkl;', 'zxcvbnm,.'];
function renderKb() {
  var wrap = $('kbWrap'); if (!wrap) return;
  if (track === 'ur') {
    wrap.innerHTML = KB_ROWS_EN.slice(0, 3).map(function (row) {
      return '<div class="kb-row">' + row.split('').map(function (k) {
        var u = PhoneticUrdu.convert(k) || k;
        return '<div class="key" data-key="' + esc(k) + '">' + esc(k) + '<span class="u">' + esc(u) + '</span></div>';
      }).join('') + '</div>';
    }).join('') + '<p class="small-note" style="text-align:center">Phonetic keyboard — hold Shift for the second letter on each key (see Phonetic Chart). Next needed key glows cyan.</p>';
  } else {
    wrap.innerHTML = KB_ROWS_EN.map(function (row) {
      return '<div class="kb-row">' + row.split('').map(function (k) {
        return '<div class="key" data-key="' + esc(k) + '">' + esc(k.toUpperCase()) + '</div>';
      }).join('') + '</div>';
    }).join('');
  }
}
function updateKb() {
  var wrap = $('kbWrap'); if (!wrap || !S) return;
  var nextChar = S.target[typedStr().length];
  var nextKey = null;
  if (nextChar) nextKey = S.track === 'ur' ? PhoneticUrdu.keyForChar(nextChar) : nextChar.toLowerCase();
  wrap.querySelectorAll('.key').forEach(function (el) {
    var k = el.getAttribute('data-key');
    el.classList.toggle('next', !!nextKey && k === nextKey);
    el.classList.toggle('active', !!S.lastKey && k === S.lastKey.toLowerCase());
  });
}

/* ---------------- finish + result report ---------------- */
function finishTyping() {
  if (!S || S.finished) return;
  stopTimer(); S.finished = true;
  var stats = TypingEngine.computeStats(S.target, typedStr(), Math.max(1, elapsedSec()));
  lastResult = { session: S, stats: stats };
  sessions[S.track].push({ date: Date.now(), kind: S.kind, title: S.title, wpm: stats.wpm, accuracy: stats.accuracy, errors: stats.errors, seconds: stats.seconds, correctChars: stats.correctChars, wrongKeys: stats.wrongKeys });
  // progress bookkeeping
  if (S.kind === 'lesson') {
    var l = progress[S.track].lessons[S.id] || {};
    l.best = Math.max(l.best || 0, stats.accuracy); if (typedStr().length >= S.target.length) l.typed = ''; progress[S.track].lessons[S.id] = l;
  } else if (S.kind === 'story') {
    var sp = progress[S.track].stories[S.storyId] || { chapters: {} }; sp.chapters = sp.chapters || {};
    var cp = sp.chapters[S.chapter] || {};
    if (typedStr().length >= S.target.length) { cp.done = true; cp.typed = ''; }
    cp.best = Math.max(cp.best || 0, stats.accuracy); sp.chapters[S.chapter] = cp; progress[S.track].stories[S.storyId] = sp;
  } else if (S.kind === 'book') {
    var b = books[S.track].filter(function (x) { return x.id === S.bookId; })[0];
    if (b && typedStr().length >= S.target.length) { b.donePages = b.donePages || {}; b.donePages[S.page] = true; b.pageTyped[S.page] = ''; if (S.page + 1 < b.pages.length) b.currentPage = S.page + 1; }
  }
  saveAll();
  showResult(stats);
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
function showResult(stats) {
  var wrongKeysHtml = stats.topWrongKeys.length
    ? stats.topWrongKeys.map(function (w) { return '<span class="pill">' + esc(w.key === ' ' ? 'Space' : w.key) + ' × ' + w.count + '</span>'; }).join(' ')
    : 'None — perfect keys!';
  var wrongWordsHtml = stats.topWrongWords.length
    ? stats.topWrongWords.map(function (w) { return '<span class="pill">' + esc(w.key) + ' × ' + w.count + '</span>'; }).join(' ')
    : 'None!';
  $('resultBody').innerHTML =
    '<div class="result-grid">' +
      '<div class="card"><div class="big">' + stats.wpm + '</div><div class="lbl">WPM</div></div>' +
      '<div class="card"><div class="big">' + stats.accuracy + '%</div><div class="lbl">Accuracy</div></div>' +
      '<div class="card"><div class="big">' + stats.errors + '</div><div class="lbl">Errors</div></div>' +
      '<div class="card"><div class="big">' + stats.seconds + 's</div><div class="lbl">Time</div></div>' +
    '</div>' +
    '<p><strong>Top wrong keys:</strong> ' + wrongKeysHtml + '</p>' +
    '<p><strong>Top wrong words:</strong> ' + wrongWordsHtml + '</p>' +
    '<p class="small-note">Best correct streak: ' + stats.bestStreak + ' characters. Keyboard heatmap (yellow → red = more mistakes):</p>' +
    buildHeatmap(stats.wrongKeys, S.track);
  $('resultModal').classList.remove('hidden');
}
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
function renderFreeWrite() {
  if (track === 'ur') { view('<h1>Free Write</h1><p class="sub">Free Write with the Grammar Coach is part of the English track. Switch to English Typing from Home.</p>'); return; }
  view('<h1>Free Write — Grammar Coach ✍️</h1>' +
    '<p class="sub">Write your own English. The coach checks spelling and grammar live, explains every mistake in simple words, and fixes it with one click.</p>' +
    '<div class="fw-wrap"><div>' +
    '<textarea class="fw" id="fwText" placeholder="Start writing here… e.g. i goes to school every day. my freind is very kind."></textarea>' +
    '<p class="small-note">Your text is saved on this PC automatically.</p></div>' +
    '<div><div class="card" style="text-align:center"><div class="score-ring" id="fwScore">100</div><div class="lbl">Grammar Score</div>' +
    '<div class="lbl" id="fwCount">0 issues</div></div>' +
    '<h2>Issues</h2><div id="fwIssues"><p class="small-note">No issues yet. Start writing!</p></div><div id="fwDetail"></div></div></div>');
  var ta = $('fwText');
  ta.value = Store.get('freewrite_text', '');
  ta.addEventListener('input', function () {
    Store.set('freewrite_text', ta.value);
    clearTimeout(fwTimer); fwTimer = setTimeout(runGrammar, 250);
  });
  runGrammar();
}
function runGrammar() {
  var ta = $('fwText'); if (!ta) return;
  fwIssues = GrammarCoach.check(ta.value);
  fwSelected = -1;
  $('fwScore').textContent = GrammarCoach.score(ta.value, fwIssues);
  $('fwCount').textContent = fwIssues.length + (fwIssues.length === 1 ? ' issue' : ' issues');
  $('fwDetail').innerHTML = '';
  $('fwIssues').innerHTML = fwIssues.length ? fwIssues.map(function (it, i) {
    return '<div class="issue" data-issue="' + i + '"><span class="tag">' + esc(it.type) + '</span><br>' + esc(it.message) + '<div class="fixline">Fix: "' + esc(it.text) + '" → "' + esc(it.fix) + '"</div></div>';
  }).join('') : '<p class="small-note">✅ No issues found. Well done!</p>';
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
    '<button class="btn gradient small" id="btnFix">✔ Fix it: "' + esc(it.text) + '" → "' + esc(it.fix) + '"</button></div>';
  $('btnFix').addEventListener('click', function () {
    ta.value = GrammarCoach.applyFix(ta.value, it);
    Store.set('freewrite_text', ta.value);
    runGrammar();
  });
}

/* ---------------- speed test (Urdu) ---------------- */
function renderSpeedTest() {
  view('<h1>Urdu Speed Test ⏱️</h1><p class="sub">Choose a time, then type the paragraph as fast and as correctly as you can. The test ends when the time is up.</p>' +
    '<div class="card"><div class="rowflex"><label>Test length: <select class="sel" id="stMinutes"><option value="60">1 minute</option><option value="120">2 minutes</option><option value="300">5 minutes</option></select></label>' +
    '<button class="btn gradient" id="btnStartTest">Start Test</button></div>' +
    '<p class="small-note">The paragraph repeats so you never run out of text.</p></div>');
  $('btnStartTest').addEventListener('click', function () {
    var secs = parseInt($('stMinutes').value, 10);
    var base = ContentData.UR_PARAGRAPHS[2].text;
    startTyping({ kind: 'speedtest', id: 'speedtest', title: 'Urdu Speed Test — ' + (secs / 60) + ' min', target: base + ' ' + base + ' ' + base, savedTyped: '', timeLimit: secs });
  });
}

/* ---------------- phonetic chart ---------------- */
function renderChart() {
  var rows = 'abcdefghijklmnopqrstuvwxyz'.split('').map(function (k) {
    var lo = PhoneticUrdu.convert(k), hi = PhoneticUrdu.convert(k.toUpperCase());
    return '<tr><td><strong>' + k + '</strong></td><td class="u">' + esc(lo) + '</td><td><strong>Shift + ' + k + '</strong></td><td class="u">' + esc(hi) + '</td></tr>';
  }).join('');
  view('<h1>Phonetic Urdu Chart ⌨️</h1>' +
    '<p class="sub">Type on the normal English keyboard — these Urdu letters appear. This chart is the exact map the app uses.</p>' +
    '<table class="chart"><tr><th>Key</th><th>Urdu</th><th>Shift + Key</th><th>Urdu</th></tr>' + rows + '</table>' +
    '<h2>Extra keys</h2><table class="chart">' +
    '<tr><td><strong>`</strong></td><td class="u">ض</td><td><strong>~ (Shift + `)</strong></td><td class="u">ژ</td></tr>' +
    '<tr><td><strong>;</strong></td><td class="u">ھ</td><td><strong>, . ?</strong> in Urdu mode</td><td class="u">، ۔ ؟</td></tr></table>' +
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
  if (ss.length) badges.push('🏅 First Session');
  if (st.best >= 40) badges.push('🚀 40+ WPM');
  if (ss.some(function (s) { return s.accuracy >= 98; })) badges.push('🎯 98% Accuracy Session');
  if (booksDone) badges.push('📕 First Book Finished');
  if (lessonsDone >= 5) badges.push('📚 5 Lessons Passed');
  view('<h1>Statistics — ' + trackName() + '</h1><p class="sub">All numbers below belong to this track only.</p>' +
    '<div class="grid">' +
    '<div class="card"><div class="big">' + ss.length + '</div><div class="lbl">Sessions</div></div>' +
    '<div class="card"><div class="big">' + st.totalWords + '</div><div class="lbl">Total Words Typed</div></div>' +
    '<div class="card"><div class="big">' + Math.round(st.totalSec / 60) + ' min</div><div class="lbl">Total Practice Time</div></div>' +
    '<div class="card"><div class="big">' + st.best + '</div><div class="lbl">Best WPM</div></div>' +
    '<div class="card"><div class="big">' + st.avgAcc + '%</div><div class="lbl">Average Accuracy</div></div>' +
    '<div class="card"><div class="big">' + lessonsDone + ' / ' + lessonsOf().length + '</div><div class="lbl">Lessons Passed (90%+)</div></div>' +
    '</div>' +
    '<h2>Recent Sessions — WPM &amp; Accuracy</h2>' + (bars || '<p class="small-note">No sessions yet. Finish a lesson to see your graph.</p>') +
    '<h2>Weakest Keys (all time)</h2><p>' + (weakList.length ? weakList.map(function (w) { return '<span class="pill">' + esc(w.key === ' ' ? 'Space' : w.key) + ' × ' + w.count + '</span>'; }).join(' ') : 'No mistakes recorded yet.') + '</p>' +
    '<h2>Achievements</h2><p>' + (badges.length ? badges.map(function (b) { return '<span class="pill done">' + b + '</span>'; }).join(' ') : 'No badges yet — finish your first session!') + '</p>');
}

/* ---------------- settings ---------------- */
function applySettings() {
  document.body.classList.toggle('light', settings.theme === 'light');
  document.documentElement.style.setProperty('--typing-size', settings.fontSize + 'px');
}
function renderSettings() {
  view('<h1>Settings ⚙️</h1>' +
    '<div class="card"><label>Your name<br><input class="txtin" id="setName" type="text" value="' + esc(settings.userName) + '" placeholder="Your name"></label>' +
    '<div class="mt rowflex"><label>Theme: <select class="sel" id="setTheme"><option value="dark"' + (settings.theme === 'dark' ? ' selected' : '') + '>Dark (modern cool)</option><option value="light"' + (settings.theme === 'light' ? ' selected' : '') + '>Light</option></select></label>' +
    '<label>Typing font size: <input type="range" id="setFont" min="20" max="36" value="' + settings.fontSize + '"> <span id="fontVal">' + settings.fontSize + 'px</span></label></div>' +
    '<div class="mt rowflex"><label>Daily goal (minutes): <input class="txtin" style="width:90px" id="setGoal" type="number" min="1" max="300" value="' + settings.dailyGoal + '"></label>' +
    '<label><input type="checkbox" id="setSound"' + (settings.sound ? ' checked' : '') + '> Error beep sound</label></div>' +
    '<div class="mt"><button class="btn gradient" id="btnSaveSettings">Save Settings</button></div></div>' +
    '<h2>Reset Progress</h2><div class="card"><div class="rowflex">' +
    '<button class="btn danger" id="btnResetEn">Reset English Track</button>' +
    '<button class="btn danger" id="btnResetUr">Reset Urdu Track</button>' +
    '<button class="btn danger" id="btnResetAll">Reset EVERYTHING</button></div>' +
    '<p class="small-note">Reset deletes saved progress, books and history for that track on this PC. It cannot be undone.</p></div>');
  $('setFont').addEventListener('input', function () { $('fontVal').textContent = $('setFont').value + 'px'; });
  $('btnSaveSettings').addEventListener('click', function () {
    settings.userName = $('setName').value.trim();
    settings.theme = $('setTheme').value;
    settings.fontSize = parseInt($('setFont').value, 10);
    settings.dailyGoal = Math.max(1, parseInt($('setGoal').value, 10) || 15);
    settings.sound = $('setSound').checked;
    saveAll(); applySettings(); renderSettings();
  });
  function resetTrack(t) {
    progress[t] = { lessons: {}, stories: {}, paragraphs: {} }; sessions[t] = []; books[t] = [];
    saveAll(); renderSettings();
  }
  $('btnResetEn').addEventListener('click', function () { resetTrack('en'); });
  $('btnResetUr').addEventListener('click', function () { resetTrack('ur'); });
  $('btnResetAll').addEventListener('click', function () { resetTrack('en'); resetTrack('ur'); });
}

/* ---------------- init ---------------- */
applySettings();
refreshNav();
renderHome();
