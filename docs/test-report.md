# Poiana prototype: test report

Phase 11 of doc 13 (testing and optimisation), updated for Phase 12 (final polish). Date: 2026-12-11.

Phase 12 review results are in `DECISIONS.md` under "Phase 12 reviews":

- the screen review;
- the motion pass at „Lent” speed;
- the language checks;
- the first-run timing;
- the eight-perspective review.

Known gaps are listed in `docs/known-issues.md`. Build: the commit that adds this file, on branch `claude/keen-feynman-x6xihl`.

This report says what was checked, how, and what was not. Each line of the final checklist (doc 14 §7) is marked:

- **Verified**: checked, and the evidence is named.
- **Partly**: part of the line is checked; the rest is named.
- **Not done**: not checked, and the reason is given.

Nothing here is a statement that the app complies with any law or standard. Legal, tax and consumer-law questions are open and belong to qualified specialists (see "Legal questions" below).

## 1. Summary

| Area | Result |
|---|---|
| Lint, type-check, build | pass |
| Unit and component tests (`npm test`) | 302 tests pass; coverage thresholds met (§3) |
| Content validator | all 30 levels pass; 12 broken fixtures each fail with the expected error |
| End-to-end, desktop / tablet / whiteboard / performance | 249 passed, 350 skipped by design (a suite runs only in its project), 0 failed (final Phase 12 run, the old-browser test included) |
| Stories e2e (`npm run e2e:stories`) | 113 passed |
| Bundle budgets | met (§4) |
| Frame budget under 4× CPU throttle | met: worst frame 33 ms against 50 ms (§5) |
| Real devices (doc 14 §5) | **none tested**: no board, tablet, iPad, phone, Firefox or Chrome 109 was available (§6) |

**The largest untested risk is the main scenario.** Rows 1 and 2 of the device matrix, an interactive flat panel and a panel's own Android browser, were not tested. Every touch result in this report comes from Chromium touch emulation, not from a panel. Doc 14 §5 asks for this risk to be stated before the pilot.

## 2. Test suites

### 2.1 Unit and component tests (Vitest)

- `npm test` runs three steps: the content validator, the token-usage check, then `vitest run --coverage`.
- Phase 11 added:
  - logic tests for both engines: lint rules, `describe` texts in Romanian and English, the `audio` hook;
  - input-kit tests;
  - platform tests: theme, classroom mode, service-worker registration, the competence registry, CSV download, safe storage, the system voice, offline status;
  - tests for the performance sampler and the pseudo-locale;
  - `scripts/validate-level.test.ts`, which runs the validator on 12 broken fixtures.

### 2.2 End-to-end tests (Playwright)

Where each suite runs is set in `playwright.config.ts` and explained in D-055.

| Suite | Project(s) | What it checks |
|---|---|---|
| `foundation` | desktop, tablet, whiteboard | fonts with Romanian glyphs; no foreign request; the old-browser page when the floor check fails |
| `navigation`, `balance` | desktop, tablet, whiteboard | engine behaviour, hints, restarts, the „Cântărește” rule on `bal-08` |
| `all-levels` | tablet | all 30 levels completed with real touch taps |
| `audio` | desktop, tablet, whiteboard | muted levels complete with captions; reduced motion leaves nothing animating longer than 200 ms; the audio log |
| `launch` | desktop, tablet, whiteboard | the library opens and a level launches |
| `classroom` | whiteboard | one tap from the library to play within 12 s / 22 s; the reach rule (y ≥ 380) and target sizes on every level |
| `offline` | desktop (service-worker tests run once) | playable offline after one visit; updates never activate during play |
| `progress` | desktop | album, report, CSV, reset; phone width |
| `a11y` | desktop | axe on 8 screens × 3 themes, and on one level per engine in `playing` and `success`; keyboard-only completion of `nav-01` and `bal-01` |
| `overflow` | desktop | no text overflow in English and in the pseudo-locale at 1024 × 768 and 1920 × 1080; Romanian at 200 % zoom |
| `untranslated` | desktop | no Romanian string on an English screen |
| `privacy` | desktop | own origin only; no cookies; only the documented storage keys |
| `performance` | performance (runs alone, after the others) | frame budget under 4× throttle; the hop; the scale spring; offline level switch |
| `visual` | desktop, only when `E2E_VISUAL` is set | screenshot baselines (not committed, D-056) |

WebKit is not installed in the build container, so the `ipad` project of doc 14 §3 does not exist yet (D-055).

