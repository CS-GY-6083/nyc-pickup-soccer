-- Migration 002: indexes for the report and list queries (no data change).
--
-- For a database built before this change, such as the live Neon database.
-- A fresh db/reset.sh already includes them (schema.sql). Safe to run more
-- than once. Run it as the database owner:
--
--   psql "$OWNER_DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/002_indexes.sql

BEGIN;

-- Date-range reports and lists without a status filter.
CREATE INDEX IF NOT EXISTS idx_reservation_time ON Reservation (start_time);

-- Closures that haven't ended yet, per field (replaces the field-only index).
CREATE INDEX IF NOT EXISTS idx_closure_field_end ON FieldClosure (field_id, end_time);
DROP INDEX IF EXISTS idx_closure_field;

-- Counting a game's active sign-ups.
CREATE INDEX IF NOT EXISTS idx_registration_active ON GameRegistration (game_id)
    WHERE registration_status = 'registered';

COMMIT;
