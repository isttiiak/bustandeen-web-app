import { describe, expect, it, vi } from 'vitest';

const get = vi.fn();
vi.mock('../lib/api.js', () => ({ default: { get } }));

const { fetchBanners } = await import('./useAnnouncement.js');
const { getDemoResponse } = await import('../utils/demoData.js');

describe('fetchBanners', () => {
  it('returns a list (never undefined) when the reply has none', async () => {
    get.mockResolvedValueOnce({ data: { ok: true } });
    await expect(fetchBanners()).resolves.toEqual([]);
  });

  it('returns the banners when there are some', async () => {
    const a = { id: 'a1', title: 'T', body: 'B' };
    get.mockResolvedValueOnce({ data: { ok: true, announcements: [a] } });
    await expect(fetchBanners()).resolves.toEqual([a]);
  });

  it('demo mode answers the endpoint with an explicit empty list', () => {
    expect(getDemoResponse('/api/announcements/active', 'get')).toEqual({
      ok: true,
      announcements: [],
    });
  });
});
