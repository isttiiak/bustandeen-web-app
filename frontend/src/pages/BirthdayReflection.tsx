import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  HeartIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';
import AnimatedBackground from '../components/AnimatedBackground.js';
import ReportReference from '../components/ReportReference.js';
import Seo from '../components/Seo.js';
import {
  BTN_PRIMARY,
  BTN_QUIET,
  CARD,
  REF_LINK,
  SECTION_TITLE,
} from '../components/bustanStyles.js';
import { DuaHandsIcon, LeafIcon, Star8Icon } from '../components/icons/IslamicIcons.js';
import { ARABIC_STYLE, INPUT, LibraryHero } from '../components/library/libraryParts.js';
import { BIRTHDAY_ARABIC, BIRTHDAY_REFS } from '../data/birthday.js';
import { useBirthday } from '../hooks/useBirthday.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useUiStore } from '../store/useUiStore.js';
import {
  NOTE_MAX,
  readBirthdayNotes,
  saveBirthdayNotes,
  type Birthday,
  type LifeStage,
} from '../utils/birthday.js';
import { formatLocaleDate, formatLocaleNumber } from '../utils/localeDate.js';
import { translateReference } from '../utils/localeReference.js';
import HadeethEncLink from '../components/HadeethEncLink.js';

type SvgIcon = (p: { className?: string }) => ReactNode;

