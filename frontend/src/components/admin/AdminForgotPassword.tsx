import { useState, type FormEvent } from 'react';
import { KeyIcon } from '@heroicons/react/24/outline';
import {
  AuthCard,
  AuthHero,
  AuthShell,
  ErrorNote,
  INPUT,
  LABEL,
  TEXT_ACTION,
} from '../auth/authParts.js';
import { BTN_PRIMARY } from '../bustanStyles.js';
import { useAdminForgotPassword } from '../../hooks/useAdminAuth.js';
import { serverReason } from '../../utils/adminErrors.js';

/** "Forgot password?" on the admin sign-in page. The answer is the same for
 *  every address, so it never says who is an admin. */
export default function AdminForgotPassword({
  startWith,
  onBack,
}: {
  startWith: string;
  onBack: () => void;
}) {
  const [email, setEmail] = useState(startWith);
  const forgot = useAdminForgotPassword();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (email.trim()) forgot.mutate(email.trim());
  };

  return (
    <AuthShell>
      <AuthHero
        icon={<KeyIcon className="w-7 h-7" aria-hidden="true" />}
        title="Forgot your password?"
        subtitle="We email you a link to set a new one."
      />
      <AuthCard>
        {forgot.isSuccess ? (
          <p role="status" className="text-white/90 text-sm leading-relaxed">
            If this is an admin account, a link was sent to {forgot.variables}. It works once, for 1
            hour. Nothing there? Look in the spam folder, or ask the Servant.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-forgot-email" className={LABEL}>
                Admin email
              </label>
              <input
                id="admin-forgot-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT}
              />
            </div>
            {forgot.isError && (
              <ErrorNote>
                {serverReason(forgot.error) ??
                  'The link could not be sent. Check your connection and try again.'}
              </ErrorNote>
            )}
            <button
              type="submit"
              disabled={forgot.isPending || !email.trim()}
              className={`${BTN_PRIMARY} w-full`}
            >
              {forgot.isPending ? (
                <span className="loading loading-spinner loading-sm" aria-label="Sending" />
              ) : (
                'Send the link'
              )}
            </button>
          </form>
        )}
        <button
          type="button"
          onClick={onBack}
          className={`${TEXT_ACTION} mt-2 w-full min-h-[44px]`}
        >
          Back to sign in
        </button>
      </AuthCard>
    </AuthShell>
  );
}
