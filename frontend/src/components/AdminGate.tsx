import { useState, useEffect, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { onAuthStateChanged } from 'firebase/auth';
import { useQueryClient } from '@tanstack/react-query';
import { ExclamationTriangleIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import AnimatedBackground from './AnimatedBackground.js';
import {
  AuthCard,
  AuthHero,
  AuthShell,
  ErrorNote,
  INPUT,
  LABEL,
  PasswordField,
  TEXT_ACTION,
} from './auth/authParts.js';
import { BTN_PRIMARY } from './bustanStyles.js';
import { adminAuth } from '../adminFirebase.js';
import { confirmAdminSession } from '../lib/adminSession.js';
import { forgetAdminOnSignOut } from '../lib/adminForget.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { useAdminLogin, useAdminLogout } from '../hooks/useAdminAuth.js';
import { clearAdminMfaProof } from '../lib/adminMfa.js';
import { ADMIN_AUTH_MESSAGES, adminAuthProblem } from '../utils/adminAuthProblem.js';
import AdminForgotPassword from './admin/AdminForgotPassword.js';
import AdminMfaStep from './admin/AdminMfaStep.js';
import AdminReauthDialog from './admin/AdminReauthDialog.js';
import { PanelHidden } from './admin/panelHidden.js';

/**
 * The ENTIRE gate on every admin page — real Firebase sign-in against a
 * second, isolated Firebase app instance (adminFirebase.ts), confirmed
 * against the backend's AdminAccount collection (which admin, which role)
 * before anything behind this gate renders. A Firebase identity that isn't a
 * registered, active admin is signed straight back out — it never gets a
 * chance to poke at an /api/admin/* route with a "logged in but not
 * authorized" session hanging around.
 */
export default function AdminGate({ children }: { children: React.ReactNode }) {
  const status = useAdminStore((s) => s.status);
  const held = useAdminStore((s) => s.held);
  const email = useAdminStore((s) => s.email);
  const queryClient = useQueryClient();
  const open = status === 'ready';

  // Before the auth listener below, so it already watches the first change.
  useEffect(() => forgetAdminOnSignOut(queryClient), [queryClient]);

  useEffect(
    () =>
      onAuthStateChanged(adminAuth, (user) => {
        const store = useAdminStore.getState();
        if (!user) {
          clearAdminMfaProof();
          // Already signed out: keep the reason the form shows.
          if (store.status !== 'signedOut') store.setSignedOut();
          return;
        }
        // Another admin signed in from another tab: hide this one's page.
        if (store.email && store.email.toLowerCase() !== user.email?.toLowerCase()) {
          clearAdminMfaProof();
          store.setChecking();
        }
        void confirmAdminSession(user);
      }),
    []
  );

  return (
    <>
      {/* AdminLayout (rendered by AdminProtected) owns the actual chrome. The
          page stays mounted while the same admin signs in again, so nothing
          they were writing is lost; `hidden` keeps it off the screen, and the
          key drops it for anyone else. */}
      {held && (
        <PanelHidden.Provider value={!open}>
          <div key={email} hidden={!open}>
            {children}
          </div>
        </PanelHidden.Provider>
      )}
      {!open && (
        <main>
          <GateScreen />
        </main>
      )}
      {/* Here and not in AdminLayout: enrolling a second factor wants it too. */}
      <AdminReauthDialog />
    </>
  );
}

/** What stands between the admin and the panel right now. */
function GateScreen() {
  const status = useAdminStore((s) => s.status);
  const mfaStep = useAdminStore((s) => s.mfaStep);
  const held = useAdminStore((s) => s.held);
  if (status === 'checking') {
    return (
      <AnimatedBackground variant="dark">
        <div className="max-w-sm mx-auto px-4 py-24 grid place-items-center">
          <span className="loading loading-spinner loading-lg text-brand-emerald" />
        </div>
      </AnimatedBackground>
    );
  }
  if (status === 'unavailable') return <AdminUnavailable />;
  if (status === 'mfa' && mfaStep) return <AdminMfaStep step={mfaStep} />;
  // The key empties the form once the page underneath is closed.
  return <SignIn key={String(held)} />;
}

function SignIn() {
  const { t } = useTranslation();
  const signOutReason = useAdminStore((s) => s.signOutReason);
  /** The admin whose page is waiting underneath, if there is one. */
  const waiting = useAdminStore((s) => (s.held ? s.email : null));
  const [form, setForm] = useState({ email: waiting ?? '', password: '' });
  const [forgot, setForgot] = useState(false);
  const login = useAdminLogin();
  const logout = useAdminLogout();

  if (forgot) return <AdminForgotPassword startWith={form.email} onBack={() => setForgot(false)} />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password) return;
    login.mutate(form, {
      // Offline or a rate limit: what was typed may well be right, so keep it.
      onError: (err) => {
        if (adminAuthProblem(err) === 'wrong') setForm((f) => ({ ...f, password: '' }));
      },
    });
  };

  const errorText = (): string | null => {
    if (login.isPending) return null;
    if (login.isError) {
      const problem = adminAuthProblem(login.error);
      return problem === 'wrong'
        ? t('adminGate.incorrect', 'Incorrect email or password. Try again.')
        : ADMIN_AUTH_MESSAGES[problem];
    }
    if (signOutReason === 'ended') {
      return t('adminGate.sessionExpired', 'Your admin session ended. Please sign in again.');
    }
    if (signOutReason === 'notRegistered') {
      return t('adminGate.notRegistered', 'This account is not registered as a Bustandeen admin.');
    }
    return null;
  };
  const error = errorText();

  return (
    <AuthShell>
      <AuthHero
        icon={<ShieldCheckIcon className="w-7 h-7" aria-hidden="true" />}
        title={t('adminGate.title', 'Admin sign-in')}
        subtitle={
          waiting
            ? 'Your page is still open. Sign in to carry on where you were.'
            : t('adminGate.subtitle', 'Servant and Ansar accounts only.')
        }
      />
      <AuthCard>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-email" className={LABEL}>
              {t('adminGate.emailPlaceholder', 'Admin email')}
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className={INPUT}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="admin-password" className={LABEL}>
              {t('adminGate.passwordPlaceholder', 'Password')}
            </label>
            <PasswordField
              id="admin-password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
          </div>
          {error && <ErrorNote>{error}</ErrorNote>}
          <button
            type="submit"
            disabled={login.isPending || !form.email || !form.password}
            className={`${BTN_PRIMARY} w-full`}
          >
            {login.isPending ? (
              <span className="loading loading-spinner loading-sm" aria-label="Signing in" />
            ) : (
              t('adminGate.continue', 'Sign in')
            )}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setForgot(true)}
          className={`${TEXT_ACTION} mt-2 w-full min-h-[44px]`}
        >
          Forgot password?
        </button>
        {waiting && (
          <button
            type="button"
            onClick={() => logout.mutate()}
            className={`${TEXT_ACTION} w-full min-h-[44px]`}
          >
            Close my page and sign out
          </button>
        )}
      </AuthCard>
    </AuthShell>
  );
}

