import { create } from 'zustand';

export type AdminRole = 'servant' | 'ansar';
export type AnsarDomain = 'sadaqah' | 'general';
/** Second factor (T1.4): 'verify' = enter a code, 'enroll' = set one up. */
export type AdminMfaStep = 'verify' | 'enroll';
/** Why the panel went back to the sign-in form. */
type AdminSignOutReason = 'ended' | 'notRegistered';
/** Why the session could not be checked. Says nothing about the admin. */
type AdminUnavailableReason = 'server' | 'tooMany';

interface AdminState {
  /** The panel has been open for this admin, so its page stays mounted (not
   *  shown) under whatever the gate asks for: a new sign-in after the session
   *  ended, a code, another try. Nothing they were writing is lost. */
  held: boolean;
  /** 'checking' — Firebase is restoring/verifying the admin-app session on
   *  mount (see AdminGate's onAuthStateChanged listener). 'signedOut' — no
   *  admin Firebase session, show the sign-in form (also the state right
   *  after a Firebase identity was rejected: it is signed back out of the
   *  admin Firebase app rather than leaving a "logged in but not authorized"
   *  session hanging around, and signOutReason says why). 'unavailable' —
   *  still signed in to Firebase, but the server could not confirm it (an
   *  outage, no network, a rate limit): the gate offers Retry. 'mfa' — the
   *  password sign-in is a registered admin, but the second factor is still
   *  missing (mfaStep says which screen). 'ready' — a Firebase session exists
   *  AND the backend confirmed it's an active AdminAccount with a passed
   *  second factor; email/role/ansarDomain are populated. */
  status: 'checking' | 'signedOut' | 'unavailable' | 'mfa' | 'ready';
  signOutReason: AdminSignOutReason | null;
  unavailableReason: AdminUnavailableReason | null;
  email: string | null;
  /** The admin's own name, when their account has one. */
  displayName: string | null;
  role: AdminRole | null;
  ansarDomain: AnsarDomain | null;
  mfaStep: AdminMfaStep | null;
  /** The setup was opened on purpose while two-step sign-in is off, so the
   *  admin may leave it ("Not now"). */
  mfaVoluntary: boolean;
  /** Forgets the admin and checks again: another admin signed in elsewhere. */
  setChecking: () => void;
  /** 'ended' keeps a held page and its admin; anything else forgets both. */
  setSignedOut: (reason?: AdminSignOutReason) => void;
  setUnavailable: (reason: AdminUnavailableReason) => void;
  setSession: (
    email: string,
    role: AdminRole,
    ansarDomain: AnsarDomain | null,
    mfa?: 'ok' | AdminMfaStep,
    displayName?: string | null
  ) => void;
  /** A request came back 403 mfa_required: ask for the second factor again. */
  setMfaRequired: (step: AdminMfaStep) => void;
  /** Set up an authenticator now, although it is not required yet. */
  startMfaSetup: () => void;
  /** The second factor passed (the proof is already stored), or a voluntary
   *  setup was left. */
  setMfaPassed: () => void;
}

const NOBODY = {
  held: false,
  email: null,
  displayName: null,
  role: null,
  ansarDomain: null,
  mfaStep: null,
  mfaVoluntary: false,
  signOutReason: null,
  unavailableReason: null,
};

export const useAdminStore = create<AdminState>((set) => ({
  status: 'checking',
  ...NOBODY,
  setChecking: () => set({ status: 'checking', ...NOBODY }),
  setSignedOut: (reason) =>
    set((s) => ({
      status: 'signedOut',
      ...(s.held && reason === 'ended' ? { mfaStep: null, mfaVoluntary: false } : NOBODY),
      unavailableReason: null,
      signOutReason: reason ?? null,
    })),
  setUnavailable: (reason) =>
    set((s) => ({ status: 'unavailable', ...(s.held ? {} : NOBODY), unavailableReason: reason })),
  setSession: (email, role, ansarDomain, mfa = 'ok', displayName = null) =>
    set((s) => ({
      held: mfa === 'ok' || (s.held && s.email === email),
      status: mfa === 'ok' ? 'ready' : 'mfa',
      email,
      displayName,
      role,
      ansarDomain,
      mfaStep: mfa === 'ok' ? null : mfa,
      mfaVoluntary: false,
      signOutReason: null,
      unavailableReason: null,
    })),
  setMfaRequired: (step) =>
    set((s) =>
      s.status === 'signedOut' ? s : { status: 'mfa', mfaStep: step, mfaVoluntary: false }
    ),
  startMfaSetup: () =>
    set((s) =>
      s.status === 'ready' ? { status: 'mfa', mfaStep: 'enroll', mfaVoluntary: true } : s
    ),
  setMfaPassed: () => set({ status: 'ready', held: true, mfaStep: null, mfaVoluntary: false }),
}));
