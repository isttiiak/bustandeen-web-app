import { NavLink } from 'react-router';
import {
  ArrowRightOnRectangleIcon,
  ArrowTopRightOnSquareIcon,
  BookOpenIcon,
  HomeIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { PRACTICE } from '../../practice/practiceMode.js';
import { useAdminLogout } from '../../hooks/useAdminAuth.js';
import { useAdminQueue } from '../../hooks/useAdminStats.js';
import { useAdminStore } from '../../store/useAdminStore.js';
import { publicSiteUrl } from '../../utils/siteLinks.js';
import { adminNavFor } from './adminNav.js';

const ITEM =
  'flex w-full items-center gap-2.5 rounded-control px-3 min-h-[44px] lg:min-h-[36px] text-sm transition-colors';
const IDLE = 'font-medium text-white/85 hover:text-white hover:bg-brand-surface';
const itemClass = ({ isActive }: { isActive: boolean }) =>
  `${ITEM} ${isActive ? 'font-bold bg-brand-emerald/15 text-brand-emerald' : IDLE}`;

/** Every page this admin can open, then who is signed in and how to leave.
 *  The sidebar on a wide screen, the open menu on a phone. */
export default function AdminMenu() {
  const { email, displayName, role, ansarDomain } = useAdminStore();
  const logout = useAdminLogout();
  const counts = useAdminQueue().data?.counts;
  const isServant = role === 'servant';

  return (
    <div className="flex min-h-full flex-col px-2.5 py-3">
      <nav aria-label="Admin pages">
        <NavLink to="/admin" end className={itemClass}>
          <HomeIcon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
          Home
        </NavLink>
        {adminNavFor(isServant, ansarDomain).map(({ group, pages }) => (
          <div key={group} role="group" aria-label={group}>
            <p className="px-3 pt-3 pb-1 text-[11px] text-white/80" aria-hidden="true">
              {group}
            </p>
            {pages.map(({ to, icon: Icon, label, queue }) => {
              const waiting = (queue && counts?.[queue]) || 0;
              return (
                <NavLink key={to} to={to} className={itemClass}>
                  <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  {label}
                  {waiting > 0 && (
                    <span className="ml-auto rounded-full bg-brand-gold/15 px-2 text-xs font-bold tabular-nums text-brand-gold">
                      {waiting > 99 ? '99+' : waiting}
                      <span className="sr-only"> waiting</span>
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>
      <section className="mt-auto pt-4" aria-label="Your account">
        <div className="border-t border-brand-border px-3 pt-3 pb-1 text-xs text-white/85">
          {displayName && <p className="break-words font-bold text-white">{displayName}</p>}
          <p className="break-all">{email}</p>
          <p className={`font-bold ${isServant ? 'text-brand-gold' : 'text-brand-emerald'}`}>
            {isServant ? 'Servant' : `Ansar, ${ansarDomain ?? 'no area yet'}`}
          </p>
        </div>
        <a href={publicSiteUrl()} target="_blank" rel="noreferrer" className={`${ITEM} ${IDLE}`}>
          <ArrowTopRightOnSquareIcon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
          Public site
        </a>
        <NavLink to="/admin/guide" className={itemClass}>
          <BookOpenIcon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
          Guide
        </NavLink>
        {!PRACTICE && (
          <>
            <NavLink to="/admin/account" className={itemClass}>
              <UserCircleIcon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              My account
            </NavLink>
            <button type="button" onClick={() => logout.mutate()} className={`${ITEM} ${IDLE}`}>
              <ArrowRightOnRectangleIcon
                className="w-[18px] h-[18px] shrink-0"
                aria-hidden="true"
              />
              Log out
            </button>
          </>
        )}
      </section>
    </div>
  );
}
