// "Add to calendar": an .ics file for one game, built in the browser.
// Calendar apps (Google, Apple, Outlook) open it as a single event at the
// game's New York time.
//
//   downloadGameIcs(game);   // game row from the game list API

const pad = (n) => String(n).padStart(2, '0');

/** '2026-12-12 09:00:00' -> '20261212T090000' (local New York time). */
function icsLocal(timestamp) {
  const [date, time = '00:00:00'] = String(timestamp).split(/[ T]/);
  return `${date.replaceAll('-', '')}T${time.slice(0, 8).replaceAll(':', '').padEnd(6, '0')}`;
}

/** Commas, semicolons and backslashes are special in .ics text. */
const text = (value) => String(value ?? '').replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

export function gameIcs(game, url) {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NYC Pickup Soccer//Game//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:game-${game.game_id}@nyc-pickup-soccer`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=America/New_York:${icsLocal(game.start_time)}`,
    `DTEND;TZID=America/New_York:${icsLocal(game.end_time)}`,
    `SUMMARY:${text(`Pickup soccer: ${game.format} at ${game.field_name}`)}`,
    `LOCATION:${text([game.field_name, game.location, game.borough].filter(Boolean).join(', '))}`,
    `DESCRIPTION:${text(`Game #${game.game_id}, ${game.format}, ${game.skill_level}. Status and changes: ${url}`)}`,
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function gameUrl(game) {
  return `${window.location.origin}/status?gameId=${game.game_id}`;
}

export function downloadGameIcs(game) {
  const blob = new Blob([gameIcs(game, gameUrl(game))], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `pickup-soccer-game-${game.game_id}.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
