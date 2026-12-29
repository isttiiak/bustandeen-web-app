import { useState, type ReactNode } from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { OPTION_OFF, OPTION_ON } from '../bustanStyles.js';

/** Two answers side by side. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2 mt-2">
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`min-h-[44px] rounded-control border px-2 py-2 text-[13px] font-bold leading-tight transition-colors ${
            value === id ? OPTION_ON : OPTION_OFF
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** A line that opens what is under it. */
export function Fold({
  Icon,
  title,
  detail,
  children,
}: {
  Icon: typeof ChevronDownIcon;
  title: string;
  detail: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full min-h-[52px] flex items-center gap-3 px-1 py-1.5 text-left"
      >
        <Icon className="w-5 h-5 shrink-0 text-brand-gold" aria-hidden />
        <span className="flex-1 min-w-0">
          <span className="block text-white font-bold text-sm">{title}</span>
          <span className="block text-white/75 text-xs mt-0.5">{detail}</span>
        </span>
        <ChevronDownIcon
          className={`w-4 h-4 shrink-0 text-white/60 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {open && <div className="pb-3 pt-1">{children}</div>}
    </div>
  );
}
