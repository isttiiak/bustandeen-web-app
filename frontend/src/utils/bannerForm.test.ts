import { describe, expect, it } from 'vitest';
import { EMPTY_BANNER, bannerErrors, bannerStatus, formOf, inputOf } from './bannerForm.js';

const at = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
const banner = (id: string, extra = {}) => ({
  _id: id,
  title: 'T',
  body: 'B',
  active: true,
  createdBy: 'a@b.test',
  createdAt: at(-5),
  ...extra,
});

describe('which banners are on the site', () => {
  it('follows the start, the end, the switch and the audience', () => {
    const live = banner('1');
    const all = [
      live,
      banner('2', { active: false }),
      banner('3', { startsAt: at(2) }),
      banner('4', { startsAt: at(-6), expiresAt: at(-1) }),
      banner('5', { country: 'BD' }),
      banner('6', { startsAt: at(-7) }),
    ];
    expect(all.map((a) => bannerStatus(a, all))).toEqual([
      'live',
      'over',
      'waiting',
      'over',
      'live',
      'over',
    ]);
  });
});

describe('the form', () => {
  const form = (extra = {}) => ({ ...EMPTY_BANNER, title: 'T', body: 'B', ...extra });
  const wrong = (extra: object, started = false) => Object.keys(bannerErrors(form(extra), started));

  it('says what to correct', () => {
    expect(wrong({})).toEqual([]);
    expect(wrong({ titleBn: 'ক' })).toEqual(['bodyBn']);
    expect(wrong({ bodyBn: 'ক' })).toEqual(['titleBn']);
    expect(wrong({ starts: '2020-01-01T10:00' })).toEqual(['starts']);
    expect(wrong({ starts: '2020-01-01T10:00' }, true)).toEqual([]);
    expect(wrong({ ends: '2020-01-01T10:00' })).toEqual(['ends']);
    expect(wrong({ starts: '2099-01-02T10:00', ends: '2099-01-01T10:00' })).toEqual(['ends']);
    for (const link of ['http://a.test', 'javascript:x', '//a.test', 'a', '/a b', 'https://'])
      expect([link, wrong({ link })]).toEqual([link, ['link']]);
    for (const link of ['/', '/calendar?x=1', 'https://a.test/b'])
      expect([link, wrong({ link })]).toEqual([link, []]);
  });

  it('sends nothing for what was left empty, and reads back what was saved', () => {
    expect(inputOf(form())).toEqual({
      title: 'T',
      body: 'B',
      titleBn: null,
      bodyBn: null,
      link: null,
      startsAt: null,
      expiresAt: null,
    });
    const starts = '2099-01-01T10:00';
    const saved = inputOf(form({ starts, link: ' /calendar ' }));
    expect(formOf(banner('1', saved))).toEqual(form({ starts, link: '/calendar' }));
  });
});
