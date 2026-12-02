# NUMI TYPE v1.1.0 — FULL AUDIT
Read-only audit, 2026-12-02. Every claim checked against the actual code in
`main.js`, `preload.js`, `lib/extract.js`, `src/app.js`, `src/data.js`,
`src/engine.js`, `src/grammar.js`, `src/phonetic.js`, `src/storage.js`,
`src/index.html`, `src/styles.css`, `package.json`.
Legend: ✅ DONE · 🟡 PARTIAL · ❌ MISSING

---

# PART A — Plan (FULL-PLAN.md v2) vs Reality

## §3 Final product
- ✅ Installer `NUMI-TYPE-Setup.exe` (NSIS), desktop + Start Menu shortcuts,
  uninstaller — `package.json` build.nsis (`createDesktopShortcut`,
  `createStartMenuShortcut`, `oneClick:false`).
- ✅ Own window, 100% offline, no browser — `main.js` createWindow; no network
  calls anywhere in the code.
- ✅ Progress saved automatically on the PC — file-backed store (see §9 note).
- 🟡 Windows 10/11 — works, but the build target is **x64 only**
  (`package.json` win.target arch `["x64"]`); a 32-bit Windows PC cannot
  install it. Rare today, but not stated anywhere to the user.
- ✅ Custom icon (v1.1) — `build/icon.ico` wired in NSIS + window icon
  (`main.js` icon path).

## §3.1 Look & colours
- ✅ Dark navy `#0F172A` (`styles.css` :root --bg), cyan→teal→violet gradient
  (--grad), glass cards (rgba surfaces + blur), green = correct / red = wrong,
  cyan glow on current position (.ch.cur).
- ✅ Light theme in Settings (`body.light` variables + Settings select).
- 🟡 "Smooth small animations (… result celebration)" — only a fade-in on
  screen change, card hover lift, and a 🎉 emoji in the modal title
  (`styles.css` fadeIn; `index.html` resultModal). No result celebration
  animation.

## §4 Two separate tracks
- ✅ English / Urdu fully separate: progress, books, sessions keyed per track
  (`src/app.js` Store defaults `progress/sessions/books = {en…, ur…}`);
  separate lessons/stories/stats per track.

## §5.1 Dashboard
- ✅ Today's goal with progress bar (minutes) — `renderDashboard()` +
  `trackStats().todayMin` vs `settings.dailyGoal`.
- ✅ Continue Lesson / Stories / Books / Free Write (EN) / Speed Test (UR)
  cards — `renderDashboard()`.
- 🟡 "Your level, current WPM" — Dashboard shows **Best** WPM and **Average**
  Accuracy, not a level and not the latest/current WPM. There is **no level
  system anywhere** (grep "level" in app.js/data.js: no hits).
- ❌ **Day streak — MISSING.** No streak is computed from session dates
  anywhere (grep "streak" finds only `bestStreak` = consecutive correct
  characters in `engine.js`). The plan promised a day streak on the Dashboard
  and a 7-Day Streak badge (§5.8); neither exists.
- 🟡 Total time practised — not on the Dashboard (it is on the Stats screen).
- ❌ **Weekly progress graph on the Dashboard — MISSING.** The Dashboard has
  no graph at all. The Stats screen has a bar list of the **last 12 sessions**
  (not grouped by week/day) — see §5.8.

## §5.2 Typing screen (2-part)
- ✅ Two panels in sync, per-character green/red, live bar with WPM /
  Accuracy / Errors / Time / Progress % — `startTyping()`, `renderTyping()`,
  `updateLiveBar()`.
- ✅ **Pause really pauses** — `togglePause()` banks elapsed time
  (`stopTimer()` sets `elapsedBase`, `startedAt=null`); the 250 ms interval
  and the keydown handler both ignore input while `S.paused`. Verified in code.
- ✅ Restart button; auto-save on every keystroke (`persistTyped()`).
- 🟡 "Current **word** highlighted" — actually the current **character** is
  highlighted (.ch.cur), not the whole word. Minor, arguably better, but not
  what the plan says.
