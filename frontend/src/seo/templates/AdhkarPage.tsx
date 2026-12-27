import { MORNING_ADHKAR, EVENING_ADHKAR, type AdhkarItem } from '../content/adhkar.js';
import { CHROME, type SeoLang } from '../locales/chrome.js';
import Layout, { langPath } from '../components/Layout.js';
import JsonLd, { breadcrumbJsonLd } from '../components/JsonLd.js';
import HadeethEncLink from '../../components/HadeethEncLink.js';

interface Props {
  lang: SeoLang;
  period: 'morning' | 'evening';
}

export default function AdhkarPage({ lang, period }: Props) {
  const t = CHROME[lang];
  const items: AdhkarItem[] = period === 'morning' ? MORNING_ADHKAR : EVENING_ADHKAR;
  const title = period === 'morning' ? t.adhkar.morningTitle : t.adhkar.eveningTitle;
  const subtitle = period === 'morning' ? t.adhkar.morningSubtitle : t.adhkar.eveningSubtitle;
  const url = `https://bustandeen.com${langPath(lang, `/adhkar/${period}`)}`;

  return (
    <Layout
      lang={lang}
      barePath={`/adhkar/${period}`}
      breadcrumbs={[
        { label: t.home, path: 'https://bustandeen.com/' },
        { label: t.breadcrumbAdhkar, path: langPath(lang, '/adhkar/morning') },
        { label: title },
      ]}
    >
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">{title}</h1>
      <p className="text-white/75 mt-2">{subtitle}</p>

      <div className="mt-4 flex gap-2 text-sm">
        <a
          href={langPath(lang, '/adhkar/morning')}
          className={`inline-flex items-center justify-center min-h-[44px] rounded-control px-4 no-underline font-semibold transition ${
            period === 'morning'
              ? 'bg-brand-emerald-dim text-on-color shadow-elev-1'
              : 'bg-brand-deep border border-brand-border text-white/75'
          }`}
        >
          {t.adhkar.switchToMorning}
        </a>
        <a
          href={langPath(lang, '/adhkar/evening')}
          className={`inline-flex items-center justify-center min-h-[44px] rounded-control px-4 no-underline font-semibold transition ${
            period === 'evening'
              ? 'bg-brand-emerald-dim text-on-color shadow-elev-1'
              : 'bg-brand-deep border border-brand-border text-white/75'
          }`}
        >
          {t.adhkar.switchToEvening}
        </a>
      </div>

      <div className="mt-6 space-y-5">
        {items.map((item, i) => (
          <div
            key={`${item.id}-${i}`}
            className="rounded-card border border-brand-border bg-brand-deep shadow-elev-2 p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-white text-sm">{item.title[lang]}</h2>
              <span className="text-xs rounded-full bg-brand-emerald/10 text-brand-emerald px-2.5 py-0.5 font-semibold whitespace-nowrap">
                {t.adhkar.repeatLabel(item.repeat)}
              </span>
            </div>
            <p
              dir="rtl"
              lang="ar"
              className="text-xl leading-loose text-white"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              {item.arabic}
            </p>
            <p className="italic text-white/75 text-xs">{item.transliteration}</p>
            <p className="text-white text-sm leading-relaxed">
              {lang === 'bn' ? item.translation.bn : item.translation.en}
            </p>
            {lang === 'ar' && (
              <p dir="rtl" className="text-white text-sm leading-relaxed">
                {item.arabicNote}
              </p>
            )}
            <div className="pt-2 border-t border-brand-border flex items-center justify-between text-xs">
              <span className="text-white/75">{t.adhkar.sourceLabel}</span>
              <span className="text-right">
                <a
                  href={item.reference.url}
                  className="inline-flex items-center text-brand-emerald no-underline hover:underline"
                >
                  {item.reference.text} · {item.reference.grade}
                </a>
                <HadeethEncLink
                  url={item.reference.url}
                  lang={lang}
                  className="text-brand-emerald no-underline hover:underline"
                />
              </span>
            </div>
          </div>
        ))}
      </div>

      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.home, url: 'https://bustandeen.com/' },
          {
            name: t.breadcrumbAdhkar,
            url: `https://bustandeen.com${langPath(lang, '/adhkar/morning')}`,
          },
          { name: title, url },
        ])}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: title,
          description: subtitle,
          url,
          inLanguage: lang,
          isPartOf: { '@type': 'WebSite', name: 'Bustandeen', url: 'https://bustandeen.com/' },
        }}
      />
    </Layout>
  );
}
