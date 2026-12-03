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

  var cfg = { keySounds: true, errorSounds: false, volume: 0.7, pack: 'brown' };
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
      var pack = cfg.pack || 'brown';
      if (pack === 'pop') {
        var o = c.createOscillator(), og = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(variant ? 520 : 470, t);
        o.frequency.exponentialRampToValueAtTime(170, t + 0.06);
        og.gain.setValueAtTime(0.32, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        o.connect(og); og.connect(master);
        o.start(t); o.stop(t + 0.08);
        return;
      }
      // Mechanical packs share one noise-burst path with different voices:
      // blue = bright + clicky, brown = soft thock, typewriter = hard + metallic.
      var conf = {
        blue:       { freq: 2500, q: 1.3, gain: 0.55, decay: 0.035, ping: 0 },
        brown:      { freq: 1500, q: 1.1, gain: 0.5,  decay: 0.05,  ping: 0 },
        typewriter: { freq: 3100, q: 0.9, gain: 0.6,  decay: 0.03,  ping: 0.06 }
      }[pack] || { freq: 1500, q: 1.1, gain: 0.5, decay: 0.05, ping: 0 };
      var src = c.createBufferSource();
      src.buffer = getNoise(c);
      var bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = variant ? conf.freq : conf.freq * 0.85;
      bp.Q.value = conf.q;
      var g = c.createGain();
      g.gain.setValueAtTime(conf.gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + conf.decay);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t, Math.random() * 0.05, 0.06);
      src.stop(t + 0.07);
      if (conf.ping) {
        var po = c.createOscillator(), pg = c.createGain();
        po.type = 'triangle'; po.frequency.value = 4300;
        pg.gain.setValueAtTime(conf.ping, t);
        pg.gain.exponentialRampToValueAtTime(0.0005, t + 0.05);
        po.connect(pg); pg.connect(master);
        po.start(t); po.stop(t + 0.06);
      }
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
      if (opts.pack !== undefined) cfg.pack = String(opts.pack || 'brown');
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
