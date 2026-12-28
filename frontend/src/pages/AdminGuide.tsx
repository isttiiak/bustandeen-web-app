import { AcademicCapIcon, BookOpenIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import { AdminTitle } from '../components/admin/adminParts.js';
import { BTN_SECONDARY, CARD } from '../components/bustanStyles.js';
import { PRACTICE, practiceLink, type PracticeArea } from '../practice/practiceMode.js';
import { useAdminStore } from '../store/useAdminStore.js';

const UNSURE = [
  'Leave it open and ask the Servant. Something that waits a day does no harm; a wrong email cannot be taken back.',
  'Never answer a question about what Islam allows, not even an easy one. Write that you will pass it on, and tell the Servant.',
  "Nobody at Bustandeen asks a person for a password, a PIN or a code. Never do it, and never share one person's details with another.",
  'Pressed the wrong button? Tell the Servant at once. They can reopen a donation or a request.',
];

const AREAS: Record<PracticeArea, { title: string; jobs: [name: string, text: string][] }> = {
  sadaqah: {
    title: 'Sadaqah',
    jobs: [
      [
        'Verify a donation',
        'First find it in the real bKash or Nagad statement: the same transaction ID, amount and day. Then press Verify, read the email and send it. The money now counts in the public totals.',
      ],
      [
        'Reject a donation',
        'Only when it is really not in the statement. Look again for a mistyped ID or another day first. Say in the email what was wrong, so that the donor can send it again.',
      ],
      [
        'Expenses',
        'Enter each real cost once, with its day and what it was for. Only the Servant can delete one.',
      ],
    ],
  },
  general: {
    title: 'General',
    jobs: [
      [
        'Zikr requests',
        'Open the source and compare the Arabic, the meaning and the number with it. No reliable source, no approval: reject it and say why. What you approve is in the library for everyone at once.',
      ],
      [
        'Feedback',
        'The oldest comes first. Answer kindly and briefly, and read it once more before you send. When one person wrote several times, tick the messages your reply answers; the rest stay open. A red mark says that the person has deleted their account. A team note is seen only by admins.',
      ],
      [
        'Reference checks',
        'Mark a reference only after you opened its source yourself. "Confirmed by a scholar" is only for a scholar who really confirmed it, with their name.',
      ],
      [
        'Broadcast',
        'A banner shows in the app as soon as you publish it, so check it in the preview. An update email you only prepare: the Servant sends it.',
      ],
      [
        'Moon sighting',
        "Enter a month only after the country's own committee has announced it, with a link to the announcement. It changes the Hijri date for everyone there.",
      ],
    ],
  },
};

const ACCOUNT = [
  'The panel signs you out 12 hours after you entered your password. What you were writing stays while the page is open.',
  'Before something goes out to people, such as an email, a banner or a moon record, the panel may ask for your password again.',
  'On a computer others use, press Log out when you are done.',
  'My account lists your latest sign-ins. If one was not you, change your password and tell the Servant.',
  'What you do here is kept in the audit log, with your name. That protects you too.',
];

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-white/90 marker:text-brand-emerald">
      {items.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );
}

const H2 = 'font-display text-lg font-bold text-white';

/** One page for a new Ansar (Q6): what each area does, and what to do when unsure. */
export default function AdminGuide() {
  const { role, ansarDomain } = useAdminStore();
  const areas = (['sadaqah', 'general'] as const).filter(
    (area) => role === 'servant' || area === ansarDomain
  );
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <Seo title="Guide" description="Internal dashboard." path="/admin/guide" index={false} />
      <AdminTitle
        icon={BookOpenIcon}
        title="Guide"
        subtitle="What an Ansar does here, and what to do when you are not sure."
      />

      <section className={`${CARD} space-y-3 p-4 sm:p-5`}>
        <h2 className={H2}>When you are not sure</h2>
        <List items={UNSURE} />
      </section>

      {areas.map((area) => (
        <section key={area} className={`${CARD} space-y-3 p-4 sm:p-5`}>
          <h2 className={H2}>{AREAS[area].title}</h2>
          <dl className="space-y-3">
            {AREAS[area].jobs.map(([name, text]) => (
              <div key={name}>
                <dt className="text-sm font-bold text-white">{name}</dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-white/90">{text}</dd>
              </div>
            ))}
          </dl>
          {!PRACTICE && (
            <a href={practiceLink(area)} target="_blank" rel="noreferrer" className={BTN_SECONDARY}>
              <AcademicCapIcon className="mr-2 h-5 w-5" aria-hidden="true" />
              Practise {AREAS[area].title}
            </a>
          )}
        </section>
      ))}
      {!PRACTICE && areas.length > 0 && (
        <p className="text-sm text-white/80">
          Practice opens in a new tab: the same screens with made-up people. Press every button
          there. Nothing is saved or sent.
        </p>
      )}

      <section className={`${CARD} space-y-3 p-4 sm:p-5`}>
        <h2 className={H2}>Your account</h2>
        <List items={ACCOUNT} />
      </section>
    </div>
  );
}
