import { ReaderAyahPane } from '../components/quran/ReaderAyahPane.js';
import { ReaderCardControls } from '../components/quran/ReaderCardControls.js';
import { ReaderHeaderRows } from '../components/quran/ReaderHeader.js';
import { ReaderRecitationDock } from '../components/quran/ReaderRecitationDock.js';
import { ReaderResumePrompt } from '../components/quran/ReaderResumePrompt.js';
import { ReaderSplitTafsir } from '../components/quran/ReaderSplitTafsir.js';
import { ReaderTafsirSection } from '../components/quran/ReaderTafsirSection.js';
import { NoteSheet } from '../components/quran/notes/NoteSheet.js';
import { ReaderScrollView } from '../components/quran/scroll/ReaderScrollView.js';
import { useQuranReader } from '../components/quran/useQuranReader.js';
import { useTranslation } from 'react-i18next';
import Seo from '../components/Seo.js';
import QuranSettings from '../components/QuranSettings.js';
import ShareAyahModal from '../components/ShareAyahModal.js';
import { useSignInGate } from '../components/SignInSheet.js';
import { ayahWithoutBasmala, surahDisplayName } from '../utils/quranData.js';
import { translitChosen } from '../utils/quranPrefs.js';

/**
 * The reading room, in three views (Istiak, 2026-12-15): an āyah at a time (the
 * card here), a surah to scroll (List), and Arabic only, flowing on from surah
 * to surah (Page); the last two are in scroll/. The place, the count, the timer
 * and what is done with an āyah are the same in each.
 *
 * The card: Arabic, its pronunciation and meaning, the āyah's actions and
 * prev/next at the bottom, the place, juz and today's count above it, fullscreen for
 * distraction-free reading. Keyboard: ← → navigate · F fullscreen · Esc exit.
 *
 * Modes:
 *  - free    browse a full surah; finishing auto-advances to the NEXT surah.
 *  - khatam  serial journey; advances the khatam bookmark + wraps a khatm.
 *  - single  a "beloved surah"; finishing REDIRECTS to /quran (no next surah).
 *  - bundle  a bounded āyah selection or duʿā; does NOT count toward the goal
 *            (Istiak's spec) and redirects to /quran when finished.
 *
 * Reading counts toward the daily āyah goal in free/khatam/single only.
 * Finishing a surah (reaching its last āyah) credits ONE completion toward
 * the "top surahs" list.
 */

export default function QuranReader() {
  const gate = useSignInGate('quran');
  const reader = useQuranReader();
  const {
    cardRef,
    fullscreen,
    view,
    focus,
    surahs,
    ayat,
    arabicFont,
    noteOpen,
    setNoteOpen,
    shareOpen,
    setShareOpen,
    surahNo,
    surahMeta,
    editions,
    settingsOpen,
    closeSettings,
  } = reader;
  const { t, i18n } = useTranslation();
  // What a sheet is about: the āyah on the card, or the one it was opened on
  const focusMeta = surahs.find((s) => s.number === focus?.surah) ?? null;
  const focusN = focus?.ayah.numberInSurah ?? 0;

  return (
    <div className="min-h-screen bg-brand-void pb-16">
      <Seo
        title={surahMeta ? surahDisplayName(surahMeta, i18n.language) : t('quranTabs.quran')}
        description={t('seo.appDescription')}
        path={`/quran/read/${surahNo}`}
      />
      {view === 'one' ? (
        <div className="max-w-3xl mx-auto px-4 pt-2 space-y-3">
          {/* The same two lines as over List and Page */}
          <div className="-mx-2">
            <ReaderHeaderRows reader={reader} />
          </div>

          {/* ── THE CARD ──
            Fullscreen uses the `fullscreen` STATE (CSS fixed-inset) so it works
            on iOS too; native Fullscreen API is a progressive bonus. `relative` and
            `fixed` must never be on it together: `relative` wins in the built CSS,
            and an iPhone, with no native fullscreen, stayed on the card. On mobile
            the split becomes a vertical stack — āyah first, tafsir below. */}
          <div
            ref={cardRef}
            className={`border border-brand-border shadow-elev-2 bg-gradient-to-br from-reader-from via-reader-via to-reader-to ${fullscreen ? 'fixed inset-0 !m-0 z-[9999] flex flex-col md:flex-row overflow-y-auto overflow-x-hidden md:overflow-hidden' : 'relative rounded-card overflow-hidden p-4 sm:p-10'}`}
          >
            <ReaderCardControls reader={reader} />

            <ReaderAyahPane reader={reader} gate={gate} />
            {/* end left pane */}

            <ReaderSplitTafsir reader={reader} />
          </div>

          <ReaderRecitationDock reader={reader} />

          {/* ── Tafsir (authentic, sourced — the Quran rooms carry NO AI) ── */}
          <ReaderTafsirSection reader={reader} />
        </div>
      ) : (
        <ReaderScrollView reader={reader} gate={gate} view={view} />
      )}

      {/* ── Continue where you left off? ── */}
      <ReaderResumePrompt reader={reader} />

      {focus && (
        <ShareAyahModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          surahNo={focus.surah}
          surahMeta={focusMeta}
          ayahNumberInSurah={focusN}
          initialEditions={editions}
          initialTranslit={translitChosen()}
        />
      )}
      {noteOpen && focus && (
        <NoteSheet
          surah={focus.surah}
          ayah={focusN}
          surahName={focusMeta ? surahDisplayName(focusMeta, i18n.language) : ''}
          arabic={ayahWithoutBasmala(focus.ayah)}
          arabicStyle={{ fontFamily: arabicFont.stack }}
          meaning={
            focus.ayah.translations[0] ??
            (focus.surah === surahNo ? ayat[focusN - 1]?.translations[0] : undefined)
          }
          onClose={() => setNoteOpen(false)}
        />
      )}
      {/* Translations, fonts and auto-play, without leaving the āyah */}
      <QuranSettings open={settingsOpen} onClose={closeSettings} />
      {gate.sheet}
    </div>
  );
}
