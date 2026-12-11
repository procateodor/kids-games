# Accessibility conformance (draft)

**This is not a conformance report.** The accessibility conformance report against EN 301 549 and the external
audit (doc 11 part C, doc 21 §10.6) must be done by a qualified auditor before the first school contract (launch
checklist). This draft lists what the project tests today, so the auditor can start from evidence. It claims nothing.

## What is tested automatically

| Check | Where | What it covers |
|---|---|---|
| axe (WCAG 2.0–2.2 A and AA rules) with no serious or critical violation | `apps/web/e2e/a11y.spec.ts`, `e2e/platform/a11y-platform.spec.ts`, `e2e-stories/`, `apps/site/e2e/site.spec.ts` | every screen of the games-only build and the platform build, in two languages and three themes; every component story; every page of the site |
| Keyboard play | `apps/web/e2e/*` (the shared and engine keys, doc 05 §8.4) | both games can be finished without a pointer |
| Reduced motion | `apps/web/e2e/audio.spec.ts` ("reduced motion: no element animates for longer than 200 ms") | the app under `prefers-reduced-motion`; the site has CSS transitions only, turned off under the same preference (not tested) |
| Text never cut off | `apps/web/e2e/overflow.spec.ts` | long strings in both languages at the supported sizes |
| Colour contrast of the tokens | `packages/tokens` build (`contrast.mjs`) | every text and control pair of the palette |
| Language of parts | `apps/web/e2e/untranslated.spec.ts` | no Romanian outside `lang="ro"` in English |

## What only people can check

The manual script of doc 11 §C.9 (`docs/test-report.md` §7) was run once, in Phase 12, with the results recorded
there. Still needed:

- a screen-reader pass on each supported platform;
- switch access;
- zoom at 400 %;
- a test with children and teachers who use assistive technology;
- the auditor's review against each clause of EN 301 549.

## Known gaps

See `docs/known-issues.md`.
