import axios from 'axios';
import { signOut, type User } from 'firebase/auth';
import { adminAuth } from '../adminFirebase.js';
import { API_BASE } from './api.js';
import { clearAdminMfaProof, getAdminMfaProof } from './adminMfa.js';
import { useAdminStore, type AdminRole, type AnsarDomain } from '../store/useAdminStore.js';
import { isDeadSignIn } from '../utils/adminAuthProblem.js';

interface SessionAnswer {
  email: string;
  displayName?: string | null;
  role: AdminRole;
  ansarDomain: AnsarDomain | null;
  mfa?: 'ok' | 'verify' | 'enroll';
}

type Refusal = 'ended' | 'notRegistered';

/** The sign-in itself was refused, or null when nobody could say (outage, 429). */
function refusalOf(err: unknown): Refusal | null {
  if (isDeadSignIn(err)) return 'ended';
  if (!axios.isAxiosError(err) || err.response?.status !== 401) return null;
  const code = (err.response.data as { error?: string } | undefined)?.error;
  return code === 'admin_session_expired' ? 'ended' : 'notRegistered';
}

async function check(user: User): Promise<void> {
  const store = useAdminStore.getState();
  try {
    const idToken = await user.getIdToken();
    const proof = getAdminMfaProof();
    const res = await axios.get<SessionAnswer>(`${API_BASE}/api/admin/auth/session`, {
      headers: { 'X-Admin-Token': idToken, ...(proof ? { 'X-Admin-MFA': proof } : {}) },
    });
    // Signed out, or someone else signed in, while the server was answering.
    if (adminAuth.currentUser?.uid !== user.uid) return;
    // The second factor (T1.4): 'verify' / 'enroll' show AdminMfaStep.
    const mfa = res.data.mfa ?? 'ok';
    if (mfa !== 'ok') clearAdminMfaProof();
    const { email, role, ansarDomain, displayName } = res.data;
    store.setSession(email, role, ansarDomain ?? null, mfa, displayName ?? null);
  } catch (err) {
    const current = adminAuth.currentUser;
    if (current && current.uid !== user.uid) return;
    const refusal = refusalOf(err);
    if (refusal) {
      clearAdminMfaProof();
      store.setSignedOut(refusal);
      await signOut(adminAuth);
      return;
    }
    // Nobody said this admin is not allowed in, so the sign-in stays.
    const tooMany = axios.isAxiosError(err) && err.response?.status === 429;
    store.setUnavailable(tooMany ? 'tooMany' : 'server');
  }
}

let running: { uid: string; done: Promise<void> } | null = null;

/**
 * Asks the server whether this Firebase sign-in is an active admin and puts
 * the answer in useAdminStore; it never rejects. Called by AdminGate's auth
 * listener, right after a password sign-in (the listener stays silent when
 * the same admin signs in again) and by Retry. Calls that overlap share one
 * request.
 */
export function confirmAdminSession(user: User): Promise<void> {
  if (running?.uid === user.uid) return running.done;
  const mine = {
    uid: user.uid,
    done: check(user).finally(() => {
      if (running === mine) running = null;
    }),
  };
  running = mine;
  return mine.done;
}
