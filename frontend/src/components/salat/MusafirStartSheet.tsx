import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, m as motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  BookOpenIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  ScissorsIcon,
} from '@heroicons/react/24/outline';
import { translateSalatName } from '@bustandeen/core';
import type { PrayerId, PrayerStatus } from '../../hooks/useSalatLog.js';
import { celebrateSmall } from '../../utils/celebrate.js';
import {
  defaultSchool,
  isQasrPrayer,
  PRAYER_ORDER,
  schoolMeta,
  setMusafirSchool,
  startMusafir,
} from '../../utils/musafir.js';
import { planStart, type RunningAnswer } from '../../utils/musafirStart.js';
import { BTN_PRIMARY, BTN_QUIET, DIALOG } from '../bustanStyles.js';
import JourneyFields from '../musafir/JourneyFields.js';
import { chip, FIELD, LABEL } from '../musafir/musafirShared.js';
import SchoolPicker from '../musafir/SchoolPicker.js';
import { offsetDate } from './salatParts.js';
import { Choice, Fold } from './startSheetParts.js';

interface Props {
  /** Today's prayer date. */
  today: string;
  /** Today's five as the tracker shows them. */
  /** `unmarked`: nobody marked it, so a Miss only means that its time passed. */
  marks: { id: string; status: PrayerStatus | 'excused'; unmarked: boolean }[];
  /** Marks a prayer of today as Done, as a tap on the tracker does. */
  markDone: (prayer: PrayerId) => void;
  onClose: () => void;
}

