import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import {
  ArrowDownTrayIcon,
  CalendarDaysIcon,
  DocumentTextIcon,
  HeartIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { FlowerIcon } from '../icons/IslamicIcons.js';
import { CARD, SECTION_TITLE } from '../bustanStyles.js';
import { useFetchCycleHistory, type CycleSummary } from '../../hooks/useCycle.js';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import { buildCycleCsv } from '../../utils/cycleReport.js';
import { downloadBlob } from '../../utils/pdfFile.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import { daysBetween } from '../../utils/cycleStats.js';
import type { CycleEditTarget } from '../CycleEditModal.js';
import { FOOT, fmtFull } from './cycleAnalyticsParts.js';

const CycleReportDialog = lazy(() => import('./CycleReportDialog.js'));

const EXPORT_BTN =
  'inline-flex items-center gap-1.5 min-h-[44px] rounded-control px-3 text-sm font-bold border border-brand-border bg-brand-surface/50 text-white/85 hover:border-brand-info/50 transition-colors disabled:opacity-50';

/** Full history: every logged cycle, edit and delete, "log a past period", the PDF report and the CSV export. */
export function CycleHistoryCard({
  summary,
  today,
  setPastStart,
  setPastEnd,
  setPastType,
  setPastOpen,
  setEditTarget,
  setPendingDelete,
}: {
  summary: CycleSummary | undefined;
  today: string;
  setPastStart: (date: string) => void;
  setPastEnd: (date: string) => void;
  setPastType: (type: 'hayd' | 'nifas') => void;
  setPastOpen: (open: boolean) => void;
  setEditTarget: (target: CycleEditTarget | null) => void;
  setPendingDelete: (target: { id: string; label: string } | null) => void;
}) {
  const { t } = useTranslation();

  const discreet = useDiscreet();
  const fetchHistory = useFetchCycleHistory();
  const [reportOpen, setReportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const csv = buildCycleCsv(await fetchHistory(today), today);
      const name = discreet ? 'wellness-export' : 'rayhanah-cycle-export';
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${name}-${today}.csv`);
    } catch {
      toast.error(t('cycleReport.loadFailed', 'Your history could not be loaded.'), {
        id: 'cycle-csv',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className={`${CARD} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className={SECTION_TITLE}>
          <CalendarDaysIcon className="w-5 h-5 text-brand-pink" />
          {t('cycleAnalytics.fullHistoryTitle', 'Full history')}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {(summary?.logs ?? []).length > 0 && (
            <>
              <button className={EXPORT_BTN} onClick={() => setReportOpen(true)}>
                <DocumentTextIcon className="w-4 h-4" aria-hidden="true" />
                {t('cycleReport.dialogTitle', 'PDF report')}
              </button>
              <button className={EXPORT_BTN} disabled={exporting} onClick={() => void exportCsv()}>
                <ArrowDownTrayIcon className="w-4 h-4" aria-hidden="true" />
                {t('cycleAnalytics.exportCsv', 'Export CSV')}
              </button>
            </>
          )}
          <button
            className="inline-flex items-center gap-1.5 min-h-[44px] rounded-control px-3 text-sm font-bold border border-brand-pink/50 bg-brand-pink/10 text-brand-pink hover:bg-brand-pink/20 transition-colors"
            onClick={() => {
              setPastStart('');
              setPastEnd('');
              setPastType('hayd');
              setPastOpen(true);
            }}
          >
            <PlusIcon className="w-4 h-4" aria-hidden="true" />
            {t('cycleAnalytics.logPastPeriod', 'Log a past period')}
          </button>
        </div>
      </div>
      {(summary?.logs ?? []).length === 0 ? (
        <p className="text-white/70 text-xs">
          {t(
            'cycleAnalytics.nothingYetHistory',
            'Nothing yet. Add your last few periods and predictions wake up immediately.'
          )}
        </p>
      ) : (
        <div className="space-y-1.5">
          {(summary?.logs ?? []).map((l) => (
            <div
              key={l._id}
              className="flex items-center gap-3 rounded-control border border-brand-border bg-brand-surface/50 px-3 py-2 text-xs"
            >
              {l.type === 'nifas' ? (
                <HeartIcon className="w-4 h-4 shrink-0 text-brand-warm" aria-hidden="true" />
              ) : (
                <FlowerIcon className="w-4 h-4 shrink-0 text-brand-pink" aria-hidden="true" />
              )}
              <span className="text-white/85 flex-1">
                {fmtFull(l.startDate)} –{' '}
                {l.endDate ? fmtFull(l.endDate) : t('cycleAnalytics.ongoing', 'ongoing')}
                {l.endDate && (
                  <span className="text-white/70">
                    {' '}
                    · {formatLocaleNumber(daysBetween(l.startDate, l.endDate) + 1)}d
                  </span>
                )}
              </span>
              <button
                aria-label={t('rayhanah.editEntry', 'Edit entry')}
                className="p-1 text-white/70 hover:text-brand-pink"
                onClick={() =>
                  setEditTarget({
                    _id: l._id,
                    startDate: l.startDate,
                    endDate: l.endDate,
                    startMark: l.startMark ?? null,
                    endMark: l.endMark ?? null,
                    lastExcusedDay: l.lastExcusedDay ?? null,
                  })
                }
              >
                <PencilSquareIcon className="w-4 h-4" />
              </button>
              <button
                aria-label={t('cycleAnalytics.deleteEntry', 'Delete entry')}
                className="p-1 text-white/70 hover:text-red-300"
                onClick={() =>
                  setPendingDelete({
                    id: l._id,
                    label: `${fmtFull(l.startDate)} – ${l.endDate ? fmtFull(l.endDate) : t('cycleAnalytics.ongoing', 'ongoing')}`,
                  })
                }
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      <p className={FOOT}>
        {t(
          'cycleAnalytics.historyDisclaimer',
          'Estimates only. They help you prepare; they never define you. If bleeding patterns worry you, speak to a doctor; for the fiqh of unusual bleeding see the istiḥāḍa note on the Cycle page.'
        )}
      </p>
      {reportOpen && (
        <Suspense fallback={null}>
          <CycleReportDialog
            today={today}
            pregnant={!!summary?.pregnancy?.active}
            onClose={() => setReportOpen(false)}
          />
        </Suspense>
      )}
    </section>
  );
}
