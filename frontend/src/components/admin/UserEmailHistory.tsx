import { CARD } from '../bustanStyles.js';
import { useAdminUserEmails, type UserEmailKind } from '../../hooks/useAdminUsers.js';
import { QueryState } from './QueryState.js';

const KIND: Record<UserEmailKind, string> = {
  welcome: 'Welcome email',
  reengagement: 'Re-engagement email',
  custom: 'Custom email',
};

/** What was already sent to this person, so nobody writes twice. */
export function UserEmailHistory({ uid }: { uid: string }) {
  const query = useAdminUserEmails(uid);
  return (
    <section className="space-y-3" aria-labelledby="email-history-title">
      <h2
        id="email-history-title"
        className="font-bold text-sm uppercase tracking-widest text-white/80"
      >
        Emails sent
      </h2>
      <div className={`${CARD} p-4`}>
        <QueryState
          query={query}
          what="the emails sent"
          empty={query.data?.length === 0 && 'No welcome, re-engagement or custom email yet.'}
        />
        {!!query.data?.length && (
          <ul className="divide-y divide-brand-border/60 text-sm">
            {query.data.map((e) => (
              <li
                key={`${e.kind}-${e.sentAt}`}
                className="py-2 first:pt-0 last:pb-0 flex flex-wrap justify-between gap-x-4 gap-y-0.5"
              >
                <span className="text-white">{KIND[e.kind]}</span>
                <span className="text-white/70 break-all">
                  {new Date(e.sentAt).toLocaleString()}, {e.sentBy ?? 'sender not recorded'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
