/*
 * NUMI TYPE — keyboard sounds (v1.2, user's explicit addition).
 *
 * All sounds are SYNTHESISED with WebAudio — no audio files, nothing
 * copyrighted, fully offline and self-contained:
 *  - click():   a short filtered noise burst = a pleasant mechanical
 *               key "thock/click". Two slightly different variants
 *               alternate so long typing runs don't sound robotic.
 *  - error():   a soft low thud (sine drop + lowpassed noise), clearly
 *               different from the click but never harsh.
 *  - success(): a gentle two-note chime when a lesson/page is counted.
 *
 * Sounds are fire-and-forget: one shared AudioContext, no awaits, and
 * every call is wrapped so an audio failure can NEVER slow or break
 * typing. Volume + the two toggles come from the app settings via
 * NumiSounds.configure({ keySounds, errorSounds, volume }).
 */
(function (global) {
  'use strict';

  var cfg = { keySounds: true, errorSounds: false, volume: 0.7 };
  var ctx = null, master = null, variant = 0;

  function ensureCtx() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = cfg.volume;
    master.connect(ctx.destination);
    return ctx;
  }

  // One shared noise buffer (0.1 s of white noise), created lazily.
  var noiseBuf = null;
  function getNoise(c) {
    if (noiseBuf) return noiseBuf;
    var len = Math.floor(c.sampleRate * 0.1);
    noiseBuf = c.createBuffer(1, len, c.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function click() {
    if (!cfg.keySounds) return;
    try {
      var c = ensureCtx(); if (!c) return;
      variant = 1 - variant;
      var t = c.currentTime;
      var src = c.createBufferSource();
      src.buffer = getNoise(c);
      var bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = variant ? 2100 : 1700; // alternate thock pitch
      bp.Q.value = 1.1;
      var g = c.createGain();
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t, Math.random() * 0.05, 0.06);
      src.stop(t + 0.06);
    } catch (e) { /* sound must never break typing */ }
  }

  function error() {
    if (!cfg.errorSounds) return;
    try {
      var c = ensureCtx(); if (!c) return;
      var t = c.currentTime;
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(85, t + 0.09);
      g.gain.setValueAtTime(0.35, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.11);
    } catch (e) { /* ignore */ }
  }

  function success() {
    if (!cfg.keySounds && !cfg.errorSounds) return; // all sound off = silent
    try {
      var c = ensureCtx(); if (!c) return;
      var t = c.currentTime;
      [659.25, 987.77].forEach(function (freq, i) {
        var o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        var start = t + i * 0.09;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        o.connect(g); g.connect(master);
        o.start(start); o.stop(start + 0.3);
      });
    } catch (e) { /* ignore */ }
  }

  var api = {
    click: click,
    error: error,
    success: success,
    configure: function (opts) {
      if (!opts) return;
      if (opts.keySounds !== undefined) cfg.keySounds = !!opts.keySounds;
      if (opts.errorSounds !== undefined) cfg.errorSounds = !!opts.errorSounds;
      if (opts.volume !== undefined) {
        cfg.volume = Math.min(1, Math.max(0, Number(opts.volume) || 0));
        if (master) master.gain.value = cfg.volume;
      }
    },
    _config: cfg
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  global.NumiSounds = api;
})(typeof window !== 'undefined' ? window : this);
