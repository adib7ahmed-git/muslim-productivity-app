#!/bin/sh
# Applies the migrations to an empty local Postgres database, then runs the privacy checks.
# Set DATABASE_URL to an empty throwaway database. Never point it at the real one.
set -e
cd "$(dirname "$0")/.."
for file in tests/stub.sql migrations/*.sql tests/privacy.sql tests/circles.sql tests/tidy.sql; do
  psql "$DATABASE_URL" -X -q -v ON_ERROR_STOP=1 -o /dev/null -f "$file"
done
echo "Database checks passed."
