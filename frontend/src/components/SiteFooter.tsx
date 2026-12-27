import type { ComponentType, ReactNode } from 'react';
import { BrandMark } from './BrandMark.js';
import {
  FACEBOOK_URL,
  FOLDLINE_URL,
  HELP_URL,
  HELP_URL_BN,
  PENCEKEEP_URL,
  STATUS_URL,
} from '../utils/siteLinks.js';

// Unit tests render the page without the build that defines it.
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

// The one footer of the app, the landing and the public library pages. Pure:
// no hooks, its words come in as `labels` and its own-site links are drawn by
// `A` (the router's Link in the app, a plain <a> on the prerendered pages).
// Kept short on purpose (UX audit 2026-12-27): one line of meaning, one row of
// links, our other sites, and the small print.

export interface FooterLabels {
  tagline: string;
  nav: string;
  about: string;
  references: string;
  help: string;
  privacy: string;
  terms: string;
  feedback: string;
  status: string;
  moreFrom: string;
  facebook: string;
  promise: string;
}

type FooterLink = ComponentType<{ href: string; className?: string; children: ReactNode }>;

const LINK =
  'inline-flex items-center justify-center min-h-[44px] px-1 text-white/75 hover:text-white no-underline hover:underline underline-offset-4 transition-colors';

export default function SiteFooter({
  labels,
  lang,
  A,
  extra,
}: {
  labels: FooterLabels;
  lang: string;
  A: FooterLink;
  /** The library's own row of links, above the site links. */
  extra?: ReactNode;
}) {
  const year = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en', { useGrouping: false }).format(
    new Date().getFullYear()
  );
  const ours = [
    ['Pencekeep', PENCEKEEP_URL],
    ['Foldline', FOLDLINE_URL],
    [labels.facebook, FACEBOOK_URL],
  ] as const;
  return (
    <footer className="mt-auto border-t border-brand-border bg-brand-deep text-white text-xs print:hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3">
        {extra}
        <div className="flex flex-col items-center sm:flex-row sm:justify-between gap-x-6">
          <p className="flex items-center gap-2 py-1.5 font-display text-sm text-white/85 text-center sm:text-start">
            <BrandMark variant="small" className="w-5 h-5 shrink-0" />
            {labels.tagline}
          </p>
          <nav aria-label={labels.nav} className="flex flex-wrap justify-center">
            <A href="/about" className={LINK}>
              {labels.about}
            </A>
            <A href="/references" className={LINK}>
              {labels.references}
            </A>
            <a href={lang === 'bn' ? HELP_URL_BN : HELP_URL} className={LINK}>
              {labels.help}
            </a>
            <A href="/privacy" className={LINK}>
              {labels.privacy}
            </A>
            <A href="/terms" className={LINK}>
              {labels.terms}
            </A>
            <A href="/feedback" className={LINK}>
              {labels.feedback}
            </A>
            <a href={STATUS_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
              {labels.status}
            </a>
          </nav>
        </div>
        <div className="flex flex-col items-center sm:flex-row sm:justify-between gap-x-6 text-white/70">
          <p className="flex flex-wrap items-center justify-center">
            <span className="pe-1">{labels.moreFrom}</span>
            {ours.map(([name, href]) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${LINK} font-semibold`}
              >
                {name}
              </a>
            ))}
          </p>
          <p className="tabular-nums text-center pb-1 sm:pb-0">
            &copy; {year} Bustandeen · {labels.promise} · v{VERSION}
          </p>
        </div>
      </div>
    </footer>
  );
}
