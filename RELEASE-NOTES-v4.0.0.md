# NUMI TYPE v4.0.0 — Release Notes

_The big one: TypingClub lessons, Monkeytype tests, TypeRush racing — and a leaner app._

## Removed
- **Roman Urdu track** — gone completely (data, menus, tests). The Urdu **script** (phonetic) track stays, with the Nastaliq rendering fix untouched. If the app was last left on the Roman Urdu track, it simply opens on the Home screen; old Roman Urdu data stays harmlessly in the data file and is never read again.
- **Book Mode** — gone completely (Book Library, PDF/Word import, `lib/extract.js`, the `numiFiles` bridge and its IPC, and the `mammoth`/`pdf-parse` dependencies). Existing imported-book data stays orphaned in the data file; nothing crashes and nothing else is touched. Custom Text (below) is the practical replacement for practising on your own material.

## New
- **Full Focus** — the moment any typing starts, the sidebar, header and status bar hide; only the text and the live HUD remain. **Esc** brings the menus back; finishing also restores everything. (Esc no longer restarts a test — **Tab+Enter** is the quick restart now.)
- **Monkeytype-style Speed Test** — a quick-settings bar that rebuilds the test with no reload:
  - Mode **Time** (15/30/60/120s or a custom number of seconds) or **Words** (10/25/50/100 or a custom count)
  - **Punctuation** on/off (capitals and . , ! ? ; :) and **Numbers** on/off (number tokens mixed into the words)
  - **Custom Text** — paste your own text and practise on it (in Time mode it repeats to fill the clock)
  - Result screen leads with a big **WPM + accuracy** hero, with the per-second WPM graph in Deep Analytics as before
- **TypingClub-style Lessons** — the lessons screen is now a **level path**: numbered levels in order, each locked until the previous is passed (90%+ accuracy), with **1–3 stars** per level (2 stars: 95%+ accuracy and 12+ WPM · 3 stars: 98%+ and 22+ WPM). Stars and best WPM are saved per profile. The Urdu script lessons use the same path.
- **TypeRush-style Racing** — your lane is first and highlighted, cars glide smoothly, a **live position** chip shows 1st–4th as you type, and the result is a **podium** finish. Same opponents (Bolt 36 / Comet 50 / Vortex 64 WPM) and Ghost Race as before.
- **Professional Profile page** (sidebar → Profile) — per profile, across both tracks: total tests, total typing time, best WPM, average WPM (last 10), average accuracy, current streak, a **WPM-over-days graph** (last 14 days) and a **recent results table**.
- **Account screen + cloud groundwork (Phase 5, code side only)** — an Account page with email/Google sign-in buttons and a **Cloud sync** toggle in Settings. Cloud is **not live**: it needs the app owner's own free cloud project (Supabase keys go in `src/cloud-config.js`). Until then the buttons stay disabled, the toggle stays off, and NUMI TYPE keeps working **100% offline** with local storage as the only source of truth.

## Kept intact
Junior Clerk pack (16 documents + 5/10-minute exam, PASS at 30 net WPM), Endless Mode, Grammar Coach / Free Write, all game modes, Ghost Race, themes, sound packs, multi-profiles, and the Urdu phonetic track with its Nastaliq fix.

## Tests
- 102 node tests pass (18 base + 10 v1.1 + 27 v1.2 + 7 v2.0 + 6 v2.1 + 12 v3.0 + 10 v3.1 + 12 new v4.0), including new coverage for word-generation toggles, star thresholds, lesson data integrity, profile statistics and the cloud stub.
- Live Electron probes: smoke OK · modes 34/34 · profiles pass · typing performance avg **1.99 ms** per keystroke.

## Known follow-ups (unchanged from the v3.1 audit)
- The installer is still unsigned (Windows SmartScreen warns) — signing / Microsoft Store (~$19) is the owner's decision.
- Auto-update cannot reach users while the GitHub repo is private.
- Live cloud sync needs the owner's own Supabase account setup.
