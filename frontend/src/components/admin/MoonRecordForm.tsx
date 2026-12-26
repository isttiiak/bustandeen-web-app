import { useState, type ReactNode } from 'react';
import { countryName, daysBetween, recordShift } from '@bustandeen/core';
import {
  useCreateMoonSighting,
  type AdminMoonSighting,
  type MoonRebuild,
} from '../../hooks/useAdminMoonSighting.js';
import {
  HIJRI_MONTHS,
  dateProblem,
  hijriText,
  longDate,
  monthName,
  monthText,
  possibleDates,
  previewDays,
  previousMonth,
  recordOf,
  suggestedMonth,
  suggestedNote,
  type MonthOfYear,
} from '../../utils/moonForm.js';
import { shiftText } from '../../utils/moonShiftText.js';
import { BTN_PRIMARY, CARD } from '../bustanStyles.js';
import { ADMIN_INPUT_SM, BTN_SMALL } from './adminParts.js';

const localToday = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The server's reason (e.g. "a Hijri month has 29 or 30 days ..."), if any. */
function errorMessage(err: unknown): string | null {
  const msg = (err as { response?: { data?: { error?: unknown } } } | null)?.response?.data?.error;
  return typeof msg === 'string' ? msg : null;
}

const LABEL = 'block text-xs text-white/80 font-semibold';
const INPUT = `${ADMIN_INPUT_SM} w-full mt-1 h-11`;
const SMALL_BUTTON = `${BTN_SMALL} min-h-[44px]`;

