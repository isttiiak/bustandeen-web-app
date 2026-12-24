/** A cell as Excel and Sheets read it. Text that starts like a formula gets an
 *  apostrophe first: a donor's name must never run as one. Numbers are ours. */
const cell = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  const text = String(value);
  const safe = /^\s*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** A CSV file. The mark in front makes Excel read Bangla as UTF-8. */
export const toCsv = (rows: unknown[][]): string =>
  `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;

/** A moment in Bangladesh, as 2026-12-24 14:05:00. */
export const csvTime = (at: Date | null | undefined): string =>
  at ? new Date(at.getTime() + 6 * 3_600_000).toISOString().slice(0, 19).replace('T', ' ') : '';
