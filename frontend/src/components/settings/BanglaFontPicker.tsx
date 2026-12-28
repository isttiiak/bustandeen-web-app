import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import {
  BANGLA_FONT_EVENT,
  BANGLA_FONTS,
  getBanglaFont,
  setBanglaFont,
} from '../../utils/banglaFont.js';
import { OPTION_OFF, OPTION_ON } from './settingsParts.js';

/** Bangla font. The list opens on a tap: each sample is drawn in its own font,
 * so showing them all downloads every face. */
export function BanglaFontPicker() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [font, setFont] = useState(getBanglaFont);
  // A choice synced from another device can arrive while this screen is open.
  useEffect(() => {
    const sync = () => setFont(getBanglaFont());
    window.addEventListener(BANGLA_FONT_EVENT, sync);
    return () => window.removeEventListener(BANGLA_FONT_EVENT, sync);
  }, []);
  return (
    <div className={open ? 'px-4 pb-4' : 'px-4'}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full min-h-[60px] py-2.5 flex items-center gap-3 text-left"
      >
        <span className="flex-1 min-w-0">
          <span className="block text-white font-bold text-sm">{t('settings.banglaFont')}</span>
          <span className="block text-brand-gold font-semibold text-xs mt-0.5">
            {BANGLA_FONTS.find((f) => f.id === font)?.name}
          </span>
        </span>
        <ChevronDownIcon
          className={`w-4 h-4 shrink-0 text-white/60 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div role="radiogroup" aria-label={t('settings.banglaFont')} className="grid gap-2 mt-2">
          {BANGLA_FONTS.map(({ id, name, stack }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={font === id}
              onClick={() => {
                setBanglaFont(id);
                setFont(id);
              }}
              className={`text-left p-3 rounded-control border transition-colors ${
                font === id ? OPTION_ON : OPTION_OFF
              }`}
            >
              <span className="block text-xs font-semibold">
                {name}
                {id === 'noto' && ` · ${t('settings.banglaFontDefault')}`}
              </span>
              <span
                lang="bn"
                className="block text-lg leading-relaxed text-white mt-1"
                style={{ fontFamily: `${stack}, 'Noto Sans Bengali', sans-serif` }}
              >
                আপনার প্রতিদিনের আমল <strong>১১:১০</strong>
              </span>
            </button>
          ))}
          <p className="text-white/70 text-[11px] leading-relaxed">
            {t('settings.banglaFontNote')}
          </p>
        </div>
      )}
    </div>
  );
}
