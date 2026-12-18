# NUMI TYPE v4.1.0 — Sticky WPM + Monkeytype-style tests + full audit fixes

## User feedback fixed
- **WPM bar now stays fixed at the top** while typing/scrolling in every mode (lessons, tests, endless, exam). Zen/focus mode can no longer hide it. The typing line auto-scrolls under it.
- **Monkeytype-style test interface**: clean mode bar — Time (15/30/60/120s + custom), Words (10/25/50/100 + custom), Paragraph (1/2/3/5 + custom), Letters (10/25/50/100 + custom), Custom text, Junior Clerk. Punctuation/Numbers toggles. The same bar is on the typing screen; changing a mode restarts the test. Current word is highlighted; smooth caret; result screen shows WPM, accuracy, consistency and the graph.
- **Junior Clerk mode** in the mode bar: official letters/documents, 5/10-minute exam, PASS at 30 net WPM with exam-style result.

## Full audit — problems found and fixed (50+)
Crash/dead flows: Smart Practice crash; dead "Practise These Letter Pairs" button; saved Custom text hijacking Time/Words modes forever; Quote Mode untypable in Urdu track; Junior Clerk exam leaking into Urdu track; custom text with line breaks/untypable characters impossible to finish; empty tests recorded as passed sessions/badges.
Maths: resumed lessons inflated WPM (elapsed time now saved/restored); corrected mistakes now count in accuracy/errors/raw WPM; Clerk exam can no longer be "passed" by finishing early or pausing; consistency partial-second distortion; profile "1h 60m"; race cars moving backwards; Endless clock/log corruption on restart and between paragraphs.
State/focus: navigation not resetting scroll; Zen mode never clearing (invisible nav); modals without focus trap/Esc; Pause→Resume starting the clock before typing; Restart/Pause keeping keyboard focus (Enter/Space re-trigger); Restart not resetting race/ghost; Retry losing the mode; Ghost Race overwriting saved lesson progress; completed paragraphs reopening fully typed; debounced save lost on quick switch; profile switch/import overwriting another profile; Tab trapped/fragile; caret stale on resize/manual scroll; quick-test starting behind result modal; Free Write history recounting on every visit; account sign-in buttons pretending to work (now honestly disabled); settings name breaking its field; keyboard-only users unable to open rows; disabled nav keyboard-activatable.
Data/installer: no single-instance lock (two windows could lose data); import accepting empty/corrupt stores that wipe/crash; failed saves silently dropped; export missing latest changes; test settings/custom text shared across profiles; profile id collisions; update check stuck on "Checking…", installer fighting tray; navigation/window-open/permission handlers missing; datastore key whitelist + fsync; duplicate content ids; grammar false positives (seed/fishes/peoples, a hour/an university, e.g., ha ha).

## Tests
140 tests pass (30 new v4.1 incl. audit regressions). Electron smoke OK.
Red-mark rule from v4.0.1 unchanged: red only while the word is wrong.
