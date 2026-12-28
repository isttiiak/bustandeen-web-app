import { useTranslation } from 'react-i18next';
import { ArrowDownTrayIcon, ArrowUpTrayIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useBackupActions } from './useBackupActions.js';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import { Explain, SectionCard } from './settingsParts.js';

const Busy = () => <span className="loading loading-spinner loading-xs" />;

/** Full backup, restore and the Excel report, each with its own note. */
export function SettingsBackupControls() {
  const { t } = useTranslation();
  const discreet = useDiscreet();
  const isFemale = useAuthStore((s) => s.user?.gender === 'female');
  const {
    exporting,
    importing,
    exportingXlsx,
    exportPending,
    exportBackup,
    exportExcel,
    importProfile,
  } = useBackupActions();
  return (
    <>
      <SectionCard title={t('settings.main.saveCopy')} subtitle={t('settings.main.backupDetail')}>
        <button
          className={`${BTN_PRIMARY} w-full`}
          onClick={() => void exportBackup()}
          disabled={exportPending}
        >
          {exporting ? <Busy /> : <ArrowDownTrayIcon className="w-4 h-4" aria-hidden="true" />}
          {t('settings.fullBackup')}
        </button>
        {isFemale && (
          <p className="rounded-control bg-shade/20 px-3 py-2.5 mt-3 text-white/85 text-xs leading-relaxed">
            {t(discreet ? 'settings.backupNoteWellness' : 'settings.backupNoteCycle')}
          </p>
        )}
        <div className="mt-1">
          <Explain label={t('settings.main.backupInside')}>{t('settings.backupNote')}</Explain>
        </div>
      </SectionCard>

      <SectionCard title={t('settings.main.bringBack')} subtitle={t('settings.main.bringBackNote')}>
        <label
          className={`${BTN_SECONDARY} w-full cursor-pointer ${importing ? 'pointer-events-none opacity-60' : ''}`}
        >
          {importing ? <Busy /> : <ArrowUpTrayIcon className="w-4 h-4" aria-hidden="true" />}
          {t('settings.restoreBackup')}
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void importProfile(e)}
          />
        </label>
      </SectionCard>

      <SectionCard
        title={t('settings.main.report')}
        subtitle={t(discreet ? 'settings.excelNoteWellness' : 'settings.excelNote')}
      >
        <button
          className={`${BTN_SECONDARY} w-full`}
          onClick={() => void exportExcel()}
          disabled={exportPending}
        >
          {exportingXlsx ? <Busy /> : <ArrowDownTrayIcon className="w-4 h-4" aria-hidden="true" />}
          {t('settings.exportExcel')}
        </button>
      </SectionCard>
    </>
  );
}
