#!/usr/bin/env bash
# Demo morning: rebuild the LIVE database with today's dates, then check
# the live site. It runs db/reset.sh with the owner connection from
# part3/.env.production.local, so the secret URL is never typed or shown.
#
#   part3/db/reset-live.sh
#
# This WIPES the live database first (every account, game and sign-up made
# on the site) and reloads schema, roles, the sample data, the NYC fields
# and the demo data. It asks you to type RESET before it changes anything.
# No .env.production.local? From part3/: vercel env pull .env.production.local --environment=production
set -euo pipefail
cd "$(dirname "$0")"

ENV_FILE=../.env.production.local
if [ ! -f "$ENV_FILE" ]; then
    echo "Missing part3/.env.production.local. From part3/, run: vercel env pull .env.production.local --environment=production"
    exit 1
fi
OWNER=$(grep '^DATABASE_URL_UNPOOLED=' "$ENV_FILE" | cut -d= -f2- | tr -d '"')
if [ -z "$OWNER" ]; then
    echo "DATABASE_URL_UNPOOLED is not set in part3/.env.production.local."
    exit 1
fi
HOST=$(printf '%s' "$OWNER" | sed -E 's#^[a-z]+://[^@]*@([^/:?]+).*#\1#')

echo "This WIPES the live database ($HOST) and reloads the sample and demo data with today's dates."
read -r -p "Type RESET to continue: " answer
if [ "$answer" != "RESET" ]; then
    echo "Nothing changed."
    exit 1
fi

DATABASE_URL="$OWNER" ./reset.sh

echo
echo "Live database now:"
psql "$OWNER" -Atc "SELECT '  ' || count(*) || ' games, ' ||
                           (SELECT count(*) FROM GameState WHERE game_state = 'confirmed') || ' upcoming with the field approved, ' ||
                           (SELECT count(*) FROM GameRegistration) || ' sign-ups, ' ||
                           (SELECT count(*) FROM GameRating) || ' ratings'
                    FROM PickupGame"

SITE="${SITE:-https://nyc-pickup-soccer.vercel.app}"
printf 'Live site health (%s): ' "$SITE"
curl -fsS "$SITE/api/health" && echo
