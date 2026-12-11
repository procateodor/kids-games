#!/usr/bin/env bash
# Image smoke test (doc 16 §1.6): the production image migrates an empty PostgreSQL 18, starts, answers healthz,
# readyz and bootstrap, serves the platform build with the security headers (e2e/headers.spec.ts), and drains on
# SIGTERM with exit code 0. Local values only; nothing here is a secret.
#   tools/image-smoke.sh [image]        (default poiana:local; build it first, see apps/api/Dockerfile)
# Set SMOKE_SKIP_E2E=1 to skip the Playwright headers spec.
set -euo pipefail
IMAGE="${1:-poiana:local}"
NET="poiana-smoke-$$"
DB="poiana-smoke-db-$$"
APP="poiana-smoke-app-$$"
PORT="${SMOKE_PORT:-18787}"
PASS="smoke-only-$$"
cleanup() {
  docker rm -f "$APP" "$DB" >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
}
trap cleanup EXIT
fail() { echo "image-smoke: FAIL: $*" >&2; docker logs "$APP" 2>&1 | tail -20 >&2 || true; exit 1; }

docker network create "$NET" >/dev/null
docker run -d --name "$DB" --network "$NET" -e POSTGRES_USER=poiana -e POSTGRES_PASSWORD="$PASS" -e POSTGRES_DB=poiana postgres:18 >/dev/null
for _ in $(seq 1 60); do docker exec "$DB" pg_isready -U poiana -d poiana >/dev/null 2>&1 && break; sleep 1; done
docker exec "$DB" pg_isready -U poiana -d poiana >/dev/null || fail "postgres did not start"

ENV=(--env-file "$(dirname "$0")/../infra/ci-smoke.env" -e APP_ORIGIN="http://localhost:$PORT"
     -e DATABASE_URL="postgres://poiana:$PASS@$DB:5432/poiana")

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
  echo "image-smoke: headers spec"
  (cd "$(dirname "$0")/../apps/web" && E2E_API_URL="http://localhost:$PORT" npx playwright test headers --project=desktop --reporter=line) || fail "headers spec"
fi

echo "image-smoke: drain on SIGTERM"
docker stop -t 15 "$APP" >/dev/null
code="$(docker inspect -f '{{.State.ExitCode}}' "$APP")"
[ "$code" = "0" ] || fail "exit code $code after SIGTERM"
docker logs "$APP" 2>&1 | grep -q '"draining"\|drain' || fail "no drain line in the log"
if docker logs "$APP" 2>&1 | grep -q "$PASS"; then fail "the database password appeared in the log"; fi
echo "image-smoke: OK"
