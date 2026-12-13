# Changelog

## Unreleased

- **Phase 13, backend foundation (local).** `apps/api` (Hono on Node, Drizzle on PostgreSQL 18): health, readiness and `bootstrap`, the standard error format, request ids, security headers, rate limits, feature switches, the job queue; metrics and traces behind `OTEL_EXPORTER_OTLP_ENDPOINT`. The web app's typed client is loaded only in the platform build; the games-only build is unchanged. `npm run dev` starts both processes. The production image (`apps/api/Dockerfile`) and `tools/image-smoke.sh`; local services in `infra/docker-compose.yml`. Staging, deploys and the alert wait for the providers (DECISIONS.md D-067).
- **Phase 14, accounts and sessions (local).** Adults (never children) can create an account, confirm the address, sign in with a password, a magic link or a second factor, reset the password, see and close their sessions, and sign out; the account keeps their language. The adult area (`/cont`) is behind a multiplication gate on a keypad and exists only in the platform build, which also loads its catalogue alone. E-mail goes through a queue, in the account's language, as HTML and plain text with nothing to fetch. `/api/v1/me` and the consents endpoints; a staff account is created from the command line. The production image now runs the platform specs against a mail catcher. Staging waits for the providers; the settings that doc 17 would fix are placeholders (DECISIONS.md D-070 to D-073).
- **Phase 15, classes and progress sync (local).** A verified adult creates classes on `/cont/clase` (one active class until plans exist), chooses the class a device plays for, renames, archives and erases a class's progress. Each attempt of a synced class enters an outbox on the device in the same tick as the progress write and is sent when the network allows (after a completion, when the network returns, on focus, every minute while waiting, with backoff); other devices' attempts are merged into the same progress store, so the report shows the class's whole progress offline. Adding the device's own progress to a class happens only when the adult says so. Sign-out sends what waits, then removes the synced classes and keeps the local one. A badge in the header says whether the progress is saved, waiting or cannot be sent; it is hidden in classroom mode and never on the stage. The games-only build contains none of it. The API's request body limit, written in Phase 13, is now applied. Staging waits for the providers; the contracts doc 16 would fix are placeholders (DECISIONS.md D-074 to D-077).
- **Phase 16, schools, child profiles and classroom boards (local).** A verified adult can create a school on `/scoala`, invite colleagues by e-mail as teachers or administrators, change roles, remove members and create the school's classes; teachers see colleagues' names, owners and administrators also their addresses; the licence section waits for plans. Parents keep a profile per child on `/cont/copii` — a nickname, a sticker and an age band, nothing else — and choose which profile a device plays for. A classroom board connects on `/conecteaza` with a code and a QR code that a teacher approves on their phone (`/cont/asociaza`); the board then plays and syncs that class with no account open on it and nothing of the teacher shown, and stops at its next request once disconnected from „Dispozitive”. The teacher gets an e-mail when a board is connected. Boards unused for 180 days are signed out. The games-only build contains none of it. Staging waits for the providers; the questions for specialists about schools and children's data are open (DECISIONS.md D-078 to D-083).
- **Phase 17, plans, entitlements and plus content (local).** What an account or a classroom board may use is decided on the server from its grants (trial, plan, school licence, staff) and sent as a signed statement that the app verifies and respects offline for up to seven days. Plus levels are served by the API to those who may use them and kept in a cache of their own; „Descarcă pentru offline” saves them all, and they are removed on sign-out, unpairing or when the plan lapses. Children see a locked level as a padlock and one sentence — „Nivelul acesta se deschide cu un adult.” — never a price, a plan or a way to buy; classroom mode hides locked levels. `/planuri`, behind the adult gate, shows the proposed plans with „Preț de stabilit”, the current plan, a once-per-account 14-day trial and the offline pack. The games-only build still has every level and no lock. The plans are proposals awaiting the product owner; staging waits for the providers (DECISIONS.md D-084 to D-088).
- **Phase 18, payments and school licences (local).** Our own record of who has paid: subscriptions follow the payment provider's signed events through a state machine; events arriving late, twice or out of order give the same result; a daily reconciliation repairs a missed one. A cancelled plan lasts to the period's end, a failed renewal 7 more days, then becomes free, and children never see an error. `/planuri` shows prices from the provider with a monthly or yearly choice, the total, the renewal and how to cancel; `/cont/abonament` shows the subscription and opens the provider's portal. Buying stays switched off until the specialists' answers and the pre-contract text exist. Schools ask for an offer on `/planuri/scoala`; staff with a second factor handle requests, create, shorten and revoke licences and grant access by hand in the back office (`/admin`), each action in an audit log; a licence's members get the school plan at their next refresh. New e-mails: trial started and ending, payment failed, licence activated and expiring. The provider's test mode, staging and live keys wait (DECISIONS.md D-089 to D-091).
- **Phase 19, site, back office and privacy operations (local).** A static public site in Romanian (`/`) and English (`/en/`): home, games, schools, parents, privacy and terms, with real screenshots, no scripts, no trackers and no claim about learning outcomes; the legal pages and company details are slots that wait for approved text and are blocking in the new `docs/launch-checklist.md`. Adults can download their data from `/cont/date` (a ZIP, ready by e-mail, kept 7 days) and delete their account by typing its address, with 14 days to change their mind; a school owner first hands the school on and a live subscription is cancelled first. Retention jobs remove what has passed its period (the periods are placeholders). The back office adds users, schools, data requests, the audit log, payment events and feature switches; it answers 404 to anyone who is not staff, masks addresses until an audited reveal, and is never precached. Five new e-mails. Staging and the legal texts wait (DECISIONS.md D-092 to D-094).
- **Phase 20, hardening and launch readiness (local).** Error reports, with every collection option off and a shared scrubber: from the API, and from the app only for a signed-in adult, through the app's own origin. An app build older than the API accepts offers its update on the library screens, never during play. Zero security-policy violations on every route in both languages, after removing an inline style. The sign-in limit per network is raised so one school's teachers never meet it. CI actions are pinned to commits; a security workflow scans dependencies, secrets, code and the image. Load scripts for the school morning, a restore drill, `SECURITY.md`, a generated `security.txt`, an operator runbook, an incident procedure and an accessibility draft. Production, staging, the penetration test and the `v1.0.0` tag wait (DECISIONS.md D-095 to D-097; `docs/launch-checklist.md`).

