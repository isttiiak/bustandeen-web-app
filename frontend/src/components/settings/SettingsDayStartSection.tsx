import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useUpdateProfile } from '../../hooks/useUserProfile.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { getDayStartMode, setDayStartModeLocal, type DayStartMode } from '@bustandeen/core';
import { readPlaceName } from './savedPlace.js';
import { settingsPath } from './settingsPages.js';
import { Explain, OPTION_OFF, OPTION_ON, SectionCard } from './settingsParts.js';

/** Where the tracking day starts (Fajr, midnight or Maghrib), each with its full explanation. */
export function SettingsDayStartSection() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const updateProfile = useUpdateProfile();
  const [dayStartMode, setDayStartModeState] = useState<DayStartMode>(getDayStartMode());

  const applyDayStartMode = (mode: DayStartMode) => {
    setDayStartModeLocal(mode);
    setDayStartModeState(mode);
    if (user) updateProfile.mutateAsync({ dayStartMode: mode }).catch(() => {});
  };

  const options: { mode: DayStartMode; label: string; detail: string; info: string }[] = [
    {
      mode: 'fajr',
      label: t('settings.dayStartFajr'),
      detail: t('settings.dayStartFajrDetail'),
      info: t('settings.dayStartFajrInfoBody'),
    },
    {
      mode: 'midnight',
      label: t('settings.dayStartMidnight'),
      detail: t('settings.dayStartMidnightDetail'),
      info: t('settings.dayStartMidnightInfoBody'),
    },
    {
      mode: 'maghrib',
      label: t('settings.dayStartMaghrib'),
      detail: t('settings.dayStartMaghribDetail'),
      info: t('settings.dayStartMaghribInfoBody'),
    },
  ];

  return (
    <SectionCard title={t('settings.dayStartSection')} subtitle={t('settings.main.dayNote')}>
      <div className="space-y-1.5">
        {options.map(({ mode, label, detail, info }) => (
          <div key={mode}>
            <button
              onClick={() => applyDayStartMode(mode)}
              aria-pressed={dayStartMode === mode}
              className={`w-full text-left p-3 rounded-control border transition-colors ${
                dayStartMode === mode ? OPTION_ON : OPTION_OFF
              }`}
            >
              <span className="block font-semibold text-sm">{label}</span>
              <span className="block text-xs text-white/75 mt-0.5 leading-snug">{detail}</span>
            </button>
            <Explain label={t('settings.main.whatMeans')} about={label}>
              {info}
              {'\n\n'}
              {t('settings.dayStartInfoAppliesTo')}
            </Explain>
          </div>
        ))}
      </div>
      {dayStartMode !== 'midnight' && !readPlaceName() && (
        <p className="flex items-start gap-2 text-brand-gold text-xs mt-3 leading-relaxed">
          <ExclamationTriangleIcon className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />
          <span>
            {t('settings.dayStartLocationNudge')}{' '}
            <Link to={settingsPath('location')} className="font-bold underline underline-offset-2">
              {t('settings.prayerLocation')}
            </Link>
          </span>
        </p>
      )}
    </SectionCard>
  );
}
