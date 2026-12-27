import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useQuranSummary, useUpdateQuranProfile } from '../../hooks/useQuran.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import { BTN_PRIMARY } from '../bustanStyles.js';

const GOAL_PRESETS = [1, 3, 5, 10, 20];

/** The daily Quran goal, with its own save button. 0 = no goal. */
export function DailyGoalSettings({ open }: { open: boolean }) {
  const { t } = useTranslation();
  const { data: summary } = useQuranSummary();
  const updateProfile = useUpdateQuranProfile();
  const savedGoal = summary?.profile.dailyGoalAyat ?? 0;
  const [goal, setGoal] = useState<number>(savedGoal);

  // Keep the field in sync when the drawer (re)opens with fresh data
  useEffect(() => {
    if (open) setGoal(savedGoal);
  }, [open, savedGoal]);

  const goalDirty = goal !== savedGoal;

  // Dedicated goal save (its own button — Istiak's spec). 0 = no goal.
  const saveGoal = () => {
    const g = Math.min(6236, Math.max(0, Math.round(goal) || 0));
    setGoal(g);
    if (g === savedGoal) {
      toast(t('quranSettings.toast.goalUnchanged', 'Goal unchanged'), { id: 'quran-goal' });
      return;
    }
    updateProfile.mutate(
      { dailyGoalAyat: g },
      {
        onSuccess: () =>
          toast.success(
            g > 1
              ? t('quranSettings.toast.goalSetPlural', {
                  count: formatLocaleNumber(g),
                  defaultValue: 'Daily goal set: {{count}} āyahs',
                })
              : g === 1
                ? t('quranSettings.toast.goalSet', {
                    count: formatLocaleNumber(g),
                    defaultValue: 'Daily goal set: {{count}} āyah',
                  })
                : t('quranSettings.toast.goalRemoved', 'Goal removed. Read freely.'),
            { id: 'quran-goal' }
          ),
        onError: () =>
          toast.error(
            t('quranSettings.toast.goalSaveFail', 'Could not save the goal. Please try again.'),
            { id: 'quran-goal' }
          ),
      }
    );
  };

  return (
    <div className="rounded-card border border-brand-border bg-brand-surface/50 shadow-elev-1 p-4">
      <p className="text-white font-black text-sm">
        {t('quranSettings.goalTitle', 'Daily Quran goal')}
      </p>
      <p className="text-white/70 text-[11px] mt-0.5 leading-relaxed">
        {t(
          'quranSettings.goalDesc',
          'Completely optional: set one only if a daily target helps you. Start small: even 1 āyah a day keeps the habit alive. Reading anywhere counts.'
        )}
      </p>
      <div className="flex flex-wrap gap-1.5 mt-3">
        <button
          onClick={() => setGoal(0)}
          className={`px-3 py-1.5 rounded-control text-xs font-bold border transition-colors ${
            goal === 0
              ? 'bg-brand-emerald/10 text-white border-brand-emerald'
              : 'bg-brand-deep border-brand-border text-white/80 hover:border-brand-emerald/40'
          }`}
        >
          {t('quranSettings.noGoal', 'No goal')}
        </button>
        {GOAL_PRESETS.map((p) => (
          <button
            key={p}
            onClick={() => setGoal(p)}
            className={`px-3 py-1.5 rounded-control text-xs font-bold border transition-colors ${
              goal === p
                ? 'bg-brand-emerald-dim text-on-color border-brand-emerald-dim'
                : 'bg-brand-deep border-brand-border text-white/80 hover:border-brand-emerald/40'
            }`}
          >
            {t(p > 1 ? 'quranSettings.goalMany' : 'quranSettings.goalOne', {
              n: formatLocaleNumber(p),
            })}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-3">
        <label className="text-white/70 text-[11px] font-bold shrink-0" htmlFor="q-goal">
          {t('quranSettings.custom', 'Custom')}
        </label>
        <input
          id="q-goal"
          type="number"
          min={0}
          max={6236}
          value={goal}
          onChange={(e) => setGoal(Number(e.target.value))}
          className="input input-bordered input-sm flex-1 bg-shade/30 border-brand-border text-white rounded-control"
        />
        <span className="text-white/70 text-[11px]">{t('quranSettings.perDay', '/ day')}</span>
      </div>
      <button
        className={`${BTN_PRIMARY} w-full mt-3`}
        onClick={saveGoal}
        disabled={!goalDirty || updateProfile.isPending}
      >
        {updateProfile.isPending ? (
          <span className="loading loading-spinner loading-xs" />
        ) : goalDirty ? (
          t('quranSettings.saveGoal', 'Save goal')
        ) : (
          t('quranSettings.goalSaved', 'Goal saved')
        )}
      </button>
    </div>
  );
}
