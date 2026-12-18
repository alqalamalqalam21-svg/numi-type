/*
 * NUMI TYPE — typing maths engine (shared by the app and the node tests).
 *
 * WPM formula (standard):  WPM = (correct characters / 5) / minutes
 * Accuracy:                correct characters / total typed characters * 100
 */
'use strict';

function computeStats(target, typed, seconds, keyLog) {
  target = String(target); typed = String(typed);
  var correct = 0, errors = 0;
  var wrongKeys = {};   // expected char -> count
  var wrongWords = {};  // expected word -> count
  var bestStreak = 0, streak = 0;

  // Split target into words with their start offsets, for wrong-word tracking.
  var wordAt = [];
  var re = /\S+/g, m;
  while ((m = re.exec(target)) !== null) {
    for (var i = m.index; i < m.index + m[0].length; i++) wordAt[i] = m[0];
  }

  for (var j = 0; j < typed.length; j++) {
    if (j < target.length && typed[j] === target[j]) {
      correct++; streak++;
      if (streak > bestStreak) bestStreak = streak;
    } else {
      errors++; streak = 0;
      var exp = j < target.length ? target[j] : '(extra)';
      wrongKeys[exp] = (wrongKeys[exp] || 0) + 1;
      if (wordAt[j]) wrongWords[wordAt[j]] = (wrongWords[wordAt[j]] || 0) + 1;
    }
  }

  var minutes = seconds > 0 ? seconds / 60 : 0;
  var wpm = minutes > 0 ? Math.round((correct / 5) / minutes) : 0;
  var accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 1000) / 10 : 100;
  var keystrokes = typed.length, rawWpm = minutes > 0 ? Math.round((typed.length / 5) / minutes) : 0;
  if (keyLog && keyLog.length) {
    // v4.1 audit: corrected mistakes still count — accuracy/errors/raw
    // come from every keystroke, not only the final text.
    keystrokes = keyLog.length;
    var badKeys = 0;
    keyLog.forEach(function (k) { if (!k.ok) badKeys++; });
    errors = badKeys;
    accuracy = Math.round(((keystrokes - badKeys) / keystrokes) * 1000) / 10;
    rawWpm = minutes > 0 ? Math.round((keystrokes / 5) / minutes) : 0;
  }
  var progress = target.length > 0 ? Math.round((typed.length / target.length) * 1000) / 10 : 0;

  function topN(obj, n) {
    return Object.keys(obj).map(function (k) { return { key: k, count: obj[k] }; })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, n);
  }

  return {
    wpm: wpm,
    accuracy: accuracy,
    errors: errors,
    correctChars: correct,
    typedChars: typed.length,
    seconds: Math.round(seconds),
    progress: progress,
    bestStreak: bestStreak,
    topWrongKeys: topN(wrongKeys, 8),
    topWrongWords: topN(wrongWords, 8),
    wrongKeys: wrongKeys,
    wrongWords: wrongWords,
    keystrokes: keystrokes,
    rawWpm: rawWpm
  };
}

// v4.0.1 red-mark rule (user report): a character/word is marked red
// ONLY while it is currently wrong. Backspace + correct it and the mark
// is gone — no permanent "was once wrong" tint. Pure functions of the
// current target/typed strings, shared by every typing mode and tests.
function charMark(target, typed, i) {
  target = String(target); typed = String(typed);
  if (i >= typed.length) return i === typed.length ? 'cur' : 'todo';
  return typed[i] === target[i] ? 'ok' : 'bad';
}
function wordHasError(target, typed, start, end) {
  target = String(target); typed = String(typed);
  for (var i = start; i < end && i < typed.length; i++) {
    if (typed[i] !== target[i]) return true;
  }
  return false;
}

// Split a long text into pages of roughly `wordsPerPage` words.
// Splits on whitespace; for Urdu the same rule works (words are space separated).
function splitIntoPages(text, wordsPerPage) {
  var words = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  var pages = [];
  for (var i = 0; i < words.length; i += wordsPerPage) {
    pages.push(words.slice(i, i + wordsPerPage).join(' '));
  }
  return pages;
}

