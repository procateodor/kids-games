# Launch checklist

Doc 21 §10's own checklist was not received (the plan ends inside doc 16), so this list holds only
what the build itself knows is missing. Items marked **blocking** stop the launch. Whoever closes an
item writes the date and who approved it. Legal, tax and consumer-law items are for the specialists,
not the developers: this list records that a text or answer is missing, never what it should say.

## Legal slots (doc 21 §8)

| Slot | Where it goes | Status |
|---|---|---|
| Privacy notice, Romanian | `apps/site/src/legal/privacy.ro.html` | **blocking**: text not supplied |
| Privacy notice, English | `apps/site/src/legal/privacy.en.html` | **blocking**: text not supplied |
| Terms of use, Romanian | `apps/site/src/legal/terms.ro.html` | **blocking**: text not supplied |
| Terms of use, English | `apps/site/src/legal/terms.en.html` | **blocking**: text not supplied |
| Consumer information in the site's footer (company details) | `data-slot="company"` in `apps/site/src/layouts/Base.astro` | **blocking**: details not supplied |
| Pre-contract information before checkout | `apps/web/src/platform/legal/preContract.ts` | **blocking for checkout** (D-089); checkout stays switched off |
| Legal versions in `bootstrap` | `apps/api` config, changed whenever a text above changes | **blocking**: set when the texts are published |

## Open questions for specialists

| Question | Recorded in | Status |
|---|---|---|
| Seller of record, tax collection, invoices, withdrawal and renewal wording | DECISIONS.md D-089 | **blocking for checkout** |
| Retention periods for every row of the data inventory | DECISIONS.md D-092 (placeholders in `apps/api/src/modules/privacy/policy.ts`) | **blocking** |
| Whether the payment provider's customer record is deleted with an account | DECISIONS.md D-092 | **blocking** |
| Consent and age questions for child profiles and school use | DECISIONS.md D-082 | **blocking** |

## Product and infrastructure

| Item | Recorded in | Status |
|---|---|---|
| Production domains for the site (`SITE_URL`) and the app (`PUBLIC_APP_URL`) | DECISIONS.md D-094 | **blocking** |
| Staging environment and the deploy of every phase since 13 | DECISIONS.md D-067 | **blocking** |
| Payment provider test-mode run and live keys | DECISIONS.md D-089 | **blocking for checkout** |
| Export storage: object storage with signed links instead of the database (doc 15 §4.1) | DECISIONS.md D-092 | to decide before launch |
| Backups ageing out on the schedule of doc 21 §6 | DECISIONS.md D-092 | **blocking** (doc 21 not received) |

## Phase 20: hardening and launch readiness

| Item | Recorded in | Status |
|---|---|---|
| Production environment from infrastructure code; the production job of `deploy.yml` (approval, attestation, promotion by digest) | DECISIONS.md D-067, D-095 | **blocking**: providers not chosen |
| Data-processing agreements with every provider, signed before production data exists | DECISIONS.md D-095 | **blocking** |
| External penetration test; no open finding of high severity | DECISIONS.md D-095 | **blocking** (mandatory, doc 13 Phase 20 §5.7) |
| Authorization matrix and abuse-case tests against staging | DECISIONS.md D-095 | **blocking** |
| Review of every log sink for personal data | DECISIONS.md D-096 (the app's own logs and reports checked) | **blocking** for the providers' sinks |
| Content-Security-Policy: the report-only period on staging, then enforcement (`CSP_REPORT_ONLY=false`) | DECISIONS.md D-096 | **blocking** |
| Error reporting: projects in the provider's EU region; `SENTRY_DSN_API`, `SENTRY_DSN_WEB` set | DECISIONS.md D-096 | **blocking** |
| The alert set, one dashboard per service level with burn-rate alerts, and the hosted status page | DECISIONS.md D-095 | **blocking** (doc 21 §5.6, §5.8 not received) |
| Point-in-time recovery, and a full restore of production-sized data into an empty environment, timed | DECISIONS.md D-097; `tools/restore-drill.sh` | **blocking** (rehearsed locally only) |
| A deploy followed by a rollback; a migration applied while the previous version serves, with its `readyz` green | DECISIONS.md D-097 | **blocking** |
| Load check from three source addresses against staging, with the pass marks of doc 14 §8.4 | DECISIONS.md D-097; `tests/load/` | **blocking** |
| Security contact for `/.well-known/security.txt` (`SECURITY_CONTACT`) and the disclosure policy's response times | `SECURITY.md` | **blocking** |
| Accessibility conformance report against EN 301 549 and the external audit | `docs/accessibility-conformance.md` (a draft, not a report) | **blocking before the first school contract** |
| Every item above ticked, or accepted as a risk by the product owner in writing | — | **blocking** |
| Tag `v1.0.0`, and production deployed from the tagged commit | DECISIONS.md D-095 | not done: waits for every item above |
