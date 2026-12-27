import { useMemo } from 'react';
import { fastDate } from '@bustandeen/core';
import { useHijriInputsVersion } from '../components/MoonSightingSync.js';
import { getHijriDate } from '../utils/islamicCalendar.js';
import { fastsToMakeUp, type FastsToMakeUp } from '../utils/fastsToMakeUp.js';
import { useCycleSummary, useIsFemale } from './useCycle.js';
import { useDiscreet } from './useDiscreet.js';
import { useFastingSummary } from './useFasting.js';

const ramadanYear = (ymd: string): number | null => {
  const h = getHijriDate(new Date(`${ymd}T12:00:00`));
  return h?.month === 9 ? h.year : null;
};

/**
 * The fasts still to be made up, for every screen that shows the number: what she entered herself
 * and the days her periods took in Ramadan. For everyone else it is the entered number alone.
 *
 * `ownPage`: one of her own Rayhanah pages. Everywhere else discreet mode leaves out a period that
 * is still going on: a number that grows by one each day would tell.
 */
export function useFastsToMakeUp({ ownPage = false, enabled = true } = {}): FastsToMakeUp & {
  /** All qaḍāʾ fasts kept. */
  madeUp: number;
  /** false until both answers are here: the number is not the whole one before that. */
  known: boolean;
} {
  const fasting = useFastingSummary(enabled).data;
  const cycle = useCycleSummary(enabled).data;
  const isFemale = useIsFemale();
  const discreet = useDiscreet();
  const moon = useHijriInputsVersion();
  const today = fastDate();
  const running = ownPage || !discreet;
  return useMemo(() => {
    void moon; // a new moon record changes which days were Ramadan: ramadanYear reads the records
    return {
      ...fastsToMakeUp({
        episodes: cycle?.fastEpisodes ?? [],
        entered: fasting?.profile?.qadaOwed ?? 0,
        madeUp: fasting?.qadaCompleted ?? 0,
        madeUpDates: fasting?.qadaDates ?? [],
        today,
        ramadanYear,
        running,
      }),
      madeUp: fasting?.qadaCompleted ?? 0,
      known: !!fasting && (!isFemale || !!cycle),
    };
  }, [fasting, cycle, isFemale, today, running, moon]);
}
