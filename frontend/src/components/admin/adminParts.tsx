import type { ComponentType, ReactNode } from 'react';

// T3.2 Admin pages (staff only, English only) in the Bustan Arch design: the
// arch hero on Home, a compact title row on every other screen, then theme
// cards. Shared so every admin page keeps the same header, inputs and status
// pills in both themes.

/** A compact text input/select for filters and inline forms. */
export const ADMIN_INPUT_SM =
  'px-3 py-2 rounded-control bg-brand-surface border border-brand-border text-white text-sm placeholder:text-white/70 focus:outline-none focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/30 transition-colors';

/** A small filter/sort chip; pair with OPTION_ON / OPTION_OFF. */
export const OPTION_CHIP =
  'inline-flex items-center gap-1.5 rounded-control border px-3 py-1.5 text-xs font-bold transition-colors';

/** Small pill for a status or role. */
const PILL = 'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold';
export const PILL_GOLD = `${PILL} bg-brand-gold/15 text-brand-gold`;
export const PILL_EMERALD = `${PILL} bg-brand-emerald/15 text-brand-emerald`;
export const PILL_RED = `${PILL} bg-red-400/15 text-red-400`;
export const PILL_MUTED = `${PILL} bg-brand-surface text-white/80 border border-brand-border`;

/** A quiet small button (row actions, pagination). */
export const BTN_SMALL =
  'inline-flex items-center justify-center gap-1.5 rounded-control px-3 py-1.5 text-xs font-bold text-white/80 hover:text-white bg-brand-surface border border-brand-border hover:border-brand-emerald/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
/** A destructive small button. */
export const BTN_DANGER =
  'inline-flex items-center justify-center gap-1.5 rounded-control px-3 py-1.5 text-xs font-bold text-red-400 bg-red-400/10 border border-red-400/30 hover:bg-red-400/15 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

/** The title row of every screen but Home: small, so the work starts high up. */
export function AdminTitle({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex items-start gap-3">
      <Icon className="w-6 h-6 mt-1 shrink-0 text-brand-emerald" aria-hidden="true" />
      <div className="min-w-0">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight break-words">
          {title}
        </h1>
        {subtitle && <div className="text-white/80 text-sm mt-1 leading-relaxed">{subtitle}</div>}
        {children}
      </div>
    </header>
  );
}

/** The arch hero of Home: title and one line. */
export function AdminHero({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) {
  return (
    <section className="rounded-arch border border-brand-border bg-gradient-to-b from-hero to-brand-deep shadow-hero px-6 pt-8 pb-5 sm:px-8 text-center">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
        {title}
      </h1>
      {subtitle && <div className="text-white/80 text-sm mt-2 leading-relaxed">{subtitle}</div>}
    </section>
  );
}

/** Around a wide table: it scrolls sideways inside its box, also with the
 *  arrow keys (a box that scrolls has to be reachable by keyboard). */
export function TableScroll({ label, children }: { label: string; children: ReactNode }) {
  return (
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- a scrolling region must take focus to be scrolled by keyboard
    <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto">
      {children}
    </div>
  );
}
