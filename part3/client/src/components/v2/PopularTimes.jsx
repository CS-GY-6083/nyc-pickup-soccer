// Popular booking times: a weekday x hour heatmap (from the proposal).
// `cells` come from POPULAR_TIMES_SQL: { weekday: 1-7 (Mon-Sun), hour: 0-23,
// games, busiest_rank }. It is a real <table>, so screen readers get every
// number; the colour only repeats it.
//
//   <PopularTimes cells={report.popular_times} caption="Games booked by weekday and hour" />
import { cn } from '@/lib/utils.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const hourLabel = (h) => (h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`);
const hourWords = (h) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'AM' : 'PM'}`;

export default function PopularTimes({ cells = [], caption = 'Games by weekday and hour', className }) {
  if (cells.length === 0) {
    return <p className="text-[14px] text-muted-foreground">No booked games in this period yet.</p>;
  }
  const count = new Map(cells.map((c) => [`${c.weekday}-${c.hour}`, Number(c.games)]));
  const max = Math.max(...cells.map((c) => Number(c.games)));
  // Show the usual playing day (7 AM to 10 PM), widened if any game falls outside it.
  const first = Math.min(7, ...cells.map((c) => c.hour));
  const last = Math.max(22, ...cells.map((c) => c.hour));
  const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const top = cells.filter((c) => c.busiest_rank === 1).sort((a, b) => a.weekday - b.weekday || a.hour - b.hour);
  const busiest = top.slice(0, 3).map((c) => `${DAY_NAMES[c.weekday - 1]} ${hourWords(c.hour)}`);

  return (
    <figure className={cn('flex flex-col gap-3', className)}>
      <div className="overflow-x-auto rounded-xl border border-line bg-surface p-3 shadow-[var(--lift)] dark:bg-surface-2">
        <table className="w-full min-w-[560px] border-separate border-spacing-[3px] text-[11px]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-10"><span className="sr-only">Day</span></th>
              {hours.map((h) => (
                <th key={h} scope="col" className="font-medium text-muted-foreground tnum">
                  <span aria-hidden="true">{h % 2 === 0 ? hourLabel(h) : ''}</span>
                  <span className="sr-only">{hourWords(h)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((day, d) => (
              <tr key={day}>
                <th scope="row" className="pr-1 text-left text-[12px] font-semibold text-muted-foreground">
                  <span aria-hidden="true">{day}</span>
                  <span className="sr-only">{DAY_NAMES[d]}</span>
                </th>
                {hours.map((h) => {
                  const games = count.get(`${d + 1}-${h}`) ?? 0;
                  const strength = games === 0 ? 0 : 0.18 + 0.82 * (games / max);
                  return (
                    <td
                      key={h}
                      title={`${DAY_NAMES[d]} ${hourWords(h)}: ${games} ${games === 1 ? 'game' : 'games'}`}
                      className="h-7 min-w-5 rounded-[4px] bg-surface-2 text-center align-middle dark:bg-surface-3"
                      style={games ? { backgroundColor: `color-mix(in oklch, var(--accent) ${Math.round(strength * 100)}%, transparent)` } : undefined}
                    >
                      <span className="sr-only">{games}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-3 px-1 text-[14px] text-muted-foreground">
        <span>
          Busiest: <span className="font-semibold text-foreground">{busiest.join(', ')}</span>
          {top.length > 3 ? ` and ${top.length - 3} more` : ''} ({max} {max === 1 ? 'game' : 'games'}).
        </span>
        <span className="inline-flex items-center gap-1.5 text-[12px]" aria-hidden="true">
          Fewer
          {[0.18, 0.45, 0.72, 1].map((a) => (
            <span key={a} className="size-3.5 rounded-[3px]" style={{ backgroundColor: `color-mix(in oklch, var(--accent) ${Math.round(a * 100)}%, transparent)` }} />
          ))}
          More
        </span>
      </figcaption>
    </figure>
  );
}
