import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { CheckCircleIcon, EnvelopeOpenIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import {
  AuthCard,
  AuthHero,
  AuthShell,
  ErrorNote,
  INPUT,
  LABEL,
  PasswordField,
} from '../components/auth/authParts.js';
import { BTN_PRIMARY, BTN_SECONDARY } from '../components/bustanStyles.js';
import { useAcceptInvite, useOpenedInvite } from '../hooks/useAdminInvites.js';
import { ADMIN_PASSWORD_MIN } from '../utils/adminPassword.js';
import { actionErrorText } from '../utils/adminErrors.js';

type Opened = NonNullable<ReturnType<typeof useOpenedInvite>['data']>;
const reason = (err: unknown) => actionErrorText(err) ?? 'Please try again in a moment.';

function AcceptForm({
  token,
  invite,
  accept,
}: {
  token: string;
  invite: Opened;
  accept: ReturnType<typeof useAcceptInvite>;
}) {
  const [name, setName] = useState(invite.displayName ?? '');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const wrong = invite.hasLogin
      ? null
      : password.length < ADMIN_PASSWORD_MIN
        ? `The password needs at least ${ADMIN_PASSWORD_MIN} characters.`
        : password !== repeat
          ? 'The two passwords are different.'
          : null;
    setProblem(wrong);
    if (wrong) return;
    accept.mutate({
      token,
      displayName: name.trim(),
      ...(invite.hasLogin ? {} : { password }),
    });
  };
  const error = problem ?? (accept.isError ? reason(accept.error) : null);

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="invite-email" className={LABEL}>
          Email
        </label>
        <input
          id="invite-email"
          readOnly
          autoComplete="username"
          value={invite.email}
          className={INPUT}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="invite-name" className={LABEL}>
          Your name
        </label>
        <input
          id="invite-name"
          required
          maxLength={100}
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={INPUT}
        />
      </div>
      {invite.hasLogin ? (
        <p className="text-sm text-white/80">
          You already have a Bustandeen account with this email. The admin panel opens with the same
          password.
        </p>
      ) : (
        <>
          <div className="space-y-1.5">
            <label htmlFor="invite-password" className={LABEL}>
              Choose a password
            </label>
            <PasswordField
              id="invite-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="invite-repeat" className={LABEL}>
              The same password again
            </label>
            <PasswordField
              id="invite-repeat"
              autoComplete="new-password"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
            />
          </div>
        </>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
      <button
        type="submit"
        disabled={accept.isPending || !name.trim()}
        className={`${BTN_PRIMARY} w-full`}
      >
        {accept.isPending ? 'Setting up…' : 'Accept the invitation'}
      </button>
    </form>
  );
}

/** Where the link in an invitation leads (N15). No sign-in: the token after
 *  the # is what opens it, and browsers never send that part to a server. */
export default function AdminInvite() {
  const token = useLocation().hash.slice(1);
  const opened = useOpenedInvite(token);
  const accept = useAcceptInvite();
  const invite = opened.data;

  return (
    <main>
      <AuthShell>
        <Seo
          title="Invitation"
          description="Internal dashboard."
          path="/admin/invite"
          index={false}
        />
        {accept.data ? (
          <>
            <AuthHero
              icon={<CheckCircleIcon className="w-7 h-7" aria-hidden="true" />}
              title="You are an Ansar now"
              subtitle={
                accept.data.firebase === 'linked'
                  ? `Sign in with ${accept.data.email} and the password of your Bustandeen account. No password yet, because you use Google? Choose "Forgot password?" there to set one.`
                  : `Sign in with ${accept.data.email} and the password you just chose.`
              }
            />
            <AuthCard>
              <Link to="/admin" replace className={`${BTN_PRIMARY} w-full`}>
                Go to the sign-in
              </Link>
            </AuthCard>
          </>
        ) : (
          <>
            <AuthHero
              icon={<EnvelopeOpenIcon className="w-7 h-7" aria-hidden="true" />}
              title="Your invitation"
              subtitle={
                invite &&
                (invite.ansarDomain === 'sadaqah'
                  ? 'Help run Bustandeen as an Ansar: check donations and record expenses.'
                  : 'Help run Bustandeen as an Ansar: zikr requests, feedback and announcements.')
              }
            />
            <AuthCard>
              {opened.isLoading && (
                <p role="status" className="text-sm text-white/80">
                  Opening…
                </p>
              )}
              {!token && (
                <ErrorNote>This link is not complete. Open it again from the email.</ErrorNote>
              )}
              {opened.isError && (
                <>
                  <ErrorNote>{reason(opened.error)}</ErrorNote>
                  <button
                    type="button"
                    onClick={() => void opened.refetch()}
                    disabled={opened.isFetching}
                    className={`${BTN_SECONDARY} w-full`}
                  >
                    Try again
                  </button>
                </>
              )}
              {invite && <AcceptForm token={token} invite={invite} accept={accept} />}
            </AuthCard>
          </>
        )}
      </AuthShell>
    </main>
  );
}
