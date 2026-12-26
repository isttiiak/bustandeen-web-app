import { describe, expect, it } from 'vitest';
import { practiceData } from './practiceData.js';
import { practiceAreaOf, practiceLink } from './practiceMode.js';
import { createPracticeServer } from './practiceServer.js';

const get = (path: string, params = {}) => ({ method: 'get', path: `/api/admin/${path}`, params });

describe('practice mode', () => {
  it('is told by the address alone', () => {
    expect(practiceAreaOf(practiceLink('sadaqah'))).toBe('sadaqah');
    expect(practiceAreaOf('/admin/practice/general')).toBe('general');
    for (const path of ['/admin', '/admin/practice', '/admin/practice/servant/admin', '/x'])
      expect(practiceAreaOf(path)).toBeNull();
  });

  it('takes a donation off the queue, once', () => {
    const ask = createPracticeServer('sadaqah');
    const count = () => (ask(get('stats/queue'))[1] as { counts: object }).counts;
    expect(count()).toEqual({ sadaqah: 3 });
    const id = practiceData().donations[0]!._id;
    const verify = { method: 'patch', path: `/api/admin/sadaqah/${id}/verify`, body: {} };
    const total = () => ask({ method: 'get', path: '/api/sadaqah/stats' })[1];
    expect(total()).toMatchObject({ totalVerifiedAmount: 500 });
    expect(ask(verify)[0]).toBe(200);
    expect(total()).toMatchObject({ totalVerifiedAmount: 2000 });
    expect(count()).toEqual({ sadaqah: 2 });
    expect(ask(verify)[0]).toBe(409);
    // Every tab starts fresh.
    expect(createPracticeServer('sadaqah')(verify)[0]).toBe(200);
  });

  it('knows only its own area, and refuses what only the Servant can do', () => {
    const ask = createPracticeServer('general');
    expect(ask(get('feedback', { status: 'open' }))[0]).toBe(200);
    for (const path of ['sadaqah/pending', 'users', 'accounts', 'audit-log', 'ops/health'])
      expect([path, ask(get(path))[0]]).toEqual([path, 409]);
    const id = practiceData().messages[0]!._id;
    expect(ask({ method: 'delete', path: `/api/admin/feedback/${id}` })[0]).toBe(409);
  });

  it('never says that a test email was sent', () => {
    const test = { method: 'post', path: '/api/admin/email-preview/test', body: { body: 'x' } };
    expect(createPracticeServer('general')(test)[0]).toBe(409);
  });

  it('takes every Arabic text with its source from the library of the app', () => {
    const [first, , third] = practiceData().requests;
    for (const r of [first, third]) {
      expect(r?.arabic).toBeTruthy();
      expect(r?.sourceUrl).toMatch(/^https:\/\/sunnah\.com\//);
    }
  });

  it('uses addresses that can belong to nobody', () => {
    const addresses = JSON.stringify(practiceData()).match(/[\w.]+@[\w.]+/g) ?? [];
    expect(addresses.length).toBeGreaterThan(5);
    for (const a of addresses) expect(a).toMatch(/@practice\.example$/);
  });
});
