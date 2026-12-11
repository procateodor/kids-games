#!/usr/bin/env bash
# The restore drill (doc 13 Phase 20 §5.5; doc 21 §6 was not received). Takes a logical backup of SOURCE_URL,
# restores it into a new, empty database on TARGET_ADMIN_URL's server, checks that every table has the same number of
# rows, and prints how long each step took. The drill database is dropped at the end unless KEEP=1.
#   SOURCE_URL=postgres://… TARGET_ADMIN_URL=postgres://…/postgres tools/restore-drill.sh
# Production uses the managed provider's point-in-time recovery; this drill rehearses the logical path and is the
# fallback when the provider's restore is not available. Prints no connection string and no data.
set -euo pipefail
: "${SOURCE_URL:?SOURCE_URL is required}"
: "${TARGET_ADMIN_URL:?TARGET_ADMIN_URL is required (a database on the target server, e.g. /postgres)}"
DRILL_DB="restore_drill_$(date +%s)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
now() { date +%s.%N; }
since() { awk -v a="$1" -v b="$(now)" 'BEGIN { printf "%.1f s", b - a }'; }
counts() {   # table name and exact row count, one per line, sorted
  psql "$1" -Atc "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1" |
    while read -r t; do printf '%s %s\n' "$t" "$(psql "$1" -Atc "select count(*) from \"$t\"")"; done
}
target_url() { local base="${TARGET_ADMIN_URL%/*}"; echo "$base/$DRILL_DB"; }

start=$(now)
t=$(now); pg_dump --format=custom --no-owner --no-privileges --file="$WORK/backup.dump" "$SOURCE_URL"
echo "backup:   $(since "$t"), $(du -h "$WORK/backup.dump" | cut -f1)"
counts "$SOURCE_URL" > "$WORK/source.txt"

t=$(now); psql "$TARGET_ADMIN_URL" -qc "create database \"$DRILL_DB\" template template0"   # truly empty
# Functions the schema needs before its tables (the uuidv7() stand-in on PostgreSQL before 18) come with the dump.
pg_restore --no-owner --no-privileges --exit-on-error --dbname="$(target_url)" "$WORK/backup.dump"
echo "restore:  $(since "$t")"
counts "$(target_url)" > "$WORK/target.txt"

if diff -u "$WORK/source.txt" "$WORK/target.txt" > "$WORK/diff.txt"; then
  echo "check:    $(wc -l < "$WORK/source.txt") tables, every row count equal"
else
  echo "check:    row counts differ"; cat "$WORK/diff.txt"; status=1
fi
[ "${KEEP:-0}" = 1 ] || psql "$TARGET_ADMIN_URL" -qc "drop database \"$DRILL_DB\""
echo "total:    $(since "$start") (PostgreSQL $(psql "$SOURCE_URL" -Atc 'show server_version'))"
exit "${status:-0}"
