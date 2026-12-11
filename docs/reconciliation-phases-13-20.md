# Reconciliation: Phases 13–20 and Appendix A against the complete plan

**Date:** 2026-12-11. **Why:** Phases 1–20 were built from a copy of `IMPLEMENTATION-PLAN.md` that stopped inside doc 16 §1.6 (DECISIONS.md D-001). Docs 16 §2–§11, 17, 18, 19 §7, 20, 21, 22 and Appendix A were missing, so their values were written as placeholders (D-002, D-007, D-066, D-070, D-074, D-078, D-084 and later). The complete plan is now in `docs/IMPLEMENTATION-PLAN.md`. This report compares the two and records what was changed (D-099).

**Method.** Appendix A was extracted with the plan's own script (briefing §9) and compared byte for byte. Docs 16–22 were compared with the code by four read-only reviews, one per doc group. The highest-risk findings were then checked by hand and, where the spec gives the exact value or code, fixed with a test. Rows marked **verified** were checked on both sides in this session. The other rows come from the reviews: they cite file and line, but they were not re-read one by one, so confirm each row before acting on it.

**Kinds.** **M**: a value or name to change mechanically. **C**: mechanical, but a contract that the API, the web app and stored data or issued tokens must change together. **B**: build work (new tables, routes, screens, jobs). **D**: a decision for the product owner or a specialist (plan rule 9, doc 21 §8).

---

## 1. Applied in this change (verified, tests added)

| # | What | Spec | Change |
|---|---|---|---|
| 1 | Level files | Appendix A | 30 levels compared: nav-01…15 and bal-08…13, 15 were already identical. bal-01–07 and bal-14 differed only in apple item ids (`LA1`/`TA1`/`RA5` → original `L1`/`T1`/`R5`). They are now generated from the original files, and the tests that name items were updated. |
| 2 | Level tools | Appendix A | `tools/build-levels.mjs`, `levels-source.mjs`, `caption-metrics.json`, `measure-caption-font.mjs`, `assemble-docs.sh` and `tools/doc-parts/*` are now the originals. One addition: a `--check` mode (compare instead of write, fail on stale or unknown files), which `npm test` uses. The original toolchain regenerates all 34 content files byte for byte. `LEVELS.generated.md` is now generated for both games. |
| 3 | English voice lines | Appendix A | Five lines rewritten in D-003 now match the originals (`shared.success.4`, `nav.not-there`, `bal.count.exact`, `bal.found.again`, `bal.weigh.empty`). The Romanian lines were already identical. |
| 4 | Curriculum texts | Appendix A, doc 19 §5.5, rule 8 | `content/curriculum/competencies.ro.json` is now the original: 24 competences with their **verbatim official text**, source, act, URL and page, plus the unofficial English gloss. It replaces 18 entries that had `text: null` (D-002). `platform/curriculum/normalize.ts` derives the display code („MEM · CP · 2.1”) and the grade ids. The validators use the same function. |
| 5 | Competence display | doc 19 §5.5 | `ui/CompetencyText.tsx` is used in the competence list, picker and coverage. In Romanian it shows the official text (`lang="ro"`). In English it shows the gloss labelled “unofficial translation”, with the official text one tap away under “Official text (Romanian)”. New strings: `common:curriculum.unofficialGloss` and `.officialText`. `textPending` was removed. |
| 6 | **School members' addresses leaked to teachers** | doc 17 §2.6 | `GET /api/auth/organization/list-members` answered **200** to a teacher, with every member's e-mail address. The masking in `GET /api/v1/orgs/:id` could be bypassed this way. The spec's `disabledPaths` list (organization, admin, device and e-mail OTP endpoints) is now in `apps/api/src/auth/auth.ts`, and the new test in `test/schools.test.ts` expects 404. |
| 7 | **Adult gate bypass** | rule 2; doc 22 §2.6; doc 21 T21 | Typing `/cont?verificat=1` (or `?link=1`, `/cont/invitatie`, `/cont/parola-noua`) skipped the gate and then unlocked the **whole** adult area. Now only the reset page with a `token` and an invitation with an `id` skip it, and only that one page opens. Adults who arrive from a verification or magic-link e-mail answer the gate once. The spec's token landing page `/cont/verificare` is still to build (§3, B). Test: `screens/account/AdultArea.test.ts`. |
| 8 | Label policy (formula and markup injection) | doc 21 §2.6, T14 | `packages/shared/src/text.ts` is copied from the spec's compiled block. It applies to class names (30) and device labels (40 → 30, the spec's value). Labels can no longer start with `=`, `+`, `-` or `@`, or contain `<`, `>`, `@`, emoji, control characters or long numbers. Test: `apps/api/test/label.test.ts`, with the spec's cases. |

