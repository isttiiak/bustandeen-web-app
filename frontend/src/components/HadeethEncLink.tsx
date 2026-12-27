import { hadeethEncUrl } from '../data/references/hadeethEnc.js';

/**
 * Beside a sunnah.com link, for Bangla readers only: the same hadith in Bangla
 * on HadeethEnc.com. Renders nothing in other languages, for links that are not
 * a hadith, and for hadith HadeethEnc does not have. Put it next to the
 * sunnah.com <a>, never inside it. `lang` is a prop so that the prerendered
 * pages, which do not use i18next, can show it too.
 */
export default function HadeethEncLink({
  url,
  lang,
  className = 'text-brand-gold text-[11px] underline underline-offset-2',
}: {
  url: string | null | undefined;
  lang: string;
  className?: string;
}) {
  const href = lang === 'bn' ? hadeethEncUrl(url) : null;
  if (!href) return null;
  return (
    <span className="whitespace-nowrap">
      {' · '}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={className}
      >
        HadeethEnc বাংলা
      </a>
    </span>
  );
}
