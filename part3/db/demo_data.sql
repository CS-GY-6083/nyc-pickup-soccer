-- =====================================================================
-- NYC Pickup Soccer System
-- CS-GY 6083 Course Project, Part 3: demo data (a year of activity)
-- DBMS: PostgreSQL 17
--
-- seed.sql has a dozen users and about two dozen games, so the report
-- charts, the map and the rating pages look empty. This file adds a
-- believable year of activity on top of it:
--   44 users: 40 players and 4 organizers. Every one of them logs in
--        with the password demo123 (stored as md5('demo123'), the same
--        md5 convention as seed.sql). The seed's own logins still work.
--   8 field closures (5 past, 3 upcoming), recorded by the two admins
--   about 255 past games, 2025-11-10 to 2026-11-08, on 33 chosen fields
--        in all five boroughs (12 seed fields, 21 open-data fields):
--        mostly completed, some called off, some bookings rejected
--        (with a reason), a few never approved. Quiet in winter, busy
--        from spring to fall; weekday evenings and weekend daytimes.
--   about 43 upcoming games, 2026-11-10 to 2026-12-06: mostly "Game on",
--        some waiting on the field, a few nearly full, one full, two
--        delayed, plus pending requests that compete for the same slot
--   about 3,000 sign-ups (about 1 in 9 later cancelled) and 865 ratings
-- (exact numbers: the default reset.sh, with open-data fields loaded)
-- The seed's demo accounts stay the busiest: Grace Kim and Liam O'Brien
-- play the most (70-80 games in the year, up to three a week), Kwame
-- Mensah hosts the most games (with a weekly winter game), Maria Lopez
-- reviews most bookings. Some of Grace's games are left unrated, so the
-- demo can rate one.
--
-- Like seed.sql, it is written as if today were Monday 2026-11-09;
-- shift_dates.sql (run after it by reset.sh) moves every date forward
-- to the current week. Nothing here changes a row of seed.sql.
--
-- Loaded by reset.sh after seed.sql and open_data_fields.sql. Skip it
-- with DEMO_DATA=0. The tests never load it (server/test/run.mjs loads
-- only schema.sql, roles.sql and seed.sql).
--
-- Deterministic: there is no random(). Every "random" choice is the md5
-- hash of a fixed text key (pg_temp.h below), so every run produces the
-- same rows. Ids come from the identity columns, after the seed's.
-- Fields that are missing (OPEN_DATA_FIELDS=0) are simply left out: the
-- games then go to the 12 seed fields.
-- =====================================================================

BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM Users WHERE email = 'grace.kim@example.com') THEN
        RAISE EXCEPTION 'demo_data.sql needs the sample data: load seed.sql first (reset.sh does both)';
    END IF;
    IF EXISTS (SELECT 1 FROM Users WHERE email = 'jamal.washington@example.com') THEN
        RAISE EXCEPTION 'The demo data is already loaded. Run reset.sh to start again.';
    END IF;
END $$;

-- h(key): a number between 0 and 1 taken from the md5 hash of key.
-- The same key always gives the same number. Temporary: it disappears
-- when this script's session ends.
CREATE FUNCTION pg_temp.h(key text) RETURNS double precision
    LANGUAGE sql IMMUTABLE
    AS $$ SELECT ((('x' || substr(md5(key), 1, 8))::bit(32)::bigint + 0.5) / 4294967296.0)::double precision $$;


-- ---------------------------------------------------------------------
-- 1. Users: 4 organizers and 40 players, password demo123.
--    Email = first.last@example.com (none clash with seed.sql).
-- ---------------------------------------------------------------------
INSERT INTO Users (name, email, password_hash, role)
SELECT v.name, lower(replace(v.name, ' ', '.')) || '@example.com', md5('demo123'), v.role
FROM (VALUES
    ( 1, 'Jamal Washington', 'organizer'),
    ( 2, 'Nadia Petrova',    'organizer'),
    ( 3, 'Ricardo Alvarez',  'organizer'),
    ( 4, 'Siobhan Murphy',   'organizer'),
    ( 5, 'Andre Baptiste',   'player'),
    ( 6, 'Camila Torres',    'player'),
    ( 7, 'Ethan Nguyen',     'player'),
    ( 8, 'Zainab Okafor',    'player'),
    ( 9, 'Marco Bianchi',    'player'),
    (10, 'Leila Hosseini',   'player'),
    (11, 'Jordan Brooks',    'player'),
    (12, 'Sakura Watanabe',  'player'),
    (13, 'Ryan Gallagher',   'player'),
    (14, 'Amara Nwosu',      'player'),
    (15, 'Gabriel Santos',   'player'),
    (16, 'Sara Cohen',       'player'),
    (17, 'Tariq Hussain',    'player'),
    (18, 'Elena Popescu',    'player'),
    (19, 'Darnell Jackson',  'player'),
    (20, 'Ana Morales',      'player'),
    (21, 'Hiroshi Sato',     'player'),
    (22, 'Rosa Delgado',     'player'),
    (23, 'Minjun Lee',       'player'),
    (24, 'Olivia Bennett',   'player'),
    (25, 'Samuel Adeyemi',   'player'),
    (26, 'Valentina Cruz',   'player'),
    (27, 'Ibrahim Toure',    'player'),
    (28, 'Natalia Kowalski', 'player'),
    (29, 'Vikram Rao',       'player'),
    (30, 'Chiara Esposito',  'player'),
    (31, 'Malik Robinson',   'player'),
    (32, 'Ingrid Larsen',    'player'),
    (33, 'Pablo Ortega',     'player'),
    (34, 'Aaliyah Grant',    'player'),
    (35, 'Lukas Becker',     'player'),
    (36, 'Nia Campbell',     'player'),
    (37, 'Rohan Kapoor',     'player'),
    (38, 'Yara Khalil',      'player'),
    (39, 'Sean Fitzgerald',  'player'),
    (40, 'Mariana Souza',    'player'),
    (41, 'Kwabena Asante',   'player'),
    (42, 'Julia Novak',      'player'),
    (43, 'Felipe Castro',    'player'),
    (44, 'Hana Yilmaz',      'player')
) AS v(ord, name, role)
ORDER BY v.ord;


