import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';
import { translateSalatName } from '@bustandeen/core';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import {
  PRAYER_ORDER,
  SCHOOLS,
  defaultSchool,
  savePastJourney,
  schoolMeta,
  type JourneyProblem,
  type MusafirSchool,
  type MusafirStay,
  type PastJourney,
  type PrayerMoment,
} from '../../utils/musafir.js';
import { FIELD, LABEL, chip } from './musafirShared.js';
import { type MusafirPage } from './useMusafirPage.js';

/** A day and the last prayer before the turning point on it. */
function MomentFields({
  value,
  onChange,
  day,
  last,
  none,
  page,
}: {
  value: PrayerMoment;
  onChange: (next: PrayerMoment) => void;
  day: string;
  last: string;
  none: string;
  page: MusafirPage;
}) {
  const { t } = useTranslation();
  const lastId = useId();
  return (
    <div>
      <label className="block">
        <span className={LABEL}>{day}</span>
        <input
          type="date"
          value={value.date}
          max={page.today}
          onChange={(e) => onChange({ ...value, date: e.target.value })}
          className={FIELD}
        />
      </label>
      <p id={lastId} className={`${LABEL} mt-3`}>
        {last}
      </p>
      <div role="group" aria-labelledby={lastId} className="flex flex-wrap gap-1.5 mt-1.5">
        {([undefined, ...PRAYER_ORDER] as const)
          .filter((p) => !p || p === value.last || !page.isAhead(value.date, p))
          .map((p) => (
            <button
              key={p ?? 'none'}
              type="button"
              onClick={() => onChange({ ...value, last: p })}
              aria-pressed={value.last === p}
              className={chip(value.last === p)}
            >
              {p ? translateSalatName(p, p, t) : none}
            </button>
          ))}
      </div>
    </div>
  );
}