## 3. Coverage

Coverage is measured with `@vitest/coverage-v8`. The thresholds below make `npm test` fail if coverage drops (D-051).

| Scope | Threshold | Measured |
|---|---|---|
| Engine logic (`src/engines/*/logic`) | 95 % lines and branches | 100 % lines, 96.8 % branches |
| Engine kit (`src/engine-kit`) | 85 % lines | 86.7 % lines |
| Platform (`src/platform`) | 85 % lines | 92.7 % lines |

Writing these tests found one bug. Lifting a second finger during a drag ended the drag; this is fixed (D-052).

## 4. Bundle budgets (`npm run size`)

| Budget | Limit | Measured |
|---|---|---|
| Initial JavaScript (gzip) | 230 kB | 189.1 kB |
| Engine chunk, `grid-navigation` (gzip) | 70 kB | 12.3 kB |
| Engine chunk, `number-balance` (gzip) | 70 kB | 16.3 kB |
| CSS (gzip) | 40 kB | 23.3 kB |
| Precache | 12 MB | 1.70 MB (130 files; effects 0.18 MB; voice 0 MB) |
| Fixture engine in `dist` | none | none |

The precache is small because no voice files exist yet (D-030). With all 206 voice files the precache will grow, and it must be measured again.

## 5. Performance (`e2e/performance.spec.ts`)

Conditions: Chromium, 1920 × 1080, CPU throttled 4× through the DevTools protocol, run alone.

| Measurement | Budget (doc 11 Part D, doc 08) | Measured |
|---|---|---|
| Worst frame while `nav-09` plays its program | ≤ 50 ms | 33 ms over 247 frames |
| Worst frame while `bal-08` weighs | ≤ 50 ms | 33 ms over 114 frames |
| Duration of one hop | doc 08 hop row | 517 ms |
| Scale spring overshoot | doc 08 | 27 %, at rest after 1,067 ms (how this is read: D-060) |
| Level switch while offline | ≤ 1.5 s | 274 ms |

Phase 11 also added:

- the low-performance mode of doc 11 §D.3.8: below 45 fps over the first 60 frames of play, `data-perf="low"` is set;
- an FPS meter, shown with `?fps=1` in builds with developer tools;
- a diagnostics block in Settings, shown with `?diag=1`.

All three are described in D-053.

These numbers come from a throttled desktop CPU. They are not a measurement on a 2022 Android tablet or on a panel; see §6.

## 6. Manual device matrix (doc 14 §5)

| # | Device and browser | Result | Reason |
|---|---|---|---|
| 1 | Windows laptop + interactive flat panel, Chrome or Edge | **not tested** | no panel available; touch was checked only by emulation (`tablet`, `whiteboard` projects) |
| 2 | Panel with an embedded Android browser | **not tested** | no panel available; the user-agent of a real panel is unknown |
| 3 | Android tablet (about 2022), Chrome | **not tested** | no device; frame rate was checked only under 4× desktop throttling |
| 4 | iPad, Safari (two latest versions) | **not tested** | no device, and no WebKit in the build container |
| 5 | Laptop + projector, mouse and keyboard only | **partly, by emulation** | keyboard-only completion of one level per engine is automated (`a11y.spec`); no projector |
| 6 | Phone, portrait and landscape | **not tested** | no device; a 390 px width is checked in `progress.spec` |
| 7 | Firefox 115 ESR and current | **not tested** | Firefox is not installed in the build container |
| 8 | Chrome 109 (the floor) | **not tested** | no Chrome 109 build available (D-009). The browser floor is still only a claim. |

## 7. Accessibility, manual script of doc 11 §C.9

| Step | Result | How |
|---|---|---|
| One level per engine, keyboard only | **Verified (automated)** | `a11y.spec`: `nav-01` and `bal-01` completed from the game page with the keyboard only |
| NVDA on Windows | **Not done** | no Windows machine with NVDA available |
| VoiceOver on iPad | **Not done** | no iPad available |
| 200 % zoom in the shell | **Verified (automated)** | `overflow.spec` „Romanian at 200 % zoom (960×540)”: every shell screen and the Settings sheet, with no sideways scroll or clipped text. It found two bugs, now fixed (D-057). |
| Reduced motion | **Verified (automated)** | `audio.spec`: nothing animates longer than 200 ms |
| Muted | **Verified (automated)** | `audio.spec`: a muted level completes, with captions carrying the lines |
| Tap-to-move alternative only | **Partly** | `all-levels.spec` completes the balance levels with taps, not drags. Navigation has no drag, so tap-only is its only mode. A deliberate tap-only session by a person was not run. |

