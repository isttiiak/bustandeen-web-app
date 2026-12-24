import { ADMIN_INPUT_SM } from './adminParts.js';

type Option = readonly [value: string, label: string];

/** The words above a filter. */
export const FILTER_LABEL = 'block min-w-0 space-y-1 text-xs text-white/70';

/** A filter with a fixed list of answers, its name above it. */
export function Choice<const O extends readonly Option[]>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: O;
  onChange: (value: O[number][0]) => void;
}) {
  return (
    <label className={FILTER_LABEL}>
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${ADMIN_INPUT_SM} w-full`}
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
