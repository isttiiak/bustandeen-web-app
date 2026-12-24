import { Link, useLocation } from 'react-router';
import { m as motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import AnimatedBackground from '../components/AnimatedBackground.js';
import Seo from '../components/Seo.js';
import { BTN_PRIMARY, BTN_SECONDARY } from '../components/bustanStyles.js';

export default function SadaqahThankYou() {
  const { t } = useTranslation();
  const history = (useLocation().state as { history?: 'saved' | 'failed' | null } | null)?.history;

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('sadaqahThankYou.seoTitle', 'Thank You')}
        description={t('sadaqahThankYou.seoDescription', 'Your sadaqah submission was received.')}
        path="/sadaqah/thank-you"
        index={false}
      />
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full rounded-arch border border-brand-border bg-gradient-to-b from-hero to-brand-deep shadow-hero px-8 pt-12 pb-8 text-center space-y-4"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 12, delay: 0.1 }}
          >
            <CheckCircleIcon className="w-16 h-16 text-brand-emerald mx-auto" />
          </motion.div>
          <h1 className="font-display text-white font-bold text-2xl">
            {t('sadaqahThankYou.title', 'JazākAllāhu khayran')}
          </h1>
          <p className="text-white/75 text-sm leading-relaxed">
            {t(
              'sadaqahThankYou.body',
              "We've received your submission and will verify it against our bKash records within 24-48 hours. A confirmation email is on its way."
            )}
          </p>
          <p className="text-brand-emerald text-sm italic">
            {t(
              'sadaqahThankYou.dua',
              'May Allah accept it from you and make it a means of ongoing reward.'
            )}
          </p>
          {history === 'failed' && (
            <p className="text-brand-gold text-xs leading-relaxed">
              {t(
                'sadaqahThankYou.historyFailed',
                'Your sadaqah was received, but it could not be added to your history because your sign-in had expired.'
              )}
            </p>
          )}
          {history === 'saved' && (
            <Link to="/sadaqah/history" className={`${BTN_SECONDARY} w-full`}>
              {t('sadaqahThankYou.seeHistory', 'See my sadaqah')}
            </Link>
          )}
          <Link to="/" className={`${BTN_PRIMARY} mt-2 w-full`}>
            {t('sadaqahThankYou.backToApp', 'Back to Bustandeen')}
          </Link>
        </motion.div>
      </div>
    </AnimatedBackground>
  );
}
