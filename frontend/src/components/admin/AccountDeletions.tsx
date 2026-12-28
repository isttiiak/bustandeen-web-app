import { Link } from 'react-router';
import type { DeletionNumbers } from '../../hooks/useAdminStats.js';
import { CARD } from '../bustanStyles.js';

type Row = { byUser: number; byAdmin: number };

const monthName = (month: string) =>
  new Date(`${month}-15T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

function NumberRow({ name, row, strong = false }: { name: string; row: Row; strong?: boolean }) {
  return (
    <tr className={`border-t border-brand-border ${strong ? 'font-bold text-white' : ''}`}>
      <th scope="row" className="py-2 text-left font-[inherit]">
        {name}
      </th>
      <td className="py-2 text-right tabular-nums">{row.byUser}</td>
      <td className="py-2 text-right tabular-nums">{row.byAdmin}</td>
    </tr>
  );
}

/** How many accounts were deleted (Servant only). Numbers, never who. */
export function AccountDeletions({ numbers }: { numbers: DeletionNumbers }) {
  const { months, total, waiting } = numbers;
  const isWaiting = waiting.byUser + waiting.byAdmin > 0;
  return (
    <section className={`${CARD} p-4`} aria-labelledby="admin-deletions-title">
      <h2 id="admin-deletions-title" className="font-display text-lg font-bold text-white">
        Deleted accounts
      </h2>
      <table className="mt-2 w-full max-w-md text-sm text-white/80">
        <thead className="text-xs text-white/70">
          <tr>
            <th scope="col" className="py-1 text-left font-normal">
              Month
            </th>
            <th scope="col" className="py-1 text-right font-normal">
              By the user
            </th>
            <th scope="col" className="py-1 text-right font-normal">
              By an admin
            </th>
          </tr>
        </thead>
        <tbody>
          <NumberRow name="Closed, waiting" row={waiting} />
          {months.map((m) => (
            <NumberRow key={m.month} name={monthName(m.month)} row={m} />
          ))}
          <NumberRow name="All deleted" row={total} strong />
        </tbody>
      </table>
      <p className="mt-2 text-xs text-white/70">
        Only numbers are kept, counted since 28 December 2026.{' '}
        {isWaiting && (
          <Link to="/admin/users?show=closed" className="font-bold text-brand-emerald underline">
            See who is waiting
          </Link>
        )}
      </p>
    </section>
  );
}
