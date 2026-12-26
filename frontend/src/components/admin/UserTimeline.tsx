import { useState } from 'react';
import { Link } from 'react-router';
import { useAdminUserTimeline, type UserEvent } from '../../hooks/useAdminUsers.js';
import { auditActionLabel } from '../../utils/adminAuditLabels.js';
import { CARD } from '../bustanStyles.js';
import { BTN_SMALL } from './adminParts.js';
import { QueryState } from './QueryState.js';

const EMAIL = {
  welcome: 'Welcome email',
  reengagement: 'Re-engagement email',
  custom: 'Custom email',
  update: 'Update email',
};
const PAGES: Partial<Record<UserEvent['kind'], string>> = {
  donation: '/admin/sadaqah',
  zikr: '/admin/zikr-requests',
  feedback: '/admin/feedback',
};
const FIRST = 15;

function inWords(e: UserEvent): string {
  switch (e.kind) {
    case 'joined':
      return 'Joined';
    case 'lastActive':
      return 'Last seen in the app';
    case 'email':
      return `${EMAIL[e.email ?? 'custom']}${e.title ? `: ${e.title}` : ''}`;
    case 'feedback':
      return `Wrote to us (${e.title})`;
    case 'zikr':
      return `Asked for a zikr: ${e.title}`;
    case 'donation':
      return `Donated ${e.amount?.toLocaleString()} BDT`;
    case 'admin':
      return auditActionLabel(e.action ?? '');
  }
}

/** Everything between this person and the team (N5). Never their worship. */
export function UserTimeline({ uid }: { uid: string }) {
  const query = useAdminUserTimeline(uid);
  const [all, setAll] = useState(false);
  const events = query.data ?? [];
  return (
    <section className="space-y-3" aria-labelledby="timeline-title">
      <div>
        <h2
          id="timeline-title"
          className="font-bold text-sm uppercase tracking-widest text-white/80"
        >
          Timeline
        </h2>
        <p className="text-xs text-white/70">
          Emails, messages, requests, admin actions, and donations kept in the account with a name.
        </p>
      </div>
      <div className={`${CARD} p-4 space-y-3`}>
        <QueryState query={query} what="the timeline" />
        {events.length > 0 && (
          <ul className="divide-y divide-brand-border/60 text-sm">
            {(all ? events : events.slice(0, FIRST)).map((e, i) => {
              const page = e.id && PAGES[e.kind];
              return (
                <li key={i} className="py-2 first:pt-0 last:pb-0">
                  <p className="text-white break-words">
                    {page ? (
                      <Link to={`${page}?id=${e.id}`} className="underline underline-offset-2">
                        {inWords(e)}
                      </Link>
                    ) : (
                      inWords(e)
                    )}
                    {e.status && <span className="text-white/70">, {e.status}</span>}
                  </p>
                  <p className="text-xs text-white/70 break-all">
                    {new Date(e.at).toLocaleString()}
                    {e.by !== undefined && `, ${e.by ?? 'sender not recorded'}`}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        {!all && events.length > FIRST && (
          <button type="button" onClick={() => setAll(true)} className={BTN_SMALL}>
            Show all {events.length}
          </button>
        )}
      </div>
    </section>
  );
}
