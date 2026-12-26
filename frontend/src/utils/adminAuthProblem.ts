/**
 * What went wrong when the admin panel asked Firebase to check a password
 * (sign-in, "confirm it is you", change password). Firebase answers the same
 * for an unknown email and a wrong password, so 'wrong' covers both.
 */
export type AdminAuthProblem = 'wrong' | 'offline' | 'tooMany' | 'disabled' | 'other';

const PROBLEMS: Record<string, AdminAuthProblem> = {
  'auth/invalid-credential': 'wrong',
  'auth/invalid-login-credentials': 'wrong',
  'auth/wrong-password': 'wrong',
  'auth/user-not-found': 'wrong',
  'auth/invalid-email': 'wrong',
  'auth/network-request-failed': 'offline',
  'auth/too-many-requests': 'tooMany',
  'auth/user-disabled': 'disabled',
};

const codeOf = (err: unknown): string => (err as { code?: string } | null)?.code ?? '';

export const adminAuthProblem = (err: unknown): AdminAuthProblem =>
  PROBLEMS[codeOf(err)] ?? 'other';

/** The message for everything but 'wrong', which each form words itself. */
export const ADMIN_AUTH_MESSAGES: Record<Exclude<AdminAuthProblem, 'wrong'>, string> = {
  offline: 'Could not reach the sign-in service. Check your connection and try again.',
  tooMany: 'Too many attempts. Please wait a few minutes and try again.',
  disabled: 'This account is switched off. Please ask the Servant.',
  other: 'Something went wrong. Please try again.',
};

/** Firebase itself ended the sign-in, so asking for a new token can never work. */
const DEAD_SIGN_IN = new Set([
  'auth/user-token-expired',
  'auth/user-disabled',
  'auth/user-not-found',
  'auth/invalid-user-token',
]);

export const isDeadSignIn = (err: unknown): boolean => DEAD_SIGN_IN.has(codeOf(err));
