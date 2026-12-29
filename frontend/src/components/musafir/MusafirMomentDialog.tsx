import { useTranslation } from 'react-i18next';
import { ArrowRightIcon, BuildingOfficeIcon, HomeIcon } from '@heroicons/react/24/outline';
import { translateSalatName } from '@bustandeen/core';
import ConfirmDialog from '../ConfirmDialog.js';
import { PRAYER_ORDER } from '../../utils/musafir.js';
import { FIELD, LABEL, chip } from './musafirShared.js';
import StayPicker from './StayPicker.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import { type MusafirPage } from './useMusafirPage.js';

/**
 * The three turning points of a journey after setting out: arriving where you settle, setting
 * out again, and coming home. Each asks the same thing, the day and the last prayer before it,
 * so one that was forgotten can still be set to when it happened.
 */
export default function MusafirMomentDialog({ page }: { page: MusafirPage }) {
  const { t } = useTranslation();
  const { moment, setMoment, today, musafir, settled, confirmMoment, discardJourney, isAhead } =
    page;
  const { arriveStay, setArriveStay, staysLong, meta } = page;
  const kind = moment?.kind ?? page.lastMomentKind;
  // A short stay changes nothing, so when it began is not asked.
  const asksWhen = kind !== 'arrive' || staysLong;

  const text = {
    end: {
      title: t('musafir.endTitle', 'Back home?'),
      message: t(
        'musafir.endMessage',
        'Musafir mode turns off and your prayers return to their full rak’ahs. Your prayers already logged on the journey keep their qaṣr marks.'
      ),
      confirm: t('musafir.endConfirm', 'Yes, I’m home'),
      day: t('musafir.endDay', 'When did you get home?'),
      last: t('musafir.endLast', 'Last prayer you prayed on the journey that day'),
      none: t('musafir.endNone', 'None, home before Fajr'),
      Icon: HomeIcon,
    },
    arrive: {
      title: t('musafir.arriveTitle', 'Staying a while?'),
      message: t(
        'musafir.arriveMessage',
        'In the view you follow, planning to stay {{limit}} days or more in one place makes you a resident: full prayers until you set out again. For less than that, nothing changes.',
        { limit: formatLocaleNumber(meta.residentAfterDays) }
      ),
      confirm: staysLong
        ? t('musafir.arriveConfirm', 'Yes, I’ve arrived')
        : t('musafir.save', 'Save'),
      day: t('musafir.arriveDay', 'When did you arrive?'),
      last: t('musafir.arriveLast', 'Last prayer you prayed on the road that day'),
      none: t('musafir.arriveNone', 'None, there before Fajr'),
      Icon: BuildingOfficeIcon,
    },
    depart: {
      title: t('musafir.departTitle', 'Setting out again?'),
      message: t(
        'musafir.departMessage',
        'Home or onward: you are a traveller again, and Ẓuhr, ʿAṣr and ʿIshāʾ are 2 rak’ahs on the road.'
      ),
      confirm: t('musafir.departConfirm', 'Yes, I’m leaving'),
      day: t('musafir.departDay', 'When did you leave?'),
      last: t('musafir.departLast', 'Last prayer you prayed there that day'),
      none: t('musafir.departNone', 'None, left before Fajr'),
      Icon: ArrowRightIcon,
    },
  }[kind];

  return (
    <ConfirmDialog
      open={moment !== null}
      tone="calm"
      title={text.title}
      message={text.message}
      confirmLabel={text.confirm}
      icon={<text.Icon className="w-6 h-6" aria-hidden />}
      onConfirm={confirmMoment}
      onCancel={() => setMoment(null)}
    >
      {moment && (
        <div className="mt-4 text-left">
          {kind === 'arrive' && (
            <div className="mb-4">
              <StayPicker days={arriveStay} onChange={setArriveStay} />
            </div>
          )}
          {asksWhen && (
            <>
              <label className="block">
                <span className={LABEL}>{text.day}</span>
                <input
                  type="date"
                  value={moment.date}
                  min={musafir?.startedAt}
                  max={today}
                  onChange={(e) => {
                    const date = e.target.value;
                    if (date && date <= today && date >= (musafir?.startedAt ?? today))
                      setMoment({ ...moment, date });
                  }}
                  className={FIELD}
                />
              </label>
              <p className={`${LABEL} mt-3`}>{text.last}</p>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {([undefined, ...PRAYER_ORDER] as const)
                  .filter((p) => !p || p === moment.last || !isAhead(moment.date, p))
                  .map((p) => (
                    <button
                      key={p ?? 'none'}
                      onClick={() => setMoment({ ...moment, last: p })}
                      aria-pressed={moment.last === p}
                      className={chip(moment.last === p)}
                    >
                      {p ? translateSalatName(p, p, t) : text.none}
                    </button>
                  ))}
              </div>
            </>
          )}
          {kind === 'end' && settled && (
            <p className="text-white/70 text-[11px] mt-2 leading-relaxed">
              {t(
                'musafir.endFromStay',
                'You are marked as staying somewhere. To count the prayers of the way back as travel prayers, cancel and tap “Setting out again” first.'
              )}
            </p>
          )}
          {kind === 'end' && (
            <button
              onClick={discardJourney}
              className="mt-2 min-h-[44px] text-white/70 text-xs underline underline-offset-2 hover:text-white"
            >
              {t('musafir.discard', 'Turned on by mistake? Remove this journey')}
            </button>
          )}
        </div>
      )}
    </ConfirmDialog>
  );
}