-- ---------------------------------------------------------------------
-- 2. Who and where: the pools the games are drawn from.
--    weight = how often each one is picked (relative).
-- ---------------------------------------------------------------------

-- Fields: the 12 seed fields and 21 well-known open-data fields (lit
-- turf for weekday evenings, big grass parks for weekends), all five
-- boroughs. A field that is not loaded is skipped by the join.
CREATE TEMP TABLE demo_field ON COMMIT DROP AS
SELECT f.field_id, f.name, f.borough, v.weight
FROM (VALUES
    ('Randall''s Island Field 10',                          3.0),
    ('Central Park North Meadow Field 5',                   2.0),
    ('Thomas Jefferson Park Soccer Field',                  1.5),
    ('Parade Ground Field 3',                               3.0),
    ('Red Hook Recreation Area Field 7',                    2.5),
    ('McCarren Park Soccer Field',                          3.0),
    ('Flushing Meadows Corona Park Field 4',                2.5),
    ('Juniper Valley Park Field 2',                         2.0),
    ('Van Cortlandt Park Parade Ground 1',                  2.0),
    ('Macombs Dam Park Soccer Field',                       2.5),
    ('Pelham Bay Park Field 3',                             1.0),
    ('Clove Lakes Park Field 1',                            1.2),
    -- NYC Open Data fields (open_data_fields.sql)
    ('De Witt Clinton Park Soccer Field 1',                 2.0),
    ('James J Walker Park Soccer Field 1',                  1.5),
    ('John V. Lindsay East River Park Soccer Field 2',      2.0),
    ('Harlem River Park Soccer Field 1',                    1.2),
    ('Randall''s Island Park Soccer Field 70',              1.5),
    ('Inwood Hill Park Soccer Field 1',                     1.0),
    ('Bushwick Inlet Park Soccer Field 1',                  2.0),
    ('Bush Terminal Piers Park Soccer Field 1',             1.5),
    ('Sunset Park Soccer Field 1A',                         1.5),
    ('Calvert Vaux Park Soccer Field 1',                    1.0),
    ('Prospect Park Soccer Field 1',                        1.5),
    ('Astoria Park Soccer Field 1',                         2.0),
    ('College Point Fields Soccer Field 1',                 1.0),
    ('Roy Wilkins Recreation Center Soccer Field 1',        1.0),
    ('Cunningham Park Soccer Field 1',                      1.0),
    ('Crotona Park Soccer Field 2',                         1.2),
    ('Soundview Park Soccer Field 1',                       1.0),
    ('Van Cortlandt Park Soccer Field 1',                   1.0),
    ('Freshkills Park Soccer Field 3',                      0.8),
    ('Gen. Douglas MacArthur Park Soccer Field 1',          0.8),
    ('Willowbrook Park Soccer Field 1',                     0.6)
) AS v(name, weight)
JOIN Field f ON f.name = v.name;

-- Organizers: each hosts mostly in a home borough or two. Kwame hosts
-- the most (a little less of the upcoming month, so his sign-ups chart
-- has no spike). quality nudges the ratings of their games up or down.
-- Kwame's upcoming games are all approved (pending_ok = false), so he
-- stays far from the 10-pending-bookings limit for the demo.
CREATE TEMP TABLE demo_organizer ON COMMIT DROP AS
SELECT u.user_id, u.email, v.weight, v.weight_upcoming, v.home, v.pending_ok, v.quality
FROM (VALUES
    ('kwame.mensah@example.com',     4.0, 3.0, ARRAY['Brooklyn', 'Bronx'],          false,  0.30),
    ('sofia.rossi@example.com',      2.5, 2.5, ARRAY['Manhattan', 'Brooklyn'],      true,   0.15),
    ('daniel.park@example.com',      2.0, 2.0, ARRAY['Queens', 'Staten Island'],    true,   0.00),
    ('aisha.rahman@example.com',     2.5, 2.5, ARRAY['Brooklyn', 'Queens'],         true,   0.10),
    ('tomas.rivera@example.com',     2.0, 2.0, ARRAY['Queens', 'Bronx'],            true,  -0.30),
    ('jamal.washington@example.com', 3.0, 3.0, ARRAY['Bronx', 'Manhattan'],         true,   0.10),
    ('nadia.petrova@example.com',    2.5, 2.5, ARRAY['Manhattan'],                  true,   0.20),
    ('ricardo.alvarez@example.com',  2.0, 2.0, ARRAY['Queens'],                     true,  -0.20),
    ('siobhan.murphy@example.com',   1.5, 1.5, ARRAY['Staten Island', 'Brooklyn'],  true,   0.00)
) AS v(email, weight, weight_upcoming, home, pending_ok, quality)
JOIN Users u ON u.email = v.email;

