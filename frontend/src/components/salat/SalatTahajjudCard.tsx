import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon, MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import { useSetTahajjud, useTahajjud } from '../../hooks/useTahajjud.js';
import { formatLocaleDate, formatLocaleNumber } from '../../utils/localeDate.js';
import { ymdNoon } from '../../utils/placeClock.js';
import { formatTime, translateSalatName } from '../../utils/prayerTimes.js';
import { PrayerGlyph } from '../icons/IslamicIcons.js';
import PlaceNote from '../PlaceNote.js';
import { MIN_RAKAT } from './salatParts.js';
import { tahajjudNight } from './tahajjudNight.js';

const MAX_RAKAT = 200;
const STEP =
  'hit-44 w-9 h-9 rounded-control border border-brand-border bg-brand-deep text-white/75 hover:text-white inline-flex items-center justify-center disabled:opacity-40';

/** Tahajjud, kept by night. From Isha to Fajr it is Tonight's card, beside the still-open
 *  Isha; otherwise the night of the date on screen. It says nothing about when the last
 *  third begins (open with a scholar). */
export default function SalatTahajjudCard({
  selectedDate,
  isToday,
  canSave,
}: {
  selectedDate: string;
  isToday: boolean;
  /** False for a guest, who is asked to sign in instead. */
  canSave: () => boolean;
}) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  const { night, tonight } = tahajjudNight(selectedDate, isToday, now);
  const { data } = useTahajjud(night);
  const set = useSetTahajjud();

  const entry = data?.entry ?? null;
  const rakat = entry?.rakat ?? MIN_RAKAT;
  const day = formatLocaleDate(ymdNoon(night), { weekday: 'long', month: 'short', day: 'numeric' });
  const save = (done: boolean, r: number) => {
    if (!canSave()) return;
    set.mutate({ night, done, rakat: r, now: tonight });
  };

  return (
    <section
      data-testid="tahajjud-card"
      aria-labelledby="tahajjud-title"
      className={`rounded-card border overflow-hidden shadow-elev-1 ${
        entry ? 'bg-brand-info/[0.07] border-brand-info/40' : 'bg-brand-deep border-brand-border'
      }`}
    >
      <p className="px-3.5 pt-3 text-[11px] font-bold uppercase tracking-wide text-brand-info">
        {tonight
          ? t('tahajjud.tonight', 'Tonight · {{day}}', { day })
          : t('tahajjud.nightOf', 'Night of {{day}}', { day })}
      </p>
      <div className="p-3.5 pt-2 flex items-center gap-3">
        <span
          className={`w-10 h-10 shrink-0 rounded-full border flex items-center justify-center ${
            entry ? 'border-brand-info/50 text-brand-info' : 'border-brand-border text-white/70'
          }`}
        >
          <PrayerGlyph id="tahajjud" className="w-5 h-5" />
        </span>
        <div className="flex-1 min-w-0">
          <h2 id="tahajjud-title" className="text-white font-bold text-sm leading-tight">
            {translateSalatName('tahajjud', 'Tahajjud', t)}
          </h2>
          <p className="text-white/70 text-xs mt-0.5 leading-snug">
            {entry?.at && entry.date
              ? t('tahajjud.prayedAt', 'Prayed {{date}}, {{time}}', {
                  date: formatLocaleDate(ymdNoon(entry.date), {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  }),
                  time: formatTime(new Date(entry.at)),
                })
              : t('tahajjud.once', 'One night counts once')}
            {data && data.currentStreak > 1 && (
              <>
                {' · '}
                {t('tahajjud.streak', '{{n}} nights in a row', {
                  n: formatLocaleNumber(data.currentStreak),
                })}
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => save(!entry, rakat)}
          aria-pressed={!!entry}
          className={`min-h-[44px] inline-flex items-center gap-1 px-3 rounded-control text-xs font-bold border transition-colors ${
            entry
              ? 'bg-brand-info/10 border-brand-info text-brand-info'
              : 'bg-brand-deep border-brand-border text-white/75 hover:border-brand-info/50 hover:text-white'
          }`}
        >
          {entry && <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />}
          {entry ? t('salatTracker.done', 'Done') : t('salatTracker.markDone', 'Mark done')}
        </button>
      </div>
      {entry && (
        <div className="px-3.5 pb-3 flex items-center justify-end gap-2">
          <button
            type="button"
            className={STEP}
            disabled={rakat <= MIN_RAKAT}
            onClick={() => save(true, rakat - 2)}
            aria-label={t('tahajjud.fewer', "Two rak'ahs fewer")}
          >
            <MinusIcon className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="text-brand-info text-xs font-bold tabular-nums">
            {t('salatTracker.rakatCount', "{{count}} rak'ah", { count: rakat })}
          </span>
          <button
            type="button"
            className={STEP}
            disabled={rakat >= MAX_RAKAT}
            onClick={() => save(true, rakat + 2)}
            aria-label={t('tahajjud.more', "Two rak'ahs more")}
          >
            <PlusIcon className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <PlaceNote />
    </section>
  );
}
