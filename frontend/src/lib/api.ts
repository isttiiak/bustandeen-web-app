import axios, { AxiosError, CanceledError } from 'axios';
import type { InternalAxiosRequestConfig, AxiosHeaders } from 'axios';
import toast from 'react-hot-toast';
import i18n from '../i18n.js';
import { hasSessionHint, loadedAdminAuth, loadedFirebase, loadFirebase } from '../authClient.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { useAdminReauthStore } from '../store/useAdminReauthStore.js';
import { clearAdminMfaProof, getAdminMfaProof } from './adminMfa.js';
import { isDeadSignIn } from '../utils/adminAuthProblem.js';
import { getDemoResponse } from '../utils/demoData.js';
import { isDeviceDateError, notifyDeviceDateWrong } from '../utils/deviceDate.js';

/**
 * Backend origin. In production the API lives on the SAME Vercel deployment
 * (/api/* serverless function), so this is empty — same-origin requests, no
 * CORS, no separate cold host. VITE_BACKEND_URL still overrides it (local dev
 * or a split deployment); in dev it falls back to the local backend port.
 */
export const API_BASE: string =
  import.meta.env.VITE_BACKEND_URL ?? (import.meta.env.DEV ? 'http://localhost:5001' : '');

const api = axios.create({ baseURL: API_BASE });

/**
 * Returns a valid Firebase ID token, or null for guests.
 * auth.currentUser.getIdToken() serves a cached token and transparently
 * refreshes it when it is about to expire (Firebase tokens live 1 hour) —
 * this is what keeps long sessions from 401-ing.
 * The localStorage copy is only a fallback for the brief window before
 * Firebase has restored the session on a hard reload.
 */
export async function getIdToken(): Promise<string | null> {
  // Firebase loads up front for anyone who has signed in here (authClient.ts);
  // a guest has no token, so a guest request never loads it.
  const firebase = loadedFirebase() ?? (hasSessionHint() ? await loadFirebase() : null);
  const user = firebase?.auth.currentUser;
  if (user) {
    try {
      const token = await user.getIdToken();
      localStorage.setItem('bustandeen_idToken', token);
      return token;
    } catch {
      /* fall through to cached copy */
    }
  }
  return localStorage.getItem('bustandeen_idToken');
}

// Demo mode: intercept all requests and return mock data
api.interceptors.request.use((config) => {
  // Public calendar data (national moon-sighting records, T4.1) is the same
  // for everyone, so the demo reads the real list: its Hijri dates stay right.
  // A country calendar request needs no account and comes from a real person,
  // so it is sent from the demo too.
  // The reference map's manual checks (/references) are public too.
  const isPublicCalendar =
    (config.url ?? '').startsWith('/api/calendar/') ||
    config.url === '/api/feedback/calendar' ||
    config.url === '/api/references/checks';
  if (useAuthStore.getState().isDemoMode && !isPublicCalendar) {
    const method = (config.method ?? 'get').toLowerCase();
    // Query params given separately (axios `params`) join the URL, so the
    // mock can read them like the real server does.
    const params = config.params
      ? new URLSearchParams(config.params as Record<string, string>).toString()
      : '';
    const base = config.url ?? '';
    const url = params ? `${base}${base.includes('?') ? '&' : '?'}${params}` : base;
    const gender = useAuthStore.getState().user?.gender ?? 'male';
    const mock = getDemoResponse(url, method, gender, config.data);
    config.adapter = () => {
      // Behave like the real network when the browser is offline, so the demo
      // shows the same offline queueing (salat outbox, zikr pending) a signed-in
      // user gets, and the Playwright smoke tests can exercise it without a
      // backend.
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return Promise.reject(
          new AxiosError(
            'Network Error',
            AxiosError.ERR_NETWORK,
            config as InternalAxiosRequestConfig
          )
        );
      }
      return Promise.resolve({
        data: mock,
        status: 200,
        statusText: 'OK',
        headers: {} as unknown as AxiosHeaders,
        config: config as InternalAxiosRequestConfig,
      });
    };
  }
  return config;
});

