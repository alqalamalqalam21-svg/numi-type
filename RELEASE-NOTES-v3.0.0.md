# NUMI TYPE v3.0.0 — Endless Mode

The newspaper update: a brand-new way to practise that never makes you stop, a live speed screen while you type, and a cleaner, calmer typing interface inspired by Monkeytype. Everything from v2.1.0 is still here — lessons, stories, Book Mode, grammar coach, game modes, Racing, Ghost Race, analytics, 5 themes, sound packs and profiles — and the Urdu Nastaliq shaping fix is untouched.

## New: Endless Mode — the newspaper loop
- A new main mode in the sidebar: **newspaper-style paragraphs, one after another, with no finish line**
- **62 built-in paragraphs** — 42 English (News, Sports, Weather, City Life, Science, Business), 12 Roman Urdu and 8 Urdu — all original, all inside the app, no internet needed
- Finish a paragraph and the next one loads **by itself**; the clock, your WPM and your accuracy keep running across the whole session
- Pick one section (e.g. only Sports) or shuffle everything; every paragraph appears once before any repeats
- Press **End Session** whenever you are done for a full report: session WPM graph, a paragraph-by-paragraph breakdown, consistency, raw WPM and your wrong keys — saved in Statistics like any other run

## New: Live Speed HUD
- A **big live WPM readout** on the typing screen, updating as you type, with live accuracy %, error count and elapsed time beside it
- In Endless Mode the HUD shows your **whole-session** speed, not just the current paragraph
- **Word tint:** when you finish a word that contained a mistake, the whole word is underlined red — you see exactly which words went wrong without ever stopping

## Monkeytype-style interface polish
- The stat bar is now borderless and quiet while you type — the text is the hero, the numbers float above it
- The gliding caret, Zen mode and themes are unchanged and work in every mode, including Endless

## Under the hood
- 12 new automated tests for the newspaper bank, the endless queue and session analytics — **86 tests in total, all passing**
- The keystroke path stays light: the word tint and HUD only touch the current word and the counters, never the whole text
