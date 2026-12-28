import { describe, expect, it } from 'vitest';
import { auditActions, auditTargetLink } from './adminAuditLabels.js';
import { searchHeader } from './adminSearch.js';
import { searchLibrary } from './librarySearch.js';
import { opsProblems } from './opsProblems.js';
import { lastFinishedQuarter, quarterHasEnded, quarterMonths, recentQuarters } from './quarters.js';
import { addToDraft, fillTemplate } from './replyTemplate.js';

// Admin audit 2026-12-24, PR 10.

describe('quarters (E18)', () => {
  const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);

  it('starts with the last one that has ended, also across a year', () => {
    expect(lastFinishedQuarter(on(2026, 12, 31))).toBe('2026-Q3');
    expect(lastFinishedQuarter(on(2027, 1, 1))).toBe('2026-Q4');
    expect(recentQuarters(4, on(2026, 5, 9))).toEqual(['2026-Q2', '2026-Q1', '2025-Q4', '2025-Q3']);
  });

  it('knows whether one has ended, and its months', () => {
    expect(quarterHasEnded('2026-Q4', on(2026, 12, 31))).toBe(false);
    expect(quarterHasEnded('2026-Q4', on(2027, 1, 1))).toBe(true);
    expect(quarterMonths('2026-Q3')).toBe('Jul to Sep 2026');
    expect(quarterMonths('2026-Q4')).toBe('Oct to Dec 2026');
  });
});

describe('saved replies (N4)', () => {
  it('fills the name in, literally, or leaves no gap', () => {
    expect(fillTemplate('Salam {{name}}, {{ Name }}!', ' Amina ')).toBe('Salam Amina, Amina!');
    expect(fillTemplate('Salam {{name}},', '$& $1')).toBe('Salam $& $1,');
    expect(fillTemplate('Salam {{name}},', ' ')).toBe('Salam,');
  });

  it('never replaces what is already written', () => {
    expect(addToDraft('', 'B')).toBe('B');
    expect(addToDraft('A \n', 'B')).toBe('A\n\nB');
  });
});

it('a typed search travels as a header that can hold any script', () => {
  expect(searchHeader('')).toEqual({});
  expect(searchHeader('আমিনা')['X-Admin-Search']).toMatch(/^[\x21-\x7e]+$/);
});

describe('library search (E20)', () => {
  const items = [
    { name: 'Subḥānallāh', arabic: 'سُبْحَانَ اللَّهِ', meaning: 'Glory be to Allah' },
    { name: 'Lā ilāha', arabic: 'لَا إِلَٰهَ', meaning: 'No god', transliteration: 'laa ilaaha' },
  ];
  it.each([
    ['', 2],
    ['subhanallah', 1],
    ['سبحان', 1],
    ['allah GLORY', 1],
    ['laa', 1],
    ['.*', 0],
  ])('"%s" finds %i', (typed, count) => {
    expect(searchLibrary(items, typed)).toHaveLength(count);
  });
});

describe('audit log (E23)', () => {
  it('offers only the actions of the chosen area', () => {
    const sadaqah = auditActions('sadaqah').map(([a]) => a);
    expect(sadaqah).toContain('donation.verify');
    expect(sadaqah).not.toContain('user.disable');
    expect(auditActions('').length).toBeGreaterThan(sadaqah.length);
  });

  const id = 'a'.repeat(24);
  it.each([
    ['user.disable', 'User', 'uid/1', '/admin/users/uid%2F1'],
    ['user.welcomeBackfill', 'User', 'batch', null],
    ['user.delete', 'User', 'uid1', null],
    ['donation.verify', 'Donation', id, `/admin/sadaqah?id=${id}`],
    ['donation.delete', 'Donation', id, null],
    ['feedback.reply', 'FeedbackMessage', id, `/admin/feedback?id=${id}`],
    ['zikrRequest.approve', 'ZikrRequest', 'x&y', null],
    ['reference.check', 'constructor', id, null],
  ])('%s of %s %s opens %s', (action, targetType, targetId, link) => {
    expect(auditTargetLink({ action, targetType, targetId })).toBe(link);
  });
});

describe('ops health in one answer (E24)', () => {
  const now = Date.parse('2026-12-25T10:00:00Z');
  const failure = (hours: number) => ({
    sender: 'support',
    to: 'x',
    subject: 'x',
    error: 'x',
    createdAt: new Date(now - hours * 3_600_000).toISOString(),
  });
  const health = {
    mongoConnected: true,
    firebaseInitialized: true,
    emailSenders: { support: { configured: true, resolvedUser: 'a' } },
    senderCollisions: [],
    recentEmailFailures: [failure(30)],
    cronRuns: [],
  } as unknown as NonNullable<Parameters<typeof opsProblems>[0]['health']>;

  it('says nothing when all is well; an old email failure is over', () => {
    expect(opsProblems({ health }, now)).toEqual([]);
    expect(opsProblems({}, now)).toEqual([]);
  });

  it('lists everything that is wrong', () => {
    const bad = {
      ...health,
      mongoConnected: false,
      firebaseInitialized: false,
      emailSenders: { sadaqah: { configured: false, resolvedUser: null } },
      senderCollisions: [{ resolvedUser: 'a', senders: ['x', 'y'] }],
      recentEmailFailures: [failure(1)],
      cronRuns: [{ name: 'Rebuild', ok: false, ranAt: '2026-12-01T00:30:00Z', late: null }],
    } as unknown as typeof health;
    expect(opsProblems({ health: bad }, now)).toHaveLength(6);
  });

  it('a job that stopped or never ran, and server errors of today (NL2, NL3)', () => {
    const cronRuns = [
      { name: 'A', ok: true, ranAt: '2026-12-01T00:30:00Z', late: 'A is late.' },
      { name: 'B', ok: false, ranAt: null, late: 'B has never run.' },
      { name: 'C', ok: true, ranAt: '2026-12-01T00:30:00Z', late: null },
    ];
    const today = new Date(now).toISOString().slice(0, 10);
    const daily = [
      { day: '2000-01-01', count: 9 },
      { day: today, count: 1 },
    ];
    const input = { health: { ...health, cronRuns }, serverErrors: { daily } };
    expect(opsProblems(input as unknown as Parameters<typeof opsProblems>[0], now)).toEqual([
      'A is late.',
      'B has never run.',
      'The server failed 1 time today.',
    ]);
  });
});