- **Redesign and three new games (D-101, D-102).** The landing's painted, frosted-glass style on every screen; the theme follows the device; the interface language is chosen in Settings; filters beyond age open in a sheet; every child target is at least 56 px; engines paint night scenes in the dark theme. Stickers share one face and load their drawings in a deferred chunk. Three new games, 15 levels each: „Pietrele lui Țup” (number rows), „Mărgelele lui Martinel” (patterns) and „Cuvintele Ilincăi” (syllables, with Ilinca the caterpillar); „Drumul lui Țup” and „Balanța lui Martinel” reworked in the shared glade. Within the budgets again: initial JavaScript 220.4 kB (was 238.5), CSS 43.9 kB (was 57.6), by loading the voice script, the levels' teaching notes and the landing's dioramas on demand, shorter CSS class names and two style chunks for the lazy screens. The landing's „Ce urmează” became „Nou în poiană — Trei jocuri noi”.
- **CI green again after the redesign (D-103).** Signing out from the account page returns to the games list again (the page's own guard sent the adult to the sign-in page first). The server image drops npm, npx and corepack and applies Debian's security updates, which clears the image scan's high findings. Tests follow the redesign: Escape opens the teacher bar while playing but not over the success overlay, the synced-progress sentence's new wording, and the offline pack's plus levels counted from the content (35 in five games). The frame budget allows two short spikes (D-103).
- **One component library; the landing's header on every page (D-104).** Tailwind and shadcn/ui were evaluated and set aside (browser floor, banned CSS features, a second primitives library); `apps/web/src/ui` is the library on the app's own stack, with a guide (`src/ui/README.md`) and a story for every component. New: `Pill` (the header's frosted controls), `ButtonLink`, `TextLink`, `Tabs`, `Panel`, `Ribbon`, `MetaList`, `SlabTile`, `IconTile`, `MascotDisc`, `Callout`, `DataTable`, `Keypad`, `PageDots`, `SkipLink`, `PillField`; extended: `Banner` (success, error), `Switch`, `Loader` (glass), `SegmentedControl` (stacked), `Overline`/`Section`. The landing, the children's screens, the game host's start and rotate screens and the adult pages now use them; duplicates are gone (`NavPill`, `ClassroomSwitch`, `BandTabs`, three table stylesheets, two banners). Every page has the landing's top bar: navigation, theme, language, „Mod clasă” and Settings as the same glass pills. Game tiles: the title and tagline beside the play disc, centred; the facts and progress below.
- **Review rounds 1 and 2 (D-102).** The landing's sign-up form, briefly removed, is back at the product owner's request (nothing sent or kept, D-098), and „Nou în poiană” became „Ce exersează copiii”. „Gata de joacă?” is back after „Pe scurt, despre Poiana”, torn open at its top and foot, and the footer opens with its own tear again. On screens of 1600 px or more the shell widens to 1680 px. A hint's sentence appears only in its bubble (the banner keeps the instruction); with every place filled, hints point at the check button. The deployed build reads missing voice lines with a local system voice. The game's finale shows only when every level is done. sessionStorage is now kept empty. Initial JavaScript 221.9 kB, CSS 44.9 kB.

## v0.1.0-prototype (2026-12-11)

This is the first prototype: two games, 30 levels, and an app that runs only on the device. It is built to be put in front of teachers and children in a pilot (`docs/pilot.md`). Deviations from the blueprint are listed in `DECISIONS.md`. Known gaps are in `docs/known-issues.md`.

### By phase

| Phase | Content | Commit |
|---|---|---|
| 1 | Workspace, web scaffold, content source, level validator and solver | `34378c1` |
| 2 | Design tokens, three themes (light, dark, high contrast), primitives, component workbench | `4ed8cbb` |
| 3 | App shell: routes, header, settings, library, game details, Romanian and English | `11f94a0` |
| 4 | Engine kit: game host, session, event queue, input kit, stage, HUD | `1351df8` |
| 5 | „Drumul lui Țup” (spatial orientation), 15 levels | `8c5d98d` |
| 6 | „Balanța lui Martinel” (number sense, addition, equality), 15 levels | `4e1622c` |
| 7 | Motion and audio: character rig, success sequence, captions, placeholder effects | `5b682da` |
| 8 | Classroom mode: board scale, fullscreen, screen kept awake, teacher bar, reach rule | `98ac4e6` |
| 9 | Offline: service worker, precache, update toast that never interrupts play | `79e8ac3` |
| 10 | Progress, sticker album, teacher report, CSV export | `fb024b0` |
| 11 | Coverage, performance (low-performance mode, frame budget), accessibility, overflow, privacy and all-levels tests; test report | `b48d4fe` |
| 12 | Polish and pilot readiness: labelled settings controls, motion and first-run passes, teacher guide, pilot protocol, known issues | `6c314d8` |

### What it does

- **Two games, 15 levels each, in two age bands.** There are no scores, lives or timers, and no level can be failed.
- **Romanian by default; English as the second language.**
- **For teachers:**
  - a library with filters by age, grade, subject and curriculum competence;
  - a game details page with what children practise, and classroom ideas;
  - a teacher bar inside the game;
  - a progress report with CSV export.
- **On the device only:**
  - no accounts, no advertising, no third-party requests and no cookies;
  - storage holds only the settings, progress and offline keys.
- **Offline after one visit.**
- **Tested:**
  - 302 unit and component tests;
  - 249 end-to-end checks across desktop, tablet and whiteboard emulation;
  - all 30 levels completed by touch;
  - automated accessibility checks on every screen in three themes.

  Results and gaps are in `docs/test-report.md`.

### Not in this release

- **Missing assets:**
  - voice files (the instructions appear as captions);
  - final sound effects;
  - official competence wording.
- **Not done:**
  - testing on a real board or device;
  - a hosted preview;
  - accounts, sync, plans and payments (Phases 13–20).
