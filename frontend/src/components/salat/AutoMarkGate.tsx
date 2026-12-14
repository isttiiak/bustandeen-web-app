import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { ClockIcon } from '@heroicons/react/24/outline';
import { PRAYER_META, translateSalatName, ymdNoon } from '@bustandeen/core';
import { useCycleSummary, useIsFemale } from '../../hooks/useCycle.js';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import { useLiveDay } from '../../hooks/useLiveDay.js';
import {
  useAnswerCheckIn,
  useSalatAuto,
  useSetSalatAuto,
  type AutoMark,
  type CheckIn,
} from '../../hooks/useSalatAuto.js';
import type { PrayerId } from '../../hooks/useSalatLog.js';
import {
  FARD,
  editKey,
  tapCell,
  toChanges,
  viewCheckIn,
  type Cell,
  type CheckInView,
  type Edits,
} from '../../utils/autoCheckIn.js';
import { formatLocaleDate, formatLocaleNumber } from '../../utils/localeDate.js';
import { closedPrayers, salatOpenDay, salatToday } from '../../utils/salatDay.js';
import { refreshZikrCounts } from '../../utils/refreshZikrCounts.js';
import { getAutoCountDhikr } from '../../utils/salatPrefs.js';
import { BTN_PRIMARY, BTN_QUIET, BTN_SECONDARY, DIALOG } from '../bustanStyles.js';

/** Changes each time a prayer's time is over. */
const windowsNow = () => `${salatToday()}|${salatOpenDay()}|${closedPrayers().join(',')}`;

/**
 * "Auto-mark prayers" across the app. While it is on, an open screen follows the prayer
 * times, the zikr counter follows what was added, and a check-in covers the app until it is
 * answered (owner, 2026-12-14). Nothing at all for anyone who does not use the mode.
 */
export default function AutoMarkGate() {
  const qc = useQueryClient();
  const { data, isFetchedAfterMount } = useSalatAuto(true);
  const auto = data?.autoMark;
  const on = auto?.on === true;

  const windows = useLiveDay(windowsNow);
  const shown = useRef(windows);
  useEffect(() => {
    if (shown.current === windows) return;
    shown.current = windows;
    if (on) void qc.invalidateQueries({ queryKey: ['salat'] });
  }, [windows, on, qc]);

  const rev = isFetchedAfterMount && on ? auto.rev : null;
  const counts = on && (auto.tasbeeh || auto.ayatulKursi);
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (rev === null || rev === seen.current) return;
    const first = seen.current === null;
    seen.current = rev;
    if (counts && getAutoCountDhikr()) void refreshZikrCounts(qc);
    if (first) return;
    for (const key of ['log', 'analytics', 'debt'])
      void qc.invalidateQueries({ queryKey: ['salat', key] });
  }, [rev, counts, qc]);

  // Only an answer of this visit may cover the app, never one kept on the device.
  if (!isFetchedAfterMount || !auto?.checkInDue || !data?.checkIn) return null;
  return <CheckInGate key={data.checkIn.due} auto={auto} checkIn={data.checkIn} />;
}

function CheckInGate({ auto, checkIn }: { auto: AutoMark; checkIn: CheckIn }) {
  const isFemale = useIsFemale();
  const discreet = useDiscreet();
  const cycle = useCycleSummary();
  const { mutate: answer } = useAnswerCheckIn();
  // Her excused prayers must be known first, or it would ask about them.
  const ready = !isFemale || cycle.isSuccess;
  const view = useMemo(() => {
    const days = cycle.data?.excusedDays ?? [];
    return viewCheckIn(checkIn, new Map(days.map((d) => [d.date, d.excused])), discreet);
  }, [checkIn, cycle.data, discreet]);

  // Every prayer is their own or excused: there is nothing to ask.
  const skip = ready && view.empty;
  useEffect(() => {
    if (skip) answer({ due: checkIn.due, changes: [] });
  }, [skip, answer, checkIn.due]);

  return ready && !skip ? <CheckInDialog auto={auto} due={checkIn.due} view={view} /> : null;
}

