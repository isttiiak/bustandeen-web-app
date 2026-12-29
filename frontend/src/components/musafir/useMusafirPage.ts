import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { addDaysYmd } from '@bustandeen/core';
import { prayersDue, salatToday } from '../../utils/salatDay.js';
import { formatLocaleDate } from '../../utils/localeDate.js';
import { celebrateSmall, celebrateGoal } from '../../utils/celebrate.js';
import { useSalatLog, type PrayerId } from '../../hooks/useSalatLog.js';
import { usePrayedCheck } from '../../hooks/usePrayedCheck.js';
import { useLiveDay } from '../../hooks/useLiveDay.js';
import { useDayKeyed } from '../../hooks/useDayKeyed.js';
import {
  useMusafir,
  updateMusafir,
  endMusafir,
  arriveMusafir,
  departMusafir,
  discardMusafir,
  resumeMusafir,
  openStay,
  suggestMoment,
  PRAYER_ORDER,
  defaultSchool,
  journeyDay,
  schoolMeta,
  staysAsResident,
  getMusafirHistory,
  getDuasSaid,
  setDuasSaid,
  MUSAFIR_DUAS,
  type MusafirState,
  type PastJourney,
  type PrayerMoment,
} from '../../utils/musafir.js';

/** The question open over the page: which turning point, and when it was. */
type OpenMoment = PrayerMoment & { kind: 'end' | 'arrive' | 'depart' };