- ❌ **Change-font-size button on the typing screen — MISSING.** Font size
  exists only in Settings (`renderSettings()`); the typing screen's button
  row is Pause / Restart / Finish Now only.
- ✅ Extra: "Finish Now" button (not in plan, useful).

## §5.3 English lessons
- 🟡 **Count: plan said "about 30 lessons" — built = 14** (`src/data.js`
  EN_LESSONS, verified by script). Stages are right (home row L1–4, top row
  L5–6, bottom row L7–8, capitals L9, numbers L10, punctuation L11,
  sentences/paragraphs L12–14) but the course is roughly **half the promised
  length**.
- ✅ Unlock rule: previous lesson best accuracy ≥ 90% (`lessonUnlocked()`).
- 🔴 **Unlock/pass integrity flaw:** `finishTyping()` records
  `l.best = max(best, accuracy)` for a lesson **even when the user pressed
  "Finish Now" after typing only a few characters**. Accuracy is computed
  over typed characters only (`engine.js` computeStats), so typing ONE
  correct character and pressing Finish Now gives 100% → the lesson counts
  as passed and the next lesson unlocks. The same `best >= 90` test drives
  "Lessons Passed" on the Stats screen, so stats can be gamed the same way.
  (Stories do NOT have this flaw — a chapter is only `done` at full length.)
- 🟡 **Finger guide — PARTIAL.** An on-screen keyboard exists on the typing
  screen for English too (`renderKb()`), with the next key glowing — but it
  shows only 3 letter rows (no number row, no space bar, no Shift), and
  **nothing anywhere says which FINGER presses which key** (grep "finger"
  finds only the word inside drill/lesson texts). §5.3 promised "an on-screen
  keyboard showing which finger presses which key" — the finger half is
  missing.
- Minor content bug: Lesson 10's own text contains a lowercase sentence-start
  ("…365 days. room 204… i scored 98 marks.") — in a lesson teaching typing
  correctness, and it trains users to type uncapitalised sentences.

## §5.4 English stories
- 🟡 **Count: plan said "start with 5 built-in stories" — built = 3**
  (`src/data.js` EN_STORIES: Woodcutter, Little Seed, Sara and the Lost Key),
  3 chapters each.
- ✅ Chapter-by-chapter, next chapter unlocks on completion
  (`chapterUnlocked()` requires previous chapter `done`), per-chapter saved
  position (`persistTyped()` story branch).

## §5.5 Book Mode
- ✅ Import .txt (file input + main-process picker), .pdf, .docx
  (`lib/extract.js`, IPC `numi:pick-and-extract` in `main.js`), paste huge
  text, auto-split ≈200 words/page (`TypingEngine.splitIntoPages`),
  page list with ✅/✏️ status, per-page typed position saved
  (`b.pageTyped[page]`), book % complete (`bookPercent()`), multiple books,
  delete, resume at `currentPage`. Only the current page is rendered. This
  section is genuinely DONE — the strongest part of the app.
- 🔴 **Untypable-character trap (affects Books in BOTH tracks):** neither
  `lib/extract.js normalizeText()` nor `PhoneticUrdu.normalize()` converts
  "smart" characters that real PDFs/Word files are full of — curly quotes
  ' ' " " (U+2018/19/1C/1D), en/em dashes – —, ellipsis … — and the typing
  handler can only produce plain keyboard characters (English) or mapped
  characters (Urdu). A page containing ' (curly) can **never be typed
  correctly and never marked done**; the user can only abandon it with
  "Finish Now" (book page `donePages` requires full-length typed text,
  `finishTyping()` book branch). Same for Urdu books containing characters
  outside the phonetic map (see Part B-7).

## §5.6 Free Write / Grammar Coach
Rule-by-rule against `src/grammar.js` `grammarCheck()`:
- ✅ Spelling dictionary — 193 entries (`MISSPELLINGS`, counted in tests).
- ✅ Capital after full stop / sentence start (rule 3).
- ✅ Small "i" → "I" (rule 2).
- ✅ Double spaces (rule 4).
- ✅ Repeated word (rule 5).
- ✅ a/an with exceptions (rule 6, both directions).
- ✅ Confusions: their/there (pattern-limited), your/you're (**only** the
  "your welcome" pattern), its/it's (pattern-limited), they're/you're/don't/
  can't/didn't/won't/isn't/that's/what's/I'm apostrophe forms (rule 7).
