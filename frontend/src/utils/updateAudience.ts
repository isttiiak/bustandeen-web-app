import type { NotSetMode, UpdateAudience } from '../hooks/useAdminUpdateEmails.js';

type Group = Exclude<UpdateAudience, 'custom'>;

const GROUP: Record<Group, string> = {
  brother: 'all brothers',
  sister: 'all sisters',
  all: 'all brothers and sisters',
};

const accounts = (n: number) => `${n} account${n === 1 ? '' : 's'}`;

/** Who an update goes to, in words, for the question before it is sent. */
export function recipientsText(
  to:
    | { mode: 'custom'; total: number }
    | { mode: 'group'; group: Group; notSetMode: NotSetMode; notSet: number; total: number }
): string {
  if (to.mode === 'custom') {
    return `only the ${to.total === 1 ? 'address' : `${to.total} addresses`} you typed`;
  }
  const extra =
    to.notSetMode === 'skip' || to.notSet === 0
      ? ''
      : `, and ${to.notSet} with no brother/sister set`;
  return `${GROUP[to.group]}${extra} (${accounts(to.total)})`;
}

/** One text, to remember that it went out as a test. */
export const updateTextKey = (subject: string, body: string): string =>
  JSON.stringify([subject.trim(), body.trim()]);
