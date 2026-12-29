import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CalendarDaysIcon, MapPinIcon } from '@heroicons/react/24/outline';
import { defaultSchool, setMusafirSchool, useMusafir } from '../../utils/musafir.js';
import { placeLabel } from '../../utils/placeLabel.js';
import SchoolPicker from '../musafir/SchoolPicker.js';
import TravelKazaRulePicker from '../musafir/TravelKazaRulePicker.js';
import { readPlaceName } from './savedPlace.js';
import { LinkRow, SectionCard, SettingsGroup } from './settingsParts.js';

/** What stays the same from one journey to the next. The journey itself is on /musafir. */
export function MusafirSettings() {
  const { t, i18n } = useTranslation();
  const musafir = useMusafir();
  const place = readPlaceName();
  return (
    <>
      <SectionCard
        title={t('musafir.schoolLabel', 'Which view do you follow?')}
        subtitle={t(
          'musafir.viewNote',
          'It decides from how many days a stay means full prayers, and when prayers may be joined. A journey that is on follows it too. Prayers you marked stay as they are.'
        )}
      >
        <SchoolPicker school={musafir?.school ?? defaultSchool()} onChange={setMusafirSchool} />
        <Link
          to="/musafir?tab=guide#schools"
          className="inline-flex items-center min-h-[44px] text-brand-emerald text-xs font-bold underline underline-offset-2"
        >
          {t('musafir.compareViews', 'Compare the views')}
        </Link>
      </SectionCard>
      <SectionCard
        title={t('musafir.kazaTitle', 'Missed on a journey, made up at home')}
        subtitle={t(
          'musafir.kazaNote',
          'For Ẓuhr, ʿAṣr and ʿIshāʾ. While you are still travelling they are made up as 2.'
        )}
      >
        <TravelKazaRulePicker />
      </SectionCard>
      <SettingsGroup title={t('musafir.moreTitle', 'Your journeys')}>
        <LinkRow
          to="/settings/location"
          Icon={MapPinIcon}
          title={t('musafir.placeRow', 'Place for prayer times')}
          value={place ? placeLabel(place, i18n.language) : t('settings.main.notSet')}
        />
        <LinkRow
          to="/musafir?tab=journey"
          Icon={CalendarDaysIcon}
          title={t('musafir.tabPast', 'Past journeys')}
          detail={t('musafir.pastRowDetail', 'Add, change or remove one')}
        />
      </SettingsGroup>
    </>
  );
}
