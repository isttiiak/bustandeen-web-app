import type { Dispatch, SetStateAction } from 'react';
import {
  type NotSetMode,
  type UpdateAudience,
  type UpdateEmailAudience,
} from '../../hooks/useAdminUpdateEmails.js';
import { ADMIN_INPUT_SM } from './adminParts.js';

type Setter<T> = Dispatch<SetStateAction<T>>;

/** Who gets an update email: a group (brothers, sisters, all), or typed addresses. */
export function UpdateRecipients({
  audience,
  mode,
  setMode,
  aud,
  setAud,
  notSetMode,
  setNotSetMode,
  selected,
  setSelected,
  customText,
  setCustomText,
  validEmails,
  invalidEmails,
}: {
  audience: UpdateEmailAudience | undefined;
  mode: 'group' | 'custom';
  setMode: Setter<'group' | 'custom'>;
  /** Null until one is chosen. */
  aud: Exclude<UpdateAudience, 'custom'> | null;
  setAud: Setter<Exclude<UpdateAudience, 'custom'> | null>;
  notSetMode: NotSetMode;
  setNotSetMode: Setter<NotSetMode>;
  selected: Set<string>;
  setSelected: Setter<Set<string>>;
  customText: string;
  setCustomText: (text: string) => void;
  validEmails: string[];
  invalidEmails: string[];
}) {
  const toggle = (uid: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });

  const radio =
    'flex items-center gap-2 px-3 py-2 rounded-control border text-sm cursor-pointer transition-colors';

  return (
    <>
      <div className="flex gap-2">
        {(
          [
            ['group', 'Choose a group'],
            ['custom', 'Custom recipients'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              mode === m
                ? 'bg-brand-emerald/20 border-brand-emerald/40 text-brand-emerald'
                : 'bg-brand-surface/50 border-brand-border text-white/70 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'custom' && (
        <div>
          <textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            rows={3}
            placeholder="name@example.com, another@example.com"
            aria-label="Recipient emails"
            className={`${ADMIN_INPUT_SM} w-full`}
          />
          <p className="text-[11px] mt-1 text-white/70">
            Separate addresses with commas. {validEmails.length} valid
            {invalidEmails.length > 0 && (
              <span className="text-red-300">
                {' '}
                · not an email: {invalidEmails.slice(0, 5).join(', ')}
              </span>
            )}
          </p>
        </div>
      )}

      {mode === 'group' && (
        <>
          <div>
            <p className="text-white/70 text-[11px] font-bold uppercase tracking-wide mb-1.5">
              Send to
            </p>
            <div className="grid sm:grid-cols-3 gap-2">
              {(['brother', 'sister', 'all'] as const).map((a) => (
                <label
                  key={a}
                  className={`${radio} ${aud === a ? 'border-brand-emerald/50 bg-brand-emerald/15 text-white' : 'border-brand-border text-white/70'}`}
                >
                  <input
                    type="radio"
                    name="audience"
                    checked={aud === a}
                    onChange={() => setAud(a)}
                    className="radio radio-xs"
                  />
                  <span>
                    {a === 'brother' ? 'Brothers' : a === 'sister' ? 'Sisters' : 'All'}
                    {audience && (
                      <span className="text-white/70">
                        {' '}
                        (
                        {a === 'brother'
                          ? audience.brothers
                          : a === 'sister'
                            ? audience.sisters
                            : audience.brothers + audience.sisters}
                        )
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-white/70 text-[11px] font-bold uppercase tracking-wide mb-1.5">
              Accounts with no brother/sister set{audience ? ` (${audience.notSet})` : ''}
            </p>
            <div className="grid sm:grid-cols-3 gap-2">
              {(
                [
                  ['skip', 'Skip them'],
                  ['include', 'Include all'],
                  ['selected', 'Choose from the list'],
                ] as const
              ).map(([m, label]) => (
                <label
                  key={m}
                  className={`${radio} ${notSetMode === m ? 'border-brand-emerald/50 bg-brand-emerald/15 text-white' : 'border-brand-border text-white/70'}`}
                >
                  <input
                    type="radio"
                    name="notset"
                    checked={notSetMode === m}
                    onChange={() => setNotSetMode(m)}
                    className="radio radio-xs"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            {notSetMode === 'selected' && audience && (
              <div className="mt-2 rounded-control border border-brand-border bg-shade/20 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-white/70">{selected.size} selected</span>
                  <span className="flex gap-3">
                    <button
                      className="text-brand-emerald"
                      onClick={() => setSelected(new Set(audience.notSetUsers.map((u) => u.uid)))}
                    >
                      Select all
                    </button>
                    <button className="text-white/70" onClick={() => setSelected(new Set())}>
                      None
                    </button>
                  </span>
                </div>
                {audience.notSetUsers.length === 0 ? (
                  <p className="text-white/70 text-xs">Everyone has a gender set.</p>
                ) : (
                  <ul className="max-h-56 overflow-y-auto divide-y divide-white/5">
                    {audience.notSetUsers.map((u) => (
                      <li key={u.uid}>
                        <label className="flex items-center gap-2 py-1.5 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            className="w-4 h-4 accent-brand-emerald"
                            checked={selected.has(u.uid)}
                            onChange={() => toggle(u.uid)}
                          />
                          <span className="text-white/70 truncate">
                            {u.name || '(no name)'} <span className="text-white/70">{u.email}</span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
                {audience.notSetListTruncated && (
                  <p className="text-white/70 text-[11px]">
                    Showing the first {audience.notSetUsers.length}. Use Include all to reach
                    everyone.
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
