import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createInstance } from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion, domAnimation } from 'framer-motion';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { FastingSummary } from '../../hooks/useFasting.js';
import { getDayRuling } from '../../utils/fastingRules.js';
import en from '../../locales/en/common.json';
import bn from '../../locales/bn/common.json';
import FastingProgressChips from './FastingProgressChips.js';
import FastingSettingsSheet, { type FastingSettingsSheetProps } from './FastingSettingsSheet.js';
import FastingTypeSheet from './FastingTypeSheet.js';
import KaffarahGap from './KaffarahGap.js';
import { KaffarahForm } from './KaffarahSettings.js';

// The 60 days for a Ramadan fast are in a row (Bukhari 1936). For the 3 days of an oath (Quran 5:89)
// the schools differ: the person chooses, and nothing on the screen may say they must be.

// The stores need a browser; the texts here do not depend on them.
vi.mock('../../hooks/useDiscreet.js', () => ({ useDiscreet: () => false }));
vi.mock('../FreshStart.js', () => ({ default: () => null }));
vi.mock('react-dom', async (original) => ({
  ...(await original<typeof import('react-dom')>()),
  createPortal: (node: ReactNode) => node,
}));

const i18n = createInstance();
beforeAll(async () => {
  vi.stubGlobal('document', { body: {} }); // the sheets portal to it
  await i18n.use(initReactI18next).init({
    lng: 'en',
    resources: { en: { translation: en }, bn: { translation: bn } },
    interpolation: { escapeValue: false },
  });
});

const summaryOf = (targetDays: number, active = true) =>
  ({
    ok: true,
    profile: { qadaOwed: 0, kaffarah: { active, targetDays }, vows: [] },
    qadaCompleted: 0,
    qadaDates: [],
    kaffarah: { completed: 2, currentRun: 0, runStale: true },
    stats: { total: 2, thisMonth: 2, last30: 2, voluntaryTotal: 0, monThuStreak: 0 },
    recentLogs: [],
  }) as unknown as FastingSummary & { ok: boolean };

const noop = () => undefined;
const fasts = { owed: 0, left: 0, known: true, dates: [] };

/** Everything the page says about a kaffarah: tiles, notice, type sheet and settings sheet. */
async function screen(lang: 'en' | 'bn', targetDays: number, active = true) {
  await i18n.changeLanguage(lang);
  const summary = summaryOf(targetDays, active);
  const shared = { kaffarahActive: active, summary, vows: [] };
  const html = renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: new QueryClient() },
      createElement(
        I18nextProvider,
        { i18n },
        createElement(
          MemoryRouter,
          null,
          createElement(
            LazyMotion,
            { features: domAnimation },
            createElement(KaffarahGap, { summary }),
            createElement(FastingProgressChips, {
              ...shared,
              fasts,
              setQadaInput: noop,
              setShowGuestDialog: noop,
              setShowManage: noop,
              user: null,
            } as unknown as Parameters<typeof FastingProgressChips>[0]),
            createElement(FastingTypeSheet, {
              ...shared,
              category: 'kaffarah',
              effectiveKind: 'general',
              qadaRemaining: 0,
              ruling: getDayRuling(new Date(2026, 11, 30)),
              setCategory: noop,
              setKind: noop,
              setShowTypeSheet: noop,
              setVowId: noop,
              showTypeSheet: true,
              vowId: null,
            } as unknown as Parameters<typeof FastingTypeSheet>[0]),
            createElement(FastingSettingsSheet, {
              ...shared,
              fasts,
              qadaInput: '',
              vowDays: '',
              vowTitle: '',
              showManage: true,
              addVow: {},
              updateProfile: {},
            } as unknown as FastingSettingsSheetProps)
          )
        )
      )
    )
  );
  return html;
}