/** The Musafir screen's state: the journey form, ending a journey, the du'a checklist and the open cards. */
export function useMusafirPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const bn = lang === 'bn';
  const today = useLiveDay(salatToday);
  // Today's log tells whether the running prayer is prayed already (see suggestMoment).
  useSalatLog(today);
  const prayedOn = usePrayedCheck();
  const momentNow = () => suggestMoment(today, new Date(), prayedOn(today));
  const musafir = useMusafir();

  // edit form (a journey is started on the prayer tracker, see MusafirStartSheet)
  const [formOpen, setFormOpen] = useState(false);
  const [destination, setDestination] = useState('');
  const [plannedStay, setPlannedStay] = useState<number>(0);
  // When the journey began: a date plus the last prayer prayed at home that day.
  // Unset = left before Fajr.
  const [startDate, setStartDate] = useState(today);
  const [startAfter, setStartAfter] = useState<PrayerId | undefined>(undefined);
  const openForm = () => {
    if (!musafir) return;
    setStartDate(musafir.startedAt);
    setStartAfter(musafir.startAfter);
    setDestination(musafir.destination ?? '');
    setPlannedStay(musafir.plannedStay ?? 0);
    setFormOpen(true);
  };
  const submitForm = () => {
    updateMusafir({
      startedAt: startDate <= today ? startDate : today,
      startAfter,
      destination: destination.trim() || undefined,
      plannedStay,
    });
    toast.success(t('musafir.updated', 'Journey updated'));
    setFormOpen(false);
  };

  // ending the journey
  const [searchParams] = useSearchParams();
  // /musafir?home=1 comes from Home's "Back home?" with the question already open.
  const [moment, setMomentState] = useState<OpenMoment | null>(() =>
    searchParams.get('home') === '1' && musafir
      ? { kind: 'end', ...(momentNow() ?? { date: today, last: 'isha' }) }
      : null
  );
  // Kept while the dialog closes, so its words do not change on the way out.
  const [lastMomentKind, setLastMomentKind] = useState<OpenMoment['kind']>('end');
  const setMoment = (next: OpenMoment | null) => {
    if (next) setLastMomentKind(next.kind);
    setMomentState(next);
  };
  // Without a place the time is not known: the whole day counts until the person says otherwise.
  const [arriveStay, setArriveStay] = useState(0);
  const askMoment = (kind: OpenMoment['kind']) => {
    setArriveStay(musafir?.plannedStay ?? 0);
    setMoment({
      kind,
      ...(momentNow() ?? { date: today, last: kind === 'end' ? 'isha' : undefined }),
    });
  };
  /** Long enough to be a resident where the person stays, in the view they follow. */
  const staysLong = !!musafir && arriveStay >= schoolMeta(musafir.school).residentAfterDays;
  const [deleteIdx, setDeleteIdx] = useState<number | null>(null);
  const [returned, setReturned] = useState<PastJourney | null>(null);
  const [beforeEnd, setBeforeEnd] = useState<MusafirState | null>(null);
  const confirmMoment = () => {
    if (!moment) return;
    const { kind, ...at } = moment;
    setMoment(null);
    if (kind === 'arrive') {
      updateMusafir({ plannedStay: arriveStay });
      if (staysLong) {
        arriveMusafir(at);
        toast.success(t('musafir.arrived', 'Welcome. Full prayers from now on.'));
      } else toast.success(t('musafir.updated', 'Journey updated'));
    } else if (kind === 'depart') {
      departMusafir(at);
      toast.success(t('musafir.departed', 'Safe travels! Shortened prayers are back.'));
    } else {
      setBeforeEnd(musafir);
      const trip = endMusafir(today, at);
      setReturned(trip);
      if (trip) celebrateGoal();
      else toast.success(t('musafir.offNoTrip', 'Musafir mode is off.'));
    }
  };
  /** Today's prayers that have not begun and are not prayed cannot be "the last one prayed". */
  const isAhead = (date: string, prayer: PrayerId) => {
    const due = date === today ? prayersDue() : null;
    return due !== null && PRAYER_ORDER.indexOf(prayer) >= due && !prayedOn(today)(prayer);
  };
  const discardJourney = () => {
    setMoment(null);
    discardMusafir();
    toast.success(t('musafir.offNoTrip', 'Musafir mode is off.'));
  };
  /** "I'm home" by mistake: the journey goes on as it was. */
  const continueJourney = () => {
    if (beforeEnd) resumeMusafir(beforeEnd, returned);
    setReturned(null);
  };

  // du'a checklist
  const { value: said, setValue: setSaid } = useDayKeyed(salatToday, getDuasSaid);
  const [openDua, setOpenDua] = useState<string | null>('riding');
  const toggleSaid = (id: string) => {
    const next = said.includes(id) ? said.filter((x) => x !== id) : [...said, id];
    setSaid(next);
    setDuasSaid(today, next);
    if (!said.includes(id)) {
      if (next.length === MUSAFIR_DUAS.length) celebrateGoal();
      else celebrateSmall();
    }
  };

  const [openRuling, setOpenRuling] = useState<string | null>(null);
  // Small localStorage read; re-evaluated on every render so it follows start/end.
  const history = getMusafirHistory();

  const active = !!musafir;
  const day = musafir ? journeyDay(musafir, today) : 0;
  const meta = schoolMeta(musafir?.school ?? defaultSchool());
  const resident = musafir ? staysAsResident(musafir) : false;
  const settled = openStay(musafir);
  const saidCount = said.length;

  // A forgotten trip can be back-dated up to 60 days.
  const minStartDate = addDaysYmd(today, -60);

  const fmtDate = (d: string) =>
    formatLocaleDate(new Date(d + 'T12:00:00'), { day: 'numeric', month: 'short' });

  return {
    today,
    musafir,
    formOpen,
    setFormOpen,
    destination,
    setDestination,
    plannedStay,
    setPlannedStay,
    startDate,
    setStartDate,
    startAfter,
    setStartAfter,
    openForm,
    submitForm,
    moment,
    setMoment,
    lastMomentKind,
    askMoment,
    arriveStay,
    setArriveStay,
    staysLong,
    confirmMoment,
    discardJourney,
    isAhead,
    continueJourney,
    settled,
    deleteIdx,
    setDeleteIdx,
    returned,
    setReturned,
    said,
    saidCount,
    openDua,
    setOpenDua,
    toggleSaid,
    openRuling,
    setOpenRuling,
    history,
    active,
    day,
    meta,
    resident,
    minStartDate,
    fmtDate,
    lang,
    bn,
  };
}

export type MusafirPage = ReturnType<typeof useMusafirPage>;
