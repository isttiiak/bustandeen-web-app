import type { AnsarDomain } from '../../store/useAdminStore.js';
import { OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { OPTION_CHIP } from './adminParts.js';

const AREAS: { area: AnsarDomain; label: string }[] = [
  { area: 'general', label: 'Zikr, feedback, announcements' },
  { area: 'sadaqah', label: 'Sadaqah only' },
];

/** Which area a new Ansar looks after. */
export function AreaPicker({
  value,
  onChange,
}: {
  value: AnsarDomain;
  onChange: (area: AnsarDomain) => void;
}) {
  return (
    <div role="group" aria-label="What they look after" className="flex flex-wrap gap-2">
      {AREAS.map(({ area, label }) => (
        <button
          key={area}
          type="button"
          onClick={() => onChange(area)}
          aria-pressed={value === area}
          className={`${OPTION_CHIP} min-h-[44px] flex-1 justify-center ${
            value === area ? OPTION_ON : OPTION_OFF
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
