import { memo, type CSSProperties } from 'react';
import { AyahWords } from './AyahRow.js';
import type { ScrollSection } from './useScrollSections.js';
import type { ScrollSpot } from './useScrollPlace.js';

/** The Page view's text: Arabic only, one āyah running on into the next. A tap
 * on an āyah brings its actions up from below, and nothing else shows here. */
export const PageText = memo(function PageText({
  section,
  style,
  picked,
  reciting,
  onPick,
}: {
  section: ScrollSection;
  style: CSSProperties;
  /** āyah indexes in this section, or -1 */
  picked: number;
  reciting: number;
  onPick: (spot: ScrollSpot) => void;
}) {
  const { surah, ayat, from, to } = section;
  return (
    <div
      dir="rtl"
      lang="ar"
      className="px-5 sm:px-8 py-3 leading-[2.25] text-reader-text text-justify [text-align-last:center]"
      style={style}
    >
      {ayat.slice(from, to + 1).map((a, i) => {
        const idx = from + i;
        const tint =
          idx === picked ? 'bg-brand-gold/15' : idx === reciting ? 'bg-brand-emerald/20' : '';
        return (
          <span key={a.number}>
            <span
              role="button"
              tabIndex={0}
              aria-pressed={idx === picked}
              data-ayah={`${surah}:${idx}`}
              onClick={() => onPick({ surah, idx })}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                onPick({ surah, idx });
              }}
              className={`cursor-pointer rounded-lg py-1 [box-decoration-break:clone] [-webkit-box-decoration-break:clone] [-webkit-tap-highlight-color:transparent] transition-colors ${tint}`}
            >
              <AyahWords ayah={a} />
            </span>{' '}
          </span>
        );
      })}
    </div>
  );
});
