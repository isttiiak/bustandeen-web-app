import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import AnimatedBackground from '../components/AnimatedBackground.js';
import BackButton from '../components/BackButton.js';
import ConfirmDialog from '../components/ConfirmDialog.js';
import Seo from '../components/Seo.js';
import {
  BTN_PRIMARY,
  BTN_ROW,
  BTN_ROW_DANGER,
  BTN_SECONDARY,
  CARD,
} from '../components/bustanStyles.js';
import { DuaHandsIcon } from '../components/icons/IslamicIcons.js';
import { useDownloadMyReceipt, useMySadaqah, useRemoveMySadaqah } from '../hooks/useSadaqah.js';
import type { DonationStatus, OwnDonation } from '../types/api.js';
import { formatDayLabel, formatLocaleNumber } from '../utils/localeDate.js';

const STATUS_STYLE: Record<DonationStatus, string> = {
  pending: 'text-brand-gold border-brand-gold/30 bg-brand-gold/10',
  verified: 'text-brand-emerald border-brand-emerald/30 bg-brand-emerald/10',
  rejected: 'text-red-400 border-red-400/30 bg-red-400/10',
};

/** A signed-in donor's own record: only the donations they chose to keep. */
export default function SadaqahHistory() {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useMySadaqah();
  const receipt = useDownloadMyReceipt();
  const remove = useRemoveMySadaqah();
  const [removing, setRemoving] = useState<OwnDonation | null>(null);

  const statusLabel: Record<DonationStatus, string> = {
    pending: t('sadaqahHistory.pending', 'Being checked'),
    verified: t('sadaqahHistory.verified', 'Verified'),
    rejected: t('sadaqahHistory.rejected', 'Not matched'),
  };
  const amount = (n: number) =>
    t('sadaqahHistory.amount', '{{amount}} BDT', { amount: formatLocaleNumber(n) });

  const confirmRemove = () => {
    if (!removing) return;
    remove.mutate(removing.id, {
      onError: () =>
        toast.error(t('sadaqahHistory.actionFailed', 'That did not go through. Please try again.')),
    });
    setRemoving(null);
  };

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('sadaqahHistory.title', 'My sadaqah')}
        description={t('sadaqahHistory.intro', 'Your own record. Only you can see it.')}
        path="/sadaqah/history"
        index={false}
      />
      <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10 space-y-4">
        <BackButton to="/sadaqah" />
        <section className="rounded-arch border border-brand-border bg-gradient-to-b from-hero to-brand-deep shadow-hero px-6 pt-10 pb-6 text-center">
          <DuaHandsIcon className="w-9 h-9 mx-auto text-brand-gold" aria-hidden />
          <h1 className="font-display text-2xl font-bold text-white mt-3">
            {t('sadaqahHistory.title', 'My sadaqah')}
          </h1>
          <p className="text-white/75 text-sm mt-1.5">
            {t('sadaqahHistory.intro', 'Your own record. Only you can see it.')}
          </p>
          {!!data && data.totalVerified > 0 && (
            <p className="text-white text-sm mt-4">
              {t('sadaqahHistory.total', 'Verified so far')}:{' '}
              <span className="font-bold text-brand-gold">{amount(data.totalVerified)}</span>
            </p>
          )}
        </section>

        {isPending && (
          <p className="text-white/70 text-sm text-center">{t('common.loading', 'Loading…')}</p>
        )}

        {isError && (
          <div className={`${CARD} p-5 text-center space-y-3`}>
            <p className="text-white/75 text-sm">
              {t('sadaqahHistory.loadFailed', 'Your record could not be loaded.')}
            </p>
            <button type="button" onClick={() => void refetch()} className={BTN_SECONDARY}>
              {t('sadaqahHistory.retry', 'Try again')}
            </button>
          </div>
        )}

        {data?.donations.length === 0 && (
          <div className={`${CARD} p-5 text-center space-y-3`}>
            <p className="text-white/75 text-sm leading-relaxed">
              {t(
                'sadaqahHistory.empty',
                'Nothing here yet. When you give, tick "Keep this in my sadaqah history" and it will appear here.'
              )}
            </p>
            <Link to="/sadaqah/donate" className={BTN_PRIMARY}>
              {t('sadaqah.giveCta', 'Give Sadaqah')}
            </Link>
          </div>
        )}

        {!!data?.donations.length && (
          <ul className="space-y-3">
            {data.donations.map((d) => (
              <li key={d.id} className={`${CARD} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-white font-bold">{amount(d.amount)}</p>
                    <p className="text-white/70 text-xs mt-0.5">
                      {formatDayLabel(d.transactionDate.slice(0, 10))}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold border shrink-0 ${STATUS_STYLE[d.status]}`}
                  >
                    {statusLabel[d.status]}
                  </span>
                </div>
                <p className="text-white/70 text-xs mt-2 break-words">
                  {t('sadaqahDonate.trxIdLabel', 'Transaction ID')}: {d.transactionId}
                  {d.onBehalfOf && (
                    <>
                      <br />
                      {t('sadaqahHistory.onBehalf', 'On behalf of')}: {d.onBehalfOf}
                    </>
                  )}
                </p>
                {d.status === 'rejected' && (
                  <p className="text-white/70 text-xs mt-2 leading-relaxed">
                    {t(
                      'sadaqahHistory.rejectedHelp',
                      'We could not match this with our records. The email we sent you says what to check.'
                    )}
                  </p>
                )}
                <div className="flex flex-wrap justify-end gap-1 mt-1 -mb-2 -mr-2">
                  {d.status === 'verified' && (
                    <button
                      type="button"
                      className={BTN_ROW}
                      disabled={receipt.isPending}
                      onClick={() =>
                        receipt.mutate(d, {
                          onError: () =>
                            toast.error(
                              t(
                                'sadaqahHistory.actionFailed',
                                'That did not go through. Please try again.'
                              )
                            ),
                        })
                      }
                    >
                      <ArrowDownTrayIcon className="w-4 h-4" aria-hidden />
                      {t('sadaqahHistory.receipt', 'Receipt (PDF)')}
                    </button>
                  )}
                  <button
                    type="button"
                    className={BTN_ROW_DANGER}
                    disabled={remove.isPending}
                    onClick={() => setRemoving(d)}
                  >
                    {t('sadaqahHistory.remove', 'Remove from history')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!removing}
        title={t('sadaqahHistory.removeTitle', 'Remove from your history?')}
        message={t(
          'sadaqahHistory.removeMessage',
          'It will no longer be linked to your account, and you cannot add it back. Your sadaqah itself is not affected.'
        )}
        confirmLabel={t('sadaqahHistory.removeConfirm', 'Remove')}
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      />
    </AnimatedBackground>
  );
}
