import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowTopRightOnSquareIcon,
  BanknotesIcon,
  BookOpenIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import { FACEBOOK_URL, FOLDLINE_URL, PENCEKEEP_URL } from '../utils/siteLinks.js';
import { CARD } from './bustanStyles.js';

const OUT = { target: '_blank', rel: 'noopener noreferrer' } as const;

/** About: our other two apps and the Facebook page. Plain links, nothing loads from them. */
export function MoreFromUs() {
  const { t } = useTranslation();
  const items = [
    {
      name: 'Pencekeep',
      href: PENCEKEEP_URL,
      desc: t('family.pencekeepDesc'),
      Icon: BanknotesIcon,
    },
    { name: 'Foldline', href: FOLDLINE_URL, desc: t('family.foldlineDesc'), Icon: BookOpenIcon },
    {
      name: t('footer.facebook'),
      href: FACEBOOK_URL,
      desc: t('family.facebookDesc'),
      Icon: UserGroupIcon,
    },
  ];
  return (
    <section className={`${CARD} p-5`}>
      <h3 className="font-display font-bold text-white text-base">{t('family.title')}</h3>
      <p className="text-white/70 text-xs mt-1 leading-relaxed">{t('family.intro')}</p>
      <ul className="mt-3 divide-y divide-brand-border/60">
        {items.map(({ name, href, desc, Icon }) => (
          <li key={href}>
            <a href={href} {...OUT} className="group flex items-center gap-3 min-h-[44px] py-3">
              <span className="w-9 h-9 rounded-control bg-brand-emerald/15 grid place-items-center shrink-0">
                <Icon className="w-5 h-5 text-brand-emerald" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-white font-bold text-sm group-hover:text-brand-emerald transition-colors">
                  {name}
                </span>
                <span className="block text-white/70 text-xs leading-relaxed mt-0.5">{desc}</span>
              </span>
              <ArrowTopRightOnSquareIcon
                className="w-4 h-4 text-white/50 shrink-0"
                aria-hidden="true"
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One quiet line pointing at a sister app, where it helps with the page's own task. */
export function SisterNote({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      {...OUT}
      className="group flex items-center gap-3 min-h-[44px] rounded-control border border-brand-border bg-brand-deep/60 px-4 py-3 text-white/75 text-xs leading-relaxed hover:border-brand-emerald/40 hover:text-white transition-colors"
    >
      <span className="flex-1">{children}</span>
      <ArrowTopRightOnSquareIcon
        className="w-4 h-4 shrink-0 text-white/50 group-hover:text-brand-emerald"
        aria-hidden="true"
      />
    </a>
  );
}
