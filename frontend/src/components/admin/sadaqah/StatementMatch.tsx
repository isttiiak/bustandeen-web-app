import { useEffect, useRef, useState } from 'react';
import type { Donation } from '../../../types/api.js';
import {
  matchDonations,
  readStatement,
  type Statement,
  type StatementMatches,
} from '../../../utils/statement.js';
import { CARD } from '../../bustanStyles.js';
import { BTN_SMALL } from '../adminParts.js';
import { Choice } from '../Choice.js';

const MAX_BYTES = 5_000_000;
const NOT_CSV =
  'This file could not be read as a statement. It has to be a CSV file, not a PDF or an Excel file.';

/** Opens a bKash or Nagad statement next to the pending donations (N11). The
 *  file stays in this browser tab, and nothing is decided by it. */
export function StatementMatch({
  pending,
  onMatches,
}: {
  pending: Donation[];
  onMatches: (matches: StatementMatches | null) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [statement, setStatement] = useState<Statement | null>(null);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const ready = !!statement && statement.idColumn >= 0 && statement.amountColumn >= 0;

  // A donation that arrives or is decided meanwhile is compared too.
  useEffect(() => {
    onMatches(ready ? matchDonations(statement, pending) : null);
  }, [statement, ready, pending, onMatches]);
  useEffect(() => () => onMatches(null), [onMatches]);

  const open = async (file: File) => {
    const text = file.size <= MAX_BYTES ? await file.text().catch(() => '') : '';
    // A zip (Excel) or a PDF has NUL bytes or its own first letters.
    const read = /^(PK|%PDF)|\0/.test(text) ? null : readStatement(text);
    setStatement(read);
    setName(file.name);
    setProblem(read ? '' : NOT_CSV);
  };

  const found = ready ? [...matchDonations(statement, pending).values()] : [];
  const count = (kind: string) => found.filter((m) => m.kind === kind).length;
  const columns = [
    ['-1', 'Choose…'],
    ...(statement?.head ?? []).map((h, i) => [String(i), h || `Column ${i + 1}`]),
  ] as [string, string][];

  return (
    <div className={`${CARD} p-4 space-y-3`} role="region" aria-label="Compare with a statement">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/80 min-w-0 break-words">
          {statement
            ? `Compared with ${name}.`
            : 'Compare the queue with a bKash or Nagad statement (CSV). The file stays in this browser.'}
        </p>
        <input
          ref={picker}
          type="file"
          accept=".csv,text/csv"
          aria-label="Statement file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            // So the same file can be chosen again.
            e.target.value = '';
            if (file) void open(file);
          }}
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => picker.current?.click()}
            className={`${BTN_SMALL} min-h-[44px]`}
          >
            {statement ? 'Another file' : 'Choose a statement'}
          </button>
          {statement && (
            <button
              type="button"
              onClick={() => setStatement(null)}
              className={`${BTN_SMALL} min-h-[44px]`}
            >
              Close it
            </button>
          )}
        </div>
      </div>
      {problem && (
        <p role="alert" className="text-sm text-red-400">
          {problem}
        </p>
      )}
      {statement && (
        <>
          <div className="flex flex-wrap gap-3">
            <Choice
              label="Transaction ID column"
              value={String(statement.idColumn)}
              options={columns}
              onChange={(v) => setStatement({ ...statement, idColumn: Number(v) })}
            />
            <Choice
              label="Amount column"
              value={String(statement.amountColumn)}
              options={columns}
              onChange={(v) => setStatement({ ...statement, amountColumn: Number(v) })}
            />
          </div>
          <p role="status" className="text-sm text-white">
            {ready
              ? `${count('match')} same amount, ${count('amount')} different amount, ${count('several')} more than once, ${count('missing')} not found.`
              : 'Choose both columns to compare.'}
          </p>
          <p className="text-xs text-white/70">
            Only the ID and the amount are compared. Check that the line is money received and not
            reversed, then decide each donation yourself. "Not found" can also mean the statement
            covers other days.
          </p>
        </>
      )}
    </div>
  );
}
