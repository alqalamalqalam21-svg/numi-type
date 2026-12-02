# NUMI TYPE — FULL PLAN (v2, updated with the user's decisions 2026-12-02)
### A Real Windows Typing App (Electron) — English Typing + Phonetic Urdu Typing
### Lessons, Stories, Huge Books & Grammar Coach
Status: Decisions locked (name, colours, language, Urdu mode). Building starts on the user's final "start" approval.

---

## 1. The Idea (One Line)
A real, installable Windows app where you improve typing speed and accuracy by typing
lessons, full stories and ENTIRE BOOKS page-by-page — in **English AND in Phonetic Urdu,
as two fully separate tracks** — with a Grammarly-style coach for English.
Other apps give only small paragraphs and 1-minute tests. Ours gives huge pages,
two languages, and real learning. That is our difference.

**App name (DECIDED by the user): NUMI TYPE**
**App language / menus (DECIDED): English only**
**Look (DECIDED): modern, best, cool** — see Section 3.1.

## 2. Who Is It For?
- Students and job-seekers who need fast, accurate English typing
- Anyone preparing for typing tests (data entry, clerk, office jobs)
- Pakistani users who need URDU typing for jobs, offices, courts, news, composing —
  but only know the English keyboard (phonetic typing solves exactly this)
- Learners whose English grammar is weak and who want to improve both together
- Home / office users on Windows, including slow PCs and users with no internet

## 3. What the User Will Get (Final Product)
- One installer: `NUMI-TYPE-Setup.exe` — double-click to install
- Desktop icon + Start Menu entry + proper uninstaller
- Opens in its own window — NO browser, NO internet needed (100% offline)
- All progress saved on the PC automatically (local database)
- Works on Windows 10 and 11

