import { useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useDangerAction } from '../../hooks/useDangerZone.js';
import { useFastsToMakeUp } from '../../hooks/useFastsToMakeUp.js';
import { salatToday } from '../../utils/salatDay.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import { LeafIcon } from '../icons/IslamicIcons.js';
import { DANGER_GROUPS, type DangerRow } from './dangerGroups.js';

/** The danger zone: the rows to show, the confirm step, and the executor. */
export function useDangerRows() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const discreet = useDiscreet();
  // Rayhanah is a sisters-only feature — its delete group must not appear for
  // anyone else (a brother seeing a 🌸 cycle-data row was a bug).
  const dangerGroups = DANGER_GROUPS.filter((g) => g.id !== 'cycle' || user?.gender === 'female')
    .map((g) => ({
      ...g,
      title: t(`settings.erase.group.${g.id}`, { defaultValue: g.title }),
      rows: g.rows.map((r) => ({
        ...r,
        label: t(`settings.erase.${r.id}.label`, { defaultValue: r.label }),
        detail: t(`settings.erase.${r.id}.detail`, { defaultValue: r.detail }),
        ...(r.warning
          ? { warning: t(`settings.erase.${r.id}.warning`, { defaultValue: r.warning }) }
          : {}),
      })),
    }))
    .map((g) =>
      // Discreet mode: neither the name nor the flower, here or in the message afterwards.
      g.id === 'cycle' && discreet
        ? {
            ...g,
            Icon: LeafIcon,
            tone: 'text-brand-emerald',
            title: t('nav.wellness'),
            rows: g.rows.map((r) => ({ ...r, label: t('settings.main.eraseWellness') })),
          }
        : g
    );
  /** The visible word on a row's button; its accessible name starts with it. */
  const dangerActionText = (row: DangerRow): string =>
    row.method === 'delete'
      ? t('common.delete')
      : row.id === 'quran-khatam'
        ? t('common.reset')
        : t('common.remove');
  const dangerAction = useDangerAction();
  // The fasts her periods took are worked out from them, so how many are left goes along as a
  // number. Only this device knows it (her Hijri dates).
  const fasts = useFastsToMakeUp({ ownPage: true, enabled: user?.gender === 'female' });
  const queryClient = useQueryClient();
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  // ── Danger-zone executor (full + partial actions, double confirm) ──────────
  const runDanger = async (row: DangerRow) => {
    setDeleting(row.id);
    try {
      if (row.id === 'cycle-all') {
        // Without her days the number is not known: nothing is deleted then.
        if (!fasts.known) throw new Error('fasts to make up not loaded');
        await dangerAction.mutateAsync({
          ...row,
          endpoint: `${row.endpoint}?today=${salatToday()}`,
          ...(fasts.dates.length ? { body: { fastsLeft: fasts.left } } : {}),
        });
      } else await dangerAction.mutateAsync(row);
      await queryClient.invalidateQueries();
      toast.success(
        t('settings.toast.dangerDone', { label: row.label, defaultValue: '{{label}}: done.' })
      );
    } catch {
      toast.error(
        t('settings.toast.dangerFail', {
          label: row.label,
          defaultValue: 'Could not complete "{{label}}". Please try again.',
        })
      );
    } finally {
      setDeleting(null);
      setConfirmTarget(null);
    }
  };

  return { dangerGroups, dangerActionText, confirmTarget, setConfirmTarget, deleting, runDanger };
}
