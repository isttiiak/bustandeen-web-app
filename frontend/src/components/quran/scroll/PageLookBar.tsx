import { useTranslation } from 'react-i18next';
import Switch from '../../Switch.js';
import type { PageLookState } from './usePageLook.js';

/** Its height, on top of the header's own */
export const LOOK_BAR_PX = 52;

/** In the header of the Page view: the muṣḥaf or our text, and the tajwīd colours. */
export function PageLookBar({ page }: { page: PageLookState }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-3 px-2 pb-1.5">
      <div
        role="group"
        aria-label={t('quranReader.mushaf.look')}
        className="flex gap-0.5 p-0.5 rounded-control border border-brand-border bg-brand-surface/60"
      >
        {(['mushaf', 'text'] as const).map((look) => (
          <button
            key={look}
            type="button"
            aria-pressed={page.look === look}
            onClick={() => page.changeLook(look)}
            className={`min-h-[40px] px-3 rounded-[10px] text-xs font-bold transition-colors ${
              page.look === look
                ? 'bg-brand-emerald-dim text-on-color'
                : 'text-white/80 hover:text-white hover:bg-brand-surface'
            }`}
          >
            {t(`quranReader.mushaf.${look}`)}
          </button>
        ))}
      </div>
      {page.look === 'mushaf' && (
        <label className="flex items-center gap-2.5 min-h-[44px] text-xs text-white/90 cursor-pointer">
          {t('quranReader.mushaf.colours')}
          <Switch
            size="sm"
            checked={page.colours}
            onChange={(e) => page.changeColours(e.target.checked)}
          />
        </label>
      )}
    </div>
  );
}
