import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookmarkIcon as BookmarkOutline,
  BookOpenIcon,
  PencilSquareIcon as PencilOutline,
  ShareIcon,
} from '@heroicons/react/24/outline';
import {
  BookmarkIcon as BookmarkSolid,
  PauseIcon,
  PencilSquareIcon as PencilSolid,
  PlayIcon,
} from '@heroicons/react/24/solid';

export type AyahAction = 'recite' | 'save' | 'note' | 'share' | 'tafsir';

/**
 * Recite, save, note, share and tafsir: the same five in the same order in
 * every view. `row` has words under the icons (one āyah, and the Page view's
 * bar); without it they are the quiet icons under an āyah of the list.
 */
export function AyahActions({
  row = false,
  reciting,
  saved,
  noted,
  tafsirOpen = false,
  withTafsir,
  onAction,
  ofAyah,
}: {
  row?: boolean;
  reciting: boolean;
  saved: boolean;
  noted: boolean;
  tafsirOpen?: boolean;
  /** Tafsir needs an account (its source is asked through the server) */
  withTafsir: boolean;
  onAction: (action: AyahAction) => void;
  /** In a list: which āyah these belong to, for a screen reader */
  ofAyah?: string;
}) {
  const { t } = useTranslation();
  const actions: Array<{
    id: AyahAction;
    icon: ReactNode;
    word: string;
    label: string;
    tone?: string | false;
    pressed?: boolean;
  }> = [
    {
      id: 'recite',
      icon: reciting ? <PauseIcon /> : <PlayIcon />,
      word: reciting ? t('quranReader.stop') : t('quranReader.recite'),
      label: reciting ? t('quranReader.stopRecitation') : t('quranReader.reciteAyah'),
      tone: reciting && 'text-brand-emerald',
    },
    {
      id: 'save',
      icon: saved ? <BookmarkSolid /> : <BookmarkOutline />,
      word: saved ? t('quranReader.savedWord') : t('quranReader.save'),
      label: saved ? t('quranReader.removeBookmark') : t('quranReader.bookmarkAyah'),
      tone: saved && 'text-brand-gold',
    },
    {
      id: 'note',
      icon: noted ? <PencilSolid /> : <PencilOutline />,
      word: t('quranNotes.button'),
      label: noted ? t('quranNotes.openNote') : t('quranNotes.writeNote'),
      tone: noted && 'text-brand-gold',
    },
    {
      id: 'share',
      icon: <ShareIcon />,
      word: t('quranReader.share'),
      label: t('shareAyah.shareButton'),
    },
    ...(withTafsir
      ? [
          {
            id: 'tafsir' as const,
            icon: <BookOpenIcon />,
            word: t('quranReader.tafsir'),
            label: tafsirOpen ? t('quranReader.hideTafsir') : t('quranReader.readTafsir'),
            tone: tafsirOpen && 'text-brand-emerald',
          },
        ]
      : []),
  ];
  return (
    <div
      role="group"
      aria-label={t('quranReader.ayahActions')}
      className={row ? 'flex w-full gap-0.5' : 'flex gap-1 -ml-3'}
    >
      {actions.map((a) => (
        <button
          key={a.id}
          type="button"
          aria-label={ofAyah ? `${a.label}, ${ofAyah}` : a.label}
          title={a.label}
          onClick={() => onAction(a.id)}
          className={`rounded-control transition-colors hover:bg-brand-surface [&>svg]:w-5 [&>svg]:h-5 ${
            row
              ? `flex-1 min-w-0 min-h-[52px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${a.tone || 'text-white/80'}`
              : `w-11 h-11 grid place-items-center ${a.tone || 'text-white/60 hover:text-white'}`
          }`}
        >
          {a.icon}
          {row && (
            <span aria-hidden="true" className="max-w-full truncate leading-none py-px">
              {a.word}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
