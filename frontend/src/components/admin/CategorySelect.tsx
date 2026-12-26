import type { GlobalZikrCategory } from '../../hooks/useZikrRequests.js';
import { CATEGORY_OPTIONS } from '../../utils/zikrCategories.js';
import { ADMIN_INPUT_SM } from './adminParts.js';

/** Which shelf of the library an entry stands on. */
export function CategorySelect({
  value,
  onChange,
}: {
  value: GlobalZikrCategory;
  onChange: (category: GlobalZikrCategory) => void;
}) {
  return (
    <select
      aria-label="Category"
      className={`${ADMIN_INPUT_SM} w-full`}
      value={value}
      onChange={(e) => onChange(e.target.value as GlobalZikrCategory)}
    >
      {CATEGORY_OPTIONS.map((c) => (
        <option key={c.value} value={c.value}>
          {c.label}
        </option>
      ))}
    </select>
  );
}
