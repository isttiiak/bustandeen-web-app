// Checks for the public donate form. The limits mirror the server's
// submitDonationSchema (backend/src/validation/sadaqah.schemas.ts), so a donor
// sees what to fix next to the field instead of a refusal after submitting.
import { deviceYmd, ymdNoon } from '@bustandeen/core';

export const AMOUNT_MIN = 10;
export const AMOUNT_MAX = 25_000;
export const NAME_MAX = 100;

const latinDigits = (s: string): string =>
  s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));

/** "+880 1712-345678" and "০১৭১২৩৪৫৬৭৮" both become "01712345678". */
export const normalizePhone = (raw: string): string =>
  latinDigits(raw)
    .replace(/[\s()-]/g, '')
    .replace(/^(\+?88)(?=01)/, '')
    .replace(/^\+?880(?=1)/, '0');

export const isPhoneValid = (raw: string): boolean => /^01[3-9]\d{8}$/.test(normalizePhone(raw));

/** A copied ID often brings spaces with it. */
export const normalizeTrxId = (raw: string): string => raw.replace(/\s+/g, '');

export const isTrxIdValid = (raw: string): boolean =>
  /^[A-Za-z0-9]{4,50}$/.test(normalizeTrxId(raw));

export const isEmailValid = (raw: string): boolean =>
  raw.trim().length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());

export const isAmountValid = (raw: string): boolean => {
  const n = Number(raw);
  return raw.trim() !== '' && Number.isInteger(n) && n >= AMOUNT_MIN && n <= AMOUNT_MAX;
};

/** The receipt is in English, so a name in another script cannot be printed on it. */
export const needsEnglishLetters = (name: string): boolean =>
  /[^\P{L}\p{Script=Latin}]/u.test(name);

/** The dates a donation can have: the past year up to today, on this device's calendar. */
export const donationDateRange = (now: Date = new Date()): { min: string; max: string } => {
  const max = deviceYmd(now);
  const first = ymdNoon(max);
  // One day inside the server's 365, so the first day offered is never refused.
  first.setDate(first.getDate() - 364);
  return { min: deviceYmd(first), max };
};

export const isDonationDateValid = (day: string, now: Date = new Date()): boolean => {
  const { min, max } = donationDateRange(now);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= min && day <= max;
};