// Attach a fresh Firebase token to every request
api.interceptors.request.use(async (config) => {
  if (useAuthStore.getState().isDemoMode) return config;
  const token = await getIdToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Admin panel's own identity — a real Firebase ID token from the SEPARATE
// admin Firebase app (adminFirebase.ts), sent via its own header so it can
// never be confused with the main app's own Authorization token above (a
// signed-in regular user browsing into /admin must not have their normal
// account silently treated as an admin credential, or vice versa). Harmless
// on non-admin routes — the backend only ever checks this header under
// /api/admin/*.
api.interceptors.request.use(async (config) => {
  const adminUser = loadedAdminAuth()?.currentUser;
  // The panel's page is kept while its admin signs in again (`held`). Its
  // timers must not ask the server meanwhile: a late "signed out" answer
  // would end the new sign-in.
  const { status, held } = useAdminStore.getState();
  const url = config.url ?? '';
  if (
    !adminUser &&
    held &&
    status === 'signedOut' &&
    url.startsWith('/api/admin/') &&
    !url.startsWith('/api/admin/auth/')
  ) {
    throw new CanceledError();
  }
  if (adminUser) {
    try {
      config.headers['X-Admin-Token'] = await adminUser.getIdToken();
    } catch (err) {
      // Without a token the server answers 401, which ends the session. That
      // is right only when Firebase has ended this sign-in; when the token
      // just could not be refreshed (no network) the request fails instead.
      if (!isDeadSignIn(err) && (config.url ?? '').startsWith('/api/admin/')) {
        throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
      }
    }
    // Second factor (T1.4): the proof from the last accepted code.
    const proof = getAdminMfaProof();
    if (proof && !config.headers['X-Admin-MFA']) config.headers['X-Admin-MFA'] = proof;
  }
  return config;
});

// Handle 401 globally — only redirect if the user HAD a session (it expired
// server-side or was revoked). Guest users (no Firebase session) simply get
// the rejected promise back without a redirect.
api.interceptors.response.use(
  (res) => res,
  (err: unknown) => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      const currentUser = loadedFirebase()?.auth.currentUser ?? null;
      const hadSession = !!currentUser || !!localStorage.getItem('bustandeen_idToken');
      localStorage.removeItem('bustandeen_idToken');
      if (hadSession && currentUser === null) {
        window.location.href = '/login';
      }
    }
    // The account was signed out elsewhere (password reset, "sign out everywhere", switched off)
    // and the action needed a live sign-in (audit P2-9): end this one too and ask for a sign-in.
    if (
      axios.isAxiosError(err) &&
      err.response?.status === 401 &&
      (err.response.data as { error?: string } | undefined)?.error === 'session_revoked'
    ) {
      localStorage.removeItem('bustandeen_idToken');
      void Promise.resolve(loadedFirebase()?.auth.signOut()).finally(() => {
        window.location.href = '/login';
      });
    }
    // Admin session rejected, or over (12 hours after the password was
    // entered, or ended elsewhere): sign out of the admin Firebase app too,
    // so AdminGate asks for a new sign-in and says why. Clearing only the
    // store left the old Firebase sign-in in place, and signing in again as
    // the same admin then did nothing.
    const adminError =
      axios.isAxiosError(err) && err.response?.status === 401
        ? (err.response.data as { error?: string } | undefined)?.error
        : undefined;
    if (
      axios.isAxiosError(err) &&
      (adminError === 'admin_session_required' || adminError === 'admin_session_expired')
    ) {
      const adminAuth = loadedAdminAuth();
      if (adminAuth) void signOutAdmin(adminAuth);
      clearAdminMfaProof();
      // A request that carried no token at all: Firebase had already ended it.
      const refused =
        adminError === 'admin_session_required' && !!err.config?.headers?.['X-Admin-Token'];
      useAdminStore.getState().setSignedOut(refused ? 'notRegistered' : 'ended');
    }
    // The server could not check the session (database or Firebase down). The
    // admin stays signed in; one message for a burst of failed requests.
    if (
      axios.isAxiosError(err) &&
      err.response?.status === 503 &&
      (err.response.data as { error?: string } | undefined)?.error === 'admin_unavailable'
    ) {
      toast.error(
        i18n.t(
          'adminNotices.unavailable',
          'The server could not be reached. You are still signed in, so please try again in a moment.'
        ),
        { id: 'admin-unavailable', duration: 6000 }
      );
    }
    // The second factor is missing or no longer valid (expired, reset by the
    // Servant): the gate asks for a code (or a new enrolment) again.
    if (axios.isAxiosError(err) && err.response?.status === 403) {
      const body = err.response.data as { error?: string; mfa?: 'verify' | 'enroll' } | undefined;
      if (body?.error === 'mfa_required') {
        clearAdminMfaProof();
        useAdminStore.getState().setMfaRequired(body.mfa === 'enroll' ? 'enroll' : 'verify');
      }
    }
    // An irreversible admin action wants a recent password entry: ask once,
    // then repeat the request with the refreshed token.
    if (adminError === 'admin_reauth_required' && axios.isAxiosError(err) && err.config) {
      const config = err.config as InternalAxiosRequestConfig & { _adminReauthed?: boolean };
      if (!config._adminReauthed) {
        return useAdminReauthStore
          .getState()
          .request()
          .then((ok) => {
            if (!ok) return Promise.reject(err);
            config._adminReauthed = true;
            return api(config);
          });
      }
    }
    // A device clock on the wrong date: the server refuses the day the app
    // sent. Say so, once, instead of leaving empty screens and unsaved taps.
    if (
      axios.isAxiosError(err) &&
      err.response?.status === 400 &&
      isDeviceDateError(err.response.data)
    ) {
      notifyDeviceDateWrong();
    }
    // Rate limited — tell the user instead of failing silently.
    // Fixed toast id so a burst of 429s shows a single message.
    if (axios.isAxiosError(err) && err.response?.status === 429) {
      toast.error(
        i18n.t('common.tooManyRequests', 'Too many requests. Please wait a moment and try again.'),
        { id: 'rate-limit', duration: 4000 }
      );
    }
    return Promise.reject(err);
  }
);

/** firebase/auth stays out of the main bundle: it is loaded only when an
 *  admin session actually has to end. */
async function signOutAdmin(auth: NonNullable<ReturnType<typeof loadedAdminAuth>>) {
  const { signOut } = await import('firebase/auth');
  await signOut(auth);
}

export default api;
