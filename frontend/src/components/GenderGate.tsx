import { useState } from 'react';
import { m as motion } from 'framer-motion';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useAuthStore } from '../store/useAuthStore.js';
import { useSaveGender, useUserProfile } from '../hooks/useUserProfile.js';
import {
  isGenderSkipped,
  isOnboardedLocally,
  markGenderSkipped,
  onboardingMode,
} from '../utils/onboarding.js';
import { BTN_SECONDARY } from './bustanStyles.js';

/**
 * A slim dismissible bar for older accounts without a gender. New accounts are
 * asked in the first-run setup (pages/Onboarding.tsx), so nobody is asked twice:
 * it waits for the server's profile and stays away from accounts on their way to
 * the setup. Closed once, it stays closed for that account on this device.
 */
export default function GenderGate() {
  const user = useAuthStore((s) => s.user);
  const { pathname } = useLocation();
  if (!user || user.gender || pathname === '/welcome') return null;
  return <GenderBar key={user.uid} uid={user.uid} />;
}

function GenderBar({ uid }: { uid: string }) {
  const { t } = useTranslation();
  const { data: profile } = useUserProfile();
  const saveGender = useSaveGender();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [closed, setClosed] = useState(false);

  if (!profile || profile.gender || closed || isGenderSkipped(uid)) return null;
  if (onboardingMode(profile, isOnboardedLocally(uid)) === 'flow') return null;

  const save = async (gender: 'male' | 'female') => {
    setSaving(true);
    setError('');
    try {
      await saveGender(gender);
    } catch {
      setError(t('genderGate.error', 'Something went wrong. Please try again.'));
      setSaving(false);
    }
  };

  const skip = () => {
    markGenderSkipped(uid);
    setClosed(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-brand-deep border-b border-brand-border shadow-elev-1 px-4 py-3"
    >
      <div className="max-w-2xl mx-auto flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
        <p className="text-white/80 text-sm flex-1">
          {t(
            'genderGate.bannerPrompt',
            'Personalise Bustandeen for you. Are you a brother or a sister?'
          )}
        </p>

        {error && <p className="text-red-400 text-xs">{error}</p>}

        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => void save('male')}
            disabled={saving}
            className={`${BTN_SECONDARY} py-1.5 hover:border-brand-info/50 disabled:opacity-50`}
          >
            {t('genderGate.brother', 'Brother')}
          </button>
          <button
            onClick={() => void save('female')}
            disabled={saving}
            className={`${BTN_SECONDARY} py-1.5 hover:border-brand-pink/50 disabled:opacity-50`}
          >
            {t('genderGate.sister', 'Sister')}
          </button>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/settings"
            onClick={skip}
            className="text-white/70 hover:text-white text-xs transition-colors underline underline-offset-2"
          >
            {t('nav.settings', 'Settings')}
          </Link>
          <button
            onClick={skip}
            className="p-1 rounded-control text-white/70 hover:text-white hover:bg-brand-surface transition-colors"
            aria-label={t('common.close', 'Close')}
          >
            <XMarkIcon className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {saving && (
        <div className="flex justify-center mt-1">
          <span className="loading loading-spinner loading-xs text-brand-emerald" />
        </div>
      )}
    </motion.div>
  );
}
