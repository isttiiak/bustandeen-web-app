import { useId, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { SparklesIcon } from '@heroicons/react/24/outline';
import { addDaysYmd, readSavedPlace, ymdNoon } from '@bustandeen/core';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useEscapeKey } from '../../hooks/useEscapeKey.js';
import {
  useSalatAuto,
  useSetSalatAuto,
  type AutoMark,
  type AutoMarkInput,
} from '../../hooks/useSalatAuto.js';
import { formatLocaleDate, formatLocaleNumber } from '../../utils/localeDate.js';
import { salatToday } from '../../utils/salatDay.js';
import { tasbihModeMeta, type TasbihMode } from '../../utils/salatPrefs.js';
import {
  BTN_PRIMARY,
  BTN_QUIET,
  DIALOG,
  ITEM,
  OPTION_OFF,
  OPTION_ON,
  SECTION_TITLE,
} from '../bustanStyles.js';
import Switch from '../Switch.js';

const PRESETS = [3, 5, 7];
const PLACES = [
  ['home', 'salatTracker.locHome'],
  ['mosque', 'salatTracker.locMosque'],
  ['jamat', 'salatTracker.locJamat'],
] as const;
const CHIP = 'min-h-11 px-3 rounded-control border text-xs font-semibold transition-colors';

const longDay = (ymd: string) =>
  formatLocaleDate(ymdNoon(ymd), { weekday: 'long', day: 'numeric', month: 'long' });

const rowText = (title: string, sub: string) => (
  <span className="flex-1 min-w-0">
    <span className="block text-white text-sm font-semibold">{title}</span>
    <span className="block text-white/70 text-xs mt-0.5 leading-snug">{sub}</span>
  </span>
);

/** "Auto-mark prayers" in Prayer Tracker settings. Its extras show only while it is on. */
export default function AutoMarkSettings({
  tasbih,
  autoCount,
}: {
  tasbih: TasbihMode;
  /** "Auto-count dhikr": off means the extras are only ticked. */
  autoCount: boolean;
}) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const { data } = useSalatAuto();
  const save = useSetSalatAuto();
  const [asking, setAsking] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const customId = useId();
  if (!user || !data) return null;

  const saved = data.autoMark;
  const now: AutoMark = save.isPending ? { ...saved, ...save.variables } : saved;
  const change = (patch: Partial<AutoMarkInput>, done?: string) =>
    save.mutate(
      {
        on: saved.on,
        place: saved.place,
        tasbeeh: saved.tasbeeh,
        ayatulKursi: saved.ayatulKursi,
        every: saved.every,
        ...patch,
      },
      {
        onSuccess: () => {
          if (done) toast.success(done);
        },
        onError: () => toast.error(t('autoMark.saveFailed')),
      }
    );
  const custom = customOpen || !PRESETS.includes(now.every);
  const days = (n: number) => t('autoMark.days', { count: n, n: formatLocaleNumber(n) });
  const steps = tasbihModeMeta(tasbih)
    .steps.map((s) => formatLocaleNumber(s.count))
    .join(' · ');

  const extra = (title: string, sub: string, key: 'tasbeeh' | 'ayatulKursi') => (
    <label className={`${ITEM} flex items-center gap-3 cursor-pointer`}>
      {rowText(title, autoCount ? sub : t('autoMark.tickOnly'))}
      <Switch
        size="sm"
        checked={now[key]}
        disabled={save.isPending}
        onChange={(e) => change({ [key]: e.target.checked })}
        aria-label={title}
      />
    </label>
  );

  return (
    <section data-testid="auto-mark-settings">
      <h3 className={SECTION_TITLE}>
        <SparklesIcon className="w-4 h-4 text-brand-emerald" aria-hidden="true" />
        {t('autoMark.title')}
      </h3>
      <label className={`${ITEM} mt-3 flex items-center gap-3 cursor-pointer`}>
        <span className="flex-1 min-w-0 text-white/70 text-xs leading-relaxed">
          {t('autoMark.desc')}
        </span>
        <Switch
          checked={now.on}
          disabled={save.isPending}
          onChange={(e) =>
            e.target.checked ? setAsking(true) : change({ on: false }, t('autoMark.offToast'))
          }
          aria-label={t('autoMark.title')}
        />
      </label>

      {saved.on && now.on && (
        <div className="mt-2.5 space-y-2.5">
          {!readSavedPlace() && (
            <p className="text-brand-gold text-xs leading-relaxed">{t('autoMark.noPlace')}</p>
          )}
          <div className={ITEM}>
            <label className="flex items-center gap-3 cursor-pointer">
              {rowText(t('autoMark.place'), t('autoMark.placeSub'))}
              <Switch
                size="sm"
                checked={now.place !== null}
                disabled={save.isPending}
                onChange={(e) =>
                  change({
                    place: e.target.checked ? (user.gender === 'female' ? 'home' : 'mosque') : null,
                  })
                }
                aria-label={t('autoMark.place')}
              />
            </label>
            {now.place && (
              <div className="flex flex-wrap gap-2 mt-3">
                {PLACES.map(([value, key]) => (
                  <button
                    key={value}
                    type="button"
                    disabled={save.isPending}
                    aria-pressed={now.place === value}
                    onClick={() => change({ place: value })}
                    className={`${CHIP} ${now.place === value ? OPTION_ON : OPTION_OFF}`}
                  >
                    {t(key)}
                  </button>
                ))}
              </div>
            )}
          </div>
          {extra(t('autoMark.tasbeeh'), t('autoMark.tasbeehSub', { steps }), 'tasbeeh')}
          {extra(t('salatSettings.ayatulKursiTitle'), t('autoMark.kursiSub'), 'ayatulKursi')}

          <div className={ITEM}>
            <p className="text-white text-sm font-semibold">{t('autoMark.every')}</p>
            <div className="flex flex-wrap gap-2 mt-2.5">
              {PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={save.isPending}
                  aria-pressed={!custom && now.every === n}
                  onClick={() => {
                    setCustomOpen(false);
                    if (n !== saved.every) change({ every: n });
                  }}
                  className={`${CHIP} ${!custom && now.every === n ? OPTION_ON : OPTION_OFF}`}
                >
                  {days(n)}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={custom}
                onClick={() => setCustomOpen(true)}
                className={`${CHIP} ${custom ? OPTION_ON : OPTION_OFF}`}
              >
                {t('autoMark.custom')}
              </button>
            </div>
            {custom && (
              <div className="flex items-center justify-between gap-3 mt-3">
                <label htmlFor={customId} className="text-white/80 text-xs">
                  {t('autoMark.customLabel')}
                </label>
                <input
                  key={saved.every}
                  id={customId}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={30}
                  defaultValue={saved.every}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  onBlur={(e) => {
                    const n = Math.round(Number(e.target.value));
                    const every = n >= 1 ? Math.min(30, n) : saved.every;
                    e.target.value = String(every);
                    if (every !== saved.every) change({ every });
                  }}
                  className="w-20 min-h-11 rounded-control border border-brand-border bg-brand-deep text-white text-center text-sm"
                />
              </div>
            )}
            {saved.due && (
              <p className="text-white/70 text-xs mt-3">
                {t('autoMark.next', { date: longDay(saved.due) })}
              </p>
            )}
          </div>
        </div>
      )}

      {asking && (
        <Consent
          every={saved.every}
          brother={user.gender !== 'female'}
          onCancel={() => setAsking(false)}
          onAgree={() => {
            setAsking(false);
            change({ on: true }, t('autoMark.onToast'));
          }}
        />
      )}
    </section>
  );
}

