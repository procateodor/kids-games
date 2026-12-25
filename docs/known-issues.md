# Known issues: v0.1.0-prototype

These are the known gaps in the prototype at the end of Phase 12. Each issue names:

- its record in `DECISIONS.md` (D-nnn) or `docs/test-report.md`;
- what closes it.

Ordered by weight for the pilot.

## Blocks or weakens the pilot

| # | Issue | Effect in the pilot | What closes it | Record |
|---|---|---|---|---|
| K1 | **No voice files.** The 103 Romanian lines were not generated: the text-to-speech key is not available to this work. Every line is shown as a caption, and nothing is spoken. In Settings, „Voce” is disabled and says so (D-064). | Children aged 3–6 who cannot read need the teacher to read the instruction aloud. Question P2 of the pilot is weaker without voice. | Run `npm run voice:generate` with the key, in the way doc 21 §3 says. Then have the 103 lines reviewed by a preschool teacher or speech therapist (doc 01 §9 item 11). | D-030 |
| K2 | **No English voice.** The English voice set does not exist. „Voce” is disabled while the interface is English. | English is caption-only. | Choose an English voice and generate it. | D-031 |
| K3 | **Placeholder sound effects.** The 27 effects are synthesised tones. | Sound feedback is functional but not final. | Commission or license real effects. | D-029 |
| K4 | **Resolved 2026-12-11.** The competences now show the official wording, verbatim with source and page, from Appendix A of the plan (24 entries; English shows an unofficial gloss). | The registry's own note still applies: check that the 2013/2014 programmes have not been amended since, against programe.ise.ro / rocnee.eu, before public launch. | Re-verify the source documents before launch; the „propunere” links still need teachers' review. | D-002, D-099 |
| K5 | **No real board or device tested.** Every touch result comes from Chromium emulation. Not tested: an interactive panel, a panel's own Android browser, an Android tablet, an iPad, a phone, Firefox, Chrome 109. | The main scenario of the product is unverified. | Device sheet of `docs/pilot.md` §3.3; matrix of `docs/test-report.md` §6. | D-009, D-040, test report §6 |
| K6 | **No preview deployment.** The build is ready to upload, with security headers in `dist/_headers`, but it has not been hosted. | A school cannot open the app until it is hosted. | Upload `apps/web/dist` to a static host. Then install it on a tablet and an iPad, and play offline. | D-042 |
| K7 | **Phase 12 acceptance criteria are untested.** They are: a new teacher launches a level on a board in under 30 s without help; a five-year-old completes `nav-01` and `bal-01` without an adult explaining. | Both are pilot observations. | `docs/pilot.md` §3.1 and §3.2. | this file |

## Quality items

| # | Issue | What closes it | Record |
|---|---|---|---|
| K8 | Visual screenshot baselines are not committed. | Take them on the CI image, in a commit whose message starts with `visual:`. | D-056 |
| K9 | No screen-reader check: NVDA and VoiceOver were not available. | The manual script of doc 11 §C.9. | test report §7 |
| K10 | Keyboard-only completion is automated on two levels. The manual check on four levels was not done. | Manual check. | test report §8 |
| K11 | The native-speaker language review of every caption, label and voice line has not been done. Automated checks found no cedilla letters (ş, ţ), no straight quotes and no missing diacritics. Two candidates for the reviewer: | A Romanian teacher reviews `packages/i18n/src/locales/ro` and the level texts. | Phase 12 review in DECISIONS.md |
| | • The band-complete title uses guillemets as its only quotes: „Ai terminat «Pas cu pas»!”. Standard Romanian puts guillemets inside „…”, so this is a question for the language reviewer. | | |
| | • The register of the 3–6 band captions. | | |
| K12 | A live scale (levels 1–7) locks input while it settles: about 1.1 s at „Lent” (measured); about 0.7 s at normal (derived: 1.1 s ÷ 1.6). The child sees the scale move, so the lock is not silent. It still delays the next apple. | Observe in the pilot whether children try to place during the swing. | Phase 12 motion pass |
| K13 | The browser floor (Chrome and Edge 111, Firefox 128, Safari 16.4 since D-160; before it Chrome 109, Firefox 115, Safari 15.6) is a claim. The old-browser page was tested only by forcing the check to fail. | Device matrix row 8. | D-009, D-061 |
| K14 | The "framework is real" claim is not provable with two engines. | The pattern engine, built after the pilot (doc 13). | doc 01 §8 |
| K15 | **Added 2026-12-12 (D-102).** The three new games' effects are placeholders; where no ffmpeg was available, `make-placeholder-sfx.ts` copied each new effect from a stand-in of the same character (a hop for a hop), so some sound like the first games' effects. Their voice lines are captions only, like K1. | Run `npm run sfx:placeholders` with ffmpeg, then source real effects (K3); generate the voice (K1). | D-102 |
| K16 | **Added 2026-12-12 (D-102).** Nine of the competences added for the new games (ro.clr.*, ro.mem.*.3.1) were read on the ISJ Mureș mirror of the programmes, not on programe.ise.ro, and all ten new ones are `alignment: proposed`. | Check the nine against the official PDFs; a practising teacher reviews the ten links. | D-102 |
| K17 | **Added 2026-12-12 (D-102).** „Pietrele lui Țup” paints its brook itself over the kit's meadow backdrop (the kit has no brook theme), and „Mărgelele lui Martinel” keeps its own night veil because the kit's backdrop has no night version; when the kit gains both, the engines drop their own. | A brook theme and a night backdrop in `engine-kit/stage`. | D-102 |
| K18 | **Added 2026-12-12 (D-102).** Visual baselines for the three new games' levels (`e2e/visual.spec.ts`) do not exist yet (as K8). | Take them on the CI image. | D-056 |
| K19 | **Resolved 2026-12-23 (D-204).** The reward chips on a game's result screen were bright pills whose labels were below WCAG AA contrast, and no test scanned that screen. Their labels are now dark on the light pills and white on the dark ones, at least 4.5:1 in every brand theme (`games/kit/pills.test.ts`), and the browser suite scans the result screen. | None. | D-204 |

## Not issues, but limits of the prototype

- Progress lives on one device. There is no sync, and the account of the static site stays on the device too (docs/signing-in.md).
- Two games, 30 levels (five games and 75 levels since D-102).
- The legal questions of doc 11 §B.4 and doc 21 §8 are open. The prototype makes no compliance claim.
