import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useSettingsLink } from '../../hooks/useSettingsLink.js';
import {
  useSalatLog,
  useUpdatePrayer,
  useUpdateNafl,
  useSalatAnalytics,
  useSalatDebt,
  useSetSalatDebt,
  type PrayerId,
  type NaflType,
  type PrayerStatus,
  type SalatLog,
} from '../../hooks/useSalatLog.js';
import {
  calcPrayerTimes,
  calcPrayerTimesForDay,
  getCurrentAndNextPrayer,
  getPrayerEndTime,
  getPrayerFinalEndTime,
  nightDate,
} from '@bustandeen/core';
import { useCycleActive } from '../../hooks/useCycle.js';
import { useSetTarawih, useTarawihNights } from '../../hooks/useFasting.js';
import { openAdhkar } from '../../utils/todayTimeline.js';
import { useZikrStore } from '../../store/useZikrStore.js';
import { getFridayHour } from '../../utils/fridayHour.js';
import {
  useMusafir,
  defaultSchool,
  getMusafirHistory,
  getTravelKazaRule,
  isQasrPrayer,
  isTravellerNow,
  musafirAppliesTo,
  jamAllowed,
  jamPartner,
  pastJourneyOf,
  wasLiveTravelPrayer,
  wasTravelPrayer,
} from '../../utils/musafir.js';
import { isRamadanNow, todayStr } from './salatParts.js';
import { useSalatAuto } from '../../hooks/useSalatAuto.js';
import { autoMarkAt, salatOpenDay } from '../../utils/salatDay.js';
import { firstDayOpen } from '../../utils/firstDay.js';
import { usePastDayWaits } from './PastDayWaits.js';