-- Everyone who can sign up (organizers too, for other people's games).
-- Grace and Liam play the most; the seed's other players are regulars;
-- the new players are mostly occasional with a few regulars.
CREATE TEMP TABLE demo_player ON COMMIT DROP AS
SELECT u.user_id, u.email, w.weight,
       -- upcoming games: Grace and Liam are in a handful, not most
       CASE u.email WHEN 'grace.kim@example.com'   THEN 1.0
                    WHEN 'liam.obrien@example.com' THEN 0.9
                    ELSE w.weight END AS weight_upcoming
FROM Users u
CROSS JOIN LATERAL (
    SELECT CASE WHEN u.email = 'grace.kim@example.com'   THEN 2.4
                WHEN u.email = 'liam.obrien@example.com' THEN 1.9
                WHEN u.role = 'organizer'                THEN 0.3
                WHEN u.password_hash <> md5('demo123')   THEN 0.6 + 0.9 * pg_temp.h('regular ' || u.email)
                ELSE 0.3 + 1.5 * pg_temp.h('regular ' || u.email) ^ 2
           END AS weight
) AS w
WHERE u.role <> 'admin';


-- ---------------------------------------------------------------------
-- 3. Field closures. Added before the games, so no approved game is
--    put on a closed field. The reasons name no dates: shift_dates.sql
--    moves every closure by whole weeks.
-- ---------------------------------------------------------------------
INSERT INTO FieldClosure (field_id, start_time, end_time, reason, created_by)
SELECT f.field_id, v.start_time::timestamp, v.end_time::timestamp, v.reason, u.user_id
FROM (VALUES
    -- past
    ('Randall''s Island Field 10',          '2026-01-24 00:00', '2026-01-31 00:00', 'Snow clearing and turf inspection after a winter storm',    'maria.lopez@example.com'),
    ('Van Cortlandt Park Parade Ground 1',  '2026-04-06 00:00', '2026-04-20 00:00', 'Spring lawn renovation',                                     'david.chen@example.com'),
    ('McCarren Park Soccer Field',          '2026-06-13 07:00', '2026-06-14 22:00', 'Weekend youth tournament',                                   'maria.lopez@example.com'),
    ('Macombs Dam Park Soccer Field',       '2026-07-04 07:00', '2026-07-04 22:00', 'Summer community festival',                                  'maria.lopez@example.com'),
    ('Astoria Park Soccer Field 1',         '2026-08-10 00:00', '2026-08-15 00:00', 'Turf seam repair',                                           'david.chen@example.com'),
    -- upcoming
    ('Crotona Park Soccer Field 2',         '2026-11-23 00:00', '2026-12-07 00:00', 'Field lighting upgrade',                                     'maria.lopez@example.com'),
    ('Thomas Jefferson Park Soccer Field',  '2026-11-30 00:00', '2026-12-04 00:00', 'Goal and net replacement',                                   'maria.lopez@example.com'),
    ('Red Hook Recreation Area Field 7',    '2026-12-05 07:00', '2026-12-05 22:00', 'Youth league tournament (all day)',                          'david.chen@example.com')
) AS v(field, start_time, end_time, reason, admin)
JOIN Field f ON f.name = v.field
JOIN Users u ON u.email = v.admin
ORDER BY v.start_time;


-- ---------------------------------------------------------------------
-- 4. The games, planned in a scratch table first (one row = one field
--    booking and its game), then copied into Reservation/PickupGame.
--    key: the text every hash for that game starts from.
-- ---------------------------------------------------------------------
CREATE TEMP TABLE demo_game (
    key              text PRIMARY KEY,
    day              date      NOT NULL,
    upcoming         boolean   NOT NULL,
    field_id         int       NOT NULL,
    start_time       timestamp NOT NULL,
    end_time         timestamp,
    organizer_id     int,
    format           varchar(10),
    skill_level      varchar(20),
    max_players      smallint,
    booking_status   varchar(20),
    game_status      varchar(20),
    requested_at     timestamp,
    reviewed_by      int,
    reviewed_at      timestamp,
    rejection_reason varchar(255),
    delayed          boolean NOT NULL DEFAULT false,
    delay_note       varchar(200),
    signups          int,       -- players still registered
    leavers          int,       -- players who signed up and later left
    pull             int NOT NULL DEFAULT 1,  -- >1: players pick this game first
    reservation_id   int,
    game_id          int,
    UNIQUE (field_id, start_time)
) ON COMMIT DROP;

-- 4a. A few hand-made games for specific demo moments.
INSERT INTO demo_game (key, day, upcoming, field_id, start_time, end_time, organizer_id,
                       format, skill_level, max_players, booking_status, game_status,
                       requested_at, reviewed_by, reviewed_at, rejection_reason, signups, leavers)
SELECT v.key, v.start_time::date, v.start_time::timestamp > TIMESTAMP '2026-11-09', f.field_id,
       v.start_time::timestamp, v.end_time::timestamp, o.user_id,
       v.format, v.skill, v.max_players, v.booking, v.game,
       v.requested_at::timestamp, a.user_id, v.reviewed_at::timestamp, v.reason, v.signups, 0
FROM (VALUES
    -- Two pending requests for overlapping slots on the same field (twice):
    -- the admin queue shows them as competing; approving one blocks the other.
    ('x competing 1', 'McCarren Park Soccer Field',         '2026-11-28 10:00', '2026-11-28 12:00', 'jamal.washington@example.com', '7v7', 'intermediate', 16, 'pending',  'scheduled', '2026-11-06 19:10', NULL, NULL, NULL, 5),
    ('x competing 2', 'McCarren Park Soccer Field',         '2026-11-28 11:00', '2026-11-28 13:00', 'nadia.petrova@example.com',    '6v6', 'all levels',   14, 'pending',  'scheduled', '2026-11-07 09:40', NULL, NULL, NULL, 3),
    ('x competing 3', 'Juniper Valley Park Field 2',        '2026-12-02 19:00', '2026-12-02 21:00', 'ricardo.alvarez@example.com',  '6v6', 'intermediate', 14, 'pending',  'scheduled', '2026-11-05 21:15', NULL, NULL, NULL, 4),
    ('x competing 4', 'Juniper Valley Park Field 2',        '2026-12-02 19:30', '2026-12-02 21:00', 'aisha.rahman@example.com',     '5v5', 'beginner',     12, 'pending',  'scheduled', '2026-11-08 12:30', NULL, NULL, NULL, 2),
    -- Requested before the field was closed for repairs: the queue shows "field closed".
    ('x closed',      'Thomas Jefferson Park Soccer Field', '2026-12-01 19:00', '2026-12-01 20:30', 'siobhan.murphy@example.com',   '5v5', 'all levels',   12, 'pending',  'scheduled', '2026-11-04 18:20', NULL, NULL, NULL, 3),
    -- Rejected because of the January snow closure.
    ('x snow',        'Randall''s Island Field 10',         '2026-01-25 11:00', '2026-01-25 13:00', 'nadia.petrova@example.com',    '7v7', 'all levels',   16, 'rejected', 'cancelled', '2026-01-20 10:05', 'maria.lopez@example.com', '2026-01-21 09:30', 'Field closed that week for snow clearing', 3),
    -- Grace's next game, Tuesday evening: less than 24 hours away during a
    -- daytime demo on a Tuesday, so "can't leave now" can be shown.
    ('x tuesday',     'Randall''s Island Field 10',         '2026-11-10 19:00', '2026-11-10 20:30', 'kwame.mensah@example.com',     '6v6', 'intermediate', 14, 'approved', 'scheduled', '2026-10-30 08:45', 'maria.lopez@example.com', '2026-10-30 16:10', NULL, 10)
) AS v(key, field, start_time, end_time, organizer, format, skill, max_players, booking, game,
       requested_at, reviewer, reviewed_at, reason, signups)
JOIN Field f ON f.name = v.field
JOIN Users o ON o.email = v.organizer
LEFT JOIN Users a ON a.email = v.reviewer;

-- 4b. Kwame's winter Tuesday night run: every Tuesday from December to
--     March, 19:00-20:30 on the lit turf at Parade Ground. What happened
--     to each one (and who came) is decided like any other game below.
INSERT INTO demo_game (key, day, upcoming, field_id, start_time, end_time, organizer_id,
                       format, skill_level, max_players)
SELECT 'w ' || d::date, d::date, false, f.field_id,
       d::date + TIME '19:00', d::date + TIME '20:30', o.user_id, '7v7', 'intermediate', 16
FROM generate_series(DATE '2025-12-02', DATE '2026-03-31', INTERVAL '7 days') AS d
JOIN Field f ON f.name = 'Parade Ground Field 3'
JOIN Users o ON o.email = 'kwame.mensah@example.com'
WHERE NOT EXISTS (SELECT 1 FROM Reservation r
                  WHERE r.field_id = f.field_id AND r.start_time::date = d::date)
  AND NOT EXISTS (SELECT 1 FROM FieldClosure c
                  WHERE c.field_id = f.field_id
                    AND c.start_time < d::date + 1 AND c.end_time > d::date);

-- 4c. The generated games: how many each day, on which field, at what time.
--   Games per week by month: quiet in winter, busy from spring to fall,
--   growing through the year as the app catches on. Saturdays and
--   Sundays are the busiest days, Mondays and Fridays the quietest.
--   Weekdays: evening games (kick-off 18:00-20:00) on lit fields only.
--   Weekends: kick-off 08:00-15:00, any field (all are open 08:00-17:00).
--   At most one generated game per field per day, never on a field-day
--   that already has a booking (seed.sql, 4a or 4b) or a closure.
INSERT INTO demo_game (key, day, upcoming, field_id, start_time)
WITH days AS (
    SELECT d::date AS day,
           d::date > DATE '2026-11-09'  AS upcoming,
           EXTRACT(ISODOW FROM d) >= 6 AS weekend
    FROM generate_series(DATE '2025-11-10', DATE '2026-12-06', INTERVAL '1 day') AS d
    WHERE d::date <> DATE '2026-11-09'                     -- "today" in seed.sql's calendar
),
games_per_day AS (
    SELECT r.day, r.upcoming, r.weekend,
           floor(r.per_week * r.dow_weight / 6.8 + pg_temp.h('games on ' || r.day))::int AS n_games
    FROM (
        SELECT d.*,
               CASE WHEN d.upcoming THEN 9.5
                    ELSE CASE EXTRACT(MONTH FROM d.day)::int
                             WHEN 11 THEN CASE WHEN d.day < DATE '2026-01-01' THEN 3.0 ELSE 7.0 END
                             WHEN 12 THEN 2.2  WHEN  1 THEN 1.8  WHEN  2 THEN 2.0
                             WHEN  3 THEN 3.0  WHEN  4 THEN 5.0  WHEN  5 THEN 5.5
                             WHEN  6 THEN 6.0  WHEN  7 THEN 5.5  WHEN  8 THEN 5.5
                             WHEN  9 THEN 6.5  WHEN 10 THEN 7.0
                         END
               END AS per_week,
               --     Sun  Mon  Tue  Wed  Thu  Fri  Sat   (sum 6.8)
               (ARRAY[1.5, 0.5, 0.8, 0.9, 0.8, 0.5, 1.8])[EXTRACT(DOW FROM d.day)::int + 1] AS dow_weight
        FROM days d
    ) AS r
),
slots AS (
    SELECT g.day, g.upcoming, g.weekend, k, 'g ' || g.day || ' ' || k AS key
    FROM games_per_day g
    CROSS JOIN LATERAL generate_series(1, g.n_games) AS k
),
-- Each day, every free field gets a weighted random place in line
-- (a smaller -ln(h)/weight comes first); game k of the day takes field k.
free_fields AS (
    SELECT g.day, f.field_id,
           row_number() OVER (PARTITION BY g.day
                              ORDER BY -ln(pg_temp.h(g.day || ' ' || f.name)) / f.weight, f.field_id) AS place
    FROM games_per_day g
    CROSS JOIN demo_field f
    WHERE g.n_games > 0
      AND EXISTS (SELECT 1
                  FROM FieldOperatingHours h
                  WHERE h.field_id = f.field_id
                    AND h.day_of_week = EXTRACT(DOW FROM g.day)
                    AND h.open_time  <= CASE WHEN g.weekend THEN TIME '08:00' ELSE TIME '18:00' END
                    AND h.close_time >= CASE WHEN g.weekend THEN TIME '17:00' ELSE TIME '22:00' END)
      AND NOT EXISTS (SELECT 1 FROM Reservation r
                      WHERE r.field_id = f.field_id AND r.start_time::date = g.day)
      AND NOT EXISTS (SELECT 1 FROM demo_game x
                      WHERE x.field_id = f.field_id AND x.day = g.day)
      AND NOT EXISTS (SELECT 1 FROM FieldClosure c
                      WHERE c.field_id = f.field_id
                        AND c.start_time < g.day + 1 AND c.end_time > g.day)
)
SELECT s.key, s.day, s.upcoming, ff.field_id,
       s.day + CASE WHEN s.weekend
                    THEN (ARRAY[TIME '08:00', TIME '09:00', TIME '09:30', TIME '10:00', TIME '11:00',
                                TIME '12:00', TIME '13:00', TIME '14:00', TIME '15:00'])
                         [1 + floor(9 * pg_temp.h(s.key || ' kickoff'))::int]
                    ELSE TIME '18:00' + floor(5 * pg_temp.h(s.key || ' kickoff')) * INTERVAL '30 minutes'
               END
FROM slots s
JOIN free_fields ff ON ff.day = s.day AND ff.place = s.k;

-- 4d. Organizer: weighted pick, three times as likely in a home borough.
UPDATE demo_game g
SET organizer_id = pick.user_id
FROM (
    SELECT DISTINCT ON (d.key) d.key, o.user_id
    FROM demo_game d
    JOIN Field f ON f.field_id = d.field_id
    CROSS JOIN demo_organizer o
    WHERE d.organizer_id IS NULL
    ORDER BY d.key,
             -ln(pg_temp.h(d.key || ' host ' || o.email))
                 / (CASE WHEN d.upcoming THEN o.weight_upcoming ELSE o.weight END
                    * CASE WHEN f.borough = ANY (o.home) THEN 3 ELSE 1 END),
             o.user_id
) AS pick
WHERE pick.key = g.key;

-- 4e. Length, format and skill level. Weekday evenings lean small-sided;
--     weekends have the bigger games. Every slot still ends by 22:00 on
--     a weekday and by 17:00 at a weekend (inside every field's hours).
UPDATE demo_game g
SET end_time = g.start_time
               + (ARRAY[60, 90, 90, 120, 120, 120])[1 + floor(6 * pg_temp.h(g.key || ' length'))::int]
                 * INTERVAL '1 minute',
    format = CASE WHEN EXTRACT(ISODOW FROM g.day) >= 6
                  THEN (ARRAY['5v5', '6v6', '6v6', '7v7', '7v7', '7v7', '8v8', '8v8', '9v9', '11v11'])
                       [1 + floor(10 * pg_temp.h(g.key || ' format'))::int]
                  ELSE (ARRAY['5v5', '5v5', '5v5', '6v6', '6v6', '7v7', '7v7', '8v8'])
                       [1 + floor(8 * pg_temp.h(g.key || ' format'))::int]
             END,
    skill_level = (ARRAY['all levels', 'all levels', 'all levels', 'intermediate', 'intermediate',
                         'intermediate', 'beginner', 'beginner', 'advanced', 'advanced'])
                  [1 + floor(10 * pg_temp.h(g.key || ' skill'))::int]
WHERE g.key LIKE 'g %';

-- Two full teams plus 0-4 subs, at most 30.
UPDATE demo_game g
SET max_players = LEAST(30, 2 * split_part(g.format, 'v', 1)::int
                            + (ARRAY[0, 0, 0, 2, 2, 4])[1 + floor(6 * pg_temp.h(g.key || ' subs'))::int])
WHERE g.key LIKE 'g %';

-- 4f. What happened to each booking and game.
--   Past:     4% rejected, 4% called off by the organizer, 1.5% never
--             reviewed (shows "Field never approved"), 2.5% played but
--             never marked completed ("Full time"), the rest completed.
--   Upcoming: 3% rejected, 3% called off; from 2026-11-17 on, about 28%
--             still wait for an admin (never Kwame's); the rest approved.
UPDATE demo_game g
SET booking_status = s.booking,
    game_status = CASE WHEN s.booking IN ('rejected', 'cancelled') THEN 'cancelled'
                       WHEN g.upcoming OR s.booking = 'pending'  THEN 'scheduled'
                       WHEN s.x < 0.12                           THEN 'scheduled'
                       ELSE 'completed'
                  END
FROM (
    SELECT d.key, x,
           CASE WHEN NOT d.upcoming THEN
                     CASE WHEN x < 0.04  THEN 'rejected'
                          WHEN x < 0.08  THEN 'cancelled'
                          WHEN x < 0.095 THEN 'pending'
                          ELSE 'approved' END
                ELSE CASE WHEN x < 0.03 THEN 'rejected'
                          WHEN x < 0.06 THEN 'cancelled'
                          WHEN x < 0.34 AND d.day >= DATE '2026-11-17' AND o.pending_ok THEN 'pending'
                          ELSE 'approved' END
           END AS booking
    FROM demo_game d
    JOIN demo_organizer o ON o.user_id = d.organizer_id
    CROSS JOIN LATERAL (SELECT pg_temp.h(d.key || ' status') AS x) AS hx
    WHERE d.key NOT LIKE 'x %'
) AS s
WHERE s.key = g.key;

-- 4g. When it was requested and reviewed. Requests come 2-19 days ahead
--     (upcoming ones no later than 2026-11-08); an admin answers 3-45
--     hours later, before kick-off. Maria reviews about two thirds.
--     Half the called-off games were withdrawn before review.
UPDATE demo_game g
SET requested_at = LEAST(g.day - (2 + floor(18 * pg_temp.h(g.key || ' asked')))::int,
                         CASE WHEN g.upcoming
                              THEN DATE '2026-11-08' - floor(12 * pg_temp.h(g.key || ' asked day'))::int END)
                   + TIME '07:00'
                   + floor(200 * pg_temp.h(g.key || ' asked time')) * INTERVAL '5 minutes'
WHERE g.key NOT LIKE 'x %';

UPDATE demo_game g
SET reviewed_by = (SELECT user_id FROM Users
                   WHERE email = CASE WHEN pg_temp.h(g.key || ' reviewer') < 0.65
                                      THEN 'maria.lopez@example.com' ELSE 'david.chen@example.com' END),
    reviewed_at = date_trunc('minute',
                             LEAST(g.requested_at + (3 + 42 * pg_temp.h(g.key || ' review')) * INTERVAL '1 hour',
                                   g.start_time - INTERVAL '2 hours',
                                   TIMESTAMP '2026-11-09 08:30'))
WHERE g.key NOT LIKE 'x %'
  AND (g.booking_status IN ('approved', 'rejected')
       OR (g.booking_status = 'cancelled' AND pg_temp.h(g.key || ' withdrawn') >= 0.5));

UPDATE demo_game g
SET rejection_reason = (ARRAY[
        'Another group already holds a Parks permit for this slot.',
        'Field reserved for a school league match at that time.',
        'Turf maintenance scheduled that day; please pick another date.',
        'Field booked for a youth clinic during this time.',
        'Duplicate request: this game is already booked on another field.',
        'The slot runs into a league permit that starts right after; please book a shorter game.'
    ])[1 + floor(6 * pg_temp.h(g.key || ' reason'))::int]
WHERE g.key NOT LIKE 'x %' AND g.booking_status = 'rejected';

-- 4h. How many players signed up.
--   Played games: 40-95% of the places, mostly 40-70% (8% full),
--   0-2 who left.
--   Called off: a third to a half signed up. Rejected: 0-4 signed up.
--   Upcoming: the nearer the game, the fuller it is; pending ones less.
UPDATE demo_game g
SET signups = CASE
        WHEN g.booking_status = 'rejected'  THEN floor(5 * pg_temp.h(g.key || ' fill'))::int
        WHEN g.booking_status = 'cancelled' THEN ceil(g.max_players * (0.25 + 0.35 * pg_temp.h(g.key || ' fill')))::int
        WHEN g.upcoming THEN
             ceil(g.max_players
                  * GREATEST(0.1, LEAST(0.95, 0.9 - 0.028 * (g.day - DATE '2026-11-09')
                                              + 0.3 * (pg_temp.h(g.key || ' fill') - 0.5)))
                  * CASE WHEN g.booking_status = 'pending' THEN 0.6 ELSE 1 END)::int
        WHEN pg_temp.h(g.key || ' fill') < 0.08 THEN g.max_players
        ELSE ceil(g.max_players * (0.4 + 0.55 * pg_temp.h(g.key || ' fill more') ^ 1.5))::int
    END,
    leavers = CASE
        WHEN g.booking_status IN ('rejected', 'cancelled') THEN 0
        WHEN g.upcoming THEN floor(2 * pg_temp.h(g.key || ' left'))::int
        ELSE floor(3 * pg_temp.h(g.key || ' left'))::int
    END
WHERE g.key NOT LIKE 'x %';

-- Upcoming highlights: one game full, four with one or two places left.
-- pull: players fill these before their other games that week.
UPDATE demo_game g
SET signups = CASE WHEN p.n = 1 THEN g.max_players ELSE g.max_players - 1 - (p.n % 2) END,
    leavers = 1,
    pull = 5
FROM (
    SELECT key, row_number() OVER (ORDER BY pg_temp.h(key || ' popular'), key) AS n
    FROM demo_game
    WHERE key LIKE 'g %' AND upcoming AND booking_status = 'approved' AND day >= DATE '2026-11-12'
) AS p
WHERE p.key = g.key AND p.n <= 5;

-- Two upcoming games are running late (delayed, still on).
UPDATE demo_game g
SET delayed = true,
    delay_note = CASE p.n
        WHEN 1 THEN 'Kick-off pushed back about 20 minutes: the youth match before us is running long.'
        ELSE 'Starting around 15 minutes late while Parks staff unlock the gate.'
    END
FROM (
    SELECT key, row_number() OVER (ORDER BY pg_temp.h(key || ' late'), key) AS n
    FROM demo_game
    WHERE key LIKE 'g %' AND upcoming AND booking_status = 'approved'
      AND day BETWEEN DATE '2026-11-10' AND DATE '2026-11-20'
) AS p
WHERE p.key = g.key AND p.n <= 2;


-- ---------------------------------------------------------------------
-- 5. Who signed up for each game.
--    Weighted pick of players (not the game's organizer). Nobody plays
--    two games on one day, or on a day they already play or host in
--    seed.sql, or more than three of these games in a week. Of the
--    people picked, `leavers` later left the game; all sign-ups of a
--    called-off game are cancelled.
--    joined_at: after the booking request, before kick-off (and before
--    "today" for upcoming games); for a rejected booking, before the review.
-- ---------------------------------------------------------------------
CREATE TEMP TABLE demo_signup ON COMMIT DROP AS
WITH busy AS (
    SELECT x.user_id, r.start_time::date AS day
    FROM GameRegistration x
    JOIN PickupGame g  ON g.game_id = x.game_id
    JOIN Reservation r ON r.reservation_id = g.reservation_id
    UNION
    SELECT g.organizer_id, r.start_time::date
    FROM PickupGame g
    JOIN Reservation r ON r.reservation_id = g.reservation_id
    UNION
    SELECT organizer_id, day FROM demo_game
),
candidates AS (
    SELECT g.key, g.day, p.user_id, p.email,
           (g.key = 'x tuesday' AND p.email = 'grace.kim@example.com') AS forced,
           -ln(pg_temp.h(g.key || ' plays ' || p.email))
               / (g.pull * CASE WHEN g.upcoming THEN p.weight_upcoming ELSE p.weight END) AS race
    FROM demo_game g
    JOIN demo_player p ON p.user_id <> g.organizer_id
    WHERE NOT EXISTS (SELECT 1 FROM busy b WHERE b.user_id = p.user_id AND b.day = g.day)
),
one_game_a_day AS (
    SELECT c.*,
           row_number() OVER (PARTITION BY c.user_id, c.day ORDER BY c.forced DESC, c.race, c.key) AS nth
    FROM candidates c
),
three_games_a_week AS (
    SELECT o.*,
           row_number() OVER (PARTITION BY o.user_id, date_trunc('week', o.day)
                              ORDER BY o.forced DESC, o.race, o.key) AS nth_in_week
    FROM one_game_a_day o
    WHERE o.nth = 1
),
picked AS (
    SELECT t.*,
           row_number() OVER (PARTITION BY t.key ORDER BY t.forced DESC, t.race, t.user_id) AS place
    FROM three_games_a_week t
    WHERE t.nth_in_week <= 3
),
chosen AS (
    SELECT p.key, p.user_id, p.email, p.forced,
           row_number() OVER (PARTITION BY p.key
                              ORDER BY p.forced, pg_temp.h(p.key || ' leaves ' || p.email) DESC, p.user_id) AS leave_order
    FROM picked p
    JOIN demo_game g ON g.key = p.key
    WHERE p.place <= g.signups + g.leavers
)
SELECT c.key, c.user_id, c.email,
       CASE WHEN g.game_status = 'cancelled' OR c.leave_order <= g.leavers
            THEN 'cancelled' ELSE 'registered' END AS status,
       date_trunc('minute', w.lo + (w.hi - w.lo) * sqrt(pg_temp.h(c.key || ' joined ' || c.email))) AS joined_at
FROM chosen c
JOIN demo_game g ON g.key = c.key
CROSS JOIN LATERAL (
    SELECT g.requested_at + INTERVAL '20 minutes' AS lo,
           CASE WHEN g.booking_status = 'rejected' THEN g.reviewed_at
                ELSE LEAST(g.start_time - INTERVAL '1 hour', TIMESTAMP '2026-11-09 09:00')
           END AS hi
) AS w;


-- ---------------------------------------------------------------------
-- 6. Copy the plan into the real tables. Bookings are inserted in the
--    order they were requested, and each game in the same order as its
--    booking, so (like seed.sql) game N is hosted on booking N.
-- ---------------------------------------------------------------------
WITH ins AS (
    INSERT INTO Reservation (user_id, field_id, start_time, end_time, status,
                             requested_at, reviewed_by, reviewed_at, rejection_reason)
    SELECT organizer_id, field_id, start_time, end_time, booking_status,
           requested_at, reviewed_by, reviewed_at, rejection_reason
    FROM demo_game
    ORDER BY requested_at, key
    RETURNING reservation_id, field_id, start_time
)
UPDATE demo_game g
SET reservation_id = ins.reservation_id
FROM ins
WHERE ins.field_id = g.field_id AND ins.start_time = g.start_time;

WITH ins AS (
    INSERT INTO PickupGame (organizer_id, reservation_id, format, skill_level, max_players,
                            status, delayed, delay_note)
    SELECT organizer_id, reservation_id, format, skill_level, max_players,
           game_status, delayed, delay_note
    FROM demo_game
    ORDER BY reservation_id
    RETURNING game_id, reservation_id
)
UPDATE demo_game g
SET game_id = ins.game_id
FROM ins
WHERE ins.reservation_id = g.reservation_id;

INSERT INTO GameRegistration (game_id, user_id, joined_at, registration_status)
SELECT g.game_id, s.user_id, s.joined_at, s.status
FROM demo_signup s
JOIN demo_game g ON g.key = s.key
ORDER BY g.game_id, s.joined_at, s.user_id;


-- ---------------------------------------------------------------------
-- 7. Ratings of completed games, by players still registered for them
--    (so trg_rating_eligible accepts every row). About 35% of players
--    rate a game; Grace rates most of hers except her three latest, which
--    are left for the demo. Stars centre on 4: organizer reputation,
--    the game's mood and the player's own take, with the odd bad day.
--    About 70% leave a comment, picked so a game never repeats one.
-- ---------------------------------------------------------------------
INSERT INTO GameRating (game_id, user_id, rating, comment, rated_at)
WITH played AS (
    SELECT g.key, g.game_id, g.end_time, o.quality, s.user_id, s.email,
           row_number() OVER (PARTITION BY s.user_id ORDER BY g.start_time DESC) AS latest
    FROM demo_signup s
    JOIN demo_game g      ON g.key = s.key
    JOIN demo_organizer o ON o.user_id = g.organizer_id
    WHERE s.status = 'registered' AND g.game_status = 'completed'
),
rated AS (
    SELECT p.*,
           GREATEST(1, LEAST(5, round(
               4.15 + p.quality
               + 1.2 * (pg_temp.h(p.key || ' mood') - 0.5)
               + 1.6 * (pg_temp.h(p.key || ' a ' || p.email) + pg_temp.h(p.key || ' b ' || p.email)
                        + pg_temp.h(p.key || ' c ' || p.email) - 1.5)
               - CASE WHEN pg_temp.h(p.key || ' bad day ' || p.email) < 0.04 THEN 2 ELSE 0 END
           )))::int AS stars
    FROM played p
    WHERE pg_temp.h(p.key || ' rates ' || p.email) <
          CASE p.email WHEN 'grace.kim@example.com'   THEN CASE WHEN p.latest <= 3 THEN 0 ELSE 0.75 END
                       WHEN 'liam.obrien@example.com' THEN 0.5
                       ELSE 0.35 END
),
bank (stars, n, comment) AS (VALUES
    (5,  1, 'Great run, evenly matched teams all game.'),
    (5,  2, 'Best pickup game I have found in the city.'),
    (5,  3, 'Super friendly group and a really high tempo.'),
    (5,  4, 'Organizer brought pinnies and a spare ball. Perfect.'),
    (5,  5, 'Started right on time and nobody hogged the ball.'),
    (5,  6, 'Field was in great shape. Will be back next week.'),
    (5,  7, 'Good mix of regulars and new faces.'),
    (5,  8, 'Competitive but clean, exactly what I was looking for.'),
    (5,  9, 'Lights on, turf dry, full teams. Can''t ask for more.'),
    (5, 10, 'Brilliant game, the late equalizer had everyone buzzing.'),
    (5, 11, 'Really welcoming to newcomers.'),
    (5, 12, 'Well run from start to finish.'),
    (4,  1, 'Good game, a few too many subs waiting at times.'),
    (4,  2, 'Solid level of play. Kickoff was ten minutes late.'),
    (4,  3, 'Fun night. Teams got a bit lopsided in the second half.'),
    (4,  4, 'Nice field, friendly crowd.'),
    (4,  5, 'Good run overall, would come again.'),
    (4,  6, 'Decent turnout and good energy.'),
    (4,  7, 'Enjoyed it, though the goals were on the small side.'),
    (4,  8, 'Well organized. Bring water, there is no fountain nearby.'),
    (4,  9, 'Good pace. Could use one more sub per side.'),
    (4, 10, 'Fun game, a couple of hard tackles but nothing crazy.'),
    (4, 11, 'Great spot, easy to get to from the subway.'),
    (4, 12, 'Solid game. Parking was a pain.'),
    (3,  1, 'OK game. Teams were pretty uneven.'),
    (3,  2, 'Started 20 minutes late while we waited for the field.'),
    (3,  3, 'Fine, but too many people for the size of the pitch.'),
    (3,  4, 'One corner of the field was a mud pit.'),
    (3,  5, 'Average. A few people never passed the ball.'),
    (3,  6, 'Half the field lights went out near the end.'),
    (3,  7, 'Decent, but the level was higher than the listing said.'),
    (3,  8, 'Nobody brought bibs, so it was hard to tell the teams apart.'),
    (2,  1, 'Organizer showed up late and we lost half an hour.'),
    (2,  2, 'Another group was already on the field when we arrived.'),
    (2,  3, 'Way more advanced than the skill level said.'),
    (2,  4, 'Too rough for a pickup game.'),
    (2,  5, 'Only half the sign-ups showed up.'),
    (1,  1, 'Game never really got going and people left early.'),
    (1,  2, 'Field was double-booked, so we played on half a pitch.'),
    (1,  3, 'Very aggressive play, someone got hurt.')
),
bank_size AS (
    SELECT stars, COUNT(*) AS size FROM bank GROUP BY stars
),
picked AS (
    SELECT r.*, b.size,
           row_number() OVER (PARTITION BY r.key, r.stars ORDER BY r.user_id) AS nth_in_game
    FROM rated r
    JOIN bank_size b ON b.stars = r.stars
)
SELECT p.game_id, p.user_id, p.stars,
       CASE WHEN pg_temp.h(p.key || ' says ' || p.email) < 0.7 THEN bank.comment END,
       date_trunc('minute', LEAST(p.end_time + INTERVAL '30 minutes'
                                  + pg_temp.h(p.key || ' rated ' || p.email) ^ 2 * INTERVAL '44 hours',
                                  TIMESTAMP '2026-11-09 08:45'))
FROM picked p
JOIN bank ON bank.stars = p.stars
         AND bank.n = 1 + (floor(p.size * pg_temp.h(p.key || ' topic ' || p.stars))::int + p.nth_in_game - 1) % p.size
ORDER BY p.game_id, p.user_id;


-- ---------------------------------------------------------------------
-- 8. Safety checks: stop the load if any rule the app relies on (but no
--    constraint enforces) is broken.
-- ---------------------------------------------------------------------
DO $$
DECLARE
    bad int;
BEGIN
    -- every demo booking fits its field's opening hours that weekday
    SELECT COUNT(*) INTO bad
    FROM demo_game g
    JOIN Reservation r ON r.reservation_id = g.reservation_id
    WHERE NOT EXISTS (SELECT 1 FROM FieldOperatingHours h
                      WHERE h.field_id = r.field_id
                        AND h.day_of_week = EXTRACT(DOW FROM r.start_time)
                        AND r.start_time::time >= h.open_time
                        AND r.end_time::time <= h.close_time);
    IF bad > 0 THEN RAISE EXCEPTION 'demo data: % bookings outside field hours', bad; END IF;

    -- no approved booking during a closure
    SELECT COUNT(*) INTO bad
    FROM Reservation r
    JOIN FieldClosure c ON c.field_id = r.field_id
                       AND c.start_time < r.end_time AND r.start_time < c.end_time
    WHERE r.status = 'approved';
    IF bad > 0 THEN RAISE EXCEPTION 'demo data: % approved bookings during a closure', bad; END IF;

    -- no game has more players registered than places
    SELECT COUNT(*) INTO bad
    FROM PickupGame g
    WHERE g.max_players < (SELECT COUNT(*) FROM GameRegistration x
                           WHERE x.game_id = g.game_id AND x.registration_status = 'registered');
    IF bad > 0 THEN RAISE EXCEPTION 'demo data: % games over capacity', bad; END IF;

    -- sign-ups come after the booking request and before kick-off
    SELECT COUNT(*) INTO bad
    FROM demo_game g
    JOIN GameRegistration x ON x.game_id = g.game_id
    WHERE x.joined_at <= g.requested_at OR x.joined_at >= g.start_time;
    IF bad > 0 THEN RAISE EXCEPTION 'demo data: % sign-ups outside their booking window', bad; END IF;
END $$;

COMMIT;
