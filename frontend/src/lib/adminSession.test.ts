import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { QueryClient } from '@tanstack/react-query';
import type { User } from 'firebase/auth';

// Admin audit 2026-12-24, PR 1 (B1, B2, B10, B13).

const { auth, signOut, get } = vi.hoisted(() => {
  const m = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, String(v)),
      removeItem: (k: string) => void m.delete(k),
    },
  });
  const auth: { currentUser: unknown } = { currentUser: null };
  return { auth, signOut: vi.fn(async () => void (auth.currentUser = null)), get: vi.fn() };
});
vi.mock('firebase/auth', () => ({ signOut }));
vi.mock('../adminFirebase.js', () => ({ adminAuth: auth }));
vi.mock('./api.js', () => ({ API_BASE: '' }));
vi.mock('axios', async (original) => {
  const real = await original<typeof import('axios')>();
  return { ...real, default: { ...real.default, isAxiosError: real.isAxiosError, get } };
});

const { confirmAdminSession } = await import('./adminSession.js');
const { forgetAdminOnSignOut } = await import('./adminForget.js');
const { useAdminStore } = await import('../store/useAdminStore.js');
const { useAdminReauthStore } = await import('../store/useAdminReauthStore.js');
const { adminAuthProblem } = await import('../utils/adminAuthProblem.js');

const user = (uid = 'u1', getIdToken = async () => 'token') =>
  ({ uid, getIdToken }) as unknown as User;
const signedIn = (u = user()) => {
  auth.currentUser = u;
  return u;
};
const refused = (status: number, error: string) => {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  return new AxiosError('fail', 'ERR', config, null, {
    status,
    statusText: '',
    headers: {},
    config,
    data: { ok: false, error },
  });
};
const answer = { data: { email: 'a@test.dev', role: 'servant', ansarDomain: null, mfa: 'ok' } };
const state = () => useAdminStore.getState();

beforeEach(() => {
  signOut.mockClear();
  get.mockReset();
  useAdminStore.getState().setChecking();
});

describe('confirmAdminSession', () => {
  it('opens the panel for an active admin', async () => {
    get.mockResolvedValue(answer);
    await confirmAdminSession(signedIn());
    expect(state()).toMatchObject({ status: 'ready', email: 'a@test.dev', role: 'servant' });
  });

  it.each([
    ['admin_session_required', 'notRegistered'],
    ['admin_session_expired', 'ended'],
  ])('401 %s signs out and says why', async (code, reason) => {
    get.mockRejectedValue(refused(401, code));
    await confirmAdminSession(signedIn());
    expect(state()).toMatchObject({ status: 'signedOut', signOutReason: reason });
    expect(signOut).toHaveBeenCalledOnce();
  });

  it.each([
    ['a 500', refused(500, 'Internal Server Error'), 'server'],
    ['a 503', refused(503, 'admin_unavailable'), 'server'],
    ['no network', new AxiosError('Network Error', 'ERR_NETWORK'), 'server'],
    ['a 429', refused(429, 'Too many attempts.'), 'tooMany'],
  ])('%s keeps the sign-in, and trying again works', async (_name, err, reason) => {
    get.mockRejectedValueOnce(err).mockResolvedValueOnce(answer);
    const u = signedIn();
    await confirmAdminSession(u);
    expect(state()).toMatchObject({ status: 'unavailable', unavailableReason: reason });
    expect(signOut).not.toHaveBeenCalled();
    await confirmAdminSession(u);
    expect(state().status).toBe('ready');
  });

  it('a token that cannot be refreshed offline keeps the sign-in; an ended one does not', async () => {
    const failing = (code: string) => user('u1', () => Promise.reject({ code }));
    await confirmAdminSession(signedIn(failing('auth/network-request-failed')));
    expect(state().status).toBe('unavailable');
    await confirmAdminSession(signedIn(failing('auth/user-token-expired')));
    expect(state()).toMatchObject({ status: 'signedOut', signOutReason: 'ended' });
  });

  it('the listener and the sign-in form share one request', async () => {
    get.mockResolvedValue(answer);
    const u = signedIn();
    await Promise.all([confirmAdminSession(u), confirmAdminSession(u)]);
    expect(get).toHaveBeenCalledOnce();
  });

  it('a late answer for someone who already left changes nothing', async () => {
    let reply: (v: unknown) => void = () => {};
    get.mockReturnValue(new Promise((r) => (reply = r)));
    const pending = confirmAdminSession(signedIn());
    auth.currentUser = null;
    state().setSignedOut();
    await vi.waitFor(() => expect(get).toHaveBeenCalled());
    reply(answer);
    await pending;
    expect(state()).toMatchObject({ status: 'signedOut', email: null });
  });
});

describe('forgetAdminOnSignOut', () => {
  it('drops the data and a waiting password prompt when the admin leaves', async () => {
    const client = new QueryClient();
    const stop = forgetAdminOnSignOut(client);
    state().setSession('a@test.dev', 'servant', null);
    client.setQueryData(['admin', 'users'], ['private']);
    const prompt = useAdminReauthStore.getState().request();

    state().setMfaRequired('verify');
    expect(client.getQueryData(['admin', 'users'])).toEqual(['private']);

    state().setSignedOut();
    expect(client.getQueryData(['admin', 'users'])).toBeUndefined();
    await expect(prompt).resolves.toBe(false);
    expect(useAdminReauthStore.getState().open).toBe(false);
    stop();
  });
});

describe('adminAuthProblem', () => {
  it.each([
    ['auth/invalid-credential', 'wrong'],
    ['auth/wrong-password', 'wrong'],
    ['auth/network-request-failed', 'offline'],
    ['auth/too-many-requests', 'tooMany'],
    ['auth/user-disabled', 'disabled'],
    ['auth/internal-error', 'other'],
    [undefined, 'other'],
  ])('%s is %s', (code, expected) => {
    expect(adminAuthProblem({ code })).toBe(expected);
  });
});