function Section({ Icon, title, children }: { Icon: SvgIcon; title: string; children: ReactNode }) {
  return (
    <section className={`${CARD} p-5`}>
      <h2 className={`${SECTION_TITLE} mb-3`}>
        <Icon className="w-5 h-5 shrink-0 text-brand-gold" />
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A meaning in plain words with the ayah or hadith it rests on. */
function Sourced({
  source,
  excerpt = false,
  about,
  children,
}: {
  source: keyof typeof BIRTHDAY_REFS;
  /** Part of an ayah, so the link says "From". */
  excerpt?: boolean;
  /** What the source is for, when it covers only part of the sentence. */
  about?: string;
  children: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const ref = BIRTHDAY_REFS[source];
  const text = translateReference(ref.text, i18n.language);
  return (
    <div>
      <p className="text-white/80 text-sm leading-relaxed">{children}</p>
      <a href={ref.url} target="_blank" rel="noopener noreferrer" className={REF_LINK}>
        {about && `${about}: `}
        {excerpt ? t('birthday.fromRef', 'From {{ref}}', { ref: text }) : text}
      </a>
      <HadeethEncLink url={ref.url} lang={i18n.language} />
    </div>
  );
}

function Arabic({ of }: { of: keyof typeof BIRTHDAY_ARABIC }) {
  return (
    <p
      lang="ar"
      dir="rtl"
      style={ARABIC_STYLE}
      className="text-white text-2xl leading-[2.1] text-center mb-2"
    >
      {BIRTHDAY_ARABIC[of].text}
    </p>
  );
}

/** The one part that changes with age. Encouragement only: it never says that a time has passed. */
function StageCard({ stage }: { stage: LifeStage }) {
  const { t } = useTranslation();
  if (stage === 'forty')
    return (
      <Section Icon={Star8Icon} title={t('birthday.forty.title', 'A dua for the age of forty')}>
        <Arabic of="forty" />
        <div className="space-y-4">
          <Sourced source="forty" excerpt>
            {t('birthday.forty.dua')}
          </Sourced>
          <Sourced source="fortyNext" excerpt>
            {t('birthday.forty.next')}
          </Sourced>
        </div>
      </Section>
    );
  const young = stage === 'young';
  return (
    <Section
      Icon={Star8Icon}
      title={
        young
          ? t('birthday.young.title', 'Your strong years')
          : t('birthday.later.title', 'Your best deeds can still be ahead')
      }
    >
      <div className="space-y-4">
        {young ? (
          <>
            <Sourced source="shade">{t('birthday.young.shade')}</Sourced>
            <Sourced source="closer">{t('birthday.young.closer')}</Sourced>
          </>
        ) : (
          <>
            <Sourced source="revelation">{t('birthday.later.revelation')}</Sourced>
            <Sourced source="itikaf">{t('birthday.later.itikaf')}</Sourced>
            <Sourced source="umar" about={t('birthday.later.umarRefFor')}>
              {t('birthday.later.umar')}
            </Sourced>
          </>
        )}
        <p className="text-brand-emerald text-sm font-semibold leading-relaxed">
          {young ? t('birthday.young.close') : t('birthday.later.close')}
        </p>
      </div>
    </Section>
  );
}

/** Two private lines, kept in this browser only (utils/birthday.ts). */
function Notes({ uid, stage }: { uid: string; stage: LifeStage }) {
  const { t } = useTranslation();
  const [notes, setNotes] = useState(() => readBirthdayNotes(uid));
  const [status, setStatus] = useState<'idle' | 'saved' | 'failed'>('idle');
  const save = (e: FormEvent) => {
    e.preventDefault();
    setStatus(saveBirthdayNotes(uid, notes) ? 'saved' : 'failed');
  };
  const field = (key: keyof typeof notes, label: string, placeholder: string) => (
    <label className="block">
      <span className="block text-white/80 text-sm font-semibold mb-1.5">{label}</span>
      <textarea
        rows={3}
        maxLength={NOTE_MAX}
        value={notes[key]}
        placeholder={placeholder}
        onChange={(e) => {
          setNotes((n) => ({ ...n, [key]: e.target.value }));
          setStatus('idle');
        }}
        className={INPUT}
      />
    </label>
  );
  return (
    <form onSubmit={save} className="mt-4 space-y-4">
      {field(
        'thanks',
        t('birthday.look.thanksLabel', 'What am I thankful for from this year?'),
        t('birthday.look.thanksHint', 'A few words are enough')
      )}
      {field(
        'intention',
        t('birthday.look.intentionLabel', 'One good thing to keep doing this year'),
        t(`birthday.look.intentionHint.${stage}`)
      )}
      <div className="flex items-center justify-between gap-3">
        <p
          role="status"
          className={`flex items-start gap-1.5 text-xs leading-relaxed ${
            status === 'failed' ? 'text-red-400' : 'text-white/70'
          }`}
        >
          <LockClosedIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          {status === 'saved'
            ? t('birthday.look.saved', 'Saved on this device')
            : status === 'failed'
              ? t('birthday.look.failed', 'This browser did not let us save it.')
              : t(
                  'birthday.look.private',
                  "Stays on this device only. Clearing the site's data removes it."
                )}
        </p>
        <button type="submit" className={`${BTN_PRIMARY} min-h-[44px] shrink-0`}>
          {t('birthday.look.save', 'Save')}
        </button>
      </div>
    </form>
  );
}

/** "Friday, 25 December", day first in both languages. */
function dayName(day: string): string {
  const d = new Date(`${day}T12:00:00`);
  const dayMonth = `${formatLocaleNumber(d.getDate())} ${formatLocaleDate(d, { month: 'long' })}`;
  return `${formatLocaleDate(d, { weekday: 'long' })}, ${dayMonth}`;
}

function Reflection({ birthday, uid }: { birthday: Birthday; uid: string }) {
  const { t } = useTranslation();
  const reminder = useUiStore((s) => s.birthdayReminder);
  const setReminder = useUiStore((s) => s.setBirthdayReminder);
  const { stage } = birthday;
  const when = { date: dayName(birthday.date), age: formatLocaleNumber(birthday.age) };
  return (
    <>
      <LibraryHero
        Icon={LeafIcon}
        title={t('birthday.title', 'Another year of life, alhamdulillah')}
        subtitle={
          birthday.isToday
            ? t('birthday.today', '{{date}}. You are {{age}} today.', when)
            : t('birthday.past', '{{date}}. You turned {{age}}.', when)
        }
      >
        <p className="text-white/70 text-xs leading-relaxed max-w-md mx-auto">
          {t('birthday.note')}
        </p>
      </LibraryHero>

      <StageCard stage={stage} />

      <Section Icon={LeafIcon} title={t('birthday.thank.title', 'Thank Allah')}>
        <Arabic of="thanks" />
        <Sourced source="thanks" excerpt>
          {t('birthday.thank.meaning')}
        </Sourced>
      </Section>

      <Section Icon={DuaHandsIcon} title={t('birthday.parents.title', 'Dua for your parents')}>
        <Arabic of="parents" />
        <Sourced source="parents" excerpt>
          {t('birthday.parents.meaning')}
        </Sourced>
      </Section>

      <Section
        Icon={(p) => <ClockIcon {...p} aria-hidden="true" />}
        title={t('birthday.look.title', 'Look back, look ahead')}
      >
        <Arabic of="ahead" />
        <Sourced source="ahead" excerpt>
          {t('birthday.look.meaning')}
        </Sourced>
        <Notes key={uid} uid={uid} stage={stage} />
        <div className="mt-5">
          <Sourced source="longLife">{t('birthday.look.longLife')}</Sourced>
        </div>
      </Section>

      <Link
        to="/sadaqah"
        className={`${CARD} flex items-center gap-3 p-4 hover:border-brand-gold/40 transition-colors`}
      >
        <HeartIcon className="w-6 h-6 shrink-0 text-brand-gold" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-white font-bold text-sm">
            {t('birthday.sadaqah', 'Give sadaqah')}
          </span>
          <span className="block text-white/70 text-xs leading-relaxed mt-0.5">
            {t(
              'birthday.sadaqahSub',
              'Not a birthday charity. Just the sadaqah we give on any day.'
            )}
          </span>
        </span>
        <ChevronRightIcon className="w-4 h-4 shrink-0 text-white/60" aria-hidden="true" />
      </Link>

      <details className={`${CARD} group px-4`}>
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-semibold text-white/80 [&::-webkit-details-marker]:hidden">
          {t('birthday.why.title', 'Why is this page so quiet?')}
          <ChevronDownIcon
            className="w-4 h-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </summary>
        <p className="pb-4 text-white/75 text-sm leading-relaxed">{t('birthday.why.text')}</p>
      </details>

      <div className="text-center space-y-1">
        <p role="status" className="text-white/70 text-xs">
          {!reminder && t('birthday.isOff', 'The reminder is off. Home will not show it.')}
        </p>
        <button
          type="button"
          onClick={() => setReminder(!reminder)}
          className={`${BTN_QUIET} min-h-[44px]`}
        >
          {reminder
            ? t('birthday.off', 'Turn off this reminder')
            : t('birthday.on', 'Turn the reminder back on')}
        </button>
      </div>

      <ReportReference what="Birthday page" />
    </>
  );
}

/**
 * What the Home card opens on the person's birth date, and any day after it from Profile.
 * Not a celebration: no greeting, no act of worship tied to the date, nothing to tick off.
 * The sources, and what was left out on purpose: data/birthday.ts.
 */
export default function BirthdayReflection() {
  const { t } = useTranslation();
  const uid = useAuthStore((s) => s.user?.uid);
  const { birthday, isLoading } = useBirthday();
  const title = t('birthday.title', 'Another year of life, alhamdulillah');
  return (
    <AnimatedBackground variant="dark">
      <Seo title={title} description={title} path="/birthday" index={false} />
      <div className="p-4 sm:p-6 lg:p-8 pb-16">
        <div className="max-w-2xl mx-auto space-y-5">
          {birthday && uid ? (
            <Reflection birthday={birthday} uid={uid} />
          ) : (
            !isLoading && (
              <LibraryHero
                Icon={LeafIcon}
                title={t('birthday.none.title', 'No birth date yet')}
                subtitle={t('birthday.none.text')}
              >
                <Link to="/profile" className={`${BTN_PRIMARY} min-h-[44px]`}>
                  {t('birthday.none.open', 'Open Profile')}
                </Link>
              </LibraryHero>
            )
          )}
        </div>
      </div>
    </AnimatedBackground>
  );
}
