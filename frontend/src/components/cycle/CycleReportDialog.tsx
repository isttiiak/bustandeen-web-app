import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { m as motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ArrowDownTrayIcon,
  ArrowLeftIcon,
  DocumentTextIcon,
  EyeIcon,
  LockClosedIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useBodyStats, useCycleHistory } from '../../hooks/useCycle.js';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import { useEscapeKey } from '../../hooks/useEscapeKey.js';
import { useUserProfile } from '../../hooks/useUserProfile.js';
import { useUiStore } from '../../store/useUiStore.js';
import { buildCycleReport, reportItemsWithData, type ReportItem } from '../../utils/cycleReport.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import { buildPdf, downloadBlob } from '../../utils/pdfFile.js';
import { BTN_PRIMARY, BTN_SECONDARY, DIALOG } from '../bustanStyles.js';
import Switch from '../Switch.js';
import { A4 } from './cycleReportParts.js';
import { renderCycleReport, type RenderedReport } from './cycleReportRender.js';
import { CHIP, CHIP_IDLE, CHIP_PINK } from './rayhanahShared.js';

type RangeChoice = 'all' | 7 | 15 | 'custom';

const GROUP_TITLE = 'text-brand-pink text-sm font-bold mb-1';

/** The report for her doctor: what to include, how many cycles, a preview, then the PDF.
 * All of it is made on this device. */
