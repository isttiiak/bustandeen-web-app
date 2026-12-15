import { readFileSync } from 'node:fs';
import { haramFast } from '../src/utils/fastingDay.js';

// The server's copy of core's ḥarām-day rule (P7-02) must give core's answer for every Hijri day. Core's golden
// vectors (packages/core/fixtures/fasting.json, recorded from the website) list the ḥarām id of every Hijri month
// and day on every weekday.
const fixture = JSON.parse(
  readFileSync(new URL('../../packages/core/fixtures/fasting.json', import.meta.url), 'utf8')
);

describe('haramFast (server copy of core)', () => {
  test("gives core's ḥarām id for every recorded Hijri day", () => {
    let checked = 0;
    for (const [month, day, , level, haram] of fixture.day) {
      if (month === null) continue;
      checked += 1;
      expect([`${month}/${day}`, haramFast({ month, day })]).toEqual([`${month}/${day}`, haram]);
      expect(haramFast({ month, day }) !== null).toBe(level === 'haram');
    }
    expect(checked).toBe(360 * 7);
  });
});
