import { describe, expect, it } from 'vitest';
import { matchDonations, parseCsv, readAmount, readStatement } from './statement.js';

const FILE = `\uFEFFStatement of 01700000000\r
Period,"1 Dec, 2026"\r
\r
Date,Trx ID,Type,Amount (BDT),Fee,Balance\r
2026-12-01,abc1,Received,"1,500.00",0,"1,500.00"\r
2026-12-02,ABC2,Received,400,0,500\r
2026-12-03,ABC3,Received,300,0,800\r
2026-12-03,ABC3,Reversed,-300,0,500\r
`;
const donation = (transactionId: string, amount: number) => ({
  _id: transactionId,
  transactionId,
  amount,
});

describe('reading a statement', () => {
  it('knows quotes, line ends and the mark between cells', () => {
    expect(parseCsv('a;"b;""c""";d\ne;;f')).toEqual([
      ['a', 'b;"c"', 'd'],
      ['e', '', 'f'],
    ]);
    expect(parseCsv('a\tb\n\n')).toEqual([['a', 'b']]);
    expect(parseCsv('')).toEqual([]);
  });

  it('finds the table under its title lines, and the two columns', () => {
    const s = readStatement(FILE)!;
    expect(s.head[0]).toBe('Date');
    expect([s.idColumn, s.amountColumn]).toEqual([1, 3]);
    expect(s.rows).toHaveLength(4);
  });

  it('never takes a balance, fee or debit for the amount', () => {
    const columns = (head: string) => {
      const s = readStatement(`${head}\n1,2,3`)!;
      return [s.idColumn, s.amountColumn];
    };
    expect(columns('Balance Amount,Transaction No,Credit')).toEqual([1, 2]);
    expect(columns('Fee Amount,TxnID,Debit Amount')).toEqual([1, -1]);
    expect(columns('When,Reference,Sum')).toEqual([-1, -1]);
  });

  it('refuses what has no table', () => {
    for (const text of ['', 'hello', 'Trx ID,Amount']) expect(readStatement(text)).toBeNull();
  });

  it('reads amounts as they are written here, and nothing else', () => {
    expect(['৳ 1,500.00', 'BDT 1500', 'Tk. 1500', '১৫০০', '+1500'].map(readAmount)).toEqual(
      Array(5).fill(1500)
    );
    expect(['', 'N/A', '1500 Cr', '1-2'].map(readAmount)).toEqual(Array(4).fill(null));
  });
});

describe('comparing it with the pending donations', () => {
  const kinds = (...pending: ReturnType<typeof donation>[]) =>
    [...matchDonations(readStatement(FILE)!, pending).values()].map((m) => m.kind);

  it('says same, different, more than once, or not found', () => {
    expect(
      kinds(donation('ABC1', 1500), donation('ABC2', 500), donation('ABC3', 300), donation('X', 1))
    ).toEqual(['match', 'amount', 'several', 'missing']);
  });

  it('shows the lines it found', () => {
    const { rows } = matchDonations(readStatement(FILE)!, [donation('ABC3', 300)]).get('ABC3')!;
    expect(rows).toHaveLength(2);
    expect(rows[1]).toContain('Reversed');
  });
});
