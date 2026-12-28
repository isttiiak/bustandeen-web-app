import { useState } from 'react';
import { BTN_SECONDARY } from '../bustanStyles.js';
import AdminDialog from './AdminDialog.js';
import { ADMIN_INPUT_SM } from './adminParts.js';
import { Choice } from './Choice.js';

const DELETED = [
  'Their profile and sign-in',
  'Zikr, prayers, kaza, fasting, Quran, hifz, adhkar and Rayhanah',
  'Friends, reminders and notes',
];
// What purgeAccountData (backend user.service.ts) leaves behind.
const KEPT = [
  'Donations, with what they typed on the form, no longer linked to them',
  'The text of their messages, without name and email',
  'Zikr suggestions, without their account',
  'This deletion in the audit log, with your reason',
];

/** 0 = now. The other waits are the server's (adminUserDeleteLaterSchema). */
const WAITS = [
  ['0', 'Now, for good'],
  ['7', 'After 7 days'],
  ['15', 'After 15 days'],
  ['30', 'After 30 days'],
] as const;

/** Deleting a person, now or after a wait: their email typed by hand is the yes. */
export function DeleteUserDialog({
  email,
  uid,
  closed = false,
  onCancel,
  onDelete,
}: {
  email: string;
  uid: string;
  /** Already closed and waiting: what is left is deleting it now. */
  closed?: boolean;
  onCancel: () => void;
  onDelete: (reason: string, days: number) => void;
}) {
  const [typed, setTyped] = useState('');
  const [reason, setReason] = useState('');
  const [wait, setWait] = useState<(typeof WAITS)[number][0]>('0');
  const days = Number(wait);
  // An account without an email is named by its uid.
  const name = email || uid;
  const matches = typed.trim().toLowerCase() === name.toLowerCase();

  return (
    <AdminDialog title="Delete this account?" onClose={onCancel} wide>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (matches) onDelete(reason.trim(), days);
        }}
        className="space-y-3 text-sm text-white/80"
      >
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <h3 className="font-bold text-red-400">Deleted</h3>
            <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
              {DELETED.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-bold text-white">Kept</h3>
            <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
              {KEPT.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
        {!closed && (
          <Choice label="When to delete it" value={wait} options={WAITS} onChange={setWait} />
        )}
        <p>
          {days
            ? `The account closes now: they cannot use it, friends do not see it and it gets no update emails. It is deleted after ${days} days. Until then you can keep it, they cannot.`
            : 'This cannot be undone.'}
        </p>
        <label className="block space-y-1">
          <span>
            Type <strong className="text-white break-all">{name}</strong> to confirm
          </span>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className={`${ADMIN_INPUT_SM} w-full`}
          />
        </label>
        <div className="space-y-1">
          <label htmlFor="delete-reason">Reason for deleting (optional)</label>
          <input
            id="delete-reason"
            value={reason}
            aria-describedby="delete-reason-note"
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            className={`${ADMIN_INPUT_SM} w-full`}
          />
          <p id="delete-reason-note" className="text-white/70 text-xs">
            It stays in the audit log, so leave out names and emails.
          </p>
        </div>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className={`${BTN_SECONDARY} flex-1 justify-center`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!matches}
            className="flex-1 min-h-[44px] px-4 rounded-control text-sm font-bold bg-red-400/15 border border-red-400/50 text-red-400 hover:bg-red-400/25 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {days ? `Close, delete after ${days} days` : 'Delete for good'}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}
