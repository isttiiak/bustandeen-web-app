import { jest } from '@jest/globals';
import { inBackground } from '../src/utils/background.js';

const CONTEXT = Symbol.for('@vercel/request-context');
let logged;
beforeEach(() => {
  logged = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  delete globalThis[CONTEXT];
  delete process.env.VERCEL;
  jest.restoreAllMocks();
});

test('Vercel is asked to wait for the work, and a failure is only logged', async () => {
  const waitUntil = jest.fn();
  globalThis[CONTEXT] = { get: () => ({ waitUntil }) };
  inBackground('Sending', Promise.reject(new Error('no mail')));
  expect(waitUntil).toHaveBeenCalledTimes(1);
  await expect(waitUntil.mock.calls[0][0]).resolves.toBeUndefined();
  expect(logged).toHaveBeenCalledWith('Sending stopped:', expect.any(Error));
});

test('elsewhere it simply goes on; on Vercel a missing waitUntil is logged', () => {
  inBackground('Sending', Promise.resolve());
  expect(logged).not.toHaveBeenCalled();
  process.env.VERCEL = '1';
  inBackground('Sending', Promise.resolve());
  expect(logged).toHaveBeenCalledWith('Sending: waitUntil is missing');
});
