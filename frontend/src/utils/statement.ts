/**
 * Compares a bKash or Nagad statement (CSV) with the pending donations (admin
 * audit N11), all in the browser: the file is never sent or stored. It only
 * points: an admin still decides every donation.
 */

/** Rows of cells. Knows quotes, and commas, semicolons or tabs between cells. */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, '');
  const count = (mark: string) => source.split(mark).length;
  const between = [',', ';', '\t'].reduce((a, b) => (count(b) > count(a) ? b : a));
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const endCell = () => {
    row.push(cell.trim());
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  };
  for (let i = 0; i < source.length; i++) {
    const c = source.charAt(i);
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source.charAt(i + 1) === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && !cell.trim()) {
      quoted = true;
      cell = '';
    } else if (c === between) endCell();
    else if (c === '\n') endRow();
    else if (c !== '\r') cell += c;
  }
  endRow();
  return rows;
}

const ID_HEAD = /\b(tr?x|txn|trans(action)?)[\s._-]*(id|no|number)\b/i;
const AMOUNT_HEAD = /amount|credit|received|cash[\s-]*in|paid[\s-]*in/i;
const NOT_AMOUNT = /balance|fee|charge|debit|paid[\s-]*out|cash[\s-]*out/i;

export interface Statement {
  head: string[];
  rows: string[][];
  /** The columns as guessed from their names, -1 when none fits. */
  idColumn: number;
  amountColumn: number;
}

/** The table in a statement: the lines above it (name, period) are skipped. */
export function readStatement(text: string): Statement | null {
  const lines = parseCsv(text);
  const named = lines.findIndex((row) => row.some((c) => ID_HEAD.test(c)));
  const widest = Math.max(0, ...lines.map((r) => r.length));
  const at = named >= 0 ? named : lines.findIndex((r) => r.length === widest);
  const head = lines[at];
  const rows = lines.slice(at + 1);
  if (!head || widest < 2 || rows.length === 0) return null;
  return {
    head,
    rows,
    idColumn: head.findIndex((c) => ID_HEAD.test(c)),
    amountColumn: head.findIndex((c) => AMOUNT_HEAD.test(c) && !NOT_AMOUNT.test(c)),
  };
}

/** "৳ 1,500.00", "BDT 1500" or "১৫০০" as 1500; null when it is not one amount. */
export function readAmount(cell: string): number | null {
  const plain = cell
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/BDT|Tk\.?|৳|[,\s]/gi, '');
  return /^[+-]?\d+(\.\d+)?$/.test(plain) ? Number(plain) : null;
}

export interface StatementMatch {
  kind: 'match' | 'amount' | 'several' | 'missing';
  /** The statement's own lines about it, so the admin sees type and status. */
  rows: string[];
}
/** By donation id. */
export type StatementMatches = ReadonlyMap<string, StatementMatch>;

const sameId = (id: string) => id.replace(/\s/g, '').toUpperCase();

export function matchDonations(
  { rows, idColumn, amountColumn }: Statement,
  pending: readonly { _id: string; transactionId: string; amount: number }[]
): StatementMatches {
  const byId = new Map<string, string[][]>();
  for (const row of rows) {
    const id = sameId(row[idColumn] ?? '');
    if (id) byId.set(id, [...(byId.get(id) ?? []), row]);
  }
  return new Map(
    pending.map((d) => {
      const found = byId.get(sameId(d.transactionId)) ?? [];
      const same = found.length === 1 && readAmount(found[0]?.[amountColumn] ?? '') === d.amount;
      const kind =
        found.length === 0
          ? 'missing'
          : found.length > 1
            ? // A payment and its reversal share an ID: never a match by itself.
              'several'
            : same
              ? 'match'
              : 'amount';
      return [d._id, { kind, rows: found.map((r) => r.filter(Boolean).join(' | ')) }];
    })
  );
}
