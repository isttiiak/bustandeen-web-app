import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { m as motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { PencilSquareIcon } from '@heroicons/react/24/outline';
import {
  useCycleSummary,
  useEditCycleLog,
  type EndMark,
  type StartMark,
} from '../hooks/useCycle.js';
import CycleMomentQuestions, { isMarkComplete } from './cycle/CycleMomentQuestions.js';
import { BTN_PRIMARY, BTN_SECONDARY } from './bustanStyles.js';

export interface CycleEditTarget {
  _id: string;
  startDate: string;
  endDate: string | null;
  startMark?: StartMark | null;
  endMark?: EndMark | null;
  lastExcusedDay?: string | null | undefined;
}

interface Props {
  target: CycleEditTarget | null;
  today: string;
  onClose: () => void;
}

/** Adjust a logged cycle's dates, or clear the end date to reopen it. Used from
 * the cycle history on the Rayhanah Analytics page. */
export default function CycleEditModal({ target, today, onClose }: Props) {
  const { t } = useTranslation();
  const editCycle = useEditCycleLog();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [startMark, setStartMark] = useState<StartMark | null>(null);
  const [endMark, setEndMark] = useState<EndMark | null>(null);
  const school = useCycleSummary().data?.madhab ?? 'majority';

  // The answers belong to their day: a new day needs new ones, or the whole day would count as
  // excused and prayers she owes would be hidden. A day saved without an answer can get one.
  const startMoved = !!target && start !== target.startDate;
  const endMoved = !!target && end !== '' && end !== target.endDate;
  // An end after the last excused day she chose decides no prayer: nothing to ask about it.
  const endDecides = !target?.lastExcusedDay || end <= target.lastExcusedDay;
  const askEnd = endDecides && (endMoved || (end !== '' && !!target && !target.endMark));
  const answered =
    (!startMoved || isMarkComplete('start', school, startMark)) &&
    (!askEnd || (!endMoved && !endMark) || isMarkComplete('end', school, endMark));

  useEffect(() => {
    if (target) {
      setStart(target.startDate);
      setEnd(target.endDate ?? '');
      setStartMark(null);
      setEndMark(null);
    }
  }, [target]);

  // Portaled: AnimatedBackground wraps pages in `relative z-10`, which kept
  // this under the sticky navbar (its close button was hidden).
  return createPortal(
    <AnimatePresence>
      {target && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm grid place-items-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ scale: 0.95, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 10 }}
            className="w-full max-w-sm rounded-card bg-brand-deep border border-brand-pink/40 shadow-elev-3 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            role="dialog"
            aria-label={t('rayhanah.editCycleAriaLabel', 'Edit cycle')}
          >
            <div>
              <h3 className="font-display text-white font-bold text-xl flex items-center gap-2">
                <PencilSquareIcon className="w-5 h-5 text-brand-pink" />
                {t('rayhanah.editThisCycle', 'Edit this cycle')}
              </h3>
              <p className="text-white/75 text-xs mt-1 leading-relaxed">
                {t(
                  'rayhanah.editCycleDesc',
                  "Adjust the dates, or clear the end date if it hasn't truly finished. Your daily notes belong to their days and are never lost."
                )}
              </p>
            </div>
            <div className="space-y-2.5">
              <div>
                <label className="text-white/75 text-xs font-bold" htmlFor="edit-cycle-start">
                  {t('rayhanah.startDate', 'Start date')}
                </label>
                <input
                  id="edit-cycle-start"
                  type="date"
                  value={start}
                  max={today}
                  onChange={(e) => setStart(e.target.value)}
                  className="input input-sm w-full mt-1 rounded-control bg-brand-surface/50 border-brand-border text-white"
                />
              </div>
              {startMoved && (
                <CycleMomentQuestions
                  mode="start"
                  school={school}
                  value={startMark}
                  onChange={(m) => setStartMark(m as StartMark)}
                />
              )}
              <div>
                <label className="text-white/75 text-xs font-bold" htmlFor="edit-cycle-end">
                  {t('rayhanah.endDate', 'End date')}
                </label>
                <input
                  id="edit-cycle-end"
                  type="date"
                  value={end}
                  min={start}
                  max={today}
                  onChange={(e) => setEnd(e.target.value)}
                  className="input input-sm w-full mt-1 rounded-control bg-brand-surface/50 border-brand-border text-white"
                />
                {target.endDate && (
                  <button
                    className="mt-1.5 text-brand-pink text-[11px] underline underline-offset-2"
                    onClick={() => setEnd('')}
                  >
                    {t('rayhanah.clearEndDate', 'Clear the end date, this cycle is still ongoing')}
                  </button>
                )}
                {end === '' && (
                  <p className="text-brand-pink text-[11px] mt-1">
                    {t(
                      'rayhanah.savingReopensCycle',
                      'Saving without an end date reopens the cycle.'
                    )}
                  </p>
                )}
              </div>
              {askEnd && (
                <CycleMomentQuestions
                  mode="end"
                  school={school}
                  value={endMark}
                  onChange={(m) => setEndMark(m as EndMark)}
                />
              )}
            </div>
            <div className="flex gap-2">
              <button className={`${BTN_SECONDARY} flex-1`} onClick={onClose}>
                {t('rayhanah.cancel', 'Cancel')}
              </button>
              <button
                className={`${BTN_PRIMARY} flex-1`}
                disabled={editCycle.isPending || !start || !answered}
                onClick={() =>
                  editCycle.mutate(
                    {
                      logId: target._id,
                      startDate: start,
                      endDate: end === '' ? null : end,
                      ...(startMoved && startMark ? { startMark } : {}),
                      ...(askEnd && endMark ? { endMark } : {}),
                    },
                    {
                      onSuccess: () => {
                        toast.success(
                          end === ''
                            ? t('rayhanah.cycleReopenedShort', 'Cycle reopened')
                            : t('rayhanah.cycleUpdated', 'Cycle updated'),
                          { id: 'cycle-edit' }
                        );
                        onClose();
                      },
                    }
                  )
                }
              >
                {editCycle.isPending ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : (
                  t('rayhanah.save', 'Save')
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
