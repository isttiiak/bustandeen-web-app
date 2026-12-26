import { describe, expect, it } from 'vitest';
import { recipientsText, updateTextKey } from './updateAudience.js';

describe('who an update email goes to, in words', () => {
  const group = { mode: 'group', group: 'all', notSetMode: 'skip', notSet: 0, total: 26 } as const;

  it('names the group and the number of accounts', () => {
    expect(recipientsText(group)).toBe('all brothers and sisters (26 accounts)');
    expect(recipientsText({ ...group, group: 'sister', total: 1 })).toBe('all sisters (1 account)');
  });

  it('names accounts without a brother/sister setting only when they are included', () => {
    expect(recipientsText({ ...group, notSetMode: 'include', notSet: 3, total: 29 })).toBe(
      'all brothers and sisters, and 3 with no brother/sister set (29 accounts)'
    );
    expect(recipientsText({ ...group, notSetMode: 'selected' })).not.toContain('no brother');
  });

  it('says that typed addresses are the only ones', () => {
    expect(recipientsText({ mode: 'custom', total: 9 })).toBe('only the 9 addresses you typed');
    expect(recipientsText({ mode: 'custom', total: 1 })).toBe('only the address you typed');
  });

  it('knows a text again, whatever the spaces around it, and not a changed one', () => {
    expect(updateTextKey(' Hi ', 'Text\n')).toBe(updateTextKey('Hi', 'Text'));
    expect(updateTextKey('Hi', 'Text.')).not.toBe(updateTextKey('Hi', 'Text'));
  });
});
