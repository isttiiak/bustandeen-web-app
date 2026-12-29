import toast from 'react-hot-toast';
import { usePrayedCheck } from '../../hooks/usePrayedCheck.js';
import { useTranslation } from 'react-i18next';
import { BriefcaseIcon, ChevronDoubleRightIcon, LanguageIcon } from '@heroicons/react/24/outline';
import i18n, { LANGUAGES } from '../../i18n.js';
import {
  defaultSchool,
  endMusafir,
  journeyDay,
  schoolMeta,
  startMusafir,
  suggestMoment,
  suggestStartAfter,
  useMusafir,
} from '../../utils/musafir.js';
import { formatLocaleDate } from '../../utils/localeDate.js';
import { translateSalatName } from '@bustandeen/core';
import { salatToday } from '../../utils/salatDay.js';
import { LinkRow, OPTION_OFF, OPTION_ON, SwitchRow } from './settingsParts.js';

/** English or Bangla, changed in place. */
export function LanguageRow() {
  const { t } = useTranslation();
  // Each language by its own name only; the list's label adds "(Bengali)".
  const name = (label: string) => label.replace(/\s*\(.*\)$/, '');
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 min-h-[60px] px-4 py-2.5 lg:gap-x-4 lg:min-h-[72px] lg:px-6">
      <LanguageIcon className="w-5 h-5 shrink-0 text-brand-emerald" aria-hidden="true" />
      <span className="flex-1 text-white font-bold text-sm lg:text-base">
        {t('settings.language')}
      </span>
      <div role="group" aria-label={t('settings.language')} className="grid grid-cols-2 gap-1.5">
        {LANGUAGES.map((l) => {
          const on = i18n.resolvedLanguage === l.id;
          return (
            <button
              key={l.id}
              lang={l.id}
              onClick={() => void i18n.changeLanguage(l.id)}
              aria-pressed={on}
              className={`min-h-[44px] rounded-control border px-3 text-sm font-bold transition-colors ${
                on ? OPTION_ON : OPTION_OFF
              }`}
            >
              {name(l.label)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Musafir mode on or off; while it is on, a row to the journey itself. */
export function MusafirRows() {
  const { t } = useTranslation();
  const musafir = useMusafir();
  const prayedOn = usePrayedCheck();
  const toggle = (on: boolean) => {
    const now = new Date();
    const today = salatToday(now);
    if (on) {
      startMusafir({
        today,
        startAfter: suggestStartAfter(today, now, prayedOn(today)),
        school: defaultSchool(),
      });
      toast.success(t('settings.musafirStarted'));
    } else {
      endMusafir(today, suggestMoment(today, now, prayedOn(today)));
      toast.success(t('settings.musafirEnded'));
    }
  };
  const startedOn = () => {
    const date = formatLocaleDate(new Date(`${musafir!.startedAt}T12:00:00`), {
      day: 'numeric',
      month: 'short',
    });
    return musafir!.startAfter
      ? t('settings.musafirStartedAfter', {
          date,
          prayer: translateSalatName(musafir!.startAfter, musafir!.startAfter, t),
        })
      : t('settings.musafirStartedOn', { date });
  };
  return (
    <>
      <SwitchRow
        checked={!!musafir}
        onChange={toggle}
        tone="info"
        Icon={BriefcaseIcon}
        iconTone="text-brand-info"
        title={musafir ? t('settings.musafirOnTitle') : t('settings.musafirOffTitle')}
        detail={
          musafir
            ? t('settings.musafirOnDetail', {
                day: journeyDay(musafir, salatToday()),
                school:
                  i18n.resolvedLanguage === 'bn'
                    ? schoolMeta(musafir.school).labelBn
                    : schoolMeta(musafir.school).label,
              })
            : t('settings.musafirSubtitle')
        }
      />
      {musafir && (
        <LinkRow
          to="/musafir"
          Icon={ChevronDoubleRightIcon}
          tone="text-brand-info"
          title={t('settings.musafirOpen')}
          detail={`${startedOn()} ${t('settings.musafirChangeStart')}`}
        />
      )}
    </>
  );
}
