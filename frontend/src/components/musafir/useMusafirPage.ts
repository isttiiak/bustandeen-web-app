import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { prayersDue, salatToday } from '../../utils/salatDay.js';
import { formatLocaleDate } from '../../utils/localeDate.js';
import { celebrateSmall, celebrateGoal } from '../../utils/celebrate.js';
import { useSalatLog, type PrayerId } from '../../hooks/useSalatLog.js';
import { usePrayedCheck } from '../../hooks/usePrayedCheck.js';
import { useLiveDay } from '../../hooks/useLiveDay.js';
import { useDayKeyed } from '../../hooks/useDayKeyed.js';
import {
  useMusafir,
  startMusafir,
  updateMusafir,
  endMusafir,
  arriveMusafir,
  departMusafir,
  discardMusafir,
  resumeMusafir,
  openStay,
  musafirAppliesTo,
  suggestMoment,
  PRAYER_ORDER,
  defaultSchool,
  journeyDay,
  schoolMeta,
  staysAsResident,
  jamAllowed,
  getMusafirHistory,
  getDuasSaid,
  suggestStartAfter,
  setDuasSaid,
  FARD_RAKAT,
  travelRakat,
  MUSAFIR_DUAS,
  type MusafirSchool,
  type MusafirState,
  type PastJourney,
  type PrayerMoment,
} from '../../utils/musafir.js';
import { readPlaceName } from '../settings/savedPlace.js';
import { placeLabel } from '../../utils/placeLabel.js';
import { PRAYERS, STAY_PRESETS } from './musafirShared.js';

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

  // setup / edit form
  const [formOpen, setFormOpen] = useState(false);
  const [destination, setDestination] = useState('');
  const [plannedStay, setPlannedStay] = useState<number>(0);
  // The typed number of days, when it is not one of the chips.
  const [otherStay, setOtherStay] = useState('');
  const [school, setSchool] = useState<MusafirSchool>(() => defaultSchool());
  // When the journey began: a date plus the last prayer prayed at home that day
  // (for a sudden trip logged later). Unset = left before Fajr.
  const [startDate, setStartDate] = useState(today);
  const [startAfter, setStartAfter] = useState<PrayerId | undefined>(undefined);
  const openForm = () => {
    setStartDate(musafir?.startedAt ?? today);
    setStartAfter(
      musafir ? musafir.startAfter : suggestStartAfter(today, new Date(), prayedOn(today))
    );
    setDestination(musafir?.destination ?? '');
    const stay = musafir?.plannedStay ?? 0;
    setPlannedStay(stay);
    setOtherStay(STAY_PRESETS.includes(stay) ? '' : String(stay));
    setSchool(musafir?.school ?? defaultSchool());
    setFormOpen(true);
  };
  const submitForm = () => {
    if (musafir) {
      updateMusafir({
        startedAt: startDate <= today ? startDate : today,
        startAfter,
        destination: destination.trim() || undefined,
        plannedStay,
        school,
      });
      toast.success(t('musafir.updated', 'Journey updated'));
    } else {
      startMusafir({ today, startedAt: startDate, startAfter, destination, plannedStay, school });
      celebrateSmall();
      toast.success(t('musafir.started', 'Safe travels! Musafir mode is on.'), {
        duration: 3500,
      });
    }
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
  const askMoment = (kind: OpenMoment['kind']) =>
    setMoment({
      kind,
      ...(momentNow() ?? { date: today, last: kind === 'end' ? 'isha' : undefined }),
    });
  const [deleteIdx, setDeleteIdx] = useState<number | null>(null);
  const [returned, setReturned] = useState<PastJourney | null>(null);
  const [beforeEnd, setBeforeEnd] = useState<MusafirState | null>(null);
  const confirmMoment = () => {
    if (!moment) return;
    const { kind, ...at } = moment;
    setMoment(null);
    if (kind === 'arrive') {
      arriveMusafir(at);
      toast.success(t('musafir.arrived', 'Welcome. Full prayers from now on.'));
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

  // Where the shown prayer times are for: a traveller's may still be home's.
  const savedName = readPlaceName();
  const placeName = savedName ? placeLabel(savedName, lang) : null;

  const active = !!musafir;
  const day = musafir ? journeyDay(musafir, today) : 0;
  const meta = schoolMeta(musafir?.school ?? school);
  const resident = musafir ? staysAsResident(musafir) : false;
  const settled = openStay(musafir);
  // Before a journey the cards show what one changes; on it, what is true today.
  const isTravelToday = (p: PrayerId) => !musafir || musafirAppliesTo(musafir, today, p);
  const canJoin = jamAllowed(musafir?.school ?? school);
  const savedRakat = PRAYERS.filter((p) => isTravelToday(p.id)).reduce(
    (n, p) => n + FARD_RAKAT[p.id] - travelRakat(p.id),
    0
  );
  const saidCount = said.length;

  // A forgotten trip can be back-dated up to 60 days.
  const minStartDate = (() => {
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() - 60);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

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
    otherStay,
    setOtherStay,
    school,
    setSchool,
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
    confirmMoment,
    discardJourney,
    isAhead,
    continueJourney,
    settled,
    placeName,
    isTravelToday,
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
    canJoin,
    savedRakat,
    minStartDate,
    fmtDate,
    lang,
    bn,
  };
}

export type MusafirPage = ReturnType<typeof useMusafirPage>;
