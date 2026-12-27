import { beforeEach, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const map = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  } as unknown as Storage;
  return map;
});
const { markPrefsPulled, prefsPulled, PREFS_UID_KEY, subscribePrefsPulled } =
  await import('./prefsPulled.js');

beforeEach(() => m.clear());

it('is known only after this account has read its settings here', () => {
  expect(prefsPulled()).toBe(false);
  m.set(PREFS_UID_KEY, 'a');
  expect(prefsPulled()).toBe(false);
  const told = vi.fn();
  const stop = subscribePrefsPulled(told);
  markPrefsPulled();
  expect(prefsPulled()).toBe(true);
  expect(told).toHaveBeenCalledOnce();
  stop();
  m.set(PREFS_UID_KEY, 'b'); // another account on this browser
  expect(prefsPulled()).toBe(false);
});
