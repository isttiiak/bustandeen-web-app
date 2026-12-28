import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  BookOpenIcon,
  BriefcaseIcon,
  ClockIcon,
  SpeakerWaveIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import InstallPwaBanner from '../components/InstallPwaBanner.js';
import {
  CompassIcon,
  CrescentIcon,
  FlowerIcon,
  MosqueIcon,
  TasbihIcon,
} from '../components/icons/IslamicIcons.js';
import { CARD, ITEM } from '../components/bustanStyles.js';
import { HomeLinks } from '../components/home/HomeLinks.js';
import { HomeMusafirGlance } from '../components/home/HomeMusafirGlance.js';
import { HomePrayerHero } from '../components/home/HomePrayerHero.js';
import { HomeSpecialBlock } from '../components/home/HomeSpecialBlock.js';
import TodayHighlights from '../components/home/TodayHighlights.js';
import ZoneMismatchCard from '../components/home/ZoneMismatchCard.js';
import { useHomeData } from '../components/home/useHomeData.js';
import { formatLocaleNumber } from '../utils/localeDate.js';
import { continueHref, getLastRead } from '../utils/quranLastRead.js';

/**
 * Home without an account (`/home`; owner, 2026-12-28): the prayer window, today's special
 * days and a way into everything a guest can use. The account is one calm card at the end,
 * never a gate. What is saved on this device (place, last āyah, zikr) shows here too.
 */
export default function GuestHome() {
  const { t } = useTranslation();
  const home = useHomeData();
  const lastRead = continueHref({ khatamOn: false, khatamPos: null, last: getLastRead() });

  const tools = [
    {
      Icon: BookOpenIcon,
      to: lastRead ?? '/quran/read',
      title: t('guestHome.quran'),
      sub: t(lastRead ? 'guestHome.quranContinue' : 'guestHome.quranSub'),
    },
    {
      Icon: TasbihIcon,
      to: '/zikr',
      title: t('home.zikrTitle'),
      sub:
        home.effectiveToday > 0
          ? t('guestHome.zikrToday', { n: formatLocaleNumber(home.effectiveToday) })
          : t('home.zikrSubtitle'),
    },
    {
      Icon: ClockIcon,
      to: '/prayer-times',
      title: t('home.prayerTimesTitle'),
      sub: t('home.prayerTimesSubtitle'),
    },
    {
      Icon: CompassIcon,
      to: '/qibla',
      title: t('nav.qibla'),
      sub: t('guestHome.qiblaSub'),
    },
    {
      Icon: MosqueIcon,
      to: '/salat',
      title: t('guestHome.salat'),
      sub: t('guestHome.salatSub'),
    },
    {
      Icon: CrescentIcon,
      to: '/fasting',
      title: t('guestHome.fasting'),
      sub: t('home.fastingSubtitle'),
    },
    {
      Icon: SpeakerWaveIcon,
      to: '/quran/listen',
      title: t('guestHome.listen'),
      sub: t('guestHome.listenSub'),
    },
    {
      Icon: BriefcaseIcon,
      to: '/musafir',
      title: t('nav.musafir'),
      sub: t('guestHome.musafirSub'),
    },
  ];

  return (
    <div className="min-h-screen bg-brand-void" data-testid="guest-home">
      <h1 className="sr-only">{t('home.srTitle')}</h1>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        {/* No prayer row: a guest has no record, so it could only show five empty circles. */}
        <HomePrayerHero home={{ ...home, salatLog: undefined }} />
        {home.prayerWidgetData && <ZoneMismatchCard now={home.prayerNow} />}
        {home.homeLayout === 'strip' && (
          <TodayHighlights
            variant="strip"
            highlights={home.highlights}
            days={home.todaySpecialDays}
            fridayCountdown={home.fridayHour.countdown}
          />
        )}
        <HomeSpecialBlock
          blockDays={home.blockDays}
          sadaqahVirtueDay={home.sadaqahVirtueDay}
          fridayHour={home.fridayHour}
          isFridayToday={home.isFridayToday}
          hasSpecialBlock={home.hasSpecialBlock}
        />
        <HomeMusafirGlance
          musafir={home.musafir}
          travelHint={home.travelHint}
          setHintDismissed={home.setHintDismissed}
        />

        <nav aria-label={t('guestHome.toolsTitle')} className="grid grid-cols-2 gap-3">
          {tools.map(({ Icon, to, title, sub }) => (
            <Link
              key={title}
              to={to}
              className="block h-full rounded-card border border-brand-border/70 bg-brand-deep shadow-elev-1 p-4 hover:border-brand-emerald/40 hover:shadow-hover transition-[border-color,box-shadow]"
            >
              <Icon className="w-6 h-6 text-brand-emerald" aria-hidden="true" />
              <h2 className="text-sm font-bold text-white mt-2">{title}</h2>
              <p className="text-white/70 text-xs mt-0.5 leading-snug">{sub}</p>
            </Link>
          ))}
        </nav>

        <HomeLinks guest />

        <section className={`${CARD} p-4`} aria-labelledby="guest-account-title">
          <h2 id="guest-account-title" className="font-display text-base font-semibold text-white">
            {t('guestHome.accountTitle')}
          </h2>
          <p className="text-white/70 text-xs mt-1 leading-relaxed">{t('guestHome.accountDesc')}</p>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <Link to="/cycle" className={`${ITEM} flex items-center gap-2 text-sm text-white/85`}>
              <FlowerIcon className="w-5 h-5 shrink-0 text-brand-pink" aria-hidden="true" />
              {t('home.rayhanah')}
            </Link>
            <Link to="/friends" className={`${ITEM} flex items-center gap-2 text-sm text-white/85`}>
              <UserGroupIcon className="w-5 h-5 shrink-0 text-brand-gold" aria-hidden="true" />
              {t('home.friendsTitle')}
            </Link>
          </div>
          <Link
            to="/signup"
            className="inline-flex items-center min-h-[44px] mt-1 text-sm font-semibold text-brand-emerald underline underline-offset-2 hover:text-white transition-colors"
          >
            {t('signInGate.createAccount')}
          </Link>
        </section>

        <InstallPwaBanner />
      </div>
    </div>
  );
}
