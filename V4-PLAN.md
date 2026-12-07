# NUMI TYPE — v4.0 Plan
_Banaya gaya: 8 December 2026 — user ki nayi baaton + audit reports ki roshni mein_

## User ki nayi baatein (8 Dec 2026)

1. **Roman Urdu REMOVE** — Roman Urdu track khatam. (Urdu script track rahega.)
2. **Lessons TypingClub / EduClub style** — level-by-level structured lessons: har level mein naye keys, stars (1–3), aage badhne ke liye pehla level clear karna zaroori, progress map.
3. **Book Mode REMOVE** — PDF/Word import wala mode khatam.
4. **Typing shuru hote hi sab minimize** — sidebar, header, baqi sab chhup jaye; sirf typing wala hissa screen par rahe. Khatam par sab wapas.
5. **Monkeytype wala test system:**
   - Words mode: kitne words type karne hain (10 / 25 / 50 / 100 / apni marzi)
   - Time mode: apni marzi ka time (15s / 30s / 60s / 120s / custom)
   - Punctuation ON/OFF (.,!? waghera shamil ya nahi)
   - Numbers ON/OFF
   - Custom text: user apna khud ka text daal kar practice kar sake
   - Quick restart (Tab+Enter) aur result screen Monkeytype jaisi (WPM, accuracy, graph)
6. **Online login + Cloud** — user account (email/Google login), data cloud par bhi save ho aur PC par bhi (dono sync). Doosre PC par login karne se apna progress wahan bhi mile.
7. **Games TypeRush style** — Typing Race ki look bilkul TypeRush jaisi: track par gaariyan, smooth animation, race wali feeling. Ab wali sada look khatam.
8. **Profile Monkeytype jaisa professional** — profile page par: total tests, average/best WPM, accuracy, time typing, streak, WPM graph (dinon ke hisab se), recent results ki table.

## Audit se aayi cheezein (pehle wale paste + reports se)

9. **Auto-update ka masla (P1)** — cloud/login ke saath update ka rasta bhi theek hoga; warna website se download wala system final hoga (Phase 4 mein faisla).
10. **Privacy Policy** — website se pehle tayyar (cloud aane ke baad policy mein data wali baat saaf likhi jayegi).
11. **Support/contact** — website aur app dono ke liye aik email/contact tareeqa.
12. **README/description purani hai** — nayi wording v4 ke mutabiq.
13. Jo 4 editor cheezein missing thi (Find & Replace, Export, Formatting, Recent Files) — NUMI tutor hai, ye **nahi** add hongi; lekin Custom Text (point 5) us kami ka asal jawab hai.

## Kaam ke phases

### Phase 1 — Safai aur Focus (v4.0 ki bunyad)
- Roman Urdu track remove; Book Mode remove (code + menu + data saaf).
- Typing shuru hote hi full-focus: sab UI minimize, sirf typing area. Esc se wapas.

### Phase 2 — Monkeytype Test System
- Words mode / Time mode / Custom time / Punctuation on-off / Numbers on-off / Custom text.
- Test settings upar chhoti si bar mein (Monkeytype style) — click se badlein, page reload nahi.
- Result screen: bara WPM + accuracy + per-second graph.

### Phase 3 — TypingClub Style Lessons
- Lesson path: levels ki line/map, har level 1–3 stars, lock/unlock system.
- English lessons naye structure mein; Urdu script lessons bhi isi path mein.

### Phase 4 — TypeRush Race + Professional Profile
- Race ki nayi look: track, gaariyan, live positions, finish par podium-style result.
- Profile page: Monkeytype style stats, graphs, history table, streak.

### Phase 5 — Online Login + Cloud Sync
- Login system (email + Google) — is ke liye aik free cloud service (Firebase/Supabase) ka account banana hoga; **account user ke naam par hoga, is step par user ki madad chahiye hogi** (email/OTP).
- Data pehle PC par, phir cloud sync; offline par bhi app chalegi, net aate hi sync.
- Privacy policy isi ke mutabiq final hogi.

### Phase 6 — Testing + Release
- Saare purane tests + har nayi cheez ke tests. Koi purani cheez na toote (khaas taur par Urdu Nastaliq aur Junior Clerk pack).
- Windows par user ka apna install test (release standard ki shart).
- Phir website ke assets (screenshots v4 ke, demo video) aur website.

## Faisle jo user ke hain
- Cloud service ka account (Phase 5 ke waqt) — email/OTP user dega.
- Installer signing / Microsoft Store (~$19) — website launch se pehle faisla.
- GitHub public karna hai ya website-only download — Phase 6 se pehle faisla.

## Status
- Ye plan user ki review ke liye hai. **User ke "shuru karo" kehne par hi Phase 1 se kaam shuru hoga.**
- Current app v3.1.0 waisi hi rahegi jab tak v4.0 tayyar na ho.
