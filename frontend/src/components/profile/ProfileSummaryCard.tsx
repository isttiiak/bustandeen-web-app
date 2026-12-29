import { useTranslation } from 'react-i18next';
import { m as motion } from 'framer-motion';
import { PencilIcon, MapPinIcon, BriefcaseIcon } from '@heroicons/react/24/outline';
import { UserAvatar } from '../icons/AvatarGlyphs.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import type { AuthUser } from '../../types/api.js';
import { CountryFlag, type ProfileData } from './profileParts.js';

export interface ProfileSummaryCardProps {
  longestStreak: number | null;
  memberSince: string | null;
  preview: string;
  avatarId: string | null;
  profile: ProfileData;
  onChangePicture: () => void;
  totalZikr: string;
  uploading: boolean;
  user: AuthUser | null;
}

/** The Profile arch, the screen's one hero: picture, name and two quiet numbers. */
export default function ProfileSummaryCard({
  longestStreak,
  memberSince,
  preview,
  avatarId,
  profile,
  onChangePicture,
  totalZikr,
  uploading,
  user,
}: ProfileSummaryCardProps) {
  const { t } = useTranslation();
  const name =
    profile.displayName ||
    profile.firstName ||
    user?.email?.split('@')[0] ||
    t('profile.anonymous', 'Anonymous');
  const place = [profile.city, profile.country].filter(Boolean).join(', ');
  const numbers = [
    { label: t('profile.totalZikr', 'Total Zikr'), value: totalZikr },
    {
      label: t('profile.bestStreak', 'Best Streak'),
      value: longestStreak !== null ? formatLocaleNumber(longestStreak) : '-',
    },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-arch border border-brand-border bg-gradient-to-b from-hero to-brand-deep shadow-hero px-5 pt-10 pb-5 text-center"
    >
      <div className="w-28 h-28 mx-auto rounded-full overflow-hidden ring-2 ring-brand-gold/60 ring-offset-4 ring-offset-brand-deep">
        <UserAvatar
          photoUrl={preview || null}
          avatarId={avatarId}
          name={name}
          className="w-28 h-28 text-5xl font-display"
        />
      </div>
      <button
        type="button"
        onClick={onChangePicture}
        disabled={uploading}
        className="mt-3 inline-flex items-center gap-1.5 min-h-[44px] rounded-control px-3 text-sm font-semibold text-brand-emerald hover:bg-brand-surface/70 transition-colors disabled:opacity-60"
      >
        {uploading ? (
          <span className="loading loading-spinner loading-xs" />
        ) : (
          <PencilIcon className="w-4 h-4" aria-hidden="true" />
        )}
        {t('profile.changePicture')}
      </button>

      <h1 className="font-display text-2xl sm:text-3xl lg:text-2xl font-bold text-white mt-1 flex items-center justify-center gap-2 flex-wrap break-words">
        {name}
        {profile.country && <CountryFlag countryName={profile.country} />}
      </h1>

      {(place || profile.occupation) && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-white/80">
          {place && (
            <span className="inline-flex items-center gap-1">
              <MapPinIcon className="w-4 h-4 text-brand-emerald" aria-hidden="true" />
              {place}
            </span>
          )}
          {profile.occupation && (
            <span className="inline-flex items-center gap-1">
              <BriefcaseIcon className="w-4 h-4 text-brand-gold" aria-hidden="true" />
              {profile.occupation}
            </span>
          )}
        </div>
      )}

      {profile.bio && (
        <p className="text-sm text-white/80 mt-3 leading-relaxed max-w-md mx-auto break-words">
          {profile.bio}
        </p>
      )}

      <dl className="mt-5 grid grid-cols-2 divide-x divide-brand-border border-t border-brand-border pt-4">
        {numbers.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse px-2 min-w-0">
            <dt className="text-white/75 text-xs mt-0.5">{label}</dt>
            <dd className="font-display text-white font-bold text-xl tabular-nums break-words">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {memberSince && (
        <p className="mt-4 text-white/75 text-xs">
          {t('profile.memberSinceDate', { date: memberSince })}
        </p>
      )}
    </motion.section>
  );
}
