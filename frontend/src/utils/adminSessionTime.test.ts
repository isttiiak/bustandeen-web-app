import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ADMIN_SESSION_MS, sessionPhase } from './adminSessionTime.js';

const MIN = 60_000;

it('warns for the last 10 minutes, then asks the server', () => {
  const ends = 1_000 * MIN;
  expect(sessionPhase(null, ends)).toBe('fine');
  expect(sessionPhase(ends, ends - 11 * MIN)).toBe('fine');
  expect(sessionPhase(ends, ends - 10 * MIN)).toBe('ending');
  expect(sessionPhase(ends, ends)).toBe('ending');
  expect(sessionPhase(ends, ends + MIN)).toBe('over');
});

it('the server ends a session after the same time', () => {
  const auth = readFileSync(
    new URL('../../../backend/src/middleware/auth.ts', import.meta.url),
    'utf8'
  );
  const [, hours] = /ADMIN_SESSION_MAX_SECONDS = (\d+) \* 60 \* 60;/.exec(auth) ?? [];
  expect(Number(hours) * 60 * MIN).toBe(ADMIN_SESSION_MS);
});
