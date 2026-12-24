import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import api from '../lib/api.js';
import { adminAuth } from '../adminFirebase.js';
import { confirmAdminSession } from '../lib/adminSession.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { clearAdminMfaProof, setAdminMfaProof } from '../lib/adminMfa.js';

/**
 * Real Firebase sign-in against the SECOND, isolated admin Firebase app
 * (adminFirebase.ts) — completely separate from the main app's own
 * sign-in/account. This only proves identity (wrong password surfaces here
 * immediately); confirmAdminSession then checks it against the backend's
 * AdminAccount collection and signs back out if that identity isn't a
 * registered, active admin. It is called here as well as from AdminGate's
 * listener, which Firebase only calls when the signed-in uid changes.
 */
export function useAdminLogin() {
  return useMutation({
    meta: { showsError: true },
    mutationFn: async (creds: { email: string; password: string }) => {
      const { user } = await signInWithEmailAndPassword(adminAuth, creds.email, creds.password);
      await confirmAdminSession(user);
    },
  });
}

/** Emails a link to set a new password, if the address is an admin's. */
export function useAdminForgotPassword() {
  return useMutation({
    meta: { showsError: true },
    mutationFn: (email: string) => api.post('/api/admin/auth/forgot-password', { email }),
  });
}

export function useAdminLogout() {
  const setSignedOut = useAdminStore((s) => s.setSignedOut);
  return useMutation({
    mutationFn: () => signOut(adminAuth),
    onSuccess: () => {
      clearAdminMfaProof();
      setSignedOut();
    },
  });
}

/** Every other sign-in of this admin stops working; this one stays. */
async function endOtherSessions(): Promise<void> {
  await adminAuth.currentUser?.getIdToken(true);
  // Ending the other sessions also ended this one's MFA proof; the
  // server hands back a fresh one.
  const res = await api.post<{ mfaProof?: string }>('/api/admin/auth/password-changed');
  if (res.data.mfaProof) setAdminMfaProof(res.data.mfaProof);
}

/**
 * Changes the signed-in admin's own password: confirms the current one and
 * sets the new one, then ends the other sign-ins. An error means the password
 * was NOT changed. When only the last step failed, the new password is
 * already active, so that is a success with othersEnded: false.
 */
export function useChangeAdminPassword() {
  return useMutation({
    meta: { showsError: true },
    mutationFn: async ({ current, next }: { current: string; next: string }) => {
      const user = adminAuth.currentUser;
      if (!user?.email) throw new Error('not_signed_in');
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
      await updatePassword(user, next);
      try {
        await endOtherSessions();
        return { othersEnded: true };
      } catch {
        return { othersEnded: false };
      }
    },
  });
}

/** Retry for the last step of useChangeAdminPassword. */
export function useEndOtherAdminSessions() {
  return useMutation({ meta: { showsError: true }, mutationFn: endOtherSessions });
}

// ── Second factor (T1.4) ─────────────────────────────────────────────────────

/** Sign-in step: a 6-digit authenticator code or a backup code. */
export function useAdminMfaVerify() {
  return useMutation({
    meta: { showsError: true },
    mutationFn: (code: string) =>
      api
        .post<{
          mfaProof: string;
          usedBackupCode: boolean;
          backupCodesLeft: number;
        }>('/api/admin/auth/mfa/verify', { code })
        .then((r) => r.data),
    onSuccess: (data) => setAdminMfaProof(data.mfaProof),
  });
}

/** Enrolment step 1: a new secret for the authenticator app. */
export function useAdminMfaEnrolStart() {
  return useMutation({
    meta: { showsError: true },
    mutationFn: () =>
      api
        .post<{ secret: string; otpauthUri: string }>('/api/admin/auth/mfa/enroll/start')
        .then((r) => r.data),
  });
}

/** Enrolment step 2: the first code turns it on and returns the backup codes. */
export function useAdminMfaEnrolConfirm() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { showsError: true },
    mutationFn: (code: string) =>
      api
        .post<{
          mfaProof: string;
          backupCodes: string[];
        }>('/api/admin/auth/mfa/enroll/confirm', { code })
        .then((r) => r.data),
    onSuccess: (data) => {
      setAdminMfaProof(data.mfaProof);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'accounts'] });
    },
  });
}