const CELL: Record<Exclude<Cell, 'ask'>, { label: string; className: string }> = {
  done: {
    label: 'salatTracker.done',
    className: 'bg-brand-emerald/10 border-brand-emerald text-brand-emerald',
  },
  kaza: {
    label: 'salatTracker.kaza',
    className: 'bg-brand-gold/20 border-brand-gold text-brand-gold',
  },
  missed: { label: 'salatTracker.miss', className: 'bg-red-400/15 border-red-400 text-red-400' },
  open: { label: 'salatTracker.notLogged', className: 'border-transparent text-white/60' },
  excused: { label: 'home.excused', className: 'border-transparent text-white/60' },
};

function CheckInDialog({ auto, due, view }: { auto: AutoMark; due: string; view: CheckInView }) {
  const { t } = useTranslation();
  const answer = useAnswerCheckIn();
  const turnOff = useSetSalatAuto();
  const [grid, setGrid] = useState(false);
  const [edits, setEdits] = useState<Edits>(new Map());
  // A failed save must not lock the app: then it can be answered on the next visit.
  const [failed, setFailed] = useState(false);
  const [later, setLater] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const busy = answer.isPending || turnOff.isPending;

  // The app behind is neither readable nor reachable while this asks.
  useEffect(() => {
    if (later) return;
    const root = document.getElementById('root');
    root?.setAttribute('inert', '');
    return () => root?.removeAttribute('inert');
  }, [later]);
  useEffect(() => title.current?.focus(), [grid]);
  if (later) return null;

  const num = formatLocaleNumber;
  const dayMonth = (ymd: string) =>
    formatLocaleDate(ymdNoon(ymd), { day: 'numeric', month: 'long' });
  const before = view.days.filter((d) => d.date < due);
  const waitingDays = view.days.length - before.length;
  const from = before[0]?.date;
  const to = before[before.length - 1]?.date;
  const changes = toChanges(edits);
  const missed = changes.filter((c) => c.status === 'missed').length;
  const onError = () => {
    setFailed(true);
    toast.error(t('autoMark.saveFailed'));
  };

  const send = () =>
    answer.mutate(
      { due, changes },
      {
        onSuccess: () => {
          const again = t('autoMark.checkIn.again', { count: auto.every, n: num(auto.every) });
          toast.success(
            [
              changes.length > 0
                ? t('autoMark.checkIn.saved')
                : t('autoMark.checkIn.alhamdulillah'),
              missed > 0 && t('autoMark.checkIn.kazaAdded', { count: missed, n: num(missed) }),
              again,
            ]
              .filter(Boolean)
              .join(' '),
            { duration: 5000 }
          );
        },
        onError,
      }
    );
  const off = () =>
    turnOff.mutate(
      {
        on: false,
        place: auto.place,
        tasbeeh: auto.tasbeeh,
        ayatulKursi: auto.ayatulKursi,
        every: auto.every,
      },
      { onSuccess: () => toast.success(t('autoMark.offToast')), onError }
    );

  return createPortal(
    <div className="fixed inset-0 z-[90] bg-brand-void overflow-y-auto overscroll-contain">
      <div className="min-h-full grid place-items-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="check-in-title"
          data-testid="auto-check-in"
          className={`${DIALOG} w-full max-w-lg p-5 space-y-5`}
        >
          <div className="space-y-2">
            <h2
              id="check-in-title"
              ref={title}
              tabIndex={-1}
              className="font-display text-white font-bold text-xl focus:outline-none"
            >
              {t('autoMark.checkIn.title')}
            </h2>
            {view.marked > 0 && from && to && (
              <p className="text-white/75 text-sm leading-relaxed">
                {from === to
                  ? t('autoMark.checkIn.markedOn', {
                      count: view.marked,
                      n: num(view.marked),
                      date: dayMonth(from),
                    })
                  : t('autoMark.checkIn.marked', {
                      count: view.marked,
                      n: num(view.marked),
                      from: dayMonth(from),
                      to: dayMonth(to),
                    })}
              </p>
            )}
            {view.waiting > 0 && (
              <p className="flex gap-2 text-brand-gold text-sm leading-relaxed">
                <ClockIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {t('autoMark.checkIn.waiting', {
                    n: num(view.waiting),
                    count: waitingDays,
                    days: num(waitingDays),
                  })}
                </span>
              </p>
            )}
          </div>

          {grid ? (
            <>
              <div>
                <p className="text-white/75 text-xs mb-2">{t('autoMark.checkIn.tapHint')}</p>
                <div className="max-h-[50vh] overflow-y-auto overscroll-contain -mx-2 px-2">
                  <table className="w-full table-fixed border-separate border-spacing-1">
                    <thead>
                      <tr>
                        <td className="w-12" />
                        {FARD.map((p) => (
                          <th
                            key={p}
                            scope="col"
                            className="text-white/75 text-[11px] font-semibold pb-1"
                          >
                            {name(p, t)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {view.days.map(({ date, cells }) => {
                        const label = formatLocaleDate(ymdNoon(date), {
                          weekday: 'short',
                          day: 'numeric',
                        });
                        return (
                          <tr key={date}>
                            <th
                              scope="row"
                              className="text-left text-white/75 text-xs font-semibold"
                            >
                              {label}
                            </th>
                            {FARD.map((p) => {
                              const key = editKey(date, p);
                              const asked = cells[p] === 'ask';
                              const state =
                                cells[p] === 'ask' ? (edits.get(key) ?? 'done') : cells[p];
                              const style = CELL[state as Exclude<Cell, 'ask'>];
                              const box = `min-h-11 w-full flex items-center justify-center rounded-control border px-0.5 text-[11px] font-bold leading-tight text-center ${style.className}`;
                              const quiet = state === 'open' || state === 'excused';
                              return (
                                <td key={p}>
                                  {asked ? (
                                    <button
                                      type="button"
                                      onClick={() => setEdits((e) => tapCell(e, key))}
                                      aria-label={`${label}, ${name(p, t)}: ${t(style.label)}`}
                                      className={box}
                                    >
                                      {t(style.label)}
                                    </button>
                                  ) : (
                                    <span className={box}>
                                      {quiet ? (
                                        <>
                                          <span aria-hidden="true">–</span>
                                          <span className="sr-only">{t(style.label)}</span>
                                        </>
                                      ) : (
                                        t(style.label)
                                      )}
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <button type="button" disabled={busy} onClick={send} className={BTN_PRIMARY}>
                  {changes.length > 0
                    ? t('autoMark.checkIn.save', {
                        count: changes.length,
                        n: num(changes.length),
                      })
                    : t('autoMark.checkIn.allRight')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setGrid(false);
                    setEdits(new Map());
                  }}
                  className={BTN_QUIET}
                >
                  {t('autoMark.checkIn.back')}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <button type="button" disabled={busy} onClick={send} className={BTN_PRIMARY}>
                  {t('autoMark.checkIn.yes')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setGrid(true)}
                  className={BTN_SECONDARY}
                >
                  {t('autoMark.checkIn.some')}
                </button>
                <button type="button" disabled={busy} onClick={off} className={BTN_QUIET}>
                  {t('autoMark.checkIn.turnOff')}
                </button>
              </div>
              <p className="text-white/70 text-xs leading-relaxed">
                {view.waiting > 0
                  ? t('autoMark.checkIn.offNoteWaiting')
                  : t('autoMark.checkIn.offNote')}
              </p>
            </>
          )}
          {failed && (
            <button type="button" onClick={() => setLater(true)} className={`${BTN_QUIET} w-full`}>
              {t('autoMark.checkIn.later')}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

const name = (p: PrayerId, t: ReturnType<typeof useTranslation>['t']) =>
  translateSalatName(p, PRAYER_META.find((m) => m.id === p)?.name ?? p, t);