// Audit P4-1: the Salat tracker's state, queries and derived values, moved verbatim
// from pages/SalatTracker.tsx. The page calls this first, then useSalatNaflDebt,
// useSalatDhikrCredit and useSalatPrayerHandlers, in that order: React tells state
// apart by call order, so the hooks below keep the page's original sequence.
export function useSalatTrackerState() {
  const { t } = useTranslation();
  const cycleActive = useCycleActive();
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();

  // ?date=YYYY-MM-DD lets the analytics heatmap navigate here directly.
  const dateFromUrl = searchParams.get('date');
  const [selectedDate, setSelectedDate] = useState(() => {
    if (dateFromUrl && /^\d{4}-\d{2}-\d{2}$/.test(dateFromUrl)) return dateFromUrl;
    return todayStr(); // the prayer date
  });
  const [expandedPrayer, setExpandedPrayer] = useState<PrayerId | null>(null);
  const [showGuestDialog, setShowGuestDialog] = useState(false);

  const isToday = selectedDate === todayStr();

  // Musafir mode: the journey going on, and past ones, so a travel day opened once back home
  // still reads and is logged as one.
  const musafir = useMusafir();
  const pastJourneys = getMusafirHistory();
  const travelPrayer = (p: PrayerId) => wasTravelPrayer(musafir, pastJourneys, selectedDate, p);
  // Joining needs both prayers of the pair to be travel prayers.
  const canJoin = (p: PrayerId) => {
    const partner = jamPartner(p);
    if (!partner || !travelPrayer(p) || !travelPrayer(partner)) return false;
    const school = musafirAppliesTo(musafir, selectedDate, p)
      ? musafir?.school
      : pastJourneyOf(pastJourneys, selectedDate, p)?.school;
    return jamAllowed(school ?? defaultSchool());
  };
  // A shortened prayer: a logged flag wins; otherwise a travel prayer implies it. Not for one
  // marked Done on a past journey without the flag: that is shown as it was logged.
  const isQasr = (p: PrayerId, entry: SalatLog['prayers'][PrayerId] | undefined) => {
    if (entry?.qasr !== undefined) return entry.qasr;
    if (!isQasrPrayer(p) || !travelPrayer(p)) return false;
    const done = entry?.status === 'completed' || entry?.status === 'kaza';
    return (
      !done ||
      (!!entry?.auto && wasLiveTravelPrayer(pastJourneys, selectedDate, p)) ||
      musafirAppliesTo(musafir, selectedDate, p)
    );
  };
  // What a new mark on a travel prayer saves. One made up at home follows the person's own
  // travel kaza choice (2 or 4 rakʿahs).
  const qasrByDefault = (status: PrayerStatus) =>
    status !== 'kaza' || isTravellerNow(musafir) || getTravelKazaRule() === 'short';
  // Start date: the day tracking began (or was reset after deletion).
  // Prevents users from adding entries before this date after a data wipe.
  const salatStartDate = localStorage.getItem('bustandeen_salat_start_date') ?? null;
  const isAtStartDate = salatStartDate ? selectedDate <= salatStartDate : false;

  // Minute tick so the "current prayer" highlight and 🔒 future locks don't
  // go stale when the tab stays open across a prayer-time boundary.
  const [minuteNow, setMinuteNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setMinuteNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  // Back on a screen that was left on "today" after the prayer date changed: follow it
  // (audit M16). Not while it is on view: a prayer being marked must not jump away.
  const openedOn = useRef(todayStr());
  useEffect(() => {
    const onReturn = () => {
      const now = todayStr();
      if (document.visibilityState !== 'visible' || now === openedOn.current) return;
      const was = openedOn.current;
      openedOn.current = now;
      setSelectedDate((d) => (d === was ? now : d));
      setMinuteNow(new Date());
    };
    document.addEventListener('visibilitychange', onReturn);
    return () => document.removeEventListener('visibilitychange', onReturn);
  }, []);

  // Prayer times for current-prayer detection.
  // Use selectedDate's noon (not minuteNow's civil date) to get the right
  // times when the tracking day ≠ civil date (i.e., before Fajr the tracking
  // day is still "yesterday", so we compute yesterday's prayer times).
  const todayPrayerTimes = useMemo(() => {
    const stored = localStorage.getItem('bustandeen_location');
    if (!stored) return null;
    try {
      const loc = JSON.parse(stored) as { latitude: number; longitude: number };
      const times = calcPrayerTimesForDay(loc.latitude, loc.longitude, selectedDate);
      const info = getCurrentAndNextPrayer(times, minuteNow, loc);
      return {
        times: {
          fajr: times.fajr,
          dhuhr: times.dhuhr,
          asr: times.asr,
          maghrib: times.maghrib,
          isha: times.isha,
        } as Record<string, Date>,
        full: times,
        // The saved place: the night's ends (ʿIshāʾ's midnight, the next Fajr) from its real days.
        place: loc,
        nextTime: info.nextTime,
        // From sunset until Maghrib begins Asr is over and nothing is "current".
        current: info.currentEnded ? undefined : (info.current as string),
      };
    } catch {
      return null;
    }
  }, [selectedDate, minuteNow]);

  // The adhkār window open right now (Fajr→sunrise on Fajr, Maghrib→ʿIshāʾ on
  // Maghrib), from today's times on the device, shown only on today's view.
  // Independent of selectedDate's noon, so in `maghrib` day-start mode
  // tonight's Maghrib (the new tracking day's first prayer) still gets it.
  const adhkarNow = useMemo(() => {
    if (!isToday) return null;
    try {
      const stored = localStorage.getItem('bustandeen_location');
      if (!stored) return null;
      const loc = JSON.parse(stored) as { latitude: number; longitude: number };
      return openAdhkar(calcPrayerTimes(loc.latitude, loc.longitude, minuteNow), minuteNow);
    } catch {
      return null;
    }
  }, [isToday, minuteNow]);

  // Month calendar state — full-month view for navigating to any past day
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calMonth, setCalMonth] = useState(() => selectedDate.substring(0, 7));

  // A prayer's window has auto-closed (adhan-time-derived) for today while
  // still logged pending — flag it so nobody forgets to mark it, without
  // waiting until the day rolls over into "missed".
  const isOverdueToday = (prayerId: PrayerId): boolean => {
    if (!isToday || !todayPrayerTimes?.full) return false;
    // ʿAṣr is on time until sunset. ʿIshāʾ is flagged from the middle of the night, with its own words.
    const endOf = prayerId === 'isha' ? getPrayerEndTime : getPrayerFinalEndTime;
    const end = endOf(prayerId, todayPrayerTimes.full, todayPrayerTimes.place);
    return minuteNow > end;
  };

  const { data: log, isLoading } = useSalatLog(selectedDate);
  const dayWaits = usePastDayWaits(selectedDate < todayStr());
  const updatePrayer = useUpdatePrayer();
  const updateNafl = useUpdateNafl();

  // Weekly summary strip + calendar data (90-day window always fetched).
  // Pass the tracker's own day so the 7-day strip matches it.
  const { data: weekAnalytics } = useSalatAnalytics(7, todayStr());
  const weekDays = weekAnalytics?.last7Days ?? [];
  // Build a lookup from calendarData for the month calendar (90 days).
  const calendarDataMap = useMemo(() => {
    const m = new Map<string, number>();
    (weekAnalytics?.calendarData ?? []).forEach((d) => m.set(d.date, d.completed));
    return m;
  }, [weekAnalytics]);

  // Tarawih belongs to a night (dayModel.ts), so the tracker and /ramadan mark the same
  // one, and marking it never makes or changes a fast.
  const night = nightDate(minuteNow);
  const { data: tarawihNights } = useTarawihNights(isRamadanNow());
  const setTarawih = useSetTarawih();
  const tarawihTonight = (tarawihNights ?? []).includes(night);
  const toggleTarawih = () => {
    if (!user) {
      setShowGuestDialog(true);
      return;
    }
    setTarawih.mutate({ night, tarawih: !tarawihTonight });
  };

  // Friday specials — both derive from the same minute tick that drives the
  // prayer clock, so no extra timer and no notification permission.
  const isCivilFriday = new Date(selectedDate + 'T12:00:00').getDay() === 5;
  const isFridayToday = isCivilFriday && selectedDate === todayStr();
  const fridayHour = useMemo(
    () => getFridayHour(todayPrayerTimes?.times.asr, todayPrayerTimes?.times.maghrib, minuteNow),
    [todayPrayerTimes, minuteNow]
  );

  // Salat → Zikr wiring (see creditDhikr) + the settings drawer
  const addCounts = useZikrStore((s) => s.addCounts);
  const flushZikr = useZikrStore((s) => s.flush);
  const hydrateZikr = useZikrStore((s) => s.hydrate);
  const queryClient = useQueryClient();
  const [showSettings, setShowSettings] = useState(useSettingsLink());

  // Nafl state
  const [naflExpanded, setNaflExpanded] = useState(false);
  const [naflInfoExpanded, setNaflInfoExpanded] = useState<NaflType | null>(null);
  const [rakatOverrides, setRakatOverrides] = useState<Record<string, number>>({});

  // Kaza debt — fully automatic: a day that passes with a prayer still
  // pending is folded into these counters server-side (see ensureCaughtUp in
  // salatDebt.service.ts), no manual ❌ Miss tap required. One plain number
  // field per prayer stays as the correction path — for debt owed from
  // before tracking started, or to hand-correct after a reset — instead of
  // separate +/- steppers, so there's exactly one way to change a count.
  // "Reset" gives a demotivated user a clean slate without losing history.
  const { data: debt } = useSalatDebt();
  // A past day whose prayers were never logged reads as "missed" (derived on read, no DB
  // writes). Not a date the app asks to confirm: its prayers are still open.
  // Nor one that had begun before a new person started. Nor any, with "Count kaza debt" off
  // (owner, 2026-12-07): nothing is counted for the person, so an unmarked prayer stays
  // neutral, "Not logged", instead of reading as a Miss.
  // Nor one that waits for an "Auto-mark prayers" check-in.
  const autoMark = useSalatAuto().data?.autoMark;
  const waits = !!autoMark?.due && autoMark.checkInDue && selectedDate >= autoMark.due;
  const isPastDay =
    selectedDate < salatOpenDay() && !waits && !debt?.confirmDates?.includes(selectedDate);
  const readsMissed = (prayer: PrayerId) =>
    isPastDay && debt?.counting !== false && !firstDayOpen(debt, selectedDate, prayer);
  /** When "Auto-mark prayers" will mark an open prayer of today; null when it will not. */
  const willMarkAt = (prayer: PrayerId): Date | null => {
    if (!autoMark?.on || autoMark.checkInDue || !isToday) return null;
    const { handled } = autoMark;
    if (handled?.date === selectedDate && handled.ids.includes(prayer)) return null;
    const at = autoMarkAt(prayer, minuteNow);
    return at && at > minuteNow ? at : null;
  };
  const setDebtExact = useSetSalatDebt();
  const [debtExpanded, setDebtExpanded] = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(false);
  const [debtDrafts, setDebtDrafts] = useState<Partial<Record<PrayerId, string>>>({});

  return {
    t,
    cycleActive,
    user,
    selectedDate,
    setSelectedDate,
    expandedPrayer,
    setExpandedPrayer,
    showGuestDialog,
    setShowGuestDialog,
    isToday,
    musafir,
    travelPrayer,
    isQasr,
    qasrByDefault,
    canJoin,
    readsMissed,
    willMarkAt,
    isAtStartDate,
    todayPrayerTimes,
    adhkarNow,
    calendarOpen,
    setCalendarOpen,
    calMonth,
    setCalMonth,
    isOverdueToday,
    log,
    isLoading,
    dayWaits,
    updatePrayer,
    updateNafl,
    weekDays,
    calendarDataMap,
    tarawihTonight,
    toggleTarawih,
    isCivilFriday,
    isFridayToday,
    fridayHour,
    addCounts,
    flushZikr,
    hydrateZikr,
    queryClient,
    showSettings,
    setShowSettings,
    naflExpanded,
    setNaflExpanded,
    naflInfoExpanded,
    setNaflInfoExpanded,
    rakatOverrides,
    setRakatOverrides,
    debt,
    setDebtExact,
    debtExpanded,
    setDebtExpanded,
    legendExpanded,
    setLegendExpanded,
    debtDrafts,
    setDebtDrafts,
  };
}

export type SalatTrackerState = ReturnType<typeof useSalatTrackerState>;
