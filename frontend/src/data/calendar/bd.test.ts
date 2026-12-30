import { describe, expect, it } from 'vitest';
import { BD_HOLIDAY_YEARS, BD_NATIONAL_DAYS } from './bd.js';

const validDate = (ymd: string) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === ymd;
};
const texts = (o: object) => Object.values(o).filter((v): v is string => typeof v === 'string');

describe('Bangladesh calendar data', () => {
  it('every holiday year has sources and real dates in that year, in order', () => {
    for (const y of BD_HOLIDAY_YEARS) {
      expect(y.sources.length).toBeGreaterThan(0);
      for (const s of y.sources) expect(s.url).toMatch(/^https:\/\//);
      let prev = '';
      for (const h of y.holidays) {
        expect(validDate(h.date), h.date).toBe(true);
        expect(h.date.startsWith(`${y.year}-`)).toBe(true);
        expect(h.date >= prev, h.date).toBe(true);
        expect(['general', 'executive']).toContain(h.kind);
        prev = h.date;
      }
    }
  });

  it('2027 is the notification of 5 Nov 2026, day by day', () => {
    const list = BD_HOLIDAY_YEARS.find((y) => y.year === 2027)!.holidays;
    const dates = (kind: string) =>
      list.filter((h) => h.kind === kind).map((h) => `${h.date.slice(5)}${h.moon ? '*' : ''}`);
    // Part ka: 15 general holidays, less 13 Apr (three hill districts only). * = on the moon.
    expect(dates('general')).toEqual(
      (
        '02-21 03-05 03-10* 03-26 05-01 05-17* 05-20* 08-05 08-15* 08-25 10-10 11-07 ' +
        '12-16 12-25'
      ).split(' ')
    );
    // Part kha: 14 days by executive order.
    expect(dates('executive')).toEqual(
      (
        '01-24* 03-07* 03-08* 03-09* 03-11* 03-12* 04-14 05-15* 05-16* 05-18* 05-19* 05-20* ' +
        '06-16* 10-09'
      ).split(' ')
    );
  });

  it('names in English and in Bangla script, no em dash', () => {
    const all = [...BD_HOLIDAY_YEARS.flatMap((y) => y.holidays), ...BD_NATIONAL_DAYS];
    for (const item of all) {
      expect(item.en.length).toBeGreaterThan(2);
      expect(item.bn).toMatch(/[ঀ-৿]/);
      if (item.shortBn) expect(item.shortBn).toMatch(/[ঀ-৿]/);
      for (const t of texts(item)) expect(t).not.toContain('—');
    }
  });

  it('national days are valid month-days and not also holidays', () => {
    for (const nd of BD_NATIONAL_DAYS) {
      expect(nd.monthDay).toMatch(/^\d{2}-\d{2}$/);
      expect(validDate(`2028-${nd.monthDay}`)).toBe(true);
      for (const y of BD_HOLIDAY_YEARS) {
        expect(y.holidays.some((h) => h.date.endsWith(nd.monthDay))).toBe(false);
      }
    }
  });
});