/** Adds a journey that was never logged, or changes one in the history (`original`). */
export default function PastJourneyForm({
  page,
  original,
  onClose,
}: {
  page: MusafirPage;
  original: PastJourney | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { bn, today, isAhead } = page;
  const [destination, setDestination] = useState(original?.destination ?? '');
  const [start, setStart] = useState<PrayerMoment>({
    date: original?.from ?? '',
    last: original?.startAfter,
  });
  const [end, setEnd] = useState<PrayerMoment>({
    date: original?.to ?? '',
    last: original?.endAfter ?? 'isha',
  });
  const [school, setSchool] = useState<MusafirSchool>(original?.school ?? defaultSchool());
  const [stays, setStays] = useState<MusafirStay[]>(() =>
    (original?.stays ?? []).map((x) => (x.to ? x : { ...x, to: original!.to, toAfter: 'isha' }))
  );
  const [problem, setProblem] = useState<JourneyProblem | null>(null);
  const stay = stays[0];

  const problems: Record<JourneyProblem, string> = {
    date: t('musafir.pastBadDate', 'Please fill in every date.'),
    future: t('musafir.pastFuture', 'A past journey can only have prayers that have come already.'),
    order: t('musafir.pastOrder', 'You came home before the first prayer of this journey.'),
    overlap: t(
      'musafir.pastOverlap',
      'You have another journey on some of these days. Change that one instead.'
    ),
    stay: t('musafir.pastStayOutside', 'The stay has to be within the journey.'),
    full: t(
      'musafir.pastFull',
      'Your travel history is full. Remove an old journey to add this one.'
    ),
  };

  const save = () => {
    const ahead = [start, end, ...stays.map((x) => ({ date: x.to ?? '', last: x.toAfter }))].some(
      (m) => m.last && m.date === today && isAhead(m.date, m.last)
    );
    const found = ahead
      ? 'future'
      : savePastJourney({ start, end, destination, school, stays }, today, original);
    setProblem(found);
    if (found) return;
    page.setReturned(null); // "Continue the journey" would bring the old version back
    toast.success(
      original
        ? t('musafir.updated', 'Journey updated')
        : t('musafir.pastAdded', 'Journey added to your history')
    );
    onClose();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      aria-label={
        original
          ? t('musafir.pastEditTitle', 'Change this journey')
          : t('musafir.pastAddTitle', 'Add a past journey')
      }
      className="mt-3 rounded-control border border-brand-border bg-brand-surface/40 p-4 space-y-5"
    >
      <h4 className="text-white/90 text-sm font-bold">
        {original
          ? t('musafir.pastEditTitle', 'Change this journey')
          : t('musafir.pastAddTitle', 'Add a past journey')}
      </h4>

      <label className="block">
        <span className={LABEL}>{t('musafir.destinationLabel', 'Destination (optional)')}</span>
        <input
          value={destination}
          maxLength={60}
          onChange={(e) => setDestination(e.target.value)}
          placeholder={t(
            'musafir.destinationPlaceholder',
            'e.g. Makkah, Sylhet, grandma’s village'
          )}
          className={FIELD}
        />
      </label>

      <MomentFields
        page={page}
        value={start}
        onChange={setStart}
        day={t('musafir.startDateLabel', 'When did you set out?')}
        last={t('musafir.startAfterLabel', 'Last prayer you prayed at home that day')}
        none={t('musafir.startAfterNone', 'None, left before Fajr')}
      />
      <MomentFields
        page={page}
        value={end}
        onChange={setEnd}
        day={t('musafir.endDay', 'When did you get home?')}
        last={t('musafir.endLast', 'Last prayer you prayed on the journey that day')}
        none={t('musafir.endNone', 'None, home before Fajr')}
      />

      <div>
        <p className={LABEL}>{t('musafir.schoolLabel', 'Which view do you follow?')}</p>
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {SCHOOLS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSchool(s.id)}
              aria-pressed={school === s.id}
              className={chip(school === s.id)}
            >
              {bn ? s.labelBn : s.label}
            </button>
          ))}
        </div>
      </div>

      {stays.length > 1 ? (
        <p className="text-white/70 text-xs leading-relaxed">
          {t('musafir.pastStaysKept', 'Your stays as a resident on this journey are kept.')}
        </p>
      ) : (
        <div className="space-y-4">
          <div>
            <button
              type="button"
              aria-pressed={!!stay}
              onClick={() =>
                setStays(stay ? [] : [{ from: start.date, to: end.date, after: start.last }])
              }
              className={chip(!!stay)}
            >
              {t('musafir.pastStay', 'I was a resident there for a while')}
            </button>
            <p className="text-white/65 text-[11px] mt-1.5 leading-relaxed">
              {t(
                'musafir.pastStayHint',
                'If you planned to stay {{days}} days or more in one place. Those prayers count in full.',
                { days: formatLocaleNumber(schoolMeta(school).residentAfterDays) }
              )}
            </p>
          </div>
          {stay && (
            <>
              <MomentFields
                page={page}
                value={{ date: stay.from, last: stay.after }}
                onChange={(m) => setStays([{ ...stay, from: m.date, after: m.last }])}
                day={t('musafir.arriveDay', 'When did you arrive?')}
                last={t('musafir.arriveLast', 'Last prayer you prayed on the road that day')}
                none={t('musafir.arriveNone', 'None, there before Fajr')}
              />
              <MomentFields
                page={page}
                value={{ date: stay.to ?? '', last: stay.toAfter }}
                onChange={(m) => setStays([{ ...stay, to: m.date, toAfter: m.last }])}
                day={t('musafir.departDay', 'When did you leave?')}
                last={t('musafir.departLast', 'Last prayer you prayed there that day')}
                none={t('musafir.departNone', 'None, left before Fajr')}
              />
            </>
          )}
        </div>
      )}

      <p className="text-white/75 text-xs leading-relaxed">
        {t(
          'musafir.pastPrayersNote',
          'Prayers you already marked stay as they are. Missed or unmarked prayers of this journey count as travel prayers.'
        )}
      </p>
      {problem && (
        <p role="alert" className="text-red-400 text-xs font-bold leading-relaxed">
          {problems[problem]}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className={`${BTN_PRIMARY} flex-1 !py-3`}>
          {t('musafir.save', 'Save')}
        </button>
        <button type="button" onClick={onClose} className={BTN_SECONDARY}>
          {t('musafir.cancel', 'Cancel')}
        </button>
      </div>
    </form>
  );
}
