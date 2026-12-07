# NUMI TYPE — Website Readiness Audit

**Date:** 2026-12-08 · **App version audited:** 3.1.0 · **Companion document:** `AUDIT-PRODUCT-v3.1.0.md` (only features verified there are treated as real here).
**Question answered:** what exists, what is stale, and what is missing before NUMI TYPE can be launched on a public website with a public download.

**Positioning (agreed):** NUMI TYPE is a **typing tutor + practice software with a grammar coach** for Windows — lessons, speed tests, Endless Mode, Typing Race, Book Mode, Junior Clerk exam preparation, English + Urdu + Roman Urdu. It is **not** a text editor, and the website must not claim editor features (see the Product Audit: Find & Replace, document export and text formatting are MISSING).

---

## 1. Essential launch checklist

| Requirement | Status | Evidence / what is true today |
|---|---|---|
| App Name / branding | ✅ READY | "NUMI TYPE" is consistent in the app, installer, Store config (`com.numitype.app`) and GitHub repo. Tagline in-app: "Typing Trainer". |
| App Logo / icon | ✅ READY | `build/icon.png` — 512×512 RGBA PNG — plus a multi-resolution `build/icon.ico` (16→256 px) used by the installer, window and tray. Website-ready sizes can be exported from the 512 master. A wider horizontal logo lockup (icon + wordmark as one image) does **not** exist yet — minor. |
| App Description | ⚠️ STALE — needs writing | `package.json` description ("…lessons, stories, huge books and a grammar coach") predates v2/v3: no profiles, race, Endless Mode, or Junior Clerk. `README.md` is worse: it says "two tracks" and headlines v1.3.0. No website copy (short + long description) exists. **Needed:** one accurate 1-line, 1-paragraph and full feature description based only on verified features. |
| Real Features | ✅ VERIFIED LIST EXISTS | The Product Audit verified the feature set with tests (96/96 node tests + live probes). Website claims must be limited to its COMPLETE/PARTIAL items — e.g. "works 100% offline", "English + Urdu + Roman Urdu", "Junior Clerk exam test, PASS at 30 WPM" are all true; "export your documents" would be false. |
| Screenshots | ⚠️ EXIST BUT STALE | Real app screenshots exist in `redesign-shots/` (44 shots, 1280×820 + 1024×680, from the **v1.3** redesign) and `v20-shots/` (10 shots, **v2.0**). **No screenshot shows any v3.x screen.** Missing shots listed in §3. |
| Demo Video | ❌ MISSING | No video file exists anywhere in the project (searched .mp4/.webm/.mov — none). |
| Windows Installer | ✅ READY | `release-v310/NUMI-TYPE-Windows-Installer/NUMI-TYPE-Setup-3.1.0.exe` — see Download Center (§2) for size + checksum. |
| Version Number | ✅ READY | 3.1.0, consistent in package.json, the running app (verified by probe) and the release. |
| System Requirements | ⚠️ DERIVED, not vendor-tested | Honest derivation from Electron 33 + build config: **Windows 10 or 11, 64-bit; ~250 MB free disk (installer 87.5 MB); 4 GB RAM recommended; no internet needed except optional update checks.** The app itself is light (measured 3.41 ms/keystroke), but these figures have not been validated on a minimum-spec real PC — the website should present them as "recommended", not guaranteed minimums. |
| Privacy Policy | ❌ MISSING (document) | No privacy policy for NUMI TYPE exists anywhere (the only privacy-policy file in the workspace belongs to a different project). The facts it must state are simple and favourable — see §4. It must be written and hosted before launch. |
| Support / contact | ❌ MISSING | No support email, contact page, or public issue channel exists. The GitHub repo is **private**, so users cannot even file issues. **Needed:** one contact route (email or a public repo/issues page) before launch. |
| Changelog | ⚠️ PARTIAL | `RELEASE-NOTES-v2.0.0.md`, `RELEASE-NOTES-v3.0.0.md`, `RELEASE-NOTES-v3.1.0.md` exist and are accurate; older versions are covered only inside README's history. No single public changelog page exists. Content is ~80% ready; it needs consolidation into one page. |

## 2. Premium website sections

| Section | Status | Notes |
|---|---|---|
| Product Showcase | ⚠️ BLOCKED on screenshots | Copy can be written from verified features today; visuals cannot — current shots predate Endless Mode, the live HUD and Junior Clerk. |
| Download Center | ✅ ASSETS READY | Installer: `NUMI-TYPE-Setup-3.1.0.exe`, **87,526,941 bytes (83.5 MiB)**, released 2026-12-07. **SHA-256: `ce88d1f7c7c94e66ab1da306dee8b314b4b6527d001eeaed9c474925f199d8e2`** (computed 2026-12-08 from the file on disk; `latest.yml` also carries the SHA-512 used by the updater). Still needed on the page: installation instructions (they exist in-app in Help; not as web copy) and a note that the installer is currently **unsigned** (SmartScreen wording) until signing is done. |
| Update Center | ⚠️ PARTIAL | Release notes exist per version. But the in-app auto-updater **cannot fetch from the private GitHub repo** (no token), so a website Update Center would currently be the *only* working update channel — and must be described that way, or the repo must go public first (Product Audit P1-1). |
| Help & Support | ⚠️ PARTIAL | The in-app Help screen is thorough (12 sections incl. Junior Clerk) and can be adapted into web FAQs almost verbatim. No web FAQ, troubleshooting page, or feedback route exists yet. |
| Brand & Trust | ❌ MOSTLY MISSING | No About page, no privacy policy, no terms, no official contact. The strongest trust asset available today is factual: "100% offline, no accounts, no data collection" — true and verifiable from the code (zero renderer network calls). |

