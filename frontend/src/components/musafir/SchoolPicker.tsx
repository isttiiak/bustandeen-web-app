import { useTranslation } from 'react-i18next';
import { OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { SCHOOLS, type MusafirSchool } from '../../utils/musafir.js';

/** The two views on the points where the schools differ. */
export default function SchoolPicker({
  school,
  onChange,
}: {
  school: MusafirSchool;
  onChange: (school: MusafirSchool) => void;
}) {
  const { t, i18n } = useTranslation();
  const bn = i18n.language === 'bn';
  return (
    <div
      role="group"
      aria-label={t('musafir.schoolLabel', 'Which view do you follow?')}
      className="grid sm:grid-cols-2 gap-2"
    >
      {SCHOOLS.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onChange(s.id)}
          aria-pressed={school === s.id}
          className={`min-h-[44px] text-left rounded-control border p-3 transition-colors ${
            school === s.id ? OPTION_ON : OPTION_OFF
          }`}
        >
          <span className="block text-sm font-bold">{bn ? s.labelBn : s.label}</span>
          <span className="block text-white/75 text-xs mt-0.5">{bn ? s.whoBn : s.who}</span>
        </button>
      ))}
    </div>
  );
}
