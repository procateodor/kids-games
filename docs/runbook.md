# Operator runbook

How to run Poiana in staging and production. Doc 21 (operations) was not received, and the hosting providers are
not chosen yet (DECISIONS.md D-067). So this runbook describes the procedures the code supports. Each
provider-specific step is marked **(provider)** and gets filled in when the providers are chosen.

## 1. What runs

| Part | What it is | Where it is defined |
|---|---|---|
| App and API | one container image: the API process serves `/api/*` and the platform build of the web app on one origin | `apps/api/Dockerfile` |
| Release step | `node dist/migrate.js`: applies database migrations, then exits | same image |
| Jobs | pg-boss inside the API process (e-mail, sync expiry, billing, privacy, retention) | `apps/api/src/jobs/queue.ts` |
| Database | PostgreSQL 18 (managed) **(provider)** | |
| Public site | static files from `apps/site/dist` **(provider)** | `apps/site` |

Configuration comes only from environment variables (`apps/api/src/config.ts`), and secrets only from the secret
store **(provider)**. Never put a secret in a file, an image, a log or a ticket.

## 2. Health

- `GET /api/healthz`: the process answers.
- `GET /api/readyz`: the database answers, this image's migrations are applied, the queue runs, and the process is
  not draining. The proxy sends traffic only to ready instances.
- Logs are one JSON line per request (route pattern, status, duration, address prefix). There are no bodies, no
  queries and no addresses.
- Metrics and traces go out over OTLP when `OTEL_EXPORTER_OTLP_ENDPOINT` is set.
- Error reports go out when `SENTRY_DSN_API`/`SENTRY_DSN_WEB` are set and the `errorReporting` switch is on.

## 3. Deploy

1. CI is green on the commit: `ci.yml` and `security.yml`.
2. Build the image with `APP_RELEASE=<tag>`, `SENTRY_DSN_WEB` and `SECURITY_CONTACT`. Attest it, and promote it by
   digest **(provider)**.
3. Run the release step with the new image. Migrations are **expand-and-contract**: a release only adds (tables,
   nullable columns, indexes made concurrently), so the previous version keeps working. A later release removes
   what nothing uses any more.
4. Roll the instances. Each old instance gets SIGTERM, answers `readyz` 503, waits `DRAIN_SECONDS` (default 10),
   finishes its requests and stops. The platform's stop timeout must be longer than `DRAIN_SECONDS` + 30 s
   **(provider)**.
5. Check: `readyz` green, the error rate unchanged, and `bootstrap` reporting the new `release`.

`readyz` of the previous version stays green after the next release's migration, because it checks only for its own
newest migration (`apps/api/src/lib/readiness.ts`). Not yet tested against staging (DECISIONS.md D-097).

### 3a. Static web app on GitHub Pages

The `off` build (no accounts on a server, nothing sent anywhere) is published by the `pages-build` and `pages-deploy` jobs of
`.github/workflows/ci.yml` on a push to main, once the web checks (`web`, `web-e2e`) have passed. It can also be
started by hand on main: Actions → ci → Run workflow.

One-time setup:

1. GitHub → Settings → Pages → Build and deployment → Source: **GitHub Actions**. On a private repository this needs
   a paid GitHub plan, and the published site is public either way (only Enterprise Cloud offers private Pages).
2. Optional repository variable `SECURITY_CONTACT` (`mailto:…` or `https://…`) writes `/.well-known/security.txt`.
3. The site is served at `https://<owner>.github.io/kids-games/`. The build reads that sub-path from the Pages
   settings (`VITE_BASE`), so a custom domain added later in the same settings works without a change.

What differs from other hosts:

- Pages has no rewrites. `apps/web/scripts/write-static-pages.mjs` writes an `index.html` for each public route
  (`jocuri/`, each game, `album/` and `progres/`, the last two `noindex`), each with its own title, description and
  canonical, so they answer 200; any other path gets `404.html` (the app, `noindex`). It also writes `robots.txt`
  and `sitemap.xml` with absolute URLs. On a project site (`<owner>.github.io/kids-games/`) search engines read only
  the host's own `robots.txt`: submit the sitemap in Search Console; with a custom domain the file is used as is.
- `apps/web/scripts/prerender-hero.mjs` copies the landing's rendered hero into `index.html` (headless Chromium), so
  phones paint it before the JavaScript has run. A small inline gate hides it for returning visitors, English,
  reduced motion and other paths; it suits hosts without a Content-Security-Policy, like Pages.
- Pages cannot send custom headers: `dist/_headers` (CSP, `Referrer-Policy`, `Permissions-Policy`, cache rules) is
  not used there. A host that reads `_headers` is needed before the security headers of doc 21 §2 apply.
- To roll back, re-run the ci run of an earlier commit on main (Actions → ci → the run → Re-run all jobs).

## 4. Roll back

- **The code:** promote the previous image digest; it starts against the expanded schema. Do not roll back
  migrations: write a new forward migration if one is wrong.
- **Old installed apps:** raise `MIN_CLIENT_VERSION` to retire them. Their API calls get 426, and the app offers the
  update on its library screens, never during play.

## 5. Switches

Change the feature switches in the back office (`/admin/comutatoare`, staff with a second factor; every change is
audited) or as defaults through `FLAG_*` variables.

| Switch | Off means |
|---|---|
| `maintenance` | on: every `/api` call except `bootstrap` gets 503, while anonymous play goes on |
| `errorReporting` | no error report leaves the API or the app |
| `trial` | no new trials |
| `plusContent` | no plus content is served |
| `checkout` | no purchase (off by default: D-089) |

## 6. Backups and restore

- **Point-in-time recovery** is the managed database's **(provider)**. Doc 21 §6 (schedules and retention) was not
  received.
- `tools/restore-drill.sh` rehearses a logical restore into an empty database. It checks every table's row count and
  prints the times. Run it every quarter against a production-sized copy and record the times in
  `docs/test-report.md`.

## 7. PostgreSQL major upgrade

1. Read the release notes. Run the integration suite against the new major (`DATABASE_URL=… npm run test:integration -w @poiana/api`).
2. Rehearse on a copy: restore the latest backup into a new server of the new major (`tools/restore-drill.sh`), run
   the release step, then run the platform specs against it.
3. Upgrade staging in place **(provider)**. Watch `readyz`, the error rate and query times for a day.
4. Upgrade production in a quiet hour (not a school morning) with `maintenance` on. Anonymous play is not affected.
   Then switch `maintenance` off.
5. Keep the pre-upgrade backup until the next quarterly restore drill.

## 8. Load check

`tests/load/` (k6): run it before each school year against staging (`tests/load/README.md`).

## 9. Data requests

Exports and deletions are self-service (`/cont/date`). Staff can see their state in `/admin/date`. A deletion cannot
be undone after its 14 days. Nobody restores a deleted account from a backup. **Whether backups must be cleaned
after a deletion is a question for the specialists** (launch checklist).
