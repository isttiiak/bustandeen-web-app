import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { createInstance } from 'i18next';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../locales/en/common.json';
import type { Birthday } from '../utils/birthday.js';

// Which part of the page shows at which age, and when Home shows its card.

const state = vi.hoisted(() => ({
  birthday: null as Birthday | null,
  reminder: true,
}));
vi.hoisted(() => {
  const none = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
  globalThis.localStorage = none as unknown as Storage;
  globalThis.sessionStorage = none as unknown as Storage;
});
vi.mock('../hooks/useBirthday.js', () => ({
  useBirthday: () => ({ birthday: state.birthday, isLoading: false }),
}));
vi.mock('../store/useAuthStore.js', () => ({
  useAuthStore: (select: (s: unknown) => unknown) => select({ user: { uid: 'u1' } }),
}));
vi.mock('../store/useUiStore.js', () => ({
  useUiStore: (select: (s: unknown) => unknown) =>
    select({ birthdayReminder: state.reminder, setBirthdayReminder: () => undefined }),
}));
vi.mock('../components/AnimatedBackground.js', () => ({
  default: ({ children }: { children: unknown }) => children,
}));
vi.mock('../components/Seo.js', () => ({ default: () => null }));

import BirthdayReflection from './BirthdayReflection.js';
import { HomeBirthdayCard } from '../components/home/HomeBirthdayCard.js';

const i18n = createInstance();
beforeAll(() =>
  i18n.use(initReactI18next).init({
    lng: 'en',
    resources: { en: { translation: en } },
    interpolation: { escapeValue: false },
  })
);
const day = (over: Partial<Birthday> = {}): Birthday => ({
  date: '2026-12-25',
  age: 28,
  isToday: true,
  stage: 'young',
  ...over,
});
beforeEach(() => {
  state.birthday = day();
  state.reminder = true;
});
const render = (el: typeof BirthdayReflection | typeof HomeBirthdayCard) =>
  renderToString(
    createElement(I18nextProvider, { i18n }, createElement(MemoryRouter, null, createElement(el)))
  );

describe('Birthday page', () => {
  const TITLES = {
    young: en.birthday.young.title,
    forty: en.birthday.forty.title,
    later: en.birthday.later.title,
  };
  it.each([
    ['young', 28],
    ['forty', 40],
    ['later', 55],
  ] as const)('shows only the %s part at %i', (stage, age) => {
    state.birthday = day({ stage, age });
    const html = render(BirthdayReflection);
    for (const [key, title] of Object.entries(TITLES))
      expect(html.includes(title), key).toBe(key === stage);
    expect(html).toContain(`Friday, 25 December. You are ${age} today.`);
    expect(html.match(/rounded-arch/g)).toHaveLength(1);
  });

  it('puts the sub text on the sadaqah link', () => {
    expect(render(BirthdayReflection)).toContain(en.birthday.sadaqahSub);
  });

  it('opens after the day too, and says so', () => {
    state.birthday = day({ isToday: false });
    expect(render(BirthdayReflection)).toContain('You turned 28.');
  });

  it('sends someone without a birth date to Profile', () => {
    state.birthday = null;
    const html = render(BirthdayReflection);
    expect(html).toContain(en.birthday.none.title);
    expect(html).toContain('href="/profile"');
  });
});

describe('Home card', () => {
  it('shows on the day, with its own way to turn it off', () => {
    const html = render(HomeBirthdayCard);
    expect(html).toContain('href="/birthday"');
    expect(html).toContain(en.birthday.off);
  });

  it.each([
    ['on any other day', () => (state.birthday = day({ isToday: false }))],
    ['without a birth date', () => (state.birthday = null)],
    ['when it is turned off', () => (state.reminder = false)],
  ])('is not there %s', (_when, set) => {
    set();
    expect(render(HomeBirthdayCard)).toBe('');
  });
});
