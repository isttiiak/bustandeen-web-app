import type { ReactNode } from 'react';
import type { SeoLang } from '../locales/chrome.js';
import { CHROME, RTL_LANGS, SEO_LANGS } from '../locales/chrome.js';
import { BrandMark } from '../../components/BrandMark.js';
import SiteFooter from '../../components/SiteFooter.js';
import LanguageMenu from './LanguageMenu.js';

// Deliberately not importing AnimatedBackground, Zustand, Firebase or
// React Query — this whole src/seo/ tree is rendered server-side via
// react-dom/server (see scripts/prerender.mjs) and must stay dependency-
// light and SSR-safe. Plain CSS gradient instead of the canvas-driven
// in-app background.

export function langPath(lang: SeoLang, path: string): string {
  return lang === 'en' ? path : `/${lang}${path}`;
}

interface BreadcrumbItem {
  label: string;
  path?: string; // omit for the current (last) crumb
}

interface LayoutProps {
  lang: SeoLang;
  /** Unprefixed (English-canonical) path for the current page, e.g.
   * `/duas/travel` — used to build the language-switcher links so switching
   * language keeps you on the equivalent page instead of bouncing to home. */
  barePath: string;
  breadcrumbs: BreadcrumbItem[];
  children: ReactNode;
  /** Languages this page exists in (default: English and Bangla). */
  langs?: readonly SeoLang[];
  /** The page has an A4 print sheet ("Download PDF", T4.4): global.css
   * prints it black on white and drops the site chrome. */
  printable?: boolean;
}

const MUTED = 'text-white/70';
const LINK = 'inline-flex items-center min-h-[44px] no-underline hover:text-brand-emerald';

const PlainLink = ({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) => (
  <a href={href} className={className}>
    {children}
  </a>
);

export default function Layout({
  lang,
  barePath,
  breadcrumbs,
  children,
  langs = SEO_LANGS,
  printable = false,
}: LayoutProps) {
  const t = CHROME[lang];
  const dir = RTL_LANGS.includes(lang) ? 'rtl' : 'ltr';

  return (
    <div
      dir={dir}
      className="min-h-screen flex flex-col bg-brand-void text-white"
      // static-entry.ts applies the visitor's light/dark theme to these pages.
      data-follow-theme=""
      data-print-page={printable ? '' : undefined}
    >
      <div className="relative flex-1 flex flex-col">
        <header className="print:hidden sticky top-0 z-40 border-b border-brand-border/60 bg-brand-deep/75 backdrop-blur-md backdrop-saturate-150 shadow-elev-1">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3">
            <a
              href="https://bustandeen.com/"
              className="flex items-center gap-2 font-display font-bold text-lg no-underline text-white"
            >
              <BrandMark variant="small" className="h-7 w-7" />
              {t.siteName}
            </a>
            <LanguageMenu lang={lang} langs={langs} hrefFor={(l) => langPath(l, barePath)} />
          </div>
        </header>

        <nav
          aria-label="Breadcrumb"
          className={`w-full max-w-3xl mx-auto px-4 sm:px-6 pt-3 text-xs print:hidden ${MUTED}`}
        >
          <ol className="flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((crumb, i) => (
              <li key={i} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden>/</span>}
                {crumb.path ? (
                  // inline-flex: touch screens give links a 44px tap height
                  // (global.css); this keeps the label level with the "/".
                  <a href={crumb.path} className={`${LINK} min-w-0`}>
                    {crumb.label}
                  </a>
                ) : (
                  <span className="text-white">{crumb.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 pb-12 print:max-w-none print:p-0">
          {children}
        </main>

        <SiteFooter
          labels={t.footer}
          lang={lang}
          A={PlainLink}
          extra={
            <nav
              aria-label={t.footer.library}
              className="flex gap-x-4 overflow-x-auto whitespace-nowrap sm:flex-wrap sm:justify-center sm:gap-x-3 border-b border-brand-border/60 mb-1 text-white/70"
            >
              {/* /prayer-times and /qibla are the app's live pages: no language
                  prefix. The Ramadan index has no Arabic page (2026-10-15). */}
              {(
                [
                  ['/prayer-times', t.breadcrumbPrayerTimes],
                  ['/qibla', t.breadcrumbQibla],
                  [langPath(lang === 'ar' ? 'en' : lang, '/ramadan-calendar'), t.breadcrumbRamadan],
                  [langPath(lang, '/duas'), t.breadcrumbDuas],
                  [langPath(lang, '/adhkar/morning'), t.breadcrumbAdhkar],
                  [langPath(lang, '/hijri-date-converter'), t.breadcrumbHijri],
                  [langPath(lang, '/asma-ul-husna'), t.breadcrumbAsmaUlHusna],
                  [langPath(lang, '/zakat-calculator'), t.breadcrumbZakat],
                ] as const
              ).map(([href, label]) => (
                <a key={href} href={href} className={LINK}>
                  {label}
                </a>
              ))}
            </nav>
          }
        />
      </div>
    </div>
  );
}
