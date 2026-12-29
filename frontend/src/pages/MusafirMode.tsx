import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Cog6ToothIcon, HomeIcon, MapPinIcon } from '@heroicons/react/24/outline';
import AnimatedBackground from '../components/AnimatedBackground.js';
import ConfirmDialog from '../components/ConfirmDialog.js';
import Seo from '../components/Seo.js';
import TravelKazaCard from '../components/TravelKazaCard.js';
import { CARD, OPTION_OFF, OPTION_ON, SECTION_TITLE } from '../components/bustanStyles.js';
import { LinkRow } from '../components/settings/settingsParts.js';
import { readPlaceName } from '../components/settings/savedPlace.js';
import { placeLabel } from '../utils/placeLabel.js';
import {
  deleteMusafirJourney,
  REF_HASTEN_HOME,
  REF_RETURN_MASJID,
  REF_SADAQAH,
} from '../utils/musafir.js';
import { RefQuote } from '../components/musafir/MusafirBits.js';
import { useMusafirPage } from '../components/musafir/useMusafirPage.js';
import MusafirHero from '../components/musafir/MusafirHero.js';
import MusafirReturned from '../components/musafir/MusafirReturned.js';
import MusafirMomentDialog from '../components/musafir/MusafirMomentDialog.js';
import MusafirPlaceCard from '../components/musafir/MusafirPlaceCard.js';
import MusafirForm from '../components/musafir/MusafirForm.js';
import MusafirRewards from '../components/musafir/MusafirRewards.js';
import MusafirDuas from '../components/musafir/MusafirDuas.js';
import MusafirRulings from '../components/musafir/MusafirRulings.js';
import MusafirSchools from '../components/musafir/MusafirSchools.js';
import MusafirHistory from '../components/musafir/MusafirHistory.js';

const TABS = ['journey', 'duas', 'guide'] as const;
type Tab = (typeof TABS)[number];

export default function MusafirMode() {
  const { t } = useTranslation();
  const page = useMusafirPage();
  const { lang, deleteIdx, setDeleteIdx, active } = page;
  const [params] = useSearchParams();
  const { hash } = useLocation();
  // Until a part is chosen: the journey while one is on, else the guide.
  const [chosen, setChosen] = useState<Tab | null>(
    () => TABS.find((x) => x === params.get('tab')) ?? null
  );
  const tab = chosen ?? (active ? 'journey' : 'guide');
  const place = readPlaceName();

  useEffect(() => {
    if (hash === '#schools') document.getElementById('schools')?.scrollIntoView();
  }, [hash]);

  const labels: Record<Tab, string> = {
    journey: active ? t('musafir.tabJourney', 'Journey') : t('musafir.tabPast', 'Past journeys'),
    duas: t('musafir.tabDuas', 'Du‘ās'),
    guide: t('musafir.tabGuide', 'Guide'),
  };

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('musafir.seoTitle', 'Musafir Mode: Prayer & Sunnah for Travellers')}
        description={t(
          'musafir.seoDescription',
          'Travelling? Shorten and join your prayers the Sunnah way: qasr, jam‘, fasting, wiping over socks and the travel du‘as, each with its authentic hadith reference.'
        )}
        path="/musafir"
      />
      <h1 className="sr-only">{t('musafir.title', 'Musafir mode')}</h1>
      <div className="max-w-2xl mx-auto px-4 pt-3 pb-16 space-y-4">
        <div className="flex justify-end -mb-2">
          <Link
            to="/settings/musafir"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-white/80 hover:text-white text-xs font-bold"
          >
            <Cog6ToothIcon className="w-5 h-5" aria-hidden />
            {t('musafir.settingsTitle', 'Musafir settings')}
          </Link>
        </div>

        <MusafirHero page={page} />
        <MusafirReturned page={page} />
        {!active && <MusafirPlaceCard />}
        <MusafirForm page={page} />

        <div
          role="group"
          aria-label={t('musafir.title', 'Musafir mode')}
          className="grid grid-cols-3 gap-2"
        >
          {(active ? TABS : (['guide', 'duas', 'journey'] as const)).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setChosen(id)}
              aria-pressed={tab === id}
              className={`min-h-[44px] rounded-control border px-1 text-[13px] font-bold leading-tight transition-colors ${
                tab === id ? OPTION_ON : OPTION_OFF
              }`}
            >
              {labels[id]}
            </button>
          ))}
        </div>

        {tab === 'journey' && (
          <>
            {active && place && (
              <div className={`${CARD} overflow-hidden`}>
                <LinkRow
                  to="/prayer-times?settings=1"
                  Icon={MapPinIcon}
                  tone="text-brand-gold"
                  title={t('musafir.timesFollow', 'Prayer times follow {{place}}.', {
                    place: placeLabel(place, lang),
                  })}
                  detail={t('musafir.timesChange', 'Change it when you are somewhere else')}
                />
              </div>
            )}
            <TravelKazaCard />
            <MusafirHistory page={page} />
          </>
        )}

        {tab === 'duas' && <MusafirDuas page={page} />}

        {tab === 'guide' && (
          <>
            <section className={`${CARD} p-4 sm:p-5`}>
              <h3 className={`${SECTION_TITLE} mb-2`}>
                {t('musafir.heroTitle', 'Travelling? Allah has made it easy for you.')}
              </h3>
              <RefQuote r={REF_SADAQAH} lang={lang} />
            </section>
            <MusafirRulings page={page} />
            <MusafirSchools page={page} />
            <MusafirRewards page={page} />
            <section className={`${CARD} p-4 sm:p-5 space-y-3`}>
              <h3 className={SECTION_TITLE}>
                <HomeIcon className="w-5 h-5 text-brand-emerald" aria-hidden />
                {t('musafir.homeTitle', 'When the work is done, go home')}
              </h3>
              <RefQuote r={REF_HASTEN_HOME} lang={lang} />
              <RefQuote r={REF_RETURN_MASJID} lang={lang} />
            </section>
            <p className="text-white/75 text-xs leading-relaxed px-1">
              {t(
                'musafir.disclaimer',
                'Every reference links to its source. Details (exact distance, socks, special cases like a job that keeps you travelling) differ between scholars: when in doubt, ask a scholar you trust. Your journey is saved to your account settings and stays private.'
              )}
            </p>
          </>
        )}
      </div>

      <ConfirmDialog
        open={deleteIdx !== null}
        title={t('musafir.historyDeleteTitle', 'Remove this journey?')}
        message={t(
          'musafir.historyDeleteMessage',
          'Its days will no longer count as travel days, so missed prayers from them move out of Travel kaza. Your prayer logs are not changed.'
        )}
        confirmLabel={t('musafir.historyDeleteConfirm', 'Remove')}
        onConfirm={() => {
          if (deleteIdx !== null) deleteMusafirJourney(deleteIdx);
          setDeleteIdx(null);
        }}
        onCancel={() => setDeleteIdx(null)}
      />

      <MusafirMomentDialog page={page} />
    </AnimatedBackground>
  );
}
