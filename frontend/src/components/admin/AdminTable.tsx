import type { ReactNode } from 'react';

interface Column {
  label?: string;
  /** Numbers stand at the right. */
  right?: boolean;
}

/**
 * Every wide table of the panel. From 640 px a table that scrolls sideways
 * inside its box, also with the arrow keys; below that one card per row
 * (.admin-table in global.css). There `data-label` on a cell is the words in
 * front of its value; the cell without one is the card's first line.
 */
export function AdminTable({
  label,
  columns,
  children,
}: {
  label: string;
  columns: Column[];
  children: ReactNode;
}) {
  return (
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- a scrolling region must take focus to be scrolled by keyboard
    <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto">
      <table className="admin-table w-full text-sm">
        <thead>
          <tr className="text-white/70 text-xs uppercase tracking-wide border-b border-brand-border">
            {columns.map((c, i) => (
              <th
                key={c.label ?? i}
                className={`px-3 py-2 ${c.right ? 'text-right' : 'text-left'}`}
              >
                {c.label ?? <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