### 3.1 Look & Colours (DECIDED: modern, best look, cool)
- Modern dark theme as the main look: deep navy-charcoal background (#0F172A family)
- Cool gradient accents: cyan → teal → violet, used on buttons, progress bars, highlights
- Clean glass-style cards, soft shadows, rounded corners, plenty of space — no clutter
- Correct = green, Wrong = red, Current word = glowing cyan highlight (works in both themes)
- Light theme also available in Settings for daytime use
- Smooth small animations (screen transitions, result celebration) — modern feel, zero lag in typing

## 4. TWO SEPARATE TRACKS — the app's main structure
From the Home screen the user picks one track. Everything is kept SEPARATE —
separate lessons, separate progress, separate stats, separate books:

- **ENGLISH TYPING** — Sections 5.1 to 5.8 below
- **URDU TYPING (PHONETIC)** — Section 6 below

## 5. ENGLISH TYPING TRACK

### 5.1 Home / Dashboard (per track)
- Welcome + today's goal (e.g. 15 minutes / 500 correct words)
- Your level, current WPM, accuracy, day streak, total time practised
- Big buttons: Continue Lesson, Continue Story, Continue Book, Free Write
- Weekly progress graph

### 5.2 THE TYPING SCREEN — the heart of the app (user's 2-part idea)
The screen is split in TWO parts, always in sync:
- **PART 1 (top) — Reference Text:** the paragraph / lesson / story / book page to type.
  Current word highlighted. Letters already typed turn green (correct) or red (wrong).
- **PART 2 (bottom) — Your Typing:** what you are actually typing, shown large and clear,
  with the cursor. Mistakes underlined in red at the moment you make them.
- Live bar on top: **WPM (speed) • Accuracy % • Errors • Time • Progress %**
- Pause / Restart / Change font size buttons. No lag — typing must feel instant.
- When a page/lesson finishes → full Result Report (see 5.7).

### 5.3 Lessons Mode (Learn Typing Step by Step)
Structured course, beginner to advanced — about 30 lessons:
- Stage 1: Home row (a s d f / j k l ;), then top row, then bottom row
- Stage 2: Words, capital letters (Shift), numbers, punctuation (. , ? ! ' ")
- Stage 3: Sentences and short paragraphs, speed building
- A lesson unlocks only when the previous one is passed (e.g. accuracy 90%+)
- Finger guide: an on-screen keyboard showing which finger presses which key

### 5.4 Stories Mode (Type Full Stories)
- A library of interesting English stories, each divided into chapters
- You type chapter by chapter — it feels like reading a book, not taking a test
- Next chapter unlocks when the previous chapter is completed
- Story progress saved — leave today, continue tomorrow from the same line
- Start with 5 built-in stories (more can be added later without an update)

### 5.5 BOOK MODE — our biggest special feature (nobody else has this properly)
- Import ANY long text: `.txt`, `.pdf`, `.docx` files from the user's own computer,
  or paste a huge text directly
- The app automatically splits it into pages (about 200 words per page)
  — a 300-page book becomes Page 1…1500 inside the app, with a page list
- Type page by page. Every page's typed position is saved separately
- Book progress bar: "Book: 42% complete — Page 210 of 500"
- Multiple books can be kept in a personal Library; delete/resume anytime
- This is how a user can type HUGE numbers of pages to build real stamina and speed

### 5.6 Free Write Mode — the Grammarly-style part (English track only)
- A blank writing area where the user types their OWN sentences/essays
- Live checking while typing (offline, built-in rules + dictionary):
  spelling mistakes, capital letter after full stop, small "i" → "I",
  double spaces, repeated words (the the), a/an mistakes, common confusions
  (their/there/they're, your/you're, its/it's), missing punctuation
- Each problem is underlined; clicking it shows: what's wrong, the correction,
  and a SIMPLE explanation of the grammar rule
- One-click "Fix" applies the correction
- A Grammar Score for the piece + a list of rules the user breaks most often,
  so the app can recommend lessons for exactly those weak points

### 5.7 Result Report (after every lesson / page / story chapter)
- WPM, Accuracy %, total errors, time taken, best streak of correct words
- Mistake list: which words and which KEYS were wrong most (e.g. P, Q, Shift)
- Grammar notes from Copy Mode: capitals/punctuation you missed vs the original
- Keyboard heatmap: keys coloured by how many mistakes you made on them
- Buttons: Retry, Next Page/Lesson, Save & Home
- The app AUTO-CREATES a small practice drill for your weakest keys

### 5.8 Statistics / My Progress (per track)
- Graphs: WPM and accuracy over days/weeks
- Total words typed, total time, books finished, lessons finished
- Weak-key history and grammar-weakness history
- Achievements/badges (First Book Finished, 40 WPM, 7-Day Streak, 98% Accuracy…)

## 6. URDU TYPING TRACK — PHONETIC (NEW, added by the user 2026-12-02)
Completely separate from English: its own Home, Lessons, Paragraphs/Stories,
Book Mode, Tests, Stats and saved progress.

### 6.1 What "Phonetic Urdu" means
- The user types on the NORMAL English keyboard, and Urdu letters appear —
  the standard phonetic mapping used in Pakistan (same idea as Urdu phonetic
  keyboards in MS Word / InPage-style phonetic layouts):
  a = ا, b = ب, c = چ, d = د, e = ع, f = ف, g = گ, h = ھ/ح, i = ی, j = ج,
  k = ک, l = ل, m = م, n = ن, o = و, p = پ, q = ق, r = ر, s = س, t = ت,
  u = ؤ/ا, v = ط, w = و, x = ش, y = ے, z = ز — with Shift giving the second
  letter on each key (e.g. Shift+a = آ, Shift+s = ص, Shift+t = ٹ, Shift+d = ڈ,
  Shift+r = ڑ, Shift+h = ح, Shift+k = خ, Shift+x = ث …).
  The FULL final key map will be fixed as one chart in Phase 1 and shown
  inside the app at all times — the user never has to guess a key.
- No Urdu keyboard or Windows language change needed — the conversion happens
  INSIDE the app, key by key, instantly.

### 6.2 Urdu Typing Screen
- Same 2-part design, but built for Urdu:
  PART 1 (top) = reference Urdu text in a beautiful clear Urdu font
  (Noto Nastaliq Urdu, built into the app — works offline).
  PART 2 (bottom) = the user's typed Urdu, appearing right-to-left as Urdu does.
- Typing flows RIGHT-TO-LEFT, the natural Urdu direction.
- Live bar: Speed (Urdu words per minute) • Accuracy % • Errors • Time • Progress %
- On-screen PHONETIC KEYBOARD at the bottom: every key shows BOTH the English
  letter and the Urdu letter it produces; the key lights up as you press it,
  and the next needed key is highlighted as a guide (can be turned off).

### 6.3 Urdu Lessons
- Stage 1: Urdu alphabet in groups on the phonetic map (ب پ ت ٹ ث …) key by key
- Stage 2: Joining letters — Urdu letters change shape when joined; lessons teach
  real joined words, not just single letters (e.g. کتاب، پانی، محبت)
- Stage 3: Words → sentences → paragraphs (iqbal/akhbar style simple Urdu)
- Stage 4: Numbers, Urdu punctuation (۔ ، ؟) and common office words
- Same unlock system: pass a lesson (90%+ accuracy) to open the next

### 6.4 Urdu Paragraphs, Stories & Book Mode
- Built-in Urdu paragraphs and short Urdu stories, chapter by chapter, same as English
- Urdu Book Mode: import Urdu `.txt` (and paste huge Urdu text) — auto-split into
  pages, type page by page, per-page resume, book progress — identical power as English
- Urdu speed tests (1 / 2 / 5 minute) like the tests used for Urdu typing jobs

### 6.5 Urdu Stats (separate)
- Urdu WPM, accuracy, weak KEYS shown on the phonetic keyboard heatmap
  (e.g. "آپ کی سب سے زیادہ غلطی ٹ، ڑ اور آ پر ہوتی ہے" — shown in the app in
  English text with Urdu letters, since menus are English only)
- Auto practice drill for weakest Urdu letters

## 7. Settings (whole app)
- Font size of typing text, dark / light theme, sound on/off (key click, error beep)
- Daily goal setting, user name, reset progress option (per track or full)

## 8. How the Grammar Coach Works (honest scope)
- Version 1 grammar = built-in rule engine + a large English spelling dictionary.
  It works 100% OFFLINE and catches the common mistakes listed in 5.6.
  It is NOT the full paid Grammarly AI — that needs internet and a paid service.
- The plan keeps a clean place for a future online AI grammar upgrade (Version 2)
  if the user ever wants it — the app design will not need to change.
- Urdu track has no grammar coach in v1 (Urdu grammar checking is a separate
  hard problem); it has full spelling-by-comparison in copy mode (every letter
  is checked against the reference text, so mistakes are caught exactly).

## 9. Technology (decided by the user: Electron)
- **Electron** — the same technology as VS Code / Discord Windows apps
- Screens: HTML + CSS + JavaScript (modern, beautiful, fast to build)
- **Local database: SQLite** — progress, books, results saved on the PC
  (stored in the app's AppData folder; survives closing/reinstalling over it)
- **Urdu font built in:** Noto Nastaliq Urdu (free/open licence) embedded in the
  app, so Urdu always renders correctly and offline
- **Phonetic engine:** our own key-map module (one clear mapping table in code) —
  converts English key presses to Urdu characters inside the app
- Packaging: **electron-builder → NSIS installer (.exe)** with icon, desktop
  shortcut, Start Menu entry and uninstaller
- Project folders:
  - `main.js` — app window, menus, file dialogs (Electron main process)
  - `preload.js` — safe bridge between screens and system
  - `src/` — all screens (Home, Typing, Lessons, Stories, Book, Free Write, Stats)
  - `src/engine/` — typing engine, phonetic Urdu engine, grammar engine, stats engine
  - `data/` — built-in lessons and stories (English + Urdu)
  - `build/` — app icon and installer resources
- A Windows build file (GitHub Actions `windows-latest`) will also be prepared so the
  final `.exe` installer is built on a real Windows machine and verified.

## 10. Data That Is Saved (per user, on their PC only — nothing leaves the PC)
- Profile & settings • lesson/story progress (exact position) — per track
- Each book (English or Urdu): its pages + typed position per page + % complete
- Every session result (WPM, accuracy, errors, weak keys, date) — per track
- Grammar mistakes history (English) • achievements

## 11. Building Plan — Phases (each phase checked before the next)
- **Phase 0 — This plan + decisions.** Name NUMI TYPE ✓, modern cool colours ✓,
  English-only menus ✓, Urdu phonetic track added ✓. ⬅ WE ARE HERE
- **Phase 1 — Skeleton + Phonetic Chart:** Electron app opens as a real window;
  Home with the two tracks (English / Urdu); sidebar navigation; all screens exist;
  the final Phonetic Urdu key-map chart fixed and shown; installer builds on Windows.
- **Phase 2 — Typing Engine (English):** the 2-part typing screen fully working —
  live green/red checking, WPM/accuracy/time, pause/restart, result report.
- **Phase 3 — Lessons + Stories (English):** full lesson course + 5 stories with
  unlock system and saved positions.
- **Phase 4 — Book Mode (English):** import .txt/.pdf/.docx + paste, auto
  page-splitting, library, per-page resume, book progress.
- **Phase 5 — Free Write + Grammar Coach (English).**
- **Phase 6 — URDU TRACK:** phonetic engine, right-to-left 2-part typing screen,
  on-screen phonetic keyboard, Urdu lessons, paragraphs/stories, Urdu Book Mode,
  Urdu tests and stats.
- **Phase 7 — Stats + Polish (both tracks):** graphs, heatmaps, weak-key/letter
  drills, badges, settings, themes, sounds.
- **Phase 8 — Final Test + Delivery:** full test of every screen in BOTH tracks,
  fresh install test, then deliver `NUMI-TYPE-Setup.exe` + a short user guide
  (how to install and use, in simple English).

## 12. Quality Rules (checked at every phase)
- Typing must have ZERO visible lag in BOTH languages; letter checking 100% exact
- Urdu rendering must be perfect Nastaliq with correct joining — tested on real
  Urdu paragraphs before the Urdu track is called done
- No progress is ever lost on closing the app (auto-save), in either track
- A huge book (1,000+ pages, English or Urdu) must not slow the app
- Every screen tested before it is called done — nothing half-finished is presented

## 13. Version 2 Ideas (NOT in first build — only if the user asks later)
- Online AI grammar (full Grammarly-level), user accounts / cloud sync,
  multiplayer typing races, certificates, more story packs, Urdu grammar coach

## 14. Decisions — ALL LOCKED (2026-12-02)
1. App name: **NUMI TYPE** ✓
2. Colours/look: **modern, best, cool** (dark navy + cyan/teal/violet gradients) ✓
3. Menu language: **English only** ✓
4. Urdu typing: **YES — separate track, Phonetic Urdu** ✓

**Next step: the user says "start" → building begins at Phase 1.**