---

## 2. Doc 16: API, data model, sync, jobs

| Area | Spec | Code | Kind |
|---|---|---|---|
| Error codes | §4.2: `rate_limited`, `account.unverified`, `admin.two_factor_required`, `entitlement.required` (+`capability`), `privacy.org_owner`, separate `class.limit_reached` / `child.limit` / `device.limit`, `conflict` 409, `gone` 410, and about 20 more (`account.*`, `sync.*`, `privacy.*`, 11 `billing.*`, `content.not_found`) | `packages/shared/src/errors.ts`: `rate.limited`, `auth.unverified`, `auth.second_factor_required`, `capability.required`, `privacy.school_owner`, one `limit.reached`; extras `auth.locked`, `origin.refused`, `request.unsupported_type`, `privacy.subscription_live` | C |
| Problem shape | `code: z.string()` (open), `errors[{path: string}]`, standard HTTP titles | closed `z.enum`, `issues[{path: array}]`, custom titles | C |
| Environment names | `BETTER_AUTH_SECRET`, `HIBP_ENABLED`, `SMTP_HOST/PORT/USER/PASSWORD`, `OTLP_ENDPOINT`, `ENTITLEMENT_SIGNING_KEYS` + `ENTITLEMENT_ACTIVE_KID`; also `HASH_PEPPER`, `SITE_ORIGIN`, `EMAIL_*`, `S3_*`, `DATABASE_MIGRATION_URL`, `FLAG_SIGNUPS/SYNC/PAIRING/SCHOOL_REQUESTS` | `AUTH_SECRET`, `AUTH_BREACHED_PASSWORD_CHECK`, `SMTP_URL`, `OTEL_EXPORTER_OTLP_ENDPOINT`, `ENTITLEMENT_SIGNING_KEY` / `_PREVIOUS_KEYS`; the rest absent. Recipient hashes are keyed with the auth secret, not a pepper | C (S3: B) |
| Environment defaults and checks | §3.1: `FLAG_TRIAL` false, `FLAG_PLUS_CONTENT` false, `FLAG_ERROR_REPORTING` true; production requires rate limiting, https and proxy hops ≥ 1; legal versions required | trial and plus on, error reporting off; no cross-checks; legal versions optional | M (flag defaults: D) |
| Feature switches | 9 (adds `signups`, `sync`, `pairing`, `schoolRequests`); `PATCH /admin/switches/:name` with audit row | 5; one PATCH for all; no audit row | B (small) |
| IDs and timestamps | `uuid` columns, `generateId:'uuid'`, `timestamptz` | `text` ids, `timestamp` without zone in auth tables | B (migration) |
| Tables | `class_member`, `child_profile`, `sync_state`, `device_code`, `customer` (user or school), `data_request` (archive in object storage) | absent; `billing_customer` per user; exports stored as `bytea` | B |
| Columns | `user.kind/deleted_at/role`, `organization.locality/county/closed_at`, `class.grade/last_activity_at`, owner XOR org, `progress_event.origin_device_id`, `licence.seats/status/invoice_ref`, `audit_log.actor_type/reason/request_id`, `consent.locale/source/withdrawn_at` | absent; `staff` boolean instead of role | B |
| Rate-limit tables | ours `api_rate_limit`, the library's `rate_limit` | names reversed | M (migration) |
| Endpoints | e.g. `/privacy/consents`, `/billing/trial`, `/billing/subscription`, `/billing/webhooks/stripe`, `/devices/approve`, `/api/.well-known/jwks.json`, `/admin/orgs/:id` | `/me/consents`, `/me/trial`, `/me/subscription`, `/billing/webhook`, `POST /devices`, `/api/v1/entitlements/keys`, `/admin/schools/:id` | C |
| Missing endpoints | `DELETE /classes/:id`, `POST /telemetry/csp`, `PATCH`/`DELETE /orgs/:id`, `/orgs/:id/members`, `/orgs/:id/licence`, `/admin/data-requests`, `/admin/metrics`, ban/unban, `POST /api/auth/device/board-token` | absent | B |
| Sync wire format | cursor `<epoch>:<seq>`, `deviceId`, `rejected[{reason}]`, `hasMore`, durations ≤ 4 h | `c1.<seq>`, no device id, `code`, `more`, 24 h | C (epoch logic: B) |
| Jobs | 15 queues, Europe/Bucharest | 6 queues with other names, UTC | M (missing jobs: B) |
| Body limits | webhook 512 kB, telemetry 200 kB | 64 kB except sync | M |
| Matches | `validation.failed`, `auth.required`, `auth.forbidden`, `not_found`, `client.outdated`, `internal`, `service.unavailable`; port, pool, drain, timeouts; `class_level_state`; sync batch sizes; e-mail log and audit retention | — | — |

