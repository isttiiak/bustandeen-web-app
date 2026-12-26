import {
  useAdminEmailChoices,
  useSetAdminEmailChoices,
  type AdminEmailChoices,
} from '../../hooks/useAdminEmailChoices.js';
import { useAdminStore } from '../../store/useAdminStore.js';
import { CARD } from '../bustanStyles.js';
import { QueryState } from './QueryState.js';

const EMAILS: { name: keyof AdminEmailChoices; label: string; hint: string }[] = [
  {
    name: 'digest',
    label: 'What waits for me, once a day',
    hint: 'Between 8 and 9 in the morning, Bangladesh time. Nothing is sent when nothing waits. The moon reminder on the 29th comes too; for Ramadan, Shawwal and Dhul Hijjah it is always sent.',
  },
  {
    name: 'newDonation',
    label: 'Every new donation, at once',
    hint: "Only the amount. The donor's name stays in the panel.",
  },
  {
    name: 'opsAlerts',
    label: 'When something is broken',
    hint: 'A failed job, unsent emails, a nearly full database or many app errors. Once a day at most.',
  },
];

/** Which emails the panel sends this admin (N2, N13). */
export function EmailChoices() {
  const email = useAdminStore((s) => s.email);
  const query = useAdminEmailChoices();
  const save = useSetAdminEmailChoices();
  const choices = { ...query.data, ...(save.isPending ? save.variables : {}) };

  return (
    <section className={`${CARD} p-4`} aria-labelledby="admin-emails-title">
      <h2 id="admin-emails-title" className="font-display text-lg font-bold text-white">
        Emails to me
      </h2>
      <p className="text-xs text-white/80 break-words">Sent to {email}</p>
      <QueryState query={query} what="your email choices" />
      <ul className="mt-2">
        {EMAILS.filter(({ name }) => choices[name] !== undefined).map(({ name, label, hint }) => (
          <li key={name}>
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 py-2">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary mt-0.5"
                checked={choices[name]}
                disabled={save.isPending}
                onChange={(e) => save.mutate({ [name]: e.target.checked })}
                aria-describedby={`admin-email-${name}`}
              />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-white">{label}</span>
                <span id={`admin-email-${name}`} className="block text-xs text-white/80">
                  {hint}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
