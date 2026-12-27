import { useTranslation } from 'react-i18next';
import { translateReference } from '../../utils/localeReference.js';
import { safeHttpsUrl } from '../../utils/safeHttpsUrl.js';
import HadeethEncLink from '../HadeethEncLink.js';

/** The source line of a zikr library item: "Muslim 2698 · Ṣaḥīḥ", linked. */
export default function LibrarySource({
  item,
}: {
  item: { source?: string; sourceUrl?: string; grade?: string };
}) {
  const { i18n } = useTranslation();
  return (
    <>
      <a
        className="inline-flex items-center mt-1 text-brand-gold text-[11px] underline underline-offset-2"
        href={safeHttpsUrl(item.sourceUrl) ?? undefined}
        target="_blank"
        rel="noreferrer"
      >
        {translateReference(item.source ?? '', i18n.language)}
        {item.grade ? ` · ${translateReference(item.grade, i18n.language)}` : ''}
      </a>
      <HadeethEncLink url={item.sourceUrl} lang={i18n.language} />
    </>
  );
}
