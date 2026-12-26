import type { AdminRole, AnsarDomain } from '../models/AdminAccount.js';
import ZikrRequest from '../models/ZikrRequest.js';
import { wordsIn } from '../utils/adminSearch.js';
import { listUsers } from './adminUsers.service.js';
import { listFeedback } from './feedback.service.js';
import { listAll } from './sadaqah.service.js';

type FoundKind = 'user' | 'donation' | 'zikr' | 'feedback';

/** One result of the panel's search. */
export interface Found {
  kind: FoundKind;
  /** The uid of a user, the id of anything else. */
  id: string;
  title: string;
  detail: string;
}

const EACH = 5;
const EXCERPT = 80;

const users = async (search: string): Promise<Found[]> =>
  (await listUsers({ search }, 1, EACH)).users.map((u) => ({
    kind: 'user',
    id: u.uid,
    title: u.displayName || [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email,
    detail: u.email,
  }));

const donations = async (search: string): Promise<Found[]> =>
  (await listAll({ search }, 1, EACH)).donations.map((d) => ({
    kind: 'donation',
    id: String(d._id),
    title: `${d.transactionId}, ৳${d.amount.toLocaleString('en-US')}`,
    detail: `${d.status}, ${d.isAnonymous ? 'anonymous' : d.donorName || d.email}`,
  }));

const zikrRequests = async (search: string): Promise<Found[]> =>
  (
    await ZikrRequest.find(wordsIn(search, ['name', 'userEmail']))
      .sort({ createdAt: -1 })
      .limit(EACH)
      .select('name status userEmail')
      .lean()
  ).map((z) => ({
    kind: 'zikr',
    id: String(z._id),
    title: z.name,
    detail: [z.status, z.userEmail].filter(Boolean).join(', '),
  }));

const feedback = async (search: string): Promise<Found[]> =>
  (await listFeedback({ search }, 1, EACH)).messages.map((f) => ({
    kind: 'feedback',
    id: String(f._id),
    title: f.name,
    detail: `${f.status}, ${f.message.replace(/\s+/g, ' ').trim().slice(0, EXCERPT)}`,
  }));

/**
 * The panel's search (admin audit N3): the newest few of each kind this admin
 * may open. What their own pages would refuse them is never looked up.
 */
export const find = async (
  search: string,
  role: AdminRole,
  ansarDomain: AnsarDomain | null
): Promise<Found[]> => {
  const servant = role === 'servant';
  const lists: Promise<Found[]>[] = [];
  if (servant) lists.push(users(search));
  if (servant || ansarDomain === 'sadaqah') lists.push(donations(search));
  if (servant || ansarDomain === 'general') lists.push(zikrRequests(search), feedback(search));
  return (await Promise.all(lists)).flat();
};
