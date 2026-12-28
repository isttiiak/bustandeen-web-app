import type { AdminAnnouncement } from '../hooks/useAdminAnnouncements.js';
import type { AdminFeedbackMessage } from '../hooks/useAdminFeedback.js';
import type { AdminMoonSighting } from '../hooks/useAdminMoonSighting.js';
import type { AdminReferenceChecks } from '../hooks/useReferenceChecks.js';
import type { UpdateEmailCampaignSummary } from '../hooks/useAdminUpdateEmails.js';
import type { ReplyTemplate } from '../hooks/useReplyTemplates.js';
import type { ZikrRequest } from '../hooks/useZikrRequests.js';
import type { Donation, SadaqahExpense } from '../types/api.js';
import { findLibraryZikr } from '../utils/zikrLibrary.js';

/** The team in practice mode. Every address here ends in .example: none of
 *  them can belong to anyone. */
export const ME = 'you@practice.example';
const SERVANT = 'servant@practice.example';

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
/** Like a database id: the panel's links accept only this form. */
export const practiceId = (kind: string, n: number) => kind + String(n).padStart(23, '0');

const donation = (n: number, d: Partial<Donation> & { hours: number }): Donation => {
  const { hours, ...rest } = d;
  return {
    _id: practiceId('d', n),
    donorName: null,
    onBehalfOf: null,
    email: `donor${n}@practice.example`,
    phone: `0170000000${n}`,
    paymentMethod: 'bkash',
    transactionId: `PRACTICE${n}`,
    amount: 500,
    transactionDate: hoursAgo(hours + 1),
    message: null,
    showNamePublicly: false,
    isAnonymous: false,
    userId: null,
    status: 'pending',
    verifiedAt: null,
    verifiedBy: null,
    rejectionReason: null,
    createdAt: hoursAgo(hours),
    updatedAt: hoursAgo(hours),
    ...rest,
  };
};

const request = (n: number, r: Partial<ZikrRequest> & { name: string; hours: number }) => {
  const { hours, ...rest } = r;
  return {
    _id: practiceId('a', n),
    userId: `practice${n}`,
    userEmail: `person${n}@practice.example`,
    status: 'pending' as const,
    userAcknowledged: false,
    createdAt: hoursAgo(hours),
    ...rest,
  };
};

const message = (
  n: number,
  m: Partial<AdminFeedbackMessage> & { name: string; message: string; hours: number }
): AdminFeedbackMessage => {
  const { hours, ...rest } = m;
  return {
    _id: practiceId('f', n),
    email: `writer${n}@practice.example`,
    category: [],
    kind: 'feedback',
    userId: null,
    status: 'open',
    createdAt: hoursAgo(hours),
    ...rest,
  };
};

/** Never a text written for practice: the checked one the app itself shows. */
const fromLibrary = (name: string) => {
  const item = findLibraryZikr(name);
  return (
    item && {
      arabic: item.arabic,
      meaning: item.meaning,
      source: item.source,
      sourceUrl: item.sourceUrl,
    }
  );
};

/** Fresh for every page load, so "Start over" is a reload. */
export const practiceData = () => ({
  donations: [
    donation(1, {
      hours: 52,
      donorName: 'Practice Donor',
      amount: 1500,
      message: 'Please make dua for my parents.',
    }),
    donation(2, { hours: 20, isAnonymous: true, paymentMethod: 'nagad', amount: 300 }),
    donation(3, { hours: 3, donorName: 'Second Donor', onBehalfOf: 'Their mother', amount: 5000 }),
    donation(4, {
      hours: 200,
      donorName: 'Earlier Donor',
      status: 'verified',
      verifiedAt: hoursAgo(190),
      verifiedBy: SERVANT,
    }),
    donation(5, {
      hours: 300,
      donorName: 'Wrong Number',
      transactionId: 'NOTFOUND5',
      status: 'rejected',
      verifiedBy: SERVANT,
    }),
  ],
  expenses: [
    {
      _id: practiceId('e', 1),
      date: hoursAgo(240),
      amount: 900,
      description: 'Hosting (practice)',
      createdBy: SERVANT,
      createdAt: hoursAgo(240),
      updatedAt: hoursAgo(240),
    },
  ] as SadaqahExpense[],
  requests: [
    request(1, {
      hours: 70,
      name: 'SubhanAllah wa bihamdihi',
      ...fromLibrary('SubhanAllah wa bihamdihi'),
      wantsAudio: true,
    }),
    request(2, { hours: 26, name: 'A zikr without a source', meaning: 'I saw this in a post' }),
    request(3, {
      hours: 5,
      name: 'Subhan Allah',
      ...fromLibrary('SubhanAllah'),
      possibleDuplicateOf: { _id: practiceId('b', 1), name: 'SubhanAllah' },
      possibleDuplicateOfModel: 'GlobalZikrLibraryItem',
    }),
  ] as ZikrRequest[],
  messages: [
    message(1, {
      hours: 60,
      name: 'Practice Writer',
      category: ['Bug'],
      message: 'Assalamu alaikum. The counter went back to zero after I closed the app.',
    }),
    // The same person again: both can be answered in one email.
    message(5, {
      hours: 50,
      name: 'Practice Writer',
      email: 'writer1@practice.example',
      category: ['Idea'],
      message: 'One more thing: could the counter have a larger button?',
    }),
    message(2, {
      hours: 30,
      name: 'Someone With A Question',
      kind: 'contact',
      message: 'Is it allowed to combine two prayers when I travel for work every week?',
    }),
    message(3, {
      hours: 4,
      name: 'Kind Person',
      category: ['Other'],
      message: 'JazakAllahu khairan for the app. No answer needed.',
    }),
    message(4, {
      hours: 400,
      name: 'Earlier Writer',
      category: ['Idea'],
      message: 'Please add a larger text size.',
      status: 'replied',
      repliedBy: SERVANT,
      repliedAt: hoursAgo(380),
      replies: [
        {
          body: 'Wa alaikum assalam. Thank you, we wrote it down.',
          sentAt: hoursAgo(380),
          sentBy: SERVANT,
        },
      ],
    }),
  ],
  templates: [
    {
      _id: practiceId('c', 1),
      title: 'Thank you',
      en: 'Assalamu alaikum {{name}},\n\nThank you for writing to us. JazakAllahu khairan.',
      bn: 'আসসালামু আলাইকুম {{name}},\n\nআমাদের লেখার জন্য ধন্যবাদ। জাযাকাল্লাহু খাইরান।',
    },
  ] as ReplyTemplate[],
  announcements: [
    {
      _id: practiceId('b', 2),
      title: 'A practice banner',
      body: 'Only this practice page has it.',
      active: true,
      createdBy: SERVANT,
      createdAt: hoursAgo(100),
    },
  ] as AdminAnnouncement[],
  campaigns: [] as (UpdateEmailCampaignSummary & { body: string })[],
  moon: [] as AdminMoonSighting[],
  checks: {} as AdminReferenceChecks,
});
