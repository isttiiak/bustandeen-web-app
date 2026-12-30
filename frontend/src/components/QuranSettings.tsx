import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { m as motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { XMarkIcon, ArrowPathIcon, BookOpenIcon, Cog6ToothIcon } from '@heroicons/react/24/outline';
import { Trans, useTranslation } from 'react-i18next';
import { formatLocaleNumber } from '../utils/localeDate.js';
import { Link } from 'react-router';
import { useResetKhatam } from '../hooks/useQuran.js';
import ConfirmDialog from './ConfirmDialog.js';
import FreshStart from './FreshStart.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useQuranSummary, useUpdateQuranProfile } from '../hooks/useQuran.js';
import {
  ARABIC_FONTS,
  getArabicFont,
  setArabicFont,
  FONT_RANGES,
  getFontPx,
  setFontPx,
  type FontKind,
  translitEnabled,
  setTranslitEnabled,
  listenCountsAsAyat,
  setListenCountsAsAyat,
} from '../utils/quranPrefs.js';
import ExtLink from './ExtLink.js';
import { DailyGoalSettings } from './quran/DailyGoalSettings.js';
import { ReciterSettings } from './quran/ReciterSettings.js';
import { RecitationSpeedSettings } from './quran/RecitationSpeedSettings.js';
import { ReaderViewSettings } from './quran/ReaderViewSettings.js';
import { ReaderPlaybackSettings } from './quran/ReaderPlaybackSettings.js';
import { SettingsToggleCard } from './quran/SettingsToggleCard.js';
import { TranslationSettings } from './quran/TranslationSettings.js';
import { SessionDetailsSettings } from './quran/SessionDetailsSettings.js';

/** FontKind → the PATCH /api/quran/profile field it syncs to. */
const FONT_SYNC_FIELD = {
  arabic: 'fontArabicPx',
  translation: 'fontTranslationPx',
  translit: 'fontTranslitPx',
  tafsir: 'fontTafsirPx',
} as const satisfies Record<FontKind, string>;

/**
 * Quran settings — a right-side DRAWER (Istiak's spec), available from every
 * Quran tab and the reader. Manages: daily āyāt goal, reciters, up to TWO
 * translations (English + Bengali), Arabic & translation font sizes.
 */
/** Free-range px slider (Istiak's spec: full flexibility, not 3 steps).
 * Writes straight to localStorage for instant feedback — the parent also
 * gets `onCommit` on every change so it can push the value to the server
 * (debounced, since a drag fires this continuously) for cross-device sync. */
function SizeSlider({
  label,
  kind,
  sample,
  sampleStyle,
  value,
  onCommit,
}: {
  label: string;
  kind: FontKind;
  sample?: string;
  sampleStyle?: CSSProperties;
  value: number;
  onCommit: (px: number) => void;
}) {
  const { t } = useTranslation();
  const { min, max } = FONT_RANGES[kind];
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <p className="text-white/80 text-xs font-bold">{label}</p>
        <span className="text-white/70 text-[10px] tabular-nums">
          {formatLocaleNumber(value)}px
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={t('quranSettings.sizeOf', { label })}
        onChange={(e) => {
          const n = Number(e.target.value);
          setFontPx(kind, n);
          onCommit(n);
        }}
        className="range range-xs w-full [--range-shdw:theme(colors.brand.emerald)]"
      />
      {sample && (
        <p className="text-white/80 mt-1 truncate" style={{ fontSize: value, ...sampleStyle }}>
          {sample}
        </p>
      )}
    </div>
  );
}

