import type { DuaEntry } from '../content/duas.js';
import { CHROME, type SeoLang } from '../locales/chrome.js';
import Layout, { langPath } from '../components/Layout.js';
import JsonLd, { breadcrumbJsonLd } from '../components/JsonLd.js';
import HadeethEncLink from '../../components/HadeethEncLink.js';

interface Props {
  lang: SeoLang;
  dua: DuaEntry;
}

export default function DuaSituationPage({ lang, dua }: Props) {
  const t = CHROME[lang];
  const situationName = dua.situation[lang];
  const url = `https://bustandeen.com${langPath(lang, `/duas/${dua.id}`)}`;

  return (
    <Layout
      lang={lang}
      barePath={`/duas/${dua.id}`}
      breadcrumbs={[
        { label: t.home, path: 'https://bustandeen.com/' },
        { label: t.breadcrumbDuas, path: langPath(lang, '/duas') },
        { label: situationName },
      ]}
    >
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
        {t.duas.pageHeading(situationName)}
      </h1>

      <div className="mt-6 rounded-card border border-brand-border bg-brand-deep shadow-elev-2 p-6 space-y-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-white/75 mb-2">
            {t.duas.arabicLabel}
          </p>
          <p
            dir="rtl"
            lang="ar"
            className="text-2xl leading-loose text-white"
            style={{ fontFamily: "'Amiri', serif" }}
          >
            {dua.arabic}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-white/75 mb-1">
            {t.duas.transliterationLabel}
          </p>
          <p className="italic text-white/75 text-sm">{dua.transliteration}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-white/75 mb-1">
            {t.duas.translationLabel}
          </p>
          <p className="text-white text-sm leading-relaxed">
            {lang === 'bn' ? dua.translation.bn : dua.translation.en}
          </p>
        </div>
        {lang === 'ar' && (
          <div>
            <p dir="rtl" className="text-white text-sm leading-relaxed">
              {dua.arabicNote}
            </p>
          </div>
        )}
        <div className="pt-3 border-t border-brand-border flex items-center justify-between text-xs">
          <span className="text-white/75">{t.duas.sourceLabel}</span>
          <span className="text-right">
            <a
              href={dua.reference.url}
              className="inline-flex items-center text-brand-emerald no-underline hover:underline"
            >
              {dua.reference.text} · {dua.reference.grade}
            </a>
            <HadeethEncLink
              url={dua.reference.url}
              lang={lang}
              className="text-brand-emerald no-underline hover:underline"
            />
          </span>
        </div>
      </div>

      <div className="mt-6">
        <a
          href={langPath(lang, '/duas')}
          className="inline-flex items-center text-brand-emerald no-underline hover:underline text-sm"
        >
          ← {t.duas.allSituations}
        </a>
      </div>

      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.home, url: 'https://bustandeen.com/' },
          { name: t.breadcrumbDuas, url: `https://bustandeen.com${langPath(lang, '/duas')}` },
          { name: situationName, url },
        ])}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: t.duas.pageHeading(situationName),
          url,
          inLanguage: lang,
          isPartOf: { '@type': 'WebSite', name: 'Bustandeen', url: 'https://bustandeen.com/' },
        }}
      />
    </Layout>
  );
}
