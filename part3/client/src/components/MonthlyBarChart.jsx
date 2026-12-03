// Month-by-month bar chart plus the same numbers as a table (the spec
// asks for "a bar chart/table"). Used by My activity (U6) and the
// organizer (O6) and admin (A5) reports.
//
//   <MonthlyBarChart data={[{ month: '2026-10', value: 4, hours: 6.5 }, ...]} valueLabel="Games played"
//     columns={[{ key: 'hours', label: 'Hours played' }]} />
//
// `month` is 'YYYY-MM'. Have the SQL return every month in the range,
// including zeros (generate_series), so empty months still show. The
// bars show `value`; `columns` adds more numbers to the table only.
// The table is always shown: it is what screen readers use (the chart
// itself is hidden from them). Colours come from the theme tokens, so
// the chart reads the same in light and dark mode.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMonth } from '../format.js';
import DataTable, { Cell } from './v2/DataTable.jsx';

const TICK = { fontSize: 12, fill: 'var(--muted)' };

function ChartTip({ active, payload, valueLabel }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-[13px] shadow-[var(--lift)] dark:bg-surface-3">
      <p className="font-semibold text-foreground">{row.label}</p>
      <p className="text-muted-foreground tnum">{valueLabel}: <span className="font-semibold text-foreground">{row.value}</span></p>
    </div>
  );
}

export default function MonthlyBarChart({ data, valueLabel = 'Value', columns = [] }) {
  if (!data || data.length === 0) return <p className="text-muted-foreground">No data for this period.</p>;
  // Counts can arrive as strings from some SQL; the chart needs numbers.
  const rows = data.map((d) => ({ ...d, value: Number(d.value), label: formatMonth(d.month) }));
  const best = rows.reduce((top, row) => (row.value > top.value ? row : top), rows[0]);

  return (
    <figure className="flex flex-col gap-4">
      <div aria-hidden="true" className="rounded-xl border border-line bg-surface p-3 pt-4 shadow-[var(--lift)] dark:bg-surface-2">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line-soft)" />
            <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={{ stroke: 'var(--line)' }} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tick={TICK} tickLine={false} axisLine={false} width={36} />
            <Tooltip cursor={{ fill: 'var(--hover)' }} content={<ChartTip valueLabel={valueLabel} />} />
            <Bar dataKey="value" name={valueLabel} fill="var(--accent)" radius={[5, 5, 0, 0]} maxBarSize={44} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {best.value > 0 && rows.length > 1 && (
        <figcaption className="px-1 text-[14px] text-muted-foreground">
          Busiest month: <span className="font-semibold text-foreground">{best.label}</span>, {best.value} {valueLabel.toLowerCase()}.
        </figcaption>
      )}

      <DataTable
        caption={`${valueLabel} by month`}
        headers={['Month', { label: valueLabel, num: true }, ...columns.map((c) => ({ label: c.label, num: true }))]}
        rows={rows}
        render={(r) => (
          <tr key={r.month}>
            <Cell strong>{r.label}</Cell>
            <Cell num>{r.value}</Cell>
            {columns.map((c) => <Cell key={c.key} num>{r[c.key]}</Cell>)}
          </tr>
        )}
      />
    </figure>
  );
}