- ❌ **"Missing punctuation" — MISSING.** The plan lists it; grammar.js has
  no rule for a missing full stop at the end of a text, missing commas, or
  missing end punctuation of any kind.
- 🟡 "Each problem is **underlined**" (in the writing) — NOT in the text:
  the textarea is plain; issues appear in a side list, and clicking one
  *selects* the range in the textarea (`selectIssue()` setSelectionRange).
  There is no persistent in-text underline/highlight.
- ✅ Click issue → simple explanation + one-click Fix (`applyFix()`).
- ✅ Grammar Score (`grammarScore()`). Note: the penalty is flat per issue
  (3–4 points) regardless of text length, so one issue in a 500-word essay
  costs the same as in a 10-word note.
- ❌ **"List of rules the user breaks most often" + lesson recommendation —
  MISSING.** Free Write issues are never saved or aggregated; there is no
  grammar-mistake history anywhere (see §5.8/§10).

## §5.7 Result Report
Present (`showResult()`): ✅ WPM, Accuracy, Errors, Time · ✅ best correct
streak · ✅ top wrong keys · ✅ top wrong words · ✅ keyboard heatmap
(English and phonetic-Urdu versions, `buildHeatmap()`) · ✅ auto weak-key
drill button (`buildDrill()` — real, builds text from the weakest keys,
both tracks) · ✅ Retry.
- ❌ **"Next Page / Next Lesson" button — MISSING.** The modal has Drill /
  Retry / "Save & Close" only; after closing, the user must navigate manually
  (book users land back on the page list, which is good, but there is no
  one-click Next).
- ❌ **Grammar notes from Copy Mode — MISSING.** The report never calls out
  missed capitals/punctuation vs the original; wrong '.'/',' characters only
  appear anonymously inside "top wrong keys".

## §5.8 Statistics
- ✅ Totals: sessions, words, time, best WPM, average accuracy, lessons
  passed (`renderStats()`).
- 🟡 Graphs: bars of the **last 12 sessions** showing WPM number + accuracy
  number — not "WPM and accuracy over days/weeks" as planned; there is no
  date-based (weekly) graph and no accuracy graph, just session bars.
- 🟡 Books finished: computed (`booksDone`) but shown **only** as a badge,
  not as a stat card. Lessons finished has a card.
- ✅ Weak-key history (all-time aggregated from sessions).
- ❌ **Grammar-weakness history — MISSING** (never recorded, see §5.6).
- 🟡 Badges: built = First Session, 40+ WPM, 98% Accuracy Session, First
  Book Finished, 5 Lessons Passed. Of the plan's examples, **7-Day Streak
  badge is MISSING** (no streak exists). Badges are computed on the fly in
  `renderStats()`, not saved as data (§10 promised saved achievements —
  cosmetic difference).

## §6.1–6.2 Urdu phonetic + Urdu typing screen
- ✅ Full phonetic map, documented in `src/phonetic.js` header and on the
  in-app Phonetic Chart screen (`renderChart()`); conversion inside the app,
  no Windows language change needed.
- ✅ RTL panels (dir="rtl"), embedded Noto Nastaliq Urdu (@font-face in
  `styles.css` → `src/assets/fonts/NotoNastaliqUrdu.ttf`), live bar,
  on-screen phonetic keyboard with both letters per key, active-key light,
  next-key glow (`renderKb()`/`updateKb()`).
- 🟡 "Next-key guide **can be turned off**" — there is **no toggle** for the
  guide or for hiding the on-screen keyboard (in either track).
