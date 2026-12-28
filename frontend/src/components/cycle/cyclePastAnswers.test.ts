import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { createInstance } from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import en from '../../locales/en/common.json';
import bn from '../../locales/bn/common.json';
import type { useAddPastCycle } from '../../hooks/useCycle.js';

// The hook's module reads the stores and the API client, which need a browser.
vi.mock('../../hooks/useCycle.js', () => ({}));
vi.mock('../../hooks/useDiscreet.js', () => ({ useDiscreet: () => false }));
vi.mock('../../utils/syncOutbox.js', () => ({ OfflineQueuedError: class extends Error {} }));

import { CyclePastPeriodForm } from './CyclePastPeriodDialog.js';
import {
  FORGOTTEN,
  isPastPeriodAnswered,
  pastPeriodRequest,
  type PastPeriod,
} from './cyclePastAnswers.js';

const period = (p: Partial<PastPeriod> = {}): PastPeriod => ({
  startDate: '2026-11-22',
  endDate: '2026-11-28',
  type: 'hayd',
  start: { slot: 'asr', prayed: true, enough: null },
  end: { slot: 'dhuhr', enough: false },
  ...p,
});
const dates = { startDate: '2026-11-22', endDate: '2026-11-28', type: 'hayd' };

describe('when a past period can be added', () => {
  it('both days answered, in both schools', () => {
    expect(isPastPeriodAnswered(period(), 'hanafi')).toBe(true);
    expect(isPastPeriodAnswered(period(), 'majority')).toBe(true);
  });

  it('not while a date or an answer is missing', () => {
    expect(isPastPeriodAnswered(period({ startDate: '' }), 'hanafi')).toBe(false);
    expect(isPastPeriodAnswered(period({ endDate: '' }), 'hanafi')).toBe(false);
    expect(isPastPeriodAnswered(period({ start: null }), 'hanafi')).toBe(false);
    expect(isPastPeriodAnswered(period({ end: null }), 'hanafi')).toBe(false);
    expect(isPastPeriodAnswered(period({ end: { slot: 'dhuhr' } }), 'hanafi')).toBe(false);
  });

  it('not prayed: only the majority are asked about the time that had passed', () => {
    const p = period({ start: { slot: 'asr', prayed: false } });
    expect(isPastPeriodAnswered(p, 'hanafi')).toBe(true);
    expect(isPastPeriodAnswered(p, 'majority')).toBe(false);
  });

  it('"I don\'t remember" answers its own day only', () => {
    expect(isPastPeriodAnswered(period({ start: FORGOTTEN, end: FORGOTTEN }), 'majority')).toBe(
      true
    );
    expect(isPastPeriodAnswered(period({ start: FORGOTTEN, end: null }), 'majority')).toBe(false);
  });
});

describe('what is sent', () => {
  it('both answers', () => {
    expect(pastPeriodRequest(period(), null)).toEqual({
      ...dates,
      startMark: { slot: 'asr', prayed: true, enough: null },
      endMark: { slot: 'dhuhr', enough: false },
    });
  });

  it('"I don\'t remember" leaves the mark of that day out', () => {
    expect(pastPeriodRequest(period({ start: FORGOTTEN }), null)).toEqual({
      ...dates,
      endMark: { slot: 'dhuhr', enough: false },
    });
    expect(pastPeriodRequest(period({ start: FORGOTTEN, end: FORGOTTEN }), null)).toEqual(dates);
  });

  it('her school only when she chose it in this dialog', () => {
    expect(pastPeriodRequest(period(), 'hanafi').madhab).toBe('hanafi');
    expect(pastPeriodRequest(period(), null)).not.toHaveProperty('madhab');
  });
});

describe.each([
  ['en', en],
  ['bn', bn],
] as const)('the dialog in %s', (lng, dict) => {
  const i18n = createInstance();
  void i18n.use(initReactI18next).init({
    lng,
    resources: { [lng]: { translation: dict } },
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const html = (props: { madhabChosen?: boolean; pastStart?: string; pastEnd?: string }) =>
    renderToString(
      createElement(
        I18nextProvider,
        { i18n },
        createElement(CyclePastPeriodForm, {
          pastOpen: true,
          setPastOpen: () => undefined,
          pastStart: props.pastStart ?? '',
          setPastStart: () => undefined,
          pastEnd: props.pastEnd ?? '',
          setPastEnd: () => undefined,
          pastType: 'hayd',
          setPastType: () => undefined,
          addPast: { isPending: false } as ReturnType<typeof useAddPastCycle>,
          today: '2026-12-28',
          summary: { madhab: 'majority', madhabChosen: props.madhabChosen ?? true },
        })
      )
    ).replace(/&#x27;/g, "'");
  const { moment, school } = dict.rayhanah;
  const count = (s: string, part: string) => s.split(part).length - 1;

  it('asks about a day once its date is there, and explains once', () => {
    expect(html({})).not.toContain(moment.askStart);
    const start = html({ pastStart: '2026-11-22' });
    expect(start).toContain(moment.askStart);
    expect(start).not.toContain(moment.askEnd);
    const both = html({ pastStart: '2026-11-22', pastEnd: '2026-11-28' });
    expect(both).toContain(moment.askEnd);
    expect(count(both, moment.forgotten)).toBe(2);
    expect(count(both, moment.why)).toBe(1);
    // Nothing is answered for her.
    expect(both).not.toContain('aria-checked="true"');
    expect(both).not.toContain(moment.forgottenNote);
  });

  it('asks for her school first when she never chose one, with none marked', () => {
    const first = html({ madhabChosen: false });
    expect(first).toContain(school.ask);
    expect(first).not.toContain('aria-checked="true"');
    expect(first).not.toContain('id="past-start"');
    expect(html({ madhabChosen: true })).not.toContain(school.ask);
  });
});

it('the approved words', () => {
  expect(en.rayhanah.moment.forgotten).toBe("I don't remember");
  expect(bn.rayhanah.moment.forgotten).toBe('মনে নেই');
  expect(en.rayhanah.moment.forgottenNote).toBe('Then the whole day counts as excused.');
  expect(bn.rayhanah.moment.forgottenNote).toBe('তাহলে পুরো দিনটি ছাড়ের দিন হিসেবে ধরা হবে।');
});
