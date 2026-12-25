import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../locales/en/common.json';
import bn from '../locales/bn/common.json';
import { BIRTHDAY_ARABIC } from '../data/birthday.js';
import { calcFullAge } from '../components/profile/profileParts.js';
import {
  forgetBirthdayNotes,
  latestBirthday,
  lifeStage,
  readBirthdayNotes,
  saveBirthdayNotes,
} from './birthday.js';

describe('the latest birthday', () => {
  it('is today only on the day itself', () => {
    const born = '1998-12-25';
    expect(latestBirthday(born, '2026-12-25')).toEqual({
      date: '2026-12-25',
      age: 28,
      isToday: true,
      stage: 'young',
    });
    expect(latestBirthday(born, '2026-12-24')).toMatchObject({
      date: '2025-12-25',
      isToday: false,
    });
    expect(latestBirthday(born, '2026-12-26')).toMatchObject({
      date: '2026-12-25',
      isToday: false,
    });
    expect(latestBirthday(born, '2027-01-01')).toMatchObject({ date: '2026-12-25', age: 28 });
  });

  it('reads the date the server sends, with its time', () => {
    expect(latestBirthday('1998-12-25T00:00:00.000Z', '2026-12-25')?.isToday).toBe(true);
  });

  it('comes on 1 March for 29 February in a common year', () => {
    const born = '2000-02-29';
    expect(latestBirthday(born, '2026-02-28')).toMatchObject({ date: '2025-03-01', age: 25 });
    expect(latestBirthday(born, '2026-03-01')).toMatchObject({ isToday: true, age: 26 });
    expect(latestBirthday(born, '2028-02-29')).toMatchObject({ isToday: true, age: 28 });
    expect(latestBirthday(born, '2028-03-01')).toMatchObject({
      date: '2028-02-29',
      isToday: false,
    });
  });

  it('is nothing without a usable date, for the future, or on the day of birth', () => {
    for (const born of [undefined, null, '', 'soon', '2027-01-01', '1800-12-25', '2026-12-25'])
      expect(latestBirthday(born, '2026-12-25'), String(born)).toBeNull();
  });
});

describe('the stage of life', () => {
  it('changes at forty and again after it', () => {
    expect([1, 28, 39].map(lifeStage)).toEqual(['young', 'young', 'young']);
    expect(lifeStage(40)).toBe('forty');
    expect([41, 55, 90].map(lifeStage)).toEqual(['later', 'later', 'later']);
  });
});

describe('the age in Profile', () => {
  it('turns on the birth date itself, also west of London', () => {
    const zone = process.env.TZ;
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      process.env.TZ = 'America/New_York';
      vi.setSystemTime(new Date('2026-12-24T12:00:00-05:00'));
      expect(calcFullAge('1998-12-25')?.years).toBe(27);
      vi.setSystemTime(new Date('2026-12-25T12:00:00-05:00'));
      expect(calcFullAge('1998-12-25')).toEqual({ years: 28, months: 0 });
    } finally {
      process.env.TZ = zone;
      vi.useRealTimers();
    }
  });
});

describe('the Arabic', () => {
  it.each(Object.entries(BIRTHDAY_ARABIC))('%s is part of its ayah, letter for letter', (_k, e) => {
    const file = new URL(`../../public/quran/uthmani/${e.surah}.json`, import.meta.url);
    const surah = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
    const ayat = Object.values(surah).find(Array.isArray) as unknown[];
    expect(JSON.stringify(ayat[e.ayah - 1])).toContain(e.text);
  });
});

describe('the wording', () => {
  const words = (node: unknown): string[] =>
    typeof node === 'string' ? [node] : Object.values(node as object).flatMap(words);

  it('has no greeting, party, em dash or emoji, in either language', () => {
    for (const s of [...words(en.birthday), ...words(bn.birthday)])
      expect(s).not.toMatch(/happy birthday|শুভ জন্মদিন|—|\p{Extended_Pictographic}/iu);
  });

  it('says that the sadaqah is not for the birthday', () => {
    expect(en.birthday.sadaqahSub).toMatch(/^Not a birthday charity/);
    expect(bn.birthday.sadaqahSub).toMatch(/^জন্মদিনের জন্য নয়/);
  });
});

describe('the two private lines', () => {
  const mem = new Map<string, string>();
  beforeEach(() => {
    mem.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    });
  });

  it('are kept per account, and leave nothing behind when emptied or forgotten', () => {
    expect(saveBirthdayNotes('a', { thanks: ' family ', intention: '' })).toBe(true);
    expect(readBirthdayNotes('a')).toEqual({ thanks: 'family', intention: '' });
    expect(readBirthdayNotes('b')).toEqual({ thanks: '', intention: '' });
    saveBirthdayNotes('a', { thanks: ' ', intention: '' });
    expect(mem.size).toBe(0);
    saveBirthdayNotes('a', { thanks: 'x', intention: 'y' });
    forgetBirthdayNotes('a');
    expect(mem.size).toBe(0);
  });

  it('survive damaged storage, and say so when nothing could be saved', () => {
    mem.set('bustandeen_birthday_notes:a', '{oops');
    expect(readBirthdayNotes('a')).toEqual({ thanks: '', intention: '' });
    mem.set('bustandeen_birthday_notes:a', 'null');
    expect(readBirthdayNotes('a')).toEqual({ thanks: '', intention: '' });
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('full');
      },
    });
    expect(saveBirthdayNotes('a', { thanks: 'x', intention: '' })).toBe(false);
  });

  it('are never synced: only the on/off choice is, on both sides', () => {
    const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
    for (const p of ['./prefsSync.ts', '../../../backend/src/services/userPrefs.service.ts']) {
      expect(read(p)).toContain("'bustandeen_birthday_reminder'");
      expect(read(p)).not.toContain('birthday_notes');
    }
  });
});
