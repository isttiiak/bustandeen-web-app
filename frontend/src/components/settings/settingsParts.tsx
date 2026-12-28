import { useId, useState, type ReactNode } from 'react';
import type React from 'react';
import { m as motion } from 'framer-motion';
import { Link } from 'react-router';
import { ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { CARD, SECTION_TITLE } from '../bustanStyles.js';
import Switch from '../Switch.js';

export type SvgIcon = (p: { className?: string }) => React.ReactNode;

export { OPTION_ON, OPTION_OFF } from '../bustanStyles.js';
/** A quiet inline button inside a card (Change, Cancel, Clear). */
export const BTN_QUIET =
  'inline-flex items-center gap-1 rounded-control px-2.5 py-1.5 text-xs font-bold text-white/75 hover:text-white hover:bg-brand-surface transition-colors';
/** A destructive action, quiet until confirmed. */
export const BTN_DANGER_QUIET =
  'inline-flex items-center gap-1 rounded-control px-2.5 py-1.5 text-xs font-bold text-red-400 hover:bg-red-500/10 transition-colors';
export const BTN_DANGER =
  'btn-solid inline-flex items-center justify-center gap-1.5 rounded-control px-3 py-1.5 text-xs font-bold text-on-color bg-red-600 hover:bg-red-700 shadow-elev-1 transition-colors disabled:opacity-50';

/** A card with its own heading on one of the small pages. */
export function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${CARD} p-4 sm:p-5 lg:p-6`}
    >
      <h2 className={SECTION_TITLE}>{title}</h2>
      {subtitle && <p className="text-white/75 text-xs mt-1 leading-relaxed">{subtitle}</p>}
      <div className="mt-3">{children}</div>
    </motion.section>
  );
}

/** A heading with one card of rows under it. */
export function SettingsGroup({ title, children }: { title?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={title ? id : undefined}>
      {title && (
        <h2
          id={id}
          className="font-display text-white font-bold text-[15px] mx-1 mb-2 lg:text-lg lg:mb-3"
        >
          {title}
        </h2>
      )}
      <div className={`${CARD} overflow-hidden divide-y divide-brand-border`}>{children}</div>
    </section>
  );
}

const ROW =
  'flex w-full items-center gap-3 min-h-[60px] px-4 py-2.5 lg:gap-4 lg:min-h-[72px] lg:px-6 text-left transition-colors hover:bg-brand-surface/70';

interface RowText {
  Icon: SvgIcon;
  /** The icon's colour; sage unless said. */
  tone?: string;
  title: string;
  detail?: ReactNode;
  /** What is chosen now, in gold under the title. */
  value?: string;
}

function RowBody({ Icon, tone = 'text-brand-emerald', title, detail, value }: RowText) {
  return (
    <>
      <Icon className={`w-5 h-5 shrink-0 ${tone}`} aria-hidden="true" />
      <span className="flex-1 min-w-0">
        <span className="block text-white font-bold text-sm lg:text-base">{title}</span>
        {value && (
          <span className="block text-brand-gold font-semibold text-xs lg:text-[13px] mt-0.5 break-words">
            {value}
          </span>
        )}
        {detail && (
          <span className="block text-white/75 text-xs lg:text-[13px] mt-0.5 leading-snug">
            {detail}
          </span>
        )}
      </span>
    </>
  );
}

/** A row that opens a page. */
export function LinkRow({ to, danger, ...text }: RowText & { to: string; danger?: boolean }) {
  return (
    <Link to={to} className={ROW}>
      {danger ? (
        <>
          <text.Icon className="w-5 h-5 shrink-0 text-red-400" aria-hidden="true" />
          <span className="flex-1 min-w-0 text-red-400 font-bold text-sm">{text.title}</span>
        </>
      ) : (
        <RowBody {...text} />
      )}
      <ChevronRightIcon className="w-4 h-4 shrink-0 text-white/60" aria-hidden="true" />
    </Link>
  );
}

/** A row with a switch at its end; the whole row is the label. */
export function SwitchRow({
  checked,
  onChange,
  tone = 'sage',
  Icon,
  iconTone = 'text-brand-emerald',
  title,
  detail,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  tone?: 'sage' | 'gold' | 'info';
  Icon?: SvgIcon;
  iconTone?: string;
  title: string;
  detail: string;
}) {
  return (
    <label className={`${ROW} cursor-pointer`}>
      {Icon && <Icon className={`w-5 h-5 shrink-0 ${iconTone}`} aria-hidden="true" />}
      <span className="flex-1 min-w-0">
        <span className="block text-white font-bold text-sm lg:text-base">{title}</span>
        <span className="block text-white/75 text-xs lg:text-[13px] mt-0.5 leading-snug">
          {detail}
        </span>
      </span>
      <Switch tone={tone} checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** A row that opens what is under it. */
export function FoldRow({
  open,
  onToggle,
  children,
  ...text
}: RowText & { open: boolean; onToggle: () => void; children: ReactNode }) {
  const id = useId();
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className={ROW}
      >
        <RowBody {...text} />
        <ChevronDownIcon
          className={`w-4 h-4 shrink-0 text-white/60 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div id={id} className="px-4 pb-4 pt-1">
          {children}
        </div>
      )}
    </div>
  );
}

/** A small text button with a longer explanation behind it. */
export function Explain({
  label,
  about,
  children,
}: {
  label: string;
  /** What it explains, for a screen reader (several of them sit on one page). */
  about?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        className="min-h-[44px] px-1 text-brand-emerald text-xs font-semibold underline underline-offset-2"
      >
        {label}
        {about && <span className="sr-only"> {about}</span>}
      </button>
      {open && (
        <div
          id={id}
          className="rounded-control bg-shade/20 px-3 py-2.5 text-white/85 text-xs leading-relaxed whitespace-pre-line"
        >
          {children}
        </div>
      )}
    </div>
  );
}
