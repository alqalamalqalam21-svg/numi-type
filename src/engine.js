/*
 * NUMI TYPE — typing maths engine (shared by the app and the node tests).
 *
 * WPM formula (standard):  WPM = (correct characters / 5) / minutes
 * Accuracy:                correct characters / total typed characters * 100
 */
'use strict';

function computeStats(target, typed, seconds) {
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
    wrongKeys: wrongKeys
  };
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

var TypingEngine = { computeStats: computeStats, splitIntoPages: splitIntoPages };
if (typeof module !== 'undefined' && module.exports) module.exports = TypingEngine;
if (typeof window !== 'undefined') window.TypingEngine = TypingEngine;
