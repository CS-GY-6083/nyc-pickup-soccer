// A plain data table in the app's card style, used by every report.
//
//   <DataTable caption="Bookings by month" headers={['Month', { label: 'Bookings', num: true }]}
//     rows={rows} render={(row) => <tr key={row.month}><Cell strong>{row.label}</Cell><Cell num>{row.value}</Cell></tr>} />
//
// A header is a string, or { label, num } to right-align a number column.
// The caption is read by screen readers; pass `showCaption` to also show it.
import { cn } from '@/lib/utils.js';

export function Cell({ children, strong = false, num = false, className }) {
  return (
    <td className={cn('px-4 py-3 whitespace-nowrap', strong ? 'font-semibold text-foreground' : 'text-muted-foreground', num && 'text-right tnum', className)}>
      {children}
    </td>
  );
}

export default function DataTable({ caption, headers, rows, render, showCaption = false, className }) {
  return (
    <div className={cn('overflow-x-auto rounded-xl border border-line bg-surface shadow-[var(--lift)] dark:bg-surface-2', className)}>
      <table className="w-full border-collapse text-left text-[14px]">
        <caption className={showCaption ? 'px-4 pt-3 text-left text-[13px] font-semibold text-muted-foreground' : 'sr-only'}>{caption}</caption>
        <thead className="bg-surface-2 text-[12px] tracking-wide text-muted-foreground uppercase dark:bg-surface-3">
          <tr>
            {headers.map((header) => {
              const { label, num } = typeof header === 'string' ? { label: header, num: false } : header;
              return <th key={label} scope="col" className={cn('px-4 py-3 font-semibold whitespace-nowrap', num && 'text-right')}>{label}</th>;
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft">{rows.map(render)}</tbody>
      </table>
    </div>
  );
}
