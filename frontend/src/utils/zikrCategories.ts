import type { GlobalZikrCategory } from '../hooks/useZikrRequests.js';

/** The shelves of the public library, as the panel names them. */
export const CATEGORY_OPTIONS: { value: GlobalZikrCategory; label: string }[] = [
  { value: 'uncategorized', label: 'Uncategorized' },
  { value: 'tasbih', label: 'Tasbīḥ & praise' },
  { value: 'istighfar', label: 'Istighfār: seeking forgiveness' },
  { value: 'salawat', label: 'Ṣalawāt upon the Prophet ﷺ' },
  { value: 'kalimat', label: 'The weighty words' },
  { value: 'asma', label: 'Calling on His Names' },
  { value: 'protection', label: 'Morning · evening · protection' },
];

export const categoryLabel = (value: string): string =>
  CATEGORY_OPTIONS.find((c) => c.value === value)?.label ?? value;
