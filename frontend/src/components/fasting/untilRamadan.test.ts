import { describe, expect, it } from 'vitest';
import { createInstance } from 'i18next';
import en from '../../locales/en/common.json';
import bn from '../../locales/bn/common.json';

// The last day before Ramadan reads "1 day", not "1 days" (v5.208.3).
async function reminder(lng: 'en' | 'bn', key: string, days: number) {
  const i18n = createInstance();
  await i18n.init({
    lng,
    resources: { en: { translation: en }, bn: { translation: bn } },
    interpolation: { escapeValue: false },
  });
  return i18n.t(key, {
    days: i18n.t('fasting.untilRamadan', { count: days }),
    count: 3,
    fastsWord: 'fasts',
  });
}

describe('days until Ramadan', () => {
  it.each(['fasting.ramadanQadaWarning', 'rayhanah.ramadanQadaWarning'])('%s', async (key) => {
    expect(await reminder('en', key, 1)).toMatch(/starts in (<b>)?1 day(<\/b>)?,/);
    expect(await reminder('en', key, 2)).toMatch(/starts in (<b>)?2 days(<\/b>)?,/);
    expect(await reminder('bn', key, 1)).toMatch(/শুরু হতে (<b>)?১ দিন(<\/b>)? বাকি/);
  });
});
