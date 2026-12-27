import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { BTN_SECONDARY, DIALOG } from '../../bustanStyles.js';
import { useEscapeKey } from '../../../hooks/useEscapeKey.js';

/**
 * What the colours on a muṣḥaf page mean. Names, order and colours are Quran Foundation's: the
 * colours stand in the font itself (its palettes 0 and 1), the names in the key of Quran.com
 * (its TajweedBar, 2026-12-27). Never choose one here.
 */
export const TAJWID_COLOURS = [
  { rule: 'silent', light: '#A5A5A5', dark: '#999999' },
  { rule: 'madd2', light: '#CE9E00', dark: '#FFC1E0' },
  { rule: 'madd246', light: '#FF7B00', dark: '#FF8E3B' },
  { rule: 'madd45', light: '#F40000', dark: '#FF5E8E' },
  { rule: 'madd6', light: '#B50000', dark: '#E30000' },
  { rule: 'ghunna', light: '#09B000', dark: '#26B55D' },
  { rule: 'qalqala', light: '#2FADFF', dark: '#00DEFF' },
  { rule: 'tafkhim', light: '#3F48E6', dark: '#3C84D5' },
] as const;

export function TajwidKey({ dark, onClose }: { dark: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  useEscapeKey(onClose);
  useEffect(() => {
    const before = document.activeElement;
    ref.current?.focus();
    return () => {
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-static-element-interactions -- Escape and the button close it too
    <div
      className="fixed inset-0 z-[65] bg-black/60 flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t('quranReader.mushaf.colours')}
        className={`${DIALOG} w-full sm:max-w-md rounded-b-none sm:rounded-b-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] outline-none`}
      >
        <h3 className="font-display text-lg font-bold text-white">
          {t('quranReader.mushaf.colours')}
        </h3>
        <ul className="mt-3 grid grid-cols-1 min-[360px]:grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-white/90">
          {TAJWID_COLOURS.map(({ rule, light, dark: onDark }) => (
            <li key={rule} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="w-4 h-4 shrink-0 rounded-full"
                style={{ backgroundColor: dark ? onDark : light }}
              />
              {t(`quranReader.mushaf.rule.${rule}`)}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-white/75">
          {t('quranReader.mushaf.keySource')}{' '}
          <a className="underline" href="https://quran.com" target="_blank" rel="noreferrer">
            Quran.com
          </a>
        </p>
        <button type="button" onClick={onClose} className={`${BTN_SECONDARY} w-full mt-4`}>
          {t('quranReader.close')}
        </button>
      </div>
    </div>,
    document.body
  );
}
