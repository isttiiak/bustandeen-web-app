import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bannerFor, bannerText, isSitePath, readBannerState, writeBannerState } from './banners.js';

const banner = (id: string, country: string | null = null) => ({
  id,
  title: id,
  body: id,
  country,
});

describe('which banner a visitor sees', () => {
  it('is the last started one that is for them', () => {
    const list = [banner('uk', 'GB'), banner('all'), banner('bd', 'BD')];
    expect(bannerFor(list, 'GB')?.id).toBe('uk');
    expect(bannerFor(list, 'BD')?.id).toBe('all');
    expect(bannerFor(list, null)?.id).toBe('all');
    expect(bannerFor([banner('uk', 'GB')], null)).toBeNull();
    expect(bannerFor([], 'BD')).toBeNull();
  });

  it('is in Bangla for a Bangla reader, when there is Bangla', () => {
    const both = { ...banner('a'), titleBn: 'শিরোনাম', bodyBn: 'লেখা' };
    expect(bannerText(both, 'bn')).toEqual({ title: 'শিরোনাম', body: 'লেখা' });
    expect(bannerText(both, 'en')).toEqual({ title: 'a', body: 'a' });
    expect(bannerText(banner('a'), 'bn')).toEqual({ title: 'a', body: 'a' });
  });

  it('knows a page of the site from another address', () => {
    expect(['/calendar', '//evil.test', 'https://a.test'].map(isSitePath)).toEqual([
      true,
      false,
      false,
    ]);
  });
});

describe('what the visitor did with it', () => {
  let stored: Record<string, string>;
  beforeEach(() => {
    stored = {};
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => stored[k] ?? null,
      setItem: (k: string, v: string) => (stored[k] = v),
    });
  });
  const closed = (id: string) => ({ id, count: 0, hiddenUntil: 0, permanent: true });

  it('is remembered for each banner', () => {
    writeBannerState(closed('a'));
    writeBannerState(closed('b'));
    expect(readBannerState('a').permanent).toBe(true);
    expect(readBannerState('b').permanent).toBe(true);
    expect(readBannerState('c')).toEqual({ id: 'c', count: 0, hiddenUntil: 0, permanent: false });
  });

  it('keeps what was stored before there was a list', () => {
    stored['bustandeen_announcement_state'] = JSON.stringify(closed('old'));
    expect(readBannerState('old').permanent).toBe(true);
    writeBannerState(closed('new'));
    expect(readBannerState('old').permanent).toBe(true);
  });

  it('forgets the oldest, and survives broken storage', () => {
    for (let i = 0; i < 12; i++) writeBannerState(closed(`b${i}`));
    expect(readBannerState('b0').permanent).toBe(false);
    expect(readBannerState('b11').permanent).toBe(true);
    for (const broken of ['{', 'null', '3', '[null]']) {
      stored['bustandeen_announcement_state'] = broken;
      expect(readBannerState('b11').permanent).toBe(false);
    }
  });
});