## 3. Doc 17: accounts, authentication, schools, boards

| Area | Spec | Code | Kind |
|---|---|---|---|
| Fresh session | 10 min, enforced on export, closure, school delete and transfer | `freshAge` 15 min; no route checks it | M + B |
| E-mail links | links open an app page; the API acts only when the adult presses a button (scanners must not use links up) | links act on open; magic-link tokens stored in plain text (`storeToken:'hashed'` missing) | B (+ M for hashing) |
| Rate limits | default 100/60 s; sign-in 300/60 s; sign-up 40/h; link, reset and resend 20/h; 2FA 100/60 s; key = exact client address | 60/60 s; 300/900 s; 10/h; 3/15 min; 5/15 min; key = /24 or /48 network | M (network key: D) |
| Account throttle | 5 failures / 15 min with `HASH_PEPPER`, answers the **same 401** as a wrong password | answers `429 auth.locked`, which reveals that the account exists | M |
| 2FA | library lockout 5 → 15 min per account; 10 backup codes; `trustDevice:true` refused | none | M |
| Staff | admin plugin role, password + code only, 12 h sessions, cannot disable 2FA; `make-staff` checks the account | boolean flag; `create-staff.ts` grants it without checks | B |
| `user.kind` | parent or teacher; only teachers create schools | absent | B + D |
| Schools | 300 members; invitation hooks (role allow-list, 50 a day, seats, audit, revoke boards on removal) | 200; no hooks | M + B |
| Role model | teacher sees only classes they are a member of (`class_member`) | every member sees every school class | B |
| Child profile | nickname `label(16)`; 12 animal avatars (`arici` … `caprioara`); bands `3-6`, `7-10`; at most 4, with a row lock | max 20 letters only; 10 sticker ids; four bands; 6; no lock | M + data migration (bands: D) |
| Pairing | library device authorization + `/device/board-token`; 32-symbol alphabet incl. L; cookie `__Host-poiana.device` = `<boardId>.<secret>`; 10 boards per adult; specific error codes | own flow; 31 symbols; `__Secure-` cookie with token only; no limit; `not_found` for every error | M / B (flow: D) |
| Unverified accounts | deleted after 7 days | 30 days | D |
| Matches | password 10–128, link and session lifetimes, no sign-up through magic links, Google prompt, cookie prefix and attributes, spoofed-address handling, invitation rules, 3 schools per adult, board expiry, strict child schema | — | — |

## 4. Doc 18: plans, entitlements, payments

