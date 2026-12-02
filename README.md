# NUMI TYPE

A real Windows typing app (Electron) with **two separate tracks**:

- **English Typing** — structured lessons, full stories chapter by chapter, Book Mode
  (import huge books and type them page by page), and a Free Write mode with an
  offline Grammar Coach (spelling + grammar explanations and one-click fixes).
- **Urdu Typing (Phonetic)** — type on the normal English keyboard and Urdu letters
  appear (standard Pakistani phonetic map, shown in-app on the Phonetic Chart screen).
  Its own lessons, stories, Book Mode, 1/2/5-minute speed tests and statistics —
  fully separate from the English track.

The typing screen is the user's 2-part design: reference text on top (letters turn
green/red as you type, current position glows), your typing below, with live WPM,
accuracy, errors, timer and progress. Every position auto-saves (localStorage), so
you always resume exactly where you stopped. Works 100% offline.

## Run it (development)

```
npm install
npm start
```

## Run the logic tests

```
npm test
```

Tests verify the phonetic Urdu map (e.g. keys `s l a m` → سلام), the WPM/accuracy
formula, page splitting, the grammar coach, and that every Urdu text in the app
can actually be typed with the phonetic chart.

## Build the Windows installer (.exe)

**Option A — GitHub Actions (recommended):** push this folder to a GitHub repo and
run the "Build Windows Installer" workflow (`.github/workflows/build-windows.yml`),
or push to `main`. It builds on a real Windows machine and gives you
`NUMI-TYPE-Setup-1.0.0.exe` as a downloadable artifact.

**Option B — on a Windows PC:**

```
npm install
npm run dist
```

The installer appears in `dist/`. It creates a desktop shortcut, a Start Menu
entry and an uninstaller (NSIS).

## Notes

- Persistence uses localStorage (prefix `numitype_`) inside the app — progress,
  books, session history and settings, stored separately per track.
- Book Mode renders only the current page, so very large books stay fast.
  (localStorage has a browser storage cap of a few MB; extremely large libraries
  of many full books may approach it — a SQLite store is the planned v2 upgrade.)
- The Urdu font stack uses 'Noto Nastaliq Urdu' when installed on the PC and
  falls back to Windows' built-in Urdu fonts.
