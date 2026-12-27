import React from 'react';
import { Link } from 'react-router';

export interface TabNavItem {
  label: string;
  /** Route for inactive tabs; the active tab renders as a static pill. */
  to: string;
  active?: boolean;
  /** Optional click interceptor for inactive tabs (e.g. guest dialogs). */
  onClick?: () => void;
}

/** Segmented control classes, shared with QuranTabNav: the room we are in is a
 * solid sage pill, the others are quiet words on the track. */
export const SEGMENT = {
  track: 'flex gap-1 rounded-control p-1 border border-brand-border bg-shade/10',
  active: 'rounded-lg bg-brand-emerald-dim text-on-color font-bold shadow-elev-1',
  idle: 'rounded-lg text-white/75 font-semibold hover:text-white hover:bg-brand-deep/60 transition-colors',
};

/** Centred both ways: 44px tall on phones (audit T3.5); a plain
 * inline-block left its word at the top. */
const PILL =
  'flex-1 inline-flex items-center justify-center text-center text-xs min-h-[44px] sm:min-h-[36px] whitespace-nowrap px-3';

/**
 * The Counter/Analytics (or Tracker/Analytics) pill switcher used at the top
 * of the zikr and salat pages. One shared component so spacing, width, and
 * styling stay identical everywhere.
 */
export default function TabNav({ items }: { items: TabNavItem[] }) {
  return (
    <div className={`${SEGMENT.track} max-w-xs`}>
      {items.map((item) =>
        item.active ? (
          <span key={item.label} aria-current="page" className={`${PILL} ${SEGMENT.active}`}>
            {item.label}
          </span>
        ) : item.onClick ? (
          <button key={item.label} onClick={item.onClick} className={`${PILL} ${SEGMENT.idle}`}>
            {item.label}
          </button>
        ) : (
          <Link key={item.label} to={item.to} className={`${PILL} ${SEGMENT.idle}`}>
            {item.label}
          </Link>
        )
      )}
    </div>
  );
}
