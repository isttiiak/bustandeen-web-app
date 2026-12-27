import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  ArrowTopRightOnSquareIcon,
  ChatBubbleLeftEllipsisIcon,
  CheckBadgeIcon,
  CodeBracketIcon,
  ExclamationTriangleIcon,
  PencilSquareIcon,
  QuestionMarkCircleIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { CARD } from '../bustanStyles.js';
import { REF_PAGES, placeHref, type RefPage, type RefPlace } from '../../data/references/pages.js';
import { translateReference } from '../../utils/localeReference.js';
import { DESK_CHECK, type DeskResult, type RefKind } from '../../data/references/registry.js';
import {
  feedbackCheckPath,
  githubCheckUrl,
  type ManualStatus,
  type MappedReference,
} from '../../data/references/referenceExport.js';
import HadeethEncLink from '../HadeethEncLink.js';

const HELP_LINK =
  'inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-control border border-brand-border text-xs font-bold text-white/80 hover:text-white hover:border-brand-emerald/40 transition-colors';

export const KIND_KEYS: Record<RefKind, string> = {
  quran: 'references.kind.quran',
  hadith: 'references.kind.hadith',
  scholarly: 'references.kind.scholarly',
  fiqh: 'references.kind.fiqh',
  data: 'references.kind.data',
};

const KIND_FALLBACK: Record<RefKind, string> = {
  quran: 'Quran',
  hadith: 'Hadith',
  scholarly: 'Scholarly',
  fiqh: 'Fiqh position',
  data: 'Data source',
};

const DESK_TONE: Record<DeskResult, string> = {
  verified: 'border-brand-emerald/40 text-brand-emerald',
  corrected: 'border-brand-gold/50 text-brand-gold',
  weak: 'border-red-400/40 text-red-400',
  unverified: 'border-brand-border text-white/70',
};

const DESK_FALLBACK: Record<DeskResult, string> = {
  verified: 'Desk check: matches the source',
  corrected: 'Desk check: corrected in this audit',
  weak: 'Weak narration, shown as weak',
  unverified: 'Still being checked',
};

const MANUAL_FALLBACK: Record<ManualStatus, string> = {
  'source-verified': 'Checked at the source',
  'scholar-confirmed': 'Confirmed by a scholar',
  'needs-correction': 'Needs correction',
};

function DeskIcon({ result }: { result: DeskResult }) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  if (result === 'verified') return <CheckBadgeIcon className={cls} aria-hidden="true" />;
  if (result === 'corrected') return <PencilSquareIcon className={cls} aria-hidden="true" />;
  if (result === 'weak') return <ExclamationTriangleIcon className={cls} aria-hidden="true" />;
  return <QuestionMarkCircleIcon className={cls} aria-hidden="true" />;
}

