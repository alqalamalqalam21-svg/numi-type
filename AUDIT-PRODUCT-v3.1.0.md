# NUMI TYPE — Product Completeness Audit (v3.1.0)

**Date:** 2026-12-08 · **Scope:** read-only inspection + live testing of the app at commit `1528d8f` (v3.1.0). No source code was modified.
**Method:** full source read (main.js, preload.js, lib/, src/), package.json review, all node test suites executed, and three headless Electron probes run against the real app (smoke, modes, profiles, typing-performance). Statuses are only claimed where evidence exists.

**Positioning used for judgement (agreed with the user):** NUMI TYPE is a **typing tutor + practice software with a grammar coach** — not a general text editor. Editor-only checklist items are still scored factually (present or not); NOT APPLICABLE is used only where the tutor positioning genuinely makes an item irrelevant.

---

## A. Product Overview

NUMI TYPE teaches and measures typing on Windows. It has three tracks — English Typing, Urdu Typing (phonetic keyboard → Urdu script, Nastaliq), and Roman Urdu Typing — and offers:

- Structured lessons (28 English, 8+ Urdu script, 10 Roman Urdu), stories in chapters, and a Book Library (import .txt/.pdf/.docx up to 20 MB, or paste text; type page by page with resume).
- Timed Speed Tests (user-chosen minutes, plus a Ctrl+Alt+T 30-second quick test), Game Modes (Time Attack, Word Sprint, Quotes, Code, Sudden Death, Smart Practice from weak keys), Typing Race vs AI, Ghost Race, and Deep Analytics.
- **Endless Mode** (v3.0): 62 built-in newspaper-style paragraphs that auto-advance, with a live WPM HUD and a whole-session report.
- **Junior Clerk section** (v3.1): 16 professional letters / official documents / test passages and a 5- or 10-minute exam test judged PASS at ≥30 net WPM.
- **Free Write** (English): a plain-text writing box with an offline, rule-based Grammar Coach (150+ misspelling dictionary + grammar rules, explanations, one-click fixes, grammar score).
- Multiple user profiles, 5 themes, keyboard sound packs, daily goal, streaks, levels, achievement badges, full statistics history, export/import of progress, and an auto-update mechanism.

Everything runs 100% offline; all data stays on the user's PC.

## B. Technology Overview

