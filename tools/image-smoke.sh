#!/usr/bin/env bash
# Image smoke test (doc 16 §1.6): the production image migrates an empty PostgreSQL 18, starts, answers healthz,
# readyz and bootstrap, serves the platform build, passes the platform specs (e2e/platform: security headers, the
# adult area, accounts and e-mail through a mail catcher), and drains on SIGTERM with exit code 0. The database
# password and the auth secret are made up for each run and never printed.
#   tools/image-smoke.sh [image]        (default poiana:local; build it first, see apps/api/Dockerfile)
# Set SMOKE_SKIP_E2E=1 to skip the Playwright specs.
set -euo pipefail
IMAGE="${1:-poiana:local}"
NET="poiana-smoke-$$"
DB="poiana-smoke-db-$$"
MAIL="poiana-smoke-mail-$$"
APP="poiana-smoke-app-$$"
PORT="${SMOKE_PORT:-18787}"
MAIL_PORT="${SMOKE_MAIL_PORT:-18025}"
PASS="$(openssl rand -hex 16)"
AUTH_SECRET="$(openssl rand -hex 32)"
cleanup() {
  docker rm -f "$APP" "$DB" "$MAIL" >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
}
trap cleanup EXIT
fail() { echo "image-smoke: FAIL: $*" >&2; docker logs "$APP" 2>&1 | tail -20 >&2 || true; exit 1; }

docker network create "$NET" >/dev/null
docker run -d --name "$DB" --network "$NET" -e POSTGRES_USER=poiana -e POSTGRES_PASSWORD="$PASS" -e POSTGRES_DB=poiana postgres:18 >/dev/null
for _ in $(seq 1 60); do docker exec "$DB" pg_isready -U poiana -d poiana >/dev/null 2>&1 && break; sleep 1; done
docker exec "$DB" pg_isready -U poiana -d poiana >/dev/null || fail "postgres did not start"
docker run -d --name "$MAIL" --network "$NET" -p "127.0.0.1:$MAIL_PORT:8025" axllent/mailpit:v1.34.1 >/dev/null

# The entitlement signing key is made for this run, like AUTH_SECRET, and never written to disk or printed.
ENTITLEMENT_SIGNING_KEY="$(node -e "const k=require('crypto').generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey.export({format:'jwk'});process.stdout.write(JSON.stringify({...k,kid:'smoke'}))")"
ENV=(--env-file "$(dirname "$0")/../infra/ci-smoke.env" -e APP_ORIGIN="http://localhost:$PORT"
     -e DATABASE_URL="postgres://poiana:$PASS@$DB:5432/poiana" -e AUTH_SECRET="$AUTH_SECRET"
     -e ENTITLEMENT_SIGNING_KEY="$ENTITLEMENT_SIGNING_KEY"
     -e SMTP_URL="smtp://$MAIL:1025")

echo "image-smoke: migrate"
docker run --rm --network "$NET" "${ENV[@]}" "$IMAGE" node dist/migrate.js || fail "migration"
echo "image-smoke: migrate again (repeatable)"
docker run --rm --network "$NET" "${ENV[@]}" "$IMAGE" node dist/migrate.js || fail "second migration"

echo "image-smoke: start"
docker run -d --name "$APP" --network "$NET" -p "$PORT:8787" "${ENV[@]}" "$IMAGE" >/dev/null
for _ in $(seq 1 60); do curl -fs "http://localhost:$PORT/api/readyz" >/dev/null 2>&1 && break; sleep 1; done
curl -fs "http://localhost:$PORT/api/healthz" | grep -q '"release":"smoke"' || fail "healthz"
curl -fs "http://localhost:$PORT/api/readyz" | grep -q '"migrations":true' || fail "readyz"
curl -fs -H 'X-Client-Version: smoke' "http://localhost:$PORT/api/v1/bootstrap" | grep -q '"apiVersion":1' || fail "bootstrap"
curl -fsI "http://localhost:$PORT/" | grep -qi '^content-security-policy:' || fail "enforced CSP on the page"
curl -fsI "http://localhost:$PORT/" | grep -qi '^strict-transport-security:' || fail "HSTS outside local"
[ "$(docker inspect -f '{{.Config.User}}' "$IMAGE")" = "node" ] || fail "image must run as the unprivileged user"

if [ -z "${SMOKE_SKIP_E2E:-}" ]; then
  echo "image-smoke: platform specs"
  (cd "$(dirname "$0")/../apps/web" && E2E_API_URL="http://localhost:$PORT" E2E_MAIL_URL="http://localhost:$MAIL_PORT" npm run e2e:platform -- --reporter=line) || fail "platform specs"
fi

echo "image-smoke: drain on SIGTERM"
docker stop -t 15 "$APP" >/dev/null
code="$(docker inspect -f '{{.State.ExitCode}}' "$APP")"
[ "$code" = "0" ] || fail "exit code $code after SIGTERM"
# The log is read once: `docker logs | grep -q` under pipefail fails when grep stops at the first match and docker
# logs is killed writing the rest (SIGPIPE), so a line that is there would read as missing.
LOGS="$(docker logs "$APP" 2>&1)"
grep -q '"draining"\|drain' <<<"$LOGS" || fail "no drain line in the log"
if grep -qF "$PASS" <<<"$LOGS"; then fail "the database password appeared in the log"; fi
if grep -qF "$AUTH_SECRET" <<<"$LOGS"; then fail "the auth secret appeared in the log"; fi
if grep -qi "@example.test" <<<"$LOGS"; then fail "an e-mail address appeared in the log"; fi
echo "image-smoke: OK"
