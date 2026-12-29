import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { getTravelKazaRule, setTravelKazaRule, type TravelKazaRule } from '../../utils/musafir.js';

/** At home again, a missed travel prayer is made up as 2 or as 4: the schools differ. */
export default function TravelKazaRulePicker({
  onChange,
}: {
  onChange?: (rule: TravelKazaRule) => void;
}) {
  const { t } = useTranslation();
  const [rule, setRule] = useState(() => getTravelKazaRule());
  return (
    <div className="grid grid-cols-2 gap-2">
      {(
        [
          [
            'short',
            t('travelKaza.ruleShort', '2 rakʿahs'),
            t('travelKaza.ruleShortWho', 'as missed · Ḥanafī, Mālikī'),
          ],
          [
            'full',
            t('travelKaza.ruleFull', '4 rakʿahs'),
            t('travelKaza.ruleFullWho', 'in full · Shāfiʿī, Ḥanbalī'),
          ],
        ] as const
      ).map(([id, label, who]) => (
        <button
          key={id}
          type="button"
          onClick={() => {
            setRule(id);
            setTravelKazaRule(id);
            onChange?.(id);
          }}
          aria-pressed={rule === id}
          className={`text-left rounded-control border px-3 py-2 min-h-[44px] transition-colors ${rule === id ? OPTION_ON : OPTION_OFF}`}
        >
          <span className="block text-sm font-bold">{label}</span>
          <span className="block text-white/75 text-[11px] mt-0.5">{who}</span>
        </button>
      ))}
    </div>
  );
}
