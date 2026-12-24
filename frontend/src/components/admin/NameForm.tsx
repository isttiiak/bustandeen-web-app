import { useState, type FormEvent } from 'react';
import { BTN_SECONDARY } from '../bustanStyles.js';
import { ADMIN_INPUT_SM } from './adminParts.js';

/** One name and Save, for an admin's own name and for another's. */
export function NameForm({
  label,
  start,
  busy,
  onSave,
}: {
  label: string;
  start: string;
  busy: boolean;
  onSave: (name: string) => void;
}) {
  const [name, setName] = useState(start);
  const next = name.trim();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (next && next !== start) onSave(next);
  };
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={100}
        aria-label={label}
        className={`${ADMIN_INPUT_SM} min-w-0 flex-1 min-h-[44px]`}
      />
      <button
        type="submit"
        disabled={busy || !next || next === start}
        className={`${BTN_SECONDARY} min-h-[44px]`}
      >
        {busy ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}
