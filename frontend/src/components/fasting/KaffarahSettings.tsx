import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScaleIcon } from '@heroicons/react/24/outline';
import { fastDate } from '@bustandeen/core';
import type { FastingSummary, useUpdateFastingProfile } from '../../hooks/useFasting.js';
import { OATH_DAYS, OATH_SCHOOL_REFS, OBLIGATORY_META } from '../../utils/fastingRules.js';
import { kaffarahStart } from '../../utils/kaffarahStart.js';
import { formatLocaleDate } from '../../utils/localeDate.js';
import { BTN_PRIMARY, BTN_SECONDARY, OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { ManageProgress, RefLink } from './fastingParts.js';
import KaffarahGap from './KaffarahGap.js';

const RAMADAN_DAYS = 60;
const NOTE = 'text-white/70 text-[11px] leading-relaxed';

interface Props {
  summary: FastingSummary | undefined;
  updateProfile: ReturnType<typeof useUpdateFastingProfile>;
}

/** The kaffarah card of the fasting settings: set one up, see its count, change or stop it. */
export default function KaffarahSettings({ summary, updateProfile }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const kaffarah = summary?.profile.kaffarah;
  const active = kaffarah?.active ?? false;
  const target = kaffarah?.targetDays ?? RAMADAN_DAYS;
  const oath = active && target === OATH_DAYS;

  return (
    <div className="rounded-card border border-brand-border border-t-2 border-t-brand-warm bg-brand-surface shadow-elev-2 p-4 space-y-3">
      <div className="flex items-center gap-2.5">
        <span className="w-9 h-9 rounded-control bg-brand-warm/10 text-brand-warm grid place-items-center shrink-0">
          <ScaleIcon className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-white font-bold text-sm leading-tight">
            {t('fasting.kaffarahExpiation', 'Kaffārah: expiation')}
          </p>
          {/* Which kaffarah it is, the person says: until then nothing is said about it. */}
          {active && !open && (
            <p className="text-white/70 text-[11px]">
              {oath
                ? t('fasting.kaffarahOathNote', 'For a broken oath')
                : t('fasting.kaffarahConsecutiveNote', 'Consecutive days required (Bukhārī 1936)')}
            </p>
          )}
        </div>
      </div>
      {open ? (
        <KaffarahForm
          summary={summary}
          updateProfile={updateProfile}
          onClose={() => setOpen(false)}
        />
      ) : active && summary ? (
        <>
          <KaffarahProgress summary={summary} />
          <div className="flex gap-2">
            <button
              onClick={() => setOpen(true)}
              className={`${BTN_SECONDARY} flex-1 min-h-[44px]`}
            >
              {t('fasting.kaffarahChange', 'Change')}
            </button>
            <button
              disabled={updateProfile.isPending}
              onClick={() =>
                updateProfile.mutate({ kaffarah: { active: false, targetDays: target } })
              }
              className={`${BTN_SECONDARY} flex-1 min-h-[44px]`}
            >
              {t('fasting.stop', 'Stop')}
            </button>
          </div>
          <KaffarahSources days={target} />
        </>
      ) : (
        <>
          <p className="text-white/70 text-xs">
            {t('fasting.onlyIfApplies', 'Only start this if it applies to you.')}
          </p>
          <button onClick={() => setOpen(true)} className={`${BTN_PRIMARY} w-full min-h-[44px]`}>
            {t('fasting.start', 'Start')}
          </button>
        </>
      )}
    </div>
  );
}

function KaffarahProgress({ summary }: { summary: FastingSummary }) {
  const { t } = useTranslation();
  const { targetDays, startDate, oathCount } = summary.profile.kaffarah;
  const { currentRun, completed } = summary.kaffarah;
  const oath = targetDays === OATH_DAYS;
  const left = Math.max(0, targetDays - currentRun);
  return (
    <>
      <ManageProgress
        done={currentRun}
        target={targetDays}
        color="rgb(var(--c-warm))"
        doneLabel={
          left === 0
            ? t('fasting.kaffarahComplete', "Complete, māshā'Allāh!")
            : oath
              ? t('fasting.kaffarahOathLeft', '{{left}} to go. {{total}} kept in all.', {
                  left,
                  total: completed,
                })
              : t('fasting.kaffarahDaysToGo', '{{count}} consecutive days to go', { count: left })
        }
        extra={
          oath
            ? undefined
            : t('fasting.kaffarahExtra', 'current run: {{run}} · lifetime total: {{total}}', {
                run: currentRun,
                total: completed,
              })
        }
      />
      <KaffarahGap summary={summary} inSettings />
      {oath && (
        <>
          <p className="text-white/80 text-xs">
            {oathCount === 'apart' && startDate
              ? t('fasting.kaffarahCountedApart', 'Days may be apart, counted from {{date}}.', {
                  date: formatLocaleDate(new Date(`${startDate}T12:00:00`), {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  }),
                })
              : t('fasting.kaffarahCountedInRow', 'Counted in a row.')}
          </p>
          <p className={NOTE}>
            {t(
              'fasting.kaffarahOathDiffer',
              'Scholars differ on whether these 3 days must be in a row. Follow the scholars you trust.'
            )}
          </p>
          <p className={NOTE}>
            <OathFirst />
          </p>
        </>
      )}
    </>
  );
}

/** Fasting is not the first expiation of an oath (Quran 5:89). */
function OathFirst() {
  const { t } = useTranslation();
  return t(
    'fasting.kaffarahAlternative',
    'Feeding or clothing ten poor people comes first. Fasting 3 days is only for someone who cannot do that (Quran 5:89).'
  );
}

function KaffarahSources({ days }: { days: number }) {
  const oath = days === OATH_DAYS;
  const refs = OBLIGATORY_META[1]!.refs.filter((r) => (r.grade === 'Quran') === oath);
  return (
    <div className="flex gap-2 flex-wrap">
      {[...refs, ...(oath ? OATH_SCHOOL_REFS : [])].map((r) => (
        <RefLink key={r.url} r={r} />
      ))}
    </div>
  );
}

function Choice({
  title,
  note,
  selected,
  onSelect,
}: {
  title: string;
  note: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`w-full min-h-[44px] text-left px-3 py-2.5 rounded-control border transition-colors ${selected ? OPTION_ON : OPTION_OFF}`}
    >
      <span className="block text-sm font-bold text-white">{title}</span>
      <span className="block text-xs text-white/80 leading-relaxed mt-0.5">{note}</span>
    </button>
  );
}

