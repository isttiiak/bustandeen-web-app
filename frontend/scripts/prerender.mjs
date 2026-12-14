// Statically pre-renders /prayer-times/{city},
// /ramadan-calendar/{city}/{year}, /duas/{situation}, /adhkar/morning|evening
// and /hijri-date-converter into frontend/dist/, in en/bn/ar. Run after both
// `vite build` (client bundle, produces dist/index.html) and
// `vite build --config vite.ssr.config.ts` (produces dist-ssr/entry-server.js)
// — see the `build` script in package.json.
//
// Approach: clone the real, already-built dist/index.html per route (same
// fonts/theme-init script/asset tags as the live app, guaranteed
// never to drift out of sync with it) and surgically swap in page-specific
// title/description/canonical/hreflang/og/twitter tags. The rendered body
// (including each template's own BreadcrumbList/FAQPage/WebPage JSON-LD,
// see src/seo/components/JsonLd.tsx) replaces the empty `<div id="root">`.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');
const SITE_URL = 'https://bustandeen.com';
const BUILD_DATE = new Date().toISOString();

// The untouched shell (vite.config.ts appShellCopy). Not index.html: this
// script writes the prerendered landing INTO index.html at the end, so reading
// it would make a second run clone the landing into every page.
const baseHtmlPath = join(DIST, 'app-shell.html');
if (!existsSync(baseHtmlPath)) {
  console.error('dist/app-shell.html not found — run `vite build` before prerender.mjs.');
  process.exit(1);
}
const ssrEntryPath = join(ROOT, 'dist-ssr', 'entry-server.js');
if (!existsSync(ssrEntryPath)) {
  console.error(
    'dist-ssr/entry-server.js not found — run `vite build --config vite.ssr.config.ts` first.'
  );
  process.exit(1);
}

const appShellHtml = readFileSync(baseHtmlPath, 'utf-8');
const ssr = await import('file://' + ssrEntryPath.replace(/\\/g, '/'));

// ── The static entry (audit PERF-01) ────────────────────────────────────────
// Every page written here loads src/static-entry.ts instead of the app's
// entry: the app's <script type="module"> and its <link rel="modulepreload">
// tags are swapped for the static entry and the chunks it imports. The
// stylesheet (Tailwind + fonts) stays: the pages use the same classes.
const manifestPath = join(DIST, '.vite', 'manifest.json');
if (!existsSync(manifestPath)) {
  console.error('dist/.vite/manifest.json not found — vite.config.ts must set build.manifest.');
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
const staticEntry = manifest['src/static-entry.ts'];
if (!staticEntry?.isEntry) {
  console.error('prerender: src/static-entry.ts is not a build entry (vite.config.ts input).');
  process.exit(1);
}
function staticImports(key, seen = new Set()) {
  for (const imp of manifest[key]?.imports ?? []) {
    if (seen.has(imp)) continue;
    seen.add(imp);
    staticImports(imp, seen);
  }
  return seen;
}
const staticTags = [
  `<script type="module" crossorigin src="/${staticEntry.file}"></script>`,
  ...[...staticImports('src/static-entry.ts')].map(
    (k) => `<link rel="modulepreload" crossorigin href="/${manifest[k].file}">`
  ),
].join('\n    ');
// The app's block of tags: Vite 7 wrote one <script> for main-*.js plus
// <link rel="modulepreload"> tags; Vite 8 (Rolldown) writes a <script> for
// every chunk the entry imports when the entry itself holds only imports.
// Either way it is one run of tags that includes main-*.js.
const appEntryTags =
  /<script type="module" crossorigin src="\/assets\/[^"]+\.js"><\/script>(?:\s*(?:<script type="module" crossorigin src="\/assets\/[^"]+\.js"><\/script>|<link rel="modulepreload" crossorigin href="[^"]+">))*/;
