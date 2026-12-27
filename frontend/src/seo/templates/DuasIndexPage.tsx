import { DUAS } from '../content/duas.js';
import { CHROME, type SeoLang } from '../locales/chrome.js';
import Layout, { langPath } from '../components/Layout.js';
import JsonLd, { breadcrumbJsonLd } from '../components/JsonLd.js';

interface Props {
  lang: SeoLang;
}

export default function DuasIndexPage({ lang }: Props) {
  const t = CHROME[lang];
  const url = `https://bustandeen.com${langPath(lang, '/duas')}`;

  return (
    <Layout
      lang={lang}
      barePath="/duas"
      breadcrumbs={[
        { label: t.home, path: 'https://bustandeen.com/' },
        { label: t.breadcrumbDuas },
      ]}
    >
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">{t.duas.heading}</h1>
      <p className="text-white/75 mt-2">{t.duas.subheading}</p>

      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {DUAS.map((d) => (
          <a
            key={d.id}
            href={langPath(lang, `/duas/${d.id}`)}
            className="rounded-control border border-brand-border bg-brand-deep shadow-elev-1 px-4 py-3 text-sm font-semibold text-white no-underline hover:border-brand-emerald/50"
          >
            {d.situation[lang]}
          </a>
        ))}
      </div>

      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.home, url: 'https://bustandeen.com/' },
          { name: t.breadcrumbDuas, url },
        ])}
      />
    </Layout>
  );
}
