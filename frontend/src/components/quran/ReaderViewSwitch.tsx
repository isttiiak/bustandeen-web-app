import { useTranslation } from 'react-i18next';
import { READER_VIEWS, type ReaderView } from '../../utils/quranPrefs.js';

/** What each view looks like: one framed āyah, rows, or a full page of text. */
const SHAPES: Record<ReaderView, string> = {
  one: 'M5 5h14v14H5zM8.5 10.5h7M8.5 13.5h4.5',
  list: 'M4 6h16M4 9h9M4 14h16M4 17h9',
  page: 'M4 5h16M4 8.5h16M4 12h16M4 15.5h16M4 19h16',
};

/** The three ways to read. `labelled` is the one in Quran settings. */
export function ReaderViewSwitch({
  view,
  onChange,
  labelled = false,
}: {
  view: ReaderView;
  onChange: (view: ReaderView) => void;
  labelled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t('quranReader.viewTitle')}
      className={`flex gap-0.5 p-0.5 rounded-control border border-brand-border bg-brand-surface/60 ${labelled ? 'w-full' : 'shrink-0'}`}
    >
      {READER_VIEWS.map((v) => {
        const on = v === view;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            aria-label={labelled ? undefined : t(`quranReader.view.${v}`)}
            title={t(`quranReader.view.${v}`)}
            onClick={() => {
              if (!on) onChange(v);
            }}
            className={`min-h-[44px] rounded-[10px] transition-colors ${
              on
                ? 'bg-brand-emerald-dim text-on-color'
                : 'text-white/70 hover:text-white hover:bg-brand-surface'
            } ${labelled ? 'flex-1 flex flex-col items-center gap-1 py-2 text-xs font-bold' : 'w-11 grid place-items-center'}`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={SHAPES[v]} />
            </svg>
            {labelled && t(`quranReader.view.${v}`)}
          </button>
        );
      })}
    </div>
  );
}
