#!/usr/bin/env bash
# Database backup for the hand-in: every table's structure and data in one
# SQL file (spec: "databases backup file (including table structures and
# inserted data)").
#
#   db/backup.sh                                          # local nyc_fields
#   DATABASE_URL='<owner URL, unpooled>' db/backup.sh     # e.g. the live Neon database
#
# Writes part3/backup/nyc_fields-YYYY-MM-DD.sql. Only reads the database.
# Left out: the rows of the login "session" table (private, short-lived;
# the table itself is kept), Neon's own neon_auth schema, and owners and
# GRANTs, so the file loads into any PostgreSQL 17 or newer server. Run db/roles.sql afterwards to recreate the
# app's roles and privileges.
#
# Restore into an empty database:
#   createdb nyc_fields_restored
#   psql -v ON_ERROR_STOP=1 -d nyc_fields_restored -f backup/nyc_fields-YYYY-MM-DD.sql
set -euo pipefail
cd "$(dirname "$0")/.."

SOURCE="${DATABASE_URL:-${PGDATABASE:-nyc_fields}}"
mkdir -p backup
OUT="backup/nyc_fields-$(date +%F).sql"

# pg_dump refuses a server newer than itself (the live Neon database runs
# PostgreSQL 18). If the pg_dump on PATH is older than the server, use the
# matching one from Homebrew or apt when it is installed
# (brew install postgresql@18). Set PG_DUMP to choose one yourself.
PG_DUMP="${PG_DUMP:-pg_dump}"
server=$(psql -d "$SOURCE" -tAc "SHOW server_version_num" | cut -c1-2)
client=$("$PG_DUMP" --version | sed -E 's/[^0-9]*([0-9]+).*/\1/')
if [ "$client" -lt "$server" ]; then
    for candidate in "/opt/homebrew/opt/postgresql@$server/bin/pg_dump" \
                     "/usr/local/opt/postgresql@$server/bin/pg_dump" \
                     "/usr/lib/postgresql/$server/bin/pg_dump"; do
        if [ -x "$candidate" ]; then PG_DUMP="$candidate"; break; fi
    done
fi

# --exclude-schema=neon_auth: Neon adds this schema for its own (unused)
# login feature; it isn't ours and may hold its configuration.
"$PG_DUMP" --no-owner --no-privileges --exclude-table-data=session --exclude-schema=neon_auth \
    -d "$SOURCE" -f "$OUT"
echo "Wrote part3/$OUT ($(wc -l < "$OUT" | tr -d ' ') lines) with $("$PG_DUMP" --version)."