/** The places a reference appears, grouped by screen, each linked. */
function WhereInApp({ entry, bn }: { entry: MappedReference; bn: boolean }) {
  const { t } = useTranslation();
  if (entry.places.length === 0) {
    return (
      <p className="text-xs text-white/70 leading-relaxed">
        <span className="text-white/60">{t('references.whereTitle', 'Where in the app')}: </span>
        {entry.codeNotes > 0
          ? t(
              'references.ruleOnly',
              'not quoted on a screen; it is the basis of a rule the app follows in its calculations.'
            )
          : t('references.notShown', 'not shown on any screen right now.')}
      </p>
    );
  }
  const groups = new Map<string, RefPlace[]>();
  for (const p of entry.places) groups.set(p.page, [...(groups.get(p.page) ?? []), p]);
  return (
    <div className="text-xs text-white/80 leading-relaxed">
      <p className="text-white/60 mb-1">{t('references.whereTitle', 'Where in the app')}:</p>
      <ul className="space-y-1.5 border-l-2 border-brand-emerald/30 pl-3">
        {[...groups].map(([key, places]) => {
          const page = REF_PAGES[key as keyof typeof REF_PAGES] as RefPage;
          const label = bn ? page.labelBn : page.label;
          return (
            <li key={key}>
              {page.path ? (
                <a
                  href={page.path}
                  className="font-bold text-brand-emerald underline underline-offset-2"
                >
                  {label}
                </a>
              ) : (
                <span className="font-bold text-white">{label}</span>
              )}
              <ul className="mt-0.5 space-y-0.5">
                {places.map((p) => {
                  const section = bn ? p.sectionBn : p.section;
                  // A deep link (a special day) names its own page: put it first.
                  const text = p.item
                    ? p.path
                      ? `${p.item} › ${section}`
                      : `${section} › ${p.item}`
                    : section;
                  // Opens the screen and highlights the citation there (text fragment).
                  const href = placeHref(
                    p,
                    bn && p.text ? translateReference(p.text, 'bn') : undefined
                  );
                  return (
                    <li
                      key={`${p.path ?? ''}${p.section}${p.item ?? ''}`}
                      className="text-white/75"
                    >
                      {href ? (
                        <a
                          href={href}
                          className="underline underline-offset-2 decoration-brand-gold/50 hover:text-white hover:decoration-brand-gold"
                          title={
                            p.text
                              ? t(
                                  'references.highlightHint',
                                  'Opens the screen with “{{text}}” highlighted',
                                  {
                                    text: p.text,
                                  }
                                )
                              : undefined
                          }
                        >
                          {text}
                        </a>
                      ) : (
                        text
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function ReferenceCard({ entry }: { entry: MappedReference }) {
  const { t, i18n } = useTranslation();
  const bn = i18n.language === 'bn';
  const manual = entry.manual;

  return (
    <li className={`${CARD} p-4 space-y-2.5`} id={`ref-${entry.id.replace(/[^a-z0-9-]/gi, '-')}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {entry.url ? (
            <>
              <a
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white font-bold text-sm underline underline-offset-2 decoration-brand-gold/50 hover:decoration-brand-gold inline-flex items-center gap-1"
              >
                {entry.citation}
                <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
              <HadeethEncLink
                url={entry.url}
                lang={i18n.language}
                className="text-brand-gold text-xs underline underline-offset-2"
              />
            </>
          ) : (
            <p className="text-white font-bold text-sm">{entry.citation}</p>
          )}
          {entry.grade && entry.kind !== 'quran' && (
            <p className="text-white/70 text-xs mt-0.5">
              {t('references.grade', 'Grade')}: {entry.grade}
            </p>
          )}
        </div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-white/70 border border-brand-border rounded-full px-2 py-0.5">
          {t(KIND_KEYS[entry.kind], KIND_FALLBACK[entry.kind])}
        </span>
      </div>

      <p className="text-white/85 text-sm leading-relaxed">
        <span className="text-white/60">{t('references.purpose', 'Used for')}: </span>
        {entry.purpose}
      </p>

      <WhereInApp entry={entry} bn={bn} />

      <div className="flex flex-wrap gap-2">
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-bold rounded-full border px-2 py-0.5 ${DESK_TONE[entry.desk]}`}
        >
          <DeskIcon result={entry.desk} />
          {t(`references.desk.${entry.desk}`, DESK_FALLBACK[entry.desk])}
          <span className="font-normal text-white/60">· {entry.deskDate ?? DESK_CHECK.date}</span>
        </span>
        {entry.apiCheck && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold rounded-full border border-brand-border text-white/80 px-2 py-0.5">
            <CheckBadgeIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {t('references.apiChip', 'sunnah.com API check')}
            <span className="font-normal text-white/60">· {entry.apiCheck}</span>
          </span>
        )}
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-bold rounded-full border px-2 py-0.5 ${
            manual
              ? manual.status === 'needs-correction'
                ? 'border-red-400/40 text-red-400'
                : 'border-brand-emerald/40 text-brand-emerald'
              : 'border-dashed border-brand-border text-white/60'
          }`}
        >
          <UserIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {manual
            ? `${t(`references.manual.${manual.status}`, MANUAL_FALLBACK[manual.status])} · ${manual.by} · ${manual.date}`
            : t('references.manual.none', 'Manual check: not yet')}
        </span>
      </div>

      {(entry.deskNote || manual?.note) && (
        <div className="text-xs text-white/70 leading-relaxed space-y-1 border-t border-brand-border/60 pt-2">
          {entry.deskNote && <p>{entry.deskNote}</p>}
          {manual?.note && (
            <p>
              <span className="text-white/60">{t('references.manualNote', 'Manual note')}: </span>
              {manual.note}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-brand-border/60 pt-2">
        <span className="text-xs text-white/70">
          {t('references.help.cardLead', 'Checked it at the source?')}
        </span>
        <a
          href={githubCheckUrl(entry)}
          target="_blank"
          rel="noopener noreferrer"
          className={HELP_LINK}
          aria-label={t('references.help.githubAria', 'Report a check of {{citation}} on GitHub', {
            citation: entry.citation,
          })}
        >
          <CodeBracketIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          {t('references.help.github', 'On GitHub')}
        </a>
        <Link
          to={feedbackCheckPath(entry.id)}
          className={HELP_LINK}
          aria-label={t(
            'references.help.feedbackAria',
            'Report a check of {{citation}} through the feedback form',
            { citation: entry.citation }
          )}
        >
          <ChatBubbleLeftEllipsisIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          {t('references.help.feedback', 'Feedback form')}
        </Link>
      </div>
    </li>
  );
}