/* ------------------------------------------------------------------ */
/* v1.2 — Untypable-character normalisation.                           */
/* Real books (PDF/Word/web) contain "smart" characters that a plain   */
/* keyboard cannot produce. If one survives into a reference text, the */
/* page can NEVER be finished (AUDIT P1-1). normalizeForTyping() maps  */
/* or removes every such character at import time, for both tracks.    */
/* The Urdu branch mirrors PhoneticUrdu.normalize() in phonetic.js —   */
/* the two implementations must agree, and the torture test proves     */
/* that every surviving character is typable.                          */
/* ------------------------------------------------------------------ */

var URDU_DIGITS = '\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9'; // ۰۱۲۳۴۵۶۷۸۹

function normalizeCommon(text) {
  return String(text == null ? '' : text)
    .replace(/\uFEFF/g, '')              // BOM
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")  // ‘ ’ ‚ ‛ -> '
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')  // “ ” „ ‟ -> "
    .replace(/[\u2013\u2014\u2015]/g, '-')        // – — ― -> -
    .replace(/\u2026/g, '...')           // … -> ...
    .replace(/\u00A0/g, ' ')             // non-breaking space -> space
    // PDF ligatures (untypable single glyphs) -> their plain letters
    .replace(/\uFB00/g, 'ff').replace(/\uFB01/g, 'fi').replace(/\uFB02/g, 'fl')
    .replace(/\uFB03/g, 'ffi').replace(/\uFB04/g, 'ffl')
    .replace(/\uFB05/g, 'st').replace(/\uFB06/g, 'st');
}

function normalizeUrduText(text) {
  var out = normalizeCommon(text)
    // Arabic-script variants -> the Urdu code points the phonetic map makes
    .replace(/\u064A/g, '\u06CC') // ي -> ی
    .replace(/\u0643/g, '\u06A9') // ك -> ک
    .replace(/\u0647/g, '\u06C1') // ه -> ہ
    .replace(/\u0629/g, '\u06C1') // ة -> ہ
    // Strip Arabic diacritics (zabar/zer/pesh/tanween/shadda/sukoon,
    // U+064B–U+0652), superscript alef (U+0670) and tatweel (U+0640):
    // they are not on the phonetic keyboard, so a page containing them
    // could never be finished.
    .replace(/[\u0640\u064B-\u0652\u0670]/g, '')
    // Standalone hamza ء (U+0621) has no key; informal Urdu omits it.
    .replace(/\u0621/g, '')
    // Latin punctuation that Urdu mode types differently -> Urdu forms
    .replace(/\./g, '\u06D4')  // . -> ۔ (Urdu full stop is what '.' types)
    .replace(/\?/g, '\u061F')  // ? -> ؟
    .replace(/,/g, '\u060C');  // , -> ،
  // Digits: in Urdu mode the number keys produce Urdu digits, so both
  // ASCII digits and Arabic-Indic digits (U+0660–U+0669) become Urdu digits.
  out = out.replace(/[0-9\u0660-\u0669]/g, function (ch) {
    var d = ch >= '0' && ch <= '9' ? ch.charCodeAt(0) - 48 : ch.charCodeAt(0) - 0x660;
    return URDU_DIGITS[d];
  });
  return out;
}

function normalizeForTyping(text, track) {
  if (track === 'ur') return normalizeUrduText(text);
  return normalizeCommon(text).replace(/[\u00AB\u00BB]/g, '"'); // « » -> " in English
}

/* ------------------------------------------------------------------ */
/* v1.2 — Pass gate (AUDIT P1-2). A session only COUNTS (is recorded   */
/* in Stats/history) when at least 95% of the reference was typed,     */
/* and it only PASSES (best recorded, next item unlocked, chapter /    */
/* page marked done) when it counts AND accuracy is at least 90%.      */
/* "Finish Now" below 95% is practice only.                            */
/* ------------------------------------------------------------------ */
function passGate(typedChars, targetLength, accuracy) {
  var counted = targetLength > 0 && typedChars >= Math.ceil(targetLength * 0.95);
  return { counted: counted, passed: counted && accuracy >= 90 };
}

