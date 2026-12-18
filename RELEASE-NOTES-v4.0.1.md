# NUMI TYPE v4.0.1 — Release Notes

_A small fix, reported by the user on 2026-12-18._

## Fixed
- **Red mark now clears when you correct a word.** Before, a letter typed wrong stayed tinted (amber "fixed" colour) even after you backspaced and typed it correctly, and a finished word kept its red underline if any letter had *ever* been wrong. Now the rule is simple: **red only while it is wrong** — correct the letter or the word and the mark disappears completely. This applies everywhere typing is checked, because lessons, speed tests, Endless Mode, racing and the Junior Clerk exam all share the same typing renderer.

## Tests
- 110 node tests pass (102 previous + 8 new v4.0.1 tests): wrong → red, backspace + correct → mark removed, still wrong → stays red, finished-word tint appears only while a mistake remains, and no permanent "ever wrong" marking left in the code.

## Known follow-ups (unchanged)
- The installer is still unsigned (Windows SmartScreen warns) — signing / Microsoft Store (~$19) is the owner's decision.
- Auto-update cannot reach users while the GitHub repo is private.
- Live cloud sync needs the owner's own Supabase account setup.
