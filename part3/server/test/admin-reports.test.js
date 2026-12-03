// Admin report use case A5. "Now" is frozen at 2026-11-14 12:00.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { USERS, query, startTestServer } from './helpers.js';

let server;
let admin;
let tomorrow; // an approved booking tomorrow morning, after "today" ends

before(async () => {
  server = await startTestServer();
  admin = server.client();
  await admin.login(USERS.admin);
  const { rows: [reservation] } = await query(
    `INSERT INTO Reservation
       (user_id, field_id, start_time, end_time, status, requested_at, reviewed_by, reviewed_at)
     VALUES (3, 3, '2026-11-15 08:00', '2026-11-15 09:00', 'approved', '2026-11-10 09:00', 1, '2026-11-10 10:00')
     RETURNING reservation_id`,
  );
  const { rows: [game] } = await query(
    `INSERT INTO PickupGame (organizer_id, reservation_id, format, skill_level, max_players)
     VALUES (3, $1, '5v5', 'all levels', 10) RETURNING game_id`,
    [reservation.reservation_id],
  );
  tomorrow = { reservationId: reservation.reservation_id, gameId: game.game_id };
});

after(async () => {
  await query('DELETE FROM PickupGame WHERE game_id = $1', [tomorrow.gameId]);
  await query('DELETE FROM Reservation WHERE reservation_id = $1', [tomorrow.reservationId]);
  server.stop();
});

describe('A5. admin reports', () => {
  test('only admins can open reports', async () => {
    assert.equal((await server.client().get('/admin/reports')).status, 401);
    for (const role of ['player', 'organizer']) {
      const client = server.client();
      await client.login(USERS[role]);
      assert.equal((await client.get('/admin/reports')).status, 403);
    }
  });

  test('defaults to the past year and returns every report section', async () => {
    const res = await admin.get('/admin/reports');
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.from, '2025-11-14');
    assert.equal(res.data.to, '2026-11-14');
    assert.equal(res.data.months.length, 13);
    assert.equal(res.data.boroughs.length, 5);
    assert.ok(res.data.formats.some((row) => row.value === '7v7'));
    assert.ok(res.data.skill_levels.some((row) => row.value === 'intermediate'));
    assert.ok(res.data.active_players.some((row) => row.name === 'Grace Kim'));
    assert.ok(res.data.summary.field_usage_hours > 0);
    assert.ok(res.data.summary.bookings > 0);
    assert.ok(res.data.comparison.last_month_usage_hours > 0);
    assert.ok(res.data.comparison.last_year_usage_hours >= res.data.comparison.last_month_usage_hours);
    assert.ok(res.data.comparison.last_year_bookings >= res.data.comparison.last_month_bookings);
  });

  test('popular booking times: weekday x hour counts, busiest ranked first', async () => {
    const res = await admin.get('/admin/reports');
    const cells = res.data.popular_times;
    assert.ok(cells.length > 0);
    for (const cell of cells) {
      assert.ok(cell.weekday >= 1 && cell.weekday <= 7, 'ISO weekday');
      assert.ok(cell.hour >= 0 && cell.hour <= 23);
      assert.ok(cell.games > 0);
    }
    const top = cells.filter((cell) => cell.busiest_rank === 1);
    assert.ok(top.length > 0);
    assert.ok(top.every((cell) => cell.games === Math.max(...cells.map((c) => c.games))));
    // A 2-hour game counts in two hourly cells, so the cells add up to the booked hours.
    const hours = cells.reduce((sum, cell) => sum + cell.games, 0);
    assert.ok(hours >= res.data.summary.approved_bookings);
  });

  test('bookings by month carry the change from the month before', async () => {
    const res = await admin.get('/admin/reports');
    const [first, ...rest] = res.data.months;
    assert.equal(first.change, null);
    rest.forEach((row, i) => {
      const previous = i === 0 ? first : rest[i - 1];
      assert.equal(row.change, row.bookings - previous.bookings);
    });
  });

  test('counts distinct active players, not just the top-five list', async () => {
    const res = await admin.get('/admin/reports');
    assert.ok(res.data.summary.active_players >= res.data.active_players.length);
    assert.ok(res.data.summary.active_players > 0);
  });

  test('the past-year comparison matches the default summary (both end with today)', async () => {
    const res = await admin.get('/admin/reports');
    assert.equal(res.data.comparison.last_year_usage_hours, res.data.summary.field_usage_hours);
    assert.equal(res.data.comparison.last_year_bookings, res.data.summary.bookings);
  });

  test('supports an inclusive custom range and checks its order', async () => {
    const res = await admin.get('/admin/reports', { from: '2026-10-01', to: '2026-10-31' });
    assert.equal(res.status, 200);
    assert.deepEqual(res.data.months.map((row) => row.month), ['2026-10']);
    assert.ok(res.data.summary.bookings > 0);
    assert.ok(res.data.active_players.length > 0);
    assert.ok(res.data.comparison.last_year_usage_hours > 0, 'comparison is included with custom reports');

    assert.equal((await admin.get('/admin/reports', { from: '2026-12-01', to: '2026-11-01' })).status, 400);
    assert.equal((await admin.get('/admin/reports', { from: 'not-a-date' })).status, 400);
    assert.equal((await admin.get('/admin/reports', { to: '2024-01-01' })).status, 400);
  });

  test('a range may be at most five years long', async () => {
    const ok = await admin.get('/admin/reports', { from: '2021-11-14', to: '2026-11-14' });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    assert.equal(ok.data.months.length, 61);

    for (const range of [
      { from: '2021-11-13', to: '2026-11-14' },
      { from: '0001-01-01', to: '9999-12-31' },
      { from: '0001-01-01' },
    ]) {
      const res = await admin.get('/admin/reports', range);
      assert.equal(res.status, 400, JSON.stringify(range));
      assert.match(res.data.error, /at most 5 years/);
    }
  });
});
