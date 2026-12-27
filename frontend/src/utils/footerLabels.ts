import type { FooterLabels } from '../components/SiteFooter.js';

/** The shared footer's words, from the app's own strings. */
export const footerLabels = (t: (key: string) => string): FooterLabels => ({
  tagline: t('footer.tagline'),
  nav: t('common.footerNav'),
  about: t('footer.about'),
  references: t('footer.references'),
  help: t('footer.help'),
  privacy: t('footer.privacy'),
  terms: t('footer.terms'),
  feedback: t('footer.feedbackContact'),
  status: t('footer.status'),
  moreFrom: t('footer.moreFrom'),
  facebook: t('footer.facebook'),
  promise: t('footer.adFree'),
});