interface DateOptionProps {
  title: string;
  hint?: string;
  tag?: string | false;
  checked: boolean;
  onChoose: () => void;
}
function DateOption({ title, hint, tag, checked, onChoose }: DateOptionProps) {
  return (
    <label
      className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-control border px-4 py-2.5 transition-colors focus-within:ring-2 focus-within:ring-brand-emerald/50 ${
        checked
          ? 'border-brand-emerald bg-brand-emerald/10'
          : 'border-brand-border bg-brand-surface hover:border-brand-emerald/40'
      }`}
    >
      <input
        type="radio"
        name="moon-start-date"
        className="radio radio-sm radio-primary shrink-0"
        checked={checked}
        onChange={onChoose}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-white">{title}</span>
        {hint && <span className="block text-xs text-white/70">{hint}</span>}
      </span>
      {tag && <span className="shrink-0 text-xs text-brand-gold">{tag}</span>}
    </label>
  );
}

function Notice({ tone, children }: { tone: 'gold' | 'emerald' | 'red'; children: ReactNode }) {
  const tones = {
    gold: 'border-brand-gold/50 bg-brand-gold/10',
    emerald: 'border-brand-emerald/60 bg-brand-emerald/10',
    red: 'border-red-400/50 bg-red-500/10',
  };
  return (
    <div
      role={tone === 'red' ? 'alert' : undefined}
      className={`rounded-control border p-3 text-sm text-white ${tones[tone]}`}
    >
      {children}
    </div>
  );
}

interface Props {
  records: AdminMoonSighting[];
  onSaved: (rebuild: MoonRebuild | null) => void;
}

/**
 * Enters the first day of a Hijri month as a committee announced it. The
 * month comes from the country's last record, and so do the two dates it can
 * begin on; no date is ever chosen for the admin.
 */
export function MoonRecordForm({ records, onSaved }: Props) {
  const create = useCreateMoonSighting();
  const [country, setCountry] = useState('BD');
  const [picked, setPicked] = useState<MonthOfYear | null>(null);
  const [date, setDate] = useState('');
  const [other, setOther] = useState(false);
  const [changing, setChanging] = useState(false);
  /** Null until the admin types: then the note follows the chosen date. */
  const [typedNote, setTypedNote] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [wholeMonth, setWholeMonth] = useState(false);

  const month = picked ?? suggestedMonth(records, country, localToday());
  const countryOk = /^[A-Z]{2}$/.test(country);
  const place = countryOk ? countryName(country, 'en') : '';
  const entered = recordOf(records, country, month);
  const monthBefore = previousMonth(month);
  const before = recordOf(records, country, monthBefore);
  const beforeName = monthName(monthBefore);

  const complete = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const problem = complete ? dateProblem(records, country, month, date) : null;
  const note = typedNote ?? (complete && !problem ? suggestedNote(country, month, date) : '');
  const valid =
    countryOk &&
    complete &&
    !problem &&
    note.trim().length >= 3 &&
    (!sourceUrl || sourceUrl.startsWith('https://'));
  const preview =
    countryOk && complete && !problem ? previewDays(records, country, month, date) : [];

  const startAgain = () => {
    setDate('');
    setOther(false);
    setChanging(false);
    setTypedNote(null);
    setSourceUrl('');
    setWholeMonth(false);
    create.reset();
  };
  const chooseMonth = (m: MonthOfYear | null) => {
    setPicked(m);
    startAgain();
  };

  const submit = () => {
    if (!valid) return;
    create.mutate(
      {
        country,
        hijriYear: month.year,
        hijriMonth: month.month,
        startDate: date,
        note: note.trim(),
        ...(sourceUrl ? { sourceUrl: sourceUrl.trim() } : {}),
        ...(entered ? { replaces: entered._id } : {}),
      },
      {
        onSuccess: (data) => {
          // The month just saved stays, now shown as entered.
          chooseMonth(month);
          onSaved(data.rebuild ?? null);
        },
      }
    );
  };

  const typedDate = (
    <label className={LABEL}>
      The 1st of {monthText(month)} in {place}
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={INPUT} />
      {complete && !problem && (
        <span className="block font-normal mt-1 text-white/70">
          {longDate(date)}:{' '}
          {shiftText(
            recordShift({ hijriYear: month.year, hijriMonth: month.month, startDate: date })
          )}
        </span>
      )}
    </label>
  );

  return (
    <div className={`${CARD} p-4 space-y-4`} data-testid="moon-form">
      <div className="grid sm:grid-cols-2 gap-3">
        <label className={LABEL}>
          Country code (ISO, e.g. BD)
          <input
            value={country}
            onChange={(e) => {
              setCountry(e.target.value.toUpperCase().slice(0, 2));
              chooseMonth(null);
            }}
            className={INPUT}
          />
          {place && <span className="block text-white/70 font-normal mt-1">{place}</span>}
        </label>
        <div className={LABEL}>
          <label htmlFor="moon-month">Hijri month and year</label>
          <span className="flex gap-2 mt-1">
            <select
              id="moon-month"
              value={month.month}
              onChange={(e) => chooseMonth({ ...month, month: Number(e.target.value) })}
              className={`${ADMIN_INPUT_SM} flex-1 min-w-0 h-11`}
            >
              {HIJRI_MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="number"
              aria-label="Hijri year"
              value={month.year}
              min={1400}
              max={1600}
              onChange={(e) => chooseMonth({ ...month, year: Number(e.target.value) })}
              className={`${ADMIN_INPUT_SM} w-24 h-11`}
            />
          </span>
        </div>
      </div>

      {countryOk && entered && !changing && (
        <Notice tone="emerald">
          <p className="font-bold">{monthText(month)} is already entered.</p>
          <p>
            It began on {longDate(entered.startDate)}
            {before &&
              ` (${beforeName} had ${daysBetween(before.startDate, entered.startDate)} days)`}
            .
          </p>
          <p className="text-xs text-white/70">Added by {entered.createdBy}</p>
          <button
            type="button"
            onClick={() => setChanging(true)}
            className={`${SMALL_BUTTON} mt-2`}
          >
            Change the date
          </button>
        </Notice>
      )}

      {countryOk && (!entered || changing) && (
        <>
          {before ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-bold text-white">
                {entered
                  ? `Change the first day of ${monthText(month)}`
                  : `The first day of ${monthText(month)} in ${place}`}
              </legend>
              <p className="text-xs text-white/70">
                {entered
                  ? `Entered now: ${longDate(entered.startDate)}.`
                  : `Last record: ${monthText(monthBefore)} began on ${longDate(before.startDate)}. A month has 29 or 30 days.`}
              </p>
              {possibleDates(before).map((day, i) => (
                <DateOption
                  key={day}
                  title={longDate(day)}
                  hint={`${beforeName} has ${29 + i} days`}
                  tag={entered?.startDate === day && 'entered now'}
                  checked={!other && date === day}
                  onChoose={() => {
                    setOther(false);
                    setDate(day);
                  }}
                />
              ))}
              <DateOption
                title="Another date"
                checked={other}
                onChoose={() => {
                  setOther(true);
                  setDate('');
                }}
              />
            </fieldset>
          ) : (
            <Notice tone="gold">
              <p className="font-bold">
                {monthText(monthBefore)}, the month before, has not been entered.
              </p>
              <p>
                Without it the two possible dates of {monthName(month)} cannot be counted. Enter{' '}
                {beforeName} first, or type the announced date yourself.
              </p>
              <button
                type="button"
                onClick={() => chooseMonth(monthBefore)}
                className={`${SMALL_BUTTON} mt-2`}
              >
                Enter {monthText(monthBefore)} first
              </button>
            </Notice>
          )}
          {(other || !before) && typedDate}
          {problem && <Notice tone="red">{problem}</Notice>}

          <label className={LABEL}>
            Note shown to users (what was announced)
            <input
              value={note}
              maxLength={200}
              onChange={(e) => setTypedNote(e.target.value)}
              placeholder="National Moon Sighting Committee: ... begins on ..."
              className={INPUT}
            />
          </label>
          <label className={LABEL}>
            Announcement link (https, optional)
            <input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://"
              className={INPUT}
            />
          </label>

          {preview[2] && preview[3] && (
            <div className="text-xs text-white/80" data-testid="moon-preview">
              <p>
                <b>Preview:</b> in {place}, {longDate(preview[2].day, false)} shows as{' '}
                {preview[2].shown.day} {monthName(preview[2].shown)} and{' '}
                {longDate(preview[3].day, false)} as {preview[3].shown.day}{' '}
                {monthName(preview[3].shown)}.{' '}
                <button
                  type="button"
                  aria-expanded={wholeMonth}
                  onClick={() => setWholeMonth((v) => !v)}
                  className="underline text-brand-gold min-h-[24px]"
                >
                  {wholeMonth ? 'Hide the month' : 'See the whole month'}
                </button>
              </p>
              {wholeMonth && (
                <>
                  <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                    {preview.map((r) => (
                      <li key={r.day} className="flex justify-between gap-2 py-0.5 tabular-nums">
                        <span className="text-white/70">{r.day}</span>
                        <span
                          className={r.differs ? 'text-brand-gold font-semibold' : 'text-white'}
                        >
                          {hijriText(r.shown)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-white/70 mt-1">Gold: differs from Umm al-Qura.</p>
                </>
              )}
            </div>
          )}
          {create.isError && (
            <p role="alert" className="text-xs text-red-300">
              {errorMessage(create.error) ?? 'Could not save. Check the fields and try again.'}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={submit}
              disabled={!valid || create.isPending}
              className={BTN_PRIMARY}
            >
              {entered ? 'Save the new date' : 'Add record'}
            </button>
            {entered && (
              <button type="button" onClick={startAgain} className={SMALL_BUTTON}>
                Keep it as it is
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