/** Which kaffarah, how the 3 days are counted and from which day. Nothing is saved before the button. */
export function KaffarahForm({ summary, updateProfile, onClose }: Props & { onClose: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const today = fastDate();
  const kaffarah = summary?.profile.kaffarah;
  const active = kaffarah?.active ?? false;
  const [days, setDays] = useState<number | null>(active ? (kaffarah?.targetDays ?? null) : null);
  const [apart, setApart] = useState(active && kaffarah?.oathCount === 'apart');
  const [typed, setTyped] = useState<string | null>(null);
  const oath = days === OATH_DAYS;
  const suggested = kaffarahStart(summary, days ?? RAMADAN_DAYS, today);
  const start = typed ?? suggested.date;
  const ready = days !== null && start !== '' && start <= today;

  const save = () => {
    if (!ready) return;
    updateProfile.mutate(
      {
        kaffarah: {
          active: true,
          targetDays: days,
          startDate: start,
          ...(oath && { oathCount: apart ? 'apart' : 'in_a_row' }),
        },
      },
      { onSuccess: onClose }
    );
  };

  const which = t('fasting.kaffarahWhich', 'What is it for?');
  const how = t('fasting.kaffarahHow', 'How should the 3 days be counted?');
  return (
    <div className="space-y-3">
      <p className="text-white/70 text-xs">
        {t('fasting.onlyIfApplies', 'Only start this if it applies to you.')}
      </p>
      <div role="radiogroup" aria-label={which} className="space-y-2">
        <p className="text-white text-sm font-bold">{which}</p>
        <Choice
          title={t('fasting.kaffarah60Days', '60 days, in a row')}
          note={t('fasting.kaffarah60For', 'For a Ramadan fast that needs kaffarah')}
          selected={days === RAMADAN_DAYS}
          onSelect={() => setDays(RAMADAN_DAYS)}
        />
        <Choice
          title={t('fasting.kaffarah3Days', '3 days')}
          note={t('fasting.kaffarahOathNote', 'For a broken oath')}
          selected={oath}
          onSelect={() => setDays(OATH_DAYS)}
        />
      </div>
      {oath && (
        <>
          <p className="rounded-control border border-brand-gold/50 px-3 py-2.5 text-white text-sm leading-relaxed">
            <OathFirst />
          </p>
          <div role="radiogroup" aria-label={how} className="space-y-2">
            <p className="text-white text-sm font-bold">{how}</p>
            <Choice
              title={t('fasting.kaffarahInRow', 'In a row')}
              note={t(
                'fasting.kaffarahInRowWho',
                'Hanafi school, and the main Hanbali view. After a gap, the count begins again.'
              )}
              selected={!apart}
              onSelect={() => setApart(false)}
            />
            <Choice
              title={t('fasting.kaffarahApart', 'May be apart')}
              note={t(
                'fasting.kaffarahApartWho',
                "Maliki school, and the stronger Shafi'i view. Every kaffarah fast from your start date counts."
              )}
              selected={apart}
              onSelect={() => setApart(true)}
            />
          </div>
          <p className={NOTE}>
            {t('fasting.kaffarahDiffer', 'Scholars differ on this. Follow the scholars you trust.')}
          </p>
        </>
      )}
      {days !== null && (
        <>
          <div>
            <label htmlFor={id} className="text-white text-sm font-bold">
              {t('fasting.kaffarahFirstDay', 'First day of this kaffarah')}
            </label>
            <input
              id={id}
              type="date"
              value={start}
              max={today}
              aria-describedby={`${id}-note`}
              onChange={(e) => setTyped(e.target.value)}
              className="input input-bordered w-full mt-1 rounded-control bg-brand-deep border-brand-border text-white"
            />
            <p id={`${id}-note`} className={`${NOTE} mt-1`}>
              {t('fasting.kaffarahFirstDayNote', 'Kaffarah fasts from this day on are counted.')}{' '}
              {suggested.fromLog &&
                typed === null &&
                t(
                  'fasting.kaffarahFirstDaySuggested',
                  'This date is suggested from the fasts you logged. Change it if it is not right.'
                )}
            </p>
          </div>
          <KaffarahSources days={days} />
        </>
      )}
      <div className="flex gap-2">
        <button onClick={onClose} className={`${BTN_SECONDARY} min-h-[44px]`}>
          {t('common.cancel')}
        </button>
        <button
          onClick={save}
          disabled={!ready || updateProfile.isPending}
          className={`${BTN_PRIMARY} flex-1 min-h-[44px]`}
        >
          {active ? t('common.save') : t('fasting.kaffarahStartCount', 'Start counting')}
        </button>
      </div>
    </div>
  );
}
