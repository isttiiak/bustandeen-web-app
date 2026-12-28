import { useEffect, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { HandRaisedIcon, TrashIcon } from '@heroicons/react/24/outline';
import ConfirmDialog from '../ConfirmDialog.js';
import LoadFailed from '../LoadFailed.js';
import { loadFailed } from '../../utils/loadFailed.js';
import {
  useDeleteNudge,
  useDismissNudges,
  useNudgeHistory,
  useSentNudges,
  type NudgeHistoryItem,
  type SentNudgeItem,
} from '../../hooks/useNudges.js';
import { formatLocaleDate, formatLocaleTime } from '../../utils/localeDate.js';
import { Avatar, OPTION_OFF, OPTION_ON, ROW, Sheet, SheetHeader, Spinner } from './friendsParts.js';

type Tab = 'received' | 'sent';
type Entry = { id: string; displayName: string; at: Date; message: string } & Pick<
  NudgeHistoryItem,
  'photoUrl' | 'avatarId'
>;

/** Where "delete all" lives: the Settings delete area (its Friends group). */
const NUDGE_DELETE_ALL_PATH = '/settings/erase#nudge-history';

const fromReceived = (n: NudgeHistoryItem): Entry => ({ ...n, at: new Date(n.nudgedAt) });
const fromSent = (n: SentNudgeItem): Entry => ({ ...n, at: new Date(n.nudgedAt) });

/**
 * The nudges I received and the ones I sent: read them again, or delete one
 * (it asks first). Deleting every nudge at once is in Settings, linked below.
 */
export function NudgeHistorySheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('received');
  const received = useNudgeHistory(tab === 'received');
  const sent = useSentNudges(tab === 'sent');
  const remove = useDeleteNudge();
  // Reading the received list is seeing them: the "remembered you" marks clear
  // (this also frees a nudge from a friend who has no card in the circle).
  const { mutate: dismissAll } = useDismissNudges();
  const hasUnseen = received.data?.some((n) => n.unseen) ?? false;
  useEffect(() => {
    if (tab === 'received' && hasUnseen) dismissAll(undefined);
  }, [tab, hasUnseen, dismissAll]);
  const [pending, setPending] = useState<{ id: string; kind: Tab } | null>(null);

  const active = tab === 'received' ? received : sent;
  const entries: Entry[] =
    (tab === 'received' ? received.data?.map(fromReceived) : sent.data?.map(fromSent)) ?? [];

  return (
    <Sheet onClose={onClose} labelledBy="friends-nudge-history-title">
      <SheetHeader
        id="friends-nudge-history-title"
        Icon={HandRaisedIcon}
        title={t('friends.nudge.historyTitle', 'Nudge history')}
        subtitle={t('friends.nudge.historySubtitle', 'Nudges you received and sent')}
        onClose={onClose}
      />

      <div className="flex gap-1.5" role="tablist">
        {(['received', 'sent'] as const).map((k) => (
          <button
            type="button"
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`px-3 py-1 min-h-[36px] rounded-full text-xs font-bold border transition-colors ${
              tab === k ? OPTION_ON : OPTION_OFF
            }`}
          >
            {k === 'received'
              ? t('friends.nudge.tabReceived', 'Received')
              : t('friends.nudge.tabSent', 'Sent')}
          </button>
        ))}
      </div>

      {active.isLoading ? (
        <div className="grid place-items-center py-8">
          <Spinner />
        </div>
      ) : loadFailed(active) ? (
        <LoadFailed plain message={t('friends.nudge.loadFailed')} queries={[active]} />
      ) : entries.length === 0 ? (
        <div className="text-center py-6 space-y-2">
          <HandRaisedIcon className="w-8 h-8 mx-auto text-white/50" aria-hidden="true" />
          <p className="text-white/75 text-sm">
            {tab === 'received'
              ? t('friends.nudge.historyEmpty', 'No nudges yet.')
              : t('friends.nudge.historyEmptySent', 'You have not sent any nudges yet.')}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {entries.map((n) => (
            <li key={n.id} className={`${ROW} flex items-start gap-3`}>
              <Avatar name={n.displayName} photoUrl={n.photoUrl} avatarId={n.avatarId} />
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-sm truncate">
                  {tab === 'sent'
                    ? t('friends.nudge.sentTo', 'To {{name}}', { name: n.displayName })
                    : n.displayName}
                </p>
                <p className="text-white/70 text-[11px]">
                  {formatLocaleDate(n.at, { day: 'numeric', month: 'short', year: 'numeric' })}
                  {' · '}
                  {formatLocaleTime(n.at, { hour: 'numeric', minute: '2-digit' })}
                </p>
                {n.message && (
                  <p className="mt-1.5 text-white/85 text-sm italic border-l-2 border-brand-emerald/50 pl-3 break-words">
                    {n.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPending({ id: n.id, kind: tab })}
                disabled={remove.isPending}
                aria-label={
                  tab === 'sent'
                    ? t('friends.nudge.deleteOneSent', 'Delete this nudge to {{name}}', {
                        name: n.displayName,
                      })
                    : t('friends.nudge.deleteOne', 'Delete this nudge from {{name}}', {
                        name: n.displayName,
                      })
                }
                className="shrink-0 w-11 h-11 grid place-items-center rounded-control text-white/70 hover:text-red-300 hover:bg-brand-surface transition-colors disabled:opacity-50"
              >
                <TrashIcon className="w-5 h-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Deleting everything is a Settings action: a small, dim way there */}
      <p className="text-center text-[11px] text-white/60">
        <Trans
          i18nKey="friends.nudge.deleteAllInSettings"
          defaults="To delete all of your nudge history, go to <1>Settings</1>."
          components={{
            1: (
              <Link
                to={NUDGE_DELETE_ALL_PATH}
                className="underline underline-offset-2 text-white/75 hover:text-white"
              />
            ),
          }}
        />
      </p>

      <ConfirmDialog
        open={pending !== null}
        title={t('friends.nudge.deleteOneTitle', 'Delete this nudge?')}
        message={t(
          'friends.nudge.deleteOneBody',
          'It will be removed from your history only. This cannot be undone.'
        )}
        confirmLabel={t('friends.nudge.deleteOneYes', 'Yes, delete')}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) remove.mutate(pending);
          setPending(null);
        }}
      />
    </Sheet>
  );
}
