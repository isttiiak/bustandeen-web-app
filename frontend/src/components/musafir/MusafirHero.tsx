import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowRightIcon,
  BriefcaseIcon,
  BuildingOfficeIcon,
  HomeIcon,
} from '@heroicons/react/24/outline';
import { translateSalatName } from '@bustandeen/core';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';
import { MosqueIcon } from '../icons/IslamicIcons.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import MusafirStart from '../salat/MusafirStart.js';
import MusafirToday from './MusafirToday.js';
import { type MusafirPage } from './useMusafirPage.js';

/** The journey now, with what can be done about it; without one, the way to start it. */
export default function MusafirHero({ page }: { page: MusafirPage }) {
  const { t } = useTranslation();
  const { musafir, today, day, meta, resident, bn, openForm, askMoment, settled, fmtDate } = page;
  const school = bn ? meta.labelBn : meta.label;
  const [startOpen, setStartOpen] = useState(false);

  return (
    <section className="rounded-arch border border-brand-border bg-gradient-to-b from-hero to-brand-deep shadow-hero px-4 sm:px-7 pt-9 pb-5 text-center">
      <p
        className={`text-xs font-bold ${musafir ? 'text-brand-emerald' : 'text-white/75'}`}
        role="status"
      >
        {musafir ? t('musafir.isOn', 'Musafir is on') : t('musafir.isOff', 'Musafir is off')}
      </p>

      {musafir ? (
        <>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 leading-tight">
            {t('musafir.dayOfSafar', 'Day {{day}} of your safar', { day: formatLocaleNumber(day) })}
          </h2>
          <p className="text-white/80 text-sm mt-1">
            {musafir.destination && settled
              ? t('musafir.stayingIn', 'Staying in {{place}}', { place: musafir.destination })
              : settled
                ? t('musafir.staying', 'Staying at your destination')
                : musafir.destination && !musafir.stays?.length
                  ? t('musafir.toDestination', 'On the way to {{place}}', {
                      place: musafir.destination,
                    })
                  : t('musafir.onTheRoad', 'On the road')}
          </p>
          <p className="text-white/75 text-xs">
            {musafir.startAfter
              ? t('musafir.sinceAfter', 'since {{date}}, after {{prayer}}', {
                  date: fmtDate(musafir.startedAt),
                  prayer: translateSalatName(musafir.startAfter, musafir.startAfter, t),
                })
              : t('musafir.since', 'since {{date}}', { date: fmtDate(musafir.startedAt) })}
            {' · '}
            <button
              onClick={openForm}
              className="min-h-[44px] px-1 font-bold underline underline-offset-2 text-white/85 hover:text-white"
            >
              {t('musafir.edit', 'Edit journey')}
            </button>
          </p>

          <MusafirToday musafir={musafir} today={today} joinNote={bn ? meta.jamBn : meta.jam} />

          {resident && (
            <p className="mt-3 rounded-control border border-brand-gold/40 bg-brand-gold/10 p-3 text-left text-white/85 text-xs leading-relaxed flex gap-2">
              <BuildingOfficeIcon className="w-4 h-4 mt-0.5 shrink-0 text-brand-gold" aria-hidden />
              <span>
                {settled
                  ? t(
                      'musafir.settledStatus',
                      'You are a resident here in the {{school}} view: pray in full and fast Ramadan as at home. Tap “Setting out again” when you leave.',
                      { school }
                    )
                  : t(
                      'musafir.residentWarning',
                      'You plan to stay {{stay}} days. In the {{school}} view an intended stay of {{limit}}+ days makes you a resident: shorten on the road, then pray in full once you arrive.',
                      { stay: musafir.plannedStay, school, limit: meta.residentAfterDays }
                    )}
              </span>
            </p>
          )}

          <Link to="/salat" className={`${BTN_PRIMARY} w-full min-h-[48px] mt-4`}>
            <MosqueIcon className="w-5 h-5" aria-hidden />
            {t('musafir.openTracker', 'Open the prayer tracker')}
          </Link>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <button
              onClick={() => askMoment(settled ? 'depart' : 'arrive')}
              className={`${BTN_SECONDARY} min-h-[48px] !px-2`}
            >
              {settled ? (
                <ArrowRightIcon className="w-4 h-4 shrink-0" aria-hidden />
              ) : (
                <BuildingOfficeIcon className="w-4 h-4 shrink-0" aria-hidden />
              )}
              {settled
                ? t('musafir.departButton', 'Setting out again')
                : resident
                  ? t('musafir.arriveButton', 'I’ve arrived')
                  : t('musafir.stayButton', 'Staying a while')}
            </button>
            <button
              onClick={() => askMoment('end')}
              className={`${BTN_SECONDARY} min-h-[48px] !px-2`}
            >
              <HomeIcon className="w-4 h-4 shrink-0" aria-hidden />
              {t('musafir.imHome', 'I’m home')}
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 leading-tight">
            {t('musafir.offTitle', 'Going on a journey?')}
          </h2>
          <p className="text-white/80 text-sm mt-2 leading-relaxed">
            {t(
              'musafir.offText',
              'The app looks at what you have marked in your prayer tracker today and asks only about the rest.'
            )}
          </p>
          <button
            type="button"
            onClick={() => setStartOpen(true)}
            className={`${BTN_PRIMARY} w-full min-h-[48px] mt-4`}
          >
            <BriefcaseIcon className="w-5 h-5" aria-hidden />
            {t('musafir.startTitle', 'Start Musafir mode')}
          </button>
        </>
      )}
      <MusafirStart open={startOpen} onClose={() => setStartOpen(false)} />
    </section>
  );
}
