import { describe, expect, it } from 'vitest';
import { QueryClient, dehydrate } from '@tanstack/react-query';
import main from '../main.tsx?raw';
import { shouldPersistQuery } from './persistPolicy.js';

const TODAY = { salat: '2026-12-27', fasting: '2026-12-28' };
const saved = (key: readonly unknown[], status = 'success', demo = false) =>
  shouldPersistQuery(key, status, demo, TODAY);

describe('what the on-device query cache may keep', () => {
  it('keeps answers that do not depend on excused days', () => {
    for (const key of [
      ['analytics', 7, 360, '2026-12-27'],
      ['zikr', 'types'],
      ['adhkar', 'day', '2026-12-27'],
      ['calendar', 'moon-sighting'],
      ['announcement', 'live'],
      ['user', 'profile'],
      ['quran', 'tafsir', 2, 255, 169],
    ])
      expect(saved(key), key.join('/')).toBe(true);
  });

  it('never keeps Rayhanah (cycle) data', () => {
    expect(saved(['cycle', 'summary', '2026-12-27'])).toBe(false);
    expect(saved(['cycle', 'history', '2026-12-27'])).toBe(false);
    expect(saved(['cycle', 'bodyStats'])).toBe(false);
  });

  it("never keeps the friends circle: a friend's row can say `onCycle`", () => {
    for (const part of ['summary', 'alltime', 'friends', 'requests', 'blocked', 'nudges'])
      expect(saved(['social', part, '2026-12-27', '2026-12-27']), part).toBe(false);
  });

  it('never keeps a worship answer that steps over excused days', () => {
    for (const key of [
      ['salat', 'analytics', 90, '2026-12-27'],
      ['salat', 'journey', '2026-12-27'],
      ['salat', 'bounce-back', '2026-12-27'],
      ['salat', 'debtHistory', 30, '2026-12-27'],
      ['salat', 'debtUnits', 3],
      ['salat', 'debt'],
      ['salat', 'tahajjud', '2026-12-27'],
      ['salat', 'auto'],
      ['fasting', 'summary', '2026-12-28'],
      ['fasting', 'history', 30, '2026-12-28'],
      ['fasting', 'tarawih'],
      ['quran', 'summary', '2026-12-27'],
      ['quran', 'range', '2026-12-01', '2026-12-27'],
      ['hifz', 'summary', '2026-12-27'],
      ['insights', 'worshipCorrelation', 90, '2026-12-27'],
    ])
      expect(saved(key), key.join('/')).toBe(false);
  });

  it("keeps today's prayers and fast only, each by its own day", () => {
    expect(saved(['salat', 'log', '2026-12-27'])).toBe(true);
    expect(saved(['salat', 'log', '2026-12-26'])).toBe(false);
    expect(saved(['fasting', 'log', '2026-12-28'])).toBe(true);
    expect(saved(['fasting', 'log', '2026-12-27'])).toBe(false);
  });

  it('never keeps personal notes, a donor history, or an answer nobody listed', () => {
    expect(saved(['quran-notes'])).toBe(false);
    expect(saved(['sadaqah-mine'])).toBe(false);
    expect(saved(['something-new'])).toBe(false);
    expect(saved([])).toBe(false);
  });

  it('never keeps demo answers or failed queries', () => {
    expect(saved(['zikr', 'types'], 'success', true)).toBe(false);
    expect(saved(['salat', 'log', '2026-12-27'], 'success', true)).toBe(false);
    expect(saved(['zikr', 'types'], 'error')).toBe(false);
    expect(saved(['zikr', 'types'], 'pending')).toBe(false);
  });

  it('nothing of a shared cycle status is left in what is written', () => {
    const qc = new QueryClient();
    qc.setQueryData(['social', 'summary', '2026-12-27', '2026-12-27'], {
      circle: [{ uid: 'f1', onCycle: true }],
    });
    qc.setQueryData(['zikr', 'types'], ['SubhanAllah']);
    const written = JSON.stringify(
      dehydrate(qc, { shouldDehydrateQuery: (q) => saved(q.queryKey, q.state.status) })
    );
    expect(written).toContain('SubhanAllah');
    expect(written).not.toContain('onCycle');
  });

  it('the app uses this policy, saves no paused change, and discards older copies', () => {
    expect(main).toMatch(/shouldDehydrateQuery: \(q\) =>\s*shouldPersistQuery\(q\.queryKey/);
    expect(main).toMatch(/shouldDehydrateMutation: \(\) => false/);
    expect(main).toMatch(/buster: 'v3'/);
  });
});
