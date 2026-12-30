import { m as motion } from 'framer-motion';
import { CheckIcon, HandRaisedIcon } from '@heroicons/react/24/outline';
import type { FastingVow } from '../../hooks/useFasting.js';
import { CARD } from '../bustanStyles.js';
import { fractionText } from './fastingParts.js';

/** Vow progress bars (only when vows exist). */
export default function FastingVowBars({ vows }: { vows: FastingVow[] }) {
  if (vows.length === 0) return null;
  return (
    <div className={`${CARD} p-4 space-y-3`}>
      {vows.map((v) => {
        const done = v.completed >= v.targetDays;
        return (
          <div key={v.id}>
            <div className="flex justify-between items-center text-xs mb-1.5">
              <span className="text-white/80 font-semibold truncate inline-flex items-center gap-1.5">
                <HandRaisedIcon className="w-3.5 h-3.5 text-brand-info" aria-hidden="true" />
                {v.title}
              </span>
              <span
                className={`inline-flex items-center gap-1 tabular-nums ${done ? 'text-brand-emerald font-bold' : 'text-white/70'}`}
              >
                {fractionText(v.completed, v.targetDays)}
                {done && <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />}
              </span>
            </div>
            <div className="w-full bg-track rounded-full h-1.5 overflow-hidden">
              <motion.div
                animate={{ width: `${Math.min(100, (v.completed / v.targetDays) * 100)}%` }}
                transition={{ duration: 0.6 }}
                className="h-full bg-brand-gold rounded-full"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
