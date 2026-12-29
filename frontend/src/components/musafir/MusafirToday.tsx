import { useTranslation } from 'react-i18next';
import { CheckIcon } from '@heroicons/react/24/outline';
import { translateSalatName } from '@bustandeen/core';
import { excusedShownAs, useDiscreet } from '../../hooks/useDiscreet.js';
import { useExcusedOn } from '../../hooks/useExcusedDays.js';
import { useSalatLog, type PrayerId } from '../../hooks/useSalatLog.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import {
  FARD_RAKAT,
  JAM_PAIRS,
  isQasrPrayer,
  jamAllowed,
  musafirAppliesTo,
  prayersNow,
  travelRakat,
  type MusafirState,
} from '../../utils/musafir.js';
import { PRAYERS } from './musafirShared.js';

/** Today's five on a journey: how many rakʿahs each is, what is done and which one runs now. */
export default function MusafirToday({
  musafir,
  today,
  joinNote,
}: {
  musafir: MusafirState;
  today: string;
  /** What the view says about joining, where it is not allowed. */
  joinNote: string;
}) {
  const { t } = useTranslation();
  const { data: log } = useSalatLog(today);
  const excused = useExcusedOn(today).prayers;
  const discreet = useDiscreet();
  const running = prayersNow(today)?.running;
  const name = (p: PrayerId) => translateSalatName(p, p, t);

  const travels = (p: PrayerId) => musafirAppliesTo(musafir, today, p);
  const rakat = (p: PrayerId) => {
    const logged = log?.prayers[p]?.qasr;
    return isQasrPrayer(p) && (logged ?? travels(p)) ? travelRakat(p) : FARD_RAKAT[p];
  };
  const isDone = (p: PrayerId) => {
    if (excused.includes(p)) return excusedShownAs(p, today, discreet) === 'completed';
    return ['completed', 'kaza'].includes(log?.prayers[p]?.status ?? '');
  };
  const isRest = (p: PrayerId) => excused.includes(p) && !discreet;

  const pairs = JAM_PAIRS.filter((j) => travels(j.first) && travels(j.second));
  const now = running && !isDone(running) && !isRest(running) ? running : null;

  return (
    <div className="mt-4">
      <ul className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {PRAYERS.map(({ id }) => {
          const short = isQasrPrayer(id) && rakat(id) === 2;
          return (
            <li
              key={id}
              className={`min-w-0 rounded-control border text-center py-2 px-0.5 ${
                short
                  ? 'border-brand-emerald/50 bg-brand-emerald/10'
                  : 'border-brand-border bg-brand-surface/50'
              } ${id === now ? 'ring-2 ring-brand-emerald' : ''}`}
            >
              <p className="text-white/85 text-[11px] font-bold leading-tight tracking-tight">
                {name(id)}
              </p>
              <p
                className={`font-display text-2xl font-bold leading-snug ${short ? 'text-brand-emerald' : 'text-white/85'}`}
              >
                {formatLocaleNumber(rakat(id))}
              </p>
              <p className="min-h-[16px] text-white/75 text-[11px] leading-4">
                {isRest(id) ? (
                  t('salatTracker.excusedPrayer', 'Excused')
                ) : isDone(id) ? (
                  <>
                    <CheckIcon
                      className="w-4 h-4 mx-auto text-brand-emerald"
                      strokeWidth={3}
                      aria-hidden
                    />
                    <span className="sr-only">{t('salatTracker.done', 'Done')}</span>
                  </>
                ) : (
                  id === now && t('musafir.now', 'now')
                )}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="text-white/80 text-xs mt-2.5 leading-relaxed">
        {now &&
          `${t('musafir.nowRakat', '{{prayer}} now: {{n}} rak’ahs.', {
            prayer: name(now),
            n: formatLocaleNumber(rakat(now)),
          })} `}
        {pairs.length > 0 &&
          (jamAllowed(musafir.school)
            ? t('musafir.mayJoin', 'You may join {{pairs}}.', {
                pairs: pairs.map((j) => `${name(j.first)} + ${name(j.second)}`).join(', '),
              })
            : joinNote)}
      </p>
    </div>
  );
}