- 🟡 The on-screen keyboard omits the backtick key (ض/ژ), the digit row, and
  punctuation keys, although the Chart screen does list ` and ; extras.

## §6.3 Urdu lessons
- Built = **8 lessons** (`src/data.js` UR_LESSONS).
- ✅ Stage 1 alphabet in groups (L1–L6) · ✅ Stage 2 joined words (L7) ·
  ✅ Stage 3 sentences (L8).
- 🟡 **Stage 4 (numbers + Urdu punctuation) — PARTIAL.** L8's title says
  "Sentences and Numbers" but its "numbers" are number **words** (ایک دو تین
  چار پانچ) — there is no digit typing at all (neither 0123 nor ۰۱۲۳; see
  Part B-7: Urdu digits are not on the map). Urdu punctuation practice:
  **۔ appears in lessons/paragraphs, but ، and ؟ appear NOWHERE in any
  built-in Urdu lesson, paragraph or story** (verified by script over
  data.js) — although ، ؟ are typable via , and ? keys, the user is never
  taught or practised on them.

## §6.4 Urdu paragraphs / stories / Book Mode / tests
- ✅ 3 Urdu paragraphs, 2 Urdu stories × 3 parts, Urdu Book Mode identical to
  English (incl. PDF/DOCX), Urdu speed test 1/2/5 min (`renderSpeedTest()`).

## §6.5 Urdu stats
- ✅ Separate Urdu stats, phonetic heatmap in the result report, auto drill
  for weakest Urdu letters (`buildDrill()` ur branch).

## §7 Settings
- ✅ Font size (range 20–36, applied via --typing-size), dark/light theme,
  daily goal (minutes), user name, reset per-track and full reset
  (`renderSettings()`).
- 🟡 Sound on/off: a single "Error beep sound" checkbox. There is **no key
  click sound at all** (see Part B-13), although §7 lists "key click, error
  beep" as the sounds the toggle controls. Sound is OFF by default.

## §8 Grammar scope honesty
- ✅ As promised: offline rule engine + dictionary, not Grammarly AI; the
  README states this. Urdu has no grammar coach (as planned); Urdu copy-mode
  checking is exact — **except** for characters outside the phonetic map
  (Part B-7), where "checked exactly" becomes "impossible to type".

## §9 Technology
- 🟡 **SQLite — NOT used.** Plan §9 says SQLite; v1.1 uses a JSON file
  (`numitype-data.json`) via `src/storage.js` + `main.js`. Functionally
  equivalent for the user (and disclosed in the README), but it is a
  deviation from the written plan and from what was told to the user as
  "SQLite" in the plan document.
- ✅ Electron, electron-builder NSIS, icon/installer resources, GitHub
  Actions windows build (`.github/workflows/build-windows.yml`).
- 🟡 Folder layout differs from plan §9 (flat `src/` + `lib/` instead of
  `src/engine/`, `data/` as separate folders) — cosmetic only.
- 🔴 **Performance vs §12 "zero lag / huge book must not slow the app":**
  `persistTyped()` runs on **every keystroke** and calls `saveAll()`, which
  re-serialises **the entire store — including the full text of every book
  the user owns** — five `Store.set` JSON.stringify passes per keystroke in
  the renderer, plus a debounced full-file rewrite in the main process.
  With several huge books saved, each keystroke stringifies megabytes.
  This is the exact slowdown §12 promised would not happen, and it grows
  with every book added. (Fix direction in Part C.)

## §10 Data saved
- ✅ Profile/settings, per-track lesson/story/book positions, session results
  with date + wrong keys.
- ❌ Grammar mistakes history — NOT saved (see §5.6).
- 🟡 Achievements — derived on the fly, not saved (cosmetic).

## §11 Phases / §12 Quality rules
- ✅ Phases 1–7 substantially delivered; Phase 8 "short user guide (how to
  install and use, in simple English)" — the README covers install/build for
  a technical reader; **no beginner user guide exists** (see Part B-9).
- 🟡 "No progress is ever lost on closing" — auto-save + sync flush on
  beforeunload (`storage.js`) is solid **unless the data file itself becomes
  corrupt** — see Part B-4: one corrupt write/read can silently wipe
  everything.

---

# PART B — Things nobody thought of (checked in code)

1. **Auto-update — ❌ MISSING.** No `electron-updater` dependency, no update
   check in `main.js`. Every future version requires the user to manually
   download and reinstall. (Data survives reinstall — the data file lives in
   userData — but nobody tells the user that.)
2. **Code signing / SmartScreen — ❌ MISSING.** No certificate configuration
   in `package.json` (no certificateFile/publisherName). The exe is unsigned,
   so every user gets the Windows SmartScreen "Windows protected your PC"
   warning and must click More info → Run anyway. This was discovered live
   during delivery, not planned for.
3. **Backup / export / import of progress — ❌ MISSING.** No export or import
   anywhere (grep over app.js/main.js/preload.js: no hits). If the PC is
   formatted, Windows is reinstalled, or the user buys a new PC, **all
   progress, books and history are gone forever** — the only copy is
   `%APPDATA%\NUMI TYPE\numitype-data.json`, a file the user doesn't know
   exists.
4. **Data-file corruption safety — 🟡 PARTIAL.** Writes ARE atomic
   (tmp + rename, `main.js writeDataFile()`), which prevents half-written
   files. BUT: no backup copy (.bak) is ever kept, and `readDataFile()`
   catches a JSON parse error by silently returning `{}` — the app then
   starts "empty" and the next save **overwrites the corrupt file**,
   destroying the original data with no warning and no recovery path. One
   bad sector / killed process at the wrong moment can erase everything.
5. **Colour-blind safety — 🟡 PARTIAL.** Correct = green text, wrong = red
   text **plus** a light-red background tint in both panels
   (`styles.css` .ch.bad) **plus** a red underline — but the underline exists
   **only in the typed panel** (.typed-panel .ch.bad), not in the reference
   panel. There is no bold/shape difference. For a red-green colour-blind
   user the two panels are not equally readable; the reference panel relies
   on colour + a faint tint only.
6. **Multiple users on one PC — ❌ MISSING.** `settings.userName` is just a
   display name. There are no profiles: two family members sharing one
   Windows account share one progress, one book library, one stats set —
   and either can wipe the other with Settings → Reset. (Separate Windows
   user accounts DO get separate data automatically via userData — but
   nothing in the app or guide says so.)
7. **Urdu phonetic map completeness — 🟡 strong alphabet, real holes.**
   Verified by script against `src/phonetic.js` (50 distinct output chars):
   - ✅ The **full Urdu alphabet is typable**: ا آ ب پ ت ٹ ث ج چ ح خ د ڈ ذ ر ڑ
     ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن و ہ ھ ی ے — plus ئ ؤ ں and all
     aspirates (بھ پھ تھ* جھ چھ دھ* ڈھ* رھ* کھ* گھ لھ* مھ نھ* وھ* — *via the
     `;` = ھ key, and بھ چھ گھ جھ مھ پھ also directly on Shift).
     Both ہ (gol he, U+06C1, key h) and ھ (doachashmee, U+06BE, key ;)
     exist. ة is normalised to ہ in reference text, so it never blocks
     typing (the user just cannot produce ة itself).
   - ❌ **Urdu digits ۰۱۲۳۴۵۶۷۸۹ (U+06F0–06F9) — NOT typable.** In Urdu mode
     digit keys pass through as ASCII 0–9 (`app.js` keydown: `/^[0-9]$/`
     fallback). A reference page containing ۲۰۲۶ can never be typed
     correctly; `keyForChar()` returns null for it, so the next-key guide
     also goes blank. Real Urdu books/newspapers use Urdu digits often.
   - ❌ **All diacritics (اعراب) — NOT typable:** zabar َ (U+064E), zer ِ
     (U+0650), pesh ُ (U+064F), tanween ً ٌ ٍ (U+064B–D), shadda ّ
     (U+0651), sukoon ْ (U+0652), maddah ٰ, and standalone hamza ء
     (U+0621), أ إ. Children's books, Quranic/religious texts and
     dictionaries use these heavily — such a book page is unfinishable.
   - ❌ **Punctuation gaps in Urdu mode:** ؛ (U+061B), colon `:` (the key is
     silently ignored), « », `/`, `( )`, `-`, quotes `" '`, ٪ — none are
     mapped, and in Urdu mode unmapped keys are **swallowed** (keydown
     returns without typing), so any book page containing e.g. a hyphen or
     brackets can never be completed by typing.
   - ❌ The `.` key produces ۔ and `?` produces ؟ — good — but a reference
     text containing a plain ASCII `.` or `?` (common in mixed Urdu/English
     text) is likewise untypable, because `normalize()` does not convert
     them for Urdu targets.
