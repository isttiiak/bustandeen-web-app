import { useTranslation } from 'react-i18next';
import {
  BookOpenIcon,
  PencilSquareIcon,
  ChatBubbleBottomCenterTextIcon,
  SpeakerWaveIcon,
} from '@heroicons/react/24/outline';
import type { QuranSession } from '../../hooks/useQuran.js';
import type { QuranSessionPart } from '../../utils/quranSession.js';
import { TAFSIRS } from '../../utils/tafsir.js';
import { formatLocaleNumber, formatLocaleTime } from '../../utils/localeDate.js';

const CHIP =
  'px-1.5 py-0.5 rounded-md bg-shade/30 border border-brand-border text-[10px] text-white/70';

/**
 * One session of the history: what it was, how long, which surahs and āyāt, and
 * the tafsir opened and the notes written. So a quarter of an hour on two āyāt says why.
 */
export function QuranSessionCard({
  session: s,
  nameOf,
  formatDuration,
}: {
  session: QuranSession;
  nameOf: (surah: number) => string;
  formatDuration: (sec: number) => string;
}) {
  const { t } = useTranslation();
  const listen = s.source === 'listen';
  const tafsirSec = s.tafsirSec ?? 0;
  const parts = s.parts ?? [];
  const tafsir = s.tafsir ?? [];
  const notesSec = s.notesSec ?? 0;
  const notes = s.notes ?? [];
  const readSec = Math.max(0, s.activeDurationSec - tafsirSec - notesSec);
  // Written from the Saved tab: nothing was read, so it is not called reading.
  const onlyNotes = !listen && notesSec > 0 && !s.ayahCount && readSec < 5 && !tafsirSec;
  const wallMin = Math.round((new Date(s.end).getTime() - new Date(s.start).getTime()) / 60_000);
  const activeMin = Math.max(1, Math.round(s.activeDurationSec / 60));
  // Open for much longer than it was read: say so rather than look wrong.
  const mostlyAway = wallMin > 30 && wallMin > activeMin * 2;

  const kind = listen
    ? t('quranAnalytics.sessions.sourceListen')
    : onlyNotes
      ? t('quranAnalytics.sessions.sourceNotes')
      : s.mode === 'khatam'
        ? t('quranAnalytics.sessions.modeKhatam')
        : s.mode === 'bundle'
          ? t('quranAnalytics.sessions.modeBundle')
          : t('quranAnalytics.sessions.sourceRead');

  const clock = (iso: string) =>
    formatLocaleTime(new Date(iso), { hour: 'numeric', minute: '2-digit' });
  const rangeOf = (p: QuranSessionPart) =>
    p.from && p.to
      ? ` ${formatLocaleNumber(p.surah)}:${formatLocaleNumber(p.from)}${
          p.to > p.from ? `-${formatLocaleNumber(p.to)}` : ''
        }`
      : '';

  return (
    <div className="rounded-control bg-brand-surface/50 border border-brand-border p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-white text-sm font-semibold flex items-center gap-1.5">
            {listen ? (
              <SpeakerWaveIcon className="w-4 h-4 text-brand-info shrink-0" aria-hidden="true" />
            ) : onlyNotes ? (
              <PencilSquareIcon className="w-4 h-4 text-brand-gold shrink-0" aria-hidden="true" />
            ) : (
              <BookOpenIcon className="w-4 h-4 text-brand-emerald shrink-0" aria-hidden="true" />
            )}
            {kind}
          </p>
          <p className="text-white/60 text-xs tabular-nums mt-0.5">
            {clock(s.start)} – {clock(s.end)}
          </p>
        </div>
        <p className="font-display text-brand-emerald font-bold text-lg shrink-0 whitespace-nowrap">
          {formatDuration(s.activeDurationSec)}
        </p>
      </div>

      <div className="flex flex-wrap gap-1 mt-2">
        {(tafsirSec > 0 || notesSec > 0) && !onlyNotes && (
          <span className={CHIP}>
            {t('quranAnalytics.sessions.readPart', { duration: formatDuration(readSec) })}
          </span>
        )}
        {tafsirSec > 0 && (
          <span className={CHIP}>
            {t('quranAnalytics.sessions.tafsirPart', { duration: formatDuration(tafsirSec) })}
          </span>
        )}
        {notesSec > 0 && !onlyNotes && (
          <span className={CHIP}>
            {t('quranAnalytics.sessions.notesPart', { duration: formatDuration(notesSec) })}
          </span>
        )}
        {s.ayahCount > 0 && (
          <span className={CHIP}>
            {t('quranAnalytics.sessions.ayahCount', { n: formatLocaleNumber(s.ayahCount) })}
          </span>
        )}
        {mostlyAway && (
          <span
            className={`${CHIP} !text-brand-gold !border-brand-gold/20`}
            title={t('quranAnalytics.sessions.idleHint')}
          >
            {t('quranAnalytics.sessions.idleNote', {
              duration: formatDuration(s.activeDurationSec),
            })}
          </span>
        )}
        {/* Sessions before v5.205.0 know their surahs only */}
        {!parts.length &&
          s.surahs.map((n) => (
            <span key={n} className={CHIP}>
              {nameOf(n)}
            </span>
          ))}
      </div>

      {parts.length > 0 && (
        <ul className="mt-2 space-y-1">
          {parts.map((p) => (
            <li key={p.surah} className="flex justify-between gap-3 text-xs text-white/75">
              <span className="min-w-0">
                {nameOf(p.surah)}
                <span className="text-white/60 tabular-nums">{rangeOf(p)}</span>
              </span>
              {/* With one surah this is the session's own time again */}
              {parts.length > 1 && (
                <span className="text-white/60 shrink-0">{formatDuration(p.sec)}</span>
              )}
            </li>
          ))}
        </ul>
      )}

      {tafsir.length > 0 && (
        <div className="mt-2 pt-2 border-t border-brand-border">
          <p className="text-white/70 text-[11px] font-bold flex items-center gap-1">
            <ChatBubbleBottomCenterTextIcon className="w-3.5 h-3.5" aria-hidden="true" />
            {t('quranAnalytics.sessions.tafsirOpened')}
          </p>
          <ul className="mt-1 space-y-1">
            {tafsir.map((v) => (
              <li
                key={`${v.surah}:${v.ayah}:${v.edition}`}
                className="flex justify-between gap-3 text-xs text-white/75"
              >
                <span className="min-w-0">
                  {nameOf(v.surah)}{' '}
                  <span className="text-white/60 tabular-nums">
                    {formatLocaleNumber(v.surah)}:{formatLocaleNumber(v.ayah)}
                  </span>{' '}
                  · {TAFSIRS.find((e) => e.id === v.edition)?.name ?? t('quranReader.tafsir')}
                </span>
                <span className="text-white/60 shrink-0">{formatDuration(v.sec)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {notes.length > 0 && (
        <div className="mt-2 pt-2 border-t border-brand-border">
          <p className="text-white/70 text-[11px] font-bold flex items-center gap-1">
            <PencilSquareIcon className="w-3.5 h-3.5" aria-hidden="true" />
            {t('quranAnalytics.sessions.notesWritten')}
          </p>
          <ul className="mt-1 space-y-1">
            {notes.map((n) => (
              <li
                key={`${n.surah}:${n.ayah}`}
                className="flex justify-between gap-3 text-xs text-white/75"
              >
                <span className="min-w-0">
                  {nameOf(n.surah)}{' '}
                  <span className="text-white/60 tabular-nums">
                    {formatLocaleNumber(n.surah)}:{formatLocaleNumber(n.ayah)}
                  </span>
                </span>
                <span className="text-white/60 shrink-0">{formatDuration(n.sec)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
