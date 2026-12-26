import type { ReactNode } from 'react';
import type { CalendarEvent } from '../../utils/calendarEvents.js';
import { EVENT_DOT } from './MonthGrid.js';

/** A labelled fact in the calendar's arch. */
export function Fact({
  label,
  children,
  wide,
  testId,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
  testId?: string;
}) {
  return (
    <div
      className={`rounded-control border border-brand-border bg-brand-deep/70 px-3 py-2 ${wide ? 'col-span-2' : ''}`}
      data-testid={testId}
    >
      <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">{label}</p>
      <div className="text-sm font-bold text-white leading-snug mt-0.5">{children}</div>
    </div>
  );
}

/** One kind of event in the legend. */
export function LegendItem({ type, label }: { type: CalendarEvent['type']; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={`w-2 h-2 ${EVENT_DOT[type]}`} />
      {label}
    </span>
  );
}
