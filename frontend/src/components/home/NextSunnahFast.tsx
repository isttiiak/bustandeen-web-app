import { useTranslation } from 'react-i18next';
import {
  addDaysYmd,
  calcPrayerTimesForDay,
  deviceYmd,
  formatTime,
  ymdNoon,
} from '@bustandeen/core';
import { isFridayAlone, nextSunnahFast } from '../../utils/fastingQuick.js';
import { VOLUNTARY_BY_ID } from '../../utils/fastingRules.js';
import { formatLocaleDate } from '../../utils/localeDate.js';
import { useHijriInputsVersion } from '../MoonSightingSync.js';

/** Home's "Next sunnah fast" line, with the Fasting page's note when it is a Friday that would be fasted by itself. */
export default function NextSunnahFast({
  date,
  todayStatus,
}: {
  /** Today's fast date, and how its fast is logged. */
  date: string;
  todayStatus: string | undefined;
}) {
  const { t } = useTranslation();
  useHijriInputsVersion(); // a new moon record changes the day while Home stays open
  const next = (() => {
    const n = nextSunnahFast(ymdNoon(date));
    if (!n) return null;
    let times: { sehri: Date; maghrib: Date } | null = null;
    try {
      const raw = localStorage.getItem('bustandeen_location');
      if (raw) {
        const loc = JSON.parse(raw) as { latitude: number; longitude: number };
        const pt = calcPrayerTimesForDay(loc.latitude, loc.longitude, deviceYmd(n.date));
        times = { sehri: pt.sehri, maghrib: pt.maghrib };
      }
    } catch {
      times = null;
    }
    return { ...n, times };
  })();
  if (!next) return null;

  const isTomorrow = deviceYmd(next.date) === addDaysYmd(date, 1);
  const day = formatLocaleDate(next.date, { weekday: 'long' });
  return (
    <>
      <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-white/70 leading-snug">
        <span className="mt-1 w-1.5 h-1.5 rounded-full bg-brand-gold shrink-0" aria-hidden="true" />
        <span>
          {next.kind === 'mon_thu'
            ? t('home.quick.nextSunnahDay', 'Next sunnah fast: {{day}}', { day })
            : t('home.quick.nextSunnah', 'Next sunnah fast: {{day}}, {{kind}}', {
                day,
                kind: t(
                  `fastingRules.voluntary.${next.kind}`,
                  VOLUNTARY_BY_ID[next.kind]?.label ?? next.kind
                ),
              })}
          {next.times &&
            ` · ${t('home.quick.suhoorIftar', 'suḥūr until {{fajr}}, ifṭār (Maghrib) {{maghrib}}', {
              fajr: formatTime(next.times.sehri),
              maghrib: formatTime(next.times.maghrib),
            })}`}
        </span>
      </p>
      {isFridayAlone(next.ruling, isTomorrow ? todayStatus : undefined) && (
        <p
          className="mt-1.5 text-[11px] text-white/70 leading-snug"
          data-testid="friday-alone-note"
        >
          {t('fastingRules.dislikedDetail.friday_alone')}
        </p>
      )}
    </>
  );
}
