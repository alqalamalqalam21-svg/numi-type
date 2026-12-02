/*
 * NUMI TYPE — Phonetic Urdu engine.
 *
 * FINAL PHONETIC CHART (standard Pakistani phonetic layout, as fixed in
 * FULL-PLAN.md §6.1; ambiguous keys resolved as noted and shown in the app
 * on the Phonetic Chart screen — this table is the single source of truth):
 *
 *   key  = Urdu        Shift+key = Urdu
 *   a    = ا (alif)    A = آ (alif madd)
 *   b    = ب           B = بھ (b + ھ, aspirate)
 *   c    = چ           C = چھ (aspirate)
 *   d    = د           D = ڈ
 *   e    = ع           E = غ (ghain — plan left E open; assigned to غ)
 *   f    = ف           F = ف (no second letter; stays ف)
 *   g    = گ           G = گھ (aspirate)
 *   h    = ہ (heh goal) H = ح
 *   i    = ی           I = ئ (hamza on ye)
 *   j    = ج           J = جھ (aspirate)
 *   k    = ک           K = خ
 *   l    = ل           L = ل (no second letter; stays ل)
 *   m    = م           M = مھ (aspirate)
 *   n    = ن           N = ں (noon ghunna)
 *   o    = و           O = ؤ (hamza on waw)
 *   p    = پ           P = پھ (aspirate)
 *   q    = ق           Q = ق (no second letter; stays ق)
 *   r    = ر           R = ڑ
 *   s    = س           S = ص
 *   t    = ت           T = ٹ
 *   u    = ا (alif, second alif key)  U = آ (plan's suggestion, kept)
 *   v    = ط           V = ظ (zah — plan left V open; assigned to ظ)
 *   w    = و (second waw key)         W = ؤ (second hamza-waw key)
 *   x    = ش           X = ث
 *   y    = ے (baree ye) Y = ی (second ye key)
 *   z    = ز           Z = ذ (zal — plan left Z open; assigned to ذ)
 *
 * Extra keys (so EVERY Urdu letter is typable):
 *   ` (backtick) = ض        ~ (Shift+backtick) = ژ        ; = ھ (standalone doachashmee,
 *   used to build aspirates by hand, e.g. ٹ + ھ = ٹھ)
 *
 * Punctuation inside Urdu mode:  , -> ،    . -> ۔    ? -> ؟
 * Aspirates (بھ چھ …) are two code points: the letter + ھ (U+06BE),
 * which is exactly how they are written in real Urdu text.
 */
'use strict';

var DOACHASHMEE = '\u06BE'; // ھ — used to build aspirates

var PHONETIC_MAP = {
  a: '\u0627', A: '\u0622',
  b: '\u0628', B: '\u0628' + DOACHASHMEE,
  c: '\u0686', C: '\u0686' + DOACHASHMEE,
  d: '\u062F', D: '\u0688',
  e: '\u0639', E: '\u063A',
  f: '\u0641', F: '\u0641',
  g: '\u06AF', G: '\u06AF' + DOACHASHMEE,
  h: '\u06C1', H: '\u062D',
  i: '\u06CC', I: '\u0626',
  j: '\u062C', J: '\u062C' + DOACHASHMEE,
  k: '\u06A9', K: '\u062E',
  l: '\u0644', L: '\u0644',
  m: '\u0645', M: '\u0645' + DOACHASHMEE,
  n: '\u0646', N: '\u06BA',
  o: '\u0648', O: '\u0624',
  p: '\u067E', P: '\u067E' + DOACHASHMEE,
  q: '\u0642', Q: '\u0642',
  r: '\u0631', R: '\u0691',
  s: '\u0633', S: '\u0635',
  t: '\u062A', T: '\u0679',
  u: '\u0627', U: '\u0622',
  v: '\u0637', V: '\u0638',
  w: '\u0648', W: '\u0624',
  x: '\u0634', X: '\u062B',
  y: '\u06D2', Y: '\u06CC',
  z: '\u0632', Z: '\u0630',
  '`': '\u0636', // ض
  '~': '\u0698', // ژ
  ';': '\u06BE'  // ھ standalone
};

var PHONETIC_PUNCT = {
  ',': '\u060C', // ، Arabic comma
  '.': '\u06D4', // ۔ Arabic full stop (the Urdu full stop)
  '?': '\u061F'  // ؟ Arabic question mark
};

// Normalise Arabic-script variants to the Urdu code points our map produces,
// so reference text pasted from anywhere compares fairly.
function normalizeUrdu(str) {
  return String(str)
    .replace(/\u064A/g, '\u06CC') // ي -> ی
    .replace(/\u0643/g, '\u06A9') // ك -> ک
    .replace(/\u0647/g, '\u06C1') // ه -> ہ
    .replace(/\u0629/g, '\u06C1') // ة -> ہ
    .replace(/\u06BE/g, '\u06BE'); // ھ stays ھ
}

// Convert one keyboard key (the exact e.key value, so Shift is already in it)
// to the Urdu string it produces. Returns null if the key is not mapped.
function phoneticConvert(key) {
  if (key === ' ') return ' ';
  if (Object.prototype.hasOwnProperty.call(PHONETIC_MAP, key)) return PHONETIC_MAP[key];
  if (Object.prototype.hasOwnProperty.call(PHONETIC_PUNCT, key)) return PHONETIC_PUNCT[key];
  return null;
}

// Reverse lookup: which keyboard key produces this Urdu character?
// Returns e.g. 't' or 'T' (Shift+t). Used for the "next key" guide + heatmap.
function keyForUrduChar(ch) {
  for (var k in PHONETIC_MAP) {
    if (PHONETIC_MAP[k] === ch) return k;
  }
  for (var p in PHONETIC_PUNCT) {
    if (PHONETIC_PUNCT[p] === ch) return p;
  }
  if (ch === ' ') return 'Space';
  return null;
}

// Type a whole string of keyboard keys (used by tests + drills).
function phoneticType(keys) {
  var out = '';
  for (var i = 0; i < keys.length; i++) {
    var c = phoneticConvert(keys[i]);
    if (c !== null) out += c;
  }
  return out;
}

var PhoneticUrdu = {
  MAP: PHONETIC_MAP,
  PUNCT: PHONETIC_PUNCT,
  convert: phoneticConvert,
  keyForChar: keyForUrduChar,
  typeString: phoneticType,
  normalize: normalizeUrdu
};

if (typeof module !== 'undefined' && module.exports) module.exports = PhoneticUrdu;
if (typeof window !== 'undefined') window.PhoneticUrdu = PhoneticUrdu;
