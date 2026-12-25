import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';

// WEB-06: the native app's update check. No database is started here on purpose: the route
// must answer without one. VERCEL=1 before the app loads turns the real rate limits on.
let app;
let APP_CONFIG;

beforeAll(async () => {
  process.env.VERCEL = '1';
  ({ default: app } = await import('../src/app.js'));
  ({ APP_CONFIG } = await import('../src/config/appConfig.js'));
});
afterAll(() => {
  delete process.env.VERCEL;
});

const get = () => request(app).get('/api/app/config');

describe('GET /api/app/config', () => {
  test('answers without sign-in or a database, in exactly the shape the app reads', async () => {
    expect(mongoose.connection.readyState).toBe(0);
    const res = await get();
    expect(res.status).toBe(200);
    // Installed apps depend on these names and types: add to this list, never change it.
    expect(res.body).toEqual({
      ok: true,
      android: {
        minBuild: expect.any(Number),
        latestBuild: expect.any(Number),
        latestVersion: expect.stringMatching(/^\d+\.\d+\.\d+/),
        maintenance: expect.any(Boolean),
        message: { en: expect.any(String), bn: expect.any(String) },
        storeUrl: expect.any(String),
      },
    });
  });

  test('is cached for 5 minutes and sets no cookie', async () => {
    const res = await get();
    expect(res.headers['cache-control']).toBe('public, max-age=300, s-maxage=300');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  test('phones that share one address are not stopped by the general limit', async () => {
    const hits = jest.spyOn(mongoose.Model, 'create').mockResolvedValue({});
    const statuses = new Set();
    for (let i = 0; i < 510; i += 1) statuses.add((await get()).status);
    expect([...statuses]).toEqual([200]);
    // They used none of that address's general allowance (500), and other routes still have it.
    const other = await request(app).get('/api/health');
    expect(other.status).toBe(200);
    expect(other.headers['ratelimit-remaining']).toBe('499');
    expect(hits).not.toHaveBeenCalled();
    hits.mockRestore();
  });

  test('only GET /config exists there', async () => {
    expect((await request(app).post('/api/app/config').send({})).status).toBe(404);
    expect((await request(app).get('/api/app')).status).toBe(404);
  });
});

describe('the values', () => {
  test('builds are whole numbers and minBuild is never above latestBuild', () => {
    for (const p of Object.values(APP_CONFIG)) {
      expect(Number.isInteger(p.minBuild)).toBe(true);
      expect(Number.isInteger(p.latestBuild)).toBe(true);
      expect(p.minBuild).toBeGreaterThanOrEqual(1);
      expect(p.minBuild).toBeLessThanOrEqual(p.latestBuild);
    }
  });

  test('the store address is our own app', () => {
    expect(APP_CONFIG.android.storeUrl).toBe(
      'https://play.google.com/store/apps/details?id=com.bustandeen.app'
    );
  });

  test('maintenance never starts without a message in both languages', () => {
    for (const p of Object.values(APP_CONFIG)) {
      if (!p.maintenance) continue;
      expect(p.message.en.trim()).not.toBe('');
      expect(p.message.bn.trim()).not.toBe('');
    }
  });
});
