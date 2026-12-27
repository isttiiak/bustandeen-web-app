import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

const ui = vi.hoisted(() => {
  const place = JSON.stringify({ latitude: 23.8103, longitude: 90.4125, name: 'Dhaka' });
  globalThis.localStorage = {
    getItem: (k: string) => (k === 'bustandeen_location' ? place : null),
    setItem: () => undefined,
    removeItem: () => undefined,
  } as unknown as Storage;
  return { discreetMode: false, salatCalendarFlowers: false };
});
vi.mock('../store/useUiStore.js', () => ({
  useUiStore: (pick: (s: typeof ui) => unknown) => pick(ui),
}));
const cycle = vi.hoisted(() => ({ data: undefined as unknown }));
vi.mock('./useCycle.js', () => ({ useCycleSummary: () => cycle }));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback ?? key,
    i18n: { language: 'en' },
  }),
}));

const { default: ExcusedPrayerRow } = await import('../components/salat/ExcusedPrayerRow.js');
const { default: ExcusedCard } = await import('../components/ExcusedCard.js');
const { salatToday } = await import('../utils/salatDay.js');
const { excusedShownAs, useCalendarFlowers } = await import('./useDiscreet.js');
const card = () =>
  renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(ExcusedCard, { feature: 'salat' }))
  );
const row = () =>
  renderToStaticMarkup(
    createElement(ExcusedPrayerRow, { id: 'fajr', name: 'Fajr', date: '2026-03-04' })
  );

describe('an excused prayer on a shared phone', () => {
  it('shows the flower by default', () => {
    ui.discreetMode = false;
    expect(row()).toContain('brand-pink');
  });

  it('is an ordinary done prayer in discreet mode', () => {
    ui.discreetMode = true;
    const html = row();
    expect(html).not.toMatch(/brand-pink|rayhanah|excus/i);
    expect(html).toContain('Done');
  });

  it('keeps the rest card of a running period plain too', () => {
    ui.discreetMode = false;
    expect(card()).toContain('/cycle');
    ui.discreetMode = true;
    const html = card();
    expect(html).not.toMatch(/brand-pink|\/cycle|muslim:335|excusedCard.heading/);
    expect(html).toContain('excusedCard.nothingLogged');
  });
});

describe('the rest card past the longest days of her school', () => {
  const QUESTION = 'home.rayhanahLastDay';
  const running = (startDate: string, lastExcusedDay: string | null = null) => ({
    madhab: 'majority',
    active: { type: 'hayd', startDate, lastExcusedDay },
    logs: [{ _id: '1', type: 'hayd', startDate, endDate: null, lastExcusedDay }],
  });

  it('asks for her last excused day until she has chosen', () => {
    ui.discreetMode = false;
    cycle.data = running('2026-01-01');
    expect(card()).toContain(QUESTION);
    cycle.data = running('2026-01-01', '2026-01-10');
    expect(card()).not.toContain(QUESTION);
    cycle.data = running(salatToday());
    expect(card()).not.toContain(QUESTION);
  });

  it('never asks on a shared phone', () => {
    ui.discreetMode = true;
    cycle.data = running('2026-01-01');
    expect(card()).not.toContain(QUESTION);
    ui.discreetMode = false;
    cycle.data = undefined;
  });
});

describe('how an excused prayer is drawn', () => {
  const NOON = new Date('2026-10-15T14:00:00+06:00');
  const TODAY = '2026-10-15';

  it('names it when the mode is off', () => {
    expect(excusedShownAs('isha', TODAY, false, NOON)).toBe('excused');
  });

  it('is done today only once its time has begun, and all five on a past day', () => {
    const shown = (d: string) =>
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((p) => excusedShownAs(p, d, true, NOON));
    expect(shown(TODAY)).toEqual(['completed', 'completed', 'pending', 'pending', 'pending']);
    expect(shown('2026-10-14')).toEqual(Array(5).fill('completed'));
  });

  it('keeps the calendar flowers off unless she asked, and always in discreet mode', () => {
    const flowers = () => {
      let on = false;
      const Probe = () => ((on = useCalendarFlowers()), null);
      renderToStaticMarkup(createElement(Probe));
      return on;
    };
    Object.assign(ui, { discreetMode: false, salatCalendarFlowers: false });
    expect(flowers()).toBe(false);
    ui.salatCalendarFlowers = true;
    expect(flowers()).toBe(true);
    ui.discreetMode = true;
    expect(flowers()).toBe(false);
  });
});