/** Signed in to Firebase, but the server could not say whether this is an
 *  admin. The sign-in is kept: Retry asks again without the password. */
function AdminUnavailable() {
  const { t } = useTranslation();
  const reason = useAdminStore((s) => s.unavailableReason);
  const logout = useAdminLogout();
  const [busy, setBusy] = useState(false);

  const retry = async () => {
    const user = adminAuth.currentUser;
    if (!user) {
      useAdminStore.getState().setSignedOut('ended');
      return;
    }
    setBusy(true);
    await confirmAdminSession(user);
    setBusy(false);
  };

  return (
    <AuthShell>
      <AuthHero
        icon={<ExclamationTriangleIcon className="w-7 h-7" aria-hidden="true" />}
        title={
          reason === 'tooMany'
            ? t('adminGate.tooManyTitle', 'Too many tries')
            : t('adminGate.unavailableTitle', 'Could not reach the server')
        }
        subtitle={
          <span role="status">
            {reason === 'tooMany'
              ? t(
                  'adminGate.tooManyBody',
                  'You are still signed in. Please wait a few minutes, then try again.'
                )
              : t(
                  'adminGate.unavailableBody',
                  'You are still signed in. Check your connection and try again in a moment.'
                )}
          </span>
        }
      />
      <AuthCard>
        <button type="button" onClick={retry} disabled={busy} className={`${BTN_PRIMARY} w-full`}>
          {busy ? (
            <span className="loading loading-spinner loading-sm" aria-label="Checking" />
          ) : (
            t('adminGate.retry', 'Try again')
          )}
        </button>
        <button
          type="button"
          onClick={() => logout.mutate()}
          className={`${TEXT_ACTION} mt-2 w-full min-h-[44px]`}
        >
          {t('adminGate.signOut', 'Sign out')}
        </button>
      </AuthCard>
    </AuthShell>
  );
}