## 3. Exact screenshots needed (from the actual v3.1.0 app)

Existing v1.3/v2.0 shots may be reused only for screens that have not changed visually (Settings, Statistics). New captures required, 1280×820 or larger, Midnight theme (plus one Light-theme shot):

1. Home / Dashboard with streak, goal and level visible.
2. Typing screen mid-test with the **live WPM HUD** visible.
3. **Endless Mode** — newspaper paragraph + session HUD.
4. **Junior Clerk** section — document list.
5. Junior Clerk **exam result** showing the PASS verdict.
6. Typing Race in progress.
7. Result report with the per-second WPM graph (Deep Analytics).
8. Book Library with an imported book, page view.
9. Free Write with the Grammar Coach showing an issue + fix.
10. Urdu track typing screen (Nastaliq) — key differentiator shot.
11. Profiles on the Home screen.
12. One Light-theme screen for the showcase rotation.

## 4. What the Privacy Policy must say (facts verified from code)

- NUMI TYPE stores **all** data locally on the user's PC (`numitype-data.json` in the app's userData folder): progress, settings, profiles, imported book texts, Free Write text.
- The app collects **no** personal data, has **no** analytics/telemetry, requires **no** account, and works fully offline.
- The only network activity is the optional update check against GitHub releases, which downloads nothing without the user's confirmation.
- Export/Import of progress is user-initiated and produces a local JSON file.
- Contact for privacy questions: *(to be created — see Support).*

## 5. Release Standard verdict (the user's 9 conditions)

| # | Condition | Verdict |
|---|---|---|
| 1 | Functionality audit complete | ✅ MET — Product Completeness Audit done 2026-12-08; no P0 bugs found. |
| 2 | Critical bugs fixed | ✅ MET — none found (96/96 tests, all live probes pass). P1 items are release-path issues, not app bugs. |
| 3 | Tested on Windows 10/11 | ❌ UNMET — CI builds on windows-latest, but no recorded install-and-use test on real Windows 10 **and** 11 PCs for v3.1.0. |
| 4 | Installer properly works | ⚠️ PARTIAL — installer builds cleanly and earlier versions were delivered by direct link; a fresh, recorded install test of **3.1.0** on a real PC is still outstanding. |
| 5 | Uninstaller properly works | ❌ UNMET — NSIS uninstaller exists by construction; never test-executed and recorded. |
| 6 | Version finalized | ✅ MET — 3.1.0 everywhere. |
| 7 | Download link tested | ⚠️ PARTIAL — direct download links for v3.0.0/v3.1.0 were generated and delivered; there is no website download page yet to test end-to-end. |
| 8 | Privacy policy published | ❌ UNMET — not written, not published. |
| 9 | Screenshots from the actual application | ⚠️ PARTIAL — real screenshots exist but predate v3.x; the 12 shots in §3 are missing. |

**Score: 3 met · 3 partial · 3 unmet.**

## 6. Verdict

### ❌ NOT READY for a public website launch — yet.

The app itself is ready to be shown (verified features, working installer, no critical bugs). The **launch package** is not: a public download today would ship an unsigned installer with a SmartScreen warning, no privacy policy, no support route, stale screenshots, and an auto-updater that cannot reach users while the repo stays private.

### Blocking items (must be done before launch, in order)

1. **Real-Windows test pass** — install v3.1.0 on Windows 10 and Windows 11, use the app, uninstall; record the result. (Needs the user's PC.)
2. **Code-signing** — Microsoft Store submission (cheapest, ~$19, .appx job already in CI) or an OV certificate; removes the SmartScreen warning. (Needs the user's payment + ID.)
3. **Update path decision** — make the GitHub repo public, or commit to website-only manual updates and say so on the site.
4. **Privacy policy** — write from §4 facts and host it (one page).
5. **Support route** — one contact email or public issues page, named on the site.
6. **Fresh screenshots** — the 12 captures in §3 from the real v3.1.0 app.
7. **Website copy** — accurate description + consolidated changelog from the existing release notes; retire the stale README/package wording.
8. **Demo video** (premium, not blocking) — a 60–90 second capture of typing, Endless Mode and a Clerk exam PASS.

Items 4–7 are pure writing/capture work and can be done immediately. Items 1–3 need the user (PC, payment/ID, repo decision) — they are the true launch gate.