8. **English timed test — ❌ MISSING.** The 1/2/5-minute speed test exists
   **only for Urdu** (`renderSpeedTest()` is Urdu-only; `refreshNav()`
   disables the Speed Test nav item unless the Urdu track is active).
   English users — the ones most likely to face job typing tests — have no
   timed test mode at all. (The plan only promised Urdu tests in §6.4, so
   this is a never-considered gap rather than a broken promise.)
9. **First run / beginner help — 🟡 PARTIAL.** Good empty states exist
   ("No books yet…", "No sessions yet…", Free Write placeholder example).
   But there is **no Help / How-to-use screen anywhere** (no nav item, grep
   "help" = no hits), no first-run walkthrough, and nothing that teaches a
   total beginner what WPM is, how the 2-part screen works, or how to read
   the phonetic chart. The typing screen's only instruction is "click here
   and start typing".
10. **Laptop / numpad / Caps Lock — 🟡 unhandled.** Input uses `e.key`, so
    numpad digits work in English; in Urdu they insert ASCII digits (see 7).
    **Caps Lock is never detected**: in English it makes every letter an
    "error" capital; in Urdu it silently switches every letter to its Shift
    variant (a → آ) — a beginner will think the app is broken. No warning
    exists in either track. AltGr/Ctrl/Alt combos are correctly ignored.
