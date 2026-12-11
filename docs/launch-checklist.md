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