| Layer | Facts (from package.json / source) |
|---|---|
| Runtime | Electron 33.2.0 (Chromium 130), Node main process |
| Language | Plain JavaScript (no TypeScript, no framework); renderer is hand-written DOM code (`src/app.js`, 2,146 lines) |
| Main process | `main.js` (232 lines): window, tray, global shortcut, Win11 Mica, IPC, auto-update |
| Bridge | `preload.js` with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`; CSP `default-src 'self'` in index.html |
| Storage | Single JSON file `userData/numitype-data.json` via `lib/datastore.js` — atomic writes, rotating `.bak` backup, corruption recovery, per-key saves |
| Dependencies (runtime) | electron-updater 6.x, mammoth (docx), pdf-parse (PDF) — only 3 |
| Book extraction | `lib/extract.js` (.txt/.pdf/.docx), 20 MB cap |
| Build | electron-builder 25: NSIS installer (x64) + Microsoft Store .appx; CI on `windows-latest` (GitHub Actions) |
| Tests | 96 node tests (7 suites) + Electron probes (smoke / modes / profiles / typing-perf / shots) |
| Version | 3.1.0 (package.json, preload bridge and UI all agree — verified by smoke probe) |

## C. Feature Inventory — the 42-point scorecard

### 1. Core typing (8)

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Text editor | **PARTIAL** | Free Write is a plain textarea with live grammar checking and auto-save (app.js `renderFreeWrite`); the typing screens are copy-typing only, by design. No rich editor exists. |
| 2 | Copy / Cut / Paste | **PARTIAL** | Native in Free Write and the book-paste box; deliberately disabled inside typing tests (key handler ignores Ctrl combos, app.js:808) so scores stay honest. |
| 3 | Undo / Redo | **PARTIAL** | Backspace corrects inside tests; the Free Write textarea has native undo. No app-level undo/redo anywhere. |
| 4 | Auto Save | **COMPLETE** | Per-key saves (main.js `numi:save-keys`), status bar shows "All changes saved"; every position/book page resumes exactly. Verified in smoke + modes probes. |
| 5 | Open and Save files | **PARTIAL** | Opens .txt/.pdf/.docx as books; progress Export/Import as JSON. But Free Write text cannot be saved to a file, and there is no "Save As" for documents. |
| 6 | Find & Replace | **MISSING** | No find or replace exists anywhere in the app (full-source grep). |
| 7 | Export documents | **MISSING** | Written text cannot be exported to TXT/DOCX/PDF. Only progress JSON export and a "Print Result" report exist. |
| 8 | Word count | **PARTIAL** | Results/statistics show words typed per session and totals; Free Write shows only a grammar score and issue count — no live word/character count while writing. |

### 2. Advanced features (6)

| # | Item | Status | Evidence |
|---|---|---|---|
| 9 | WPM and accuracy | **COMPLETE** | Live HUD (WPM, accuracy, errors, time) on every typing screen incl. Endless session totals; gross/net WPM in results. Perf probe verified live values update correctly. |
| 10 | Error detection | **COMPLETE** | Per-character colouring, wrong-word tint, wrong-key analytics, keyboard heatmap, weak-bigram Smart Practice, grammar issue detection in Free Write. |
| 11 | Text formatting | **MISSING** | No bold/italic/underline or document formatting anywhere. (Typing font, size and caret style are display settings, not document formatting.) |
| 12 | Keyboard shortcuts | **PARTIAL** | Fixed set works: Esc restart, Tab+Enter restart, Ctrl+Alt+T quick test (global), Ctrl +/−/0 zoom. They are **not customizable**. |
| 13 | Multiple documents | **PARTIAL** | A Book Library holds many books and Free Write holds one text, but only one document is open at a time — no tabs. |
| 14 | Recent files | **MISSING** | No recent-files list. (The library permanently lists all imported books, which partly covers the need.) |

### 3. Typing practice (6)

| # | Item | Status | Evidence |
|---|---|---|---|
| 15 | Beginner lessons | **COMPLETE** | 28 graded English lessons from single-row drills to paragraphs; separate Urdu-script and Roman Urdu lesson sets. |
| 16 | Home row practice | **COMPLETE** | Lessons 1–4 are exactly home-row left/right/both-hands/words (`asdf jkl;`). |
| 17 | All keys practice | **COMPLETE** | Top/bottom rows, capitals, numbers, number-row drill, punctuation, quotes, pangrams (Lessons 5–28). |
| 18 | Timed tests | **COMPLETE** | Speed Test with chosen duration, 30-second quick test, Junior Clerk exam at fixed 5/10 minutes with countdown. |
| 19 | Progress tracking | **COMPLETE** | Full session history, per-second WPM graphs, consistency, streaks, levels, weekly data, per-profile separation (profiles probe PASS). |
| 20 | Difficulty levels | **PARTIAL** | Difficulty is implicit — lesson sequence, race AI tiers (36/50/64 WPM), Smart Practice — but there is no explicit Beginner/Intermediate/Advanced selector. |

### 4. Languages (5)

| # | Item | Status | Evidence |
|---|---|---|---|
| 21 | English support | **COMPLETE** | Full track: lessons, stories, books, tests, clerk pack, Free Write. |
| 22 | Urdu support | **COMPLETE** | Two forms: Urdu script via phonetic keyboard, and a Roman Urdu track; each with own lessons/stories/books/stats. |
| 23 | RTL support | **COMPLETE** | Embedded Noto Nastaliq Urdu font loads (smoke probe verified); v2.0.1 shaping fix intact (colour-only spans, no breaking boxes); Urdu normalisation makes every surviving character typable (node torture tests). |
| 24 | Keyboard layouts | **PARTIAL** | One Pakistani phonetic Urdu layout + English QWERTY. No alternative layout choice (e.g. standard Urdu keyboard) and no layout switcher. |
| 25 | Unicode support | **COMPLETE** | Import normalisation handles curly quotes, dashes, ligatures, Arabic diacritics and both digit sets; torture tests prove typability. |

### 5. UI / UX (6)

| # | Item | Status | Evidence |
|---|---|---|---|
| 26 | Professional dashboard | **COMPLETE** | Home + Dashboard with goal ring, streak, level, weekly chart, continue cards, profile card. |
| 27 | Clean navigation | **COMPLETE** | Grouped sidebar (Main/Practice/Tools/App), consistent inline-SVG icons, collapsible rail, top bar + status bar. |
| 28 | Light / Dark theme | **COMPLETE** | 5 themes: Midnight, Dracula, Matrix, Nord, Light. |
| 29 | Settings page | **COMPLETE** | Name, theme, font size, daily goal, typing feel (font/caret/line spacing/Zen), tray, sounds, backup/restore, updates, per-track reset. |
| 30 | Responsive layout | **PARTIAL** | Fixed minimum window 1024×680; layout verified by screenshot at 1024×680 and 1280×820 (v1.3 shot set) and Ctrl-zoom steps exist. It is a desktop window layout, not fluid responsive design. |
| 31 | Error handling | **COMPLETE** | Friendly errors for oversized/unreadable book files, extraction failures, data-corruption recovery banner, confirmation modals for all destructive actions, proper empty states. |

### 6. Data and security (5)

| # | Item | Status | Evidence |
|---|---|---|---|
| 32 | Local storage | **COMPLETE** | File-backed store in userData; smoke probe verified a write round-trips to `numitype-data.json`. |
| 33 | Backup and restore | **COMPLETE** | Automatic rotating `.bak`; Export/Import Progress with validation and pre-import backup (datastore.js, Settings UI). |
| 34 | Offline support | **COMPLETE** | No network calls exist in renderer/lib code (full-source grep: zero fetch/XHR/WebSocket). Only the optional update check contacts GitHub. |
| 35 | Data privacy | **COMPLETE** | No telemetry, no analytics, no accounts, no data leaves the PC except the update check. CSP `default-src 'self'`; sandboxed renderer. |
| 36 | Crash recovery | **COMPLETE** | Atomic tmp+rename writes; corrupt main file auto-restores from `.bak` and tells the user (datastore design + node tests + recovery banner in app.js). |

### 7. Windows readiness (6)

| # | Item | Status | Evidence |
|---|---|---|---|
| 37 | Windows 10 / 11 support | **PARTIAL** | Built and CI-tested on `windows-latest`; Win11 Mica + tray + global shortcut code present; Win10 fallback colour path exists. **UNVERIFIED on a real Windows PC in this audit** (headless Linux environment) — no install/run test on physical Windows was performed here. |
| 38 | EXE installer | **COMPLETE** | `NUMI-TYPE-Setup-3.1.0.exe`, 87,526,941 bytes, NSIS x64, built by CI run for v3.1.0. |
| 39 | App icon | **COMPLETE** | `build/icon.png` 512×512 RGBA + multi-resolution `icon.ico` (16→256), used for window, installer, uninstaller and tray. |
| 40 | Uninstaller | **PARTIAL** | NSIS uninstaller is generated and branded (`uninstallDisplayName`, uninstaller icon), but its execution on a real Windows machine is **UNVERIFIED** in this audit. |
| 41 | Version information | **COMPLETE** | 3.1.0 consistent in package.json, preload bridge (smoke probe read "3.1.0"), sidebar and status bar. |
| 42 | Update mechanism | **PARTIAL** | electron-updater fully wired (check/download/install prompts, `latest.yml` published with each release) **but the GitHub repo is currently PRIVATE, and private-repo release feeds need an access token — so end-user auto-update cannot actually fetch updates today** (admitted in main.js comment). Mechanism complete; delivery path blocked. |

### Scorecard totals (42)

| Status | Count |
|---|---|
| COMPLETE | **25** |
| PARTIAL | **13** |
| BROKEN | **0** |
| MISSING | **4** (Find & Replace, Export documents, Text formatting, Recent files) |
| UNVERIFIED (standalone) | 0 — two items carry an unverified aspect inside PARTIAL (#37, #40) |
| NOT APPLICABLE | 0 |

## D. Missing Features (beyond the scorecard)

1. **Document export** — Free Write text and typed documents cannot be saved out as TXT/DOCX/PDF.
2. **Find & Replace** — absent everywhere, including the Book Library and Free Write.
3. **Live word/character count** in Free Write.
4. **Explicit difficulty selector** for tests/practice.
5. **Alternative Urdu keyboard layout** (only the phonetic layout exists).
6. **Customizable shortcuts.**
7. **A demo video and current screenshots** — website assets, covered in the Website Readiness Audit.

## E. Bugs and Problems (only verified findings)

1. **Auto-update cannot reach users (functional gap).** Repo is private; electron-updater has no token, so "Check for Updates" will silently find nothing for installed users. Evidence: main.js `setupAutoUpdate` comment + code path. Severity: medium — v3.1.0 users must be sent a manual link, as was done for v3.0/v3.1.
2. **One large keystroke spike in the perf probe.** On a 2,000-character target the average keystroke cost was **3.41 ms**, but the single worst keystroke measured **371.6 ms** (one-off spike, likely first-render/GC in the headless probe). Not reproduced as a pattern; worth watching on long targets. Severity: low.
3. **README is stale.** It describes "two tracks" and presents v1.3.0 as the latest release; it does not mention Roman Urdu, profiles, Endless Mode, or Junior Clerk. Documentation bug only.
4. **package.json description is stale** in the same way (no Endless Mode / Junior Clerk / race). This text surfaces in installer metadata.
5. **Installer is unsigned** (no code-signing certificate configured; see SIGNING.md). On real Windows this produces a SmartScreen "unknown publisher" warning. Not a code bug — a release/trust gap, verified from build config (no `CSC_LINK` in CI config).
6. **No real-Windows install/uninstall test evidence exists** for v3.1.0 in this environment — CI builds on windows-latest and all in-app probes pass, but nobody has installed 3.1.0 on a physical Windows 10 and Windows 11 PC and run the uninstaller as part of this audit.

No functional bug was found in the tested feature set: **96/96 node tests pass, check-ids 125/125, smoke probe PASS, modes probe 23/23 PASS, profiles probe PASS, typing-perf probe PASS** (span classes, error counting, backspace restore, live HUD values, resume all correct).

## F. UI/UX Evaluation

- **Navigation:** grouped sidebar with icons + labels, collapsible to a rail; every feature is ≤2 clicks away. Consistent across all 15 screens.
- **Visual consistency:** one CSS-variable design system, single accent, 5 complete themes; modals, empty states and notices share one style. The typing screen follows the Monkeytype pattern (quiet stat strip, gliding caret, word tint) since v3.0.
- **Workflow:** resume-anywhere (lessons, stories, book pages, Free Write text) is the strongest UX property; nothing is lost by closing the app mid-test.
- **Accessibility:** zoom steps (Ctrl +/−/0), font-size slider 20–36 px, caret styles, Zen mode, caps-lock notice. Gaps: no screen-reader labelling pass beyond basic aria-labels, no high-contrast theme beyond Light/Nord.
- **Weak spots:** Free Write looks like an editor but lacks editor basics (word count, export) — users may expect more from it; difficulty is never labelled, so new users must discover the lesson ladder themselves.

## G. Product Completeness Scores

| Category | Score | Reasoning |
|---|---|---|
| Functionality | **7/10** | The tutor core is deep and complete (lessons, tests, race, endless, clerk exam, books, grammar coach). Points lost for the missing editor basics (find & replace, document export, formatting) and no difficulty selector. |
| User experience | **8/10** | Consistent design system, resume-anywhere, helpful empty states and confirmations. Lost points: Free Write expectations gap, unlabelled difficulty. |
| Reliability | **9/10** | Atomic storage with backup + auto-recovery, 96 automated tests + 4 live probes all passing, graceful error paths. No crash was produced in testing. |
| Performance | **8/10** | 3.41 ms average keystroke on a 2,000-char target; per-key saves keep typing light; app window ready within ~1.2 s in the headless probe. One 371 ms single spike observed; RAM usage on Windows UNVERIFIED. |
| Security | **8/10** | Sandboxed renderer, context isolation, strict CSP, zero telemetry, zero renderer network calls, local-only data. Lost points: unsigned installer (trust) and update feed dependent on a private repo. |
| Windows readiness | **6/10** | Proper NSIS installer, icon, shortcuts, tray, Mica, Store .appx config. Lost points: unsigned (SmartScreen), auto-update blocked by private repo, install/uninstall on real Windows 10/11 not verified in this audit. |

## H. Recommended Roadmap

### P0 — Critical
- *None found.* No crashes, data-loss paths, or broken core features were reproduced. (This is a finding, not an omission: all suites and probes pass.)

### P1 — Essential
1. **Fix the update path** — make the GitHub repo public *or* ship a token-free update feed, so installed users actually receive v3.2+. Value: every future fix depends on it. Complexity: low (repo setting / release plumbing), no app code change.
2. **Code-sign the installer** (Microsoft Store route ~$19 one-time remains the cheapest, per SIGNING.md; the .appx CI job already exists). Value: removes SmartScreen warning — the single biggest trust blocker for public download. Complexity: low–medium; needs the user's own payment + identity.
3. **Real-Windows verification pass** — install v3.1.0 on physical Windows 10 and 11, run installer → app → uninstaller, record results. Value: converts #37/#40 from PARTIAL to verified before any public launch. Complexity: low; needs a real PC (the user's).

### P2 — Professional improvements
4. **Free Write basics:** live word/character count + Export to TXT (DOCX/PDF later). Value: closes the editor-expectation gap cheaply. Complexity: low.
5. **Refresh README + package description** to v3.1 reality. Complexity: trivial.
6. **Explicit difficulty labels** (Beginner/Intermediate/Advanced tags on lessons and test presets). Complexity: low–medium.
7. **Find in text** for Book Library/Free Write (find-only first; replace is riskier). Complexity: medium.

### P3 — Optional
8. Customizable shortcuts; alternative Urdu keyboard layout; document tabs; recent-files list; high-contrast theme. Each is useful to a minority of users; none blocks the tutor positioning.

---

*Evidence index: `npm test` → 18+15+28+7+6+12+10 = 96 PASS (2026-12-08); `node test/check-ids.js` → 125/125; `test/smoke-electron.js` → SMOKE OK (version 3.1.0, file-backed store, Nastaliq font); `test/modes-electron.js` → 23/23; `test/profiles-electron.js` → PASS; `test/typing-perf-electron.js` → avg keystroke 3.41 ms, worst 371.6 ms, all functional checks true. Probes were run read-only against throwaway userData folders; nothing was committed or changed.*