if (!/\/assets\/main-[^"]+\.js/.test(appShellHtml.match(appEntryTags)?.[0] ?? '')) {
  console.error("prerender: the app entry's <script> tags were not found in app-shell.html");
  process.exit(1);
}
// `data-static` keeps the landing and SEO pages on the dark theme: their
// templates carry their own dark palette (T3.2 only themed the app). The
// first-paint script in index.html skips the saved theme when it is set.
const baseHtml = appShellHtml
  .replace(appEntryTags, staticTags)
  .replace(
    '<html lang="en" data-theme="bustandeen">',
    '<html lang="en" data-theme="bustandeen" data-static>'
  );
if (!baseHtml.includes('data-static>')) {
  console.error('prerender: could not mark static pages (<html> tag changed in index.html?)');
  process.exit(1);
}

/** The data src/seo/entry-client.tsx renders from, for the pages that need it. */
function clientDataTag(client) {
  if (!client) return '';
  const json = JSON.stringify(client).replace(/</g, '\\u003c');
  return `<script type="application/json" id="seo-page">${json}</script>`;
}

// English and Bangla (Arabic dropped 2026-10-15). City pages: English for
// every city, Bangla too for Bangladesh (cityLangs in src/seo/data/cities.ts).
const LANGS = ['en', 'bn'];
const MONTHLY_KINDS = new Set(['prayer-times-month', 'bd-districts']);
const CITY_KINDS = new Set(['prayer-times', 'ramadan-calendar']);
const langsFor = (kind, params = {}) =>
  CITY_KINDS.has(kind) ? ssr.cityPageLangs(params.citySlug) : LANGS;
const OG_LOCALE = { en: 'en_US', bn: 'bn_BD', ar: 'ar_SA' };
const RTL = new Set(['ar']);

function langPrefix(lang) {
  return lang === 'en' ? '' : `/${lang}`;
}

// ── Route path helpers (must match src/seo/components/Layout.tsx's langPath
// and each template's own self-referencing `url`) ───────────────────────────
function routePath(kind, params, lang) {
  const p = langPrefix(lang);
  switch (kind) {
    case 'prayer-times':
      return `${p}/prayer-times/${params.citySlug}`;
    case 'ramadan-calendar':
      return `${p}/ramadan-calendar/${params.citySlug}/${params.gregorianYear}`;
    case 'ramadan-calendar-index':
      return `${p}/ramadan-calendar`;
    case 'dua':
      return `${p}/duas/${params.duaId}`;
    case 'duas-index':
      return `${p}/duas`;
    case 'adhkar':
      return `${p}/adhkar/${params.period}`;
    case 'hijri-converter':
      return `${p}/hijri-date-converter`;
    case 'asma-ul-husna':
      return `${p}/asma-ul-husna`;
    case 'zakat-calculator':
      return `${p}/zakat-calculator`;
    case 'prayer-times-month':
      return `${p}/prayer-times/${params.citySlug}/${params.ym}`;
    case 'bd-districts':
      return `${p}/prayer-times/bangladesh`;
    default:
      throw new Error(`Unknown route kind: ${kind}`);
  }
}

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function escapeAttr(s) {
  return escapeHtml(s);
}

function buildPageHtml({ lang, title, description, path, bodyHtml, client, langs = LANGS }) {
  const dir = RTL.has(lang) ? ' dir="rtl"' : '';
  const url = `${SITE_URL}${path}`;
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeAttr(description);

  let html = baseHtml;

  html = html.replace(
    '<html lang="en" data-theme="bustandeen" data-static>',
    `<html lang="${lang}" data-theme="bustandeen" data-static${dir}>`
  );
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${url}" />`
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*" \/>/,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*" \/>/,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*" \/>/,
    `<meta property="og:url" content="${url}" />`
  );
  html = html.replace(
    /<meta property="og:locale" content="[^"]*" \/>/,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}" />`
  );
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*" \/>/,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*" \/>/,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  // hreflang alternates — Google's recommended mechanism (over sitemap
  // annotations). x-default points at the English (unprefixed) URL.
  const hreflangLinks = langs
    .map(
      (l) =>
        `<link rel="alternate" hreflang="${l}" href="${SITE_URL}${path.replace(/^\/(bn|ar)/, '').replace(/^/, langPrefix(l))}" />`
    )
    .join('\n    ');
  const xDefault = `<link rel="alternate" hreflang="x-default" href="${SITE_URL}${path.replace(/^\/(bn|ar)/, '')}" />`;
  html = html.replace(
    '</head>',
    `    <meta name="robots" content="index, follow" />\n    ${hreflangLinks}\n    ${xDefault}\n  </head>`
  );

  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${bodyHtml}</div>${clientDataTag(client)}`
  );

  return html;
}

