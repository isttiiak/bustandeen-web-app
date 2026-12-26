import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  TRANSLATIONS,
  saveTranslationChoice,
  selectedTranslations,
} from '../../utils/quranData.js';

/** One translation, or two together. Saved the moment it changes; `onChange` syncs it. */
export function TranslationSettings({
  open,
  onChange,
}: {
  open: boolean;
  onChange: (translations: string[]) => void;
}) {
  const { t } = useTranslation();
  const [translations, setTranslations] = useState<string[]>(selectedTranslations);

  // The default translation follows the app's language, and a choice made on
  // another device may have arrived: re-read whenever the drawer opens.
  useEffect(() => {
    if (open) setTranslations(selectedTranslations());
  }, [open]);

  const primary = translations[0] ?? 'en.sahih';
  const secondary = translations[1] ?? 'none';

  const save = (first: string, second: string) => {
    const next = second === 'none' || second === first ? [first] : [first, second];
    setTranslations(next);
    saveTranslationChoice(next);
    onChange(next);
  };

  return (
    <div className="space-y-2.5">
      <p className="text-white/80 text-xs font-bold">
        {t('quranSettings.translationsLabel', 'Translations')}{' '}
        <span className="text-white/70 font-normal">
          {t('quranSettings.translationsHint', '(up to two shown together)')}
        </span>
      </p>
      <div>
        <label className="text-white/70 text-[10px] font-bold" htmlFor="q-tr1">
          {t('quranSettings.primary', 'Primary')}
        </label>
        <select
          id="q-tr1"
          className="select select-sm w-full mt-1 bg-shade/30 border-brand-border text-white rounded-control"
          value={primary}
          onChange={(e) => save(e.target.value, secondary)}
        >
          {TRANSLATIONS.map((tr) => (
            <option key={tr.id} value={tr.id}>
              {tr.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-white/70 text-[10px] font-bold" htmlFor="q-tr2">
          {t('quranSettings.secondary', 'Second (optional)')}
        </label>
        <select
          id="q-tr2"
          className="select select-sm w-full mt-1 bg-shade/30 border-brand-border text-white rounded-control"
          value={secondary}
          onChange={(e) => save(primary, e.target.value)}
        >
          <option value="none">
            {t('quranSettings.noneTranslation', 'None, one translation only')}
          </option>
          {TRANSLATIONS.filter((tr) => tr.id !== primary).map((tr) => (
            <option key={tr.id} value={tr.id}>
              {tr.label}
            </option>
          ))}
        </select>
      </div>
      {[primary, secondary].includes('qf.213') && (
        <p className="text-white/70 text-[11px] leading-relaxed">
          {t(
            'quranSettings.zakariaNotes',
            "Abu Bakr Zakaria's translation has numbers in brackets, such as [১]. They belong to the notes in his tafsir, not to the āyah."
          )}
        </p>
      )}
    </div>
  );
}