| Area | Spec | Code | Kind |
|---|---|---|---|
| Capabilities | `content.plus, sync, classes.multiple, profiles.children, report.pdf, org.seats`; `free: []` | `content.plus, classes.multiple, profiles.children, offline.packs`; free has `profiles.children` | C (D for the bundles) |
| Entitlement token | 14 days; `iss` = app origin, `aud` = `poiana-web`; claim `caps`; `sub` = adult id; `token: null` without capabilities | 7 days; `poiana` / `poiana-app`; `cap`; `u:`/`d:` prefixes; always a token | C |
| **Key trust (offline)** | public keys compiled into the bundle; keys fetched at run time are never trusted; process exits if the active key is not published | the browser fetches the keys and stores them next to the token; the server makes a throwaway key and only warns | B (small), high risk |
| Entitlement sources | subscription, grant and licence computed per request | everything turned into grant rows | B |
| Licences and seats | `status`, `seats`, `invoice_ref`; `409 org.seat_limit`; `GET /orgs/:id/licence` | none | B |
| Webhooks | adds `charge.refunded`; no dunning e-mails of our own; `past_due` keeps access until the provider cancels | `invoice.payment_failed` with our own `payment-failed` e-mail; 7-day grace | M + D |
| School request | no session needed; county, locality, phone; honeypot; `new`/`resolved` | verified user required; four statuses | D |
| Trial | `POST /billing/trial {plan}` | `/me/trial`, family only, every capability | D |
| `plusContent` off | plus levels hidden entirely | the web never reads the flag; plus levels show as locked | M (child-facing) |
| Lookup keys | `family_monthly` … | `poiana_family_monthly` … | M |
| Matches | free/plus split of the 30 levels (16 free); the child-facing lock sentence; ES256 | — | — |

## 5. Docs 19–20: languages and design tokens