function writePage(path, html) {
  const outDir = join(DIST, path.replace(/^\//, ''));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), html);
}

// ── Moon sighting (T4.1) ────────────────────────────────────────────────────
// The Bangladesh district Ramadan calendars follow the national committee's
// records, read from the live public API at build time. Unreachable: build
// anyway with Umm al-Qura dates (the pages then say the date is subject to
// the committee), never fail a deploy over it.
const MOON_SIGHTING_URL = process.env.MOON_SIGHTING_URL || `${SITE_URL}/api/calendar/moon-sighting`;
let moonSighting = [];
try {
  const res = await fetch(MOON_SIGHTING_URL, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  moonSighting = ssr.bdMoonSighting(await res.json());
  console.error(`Moon sighting: ${moonSighting.length} Bangladesh record(s).`);
} catch (err) {
  console.warn(
    `prerender: moon-sighting records unavailable (${err.message}); Ramadan calendars use Umm al-Qura.`
  );
}

// ── Build the route list ────────────────────────────────────────────────────
const routes = []; // { kind, params }
for (const city of ssr.CITIES) {
  routes.push({ kind: 'prayer-times', params: { citySlug: city.slug } });
}
const hijriYear = ssr.currentRamadanHijriYear();
const gregorianYear = ssr.ramadanGregorianYear(hijriYear);
for (const city of ssr.CITIES) {
  routes.push({
    kind: 'ramadan-calendar',
    params: { citySlug: city.slug, hijriYear, gregorianYear },
  });
}
routes.push({ kind: 'ramadan-calendar-index', params: {} });
for (const duaId of ssr.DUA_IDS) {
  routes.push({ kind: 'dua', params: { duaId } });
}
routes.push({ kind: 'duas-index', params: {} });
routes.push({ kind: 'adhkar', params: { period: 'morning' } });
routes.push({ kind: 'adhkar', params: { period: 'evening' } });
routes.push({ kind: 'hijri-converter', params: {} });
routes.push({ kind: 'asma-ul-husna', params: {} });
routes.push({ kind: 'zakat-calculator', params: {} });
const bdMonthly = ssr.bdMonthRoutes(BUILD_DATE);
routes.push({ kind: 'bd-districts', params: {} });
for (const citySlug of bdMonthly.citySlugs) {
  for (const ym of bdMonthly.months) {
    routes.push({ kind: 'prayer-times-month', params: { citySlug, ym } });
  }
}
const pageCount = routes.reduce((n, r) => n + langsFor(r.kind, r.params).length, 0);

console.error(
  `Prerendering ${routes.length} routes in up to ${LANGS.length} languages = ${pageCount} pages...`
);

const sitemapEntries = {
  pages: [],
  'prayer-times': [],
  ramadan: [],
  duas: [],
  adhkar: [],
  utilities: [],
};
const sitemapBucket = (kind) => {
  if (kind === 'prayer-times' || MONTHLY_KINDS.has(kind)) return 'prayer-times';
  if (kind === 'ramadan-calendar' || kind === 'ramadan-calendar-index') return 'ramadan';
  if (kind === 'dua' || kind === 'duas-index') return 'duas';
  if (kind === 'asma-ul-husna' || kind === 'zakat-calculator') return 'utilities';
  return 'adhkar';
};

let count = 0;
const start = Date.now();
for (const { kind, params } of routes) {
  const langs = langsFor(kind, params);
  for (const lang of langs) {
    const ssrRoute =
      kind === 'prayer-times-month'
        ? { kind, citySlug: params.citySlug, ym: params.ym }
        : kind === 'ramadan-calendar'
          ? { kind, citySlug: params.citySlug, hijriYear: params.hijriYear }
          : kind === 'adhkar'
            ? { kind, period: params.period }
            : kind === 'dua'
              ? { kind, duaId: params.duaId }
              : kind === 'duas-index' ||
                  kind === 'hijri-converter' ||
                  kind === 'asma-ul-husna' ||
                  kind === 'zakat-calculator' ||
                  kind === 'ramadan-calendar-index' ||
                  kind === 'bd-districts'
                ? { kind }
                : { kind, citySlug: params.citySlug };

    const {
      html: bodyHtml,
      title,
      description,
      client,
    } = ssr.renderRoute({ route: ssrRoute, lang, buildDate: BUILD_DATE, moonSighting });
    const path = routePath(kind, params, lang);
    const pageHtml = buildPageHtml({ lang, title, description, path, bodyHtml, client, langs });
    writePage(path, pageHtml);

    if (lang === 'en') {
      // One entry per page, listed in every language with hreflang
      // alternates (until 2026-10 only the English URLs were listed, so none
      // of the Bangla or Arabic pages were in any sitemap).
      sitemapEntries[sitemapBucket(kind)].push({
        path,
        alternates: Object.fromEntries(langs.map((l) => [l, routePath(kind, params, l)])),
        priority:
          kind === 'duas-index' || kind === 'ramadan-calendar-index'
            ? '0.5'
            : kind === 'zakat-calculator' || kind === 'asma-ul-husna'
              ? '0.7'
              : '0.6',
      });
    }
    count++;
  }
  if (count % 2000 < langs.length) {
    process.stdout.write(
      `  ...${count}/${pageCount} (${Math.round((Date.now() - start) / 1000)}s)\n`
    );
  }
}
console.error(`Wrote ${count} pages in ${Math.round((Date.now() - start) / 1000)}s.`);

// A district month that fell out of the window (T4.4) answers with a page
// that sends visitors and crawlers to the current month: an instant meta
// refresh, which Google treats as a permanent redirect, plus a canonical.
// Not in any sitemap.
let redirects = 0;
for (const citySlug of bdMonthly.citySlugs) {
  for (const ym of bdMonthly.expired) {
    for (const lang of ['en', 'bn']) {
      const from = routePath('prayer-times-month', { citySlug, ym }, lang);
      const to =
        SITE_URL + routePath('prayer-times-month', { citySlug, ym: bdMonthly.months[0] }, lang);
      writePage(
        from,
        `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${escapeHtml(to)}</title><meta name="robots" content="noindex"><link rel="canonical" href="${escapeAttr(to)}"><meta http-equiv="refresh" content="0; url=${escapeAttr(to)}"></head><body><a href="${escapeAttr(to)}">${escapeHtml(to)}</a></body></html>
`
      );
      redirects++;
    }
  }
}
if (redirects) console.error(`Wrote ${redirects} redirect pages for past district months.`);

// ── Sitemaps ─────────────────────────────────────────────────────────────
const today = new Date().toISOString().slice(0, 10);
// <lastmod> only where the content really changes with each build (today's
// prayer times, the Ramadan calendar for the coming year). Google ignores
// lastmod across a site once it proves inaccurate, and the duʿā, adhkār
// and tool pages do not change from one deploy to the next.
const DATED_SITEMAPS = new Set(['sitemap-prayer-times.xml', 'sitemap-ramadan.xml']);
function urlXml(path, entry, dated) {
  const links = entry.alternates
    ? Object.entries(entry.alternates)
        .map(
          ([l, p]) => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${SITE_URL}${p}"/>`
        )
        .join('') +
      `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${entry.alternates.en}"/>`
    : '';
  const lastmod = dated ? `\n    <lastmod>${today}</lastmod>` : '';
  // Order follows the sitemap schema: loc, lastmod, priority, then the
  // xhtml:link extension elements.
  return `  <url>\n    <loc>${SITE_URL}${path}</loc>${lastmod}\n    <priority>${entry.priority}</priority>${links}\n  </url>`;
}
function sitemapXml(entries, dated) {
  const urls = entries
    .flatMap((e) =>
      (e.alternates ? Object.values(e.alternates) : [e.path]).map((p) => urlXml(p, e, dated))
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

const staticPages = [
  { path: '/', priority: '1.0', alternates: { en: '/', bn: '/bn' } },
  { path: '/zikr', priority: '0.9' },
  { path: '/salat', priority: '0.9' },
  { path: '/prayer-times', priority: '0.9' },
  { path: '/fasting', priority: '0.9' },
  { path: '/qibla', priority: '0.7' },
  { path: '/about', priority: '0.6' },
  { path: '/privacy', priority: '0.3' },
  { path: '/delete-account', priority: '0.3' },
  { path: '/references', priority: '0.4' },
  { path: '/terms', priority: '0.3' },
  { path: '/feedback', priority: '0.4' },
  { path: '/sadaqah', priority: '0.5' },
  // /login and /signup are deliberately left out: they are thin app shells
  // with nothing to rank for, and listing them only dilutes the sitemap.
];

const sitemapFiles = {
  'sitemap-pages.xml': staticPages,
  'sitemap-prayer-times.xml': sitemapEntries['prayer-times'],
  'sitemap-ramadan.xml': sitemapEntries.ramadan,
  'sitemap-duas.xml': sitemapEntries.duas,
  'sitemap-adhkar.xml': sitemapEntries.adhkar,
  'sitemap-utilities.xml': sitemapEntries.utilities,
};

for (const [filename, entries] of Object.entries(sitemapFiles)) {
  writeFileSync(join(DIST, filename), sitemapXml(entries, DATED_SITEMAPS.has(filename)));
}

const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(
  sitemapFiles
)
  .map(
    (f) =>
      `  <sitemap>\n    <loc>${SITE_URL}/${f}</loc>\n    <lastmod>${today}</lastmod>\n  </sitemap>`
  )
  .join('\n')}\n</sitemapindex>\n`;
writeFileSync(join(DIST, 'sitemap-index.xml'), sitemapIndex);
// Keep the old /sitemap.xml URL alive as an alias to the new index, in case
// anything (or anyone) still has it bookmarked/cached.
writeFileSync(join(DIST, 'sitemap.xml'), sitemapIndex);

console.error(`Wrote sitemap-index.xml + ${Object.keys(sitemapFiles).length} category sitemaps.`);

// ── Bayan: bayan.bustandeen.com, Help & Updates (v5.164.0) ─────────────────
// Its own small HTML documents, not the app shell: no app script, no
// analytics, no first-paint script, only the app's stylesheet (same Tailwind
// classes), on the home pages the guide filter (public/bayan/filter.js), and
// on every page the "Request a language" form (public/bayan/request.js).
// Written to dist/bayan/; vercel.json serves that folder as the root of the
// bayan host. Canonical URLs and hreflang point at the bayan host.
const BAYAN_ORIGIN = 'https://bayan.bustandeen.com';
const appCss = /<link rel="stylesheet" crossorigin href="([^"]+)">/.exec(appShellHtml)?.[1];
if (!appCss) {
  console.error("prerender: the app's stylesheet link was not found in app-shell.html");
  process.exit(1);
}
const BAYAN_OG_LOCALE = { en: 'en_US', bn: 'bn_BD' };
function bayanDocument({ lang, path, title, description, alternates, bodyHtml }) {
  const url = `${BAYAN_ORIGIN}${path}`;
  const t = escapeHtml(title);
  const d = escapeAttr(description);
  const alt = Object.entries(alternates)
    .map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${BAYAN_ORIGIN}${p}" />`)
    .join('\n    ');
  // The guide filter on the home pages; the "Request a language" form everywhere.
  const filter =
    (path.endsWith('/home') ? '\n    <script src="/filter.js" defer></script>' : '') +
    '\n    <script src="/request.js" defer></script>';
  return `<!doctype html>
<html lang="${lang}" data-theme="bustandeen" data-static>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${t}</title>
    <meta name="description" content="${d}" />
    <meta name="theme-color" content="#1a1812" />
    <meta name="robots" content="index, follow" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="canonical" href="${url}" />
    ${alt}
    <link rel="alternate" hreflang="x-default" href="${BAYAN_ORIGIN}${alternates.en}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Bustandeen" />
    <meta property="og:title" content="${t}" />
    <meta property="og:description" content="${d}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE_URL}/og-image.jpg" />
    <meta property="og:locale" content="${BAYAN_OG_LOCALE[lang]}" />
    <link rel="stylesheet" href="${appCss}" />${filter}
  </head>
  <body>
    ${bodyHtml}
  </body>
</html>
`;
}
const bayanSitemap = [];
for (const { lang, route, path } of ssr.bayanPages()) {
  const page = ssr.renderBayan(lang, route);
  writePage(
    `/bayan${path}`,
    bayanDocument({
      lang,
      path,
      title: page.title,
      description: page.description,
      alternates: page.alternates,
      bodyHtml: page.html,
    })
  );
  if (lang === 'en') bayanSitemap.push(page.alternates);
}
writeFileSync(
  join(DIST, 'bayan', 'sitemap-bayan.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${bayanSitemap
    .flatMap((alts) =>
      Object.values(alts).map(
        (p) =>
          `  <url>\n    <loc>${BAYAN_ORIGIN}${p}</loc>${Object.entries(alts)
            .map(
              ([l, q]) =>
                `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${BAYAN_ORIGIN}${q}"/>`
            )
            .join('')}\n  </url>`
      )
    )
    .join('\n')}\n</urlset>\n`
);
console.error(`Wrote ${bayanSitemap.length * 2} Bayan pages (dist/bayan) and their sitemap.`);

// ── Prerendered landing: / and /bn ──────────────────────────────────────
// `/` is written INTO dist/index.html, which Vercel serves for `/` (audit
// SEO-01); `/bn` is the same page in Bangla. Since PERF-01 this is the whole
// landing for signed-out visitors: the app is not loaded on it. Every other
// app route is rewritten to dist/app-shell.html (an untouched copy of the
// shell made during the vite build, see vite.config.ts), so no other page
// ever shows this content. Runs last: everything above cloned the empty shell.
if (!baseHtml.includes('<div id="root"></div>')) {
  console.error('prerender: dist/index.html has no empty <div id="root"></div> to fill');
  process.exit(1);
}
const knownSlugs = new Set(ssr.CITIES.map((c) => c.slug));
const landingAlternates = [
  `<link rel="alternate" hreflang="en" href="${SITE_URL}/" />`,
  `<link rel="alternate" hreflang="bn" href="${SITE_URL}/bn" />`,
  `<link rel="alternate" hreflang="x-default" href="${SITE_URL}/" />`,
].join('\n    ');
for (const lang of ['en', 'bn']) {
  const landing = ssr.renderLanding(lang);
  const missingSlugs = landing.citySlugs.filter((s) => !knownSlugs.has(s));
  if (missingSlugs.length > 0) {
    console.error(`prerender: landing links to unknown city pages: ${missingSlugs.join(', ')}`);
    process.exit(1);
  }
  // FAQPage JSON-LD goes in <head>, outside #root, so it survives the app
  // replacing the prerendered body for a signed-in visitor.
  const faqJsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: landing.faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }).replace(/</g, '\\u003c'); // as jsonLdString: no "<" may end the script early (P2-11)
  let html = baseHtml
    .replace('<div id="root"></div>', `<div id="root">${landing.html}</div>`)
    .replace(
      '</head>',
      `    ${landingAlternates}\n    <script type="application/ld+json">${faqJsonLd}</script>\n  </head>`
    );
  if (lang === 'bn') {
    const title = escapeHtml(landing.title);
    const desc = escapeAttr(landing.description);
    const url = `${SITE_URL}/bn`;
    html = html
      .replace(
        '<html lang="en" data-theme="bustandeen" data-static>',
        '<html lang="bn" data-theme="bustandeen" data-static>'
      )
      .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
      .replace(
        /<meta\s+name="description"[\s\S]*?\/>/,
        `<meta name="description" content="${desc}" />`
      )
      .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`)
      .replace(
        /<meta property="og:url" content="[^"]*" \/>/,
        `<meta property="og:url" content="${url}" />`
      )
      .replace(
        /<meta property="og:description" content="[^"]*" \/>/,
        `<meta property="og:description" content="${desc}" />`
      )
      .replace(
        /<meta property="og:locale" content="[^"]*" \/>/,
        '<meta property="og:locale" content="bn_BD" />'
      );
    writePage('/bn', html);
  } else {
    writeFileSync(join(DIST, 'index.html'), html);
  }
}
console.error('Wrote the prerendered landing pages (/ into index.html, and /bn).');
