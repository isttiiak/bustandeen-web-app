import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import SiteFooter from './SiteFooter.js';
import { footerLabels } from '../utils/footerLabels.js';
import type { LandingLink } from './landing/LandingBody.js';

const RouterLink: LandingLink = ({ href, className, children }) => (
  <Link to={href} className={className}>
    {children}
  </Link>
);

/** The app's footer: the shared one, in the app's language and router. */
export default function Footer() {
  const { t, i18n } = useTranslation();
  return (
    <SiteFooter
      labels={footerLabels((key) => t(key))}
      lang={i18n.resolvedLanguage ?? 'en'}
      A={RouterLink}
    />
  );
}
