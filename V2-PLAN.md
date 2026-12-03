# NUMI TYPE v2.0.0 — FINAL plan (user order 2026-12-03 22:07 PKT)

One plan, everything fixed, ONE new final version. User's additions beyond the
two-part premium brief: a racing game (Type Rush style). User's constraint:
NO faltu bloat — app must stay smart, safe and fast.

## From the brief (both parts)
A. Look & feel
- 6 themes: Midnight (current), Dracula, Matrix, Nord, Light, + typing-text
  colours per brief (grey untyped / bright correct / soft red incorrect)
- Smooth gliding caret (lerp) + caret styles: Line / Block / Underline
- Zen mode: chrome fades while typing, returns on mouse move
- Monospace font choice for typing text (JetBrains Mono embedded) + line spacing
- Corrected (backspaced-then-fixed) characters get an amber tint
- Sound packs: MX Blue / MX Brown / Typewriter / Pop (synthesised, WebAudio)
- Esc or Tab+Enter = instant restart
B. Modes & analytics
- Time Attack 15/30/60/120s · Word Sprint 10/25/50/100 · Quotes · Code
  (Python/JS/C++/HTML) · Sudden Death · Smart Practice (bigram generator)
- Result analytics: Raw vs Net WPM, Consistency %, per-second WPM chart with
  error dots, per-key latency, weakest bigrams
- Ghost Race: race the pace of your own best session on the same item
- More badges (Speed Demon 100+ WPM, Perfectionist 100% accuracy, ...)
C. Platform
- Roman Urdu track (lessons + paragraphs, WhatsApp-style Latin Urdu)
- Windows 11 Mica (build-checked, safe fallback), system tray + minimize-to-tray
  option, global hotkey Ctrl+Alt+T = quick 30s test
- performance.now() timing; WebAudio sounds (already pooled); JSON store kept
  (already instant/offline — no SQLite bloat)

## Own addition (user invited)
- RACING mode (Type Rush style): you + 3 AI cars, correct typing moves your
  car, live positions, podium result.

## Deliberately NOT added (faltu / risk)
- No SQLite, no new heavy libraries, no accounts/cloud, no chat/social.
- Code signing still needs a paid certificate (unchanged); profiles still
  out (keeps data model simple and safe).

## Verification gates
- All existing node tests (61) + new engine analytics tests
- Electron smoke test + typing perf test (must stay ~6ms/key or better)
- Modes smoke: every mode startable, typable, finishable in the real app
- Screenshots of: themes, typing (zen + caret), modes, race, result analytics
- CI build (GitHub Actions) → GitHub Release v2.0.0 + direct download link