export default function CycleReportDialog({
  today,
  pregnant,
  onClose,
}: {
  today: string;
  pregnant: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const hideBmi = useUiStore((s) => s.hideBmi);
  const discreet = useDiscreet();
  const { data: history, isError, refetch } = useCycleHistory(today);
  const { data: body } = useBodyStats();
  const { data: user } = useUserProfile();

  const [range, setRange] = useState<RangeChoice>('all');
  const [custom, setCustom] = useState('3');
  // Her name is the one thing that says whose report it is, so she adds it herself.
  const [off, setOff] = useState<ReadonlySet<ReportItem>>(
    () => new Set<ReportItem>(['name', ...(hideBmi ? (['bmi'] as const) : [])])
  );
  const [drawn, setDrawn] = useState<RenderedReport | null>(null);
  const [drawing, setDrawing] = useState(false);
  useEscapeKey(() => (drawn ? setDrawn(null) : onClose()));

  const total = history?.logs.filter((l) => l.type === 'hayd').length ?? 0;
  const customCount = /^\d{1,3}$/.test(custom) ? Number(custom) : 0;
  const customOk = range !== 'custom' || customCount >= 1;
  const count = range === 'all' ? null : range === 'custom' ? Math.max(1, customCount) : range;

  const report = useMemo(
    () =>
      history &&
      buildCycleReport(
        history,
        count,
        {
          name: user?.displayName,
          birthDate: user?.birthDate,
          heightCm: body?.heightCm,
          weightKg: body?.weightKg,
          pregnant,
        },
        today
      ),
    [history, count, user, body, pregnant, today]
  );
  const has = report && reportItemsWithData(report);
  const on = (item: ReportItem) => !!has?.[item] && !off.has(item);

  const groups: Array<{
    title: string;
    items: Array<{ id: ReportItem; label: string; missing?: string }>;
  }> = [
    {
      title: t('cycleReport.groupAbout', 'About you'),
      items: [
        {
          id: 'name',
          label: t('cycleReport.name', 'Name'),
          missing: t('cycleReport.missingName', 'Add your name in your profile'),
        },
        {
          id: 'age',
          label: t('cycleReport.age', 'Age'),
          missing: t('cycleReport.missingAge', 'Add your birth date in your profile'),
        },
        {
          id: 'body',
          label: t('rayhanah.bodyStatsSection', 'Height and weight'),
          missing: discreet
            ? t('cycleReport.missingBodyWellness', 'Add them in Wellness settings')
            : t('cycleReport.missingBody', 'Add them in Rayhanah settings'),
        },
        {
          id: 'bmi',
          label: t('rayhanah.bmi', 'BMI'),
          missing: t('cycleReport.missingBmi', 'Needs your height and weight'),
        },
        ...(pregnant
          ? [{ id: 'pregnancy' as const, label: t('cycleReport.pregnancy', 'Pregnancy') }]
          : []),
      ],
    },
    {
      title: t('cycleReport.groupFigures', 'Figures'),
      items: [
        { id: 'tracked', label: t('cycleReport.itemTracked', 'Total cycles tracked') },
        {
          id: 'avgCycle',
          label: t('cycleReport.avgCycle', 'Average cycle'),
          missing: t('cycleReport.missingTwo', 'Needs at least 2 cycles'),
        },
        {
          id: 'avgPeriod',
          label: t('cycleReport.avgPeriod', 'Average period'),
          missing: t('cycleReport.missingEnded', 'Needs a period that has ended'),
        },
        {
          id: 'range',
          label: t('cycleReport.range', 'Shortest and longest cycle'),
          missing: t('cycleReport.missingTwo', 'Needs at least 2 cycles'),
        },
        {
          id: 'regularity',
          label: t('cycleReport.itemRegularity', 'Regularity'),
          missing: t('cycleReport.missingThree', 'Needs at least 3 cycles'),
        },
        {
          id: 'next',
          label: t('cycleReport.next', 'Next period expected'),
          missing: pregnant
            ? t('cycleReport.missingNext', 'No estimate during pregnancy')
            : t('cycleReport.missingTwo', 'Needs at least 2 cycles'),
        },
      ],
    },
    {
      title: t('cycleReport.groupDetails', 'Charts and details'),
      items: [
        { id: 'chart', label: t('cycleReport.itemChart', 'Cycle and period length chart') },
        { id: 'days', label: t('cycleReport.daysTitle', 'Days of each period, by flow') },
        { id: 'table', label: t('cycleReport.tableTitle', 'Cycle history') },
        { id: 'symptoms', label: t('cycleReport.itemSymptoms', 'Symptoms') },
        { id: 'moods', label: t('cycleReport.itemMoods', 'Mood') },
        { id: 'notes', label: t('cycleReport.notesTitle', 'Daily notes') },
      ],
    },
  ];
  const all = groups.flatMap((g) => g.items.map((i) => i.id));
  const chosen = all.filter(on).length;
  const everything = !!has && all.every((id) => !has[id] || !off.has(id));

  const preview = async () => {
    if (!report) return;
    setDrawing(true);
    try {
      const shown = Object.fromEntries(all.map((id) => [id, on(id)])) as Record<
        ReportItem,
        boolean
      >;
      setDrawn(await renderCycleReport(report, shown, t));
    } catch {
      toast.error(t('cycleReport.failed', 'Could not make the report. Please try again.'), {
        id: 'cycle-report',
      });
    } finally {
      setDrawing(false);
    }
  };

  const download = () => {
    if (!drawn) return;
    // The name of a file shows in the Downloads list, so discreet mode keeps it neutral.
    const name = discreet ? 'wellness-report' : 'rayhanah-cycle-report';
    downloadBlob(buildPdf(drawn.pages, A4), `${name}-${today}.pdf`);
  };

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[65] bg-black/70 backdrop-blur-sm grid place-items-center p-3 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.97, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        className={`${DIALOG} w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden`}
        role="dialog"
        aria-modal="true"
        aria-label={t('cycleReport.dialogTitle', 'PDF report')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-5 pt-4 pb-3 border-b border-brand-border">
          <DocumentTextIcon className="w-6 h-6 text-brand-pink shrink-0" aria-hidden="true" />
          <h2 className="flex-1 font-display text-white font-bold text-xl">
            {drawn
              ? t('cycleReport.previewTitle', 'Preview')
              : t('cycleReport.dialogTitle', 'PDF report')}
          </h2>
          <button
            onClick={onClose}
            aria-label={t('common.close', 'Close')}
            className="w-11 h-11 -mr-2 grid place-items-center rounded-control text-white/70 hover:text-white hover:bg-brand-surface"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {drawn ? (
          <>
            <ReportPreview images={drawn.images} />
            <div className="flex gap-3 px-5 py-4 border-t border-brand-border">
              <button className={`${BTN_SECONDARY} flex-1`} onClick={() => setDrawn(null)}>
                <ArrowLeftIcon className="w-4 h-4" aria-hidden="true" />
                {t('cycleReport.change', 'Change')}
              </button>
              <button className={`${BTN_PRIMARY} flex-1`} onClick={download}>
                <ArrowDownTrayIcon className="w-4 h-4" aria-hidden="true" />
                {t('cycleReport.download', 'Download PDF')}
              </button>
            </div>
          </>
        ) : isError ? (
          <div className="p-8 text-center space-y-4">
            <p className="text-white/80 text-sm">
              {t('cycleReport.loadFailed', 'Your history could not be loaded.')}
            </p>
            <button className={BTN_SECONDARY} onClick={() => void refetch()}>
              {t('cycleReport.tryAgain', 'Try again')}
            </button>
          </div>
        ) : !has ? (
          <div className="p-12 grid place-items-center">
            <span className="loading loading-spinner loading-lg text-brand-pink" />
          </div>
        ) : (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-6">
              <section>
                <h3 className={GROUP_TITLE}>{t('cycleReport.rangeTitle', 'How many cycles?')}</h3>
                <p className="text-white/75 text-[13px] mb-3">
                  {t('cycleReport.rangeHint', {
                    defaultValue: 'You have {{n}} in your history. The latest ones are used.',
                    n: formatLocaleNumber(total),
                  })}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['all', 7, 15, 'custom'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={range === c}
                      className={`flex-auto justify-center min-h-[44px] ${CHIP} text-sm ${range === c ? CHIP_PINK : CHIP_IDLE}`}
                      onClick={() => setRange(c)}
                    >
                      {c === 'all'
                        ? t('cycleReport.rangeAll', 'Full history')
                        : c === 'custom'
                          ? t('cycleReport.rangeCustom', 'Custom')
                          : t('cycleReport.rangeLast', {
                              defaultValue: 'Last {{n}}',
                              n: formatLocaleNumber(c),
                            })}
                    </button>
                  ))}
                </div>
                {range === 'custom' && (
                  <label className="mt-3 flex items-center gap-3 text-white text-sm font-semibold">
                    {t('cycleReport.customLabel', 'Number of latest cycles')}
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={999}
                      value={custom}
                      onChange={(e) => setCustom(e.target.value)}
                      className="input w-24 text-base rounded-control bg-brand-surface/50 border-brand-border text-white"
                    />
                  </label>
                )}
              </section>

              <section>
                <div className="flex items-center justify-between gap-3">
                  <h3 className={GROUP_TITLE}>
                    {t('cycleReport.includeTitle', 'What should it include?')}
                  </h3>
                  <button
                    type="button"
                    className="min-h-[44px] px-2 text-sm font-bold text-brand-emerald hover:underline"
                    onClick={() => setOff(new Set(everything ? all : []))}
                  >
                    {everything
                      ? t('cycleReport.none', 'Turn all off')
                      : t('cycleReport.all', 'Turn all on')}
                  </button>
                </div>
                <div className="space-y-4">
                  {groups.map((g) => (
                    <fieldset key={g.title}>
                      <legend className="text-white/75 text-[13px] font-semibold mb-1.5">
                        {g.title}
                      </legend>
                      <div className="rounded-control border border-brand-border bg-brand-surface/50 divide-y divide-brand-border">
                        {g.items.map((it) => (
                          <label
                            key={it.id}
                            className={`flex items-center justify-between gap-3 min-h-[48px] px-4 py-2 ${has[it.id] ? 'cursor-pointer' : ''}`}
                          >
                            <span className="min-w-0">
                              <span
                                className={`block text-sm font-semibold ${has[it.id] ? 'text-white' : 'text-white/70'}`}
                              >
                                {it.label}
                              </span>
                              {!has[it.id] && (
                                <span className="block text-white/70 text-[13px]">
                                  {it.missing ??
                                    t('cycleReport.missingNone', 'Nothing logged in this range')}
                                </span>
                              )}
                            </span>
                            <Switch
                              size="sm"
                              tone="pink"
                              checked={on(it.id)}
                              disabled={!has[it.id]}
                              aria-label={it.label}
                              onChange={(e) => {
                                const next = new Set(off);
                                if (e.target.checked) next.delete(it.id);
                                else next.add(it.id);
                                setOff(next);
                              }}
                            />
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </div>
              </section>

              <p className="flex items-start gap-2 text-white/75 text-[13px] leading-relaxed">
                <LockClosedIcon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                {t(
                  'cycleReport.privacy',
                  'The PDF is made on this device and is not sent anywhere. Once downloaded, anyone who can open your files can read it.'
                )}
              </p>
            </div>
            <div className="px-5 py-4 border-t border-brand-border">
              <button
                className={`${BTN_PRIMARY} w-full`}
                disabled={drawing || chosen === 0 || !customOk}
                onClick={() => void preview()}
              >
                {drawing ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : (
                  <>
                    <EyeIcon className="w-4 h-4" aria-hidden="true" />
                    {t('cycleReport.preview', 'Preview')}
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>,
    document.body
  );
}

/** The very pages the PDF will hold. */
function ReportPreview({ images }: { images: Blob[] }) {
  const { t } = useTranslation();
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const made = images.map((b) => URL.createObjectURL(b));
    setUrls(made);
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, [images]);
  return (
    <div
      className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-shade/30 p-4 space-y-4"
      role="group"
      aria-label={t('cycleReport.previewTitle', 'Preview')}
    >
      {urls.map((u, i) => (
        <img
          key={u}
          src={u}
          width={A4.w}
          height={A4.h}
          className="w-full h-auto rounded-sm shadow-elev-2"
          alt={t('cycleReport.pageAlt', {
            defaultValue: 'Page {{n}} of {{total}}',
            n: formatLocaleNumber(i + 1),
            total: formatLocaleNumber(urls.length),
          })}
        />
      ))}
    </div>
  );
}
