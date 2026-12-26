import { useEffect, useState } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { ClockIcon } from '@heroicons/react/24/outline';
import { adminAuth } from '../../adminFirebase.js';
import { confirmAdminSession } from '../../lib/adminSession.js';
import { useAdminReauthStore } from '../../store/useAdminReauthStore.js';
import { ADMIN_SESSION_MS, sessionPhase } from '../../utils/adminSessionTime.js';
import { BTN_SMALL } from './adminParts.js';

/** Says, 10 minutes ahead, that the 12-hour session is about to end, and lets
 *  the admin carry on with their password. */
export default function AdminSessionEnding() {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Called for every new token, so also after a password was entered again.
  useEffect(
    () =>
      onIdTokenChanged(adminAuth, (user) => {
        if (!user) return setEndsAt(null);
        user
          .getIdTokenResult()
          .then((token) => {
            setNow(Date.now());
            setEndsAt(Date.parse(token.authTime) + ADMIN_SESSION_MS);
          })
          .catch(() => {
            /* no token now: the next request says what is wrong */
          });
      }),
    []
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const phase = sessionPhase(endsAt, now);

  // Time is up by this device's clock, which may be wrong: the server decides.
  useEffect(() => {
    if (phase === 'over' && adminAuth.currentUser) void confirmAdminSession(adminAuth.currentUser);
  }, [phase]);

  if (phase !== 'ending' || endsAt === null) return null;
  const time = new Date(endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="border-b border-brand-gold/40 bg-brand-gold/10">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p role="status" className="flex items-center gap-2 text-sm text-white">
          <ClockIcon className="w-5 h-5 shrink-0 text-brand-gold" aria-hidden="true" />
          Your session ends at {time}. Enter your password to carry on.
        </p>
        <button
          type="button"
          onClick={() => void useAdminReauthStore.getState().request('stay')}
          className={`${BTN_SMALL} min-h-[44px]`}
        >
          Stay signed in
        </button>
      </div>
    </div>
  );
}