export default function QuranSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const resetKhatam = useResetKhatam();
  const user = useAuthStore((x) => x.user);
  const { data: summary } = useQuranSummary();
  const updateProfile = useUpdateQuranProfile();
  const [confirmResetKhatam, setConfirmResetKhatam] = useState(false);
  const [resetting, setResetting] = useState<string | null>(null);

  const [arabicFontId, setArabicFontId] = useState(() => getArabicFont().id);
  const [translit, setTranslit] = useState(translitEnabled);
  const [listenCounts, setListenCounts] = useState(listenCountsAsAyat);
  const [fontSizes, setFontSizes] = useState<Record<FontKind, number>>({
    arabic: getFontPx('arabic'),
    translation: getFontPx('translation'),
    translit: getFontPx('translit'),
    tafsir: getFontPx('tafsir'),
  });

  // Debounced push to the server — a slider drag fires onCommit continuously;
  // this coalesces it into one PATCH per ~600ms of inactivity, per field.
  const syncTimers = useRef<Partial<Record<string, ReturnType<typeof setTimeout>>>>({});
  const syncField = (key: string, payload: Record<string, unknown>) => {
    if (syncTimers.current[key]) clearTimeout(syncTimers.current[key]);
    syncTimers.current[key] = setTimeout(() => updateProfile.mutate(payload), 600);
  };
  useEffect(() => {
    const timers = syncTimers.current;
    return () => {
      Object.values(timers).forEach((id) => id && clearTimeout(id));
    };
  }, []);

  // Portaled to <body> — this drawer is opened from inside AnimatedBackground's
  // `relative z-10` wrapper, which creates its own stacking context. Without a
  // portal, no z-index here can escape that context, so the drawer (and its
  // close button) rendered visually BELOW the navbar's sticky z-40 despite its
  // own higher z-index. Every sibling settings drawer (Salat, Zikr, Prayer
  // Times) already does this — this one was the one missing it.
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="fixed right-0 top-0 bottom-0 z-[55] w-full max-w-sm bg-brand-deep border-l border-brand-border shadow-elev-3 overflow-y-auto"
            role="dialog"
            aria-label={t('quranSettings.title', 'Quran settings')}
          >
            <div className="sticky top-0 bg-brand-deep/95 backdrop-blur border-b border-brand-border px-5 pt-5 pb-3 flex items-center justify-between z-10">
              <h3 className="font-display text-white font-bold text-lg flex items-center gap-2">
                <Cog6ToothIcon className="w-5 h-5 text-brand-emerald" aria-hidden="true" />
                {t('quranSettings.title', 'Quran settings')}
              </h3>
              <button
                aria-label={t('quranSettings.close', 'Close settings')}
                className="p-1.5 rounded-control text-white/70 hover:text-white hover:bg-brand-surface"
                onClick={onClose}
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <DailyGoalSettings open={open} />

              <ReaderViewSettings open={open} />

              <div className="border-t border-brand-border pt-4">
                <p className="text-white/70 text-[11px] font-bold uppercase tracking-wider mb-3">
                  {t('quranSettings.readingAudio', 'Reading & audio')}
                </p>
              </div>

              <ReciterSettings onListenChange={(id) => updateProfile.mutate({ reciterId: id })} />

              <RecitationSpeedSettings open={open} />

              <TranslationSettings
                open={open}
                onChange={(next) => updateProfile.mutate({ translations: next })}
              />

              {/* ── Arabic font (utils/quranPrefs.ts) ── */}
              <div className="rounded-card border border-brand-border bg-brand-surface/50 shadow-elev-1 p-4 space-y-2">
                <p className="text-white/80 text-xs font-bold">
                  {t('quranSettings.arabicFont', 'Arabic font')}
                </p>
                <select
                  aria-label={t('quranSettings.arabicFont', 'Arabic font')}
                  className="select select-sm w-full bg-shade/30 border-brand-border text-white rounded-control"
                  value={arabicFontId}
                  onChange={(e) => {
                    setArabicFontId(e.target.value);
                    setArabicFont(e.target.value);
                    updateProfile.mutate({
                      arabicFont: e.target.value as 'clean' | 'naskh',
                    });
                  }}
                >
                  {ARABIC_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {t(`quranSettings.arabicFontName.${f.id}`, f.label)}
                    </option>
                  ))}
                </select>
                <p
                  dir="rtl"
                  lang="ar"
                  className="text-white/80 text-2xl leading-loose text-center pt-1"
                  style={{ fontFamily: ARABIC_FONTS.find((f) => f.id === arabicFontId)?.stack }}
                >
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
                <p className="text-white/70 text-[11px] leading-relaxed">
                  <Trans
                    i18nKey="quranSettings.textSource"
                    components={{
                      1: <ExtLink href="https://tanzil.net" className="underline" />,
                    }}
                  />
                </p>
              </div>

              {/* ── Transliteration (pronunciation aid, free source) ── */}
              <SettingsToggleCard
                tone="gold"
                title={t('quranSettings.translitTitle', 'Transliteration')}
                description={t(
                  'quranSettings.translitDesc',
                  'Latin pronunciation under the Arabic, for readers still learning the script.'
                )}
                checked={translit}
                onChange={(on) => {
                  setTranslit(on);
                  setTranslitEnabled(on);
                  updateProfile.mutate({ translitEnabled: on });
                }}
              />

              {/* ── Reader: auto-play and moving on ── */}
              <ReaderPlaybackSettings open={open} />

              {/* ── Listening → ayat counting ── */}
              <SettingsToggleCard
                tone="info"
                title={t('quranSettings.listenTitle', 'Count listening as āyāt')}
                description={t(
                  'quranSettings.listenDesc',
                  'When on, listening time is converted into āyāt and logged toward your daily goal and streak.'
                )}
                checked={listenCounts}
                onChange={(on) => {
                  setListenCounts(on);
                  setListenCountsAsAyat(on);
                  updateProfile.mutate({ listenCountsAsAyat: on });
                }}
              />

              {/* ── Privacy of the session history ── */}
              {summary && <SessionDetailsSettings on={summary.profile.sessionDetails ?? true} />}

              {/* ── Text sizes — one slider per text kind (Istiak's spec) ── */}
              <div className="rounded-card border border-brand-border bg-brand-surface/50 shadow-elev-1 p-4 space-y-4">
                <p className="text-white/80 text-xs font-bold">
                  {t('quranSettings.textSizes', 'Text sizes')}
                </p>
                <SizeSlider
                  label={t('quranSettings.sizeArabic')}
                  kind="arabic"
                  value={fontSizes.arabic}
                  onCommit={(px) => {
                    setFontSizes((s) => ({ ...s, arabic: px }));
                    syncField(FONT_SYNC_FIELD.arabic, { [FONT_SYNC_FIELD.arabic]: px });
                  }}
                  sample="بِسْمِ اللَّهِ"
                  sampleStyle={{
                    fontFamily: ARABIC_FONTS.find((f) => f.id === arabicFontId)?.stack,
                    direction: 'rtl',
                  }}
                />
                <SizeSlider
                  label={t('quranSettings.sizeTranslation')}
                  kind="translation"
                  value={fontSizes.translation}
                  onCommit={(px) => {
                    setFontSizes((s) => ({ ...s, translation: px }));
                    syncField(FONT_SYNC_FIELD.translation, { [FONT_SYNC_FIELD.translation]: px });
                  }}
                  sample="In the name of Allah…"
                />
                <SizeSlider
                  label={t('quranSettings.translitTitle')}
                  kind="translit"
                  value={fontSizes.translit}
                  onCommit={(px) => {
                    setFontSizes((s) => ({ ...s, translit: px }));
                    syncField(FONT_SYNC_FIELD.translit, { [FONT_SYNC_FIELD.translit]: px });
                  }}
                  sample="Bismillāhir-raḥmānir-raḥīm"
                />
                <SizeSlider
                  label={t('quranReader.tafsir')}
                  kind="tafsir"
                  value={fontSizes.tafsir}
                  onCommit={(px) => {
                    setFontSizes((s) => ({ ...s, tafsir: px }));
                    syncField(FONT_SYNC_FIELD.tafsir, { [FONT_SYNC_FIELD.tafsir]: px });
                  }}
                  sample="The scholars explain…"
                />
              </div>

              {/* ── Reset options: a guest has nothing saved to reset or delete ── */}
              {user && (
                <>
                  <div className="rounded-card border border-brand-border bg-brand-surface/50 shadow-elev-1 p-4 space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <ArrowPathIcon className="w-4 h-4 text-brand-gold" />
                      <h3 className="text-white font-bold text-sm">
                        {t('quranSettings.resetProgress', 'Reset progress')}
                      </h3>
                    </div>
                    <div className="space-y-2.5">
                      <div>
                        <p className="text-white/80 text-xs font-semibold">
                          {t('quranSettings.khatamJourney', 'Khatam journey')}
                        </p>
                        <p className="text-white/70 text-[11px] mb-1.5">
                          {t(
                            'quranSettings.khatamResetDesc',
                            'Bookmark back to 1:1, journey un-started. Completed count stays.'
                          )}
                        </p>
                        <button
                          onClick={() => setConfirmResetKhatam(true)}
                          disabled={!summary?.profile.khatamStartedAt}
                          className="inline-flex items-center gap-1 rounded-control px-2.5 py-1.5 text-xs font-bold border border-brand-gold/40 bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/20 transition-colors disabled:opacity-40"
                        >
                          <ArrowPathIcon className="w-3 h-3" />{' '}
                          {t('quranSettings.resetKhatam', 'Reset khatam')}
                        </button>
                      </div>
                      <div className="border-t border-brand-border pt-2.5">
                        <p className="text-white/80 text-xs font-semibold">
                          {t('freshStart.title')}
                        </p>
                        <p className="text-white/70 text-[11px] mb-1.5">{t('freshStart.subOne')}</p>
                        <FreshStart areas={['quran']} />
                      </div>
                    </div>
                  </div>

                  <p className="text-white/70 text-[11px] leading-relaxed">
                    {t(
                      'quranSettings.dangerZoneHint',
                      'Looking for full data deletion? That lives in'
                    )}{' '}
                    <Link
                      to="/settings/erase"
                      onClick={onClose}
                      className="underline text-white/85 hover:text-white"
                    >
                      {t('nav.settingsDangerZone', 'Settings → Delete data or account')}
                    </Link>
                    .
                  </p>
                </>
              )}

              {/* Keyboard shortcuts of the reader (no keyboard on a phone) */}
              <p className="hidden sm:block text-white/70 text-[11px] leading-relaxed">
                {t(
                  'quranSettings.keyboardHint',
                  'Keyboard in the reader: ← → move between āyāt, F for fullscreen, Esc to leave it.'
                )}
              </p>
            </div>
          </motion.aside>

          <ConfirmDialog
            open={confirmResetKhatam}
            title={t('quranSettings.khatamConfirmTitle', 'Reset khatam journey?')}
            message={t(
              'quranSettings.khatamConfirmMsg',
              'Your bookmark will go back to 1:1. The number of completed khatams stays.'
            )}
            confirmLabel={
              resetting === 'khatam'
                ? t('quranSettings.resetting', 'Resetting…')
                : t('quranSettings.yesReset', 'Yes, reset')
            }
            onConfirm={() => {
              setResetting('khatam');
              resetKhatam
                .mutateAsync()
                .then(() => {
                  toast.success(t('quranSettings.khatamResetDone', 'Khatam journey reset'), {
                    icon: <BookOpenIcon className="w-5 h-5 text-brand-emerald" />,
                  });
                  setConfirmResetKhatam(false);
                })
                .catch(() =>
                  toast.error(t('quranSettings.resetFail', 'Could not reset. Try again'))
                )
                .finally(() => setResetting(null));
            }}
            onCancel={() => setConfirmResetKhatam(false)}
          />
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
