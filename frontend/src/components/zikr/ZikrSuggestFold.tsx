import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import ZikrSuggestForm from '../ZikrSuggestForm.js';

/** The suggestion form behind one row: most people come to the library to add, not to suggest. */
export default function ZikrSuggestFold() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left text-white text-sm font-bold"
      >
        {t('settings.main.suggest')}
        <ChevronDownIcon
          className={`w-4 h-4 shrink-0 text-white/60 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="mt-3">
          <ZikrSuggestForm />
        </div>
      )}
    </>
  );
}
