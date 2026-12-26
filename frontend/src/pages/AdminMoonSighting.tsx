import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MoonIcon } from '@heroicons/react/24/outline';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { CARD } from '../components/bustanStyles.js';
import { AdminTitle, BTN_SMALL } from '../components/admin/adminParts.js';
import Seo from '../components/Seo.js';
import {
  useAdminMoonSighting,
  useDeactivateMoonSighting,
  type MoonRebuild,
} from '../hooks/useAdminMoonSighting.js';
import { countryName } from '@bustandeen/core';
import { recordShift } from '../utils/hijriOffset.js';
import { monthText } from '../utils/moonForm.js';
import { shiftText } from '../utils/moonShiftText.js';
import { MoonRecordForm } from '../components/admin/MoonRecordForm.js';
import { askAdmin } from '../store/useAdminConfirmStore.js';
import { QueryState } from '../components/admin/QueryState.js';

/**
 * Servant and 'general' Ansar (T4.1, FIQH-02; U8): national month-start
 * records ("Ramadan 1448 began on 9 Feb in BD"). Devices in that country count
 * the month from its start unless the user set their own offset (rule:
 * utils/hijriOffset.ts). Every add and deactivation is in the audit log.
 */
export default function AdminMoonSighting() {
  const { t } = useTranslation();
  const recordsQuery = useAdminMoonSighting();
  const records = recordsQuery.data;
  const deactivate = useDeactivateMoonSighting();

  // R11a: whether the website's calendars are being rebuilt after a change.
  const [rebuild, setRebuild] = useState<MoonRebuild | null>(null);
  const rebuildNote = !rebuild
    ? null
    : !rebuild.ok
      ? t(
          'adminMoonSighting.rebuildFailed',
          'Saved, but the website was not rebuilt ({{detail}}). Run the "Scheduled rebuild" workflow on GitHub so the calendars follow.',
          { detail: rebuild.detail }
        )
      : rebuild.requested
        ? t(
            'adminMoonSighting.rebuildRequested',
            "Saved. The website's calendars are being rebuilt and follow in about 15 minutes."
          )
        : t(
            'adminMoonSighting.rebuildPending',
            'Saved. A rebuild requested a moment ago includes this change.'
          );

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminMoonSighting.seoTitle', 'Moon sighting')}
        description="Internal dashboard."
        path="/admin/moon-sighting"
        index={false}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <AdminTitle
          icon={MoonIcon}
          title={t('adminMoonSighting.pageTitle', 'Moon sighting')}
          subtitle={t(
            'adminMoonSighting.pageSubtitle',
            "Set a country's Hijri dates from its national committee's announcement."
          )}
        />
        {rebuildNote && (
          <p
            role="status"
            data-testid="moon-rebuild-status"
            className={`text-sm ${rebuild?.ok ? 'text-brand-emerald' : 'text-red-300'}`}
          >
            {rebuildNote}
          </p>
        )}
        <p className="text-sm text-white/80">
          {t(
            'adminMoonSighting.explain',
            "Record each month the committee announces: which Hijri month, and the Gregorian date its 1st fell on in that country. Devices on Automatic count the month from that day (29 or 30 days) and, until the next announcement, follow Umm al-Qura shifted the same way. Enter the next month as soon as it is announced, so a 30th day shows correctly. A user's own offset always wins. Every change is in the audit log."
          )}
        </p>

        {records && <MoonRecordForm records={records} onSaved={setRebuild} />}

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-white">
            {t('adminMoonSighting.history', 'Records')}
          </h2>
          <QueryState
            query={recordsQuery}
            what="the records"
            empty={records?.length === 0 && 'No records yet: every country uses Umm al-Qura.'}
          />
          {records?.map((r) => (
            <div key={r._id} className={`${CARD} p-3 ${r.active ? '' : 'opacity-60'}`}>
              <div className="flex flex-wrap items-center gap-2 text-sm text-white">
                <b>
                  {countryName(r.country, 'en')} ({r.country})
                </b>
                <span>
                  {monthText({ year: r.hijriYear, month: r.hijriMonth })} began {r.startDate}
                </span>
                <span className="text-brand-gold">{shiftText(recordShift(r))}</span>
                {!r.active && <span className="text-xs text-white/70">(deactivated)</span>}
              </div>
              <p className="text-xs text-white/80 mt-1">{r.note}</p>
              <p className="text-[11px] text-white/70 mt-1">
                Added by {r.createdBy}
                {r.deactivatedBy ? `, deactivated by ${r.deactivatedBy}` : ''}
                {r.sourceUrl && (
                  <>
                    {' · '}
                    <a
                      href={r.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline text-brand-gold"
                    >
                      source
                    </a>
                  </>
                )}
              </p>
              {r.active && (
                <button
                  type="button"
                  onClick={async () => {
                    const yes = await askAdmin({
                      title: 'Deactivate this record?',
                      message: `The dates it set for ${r.country} no longer apply.`,
                      confirmLabel: 'Deactivate',
                      danger: true,
                    });
                    if (yes)
                      deactivate.mutate(r._id, {
                        onSuccess: (data) => setRebuild(data.rebuild ?? null),
                      });
                  }}
                  disabled={deactivate.isPending}
                  className={`${BTN_SMALL} min-h-[44px] mt-2`}
                >
                  Deactivate
                </button>
              )}
            </div>
          ))}
        </section>
      </div>
    </AnimatedBackground>
  );
}