| Area | Spec | Code | Kind |
|---|---|---|---|
| Namespaces | common, shell, games, teacher, account, billing, school, admin, errors, emails, site, legal | different split (library, details, game, album, platform/*) | B |
| i18n package | `locales.ts`, `create.ts`, `server.ts` (`translatorFor`), `format.ts`, `pseudo.ts`, budgets; no import of `shared` | `index.ts` only; imports `@poiana/shared`; the API takes e-mail copy from `packages/emails` | B |
| Catalogue checker | 11 rules (plural, plural-de, tags, typography, length, unused…) | 3 rules | B |
| Zod error language | `z.config(ro()/en())` | absent | M |
| Token build | Style Dictionary 5.8; `tokens.json`, `email.ts`; component and stage tiers; rem units | hand build (D-007); px units | B |
| Token names | `--link`, `--border-decor`, `--tooltip-*`, `--scene-fallback`, `--status-*-solid` | `--text-link`; others absent | C (every stylesheet) |
| Dark theme | e.g. raised #262250, card #2F2A5E, quiet-face #3D3873, selected-bg #4129A6, progress-fill #8FE3B5 | raised and card swapped; other values differ | M (visual review) |
| Contrast theme | ink-900 #241F47 for text and edges, white status backgrounds, focus 6 px, scrim rgba(27,24,56,.7) | #000000, tinted backgrounds, 5 px, rgba(0,0,0,.6): about 25 values | M (visual review) |
| Contrast pairs | 33 named pairs | a different set | M |
| Token-usage check | all `.css` in ui, screens, app, engine-kit, design; flags `rgba(`; reads `tokens.json` | `.module.css` in ui and screens only; hex only | M |
| Matches | no browser language detection; `ro` default; `hreflang`; palette additions; default theme; Storybook and react-aria versions; the content validator's language rules | — | — |

## 6. Docs 21–22: security, operations, adult screens, site, back office

| Area | Spec | Code | Kind |
|---|---|---|---|
| CSP and headers | page policy adds `frame-src 'none'`, `upgrade-insecure-requests`, `report-to`; `/api/*` gets its own strict policy; `X-Frame-Options: DENY`; `CORP: same-origin`; 20-feature Permissions-Policy; `POST /telemetry/csp` | none of these; one policy for everything; nowhere to send reports, so the report-only period collects nothing | M + B (small) |
| HSTS | start at 86400 in the first production week | two years from day one | D |
| Origin guard | `403 auth.forbidden`, `Sec-Fetch-Site` fallback | `origin.refused` / `415`, no fallback | C |
| Rate limits | flood 1200/5 min, public 600/min, sync 30/min, pairing approve 10/10 min then a 10-min block; classes read, write, content, billing, schoolRequest, privacy, admin | 600/min, 120, 120, 10/15 min with no block; the classes are absent | M |
| **Database roles** | `poiana_migrator`, `poiana_app` (audit log insert and select only), `poiana_readonly`, `grants.sql` | absent (D-066); the API runs as the schema owner and can edit the audit log | B, high risk |
| Retention | deletion grace 30 d; webhooks 30 d payload / 13 months row; devices 180 d unused; progress events 13 months; invitations, grants, school requests and inactive classes purged | 14 d; 90 d; revoked only; the rest never purged | D (Q-DP-11), then M/B |
| Export | 3 a day, object storage, signed link valid 5 min | 1 a day, in the database (D-092) | D + B |
| Log redaction and telemetry | redact name, nickname, code, userCode, deviceCode, secret, url, ip, x-forwarded-for; 4 trace attributes, span events dropped | none of these names; 6 extra attributes; exception events kept | M |
| Routes | `/cont/parola`, `/cont/pastrare`, `/cont/verificare?tip&token`, `/cont#datele-mele|securitate|dispozitive`, `/cont/abonament?checkout=`, sign-in `returnTo` | `/cont/resetare` + `/cont/parola-noua`; no `/cont/pastrare`; extra `/cont/date`, `/cont/securitate`, `/cont/dispozitive`, `/cont/asociaza`, `/planuri/gata`, `/planuri/scoala`; `inapoi` | M + B; D for the extras |
| Back office | a typed reason (5–300 characters) for every read of one record, every reveal and every change; overview; user and school detail routes; `POST /admin/data-requests` | no reason; `/admin` redirects; extra `/admin/licente`, `/admin/acces` | B |
| Adult gate | 20 fixed questions; a new question after each wrong answer; the pause survives a reload (`sessionStorage`); „Altă întrebare”; keypad on touch screens only | random 12–19 × 3–9; same question; pause in memory only; no alternative; keypad always | M (child-facing) |
| Error map | `presentError` (key, surface, action), `ErrorBanner`; about 50 codes mapped | one key per code; about 18 codes | B |
| E-mails | 22 templates, e.g. existing-account, change-email, two-factor-changed, subscription started/cancelled/ended, class-inactive; subjects as written in §8 | 16 templates, three renamed, an extra `payment-failed`; most subjects differ | M + B |
| Site | pages profesori, preturi, siguranta, despre, contact, cookies, en/404; site CSP, og:image, JSON-LD; the app is `noindex` | absent; extra `/jocuri` | B |
| CI/CD | `deploy.yml`, `infra.yml` (OpenTofu), install-script and signature audit, SBOM, attestation, licence report, DAST | `ci.yml` and `security.yml` only (D-067, D-095) | B, waits on providers (D) |
| Matches | request id, referrer and nosniff headers, COOP; body limits; middleware order; session cookie; Sentry data collection off; health checks; pinned actions; non-root image; gate pause after 3 wrong answers; no adult area in classroom mode; admin 404 for non-staff | — | — |

---

## 7. Suggested order for the rest

1. **High risk, small (B or M):** compile the entitlement public keys into the bundle and stop trusting fetched keys, and make the server exit when the active key is missing; database roles and `grants.sql`; the CSP report endpoint and the missing headers; the throttle answering the same 401; hashed magic-link tokens; disable `trustDevice`; staff 12-hour sessions and the fresh-session guard on export, closure and school deletion; the back-office reason field; the remaining adult-gate rules (pause across reloads, new question after a wrong answer).
2. **One coordinated contract batch (C):** error codes and problem shape, environment names, endpoint paths, the token claims and lifetime, capability names, the sync wire format. Do these together, with a version bump, because devices keep tokens and outboxes from the old contract.
3. **Data model migration (B):** uuid ids, `class_member`, `child_profile` (nickname 16, 12 animal avatars, bands `3-6`/`7-10`), `sync_state`, `device_code`, customer per user or school, licences with seats, and the missing columns. Plan it with a restore drill (`tools/restore-drill.sh`).
4. **Decisions to send (D):** the trial and plus-content defaults, the `past_due` grace, the school request flow, the trial plan, the network-wide rate-limit key, HSTS ramp, retention periods and export storage (Q-DP-11 and doc 21 §8), the extra adult routes, unverified-account deletion after 7 days, and the board pairing mechanism.
5. **Theme values (M, with visual review):** the dark and contrast token values of doc 20 §3.2, the 33 contrast pairs, and the wider token-usage check.

Nothing in this report is legal advice. Where the spec says "question for a specialist", the item is listed as a decision, not a change.
