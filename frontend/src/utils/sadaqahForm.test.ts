import { describe, it, expect } from 'vitest';
import {
  donationDateRange,
  isAmountValid,
  isDonationDateValid,
  isEmailValid,
  isPhoneValid,
  isTrxIdValid,
  needsEnglishLetters,
  normalizePhone,
  normalizeTrxId,
} from './sadaqahForm.js';

describe('sadaqah donate form', () => {
  it.each(['01712345678', '+8801712345678', '8801712345678', '+880 1712-345678', '০১৭১২৩৪৫৬৭৮'])(
    'reads %s as the same bKash number',
    (raw) => {
      expect(normalizePhone(raw)).toBe('01712345678');
      expect(isPhoneValid(raw)).toBe(true);
    }
  );

  it.each(['', '12345', '01212345678', '017123456789'])('refuses the phone number %j', (raw) =>
    expect(isPhoneValid(raw)).toBe(false)
  );

  it('drops the spaces a copied transaction ID brings, and refuses other signs', () => {
    expect(normalizeTrxId(' BKX7 H29QLM ')).toBe('BKX7H29QLM');
    expect(isTrxIdValid(' BKX7 H29QLM ')).toBe(true);
    expect(isTrxIdValid('BKX7-H29')).toBe(false);
    expect(isTrxIdValid('AB1')).toBe(false);
  });

  it('checks the amount and email as the server does', () => {
    expect(['10', '25000'].every(isAmountValid)).toBe(true);
    expect(['', ' ', '9', '25001', '10.5'].some(isAmountValid)).toBe(false);
    expect(isEmailValid(' a.b@example.com ')).toBe(true);
    expect(isEmailValid('a@b')).toBe(false);
  });

  it('asks for English letters only when a name has others', () => {
    expect(['', 'Abdullah', "Fāṭimah O'Neil 2"].some(needsEnglishLetters)).toBe(false);
    expect(['আব্দুল্লাহ', 'عبد الله', 'Father (আব্বা)'].every(needsEnglishLetters)).toBe(true);
  });

  it('today is the day on the device, also just after midnight in Dhaka', () => {
    // 02:00 in Dhaka (the test timezone) is still the day before in UTC.
    const now = new Date('2026-12-23T20:00:00Z');
    expect(donationDateRange(now)).toEqual({ min: '2025-12-25', max: '2026-12-24' });
    expect(isDonationDateValid('2026-12-24', now)).toBe(true);
    expect(isDonationDateValid('2026-12-25', now)).toBe(false);
    expect(isDonationDateValid('2025-12-24', now)).toBe(false);
    expect(isDonationDateValid('', now)).toBe(false);
  });
});
