# NUMI TYPE

A real Windows typing app (Electron) with **two separate tracks**:

- **English Typing** — structured lessons, full stories chapter by chapter, Book Mode
  (import huge books and type them page by page), timed speed tests, and a Free Write
  mode with an offline Grammar Coach (spelling + grammar explanations and one-click fixes).
- **Urdu Typing (Phonetic)** — type on the normal English keyboard and Urdu letters
  appear (standard Pakistani phonetic map, shown in-app on the Phonetic Chart screen).
  Its own lessons, stories, Book Mode, 1/2/5-minute speed tests and statistics —
  fully separate from the English track.

The typing screen is the user's 2-part design: reference text on top (letters turn
green/red as you type, current position glows), your typing below, with live WPM,
accuracy, errors, timer and progress. Every position auto-saves, so you always
resume exactly where you stopped. Works 100% offline. A built-in **Help** screen
(sidebar → Help) explains everything in simple English.

## What's new in v1.3.0 (the design release)

A complete UI/UX redesign to a premium Windows desktop standard — same app,
same features, same data; only the presentation changed:

- **One design system** (CSS variables in `src/styles.css`): solid deep-navy
  surfaces, a single cyan primary accent, and the brand gradient reserved for
  the logo mark, primary buttons and progress fills. Segoe UI type scale,
  4/8-point spacing scale, consistent radii, buttons, inputs, tables, modals,
  focus rings and themed scrollbars. Dark and light themes both follow it.
- **Professional shell**: grouped sidebar (Main / Practice / Tools / App)
  with a consistent inline-SVG icon set — no emoji navigation — a clear
  active indicator, and a collapsible icon rail; a top bar with the current
  page title and track badge; a slim status bar (version, track, live
  save state).
- **Every screen redesigned**: Lessons, Stories and Books are now clean
  list rows with status, progress and actions instead of card walls; the
  typing screen is calmer (quiet instrument strip, reference panel vs.
  darker inset typing well, refined on-screen keyboards with the finger
  guide integrated); proper empty states; caps-lock / update / recovery
  messages restyled as system notices and banners.
- **Confirmation dialogs** for destructive actions (delete book, reset a
  track or everything, import-overwrite) in one consistent modal style.
- Layouts verified by screenshot at 1280×820 and at the 1024×680 minimum
  window size (see `redesign-shots/`); no horizontal scrolling at either.

## What's new in v1.2.0 (the audit-fix release)

Every P1 and P2 item from the full audit (`AUDIT.md`) is fixed, plus keyboard
sounds the user asked for:

- **No book page can be impossible to finish (P1-1).** Imported/pasted book
  text is normalised per track: curly quotes → straight quotes, em/en dashes
  → `-`, ellipsis → `...`, PDF ligatures (ﬁ) → plain letters, non-breaking
  spaces → spaces. For Urdu, Arabic diacritics (zabar/zer/pesh/tanween/
  shadda), tatweel and standalone hamza are stripped at import, and ASCII /
  Arabic-Indic digits become Urdu digits. The phonetic map grew: number keys
  type **Urdu digits ۰۱۲۳۴۵۶۷۸۹** (Shift+number keeps the usual symbols),
  `=` types ؛, `+` types ٪, `<`/`>` type « », and `: ( ) - / ' "` and the
  other symbols type as themselves. A torture test proves every character
  that survives normalisation is typable.
- **Lesson-pass integrity (P1-2).** A session only *counts* (recorded in
  Statistics) when at least **95%** of the text was typed, and it only
  *passes* (best score saved, next lesson/chapter/page unlocked or marked
  done) at **90%+ accuracy**. "Finish Now" before 95% shows a report marked
  **"Practice — not counted"** and records nothing. Typing 1 character for
  100% no longer passes anything.
- **Data safety (P1-3).** The data file now has a rotating backup
  (`numitype-data.json.bak`, refreshed before each save replaces the main
  file). If the main file is ever corrupt, the app restores the backup by
  itself and shows a notice — it never silently starts empty. Settings has
  **Export Progress** and **Import Progress** buttons (a PC format or a new
  PC is no longer total loss; the current data is backed up before import).
- **No more per-keystroke lag (P1-4).** Book typing state (page positions)
  now lives in its own small store key, and persistence is per-key: a
  keystroke saves only the small progress data that changed — book texts
  are written only when a book is added or deleted.
- **Dashboard completed (P1-5).** Per track: 🔥 **day streak** (from your
  session dates), ⭐ **level** (1 level per 1,000 correct words, with
  progress to the next), and a **This Week** graph (words + minutes per
  day, last 7 days). A 7-Day Streak badge was added to Statistics.