11. **Huge-file import guard — ❌ MISSING.** No size check anywhere:
    `main.js` does `fs.readFileSync` on whatever the dialog returns (the
    dialog even offers an "All files" filter), and pdf-parse then processes
    it fully in memory. A 50 MB (or 500 MB) PDF can freeze or crash the app
    with no message. The paste path is likewise unbounded, and one giant
    book permanently inflates the single data file (see §9 performance).
12. **Print / export a result or certificate — ❌ MISSING.** No print, no
    export of a result report, no certificate. (Certificates were listed as
    a v2 idea in plan §13 — but even saving/sharing a single result is
    impossible; the modal is the only place results live, besides the
    internal session history.)
13. **Sound design — 🟡 PARTIAL.** Only ONE sound exists: a 180 Hz error
    beep (WebAudio oscillator in `beep()`), played when a wrong character
    is typed, and only if the user first turns sound ON in Settings
    (default off). **No key click sound** (promised as a Settings-controlled
    sound in §7), no success/finish sound, no per-sound controls.
14. **Window behaviour — 🟡 PARTIAL.** Minimum size is set (1024×680,
    `main.js`), window is 1280×820. But the application menu is removed
    entirely (`Menu.setApplicationMenu(null)`) and with it the standard
    **zoom controls (Ctrl +/-)** — a user with weak eyes on a small laptop
    screen cannot zoom the UI (only the typing-text font size is adjustable,
    buried in Settings). The fixed 232 px sidebar also eats space at the
    minimum width.
