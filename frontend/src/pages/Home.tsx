import { useTranslation } from 'react-i18next';
import ZoneMismatchCard from '../components/home/ZoneMismatchCard.js';
import TodayHighlights from '../components/home/TodayHighlights.js';
import TodayTimeline from '../components/home/TodayTimeline.js';
import {
  FastingQuickCard,
  QuranQuickCard,
  ZikrQuickCard,
} from '../components/home/QuickSections.js';
import { HomeBirthdayCard } from '../components/home/HomeBirthdayCard.js';
import { HomeCycleBanners } from '../components/home/HomeCycleBanners.js';
import { HomeGoals } from '../components/home/HomeGoals.js';
import { HomeLinks } from '../components/home/HomeLinks.js';
import { HomeMusafirGlance } from '../components/home/HomeMusafirGlance.js';
import { HomePrayerHero } from '../components/home/HomePrayerHero.js';
import { HomeSetupCard } from '../components/home/HomeSetupCard.js';
import { HomeSpecialBlock } from '../components/home/HomeSpecialBlock.js';
import { getMusafirHistory, wasTravelPrayer } from '../utils/musafir.js';
import { salatToday } from '../utils/salatDay.js';
import { useHomeData } from '../components/home/useHomeData.js';

export default function Home() {
  const { t } = useTranslation();
  const home = useHomeData();
  const {
    isDemoMode,
    musafir,
    travelHint,
    setHintDismissed,
    setupMode,
    dismissSetup,
    sections,
    salatLog,
    analyticsGoal,
    effectiveToday,
    prayerNow,
    todaySpecialDays,
    sadaqahVirtueDay,
    prayerWidgetData,
    cycleActive,
    cycleQuestion,
    fastExcused,
    salatExcused,
    discreetMode,
    isFridayToday,
    fridayHour,
    homeAdhkar,
    homeLayout,
    highlights,
    blockDays,
    hasSpecialBlock,
    upcomingCycleDays,
  } = home;

  return (
    <div className="min-h-screen bg-brand-void">
      <h1 className="sr-only">{t('home.srTitle', 'Bustandeen, Islamic Productivity')}</h1>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <HomeSetupCard setupMode={setupMode} dismissSetup={dismissSetup} />

        <HomeCycleBanners
          upcomingCycleDays={upcomingCycleDays}
          discreetMode={discreetMode}
          cycleActive={cycleActive}
          cycleQuestion={cycleQuestion}
        />

        <HomePrayerHero home={home} />

        {/* The phone's clock is on another zone than the saved place */}
        {prayerWidgetData && !isDemoMode && <ZoneMismatchCard now={prayerNow} />}

        {/* Today's special days sit directly under the arch, above everything else */}
        {homeLayout === 'strip' && (
          <TodayHighlights
            variant="strip"
            highlights={highlights}
            days={todaySpecialDays}
            fridayCountdown={fridayHour.countdown}
          />
        )}
        <HomeBirthdayCard />
        {/* Every special-day card sits under the arch in every layout (the
            strip and the arch chips only shorten the days already named). */}
        <HomeSpecialBlock
          blockDays={blockDays}
          sadaqahVirtueDay={sadaqahVirtueDay}
          fridayHour={fridayHour}
          isFridayToday={isFridayToday}
          hasSpecialBlock={hasSpecialBlock}
        />

        {/* Musafir mode: the journey at a glance */}
        <HomeMusafirGlance
          musafir={musafir}
          travelHint={travelHint}
          setHintDismissed={setHintDismissed}
        />

        {sections.map((s) =>
          s === 'salat' ? (
            prayerWidgetData && (
              <TodayTimeline
                key={s}
                times={prayerWidgetData.timelineTimes}
                place={prayerWidgetData.place}
                now={prayerNow}
                log={salatLog}
                excused={salatExcused.whole}
                excusedIds={salatExcused.prayers}
                travelling={(p) => wasTravelPrayer(musafir, getMusafirHistory(), salatToday(), p)}
                showAdhkar={homeAdhkar}
              />
            )
          ) : s === 'quran' ? (
            <QuranQuickCard key={s} />
          ) : s === 'zikr' ? (
            <ZikrQuickCard key={s} today={effectiveToday} goal={analyticsGoal} />
          ) : (
            <FastingQuickCard key={s} excused={fastExcused} />
          )
        )}

        {/* Today's goals: rows in their own order (Settings → Home) */}
        <HomeGoals home={home} />

        <HomeLinks />
      </div>
    </div>
  );
}
