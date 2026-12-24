import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { m as motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import AnimatedBackground from '../components/AnimatedBackground.js';
import Seo from '../components/Seo.js';
import BackButton from '../components/BackButton.js';
import { BTN_PRIMARY, CARD } from '../components/bustanStyles.js';
import { DuaHandsIcon } from '../components/icons/IslamicIcons.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useSadaqahFormStore } from '../store/useSadaqahFormStore.js';
import {
  AMOUNT_MAX,
  AMOUNT_MIN,
  NAME_MAX,
  donationDateRange,
  isAmountValid,
  isDonationDateValid,
  isEmailValid,
  isPhoneValid,
  isTrxIdValid,
  needsEnglishLetters,
  normalizePhone,
  normalizeTrxId,
} from '../utils/sadaqahForm.js';
import { useSadaqahConfig, useSubmitDonation } from '../hooks/useSadaqah.js';

export default function SadaqahDonate() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { data: config, isPending: configPending } = useSadaqahConfig();
  const submitMutation = useSubmitDonation();
  const [error, setError] = useState<string | null>(null);

  const {
    donorName,
    onBehalfOf,
    email,
    phone,
    paymentMethod,
    transactionId,
    amount,
    transactionDate,
    message,
    saveToHistory,
    isAnonymous,
    setField,
    reset,
  } = useSadaqahFormStore();

  // Autofill once when the signed-in user resolves — re-running on every
  // keystroke would fight the donor's own edits to these fields.
  useEffect(() => {
    if (user?.displayName && !donorName) setField('donorName', user.displayName);
    if (user?.email && !email) setField('email', user.email);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- autofill once when user resolves; re-running on every keystroke would fight the donor's own edits
  }, [user]);

  // An app left open overnight would still offer yesterday: a form nobody has
  // started gets today's date.
  useEffect(() => {
    if (!transactionId && !amount) setField('transactionDate', donationDateRange().max);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once when the page opens; following the fields would undo a date the donor picked
  }, []);

  const emailValid = isEmailValid(email);
  const phoneValid = isPhoneValid(phone);
  const trxIdValid = isTrxIdValid(transactionId);
  const amountValid = isAmountValid(amount);
  const dateValid = isDonationDateValid(transactionDate);
  const dateRange = donationDateRange();
  const nameValid = isAnonymous || donorName.trim().length > 0;
  const canSubmit =
    nameValid &&
    emailValid &&
    phoneValid &&
    trxIdValid &&
    amountValid &&
    dateValid &&
    !submitMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    try {
      const { savedToHistory } = await submitMutation.mutateAsync({
        donorName: isAnonymous ? undefined : donorName.trim(),
        onBehalfOf: onBehalfOf.trim() || undefined,
        email: email.trim(),
        phone: normalizePhone(phone),
        paymentMethod,
        transactionId: normalizeTrxId(transactionId),
        amount: Number(amount),
        transactionDate,
        message: message.trim() || undefined,
        isAnonymous,
        saveToHistory: !!user && saveToHistory,
      });
      reset();
      navigate('/sadaqah/thank-you', {
        state: { history: savedToHistory ? 'saved' : user && saveToHistory ? 'failed' : null },
      });
    } catch (err) {
      // By status, not the server's own text: that is English only.
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      if (status === 409) {
        setError(t('sadaqahDonate.duplicate', 'This Transaction ID has already been submitted.'));
      } else if (status === 400) {
        setError(
          t(
            'sadaqahDonate.checkDetails',
            'Some details were not accepted. Please check them and try again.'
          )
        );
      } else if (status === 429) {
        setError(t('sadaqahDonate.tooMany', 'Too many submissions. Please try again in an hour.'));
      } else {
        setError(
          t(
            'sadaqahDonate.submitFail',
            'Could not submit right now. Please check your connection and try again.'
          )
        );
      }
    }
  };

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('sadaqahDonate.seoTitle', 'Give Sadaqah')}
        description={t(
          'sadaqahDonate.seoDescription',
          'Submit your bKash sadaqah to Bustandeen, verified within 24-48 hours.'
        )}
        path="/sadaqah/donate"
        index={false}
      />
      <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10 space-y-5">
        <BackButton to="/sadaqah" />

        {/* Arch hero: the four bKash steps */}
        <section className="rounded-arch border border-brand-border bg-gradient-to-b from-hero to-brand-deep shadow-hero px-6 pt-10 pb-6">
          <div className="w-14 h-14 mx-auto rounded-full grid place-items-center bg-brand-gold/10 border border-brand-gold/30">
            <DuaHandsIcon className="w-7 h-7 text-brand-gold" aria-hidden />
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-4 text-center">
            {t('sadaqahDonate.howLabel', 'How to give')}
          </h1>
          <ol className="text-white/80 text-sm leading-relaxed list-decimal list-inside space-y-1.5 mt-4 max-w-md mx-auto">
            <li>{t('sadaqahDonate.step1', 'Open bKash and choose Send Money (not Payment).')}</li>
            <li>
              {t('sadaqahDonate.step2', 'Send your amount to')}{' '}
              {config?.bkashNumber ? (
                <span className="text-white font-black">{config.bkashNumber}</span>
              ) : (
                <span className="text-white/60">
                  {configPending
                    ? t('sadaqahDonate.numberLoading', 'loading…')
                    : t(
                        'sadaqahDonate.numberUnavailable',
                        '(the number could not be loaded: please reload the page, or write to sadaqah@bustandeen.com)'
                      )}
                </span>
              )}
            </li>
            <li>
              {t('sadaqahDonate.step3', "Copy the Transaction ID from bKash's confirmation SMS.")}
            </li>
            <li>{t('sadaqahDonate.step4', 'Fill in the form below with that ID and amount.')}</li>
          </ol>
        </section>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className={`${CARD} p-5 sm:p-7 space-y-5`}
        >
          {/* Payment method — bKash only for now, Nagad scaffolded-disabled */}
          <div>
            <label className="text-white/80 text-sm font-bold">
              {t('sadaqahDonate.methodLabel', 'Payment method')}
            </label>
            <div className="grid grid-cols-2 gap-3 mt-1.5">
              <div className="rounded-control border-2 border-brand-emerald bg-brand-emerald/10 p-3 text-center">
                <p className="font-bold text-white text-sm">bKash</p>
              </div>
              <div className="rounded-control border border-brand-border bg-brand-surface/50 p-3 text-center">
                <p className="font-bold text-white/50 text-sm">Nagad</p>
                <p className="text-[10px] text-white/50">
                  {t('sadaqahDonate.comingSoon', 'Coming soon')}
                </p>
              </div>
            </div>
          </div>

          {/* Anonymous + name */}
          <div className="flex items-center gap-2">
            <input
              id="sd-anon"
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setField('isAnonymous', e.target.checked)}
              className="checkbox checkbox-sm border-brand-border"
            />
            <label htmlFor="sd-anon" className="text-white/70 text-sm">
              {t('sadaqahDonate.anonymousLabel', "Don't record my name at all")}
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-white/80 text-sm font-bold" htmlFor="sd-name">
                {t('sadaqahDonate.nameLabel', 'Your name')}{' '}
                {!isAnonymous && <span className="text-red-400">*</span>}
              </label>
              <input
                id="sd-name"
                type="text"
                maxLength={NAME_MAX}
                disabled={isAnonymous}
                value={isAnonymous ? '' : donorName}
                onChange={(e) => setField('donorName', e.target.value)}
                placeholder={t('sadaqahDonate.namePlaceholder', 'e.g. Abdullah')}
                className="input input-bordered w-full mt-1.5 rounded-control bg-brand-surface border-brand-border text-white placeholder:text-white/40 focus:border-brand-emerald disabled:opacity-40"
              />
              {!isAnonymous && needsEnglishLetters(donorName) && (
                <p className="text-brand-gold text-xs mt-1">
                  {t(
                    'sadaqahDonate.englishHint',
                    'Please use English letters, so it can appear on your receipt'
                  )}
                </p>
              )}
            </div>
            <div>
              <label className="text-white/80 text-sm font-bold" htmlFor="sd-behalf">
                {t('sadaqahDonate.onBehalfLabel', 'On behalf of (optional)')}
              </label>
              <input
                id="sd-behalf"
                type="text"
                maxLength={NAME_MAX}
                value={onBehalfOf}
                onChange={(e) => setField('onBehalfOf', e.target.value)}
                placeholder={t('sadaqahDonate.onBehalfPlaceholder', 'e.g. my late father')}
                className="input input-bordered w-full mt-1.5 rounded-control bg-brand-surface border-brand-border text-white placeholder:text-white/40 focus:border-brand-emerald"
              />
              {needsEnglishLetters(onBehalfOf) && (
                <p className="text-brand-gold text-xs mt-1">
                  {t(
                    'sadaqahDonate.englishHint',
                    'Please use English letters, so it can appear on your receipt'
                  )}
                </p>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-white/80 text-sm font-bold" htmlFor="sd-email">
                {t('sadaqahDonate.emailLabel', 'Email')} <span className="text-red-400">*</span>
              </label>
              <input
                id="sd-email"
                type="email"
                required
                value={email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="you@example.com"
                className="input input-bordered w-full mt-1.5 rounded-control bg-brand-surface border-brand-border text-white placeholder:text-white/40 focus:border-brand-emerald"
              />
              {!!email && !emailValid && (
                <p className="text-brand-gold text-xs mt-1">
                  {t('sadaqahDonate.emailHint', 'Enter a full email address, e.g. you@example.com')}
                </p>
              )}
            </div>
            <div>
              <label className="text-white/80 text-sm font-bold" htmlFor="sd-phone">
                {t('sadaqahDonate.phoneLabel', 'bKash number you sent from')}{' '}
                <span className="text-red-400">*</span>
              </label>
              <input
                id="sd-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setField('phone', e.target.value)}
                placeholder="01XXXXXXXXX"
                className="input input-bordered w-full mt-1.5 rounded-control bg-brand-surface border-brand-border text-white placeholder:text-white/40 focus:border-brand-emerald"
              />
              {!!phone && !phoneValid && (
                <p className="text-brand-gold text-xs mt-1">
                  {t('sadaqahDonate.phoneHint', 'Enter an 11-digit Bangladeshi mobile number')}
                </p>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-white/80 text-sm font-bold" htmlFor="sd-trxid">
                {t('sadaqahDonate.trxIdLabel', 'Transaction ID')}{' '}
                <span className="text-red-400">*</span>
              </label>
              <input
                id="sd-trxid"
                type="text"
                required
                value={transactionId}
                onChange={(e) => setField('transactionId', e.target.value)}
                placeholder={t('sadaqahDonate.trxIdPlaceholder', 'From your bKash SMS')}
                className="input input-bordered w-full mt-1.5 rounded-control bg-brand-surface border-brand-border text-white placeholder:text-white/40 focus:border-brand-emerald font-mono"
              />
              {!!transactionId && !trxIdValid && (
                <p className="text-brand-gold text-xs mt-1">
                  {t('sadaqahDonate.trxIdHint', 'Only letters and numbers, at least 4')}
                </p>
              )}
            </div>
            <div>
              <label className="text-white/80 text-sm font-bold" htmlFor="sd-amount">
                {t('sadaqahDonate.amountLabel', 'Amount (BDT)')}{' '}
                <span className="text-red-400">*</span>
              </label>
              <input
                id="sd-amount"
                type="number"
                required
                min={AMOUNT_MIN}
                max={AMOUNT_MAX}
                step={1}
                value={amount}
                onChange={(e) => setField('amount', e.target.value)}
                placeholder="500"
                className="input input-bordered w-full mt-1.5 rounded-control bg-brand-surface border-brand-border text-white placeholder:text-white/40 focus:border-brand-emerald"
              />
              {!!amount && !amountValid && (
                <p className="text-brand-gold text-xs mt-1">
                  {t('sadaqahDonate.amountHint', 'A whole amount from 10 to 25,000 BDT')}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-white/80 text-sm font-bold" htmlFor="sd-date">
              {t('sadaqahDonate.dateLabel', 'Transaction date')}{' '}
              <span className="text-red-400">*</span>
            </label>
            <input
              id="sd-date"
              type="date"
              required
              min={dateRange.min}
              max={dateRange.max}
              value={transactionDate}
              onChange={(e) => setField('transactionDate', e.target.value)}
              className="input input-bordered w-full mt-1.5 rounded-control bg-brand-surface border-brand-border text-white placeholder:text-white/40 focus:border-brand-emerald max-w-[200px]"
            />
            {!dateValid && (
              <p className="text-brand-gold text-xs mt-1">
                {t('sadaqahDonate.dateHint', 'Choose a date in the past year, up to today')}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-end justify-between">
              <label className="text-white/80 text-sm font-bold" htmlFor="sd-message">
                {t('sadaqahDonate.messageLabel', 'Message (optional)')}
              </label>
              <span className="text-[11px] text-white/55">
                {t('sadaqahDonate.charCount', '{{count}} characters', { count: message.length })}
              </span>
            </div>
            <textarea
              id="sd-message"
              rows={3}
              maxLength={500}
              value={message}
              onChange={(e) => setField('message', e.target.value)}
              placeholder={t(
                'sadaqahDonate.messagePlaceholder',
                'A du’a, a note, anything you’d like to add'
              )}
              className="textarea textarea-bordered w-full mt-1.5 rounded-control bg-brand-surface border-brand-border text-white placeholder:text-white/40 focus:border-brand-emerald leading-relaxed"
            />
          </div>

          {/* Signed-in donors choose, for each donation, whether to keep it. */}
          {user && (
            <div className="flex items-start gap-2">
              <input
                id="sd-history"
                type="checkbox"
                checked={saveToHistory}
                onChange={(e) => setField('saveToHistory', e.target.checked)}
                aria-describedby="sd-history-note"
                className="checkbox checkbox-sm border-brand-border mt-0.5"
              />
              <div>
                <label htmlFor="sd-history" className="text-white/80 text-sm">
                  {t('sadaqahDonate.historyLabel', 'Keep this in my sadaqah history')}
                </label>
                <p id="sd-history-note" className="text-white/60 text-xs mt-0.5 leading-relaxed">
                  {t(
                    'sadaqahDonate.historyNote',
                    'It is linked to your account, and only you see your history. Leave it off and it is not linked. You can remove it later.'
                  )}
                </p>
              </div>
            </div>
          )}

          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-red-400 text-sm"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            disabled={!canSubmit}
            className={`${BTN_PRIMARY} w-full h-12`}
          >
            {submitMutation.isPending ? (
              <span className="loading loading-spinner loading-sm" />
            ) : (
              <DuaHandsIcon className="w-5 h-5" aria-hidden />
            )}
            {submitMutation.isPending
              ? t('sadaqahDonate.sending', 'Submitting…')
              : t('sadaqahDonate.submitLabel', 'Submit')}
          </motion.button>
          <p className="text-white/60 text-[11px] text-center">
            {t(
              'sadaqahDonate.disclaimer',
              'Once submitted, we will verify against our bKash records within 24-48 hours. May Allah accept.'
            )}
          </p>
        </motion.form>
      </div>
    </AnimatedBackground>
  );
}
