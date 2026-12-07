# Team update: Dec 3, 2026

Shared team status for Abhinav, Jason and Devansh.

## Dec 4: Jason's final review

- Checked O4–O6 and A5 against the merged SQL, API routes, React pages and tests.
  No implementation mismatch was found.
- Confirmed Jason's contribution section in `WHO_DID_WHAT.md`: O1–O6 plus
  the final U5, U6 and A5 month/year integration.
- Added the missing A5 active-player SQL to `USE_CASES.md` and corrected the
  evaluation so already-shipped features are no longer listed as future work.
- Added Jason's evaluation notes. The joint live-site run and full-team demo
  rehearsal remain shared tasks.
- Verification: all 226 current server/database tests pass, including O4–O6
  and all eight A5 report tests; the production client build also passes.

## New on Dec 3, later (PRs #12–#15, merged and live)

Polish for the demo, after a frontend and a backend audit. All merged, deployed and checked on the live site.

- **Faster and sturdier app (#12):**
  - The first load is 264 kB instead of about 1 MB; each page loads when it's opened.
  - A crashed page shows Reload / Go to the start instead of a blank screen.
  - Leave, Complete and Call off ask in place before acting.
  - Every game row opens that game's page.
  - Keyboard and screen-reader fixes.
- **Backend fixes (#13):**
  - A called-off game used to vanish from a player's My games; it now shows as "Called off".
  - One rule for "played" everywhere: an approved game that ended, or one marked completed. U5, U6, O4, O5 and A5 now agree. **Jason, Devansh:** O5 and A5's most-active list now count games the organizer forgot to mark completed.
  - A player can't join two games at the same time.
  - New indexes for the reports.
- **New things to show (#14):**
  - **Game page:** join or leave in place, spots taken as a bar, Add to calendar (.ics), Copy link.
  - **Popular booking times heatmap** (from our proposal) on admin Reports and every field page; the SQL uses `generate_series` in a `LATERAL` join with `RANK()`. The A5 month table shows the change from the month before (`LAG()`).
  - **Home pages:** the player home has your next game with a countdown, your past year and badges. The organizer home has the next 30 days and "Needs your attention".
  - **Ratings:** a star picker for U5, and an average with a histogram for O4.
- **Demo data (#15):** `db/reset.sh` now also loads a year of made-up activity: 44 more users (password `demo123`), about 300 games on 33 fields, about 3,000 sign-ups and 865 ratings. Grace, Liam and Kwame are the busiest accounts. `DEMO_DATA=0` skips it; the tests never load it.
- **If you pull:** run `db/reset.sh` once (new indexes, and the demo data). The live database was reset with the demo data on Dec 3, so anything added to it before then is gone.
- **Server tests:** 225.
- See the new "Extras worth showing" table in [`DEMO.md`](DEMO.md).

## Earlier on Dec 3: every required use case is done

- **Deployed Dec 3.** Checked on the live site as the demo player, organizer and admin: U5, U6, the A5 totals and the O6 presets load real data, and each role is still refused on the other roles' pages.
- **Fix (PR #11):** U6 with a custom range that starts or ends mid-month counted every game in those months, so the monthly rows didn't add up to the totals (Oct 15–20 showed 1 game in total but 4 in October). The rows now count only games inside the chosen dates. A5's past-year figure also used to run to this time tomorrow; it now ends with today, like the default report, so the two always agree.
- **Server tests:** 217.

## Jason's PR #9, merged Dec 3

- **U5 ratings:** eligible completed games, one 1–5-star rating and optional
  comment per player/game, with the database trigger still enforcing the rule.
- **U6 activity:** past-year totals, a six-calendar-month chart/table, and
  custom inclusive ranges for games and hours played.
- **A5 comparison:** past-month and past-year field-usage totals now appear
  together, independent of the selected detail range.
- **O6:** the Past month preset is included.
- **Windows setup:** `.env.example` now explains PostgreSQL credentials and
  reserved URL characters. `npm test` works from VS Code PowerShell and safely
  rebuilds only `nyc_fields_test`.
- **Verification:** production client build passed and all 215 server/database
  tests passed locally with PostgreSQL 19.

## Earlier on Nov 25 (merged and live)

- **Delayed status (O3, PR #5).** The spec's "change status: on time ↔ delayed". On Hosted games, organizers can mark a game delayed, with a note for players, or back on time. It shows as a "Delayed" tag on every game list and on Game status.
  - It's a flag beside the status (`PickupGame.delayed`, `delay_note`), not a new status value, so every `status = 'scheduled'` query still works.
  - The live database got it through `db/migrations/001_game_delayed.sql`, so no data was lost.
- **Fixes (PR #4):**
  - A game that kicked off on its approved field can no longer be called off; mark it completed instead.
  - Report date ranges are capped at 5 years. U6 now uses the same `resolveReportRange` helper as O6 and A5.
- **Robustness and security (PRs #6, #7):**
  - "Please try again" messages instead of 500s when the database is busy, and time limits on the live database login.
  - Sessions end 8 hours after login.
  - Cross-site requests are refused, and an enforced Content-Security-Policy.
  - `GET /api/health`.
  - Organizers can book at most 90 days ahead and have at most 10 bookings waiting for approval.
- **Hand-in docs** (please read the drafts and fix your parts):
  - [`SPEC_MAPPING.md`](SPEC_MAPPING.md): airline → ours, and the deviations;
  - [`DEMO.md`](DEMO.md): the demo script;
  - [`WHO_DID_WHAT.md`](WHO_DID_WHAT.md): check your section;
  - [`EVALUATION.md`](EVALUATION.md): add your thoughts;
  - [`SCHEMA.md`](SCHEMA.md): schema and ER diagram;
  - [`FILES.md`](FILES.md): every file;
  - the missing SQL in [`USE_CASES.md`](USE_CASES.md) for O4–O6 and A5. Jason and Devansh, please check yours.
- **Server tests:** 215 now. **If you pull:** run `db/reset.sh` once for the new columns.

## Nov 24

## The app is live

**https://nyc-pickup-soccer.vercel.app**

Hosted on Vercel with a Neon Postgres database. Demo logins from `db/seed.sql`:

| Role      | Email                    | Password |
| --------- | ------------------------ | -------- |
| Admin     | maria.lopez@example.com  | maria123 |
| Organizer | kwame.mensah@example.com | kwame123 |
| Player    | liam.obrien@example.com  | liam123  |


- **Merged into `main`:** Jason's organizer use cases O1–O6 (PR #2), and Devansh's player use cases U1–U4 plus the admin reports A5 (PR #3).
- **Deployed to the live site on Nov 24.** All 191 server tests pass with the live site's limited database permissions. I also logged in on the live site as the demo organizer, player and admin: every new page loads real data, and each role is refused on the other roles' pages.
- **No database changes were needed.** Every new write (create a game, complete or cancel it, join, leave) was already allowed in `db/roles.sql`, so the live data wasn't reset.
- **Deploying:** Vercel's free plan doesn't allow team members, so I can't add you to the Vercel project. Deploys go out from my account. Message me after you merge into `main` and I'll redeploy.

## Done so far

- **Base app:** Express API and React app, logins checked with md5 (as the spec says), sessions stored in Postgres, role checks on every request, shared game-list SQL, the date-shift script, and 226 server tests (run with the live site's limited database permissions).
- **Database:** the `GameState` view for game states, and the `soccer_app` / `soccer_readonly` roles with a restricted login for the live site.
- **Public pages (Abhinav):** search upcoming games (P1), game status by game number or by field and date (P2), register, log in, log out and the goodbye page (P3–P5).
- **Field map and field pages (Abhinav):** every field with its game counts, filters, and a "near me" sort using distances computed in SQL, plus opening hours and closures.
- **Admin A1–A4 (Abhinav):** approve or reject field bookings with conflict checks, add fields with their hours, add closures, and see all games with rosters.
- **Organizer O1–O6 (Jason):** hosted games with rosters, create a game from a field's open slots (booking and game in one transaction), mark a game completed or cancelled, ratings, frequent players, and sign-up reports.
- **Player U1–U6:** my games, search and join (the last spot is locked, so two people can't both take it), leave more than 24 hours before kickoff, rate completed games, and activity totals/charts.
- **Admin reports A5:** field usage hours, simultaneous month/year totals, bookings per month, breakdowns by borough, format and skill level, and the most active players.
- **Personal status:** "You're in" / "You left" on game lists for logged-in players.
- **Real data:** 352 NYC soccer fields from NYC Open Data (NYC Parks Athletic Facilities), plus our 12 seed fields, for 364 in total.
- **Docs:** every built use case and its queries are in [`USE_CASES.md`](USE_CASES.md).

## Still to do

All required use cases are done and live. What's left is the hand-in and the demo on Dec 8.

**Abhinav**
- ~~Load the demo data on the live database~~: done Dec 3. Live now has 68 users, 322 games, 3,143 sign-ups and 882 ratings, with today's dates. Log in as Grace, Kwame or Maria to rehearse.
- ~~Database backup~~: done Dec 3, `backup/nyc_fields-2026-12-03.sql` (PostgreSQL 18's client is installed; `db/backup.sh` now picks the `pg_dump` that matches the server, and leaves out Neon's own `neon_auth` schema). It restores with identical counts.
- ~~The ER diagram as an image~~: done Dec 7, `docs/relational-schema.png`, exported from the Mermaid diagram in `docs/SCHEMA.md`.
- Demo morning: `part3/db/reset-live.sh` (fresh dates; game 16 shows Delayed). It asks you to type `RESET` first.

**Everyone**
- The joint run on the live site: Jason creates a game, Abhinav approves it, Devansh joins it.
- ~~Finalize `WHO_DID_WHAT.md` and `EVALUATION.md`~~: done Dec 7. The final contribution split follows the merged pull-request history: Jason owns O1–O6 plus the final U5, U6 and A5 integration; Devansh owns U1–U4 and the initial A5 implementation; Abhinav owns the shared infrastructure, public/admin use cases, hosting and final polish.
- Rehearse with `DEMO.md`, including "Extras worth showing". Each of us should be able to explain our own code, and someone needs to own explaining U5 and U6.

## Working on the code

- Work on your own branch and open a pull request into `main`. Run `npm test` in `server/` before every push.
- After pulling database changes, run `db/reset.sh` once.
- If your use case writes somewhere new, add its `GRANT` to [`db/roles.sql`](../db/roles.sql). `npm test` runs the API as `soccer_app`, so a missing grant fails your tests with "permission denied".
- If you change a table, also add a file to [`db/migrations/`](../db/migrations/) (see `001_game_delayed.sql`), so the live database can be updated without a reset.
- Game states come from the `GameState` view. Shared SQL is in [`server/src/lib/games.js`](../server/src/lib/games.js) (`gameListSql` with an optional `viewerId`, `Where`, `UPCOMING`).
- Shared UI components are in [`client/src/components/v2/index.js`](../client/src/components/v2/index.js): `Page`, `TextField`, `SelectField`, `Notice`, `Board`/`BoardRow` and `Button to="…"`.

**Database roles**, in `db/roles.sql`:

| Role | Can | Can't |
|---|---|---|
| `soccer_app` (the web app) | read everything, add rows, change only the status columns the use cases need, delete only login sessions | delete game data, empty tables, change other columns (e.g. make someone an admin), create or drop tables |
| `soccer_readonly` (reports) | read the game data, and users' names and roles | see passwords, emails or sessions; change anything |

The live site connects as `soccer_web`, a login with only the `soccer_app` permissions. The full table is in `USE_CASES.md` ("Database roles").

## Run it locally

```sh
git clone git@github.com:CS-GY-6083/nyc-pickup-soccer.git
cd nyc-pickup-soccer/part3
(cd server && npm install) && (cd client && npm install)
db/reset.sh                      # local PostgreSQL 17: tables, view, roles, sample data
(cd server && npm run dev)       # API on :3001
(cd client && npm run dev)       # app on http://localhost:5173
(cd server && npm test)          # before every push
```

## Dates

| Date   | What                                                     |
| ------ | -------------------------------------------------------- |
| Nov 24 | Progress report                                          |
| Dec 2  | Feature freeze: U5 and U6 merged, everything deployed    |
| Dec 8  | Final submission and demo                                |