The automated gate was zero serious or critical axe violations: 28 of 28 checks passed (8 screens × 3 themes, plus 2 levels × 2 phases). An accessibility specialist review and sessions with children who use assistive technology are MVP items (doc 11 §C.9). They were not done.

## 8. Final implementation checklist (doc 14 §7)

### Framework

| Line | Status | Evidence or reason |
|---|---|---|
| `nav-16.json` adds a playable level with no code change | **Verified** | `nav-15` was copied to `content/levels/drumul-lui-tup/nav-16.json`, the source that `content/build.mjs` copies into `src/content/levels`, with a new id, order and title. After a build, the second age tab of the game page listed 8 levels instead of 7, and a temporary e2e test completed `nav-16` from the library. Both files were then deleted. |
| A game is added by adding files only | **Partly** | the fixture engine of Phase 4 loads through the registry glob in unit tests (`GameHost.test.tsx`). The manual copy-an-engine check was not done; doc 13 says the real proof is the first MVP step. |
| No `__fixtures__` file in the production build | **Verified** | `npm run size` prints „fixtures none in dist” and fails otherwise |
| Logic imports neither React, the DOM nor other folders | **Verified** | lint rule on `src/engines/*/logic/**` (`eslint.config.js`) |
| No engine imports another; no screen imports engine internals | **Verified** | lint rules on `src/engines/*/**`, `src/screens/**`, `src/app/**` |
| `validate:content` passes and fails on each broken fixture | **Verified** | 12 fixtures (doc 14 asks for ten) in `scripts/validate-level.test.ts` (D-059) |

### Games

| Line | Status | Evidence or reason |
|---|---|---|
| 30 levels complete with touch only | **Verified (emulated touch)** | `all-levels.spec`, tablet project, 30/30 |
| 30 levels complete with keyboard only | **Partly** | automated on two (`nav-01`, `bal-01`); the manual check on four was not done |
| Instruction voice line, caption, success line, hint and sticker per level | **Verified for the data** | the validator checks every level. The voice *audio* is absent (D-030); captions carry every line. |
| No failure state; restart always available; nothing lost | **Verified** | no lives, score or timer field exists in the level schema or the stores (type review); engine tests cover restart |
| No „<” or „>” on levels tagged for clasa pregătitoare | **Verified** | validator rule on `display.equation` |
| `bal-08`: no correctness signal before „Cântărește” | **Verified** | `balance.spec` on `bal-08` |
| A `direct` link points to a competence of a tagged grade | **Verified** | validator |
| Every curriculum reference resolves, with source, page and `direct`/`proposed` | **Verified** | validator; the registry is the one built in Phase 3, and no mapping was invented |

### Experience

| Line | Status | Evidence or reason |
|---|---|---|
| One tap to play; ≤ 12 s from the tap, ≤ 22 s from opening | **Partly** | `classroom.spec` measures it on a cached load in emulation; no classroom video was recorded |
| Control sizes and y ≥ 380 reach rule | **Verified** | `classroom.spec` „reach rule and target sizes on every level” |
| Completable with sound off | **Partly** | `audio.spec` completes a muted level; the manual check on both engines was not done |
| Reduced motion replaces every movement over 200 ms | **Verified** | `audio.spec` with the emulated preference |
| Every animation of doc 08 checked against its row | **Partly** | motion review log in DECISIONS.md, Phase 7 reviews |
| Every sound of doc 09 §2 exists or is marked placeholder | **Verified** | the 27 effects are placeholders, so marked in the manifest (D-029); `npm run audio:manifest` |
| 103 voice lines in each language, or captions without error; never Romanian for missing English | **Partly** | no voice file exists (D-030), so every line falls back to captions without error (`audio.spec`). The no-Romanian-for-English rule is unit-tested in the audio layer. Generating the files needs the TTS key, which is not in this environment. |

### Platform