/* ------------------------------------------------------------------ */
/* v1.2 — Dashboard stats (AUDIT P1-5): day streak, level, weekly.     */
/* ------------------------------------------------------------------ */
function dayKey(ts) {
  var d = new Date(ts);
  return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
}

// Consecutive days with >= 1 session, ending today or yesterday.
function computeStreak(sessionDates, now) {
  var days = {};
  (sessionDates || []).forEach(function (ts) { days[dayKey(ts)] = true; });
  var streak = 0;
  var cursor = new Date(now);
  if (!days[dayKey(cursor.getTime())]) {
    cursor.setDate(cursor.getDate() - 1); // streak may end yesterday
    if (!days[dayKey(cursor.getTime())]) return 0;
  }
  while (days[dayKey(cursor.getTime())]) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// Every 1000 correct words = one level. Level starts at 1.
function levelInfo(totalCorrectWords) {
  var w = Math.max(0, Math.floor(totalCorrectWords || 0));
  var level = Math.floor(w / 1000) + 1;
  var into = w % 1000;
  return { level: level, intoLevel: into, nextAt: 1000, pct: Math.round((into / 1000) * 100) };
}

// Last 7 days (oldest -> newest) with words + minutes practised per day.
function weeklyData(sessions, now) {
  var out = [];
  var labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (var back = 6; back >= 0; back--) {
    var d = new Date(now);
    d.setDate(d.getDate() - back);
    var key = dayKey(d.getTime());
    var words = 0, seconds = 0;
    (sessions || []).forEach(function (s) {
      if (dayKey(s.date) === key) {
        words += Math.round((s.correctChars || 0) / 5);
        seconds += s.seconds || 0;
      }
    });
    out.push({ label: labels[d.getDay()], words: words, minutes: Math.round((seconds / 60) * 10) / 10 });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* v1.2 — Copy-mode grammar notes for the Result Report (AUDIT P2-9):  */
/* capitals and punctuation the user missed vs the reference text.     */
/* ------------------------------------------------------------------ */
function copyModeNotes(target, typed) {
  target = String(target); typed = String(typed);
  var caps = {}, punct = {};
  var n = Math.min(target.length, typed.length);
  for (var i = 0; i < n; i++) {
    var t = target[i];
    if (typed[i] === t) continue;
    if (t >= 'A' && t <= 'Z') caps[t] = (caps[t] || 0) + 1;
    else if ('.,!?;:\'"'.indexOf(t) >= 0) punct[t] = (punct[t] || 0) + 1;
  }
  function toList(obj) {
    return Object.keys(obj).map(function (k) { return { char: k, count: obj[k] }; })
      .sort(function (a, b) { return b.count - a.count; });
  }
  return { capitals: toList(caps), punctuation: toList(punct) };
}

/* ------------------------------------------------------------------ */
/* v3.0 — Endless Mode (the newspaper loop).                           */
/* The loop serves paragraphs from a bank in shuffled order: every    */
/* item appears once before any repeats, and a reshuffle never puts   */
/* the just-finished item first again. The queue state is a plain     */
/* object so the app can keep it across chained typing sessions.      */
/* ------------------------------------------------------------------ */
function shuffleIndices(n, rand) {
  var rnd = typeof rand === 'function' ? rand : Math.random;
  var out = [];
  for (var i = 0; i < n; i++) out.push(i);
  for (var j = out.length - 1; j > 0; j--) {
    var k = Math.floor(rnd() * (j + 1));
    var tmp = out[j]; out[j] = out[k]; out[k] = tmp;
  }
  return out;
}

// state: { order: [indices], pos: number, last: index served (-1 first) }
function nextEndlessIndex(state, count, rand) {
  if (!count || count < 1) return -1;
  if (!state.order || state.pos >= state.order.length) {
    state.order = shuffleIndices(count, rand);
    if (count > 1 && state.order[0] === state.last) {
      var tmp = state.order[0]; state.order[0] = state.order[1]; state.order[1] = tmp;
    }
    state.pos = 0;
  }
  var idx = state.order[state.pos++];
  state.last = idx;
  return idx;
}

/* Aggregate a whole Endless session: many typed segments (one per
 * paragraph) plus ONE combined key log whose t values are absolute ms
 * since the session started (the app keeps the clock running across
 * paragraphs, so the per-second pace graph spans the whole session). */
function endlessAnalytics(segments, keyLog, seconds) {
  segments = Array.isArray(segments) ? segments : [];
  var correct = 0, errors = 0, typedChars = 0, bestStreak = 0;
  var wrongKeys = {}, wrongWords = {};
  var perSegment = segments.map(function (seg) {
    var st = computeStats(seg.target, seg.typed, seg.seconds || 0);
    correct += st.correctChars; errors += st.errors; typedChars += st.typedChars;
    if (st.bestStreak > bestStreak) bestStreak = st.bestStreak;
    Object.keys(st.wrongKeys).forEach(function (k) { wrongKeys[k] = (wrongKeys[k] || 0) + st.wrongKeys[k]; });
    Object.keys(st.wrongWords || {}).forEach(function (w) { wrongWords[w] = (wrongWords[w] || 0) + st.wrongWords[w]; });
    return st;
  });
  var minutes = seconds > 0 ? seconds / 60 : 0;
  var wpm = minutes > 0 ? Math.round((correct / 5) / minutes) : 0;
  var rawWpm = minutes > 0 ? Math.round((typedChars / 5) / minutes) : 0;
  var accuracy = typedChars > 0 ? Math.round((correct / typedChars) * 1000) / 10 : 100;
  function topN(obj, n) {
    return Object.keys(obj).map(function (k) { return { key: k, count: obj[k] }; })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, n);
  }
  // per-second buckets from the combined log (same maths as analyzeSession)
  var log = Array.isArray(keyLog) ? keyLog : [];
  var dur = Math.max(1, Math.ceil(seconds));
  var perSecond = [];
  for (var s = 0; s < dur; s++) perSecond.push({ s: s + 1, correct: 0, errors: 0 });
  log.forEach(function (en) {
    var sec = Math.min(dur - 1, Math.max(0, Math.floor(en.t / 1000)));
    if (en.ok) perSecond[sec].correct++; else perSecond[sec].errors++;
  });
  var cumCorrect = 0;
  perSecond.forEach(function (b) {
    cumCorrect += b.correct;
    b.cumCorrect = cumCorrect;
    b.wpm = Math.round((cumCorrect / 5) / (b.s / 60));
  });
  var consistency = 100;
  var counts = perSecond.map(function (b) { return b.correct; });
  if (seconds % 1 > 0.05 && counts.length > 3) counts = counts.slice(0, -1); // partial final second
  if (counts.length >= 3) {
    var mean = counts.reduce(function (a, c) { return a + c; }, 0) / counts.length;
    if (mean > 0) {
      var varr = counts.reduce(function (a, c) { return a + (c - mean) * (c - mean); }, 0) / counts.length;
      consistency = Math.max(0, Math.round(100 * (1 - Math.sqrt(varr) / mean)));
    }
  }
  return {
    wpm: wpm, rawWpm: rawWpm, accuracy: accuracy, errors: errors,
    correctChars: correct, typedChars: typedChars, seconds: Math.round(seconds),
    bestStreak: bestStreak, wrongKeys: wrongKeys,
    topWrongKeys: topN(wrongKeys, 8), topWrongWords: topN(wrongWords, 8),
    perSecond: perSecond, pace: perSecond.map(function (b) { return b.cumCorrect; }),
    consistency: consistency, segments: perSegment
  };
}

/* ------------------------------------------------------------------ */
/* v3.1 — Junior Clerk exam verdict. The typical Junior Clerk (BPS-11) */
/* typing-test requirement is a NET speed of 30 words per minute: the  */
/* candidate passes when net WPM (correct characters only, exactly    */
/* what computeStats reports as wpm) reaches the benchmark.           */
/* ------------------------------------------------------------------ */
var CLERK_PASS_WPM = 30;
function clerkVerdict(netWpm, accuracy) {
  var w = Math.round(Number(netWpm) || 0);
  return { required: CLERK_PASS_WPM, netWpm: w, accuracy: accuracy, passed: w >= CLERK_PASS_WPM };
}

/* ------------------------------------------------------------------ */
/* v4.0 — Monkeytype-style word generation. Builds a test text of     */
/* exactly `count` words from a word pool. Options:                   */
/*   punctuation: capitalise sentence starts and sprinkle . , ! ? ; : */
/*   numbers:     ~12% of tokens become 2–3 digit numbers             */
/* `rand` is injectable so tests can be deterministic.                */
/* ------------------------------------------------------------------ */
function generateWords(pool, count, opts, rand) {
  opts = opts || {};
  var random = typeof rand === 'function' ? rand : Math.random;
  var src = (pool && pool.length) ? pool : ['the'];
  var out = [];
  var sentenceStart = true;
  for (var i = 0; i < count; i++) {
    var w, isNum = false;
    if (opts.numbers && random() < 0.12) {
      w = String(10 + Math.floor(random() * 990)); // 10..999
      isNum = true;
    } else {
      w = String(src[Math.floor(random() * src.length)]);
    }
    if (opts.punctuation) {
      if (!isNum && sentenceStart && w.length) w = w.charAt(0).toUpperCase() + w.slice(1);
      sentenceStart = false;
      if (isNum) {
        // numbers never carry punctuation (except the final full stop)
        if (i === count - 1) w += '.';
      } else {
        var r = random();
        if (i === count - 1) w += '.';
        else if (r < 0.10) w += ',';
        else if (r < 0.17) { w += (random() < 0.6 ? '.' : (random() < 0.5 ? '!' : '?')); sentenceStart = true; }
        else if (r < 0.20) w += ';';
        else if (r < 0.22) w += ':';
      }
    }
    out.push(w);
  }
  return out.join(' ');
}

/* ------------------------------------------------------------------ */
/* v4.0 — TypingClub-style lesson stars. A lesson is only "passed"    */
/* at 90%+ accuracy (the pass gate); stars reward accuracy + speed:   */
/*   1 star  — passed (accuracy >= 90)                                */
/*   2 stars — accuracy >= 95 and WPM >= 12                           */
/*   3 stars — accuracy >= 98 and WPM >= 22                           */
/* ------------------------------------------------------------------ */
function lessonStars(accuracy, wpm) {
  var acc = Number(accuracy) || 0, w = Number(wpm) || 0;
  if (acc < 90) return 0;
  if (acc >= 98 && w >= 22) return 3;
  if (acc >= 95 && w >= 12) return 2;
  return 1;
}

/* ------------------------------------------------------------------ */
/* v4.0 — Monkeytype-style profile statistics, computed from the      */
/* stored session history (all tracks combined). Sessions are the     */
/* recorded objects: { date, kind, title, wpm, accuracy, seconds }.   */
/* ------------------------------------------------------------------ */
function profileStats(list, now) {
  var ss = (list || []).slice().sort(function (a, b) { return (a.date || 0) - (b.date || 0); });
  var totalSec = ss.reduce(function (a, s) { return a + (s.seconds || 0); }, 0);
  var bestWpm = ss.reduce(function (a, s) { return Math.max(a, s.wpm || 0); }, 0);
  var last10 = ss.slice(-10);
  var avgWpmLast10 = last10.length ? Math.round(last10.reduce(function (a, s) { return a + (s.wpm || 0); }, 0) / last10.length) : 0;
  var avgAcc = ss.length ? Math.round(ss.reduce(function (a, s) { return a + (s.accuracy || 0); }, 0) / ss.length * 10) / 10 : 0;
  var streak = computeStreak(ss.map(function (s) { return s.date; }), now);
  var byDay = [];
  for (var d = 13; d >= 0; d--) {
    var dt = new Date(now); dt.setDate(dt.getDate() - d);
    var key = dt.toDateString();
    var daySs = ss.filter(function (s) { return new Date(s.date).toDateString() === key; });
    byDay.push({
      label: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][dt.getDay()],
      date: key,
      tests: daySs.length,
      wpm: daySs.length ? Math.round(daySs.reduce(function (a, s) { return a + (s.wpm || 0); }, 0) / daySs.length) : 0
    });
  }
  var recent = ss.slice(-10).reverse().map(function (s) {
    return { date: s.date, kind: s.kind || '', title: s.title || '', wpm: s.wpm || 0, accuracy: s.accuracy || 0 };
  });
  return {
    totalTests: ss.length, totalSec: totalSec, bestWpm: bestWpm,
    avgWpmLast10: avgWpmLast10, avgAccuracy: avgAcc, streak: streak,
    byDay: byDay, recent: recent
  };
}


/* ------------------------------------------------------------------ */
/* v4.1 — Monkeytype-style test modes. generateLetters builds letter- */
/* drill groups (e.g. "asdf jkl; qwer") for the Letters mode;          */
/* buildTestText turns the mode-bar config into a target text + time  */
/* limit for time / words / paragraph / letters / custom modes. Pure  */
/* and deterministic with an injected rand, so tests can pin it.      */
/* ------------------------------------------------------------------ */
function generateLetters(letters, groups, rand) {
  var random = typeof rand === 'function' ? rand : Math.random;
  var pool = String(letters || 'asdfjkl;');
  if (!pool.length) pool = 'asdfjkl;';
  var out = [];
  for (var g = 0; g < groups; g++) {
    var len = 4 + Math.floor(random() * 3); // 4-6 letters per group
    var w = '';
    for (var i = 0; i < len; i++) w += pool[Math.floor(random() * pool.length)];
    out.push(w);
  }
  return out.join(' ');
}
function clampNum(v, def, min, max) {
  var n = Number(v);
  if (!Number.isFinite(n)) n = def;
  return Math.max(min, Math.min(max, Math.round(n)));
}
function buildTestText(cfg, data, rand) {
  cfg = cfg || {}; data = data || {};
  cfg = Object.assign({}, cfg, {
    time: clampNum(cfg.time, 30, 5, 600),
    words: clampNum(cfg.words, 25, 1, 500),
    paragraphs: clampNum(cfg.paragraphs, 1, 1, 20),
    letters: clampNum(cfg.letters, 25, 1, 500)
  });
  var random = typeof rand === 'function' ? rand : Math.random;
  var mode = cfg.mode || 'time';
  var custom = String(cfg.customText || '').replace(/\s+/g, ' ').trim();
  if (data.latin) custom = custom.replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim();
  if (mode === 'custom') {
    if (!custom) custom = 'the quick brown fox jumps over the lazy dog';
    return { target: custom, timeLimit: 0, label: 'Custom text — ' + custom.split(' ').length + ' words' };
  }
  if (mode === 'paragraph') {
    var paras = (data.paragraphTexts || []).filter(Boolean);
    if (!paras.length) paras = ['The sun rises early in the village and a new day begins.'];
    var n = Math.max(1, Math.min(10, cfg.paragraphs || 1)), parts = [], start = Math.floor(random() * paras.length);
    for (var i = 0; i < n; i++) parts.push(paras[(start + i) % paras.length]);
    return { target: parts.join(' '), timeLimit: 0, label: 'Paragraph — ' + n + (n === 1 ? ' paragraph' : ' paragraphs') };
  }
  if (mode === 'letters') {
    var groups = Math.max(5, Math.min(500, cfg.letters || 25));
    return { target: generateLetters(data.letterPool, groups, random), timeLimit: 0, label: 'Letters — ' + groups + ' groups' };
  }
  if (mode === 'words') {
    var wc = Math.max(5, Math.min(10000, cfg.words || 25));
    return { target: generateWords(data.wordPool, wc, { punctuation: !!data.latin && !!cfg.punctuation, numbers: !!data.latin && !!cfg.numbers }, random), timeLimit: 0, label: wc + ' words' };
  }
  var secs = Math.max(5, Math.min(3600, cfg.time || 30));
  var need = Math.ceil((secs * 25) / 6) + 12;
  return { target: generateWords(data.wordPool, need, { punctuation: !!data.latin && !!cfg.punctuation, numbers: !!data.latin && !!cfg.numbers }, random), timeLimit: secs, label: secs + ' seconds' };
}

var TypingEngine = {
  computeStats: computeStats,
  analyzeSession: analyzeSession,
  splitIntoPages: splitIntoPages,
  normalizeForTyping: normalizeForTyping,
  passGate: passGate,
  computeStreak: computeStreak,
  levelInfo: levelInfo,
  weeklyData: weeklyData,
  copyModeNotes: copyModeNotes,
  shuffleIndices: shuffleIndices,
  nextEndlessIndex: nextEndlessIndex,
  endlessAnalytics: endlessAnalytics,
  CLERK_PASS_WPM: CLERK_PASS_WPM,
  clerkVerdict: clerkVerdict,
  generateWords: generateWords,
  lessonStars: lessonStars,
  profileStats: profileStats,
  charMark: charMark,
  wordHasError: wordHasError,
  generateLetters: generateLetters,
  buildTestText: buildTestText
};

// v2.0 deep analytics. keyLog entries: { t: ms since session start,
// pos: index in target, exp: expected char, ok: bool }.
function analyzeSession(target, typed, keyLog, seconds) {
  target = String(target); typed = String(typed);
  var base = computeStats(target, typed, seconds);
  var minutes = seconds > 0 ? seconds / 60 : 0;
  var log = Array.isArray(keyLog) ? keyLog : [];
  var rawWpm = minutes > 0 ? Math.round(((log.length || typed.length) / 5) / minutes) : 0;
  // per-second buckets
  var dur = Math.max(1, Math.ceil(seconds));
  var perSecond = [];
  for (var s = 0; s < dur; s++) perSecond.push({ s: s + 1, correct: 0, errors: 0 });
  var cumCorrect = 0;
  var latByKey = {};   // expected char -> { total, n }
  var bigrams = {};    // two-char target pair -> error count
  var prevT = null;
  log.forEach(function (en) {
    var sec = Math.max(0, Math.min(dur - 1, Math.floor(en.t / 1000)));
    if (en.ok) { perSecond[sec].correct++; } else {
      perSecond[sec].errors++;
      if (en.pos > 0 && en.pos < target.length) {
        var pair = target.substr(en.pos - 1, 2);
        if (pair.length === 2) bigrams[pair] = (bigrams[pair] || 0) + 1;
      }
    }
    if (prevT != null && en.pos > 0) {
      var dt = en.t - prevT;
      if (dt >= 0 && dt < 5000) {
        var k = en.exp;
        latByKey[k] = latByKey[k] || { total: 0, n: 0 };
        latByKey[k].total += dt; latByKey[k].n++;
      }
    }
    prevT = en.t;
  });
  perSecond.forEach(function (b) {
    cumCorrect += b.correct;
    b.cumCorrect = cumCorrect;
    b.wpm = Math.round((cumCorrect / 5) / (b.s / 60));
  });
  // consistency: 100 - coefficient of variation of per-second correct counts
  var consistency = 100;
  var counts = perSecond.map(function (b) { return b.correct; });
  if (counts.length >= 3) {
    var mean = counts.reduce(function (a, c) { return a + c; }, 0) / counts.length;
    if (mean > 0) {
      var varr = counts.reduce(function (a, c) { return a + (c - mean) * (c - mean); }, 0) / counts.length;
      consistency = Math.max(0, Math.round(100 * (1 - Math.sqrt(varr) / mean)));
    }
  }
  function topN(obj, n, fmt) {
    return Object.keys(obj).map(function (k) { return fmt(k, obj[k]); })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, n);
  }
  var keyLatency = Object.keys(latByKey).filter(function (k) { return latByKey[k].n >= 2; })
    .map(function (k) { return { key: k, ms: Math.round(latByKey[k].total / latByKey[k].n), count: latByKey[k].n }; })
    .sort(function (a, b) { return b.ms - a.ms; }).slice(0, 6);
  return {
    rawWpm: rawWpm,
    netWpm: base.wpm,
    consistency: consistency,
    perSecond: perSecond,
    keyLatency: keyLatency,
    wrongBigrams: topN(bigrams, 6, function (k, v) { return { key: k, count: v }; }),
    pace: perSecond.map(function (b) { return b.cumCorrect; })
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = TypingEngine;
if (typeof window !== 'undefined') window.TypingEngine = TypingEngine;
