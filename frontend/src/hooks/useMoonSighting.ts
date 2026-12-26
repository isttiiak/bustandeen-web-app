import { useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';
import {
  MOON_SIGHTING_KEY,
  getHijriToday,
  writeHijriInput,
  type MoonSightingRecord,
} from '../utils/islamicCalendar.js';

/** While the end of Ramadan is not known, a device looks again this often. */
const OPEN_STALE_MS = 5 * 60_000;
const waitingForEid = () => !!getHijriToday()?.open;

/** Active national moon-sighting records (T4.1). Public and small; every
 * device downloads all of them and applies its own country's on-device, so
 * nothing about the user is sent. */
export function useMoonSightingRecords() {
  return useQuery({
    queryKey: ['calendar', 'moon-sighting'],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; records: MoonSightingRecord[] }>(
        '/api/calendar/moon-sighting'
      );
      const records = data.records ?? [];
      // Written here, before any subscriber re-renders: islamicCalendar.ts
      // reads this cache synchronously when it formats a date. A change
      // redraws the screens that show a Hijri date (useHijriInputsVersion).
      writeHijriInput(MOON_SIGHTING_KEY, JSON.stringify(records));
      return records;
    },
    staleTime: () => (waitingForEid() ? OPEN_STALE_MS : 60 * 60_000),
    refetchInterval: () => (waitingForEid() ? OPEN_STALE_MS : false),
    // A committee can announce in the evening: check again when the app returns
    refetchOnWindowFocus: true,
  });
}