/** The panel where a kaffarah is set up or changed. */
async function form(lang: 'en' | 'bn', targetDays: number, active: boolean, kaffarah = {}) {
  await i18n.changeLanguage(lang);
  const summary = summaryOf(targetDays, active);
  Object.assign(summary.profile.kaffarah, kaffarah);
  summary.kaffarah.runStart = '2026-12-20';
  return renderToStaticMarkup(
    createElement(
      I18nextProvider,
      { i18n },
      createElement(KaffarahForm, {
        summary,
        updateProfile: {},
        onClose: noop,
      } as unknown as Parameters<typeof KaffarahForm>[0])
    )
  );
}

/** The texts of the options that are chosen. */
const chosen = (html: string) =>
  [...html.matchAll(/aria-checked="true"[^>]*><span[^>]*>([^<]*)</g)].map((m) => m[1]);

const IN_A_ROW = {
  en: /consecutive|chain|1936|current run|kaffarah run/i,
  bn: /একটানা কাফ|একটানা দিন|একটানা:|ধারা ভে|১৯৩৬|1936/,
};

describe.each(['en', 'bn'] as const)('kaffarah wording (%s)', (lang) => {
  const words = { en, bn }[lang].fasting;

  it('3 days: says that scholars differ, never that they must be in a row', async () => {
    const html = await screen(lang, 3);
    expect(html).toContain(`>${words.kaffarahOathNote}<`);
    expect(html).toContain(words.kaffarahOathDiffer);
    expect(html.split(words.kaffarahOathGap)).toHaveLength(3); // on the page and in the settings
    expect(html).not.toMatch(IN_A_ROW[lang]);
    expect(html).toContain('quran.com/5/89');
  });

  it('60 days: keeps its texts and its source', async () => {
    const html = await screen(lang, 60);
    expect(html).toContain(words.kaffarahConsecutiveNote);
    expect(html).toContain(words.chainBrokenWarning);
    expect(html).toContain('sunnah.com/bukhari:1936');
    expect(html).not.toContain(`>${words.kaffarahOathNote}<`);
    expect(html).not.toContain(words.kaffarahOathDiffer);
  });

  it('before one is chosen, nothing says the days must be in a row', async () => {
    const html = await screen(lang, 60, false);
    expect(html).not.toContain(words.kaffarahConsecutiveNote);
  });

  it('the panel: before a choice nothing is chosen and it cannot be started', async () => {
    const html = await form(lang, 60, false);
    expect(chosen(html)).toEqual([]);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^<]*<\/button><\/div><\/div>$/);
    expect(html).not.toContain(words.kaffarahApart);
  });

  it('the panel, 3 days: the poor come first, then the choice, in a row by default', async () => {
    const html = await form(lang, 3, true);
    expect(chosen(html)).toEqual([words.kaffarah3Days, words.kaffarahInRow]);
    const order = [words.kaffarahAlternative, words.kaffarahHow, words.kaffarahFirstDay];
    const at = order.map((text) => html.indexOf(text));
    expect(at.every((i) => i > 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    // Suggested from the latest run, and said to be a suggestion.
    expect(html).toContain('value="2026-12-20"');
    expect(html).toContain(words.kaffarahFirstDaySuggested);
    expect(html).toContain('5:89/tafsirs/90');
  });

  it('the panel, 3 days apart: shows the choice and the date that were saved', async () => {
    const html = await form(lang, 3, true, { oathCount: 'apart', startDate: '2026-12-01' });
    expect(chosen(html)).toEqual([words.kaffarah3Days, words.kaffarahApart]);
    expect(html).toContain('value="2026-12-01"');
    expect(html).not.toContain(words.kaffarahFirstDaySuggested);
  });

  it('the panel, 60 days: no choice about a gap, and its own source', async () => {
    const html = await form(lang, 60, true);
    expect(chosen(html)).toEqual([words.kaffarah60Days]);
    expect(html).not.toContain(words.kaffarahApart);
    expect(html).toContain('sunnah.com/bukhari:1936');
  });
});
