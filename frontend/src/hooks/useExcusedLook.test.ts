import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

const ui = vi.hoisted(() => ({ discreetMode: false }));
vi.mock('../store/useUiStore.js', () => ({
  useUiStore: (pick: (s: typeof ui) => unknown) => pick(ui),
}));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback ?? key,
    i18n: { language: 'en' },
  }),
}));

const { default: ExcusedPrayerRow } = await import('../components/salat/ExcusedPrayerRow.js');
const { default: ExcusedCard } = await import('../components/ExcusedCard.js');
const card = () =>
  renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(ExcusedCard, { feature: 'salat' }))
  );
const row = () =>
  renderToStaticMarkup(createElement(ExcusedPrayerRow, { id: 'fajr', name: 'Fajr' }));

describe('an excused prayer on a shared phone', () => {
  it('shows the flower by default', () => {
    ui.discreetMode = false;
    expect(row()).toContain('brand-pink');
  });

  it('neither names nor colours a period in discreet mode', () => {
    ui.discreetMode = true;
    const html = row();
    expect(html).not.toContain('brand-pink');
    expect(html).not.toContain('Rayhanah');
    expect(html).toContain('Excused: nothing to log.');
  });

  it('keeps the rest card of a running period plain too', () => {
    ui.discreetMode = false;
    expect(card()).toContain('/cycle');
    ui.discreetMode = true;
    const html = card();
    expect(html).not.toMatch(/brand-pink|\/cycle|muslim:335/);
    expect(html).toContain('excusedCard.heading');
  });
});