- **Content completed (P1-6).** English lessons **14 → 28** (number row,
  punctuation combos, common words, proverbs, paragraphs, a job
  application…; Lesson 10's lowercase sentence starts fixed) and English
  stories **3 → 5** (two new 3-chapter stories).
- **English timed tests (P2-7)** — 1/2/5-minute speed tests, like Urdu's.
- **Grammar Coach (P2-8)** — new *missing end punctuation* rule, every issue
  now carries a rule name, and Free Write **remembers your mistakes**:
  "Rules You Break Most Often" is shown in Free Write and in Statistics.
- **Result Report (P2-9)** — a working **Next Lesson / Next Chapter / Next
  Page / Next Paragraph** button after a pass, copy-mode **grammar notes**
  (capitals and punctuation you missed vs the original), and a clear
  counted / passed / practice status.
- **Finger guide (P2-10)** — the on-screen keyboard now includes the number
  row and space bar, and every key is colour-banded by the **finger** that
  presses it, with a legend (both tracks).
- **Urdu practice (P2-11)** — a new lesson practises **، and ؟** in real
  sentences, and a new **Urdu digits lesson** teaches ۰۱۲۳۴۵۶۷۸۹ itself.
- **Caps Lock warning (P2-12)** — detected live on the typing screen in
  both tracks; in Urdu mode (where Caps Lock silently flips every letter
  to its Shift form) the warning is prominent.
- **Help screen (P2-13)** — sidebar → Help: how everything works, where
  your data lives, backup/new-PC steps, in simple English.
- **Import size guard (P2-14)** — book files over **20 MB** or extracted
  text over **5 million characters** are refused with a clear message
  (split the book into parts) instead of freezing the app; paste and .txt
  paths are guarded the same way.
- **Auto-update (P2-15)** — the packaged app checks the GitHub releases of
  `alqalamalqalam21-svg/numi-type` on startup (electron-updater) and shows
  a gentle **Download / Later** prompt; Settings has a manual "Check for
  Updates" button. Nothing downloads without the user asking.
  ⚠️ **Caveat:** that repo is currently **private**, and GitHub auto-update
  from a private repo needs an access token — so update checks will only
  start finding releases once the repo is made public or a token is
  provided. The mechanism is fully in place either way.
- **Keyboard sounds (user request)** — a soft mechanical **click** for each
  correct key, a gentle low **error sound** for a wrong key, and a small
  **success chime** when a session is counted. All sounds are synthesised
  with WebAudio (no audio files). Settings has separate toggles for key
  sounds and error sounds plus a volume slider; key clicks are ON by
  default.

**Still unsigned:** the installer is not code-signed (a signing certificate
is a paid product). Windows will show the SmartScreen "Windows protected
your PC" message on first install — click **More info → Run anyway**. This
is documented, not hidden.

## Earlier releases

- **v1.1.0** — custom app icon; PDF/DOCX book import; embedded Noto
  Nastaliq Urdu font; file-backed saving in
  `%APPDATA%\NUMI TYPE\numitype-data.json` (v1.0 localStorage data migrates
  automatically on first run).
- **v1.0.0** — first complete build: both tracks, 2-part typing screen,
  lessons/stories/Book Mode, grammar coach, phonetic Urdu.

## Run it (development)

```
npm install
npm start
```

## Run the tests

```
npm test
```

This runs three suites:
- `test/run-tests.js` — phonetic Urdu map (keys `s l a m` → سلام), the
  WPM/accuracy formula, page splitting, the grammar coach, and proof that
  every Urdu text in the app can be typed with the phonetic chart.
- `test/run-tests-v11.js` — PDF/DOCX/TXT extraction against fixtures with
  known English + Urdu text (`test/fixtures/`, regenerated by
  `python3 test/make_fixtures.py`), the storage shim (migration, debounced
  persist, sync flush, browser fallback), the icon files, and the embedded
  font.
- `test/run-tests-v12.js` — the v1.2 audit fixes: the untypable-character
  torture test, the 95%/90% pass gate, day-streak/level/weekly maths,
  content counts (28 lessons / 5 stories), Urdu ، ؟ + digits coverage, the
  data store (.bak rotation, corruption recovery, per-key saves,
  export/import validation), the import size guard, the missing-punctuation
  grammar rule, and copy-mode grammar notes.

A headless Electron smoke test (boots the real app and verifies the
file-backed store, bridges, sounds and the embedded font) can be run with:

```
xvfb-run -a npx electron --no-sandbox test/smoke-electron.js   # Linux/Xvfb
```

## Build the Windows installer (.exe)

**Option A — GitHub Actions (recommended):** push this folder to a GitHub repo and
run the "Build Windows Installer" workflow (`.github/workflows/build-windows.yml`),
or push to `main`. It builds on a real Windows machine and gives you
`NUMI-TYPE-Setup-1.2.0.exe` as a downloadable artifact — together with
`latest.yml` and the `.blockmap` file that auto-update needs.

**Option B — on a Windows PC:**

```
npm install
npm run dist
```

The installer appears in `dist/`. It creates a desktop shortcut, a Start Menu
entry and an uninstaller (NSIS), all with the NUMI TYPE icon.

## Notes

- Book Mode renders only the current page, so very large books stay fast.
- Your data file lives at `%APPDATA%\NUMI TYPE\numitype-data.json` with its
  backup at `numitype-data.json.bak`. Reinstalling the app keeps your data;
  different Windows user accounts get fully separate data automatically.
- The app icon can be regenerated with `python3 build/make-icon.py`.
- Nothing leaves the PC: all data stays in the local data file above.