/** What the mode does, in four lines, before it can be turned on. */
function Consent({
  every,
  brother,
  onAgree,
  onCancel,
}: {
  every: number;
  brother: boolean;
  onAgree: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [agreed, setAgreed] = useState(false);
  useEscapeKey(onCancel);
  const fact = (title: string, text: ReactNode) => (
    <div>
      <dt className="text-white text-sm font-semibold">{title}</dt>
      <dd className="text-white/75 text-sm leading-relaxed mt-0.5">{text}</dd>
    </div>
  );
  return createPortal(
    <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div className="min-h-full grid place-items-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auto-consent-title"
          className={`${DIALOG} w-full max-w-md p-5 space-y-5`}
        >
          <h2 id="auto-consent-title" className="font-display text-white font-bold text-xl">
            {t('autoMark.consent.title')}
          </h2>
          <dl className="space-y-3.5">
            {fact(
              t('autoMark.consent.what'),
              `${t('autoMark.consent.whatText')}${brother ? ` ${t('autoMark.consent.jumuah')}` : ''}`
            )}
            {fact(t('autoMark.consent.when'), t('autoMark.consent.whenText'))}
            {fact(t('autoMark.consent.missed'), t('autoMark.consent.missedText'))}
            {fact(
              t('autoMark.consent.checkIn'),
              t('autoMark.consent.checkInText', {
                date: longDay(addDaysYmd(salatToday(), every)),
                count: every,
                n: formatLocaleNumber(every),
              })
            )}
          </dl>
          <label className="flex items-start gap-3 rounded-control border border-brand-border bg-brand-surface/50 p-3 cursor-pointer">
            <input
              // The sheet was just opened by a tap; this is its first control.
              ref={(el) => el?.focus()}
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="checkbox checkbox-primary mt-0.5 shrink-0"
            />
            <span className="text-white/85 text-sm leading-relaxed">
              {t('autoMark.consent.agree')}
            </span>
          </label>
          <div className="flex flex-col gap-2">
            <button type="button" disabled={!agreed} onClick={onAgree} className={BTN_PRIMARY}>
              {t('autoMark.consent.turnOn')}
            </button>
            <button type="button" onClick={onCancel} className={BTN_QUIET}>
              {t('autoMark.consent.notNow')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
