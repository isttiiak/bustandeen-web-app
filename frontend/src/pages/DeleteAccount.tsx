import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ArchiveBoxIcon,
  DevicePhoneMobileIcon,
  EnvelopeIcon,
  GlobeAltIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import AnimatedBackground from '../components/AnimatedBackground.js';
import Seo from '../components/Seo.js';
import { CARD } from '../components/bustanStyles.js';

// Public page (Google Play asks for a link that opens signed out): how to delete
// the account, what goes and what stays. It only explains and points to the one
// deletion flow, Settings > Delete account. What goes and stays is the same as
// /privacy "Your control" and `purgeAccountData` (backend user.service.ts):
// change them together.

/** List keys under deleteAccountPage.* in both locales. */
export const DELETED_KEYS = ['logs', 'profile', 'login'] as const;
export const KEPT_KEYS = ['messages', 'inbox', 'sadaqah', 'ids', 'emails', 'device'] as const;

const HEADING = 'text-white font-bold text-sm mb-2 flex items-center gap-2';
const ICON = 'w-4 h-4 text-brand-emerald shrink-0';
const BODY = 'text-white/80 text-xs leading-relaxed';
const ACTION = 'inline-flex items-center text-brand-emerald text-xs font-semibold underline';

type HeroIcon = typeof TrashIcon;

function Section({
  id,
  Icon,
  title,
  children,
}: {
  id: string;
  Icon: HeroIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={`${CARD} p-5`} aria-labelledby={`delete-account-${id}`}>
      <h2 id={`delete-account-${id}`} className={HEADING}>
        <Icon className={ICON} aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Lines({ lines }: { lines: string[] }) {
  return (
    <ul className="space-y-1.5">
      {lines.map((line) => (
        <li key={line} className={`${BODY} pl-3 border-l-2 border-brand-border`}>
          {line}
        </li>
      ))}
    </ul>
  );
}

export default function DeleteAccount() {
  const { t } = useTranslation();

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('deleteAccountPage.seoTitle')}
        description={t('deleteAccountPage.seoDescription')}
        path="/delete-account"
      />
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto space-y-4 pb-10">
          <header className="text-center py-6 space-y-2">
            <span className="mx-auto w-14 h-14 rounded-full grid place-items-center bg-brand-gold/10 border border-brand-gold/40 text-brand-gold">
              <TrashIcon className="w-7 h-7" aria-hidden="true" />
            </span>
            <h1 className="font-display text-3xl font-bold text-white">
              {t('deleteAccountPage.heading')}
            </h1>
            <p className="text-white/75 text-sm max-w-md mx-auto leading-relaxed">
              {t('deleteAccountPage.subtitle')}
            </p>
          </header>

          <Section id="web" Icon={GlobeAltIcon} title={t('deleteAccountPage.web.title')}>
            <p className={BODY}>{t('deleteAccountPage.web.body')}</p>
            <Link to="/settings/erase#delete-account" className={ACTION}>
              {t('deleteAccountPage.web.link')}
            </Link>
          </Section>

          <Section id="app" Icon={DevicePhoneMobileIcon} title={t('deleteAccountPage.app.title')}>
            <p className={BODY}>{t('deleteAccountPage.app.body')}</p>
          </Section>

          <Section id="email" Icon={EnvelopeIcon} title={t('deleteAccountPage.email.title')}>
            <p className={BODY}>{t('deleteAccountPage.email.body')}</p>
            <a href="mailto:ansar@bustandeen.com" className={ACTION}>
              ansar@bustandeen.com
            </a>
          </Section>

          <Section id="deleted" Icon={TrashIcon} title={t('deleteAccountPage.deleted.title')}>
            <Lines lines={DELETED_KEYS.map((k) => t(`deleteAccountPage.deleted.${k}`))} />
            <p className={`${BODY} mt-3`}>{t('deleteAccountPage.deleted.note')}</p>
          </Section>

          <Section id="kept" Icon={ArchiveBoxIcon} title={t('deleteAccountPage.kept.title')}>
            <Lines lines={KEPT_KEYS.map((k) => t(`deleteAccountPage.kept.${k}`))} />
          </Section>

          <Section id="some" Icon={TrashIcon} title={t('deleteAccountPage.some.title')}>
            <p className={BODY}>{t('deleteAccountPage.some.body')}</p>
          </Section>

          <div className="text-center pt-4">
            <Link to="/privacy" className="text-white/70 text-xs underline hover:text-white">
              {t('terms.privacyLink')}
            </Link>
          </div>
        </div>
      </div>
    </AnimatedBackground>
  );
}
