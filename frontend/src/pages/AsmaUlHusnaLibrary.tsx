import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { m as motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { SparklesIcon } from '@heroicons/react/24/outline';
import { PlayIcon, StopIcon } from '@heroicons/react/24/solid';
import AnimatedBackground from '../components/AnimatedBackground.js';
import Seo from '../components/Seo.js';
import { CARD } from '../components/bustanStyles.js';
import { formatLocaleNumber } from '../utils/localeDate.js';
import { ASMA_AUDIO_BASE, hasAsmaAudio } from '../utils/asmaAudio.js';
import { useAsmaAudio } from '../hooks/useAsmaAudio.js';
import { ARABIC_STYLE, LibraryHero, LibrarySearch } from '../components/library/libraryParts.js';
import AsmaDetailDialog from '../components/library/AsmaDetailDialog.js';
import { ASMA_UL_HUSNA, type AsmaEntry } from '../seo/content/asmaUlHusna.js';

export default function AsmaUlHusnaLibrary() {
  const { t, i18n } = useTranslation();
  const lang: 'en' | 'bn' = i18n.language === 'bn' ? 'bn' : 'en';
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<AsmaEntry | null>(null);
  const { playingId, loadingId, play } = useAsmaAudio();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ASMA_UL_HUSNA;
    return ASMA_UL_HUSNA.filter(
      (n) =>
        n.transliteration.toLowerCase().includes(q) ||
        n.meaning.en.toLowerCase().includes(q) ||
        n.meaning.bn.includes(query.trim())
    );
  }, [query]);

  const handlePlayAudio = (entry: AsmaEntry) => {
    play(entry.id, () => {
      toast.error(t('library.asmaAudioError'), { id: 'asma-audio-error' });
    });
  };

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('library.asmaSeoTitle', '99 Names of Allah')}
        description={t(
          'library.asmaSeoDescription',
          'Al-Asma al-Husna: the Most Beautiful Names, with Arabic, transliteration and meaning.'
        )}
        path="/library/asma-ul-husna"
        index={false}
      />
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto space-y-5 pb-10">
          <LibraryHero
            Icon={SparklesIcon}
            title={t('library.asmaTitle')}
            subtitle={t('library.asmaSubtitle')}
          >
            <p className="text-xs text-brand-gold font-medium inline-flex items-center justify-center gap-1.5 pt-1">
              {t(ASMA_AUDIO_BASE ? 'library.asmaTapHintAudio' : 'library.asmaTapHint')}
            </p>
          </LibraryHero>

          <LibrarySearch
            value={query}
            onChange={setQuery}
            placeholder={t('library.searchPlaceholder')}
          />

          {filtered.length === 0 ? (
            <p className="text-center text-white/60 text-sm py-8">{t('library.noResults')}</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {filtered.map((n) => {
                const audioAvailable = hasAsmaAudio(n.id);
                const isActive = playingId === n.id || loadingId === n.id;
                const isSelected = selected?.id === n.id;
                const audioAriaLabel = isActive
                  ? t('library.asmaStopLabel', { name: n.transliteration })
                  : t('library.asmaPlayLabel', { name: n.transliteration });

                return (
                  <motion.div
                    key={n.id}
                    whileHover={{ y: -2, scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    animate={{
                      scale: isActive || isSelected ? 1.03 : 1,
                      y: isActive || isSelected ? -2 : 0,
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    className={`${CARD} relative p-3.5 flex flex-col items-center text-center gap-1.5 select-none transition-colors ${
                      isActive || isSelected
                        ? 'z-10 border-brand-emerald bg-brand-emerald/15 ring-1 ring-inset ring-brand-emerald shadow-elev-3'
                        : 'hover:border-brand-gold/50 hover:bg-brand-surface'
                    }`}
                  >
                    <div className="w-full h-6 flex items-center justify-center">
                      <span className="text-[11px] text-brand-gold font-bold tabular-nums">
                        {formatLocaleNumber(n.number)}
                      </span>
                      {audioAvailable && (
                        <button
                          type="button"
                          onClick={() => handlePlayAudio(n)}
                          aria-label={audioAriaLabel}
                          aria-pressed={isActive}
                          className={`absolute z-10 top-2 right-2 w-7 h-7 rounded-full grid place-items-center border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald ${
                            isActive
                              ? 'bg-brand-emerald border-brand-emerald text-on-color'
                              : 'bg-brand-surface border-brand-border text-brand-gold hover:border-brand-emerald hover:text-brand-emerald'
                          }`}
                        >
                          {isActive ? (
                            <StopIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <PlayIcon
                              className="w-3.5 h-3.5 translate-x-[0.5px]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelected(n)}
                      aria-haspopup="dialog"
                      className="flex flex-col items-center text-center gap-1.5 w-full cursor-pointer focus:outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-2 focus-visible:after:ring-brand-emerald"
                    >
                      <span
                        dir="rtl"
                        lang="ar"
                        className="block text-2xl text-white"
                        style={ARABIC_STYLE}
                      >
                        {n.arabic}
                      </span>
                      <span className="block text-xs font-bold text-white">
                        {n.transliteration}
                      </span>
                      <span className="block text-xs text-white/70 leading-snug">
                        {n.meaning[lang]}
                      </span>
                    </button>
                  </motion.div>
                );
              })}
            </div>
          )}

          <p className="text-xs text-white/60 leading-relaxed text-center pt-4 max-w-lg mx-auto">
            {t('library.asmaSourceNote')}
          </p>
        </div>
      </div>

      <AsmaDetailDialog
        entry={selected}
        lang={lang}
        isAudioActive={!!selected && (playingId === selected.id || loadingId === selected.id)}
        onPlayAudio={handlePlayAudio}
        onClose={() => setSelected(null)}
      />
    </AnimatedBackground>
  );
}
