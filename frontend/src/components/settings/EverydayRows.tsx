import { useTranslation } from 'react-i18next';
import { BriefcaseIcon, LanguageIcon } from '@heroicons/react/24/outline';
import i18n, { LANGUAGES } from '../../i18n.js';
import { journeyDay, schoolMeta, useMusafir } from '../../utils/musafir.js';
import { salatToday } from '../../utils/salatDay.js';
import { LinkRow, OPTION_OFF, OPTION_ON } from './settingsParts.js';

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

/** Opens the Musafir page. A journey is started on the prayer tracker and ended on that page:
 * both need a prayer named, which a switch here could not ask. */
export function MusafirRow() {
  const { t } = useTranslation();
  const musafir = useMusafir();
  const meta = musafir && schoolMeta(musafir.school);
  return (
    <LinkRow
      to="/musafir"
      Icon={BriefcaseIcon}
      tone="text-brand-info"
      title={t('settings.musafirTitle')}
      {...(musafir &&
        meta && {
          value: t('settings.musafirOnDetail', {
            day: journeyDay(musafir, salatToday()),
            school: i18n.resolvedLanguage === 'bn' ? meta.labelBn : meta.label,
          }),
        })}
      detail={musafir ? undefined : t('settings.musafirSubtitle')}
    />
  );
}
