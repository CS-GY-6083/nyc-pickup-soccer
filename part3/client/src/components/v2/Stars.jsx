// Star ratings (U5, O4).
//
//   <Stars value={4.3} />                         five stars, filled to the value, with the number
//   <StarPicker value={n} onChange={setN} />      choose 1-5 (radio buttons drawn as stars)
//   <RatingSummary ratings={[5, 4, 4, 3]} />      average, count and a 5-to-1 histogram
//
// Screen readers hear "4.3 out of 5 stars" (sr-only text, not aria-label
// on a span), and the picker is a native radio group: arrow keys move
// between stars.
import { useId } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils.js';

export function Stars({ value, size = 16, showNumber = true, className }) {
  const n = Number(value) || 0;
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span aria-hidden="true" className="relative inline-flex">
        <span className="inline-flex text-line-strong">
          {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} strokeWidth={1.75} />)}
        </span>
        <span className="absolute inset-0 inline-flex overflow-hidden text-warning" style={{ width: `${(Math.min(5, n) / 5) * 100}%` }}>
          {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} strokeWidth={1.75} fill="currentColor" className="flex-none" />)}
        </span>
      </span>
      {showNumber && <span aria-hidden="true" className="font-semibold text-foreground tnum">{n % 1 === 0 ? n : n.toFixed(1)}</span>}
      <span className="sr-only">{n % 1 === 0 ? n : n.toFixed(1)} out of 5 stars</span>
    </span>
  );
}

const WORDS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Great', 5: 'Excellent' };

export function StarPicker({ value, onChange, label = 'Stars', name }) {
  const id = useId();
  const n = Number(value) || 0;
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-[13px] font-semibold text-muted-foreground">{label}</legend>
      <div className="flex items-center gap-2">
        <div className="flex">
          {[1, 2, 3, 4, 5].map((i) => (
            <label key={i} className="group cursor-pointer p-0.5">
              <input
                type="radio"
                name={name ?? id}
                value={i}
                checked={n === i}
                onChange={() => onChange(i)}
                className="peer sr-only"
              />
              <span className="sr-only">{i} {i === 1 ? 'star' : 'stars'}, {WORDS[i]}</span>
              <Star
                aria-hidden="true"
                size={28}
                strokeWidth={1.75}
                fill={i <= n ? 'currentColor' : 'none'}
                className={cn(
                  'rounded-sm transition-transform duration-100 group-hover:scale-110 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[color:var(--focus)] motion-reduce:transition-none',
                  i <= n ? 'text-warning' : 'text-line-strong',
                )}
              />
            </label>
          ))}
        </div>
        <span className="text-[14px] font-semibold text-muted-foreground" aria-hidden="true">{n ? WORDS[n] : 'Pick 1–5'}</span>
      </div>
    </fieldset>
  );
}

export function RatingSummary({ ratings }) {
  const count = ratings.length;
  if (!count) return null;
  const average = ratings.reduce((sum, r) => sum + r, 0) / count;
  const per = [5, 4, 3, 2, 1].map((star) => [star, ratings.filter((r) => r === star).length]);
  const most = Math.max(...per.map(([, c]) => c));
  return (
    <div className="grid gap-5 rounded-xl border border-line bg-surface p-5 shadow-[var(--lift)] sm:grid-cols-[auto_1fr] sm:items-center dark:bg-surface-2">
      <div className="flex flex-col gap-1">
        <p className="font-display text-[44px] leading-none font-bold tnum">{average.toFixed(1)}</p>
        <Stars value={average} showNumber={false} size={18} />
        <p className="text-[13px] text-muted-foreground">{count} {count === 1 ? 'rating' : 'ratings'}</p>
      </div>
      <table className="w-full text-[13px]">
        <caption className="sr-only">Ratings by number of stars</caption>
        <tbody>
          {per.map(([star, c]) => (
            <tr key={star}>
              <th scope="row" className="w-14 py-0.5 pr-2 text-left font-semibold whitespace-nowrap text-muted-foreground">{star} ★</th>
              <td className="py-0.5">
                <div className="h-2.5 overflow-hidden rounded-full bg-surface-3 dark:bg-surface-4" aria-hidden="true">
                  <div className="h-full rounded-full bg-warning" style={{ width: `${most ? (100 * c) / most : 0}%` }} />
                </div>
              </td>
              <td className="w-12 py-0.5 pl-2 text-right text-muted-foreground tnum">{c}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
