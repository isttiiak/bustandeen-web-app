import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { LeafIcon } from '../icons/IslamicIcons.js';
import { UserAvatar } from '../icons/AvatarGlyphs.js';
import { useSignInNav } from '../SignInSheet.js';
import { useAuthStore } from '../../store/useAuthStore.js';

const ARCH =
  'rounded-arch border border-brand-border bg-gradient-to-b from-hero to-brand-deep shadow-hero text-center';

function GuestNote() {
  const { t } = useTranslation();
  const signIn = useSignInNav();
  return (
    <p className="text-white/75 text-xs mt-1.5 leading-relaxed">
      {t('settings.main.guest')}{' '}
      <button
        onClick={() => signIn('/login')}
        className="min-h-[44px] px-1 font-semibold text-brand-emerald underline underline-offset-2"
      >
        {t('nav.signIn')}
      </button>
    </p>
  );
}

function Avatar({ className }: { className: string }) {
  const user = useAuthStore((s) => s.user);
  return (
    <UserAvatar
      photoUrl={user?.photoUrl}
      avatarId={user?.avatarId}
      name={user?.displayName ?? user?.email}
      className={`${className} shrink-0`}
    />
  );
}

/** The phone screen's arch: who is signed in, or a quiet word for a guest. */
export function SettingsArch() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  return (
    <header className={`lg:hidden ${ARCH} px-4 pt-8 pb-3`}>
      <h1 className="font-display text-2xl font-bold text-white">{t('settings.title')}</h1>
      {user ? (
        <Link
          to="/profile"
          className="mt-3 flex items-center gap-3 min-h-[52px] rounded-control px-2.5 py-1.5 text-left hover:bg-brand-surface/70 transition-colors"
        >
          <Avatar className="w-9 h-9 text-sm" />
          <span className="flex-1 min-w-0">
            <span className="block text-white font-bold text-sm truncate">
              {user.displayName ?? user.email}
            </span>
            <span className="block text-brand-emerald font-semibold text-xs">
              {t('settings.main.profile')}
            </span>
          </span>
          <ChevronRightIcon className="w-4 h-4 shrink-0 text-white/60" aria-hidden="true" />
        </Link>
      ) : (
        <GuestNote />
      )}
    </header>
  );
}

/** The same arch at the head of the rail, tall and narrow, with the picture in the middle. */
export function SettingsRailArch() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  if (!user)
    return (
      <div className={`${ARCH} px-5 pt-12 pb-4`}>
        <LeafIcon className="w-9 h-9 mx-auto mb-2 text-brand-emerald" aria-hidden="true" />
        <GuestNote />
      </div>
    );
  return (
    <Link
      to="/profile"
      className={`${ARCH} flex flex-col items-center px-5 pt-9 pb-5 hover:border-brand-gold/40 transition-colors`}
    >
      <Avatar className="w-16 h-16 text-2xl" />
      <span className="mt-3 max-w-full truncate font-display text-lg font-bold text-white">
        {user.displayName ?? user.email}
      </span>
      <span className="mt-1 text-brand-emerald font-semibold text-[13px]">
        {t('settings.main.profile')}
      </span>
    </Link>
  );
}