| Line | Status | Evidence or reason |
|---|---|---|
| Works offline after one visit, including audio | **Verified** | `offline.spec`; audio here means the placeholder effects |
| Updates never activate during play | **Verified** | `offline.spec` |
| No third-party request, no cookies, documented storage keys only | **Verified** | `privacy.spec` |
| No field for a child's name, age, photo or identifier | **Verified (type review)** | the settings and progress stores hold no such field. Whether class-level history can still relate to a person is a legal question (below). |
| WCAG 2.2 AA automated checks pass; manual C.9 script done | **Partly** | automated: pass (§7). Manual: keyboard, zoom, reduced motion and muted are automated; screen readers were not tested. |
| Budgets | **Verified** | §4 and §5 |
| Old-browser page below the floor | **Verified (forced)** | `foundation.spec` makes `CSS.supports` return false; the message replaces the app. A real old Chromium was not available. |

### Evidence

| Line | Status | Evidence or reason |
|---|---|---|
| Device matrix filled in, untested rows marked | **Verified** | §6 |
| `DECISIONS.md` lists every deviation | **Verified** | D-001 to D-060 |
| Open questions of doc 01 §9 each have a status | **Verified** | §9 |
| Legal questions sent to a qualified specialist; no compliance claim | **Not done** | sending them is the product owner's task. The prototype makes no compliance claim. |

## 9. Open questions of doc 01 §9

| # | Question | Status |
|---|---|---|
| 1 | Boards run Chrome 109 or newer | open: needs user-agents from the pilot |
| 2 | Schools allow installing or bookmarking | open: ask pilot schools |
| 3 | Generated voice may be redistributed | open: no voice was generated (D-030); the provider's terms need review |
| 4 | Curriculum documents are the ones in force | open: confirm against the ministry's current list before release |
| 5 | Teachers accept the „proposed” links | open: needs a teacher review session |
| 6 | Local class-level progress and children's data | open: **legal question** for a data-protection specialist |
| 7 | The name „Poiana” is free to use | open: trademark and domain search |
| 8 | Geometric art is good enough | open: show the style reference |
| 9 | Earlier market figures | not used in this build; not re-verified |
| 10 | Children can reach y ≥ 380 at a 65–86 inch board | open: the rule is implemented and tested in emulation; measure in a classroom |
| 11 | A neural voice suits children learning sounds | open: no voice exists yet; needs review by a preschool teacher or speech therapist |
| 12 | Plans, free/paid split, trial | open: product owner decision before Phase 17 |
| 13 | Selling, tax, invoices, consumer-law notices | open: **legal and tax questions** |
| 14 | Adult accounts, child profiles, school use | open: **legal question** |
| 15 | Platform packages still work together | to re-check at the start of Phase 13 |
| 16 | English content is worth its cost | open: ask pilot schools and families |

## 10. Legal questions

The questions of doc 11 §B.4 and doc 21 §8 are not answered here, and nothing in this report or in the app claims compliance. They need a qualified data-protection, tax or consumer-law specialist.

## 11. Known gaps carried forward

- **Voice:** no voice files (D-030). Every line is caption-only until `npm run voice:generate` runs with the TTS key.
- **Sound effects:** they are placeholders (D-029).
- **Visual baselines:** not committed (D-056). They should be taken on the CI image, in a commit whose message starts with `visual:`.
- **Manual checks of doc 14 §7 not done in this phase:**
  - copy-an-engine;
  - four keyboard-only levels;
  - sound-off on both engines;
  - screen readers.
- **Devices:** no real device or other browser was tested (§6).

## 12. Phase 20, local results (2026-12-11)

Run in the development container, not on staging (which does not exist: DECISIONS.md D-067, D-095). They show that
the procedures and scripts work. They say nothing about production capacity or timing.

| Check | Result |
|---|---|
| Restore drill (`tools/restore-drill.sh`): the development database (28 tables, 496 kB backup) on PostgreSQL 16 into an empty database | backup 0.2 s, restore 0.6 s, total 3.0 s; every row count equal |
| Load scripts (`tests/load/school-morning.js`, k6 v2.4.0) at `SCALE=0.02`, `MINUTE=2`, one source, `SINGLE_SCHOOL=1`, against a local API with 30 seeded accounts | every threshold passed: sync p95 29 ms with 0 % failed, sign-in with no server error, bootstrap 100 %, no 429; 480 requests. The first run found that one school's sign-ins would meet the per-network limit (fixed, D-096) |
| Content-Security-Policy, every route of the app in Romanian and English, anonymous and signed in (`e2e/platform/csp.spec.ts`) | 0 violations, after fixing react-aria's inline style (D-096) |
| Error reports (`e2e/platform/reporting.spec.ts`) | anonymous: nothing sent; signed in: relayed through the app's own origin, scrubbed (no address, user, request or breadcrumbs) |

