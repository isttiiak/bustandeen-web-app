import { afterEach, describe, expect, it } from 'vitest';
import { configureCore, coreEnv, resetCoreForTests, type CoreEnv } from '../src/env.js';

const env = (): CoreEnv => {
  const data = new Map<string, string>();
  return {
    kv: {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    },
    t: (_key, defaultValue) => defaultValue,
    language: () => 'bn',
    now: () => new Date('2026-12-01T00:00:00Z'),
    loadZoneLookup: () => Promise.resolve(() => 'Asia/Dhaka'),
  };
};

describe('core environment', () => {
  afterEach(resetCoreForTests);

  it('throws until the host has configured it, never falling back to a default', () => {
    expect(() => coreEnv()).toThrow(/before configureCore/);
  });

  it('gives exactly what the host bound', async () => {
    const host = env();
    configureCore(host);
    expect(coreEnv()).toBe(host);
    coreEnv().kv.setItem('bustandeen_location', 'x');
    expect(host.kv.getItem('bustandeen_location')).toBe('x');
    expect(coreEnv().language()).toBe('bn');
    expect((await coreEnv().loadZoneLookup())(23.81, 90.41)).toBe('Asia/Dhaka');
  });

  it('uses the latest host', () => {
    configureCore(env());
    const second = env();
    configureCore(second);
    expect(coreEnv()).toBe(second);
  });
});
