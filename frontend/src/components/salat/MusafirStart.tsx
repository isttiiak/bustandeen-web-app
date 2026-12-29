import { calcPrayerTimesForDay, getPrayerEndTime, PRAYER_META } from '@bustandeen/core';
import { excusedShownAs, useDiscreet } from '../../hooks/useDiscreet.js';
import { useExcusedOn } from '../../hooks/useExcusedDays.js';
import { useLiveDay } from '../../hooks/useLiveDay.js';
import { useSalatLog, useUpdatePrayer, type PrayerId } from '../../hooks/useSalatLog.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { salatToday } from '../../utils/salatDay.js';
import MusafirStartSheet from './MusafirStartSheet.js';
import { STATUS_STYLE } from './salatParts.js';

/** When a prayer of the day begins and ends, for "prayed early or late"; empty without a place. */
function windowOf(prayer: PrayerId, date: string) {
  try {
    const place = JSON.parse(localStorage.getItem('bustandeen_location') ?? 'null') as {
      latitude: number;
      longitude: number;
    } | null;
    if (!place) return {};
    const times = calcPrayerTimesForDay(place.latitude, place.longitude, date);
    return {
      windowStart: times[prayer].toISOString(),
      windowEnd: getPrayerEndTime(prayer, times, place).toISOString(),
    };
  } catch {
    return {};
  }
}

/** The start sheet with today's prayer tracker behind it: the same on the tracker and on the
 * Musafir page, so both ask the same questions and mark the same prayers. */
export default function MusafirStart({ open, onClose }: { open: boolean; onClose: () => void }) {
  const user = useAuthStore((s) => s.user);
  const today = useLiveDay(salatToday);
  const { data: log, isLoading } = useSalatLog(today);
  const excused = useExcusedOn(today).prayers;
  const discreet = useDiscreet();
  const updatePrayer = useUpdatePrayer();

  const marks = PRAYER_META.filter((p) => p.isTrackable).map((p) => {
    const id = p.id as PrayerId;
    if (excused.includes(id)) return { id, status: excusedShownAs(id, today, discreet) };
    const raw = log?.prayers[id]?.status as string | undefined;
    // 'prayed' and 'mosque' are the words of the first version of the tracker.
    if (raw === 'prayed' || raw === 'mosque') return { id, status: 'completed' as const };
    return { id, status: raw && raw in STATUS_STYLE ? log!.prayers[id].status : 'pending' };
  });

  return (
    <MusafirStartSheet
      open={open}
      ready={!isLoading}
      today={today}
      marks={marks}
      markDone={(prayer) => {
        // A guest has no record to mark; the journey starts all the same.
        if (!user) return;
        const entry = log?.prayers[prayer];
        updatePrayer.mutate({
          prayer,
          status: 'completed',
          date: today,
          location: entry?.location ?? 'home',
          tasbeeh: entry?.tasbeeh ?? false,
          ayatulKursi: entry?.ayatulKursi ?? false,
          ...windowOf(prayer, today),
        });
      }}
      onClose={onClose}
    />
  );
}