function SheetBody({ today, marks, markDone, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const name = (p: PrayerId) => translateSalatName(p, p, t);
  const statusOf = (p: PrayerId) => {
    const mark = marks.find((m) => m.id === p);
    return !mark || (mark.unmarked && mark.status === 'missed') ? 'pending' : mark.status;
  };

  const [mode, setMode] = useState<'now' | 'earlier'>('now');
  const [answer, setAnswer] = useState<RunningAnswer>('road');
  const [prayedHome, setPrayedHome] = useState<PrayerId[]>([]);
  const plan = planStart(today, statusOf, answer);

  // Said by the person: an earlier start, or no saved place to work it out from.
  const [date, setDate] = useState(today);
  const [last, setLast] = useState<PrayerId | undefined>(
    () =>
      plan?.startAfter ??
      [...PRAYER_ORDER].reverse().find((p) => ['completed', 'kaza'].includes(statusOf(p)))
  );
  const byHand = mode === 'earlier' || !plan;
  const setByHand = (next: 'now' | 'earlier') => {
    if (next === 'earlier' && plan) setLast(plan.startAfter);
    if (next === 'now') setDate(today);
    setMode(next);
  };
  /** Today's prayers that have not come yet cannot be "the last one prayed". */
  const canBeLast = (p: PrayerId) => {
    if (date !== today || !plan || p === last) return true;
    const begun = [...plan.done, ...plan.unmarked, ...(plan.running ? [plan.running] : [])];
    return PRAYER_ORDER.indexOf(p) <= Math.max(-1, ...begun.map((b) => PRAYER_ORDER.indexOf(b)));
  };

  const [destination, setDestination] = useState('');
  const [stay, setStay] = useState(0);
  const [school, setSchool] = useState(() => defaultSchool());
  const meta = schoolMeta(school);
  const bn = i18n.language === 'bn';

  const start = () => {
    if (!byHand && plan) {
      for (const p of plan.unmarked) if (prayedHome.includes(p)) markDone(p);
      if (plan.running && answer === 'home') markDone(plan.running);
    }
    if (school !== defaultSchool()) setMusafirSchool(school);
    startMusafir({
      today,
      startedAt: byHand ? date : today,
      startAfter: byHand ? last : plan?.startAfter,
      destination,
      plannedStay: stay,
      school,
    });
    celebrateSmall();
    toast.success(t('musafir.started', 'Safe travels! Musafir mode is on.'), { duration: 3500 });
    onClose();
  };

  const running = plan?.running ?? null;
  const short = plan?.firstShort ?? null;
  const row = 'flex items-center gap-3 px-3.5 py-2.5 min-h-[44px]';

  return (
    <>
      <p className={`${LABEL} mt-4`}>{t('musafir.startDateLabel', 'When did you set out?')}</p>
      <Choice
        label={t('musafir.startDateLabel', 'When did you set out?')}
        value={mode}
        options={[
          ['now', t('musafir.justNow', 'Just now')],
          ['earlier', t('musafir.earlier', 'Earlier')],
        ]}
        onChange={setByHand}
      />

      {!byHand && plan ? (
        <>
          {plan.done.length + plan.unmarked.length + (running ? 1 : 0) > 0 && (
            <>
              <p className={`${LABEL} mt-4`}>
                {t('musafir.fromTracker', 'From your tracker today')}
              </p>
              <div className="mt-2 rounded-card border border-brand-border overflow-hidden divide-y divide-brand-border">
                {plan.done.length > 0 && (
                  <div className={row}>
                    <CheckCircleIcon className="w-5 h-5 shrink-0 text-brand-emerald" aria-hidden />
                    <span className="flex-1 text-white font-bold text-sm">
                      {plan.done.map(name).join(', ')}
                    </span>
                    <span className="text-white/75 text-xs">{t('musafir.doneHome', 'Marked')}</span>
                  </div>
                )}
                {[...plan.unmarked, ...(running ? [running] : [])].map((p) => {
                  const isRunning = p === running;
                  const question = t('musafir.askHome', '{{prayer}}: did you pray it at home?', {
                    prayer: name(p),
                  });
                  const yes = isRunning ? answer === 'home' : prayedHome.includes(p);
                  return (
                    <div key={p} className="flex gap-3 px-3.5 py-3 bg-brand-gold/[0.08]">
                      <ClockIcon className="w-5 h-5 shrink-0 text-brand-gold" aria-hidden />
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-bold text-sm">{question}</p>
                        <p className="text-white/75 text-xs mt-0.5">
                          {isRunning
                            ? t('musafir.askRunning', 'Its time is running and it is not marked.')
                            : t('musafir.askPassed', 'Its time is over and it is not marked.')}
                        </p>
                        <Choice
                          label={question}
                          value={yes ? 'yes' : 'no'}
                          options={[
                            ['yes', t('musafir.yesDone', 'Yes, mark it Done')],
                            [
                              'no',
                              isRunning
                                ? t('musafir.notYet', 'Not yet')
                                : t('musafir.leaveOpen', 'Leave it as it is'),
                            ],
                          ]}
                          onChange={(v) => {
                            if (isRunning) setAnswer(v === 'yes' ? 'home' : 'road');
                            else
                              setPrayedHome((list) =>
                                v === 'yes' ? [...list, p] : list.filter((x) => x !== p)
                              );
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div className="mt-3 rounded-card border border-brand-emerald/40 bg-brand-emerald/10 px-3.5 py-3 flex gap-3">
            <ScissorsIcon className="w-5 h-5 shrink-0 text-brand-emerald" aria-hidden />
            <div className="flex-1 min-w-0">
              <div role="status">
                <p className="text-white font-bold text-sm">
                  {plan.first
                    ? t('musafir.startsWith', 'Travel starts with {{prayer}}', {
                        prayer: name(plan.first),
                      })
                    : t('musafir.startsTomorrow', 'Travel starts with tomorrow’s Fajr')}
                </p>
                {short && (
                  <p className="text-white/80 text-xs mt-0.5 leading-relaxed">
                    {short === running
                      ? t('musafir.onRoad', 'You pray {{prayer}} on the road, 2 rak’ahs.', {
                          prayer: name(short),
                        })
                      : t('musafir.firstShort', '{{prayer}} is the first you pray as 2 rak’ahs.', {
                          prayer: name(short),
                        })}
                  </p>
                )}
              </div>
              {running && isQasrPrayer(running) && answer !== 'home' && (
                <>
                  <Choice
                    label={t('musafir.rakatFor', 'Rak’ahs for {{prayer}}', {
                      prayer: name(running),
                    })}
                    value={answer}
                    options={[
                      ['road', t('musafir.pray2', '2 rak’ahs')],
                      ['road-full', t('musafir.pray4', '4, in full')],
                    ]}
                    onChange={setAnswer}
                  />
                  <p className="text-white/75 text-xs mt-1.5 leading-relaxed">
                    {t(
                      'musafir.rakatHint',
                      'Its time began at home. 2 is suggested; choose 4 if that is what you follow.'
                    )}
                  </p>
                </>
              )}
              <button
                type="button"
                onClick={() => setByHand('earlier')}
                className="min-h-[44px] -mb-2 text-white/80 text-xs underline underline-offset-2 hover:text-white"
              >
                {t('musafir.setMyself', 'Set it myself')}
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="mt-4">
          {mode === 'earlier' && (
            <label className="block mb-3">
              <span className={LABEL}>{t('musafir.startDay', 'Which day?')}</span>
              <input
                type="date"
                value={date}
                max={today}
                // A forgotten trip can be back-dated up to 60 days.
                min={offsetDate(today, -60)}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v && v <= today && v >= offsetDate(today, -60)) setDate(v);
                }}
                className={FIELD}
              />
            </label>
          )}
          <p className={LABEL} id="musafir-start-last">
            {t('musafir.startAfterLabel', 'Last prayer you prayed at home that day')}
          </p>
          <div
            role="group"
            aria-labelledby="musafir-start-last"
            className="flex flex-wrap gap-1.5 mt-1.5"
          >
            {([undefined, ...PRAYER_ORDER] as const)
              .filter((p) => !p || canBeLast(p))
              .map((p) => (
                <button
                  key={p ?? 'none'}
                  type="button"
                  onClick={() => setLast(p)}
                  aria-pressed={last === p}
                  className={chip(last === p)}
                >
                  {p ? name(p) : t('musafir.startAfterNone', 'None, left before Fajr')}
                </button>
              ))}
          </div>
          <p className="text-white/75 text-xs mt-1.5 leading-relaxed" role="status">
            {last
              ? t('musafir.startAfterHint', 'Shortening starts with the prayer after {{prayer}}.', {
                  prayer: name(last),
                })
              : t(
                  'musafir.startAfterHintNone',
                  'Every prayer of that day counts as a travel prayer.'
                )}
          </p>
        </div>
      )}

      <div className="mt-2 divide-y divide-brand-border">
        <Fold
          Icon={MapPinIcon}
          title={t('musafir.detailsTitle', 'Destination and stay')}
          detail={destination.trim() || t('musafir.detailsHint', 'Optional, you can add it later')}
        >
          <JourneyFields
            destination={destination}
            onDestination={setDestination}
            stay={stay}
            onStay={setStay}
            school={school}
            travelling={false}
          />
        </Fold>
        <Fold
          Icon={BookOpenIcon}
          title={t('musafir.viewTitle', 'The view you follow')}
          detail={bn ? meta.labelBn : meta.label}
        >
          <SchoolPicker school={school} onChange={setSchool} />
        </Fold>
      </div>

      <button type="button" onClick={start} className={`${BTN_PRIMARY} w-full min-h-[48px] mt-3`}>
        <BriefcaseIcon className="w-5 h-5" aria-hidden />
        {t('musafir.start', 'Start my journey')}
      </button>
      <div className="grid grid-cols-2 gap-2 mt-1">
        <Link to="/musafir" className={`${BTN_QUIET} min-h-[44px] !px-2`}>
          {t('musafir.aboutLink', 'Travel guide')}
        </Link>
        <button type="button" onClick={onClose} className={`${BTN_QUIET} min-h-[44px]`}>
          {t('musafir.notNow', 'Not now')}
        </button>
      </div>
    </>
  );
}

/** Starting a journey, from the prayer tracker: it shows what is marked today and asks only
 * about what is not. Nothing is saved before "Start my journey". */
export default function MusafirStartSheet({
  open,
  ready,
  ...props
}: Props & { open: boolean; ready: boolean }) {
  const { t } = useTranslation();
  const { onClose } = props;
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
    };
    window.addEventListener('keydown', onKey);
    panel.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/70 flex items-end sm:items-center justify-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panel}
            tabIndex={-1}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'tween', duration: 0.18, ease: 'easeOut' }}
            className={`${DIALOG} w-full sm:max-w-md max-h-[92dvh] overflow-y-auto outline-none rounded-b-none sm:rounded-b-card px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="musafir-start-title"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-brand-border sm:hidden" />
            <h2 id="musafir-start-title" className="font-display text-xl font-bold text-white">
              {t('musafir.startTitle', 'Starting a journey')}
            </h2>
            {ready ? (
              <SheetBody {...props} />
            ) : (
              <div className="flex justify-center py-12">
                <span className="loading loading-spinner loading-lg text-brand-emerald" />
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
