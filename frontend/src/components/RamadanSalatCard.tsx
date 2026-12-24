import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { m as motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import {
  useSalatLog,
  useUpdatePrayer,
  type PrayerId,
  type PrayerStatus,
  type NaflType,
} from '../hooks/useSalatLog.js';
import { useNaflDay, useUpdateNaflDay } from '../hooks/useNafl.js';
import { translateSalatName, getTrackingDay } from '@bustandeen/core';
import { useZikrStore } from '../store/useZikrStore.js';
import {
  getTasbihMode,
  tasbihModeMeta,
  tasbihDeltas,
  AYATUL_KURSI_ZIKR,
  getAutoCountDhikr,
  wasDhikrCredited,
  setDhikrCredited,
} from '../utils/salatPrefs.js';
import { excusedShownAs, useDiscreet } from '../hooks/useDiscreet.js';
import { celebrateSmall, celebrateAllPrayers } from '../utils/celebrate.js';
import { formatLocaleNumber } from '../utils/localeDate.js';
import {
  BookOpenIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  MinusIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { CrescentIcon, MosqueIcon, PrayerGlyph, TasbihIcon } from './icons/IslamicIcons.js';
import { CARD, SECTION_TITLE } from './bustanStyles.js';
import ExcusedPrayerRow from './salat/ExcusedPrayerRow.js';
import { MIN_RAKAT, naflChoices, suggestedRakat } from './salat/salatParts.js';

/**
 * The salat tracker, inlined into /ramadan.
 *
 * Istiak's principle for the month: fewer clicks, no navigation. Leaving
 * /ramadan to mark Fajr and losing your scroll position is exactly the friction
 * Ramadan should not have. This is a COMPACT view over the very same hooks and
 * the same server rows as /salat — not a copy of the data — so anything logged
 * here shows up there and vice versa, including the tasbīḥ → dhikr wiring. Nafl
 * alone is counted from Maghrib to Maghrib (`naflDay`), as Ramadan's days are.
 *
 * Deliberately NOT included (they belong on the full page): per-prayer location
 * tags, the date navigator, past-day editing, and the post-salat Qurʾān links.
 */

const PRAYERS: { id: PrayerId; name: string }[] = [
  { id: 'fajr', name: 'Fajr' },
  { id: 'dhuhr', name: 'Dhuhr' },
  { id: 'asr', name: 'Asr' },
  { id: 'maghrib', name: 'Maghrib' },
  { id: 'isha', name: 'Isha' },
];

const NO_PRAYERS: PrayerId[] = [];

/** Small toggle chip used for Done / Kaza / after-salat tags (T3.2). */
const chip = (on: boolean, onCls: string) =>
  `inline-flex items-center gap-1 px-2 py-1 rounded-control text-[11px] font-bold border transition-colors ${
    on ? onCls : 'bg-brand-deep border-brand-border text-white/75 hover:text-white'
  }`;

export default function RamadanSalatCard({
  date,
  naflDay,
  excused,
  excusedIds = NO_PRAYERS,
  tarawih,
  tarawihNight,
  onToggleTarawih,
  canSave = () => true,
}: {
  date: string;
  /** The Hijri day of this moment: after Maghrib, tomorrow's fast. */
  naflDay: string;
  excused: boolean;
  /** Rayhanah starts or ends that day: the prayers it excuses. The others stay open to log. */
  excusedIds?: PrayerId[];
  /** Tarawih lives on the FastingLog row, not the salat log, so the owning
   * page passes it down rather than this card fetching it twice. Omit both
   * props outside Ramadan and the row simply doesn't render. */
  tarawih?: boolean;
  /** The Ramadan night the toggle saves to (R10: after Maghrib, tomorrow's
   * fast's night). */
  tarawihNight?: number;
  onToggleTarawih?: () => void;
  /** False for a guest: the owning page shows its sign-in sheet instead (U10). */
  canSave?: () => boolean;
}) {
  const { t, i18n } = useTranslation();
  const { data: log } = useSalatLog(date);
  const discreet = useDiscreet();
  const updatePrayer = useUpdatePrayer();
  const updateNafl = useUpdateNaflDay();
  const { data: naflOfDay } = useNaflDay(naflDay);
  const queryClient = useQueryClient();
  const addCounts = useZikrStore((s) => s.addCounts);
  const flushZikr = useZikrStore((s) => s.flush);

  const [openPrayer, setOpenPrayer] = useState<PrayerId | null>(null);
  const [naflOpen, setNaflOpen] = useState(false);

  const nafl = naflOfDay ?? { completed: false, types: [] as NaflType[], rakat: MIN_RAKAT };
  const naflTap = { date, day: naflDay, completed: nafl.completed };

  const doneCount = useMemo(
    () =>
      PRAYERS.filter((p) => {
        const s = log?.prayers?.[p.id]?.status;
        if (excusedIds.includes(p.id)) return excusedShownAs(p.id, date, discreet) !== 'pending';
        return s === 'completed' || s === 'kaza';
      }).length,
    [log, excusedIds, date, discreet]
  );

  const normalise = (raw?: string): PrayerStatus =>
    raw === 'prayed' || raw === 'mosque' ? 'completed' : ((raw as PrayerStatus) ?? 'pending');

  const setStatus = (prayer: PrayerId, status: PrayerStatus) => {
    if (!canSave()) return;
    const current = log?.prayers?.[prayer];
    const next: PrayerStatus = normalise(current?.status) === status ? 'pending' : status;
    updatePrayer.mutate({
      prayer,
      status: next,
      date,
      location: current?.location ?? 'home',
      tasbeeh: current?.tasbeeh ?? false,
      ayatulKursi: current?.ayatulKursi ?? false,
    });
    if (next === 'completed' || next === 'kaza') {
      const after = PRAYERS.filter((p) => {
        const s = p.id === prayer ? next : log?.prayers?.[p.id]?.status;
        return excusedIds.includes(p.id) || s === 'completed' || s === 'kaza';
      }).length;
      if (after >= 5) celebrateAllPrayers();
      else celebrateSmall();
      setOpenPrayer(prayer);
    } else {
      setOpenPrayer(null);
    }
  };

  /** Same contract as SalatTracker.creditDhikr: tap adds, un-tap subtracts, gated by the
   * same auto-count-dhikr setting. `date` here is always the current prayer date, so
   * this never needs a back-dating guard. */
  const toggleTag = (prayer: PrayerId, kind: 'tasbeeh' | 'ayatulKursi') => {
    if (!canSave()) return;
    const current = log?.prayers?.[prayer];
    const was = kind === 'tasbeeh' ? (current?.tasbeeh ?? false) : (current?.ayatulKursi ?? false);
    const on = !was;
    const status = normalise(current?.status);

    updatePrayer.mutate({
      prayer,
      status: status === 'pending' ? 'completed' : status,
      date,
      location: current?.location ?? 'home',
      tasbeeh: kind === 'tasbeeh' ? on : (current?.tasbeeh ?? false),
      ayatulKursi: kind === 'ayatulKursi' ? on : (current?.ayatulKursi ?? false),
    });

    if (on && !getAutoCountDhikr()) {
      toast.success(
        kind === 'tasbeeh'
          ? t('salatTracker.dhikrMarkedOnly', 'Marked. Count it yourself in Tasbih mode')
          : t('salatTracker.ayatulKursiMarkedOnly', 'Ayatul Kursi marked'),
        { icon: <CheckIcon className="w-5 h-5 text-data-good" />, duration: 2000 }
      );
      return;
    }
    if (!on && !wasDhikrCredited(date, prayer, kind, getTrackingDay())) return;

    const sign: 1 | -1 = on ? 1 : -1;
    if (kind === 'tasbeeh') {
      const meta = tasbihModeMeta(getTasbihMode());
      addCounts(tasbihDeltas(meta.id, sign));
      toast.success(
        on
          ? t('ramadanSalat.tasbeehAdded', { label: meta.label })
          : t('ramadanSalat.tasbeehRemoved', { label: meta.label }),
        { icon: <TasbihIcon className="w-5 h-5 text-brand-info" />, duration: 2000 }
      );
    } else {
      addCounts({ [AYATUL_KURSI_ZIKR]: sign });
      toast.success(
        on ? t('ramadanSalat.ayatulKursiCounted') : t('ramadanSalat.ayatulKursiRemoved'),
        { icon: <BookOpenIcon className="w-5 h-5 text-brand-gold" />, duration: 1800 }
      );
    }
    setDhikrCredited(date, prayer, kind, on, getTrackingDay());
    void (async () => {
      await flushZikr();
      await queryClient.invalidateQueries({ queryKey: ['analytics'] });
    })();
  };

  const toggleNaflDone = () => {
    if (!canSave()) return;
    const completed = !nafl.completed;
    const types = completed ? (nafl.types ?? []) : [];
    updateNafl.mutate({ ...naflTap, completed, types, rakat: suggestedRakat(types) });
    setNaflOpen(completed);
  };

  const toggleNaflType = (t: NaflType) => {
    if (!canSave()) return;
    const cur = nafl.types ?? [];
    const next = cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t];
    updateNafl.mutate({ ...naflTap, types: next, rakat: suggestedRakat(next) });
  };

  const stepRakat = (delta: number) => {
    if (!canSave()) return;
    const next = Math.max(MIN_RAKAT, (nafl.rakat ?? suggestedRakat(nafl.types ?? [])) + delta * 2);
    updateNafl.mutate({ ...naflTap, types: nafl.types ?? [], rakat: next });
  };

  return (
    <section className={`${CARD} p-5`}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className={SECTION_TITLE}>
          <MosqueIcon className="w-5 h-5 text-brand-emerald" aria-hidden="true" />
          {t('ramadanSalat.todaysSalat')}
        </h2>
        <span className="text-white/80 text-sm font-bold tabular-nums">{doneCount}/5</span>
      </div>

      {excused && !discreet ? (
        <p className="text-brand-pink text-sm leading-relaxed">
          {t('ramadanSalat.excusedMessage')}
        </p>
      ) : (
        <>
          <div className="space-y-1.5">
            {PRAYERS.map((p) => {
              if (excusedIds.includes(p.id))
                return <ExcusedPrayerRow key={p.id} {...p} date={date} />;
              const entry = log?.prayers?.[p.id];
              const status = normalise(entry?.status);
              const done = status === 'completed' || status === 'kaza';
              const isOpen = openPrayer === p.id;
              const name = translateSalatName(p.id, p.name, t);
              return (
                <div
                  key={p.id}
                  className={`rounded-control border transition-colors ${
                    status === 'completed'
                      ? 'border-data-good/40 bg-data-good/10'
                      : status === 'kaza'
                        ? 'border-brand-gold/40 bg-brand-gold/10'
                        : 'border-brand-border bg-brand-surface/50'
                  }`}
                >
                  <div className="flex items-center gap-2 p-2.5">
                    <PrayerGlyph
                      id={p.id}
                      className={`w-5 h-5 shrink-0 ${done ? 'text-data-good' : 'text-brand-gold'}`}
                      aria-hidden="true"
                    />
                    <span
                      className={`flex-1 min-w-0 truncate text-sm font-bold ${done ? 'text-white' : 'text-white/85'}`}
                    >
                      {name}
                    </span>
                    {entry?.tasbeeh && (
                      <TasbihIcon
                        className="w-4 h-4 shrink-0 text-brand-info"
                        aria-label={t('salatTracker.tasbeeh')}
                      />
                    )}
                    {entry?.ayatulKursi && (
                      <BookOpenIcon
                        className="w-4 h-4 shrink-0 text-brand-gold"
                        aria-label={t('salatTracker.ayatulKursi')}
                      />
                    )}
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => setStatus(p.id, 'completed')}
                        aria-pressed={status === 'completed'}
                        className={chip(
                          status === 'completed',
                          'bg-data-good/20 border-data-good/60 text-data-good'
                        )}
                      >
                        <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('salatTracker.done', 'Done')}
                      </button>
                      <button
                        onClick={() => setStatus(p.id, 'kaza')}
                        aria-pressed={status === 'kaza'}
                        className={chip(
                          status === 'kaza',
                          'bg-brand-gold/20 border-brand-gold/60 text-brand-gold'
                        )}
                      >
                        <ClockIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('salatTracker.kaza', 'Kaza')}
                      </button>
                      {done && (
                        <button
                          onClick={() => setOpenPrayer(isOpen ? null : p.id)}
                          aria-expanded={isOpen}
                          aria-label={t(
                            'ramadanSalat.afterSalatFor',
                            'After-salat options for {{name}}',
                            { name }
                          )}
                          className={chip(false, '')}
                        >
                          <ChevronDownIcon
                            className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                  </div>

                  <AnimatePresence>
                    {done && isOpen && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="px-2.5 pb-2.5 flex items-center gap-2 flex-wrap"
                      >
                        <span className="text-white/70 text-[11px]">
                          {t('ramadanSalat.afterSalat')}:
                        </span>
                        <button
                          onClick={() => toggleTag(p.id, 'tasbeeh')}
                          aria-pressed={!!entry?.tasbeeh}
                          className={chip(
                            !!entry?.tasbeeh,
                            'bg-brand-info/20 border-brand-info/60 text-brand-info'
                          )}
                        >
                          <TasbihIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('salatTracker.tasbeeh', 'Tasbeeh')}
                        </button>
                        <button
                          onClick={() => toggleTag(p.id, 'ayatulKursi')}
                          aria-pressed={!!entry?.ayatulKursi}
                          className={chip(
                            !!entry?.ayatulKursi,
                            'bg-brand-gold/20 border-brand-gold/60 text-brand-gold'
                          )}
                        >
                          <BookOpenIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('salatTracker.ayatulKursi', 'Ayatul Kursi')}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Tarawih: sits directly under Isha because that is when it is
              prayed ("he prayed it, then people gathered", Bukhārī 1129).
              Only rendered when the owning page supplies the handler, i.e.
              during Ramadan. */}
          {onToggleTarawih && (
            <button
              onClick={onToggleTarawih}
              aria-pressed={!!tarawih}
              className={`mt-1.5 w-full flex items-center gap-2 rounded-control border p-2.5 text-left transition-colors ${
                tarawih
                  ? 'border-brand-info/50 bg-brand-info/10'
                  : 'border-brand-border bg-brand-surface/50 hover:border-brand-info/40'
              }`}
            >
              <MosqueIcon className="w-5 h-5 shrink-0 text-brand-info" aria-hidden="true" />
              <span className="flex-1 min-w-0 text-sm font-bold text-white/90">
                {t('ramadanSalat.tarawih')}
                <span className="block text-[11px] font-semibold text-white/65">
                  {tarawihNight
                    ? t('ramadanSalat.tarawihNight', 'Night {{night}} of Ramadan', {
                        night: formatLocaleNumber(tarawihNight),
                      })
                    : t('ramadanSalat.tarawihSub')}
                </span>
              </span>
              <span
                className={chip(!!tarawih, 'bg-brand-info/20 border-brand-info/60 text-brand-info')}
              >
                {tarawih && <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />}
                {tarawih ? t('ramadanSalat.prayed') : t('ramadanSalat.markDone')}
              </span>
            </button>
          )}

          {/* Nafl: extra weight in Ramadan, so it lives here rather than a page away */}
          <div
            className={`mt-2.5 rounded-control border p-2.5 ${
              nafl.completed
                ? 'border-brand-info/50 bg-brand-info/10'
                : 'border-brand-border bg-brand-surface/50'
            }`}
          >
            <div className="flex items-center gap-2">
              <CrescentIcon className="w-5 h-5 shrink-0 text-brand-info" aria-hidden="true" />
              <span className="flex-1 min-w-0 text-sm font-bold text-white/90">
                {t('ramadanSalat.nafl')}
                {nafl.completed && (
                  <span className="text-white/70 font-semibold">
                    {' '}
                    · {nafl.rakat ?? MIN_RAKAT} {t('ramadanSalat.rakah')}
                  </span>
                )}
              </span>
              <button
                onClick={toggleNaflDone}
                aria-pressed={nafl.completed}
                className={chip(
                  nafl.completed,
                  'bg-brand-info/20 border-brand-info/60 text-brand-info'
                )}
              >
                {nafl.completed && <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />}
                {nafl.completed ? t('ramadanSalat.done') : t('ramadanSalat.markDone')}
              </button>
              {nafl.completed && (
                <button
                  onClick={() => setNaflOpen((v) => !v)}
                  aria-expanded={naflOpen}
                  aria-label={t('ramadanSalat.naflDetails', 'Nafl details')}
                  className={chip(false, '')}
                >
                  <ChevronDownIcon
                    className={`w-3.5 h-3.5 transition-transform ${naflOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            <AnimatePresence>
              {nafl.completed && naflOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="mt-2.5 space-y-2.5"
                >
                  <div className="flex flex-wrap gap-1.5">
                    {naflChoices(nafl.types).map((nt) => {
                      const on = (nafl.types ?? []).includes(nt.id);
                      return (
                        <button
                          key={nt.id}
                          onClick={() => toggleNaflType(nt.id)}
                          aria-pressed={on}
                          title={
                            i18n.language === 'bn' && nt.shortNoteBn ? nt.shortNoteBn : nt.shortNote
                          }
                          className={chip(
                            on,
                            'bg-brand-info/20 border-brand-info/60 text-brand-info'
                          )}
                        >
                          {translateSalatName(nt.id, nt.label, t)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-white/70 text-[11px]">{t('ramadanSalat.rakahs')}:</span>
                    <button
                      onClick={() => stepRakat(-1)}
                      disabled={(nafl.rakat ?? MIN_RAKAT) <= MIN_RAKAT}
                      aria-label="-2"
                      className="w-7 h-7 grid place-items-center rounded-control bg-brand-deep border border-brand-border text-white/80 disabled:opacity-40"
                    >
                      <MinusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="text-white font-bold text-sm tabular-nums w-6 text-center">
                      {nafl.rakat ?? MIN_RAKAT}
                    </span>
                    <button
                      onClick={() => stepRakat(1)}
                      aria-label="+2"
                      className="w-7 h-7 grid place-items-center rounded-control bg-brand-deep border border-brand-border text-white/80"
                    >
                      <PlusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      )}
    </section>
  );
}
