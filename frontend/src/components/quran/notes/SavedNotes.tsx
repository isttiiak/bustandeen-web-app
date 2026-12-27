import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { BookOpenIcon, LockClosedIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_ROW, BTN_SECONDARY, CARD } from '../../bustanStyles.js';
import { useAuthStore } from '../../../store/useAuthStore.js';
import { useQuranNotes, type QuranNote } from '../../../hooks/useQuranNotes.js';
import { useQuranReadingSession } from '../../../hooks/useQuranReadingSession.js';
import {
  ayahWithoutBasmala,
  loadSurahText,
  surahDisplayName,
  type AyahText,
  type SurahMeta,
} from '../../../utils/quranData.js';
import { getArabicFont } from '../../../utils/quranPrefs.js';
import { formatLocaleDate, formatLocaleNumber } from '../../../utils/localeDate.js';
import { NoteSheet } from './NoteSheet.js';

/** Each batch may need the text of as many surahs. */
const BATCH = 10;

/** Saved → Notes: every āyah the person wrote about, with their words under it. */
export function SavedNotes({ surahs }: { surahs: SurahMeta[] }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const { data: notes, isLoading, isError, refetch } = useQuranNotes();
  const [shown, setShown] = useState(BATCH);
  const [texts, setTexts] = useState<Record<number, AyahText[]>>({});
  const [editing, setEditing] = useState<QuranNote | null>(null);

  // Writing here is time with the Quran too: it goes to the session history.
  useQuranReadingSession({
    enabled: !!user && !isDemoMode,
    screen: editing && {
      surah: editing.surah,
      ayah: editing.ayah,
      words: 0,
      tafsir: null,
      reciting: false,
      note: true,
    },
  });

  const onScreen = (notes ?? []).slice(0, shown);
  const needed = [...new Set(onScreen.map((n) => n.surah))].join(',');
  useEffect(() => {
    let alive = true;
    for (const surah of needed ? needed.split(',').map(Number) : []) {
      const show = (text: AyahText[]) => {
        if (alive) setTexts((prev) => ({ ...prev, [surah]: text }));
      };
      loadSurahText(surah, undefined, false, show)
        .then(show)
        .catch(() => {
          /* the note still shows, without its āyah */
        });
    }
    return () => {
      alive = false;
    };
  }, [needed]);

  const nameOf = (surah: number) => {
    const meta = surahs.find((s) => s.number === surah);
    return meta ? surahDisplayName(meta, i18n.language) : `${t('quranReader.surah')} ${surah}`;
  };
  const arabicStyle = { fontFamily: getArabicFont().stack };

  if (isLoading)
    return (
      <div className="grid place-items-center py-12">
        <span className="loading loading-spinner loading-lg text-brand-emerald" />
      </div>
    );
  if (isError)
    return (
      <div className={`${CARD} p-8 text-center space-y-3`}>
        <p className="text-white/80 text-sm">{t('quranNotes.loadFailed')}</p>
        <button className={BTN_SECONDARY} onClick={() => void refetch()}>
          {t('common.retry')}
        </button>
      </div>
    );
  if (!notes?.length)
    return (
      <div className={`${CARD} p-10 text-center space-y-3`}>
        <PencilSquareIcon className="w-12 h-12 mx-auto text-brand-gold" aria-hidden="true" />
        <p className="text-white font-black">{t('quranNotes.empty')}</p>
        <p className="text-white/70 text-sm max-w-sm mx-auto leading-relaxed">
          {t('quranNotes.emptyHint')}
        </p>
        <button className={BTN_PRIMARY} onClick={() => navigate('/quran/read')}>
          {t('quranBookmarks.startReading')}
        </button>
      </div>
    );

  const editingText = editing && texts[editing.surah]?.[editing.ayah - 1];
  return (
    <div className="space-y-3">
      <p className="flex items-center justify-center gap-1.5 text-[11px] text-white/70">
        <LockClosedIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {t('quranNotes.private')}
      </p>
      {onScreen.map((n) => {
        const a = texts[n.surah]?.[n.ayah - 1];
        return (
          <article key={`${n.surah}:${n.ayah}`} className={`${CARD} p-4 sm:p-5`}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-white font-bold text-sm">
                {nameOf(n.surah)}{' '}
                <span className="text-brand-emerald tabular-nums">
                  {formatLocaleNumber(n.surah)}:{formatLocaleNumber(n.ayah)}
                </span>
              </h2>
              <time dateTime={n.writtenAt} className="text-white/60 text-[11px] shrink-0">
                {formatLocaleDate(new Date(n.writtenAt), {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </time>
            </div>
            {a && (
              <div className="mt-2">
                <p
                  dir="rtl"
                  lang="ar"
                  className="text-reader-text text-xl leading-[2] line-clamp-4"
                  style={arabicStyle}
                >
                  {ayahWithoutBasmala(a)}
                </p>
                {a.translations[0] && (
                  <p className="text-white/70 text-xs mt-1 leading-relaxed line-clamp-3">
                    {a.translations[0]}
                  </p>
                )}
              </div>
            )}
            <p className="mt-3 pt-3 border-t border-brand-border text-white/90 text-sm leading-relaxed whitespace-pre-line break-words">
              {n.unreadable ? t('quranNotes.unreadable') : n.text}
            </p>
            <div className="flex justify-end gap-1 mt-1 -mb-2">
              <button
                className={BTN_ROW}
                onClick={() => navigate(`/quran/read/${n.surah}?start=${n.ayah}`)}
              >
                <BookOpenIcon className="w-4 h-4" aria-hidden="true" />
                {t('quranNotes.openAyah')}
              </button>
              <button className={BTN_ROW} onClick={() => setEditing(n)}>
                <PencilSquareIcon className="w-4 h-4" aria-hidden="true" />
                {t('quranNotes.edit')}
              </button>
            </div>
          </article>
        );
      })}
      {notes.length > shown && (
        <button
          className={`${BTN_SECONDARY} w-full min-h-[44px]`}
          onClick={() => setShown((n) => n + BATCH)}
        >
          {t('quranNotes.showMore')}
        </button>
      )}
      {editing && (
        <NoteSheet
          surah={editing.surah}
          ayah={editing.ayah}
          surahName={nameOf(editing.surah)}
          arabic={editingText ? ayahWithoutBasmala(editingText) : undefined}
          arabicStyle={arabicStyle}
          meaning={editingText?.translations[0]}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
