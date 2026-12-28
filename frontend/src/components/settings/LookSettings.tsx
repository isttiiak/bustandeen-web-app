import { useTranslation } from 'react-i18next';
import { useUiStore } from '../../store/useUiStore.js';
import { ReduceMotionPicker, ThemeModePicker } from './AppearancePickers.js';
import { BanglaFontPicker } from './BanglaFontPicker.js';
import { SectionCard, SettingsGroup, SwitchRow } from './settingsParts.js';

/** Theme, Bangla font, and what makes the app easier on the eyes and hands. */
export function LookSettings() {
  const { t } = useTranslation();
  const { highContrast, vibrationEnabled, setHighContrast, setVibrationEnabled } = useUiStore();
  return (
    <>
      <SectionCard title={t('settings.main.theme')}>
        <ThemeModePicker t={t} />
      </SectionCard>
      <SettingsGroup>
        <BanglaFontPicker />
      </SettingsGroup>
      <SettingsGroup title={t('settings.main.comfort')}>
        <SwitchRow
          checked={highContrast}
          onChange={setHighContrast}
          title={t('settings.highContrast')}
          detail={t('settings.highContrastDetail')}
          tone="gold"
        />
        <SwitchRow
          checked={vibrationEnabled}
          onChange={setVibrationEnabled}
          title={t('settings.vibration')}
          detail={t('settings.vibrationDetail')}
        />
        <ReduceMotionPicker t={t} />
      </SettingsGroup>
    </>
  );
}
