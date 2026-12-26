import { expect, it } from 'vitest';
import statement from './statement.ts?raw';
import panel from '../components/admin/sadaqah/StatementMatch.tsx?raw';

// N11: a statement has other people's payments. It never leaves the browser tab.
it('a statement is not sent or stored', () => {
  expect(statement + panel).not.toMatch(
    /api\b.*from|fetch\(|axios|useMutation|useAdminDraft|localStorage|sessionStorage|indexedDB|idb/i
  );
});
