import { useMemo, useState } from 'react';
import { CITIES, cityHref } from '../data/cities.js';
import { BD_DISTRICTS } from '../data/bdDistricts.js';
import { RAMADAN_BD } from '../locales/ramadanBd.js';
import { CHROME, type SeoLang } from '../locales/chrome.js';
import Layout, { langPath } from '../components/Layout.js';
import JsonLd, { breadcrumbJsonLd } from '../components/JsonLd.js';

// A fixed, curated shortlist - not algorithmically "top population" (that
// would just re-surface the same handful of megacities already dominating
// crawl attention) but one popular city per major region so the page reads
// as genuinely global, matching the site's actual coverage.
/** City pages exist in English, Bangladesh's in Bangla too: no Arabic index. */
const INDEX_LANGS: SeoLang[] = ['en', 'bn'];

const POPULAR_SLUGS = [
  'dhaka-bangladesh',
  'jakarta-indonesia',
  'istanbul-turkey',
  'cairo-egypt',
  'karachi-pakistan',
  'lagos-nigeria',
  'kuala-lumpur-malaysia',
  'london-united-kingdom',
  'new-york-city-united-states',
  'riyadh-saudi-arabia',
  'mumbai-india',
  'toronto-canada',
];

interface Props {
  lang: SeoLang;
  gregorianYear: number;
}

export default function RamadanCalendarIndexPage({ lang, gregorianYear }: Props) {
  const t = CHROME[lang];
  const [query, setQuery] = useState('');
  const url = `https://bustandeen.com${langPath(lang, '/ramadan-calendar')}`;

  const popularCities = useMemo(
    () => POPULAR_SLUGS.map((slug) => CITIES.find((c) => c.slug === slug)).filter(Boolean),
    []
  );

  const bdDistricts = useMemo(
    () =>
      [...BD_DISTRICTS].sort((a, b) =>
        lang === 'bn' ? a.bn.localeCompare(b.bn, 'bn') : a.en.localeCompare(b.en, 'en')
      ),
    [lang]
  );

  const normalized = query.trim().toLowerCase();
  const searchResults = normalized
    ? CITIES.filter(
        (c) =>
          c.name.toLowerCase().includes(normalized) || c.country.toLowerCase().includes(normalized)
      ).slice(0, 24)
    : [];

  return (
    <Layout
      lang={lang}
      barePath="/ramadan-calendar"
      langs={INDEX_LANGS}
      breadcrumbs={[
        { label: t.home, path: 'https://bustandeen.com/' },
        { label: t.breadcrumbRamadan },
      ]}
    >
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
        {t.ramadan.indexHeading(gregorianYear)}
      </h1>
      <p className="text-white/75 mt-2">{t.ramadan.indexSubheading}</p>
      <p className="text-xs text-white/75 mt-3">{t.ramadan.note}</p>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t.ramadan.searchPlaceholder}
        className="mt-6 w-full rounded-control bg-brand-deep border border-brand-border text-white px-4 py-3 text-sm placeholder:text-white/75"
      />

      {normalized ? (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {searchResults.length === 0 ? (
            <p className="col-span-full text-center text-white/75 text-sm py-6">
              {t.ramadan.noResults}
            </p>
          ) : (
            searchResults.map((c) => (
              <a
                key={c.slug}
                href={cityHref(lang, c, `/ramadan-calendar/${c.slug}/${gregorianYear}`)}
                className="rounded-control border border-brand-border bg-brand-deep shadow-elev-1 px-4 py-3 text-sm font-semibold text-white no-underline hover:border-brand-emerald/50"
              >
                {c.name}
                <span className="block text-xs text-white/75 font-normal">{c.country}</span>
              </a>
            ))
          )}
        </div>
      ) : (
        <>
          <p className="text-xs uppercase tracking-widest text-white/75 mt-8 mb-3">
            {t.ramadan.popularCitiesLabel}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {popularCities.map((c) => (
              <a
                key={c!.slug}
                href={cityHref(lang, c!, `/ramadan-calendar/${c!.slug}/${gregorianYear}`)}
                className="rounded-control border border-brand-border bg-brand-deep shadow-elev-1 px-4 py-3 text-sm font-semibold text-white no-underline hover:border-brand-emerald/50"
              >
                {c!.name}
                <span className="block text-xs text-white/75 font-normal">{c!.country}</span>
              </a>
            ))}
          </div>
        </>
      )}

      {/* Every district's calendar, for visitors and crawlers alike (T4.4). */}
      <section id="bangladesh" aria-labelledby="bd-heading" className="mt-10">
        <h2 id="bd-heading" className="font-display text-lg font-bold text-white">
          {RAMADAN_BD[lang === 'bn' ? 'bn' : 'en'].indexSection}
        </h2>
        <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {bdDistricts.map((d) => (
            <li key={d.id}>
              <a
                href={langPath(lang, `/ramadan-calendar/${d.citySlug}/${gregorianYear}`)}
                className="block rounded-control border border-brand-border bg-brand-deep shadow-elev-1 px-3 py-2 text-sm text-white no-underline hover:border-brand-emerald/50"
              >
                {lang === 'bn' ? d.bn : d.en}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.home, url: 'https://bustandeen.com/' },
          { name: t.breadcrumbRamadan, url },
        ])}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: t.ramadan.indexHeading(gregorianYear),
          description: t.ramadan.indexSubheading,
          url,
          inLanguage: lang,
          isPartOf: { '@type': 'WebSite', name: 'Bustandeen', url: 'https://bustandeen.com/' },
        }}
      />
    </Layout>
  );
}