15. **Data left behind on uninstall — 🟡 by design, undisclosed.** The NSIS
    config has no `deleteAppDataOnUninstall`, so uninstalling leaves
    `%APPDATA%\NUMI TYPE\` (data file + Chromium profile incl. the old
    localStorage copy) on the PC forever. Keeping progress across a
    reinstall is genuinely useful — but the user is never told the data
    stays, nor offered a "remove everything" choice.

### Extra defects found while auditing
- **Per-keystroke full-store serialisation** (see §9) — the single biggest
  technical risk; grows worse with every book added.
- **Lesson-pass exploit** (see §5.3) — Finish Now after 1 correct character
  = 100% accuracy = lesson passed + unlocked + counted in Stats.
- **Speed-test WPM dilution:** the Urdu speed test target is the paragraph
  ×3 and the test ends by timer; fine — but `finishTyping()` also records
  speed-test sessions into the same history/weak-key stats as lessons,
  mixing test and lesson statistics (minor).

---

# PART C — Prioritised fix list

## P1 — fix before calling the app truly complete
1. **Untypable-character normalisation for Book Mode (both tracks).**
   Convert curly quotes/dashes/ellipsis to plain characters on import
   (English), and for Urdu targets convert/accept Urdu digits → also add
   Urdu digits to the phonetic map (e.g. on the digit keys in Urdu mode),
   map or strip characters that can never be typed (`: ؛ « » ( ) - /` etc.),
   so **no imported page is impossible to finish**. (Part A §5.5, B-7)
2. **Lesson-pass integrity:** only record a lesson's best/pass (and unlock
   the next lesson) when the lesson text was typed **in full**; a Finish
   Now session may still show a report but must not pass/unlock. (§5.3)
3. **Data safety:** keep a `numitype-data.json.bak` of the last good file;
   if the main file fails to parse, restore from .bak and **tell the user**,
   never silently start empty and overwrite. Add **Export/Import progress**
   (one button each in Settings) so a PC format or new PC is not total
   loss. (B-3, B-4)
4. **Stop serialising the whole store on every keystroke.** Persist only
   the changed key (progress position), and debounce the file write;
   books' full text should be written only when a book is added/deleted,
   not on every character typed. (§9/§12 performance)
5. **Day streak + Dashboard weekly graph + level** — either implement them
   (streak from session dates is ~20 lines; the data already exists) or
   remove them from the plan/promises. As delivered, §5.1 is the most
   visibly under-delivered screen. (§5.1)
6. **Lesson/story counts:** English lessons 14 → ~30 and English stories
   3 → 5, as written in the plan the user approved — or formally re-scope
   the plan with the user. (§5.3, §5.4)

## P2 — important, next version (v1.2)
7. **English timed test mode** (1/2/5 min) mirroring the Urdu one. (B-8)
8. **Missing-punctuation grammar rule** + save Free Write issue history and
   show "rules you break most often" with a recommended lesson. (§5.6, §5.8)
9. **Result report:** add a **Next Page / Next Lesson** button and the
   promised copy-mode grammar notes (missed capitals/punctuation). (§5.7)
10. **Finger guide:** colour/label the on-screen keyboard by finger (both
    tracks), add number row + space, and a toggle to hide the keyboard /
    next-key guide. (§5.3, §6.2)
11. **Urdu completeness:** teach ، ؟ in lessons (they are typable but never
    practised), add a real numbers lesson, and map the common diacritics
    (shadda, zabar/zer/pesh) to keys for religious/children's texts. (§6.3, B-7)
12. **Import size guard:** refuse/warn above e.g. 20 MB with a clear message
    instead of freezing. (B-11)
13. **Caps Lock warning** on the typing screen in both tracks. (B-10)
14. **Colour-blind hardening:** give wrong characters the same underline in
    the reference panel as the typed panel (and/or bold), so colour is never
    the only cue. (B-5)
15. **Help / How-to screen** + a 3-step first-run welcome for total
    beginners, incl. "your data lives in %APPDATA%, reinstalling keeps it,
    separate Windows accounts = separate progress". (B-9, B-6, B-15)

## P3 — nice polish
16. Key click sound + finish sound, with separate toggles; sound on by
    default at low volume. (B-13)
17. Auto-update via electron-updater against the GitHub repo releases, so
    v1.2+ reaches the user without manual download. (B-1)
18. Code signing certificate (removes the SmartScreen warning) — needs a
    paid certificate; at minimum, document the "Run anyway" step in the
    user guide. (B-2)
19. Multiple profiles inside one Windows account (profile switcher on
    Home). (B-6)
20. Export/print a result or a simple completion certificate (was a v2
    idea in plan §13). (B-12)
21. Restore window zoom (menu or Ctrl +/- handler) for small screens /
    weak eyes. (B-14)
22. Fix Lesson 10's lowercase sentence starts in its own text. (§5.3)
23. Grammar Score scaled by text length. (§5.6)

*End of audit. No app code was changed; this file is the only output.*
