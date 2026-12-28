import mongoose from 'mongoose';
import FeedbackMessage, {
  IFeedbackMessage,
  FeedbackLang,
  FeedbackStatus,
} from '../models/FeedbackMessage.js';
import { sendMail, EmailSender } from './email.service.js';
import {
  answeredMessagesText,
  feedbackNotifyAdminEmail,
  feedbackReceivedText,
  RECEIVED_SUBJECT,
  REPLY_SUBJECT,
  toSimpleHtml,
} from './feedbackEmail.templates.js';
import {
  CALENDAR_REQUEST_CATEGORY,
  LANGUAGE_REQUEST_CATEGORY,
} from '../validation/feedback.schemas.js';
import { wordsIn } from '../utils/adminSearch.js';
import { httpError } from '../utils/httpError.js';

const REVIEW_INBOX = process.env.FEEDBACK_REVIEW_EMAIL ?? 'ansar@bustandeen.com';
const feedbackMessageId = (id: string): string => `<feedback-${id}@bustandeen.com>`;

export interface SubmitFeedbackInput {
  name: string;
  email: string;
  message: string;
  category: string[];
  kind: 'feedback' | 'contact';
  lang: FeedbackLang;
}

export const submitFeedback = async (
  input: SubmitFeedbackInput,
  ipAddress: string,
  userId: string | null
): Promise<IFeedbackMessage> => {
  const _id = new mongoose.Types.ObjectId();
  const emailMessageId = feedbackMessageId(_id.toString());

  const doc = await FeedbackMessage.create({
    _id,
    name: input.name.trim(),
    email: input.email.trim(),
    message: input.message.trim(),
    category: input.category,
    kind: input.kind,
    lang: input.lang,
    userId,
    ipAddress,
    emailMessageId,
  });

  // Confirmation to the sender establishes the thread; admin-notify is a
  // separate, fixed internal email — both best-effort, never block the
  // submission response on either.
  const receivedText = feedbackReceivedText(doc.kind, doc.lang);
  await sendMail({
    to: doc.email,
    subject: RECEIVED_SUBJECT(doc.kind, doc._id.toString(), doc.lang),
    text: receivedText,
    html: toSimpleHtml(receivedText),
    from: 'ansar',
    messageId: emailMessageId,
  });

  await sendMail({
    to: REVIEW_INBOX,
    from: 'ansar',
    ...feedbackNotifyAdminEmail(doc, doc._id.toString()),
  });

  return doc;
};

/**
 * A language request from the static pages' globe menu: stored in the
 * Feedback inbox (category "Language request") with no name or email, so
 * there is no confirmation email and nothing to reply to. The review inbox
 * is still told.
 */
export const submitLanguageRequest = async (
  language: string,
  ipAddress: string,
  userId: string | null
): Promise<IFeedbackMessage> => {
  const doc = await FeedbackMessage.create({
    name: 'Website visitor',
    email: '',
    message: `Language request: ${language.trim()}`,
    category: [LANGUAGE_REQUEST_CATEGORY],
    kind: 'feedback',
    userId,
    ipAddress,
  });
  await sendMail({
    to: REVIEW_INBOX,
    from: 'ansar',
    ...feedbackNotifyAdminEmail(doc, doc._id.toString()),
  });
  return doc;
};

/** English name of a country code, for the inbox (the code alone if unknown). */
const countryLabel = (code: string): string => {
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'region' }).of(code);
    return name && name !== code ? `${name} (${code})` : code;
  } catch {
    return code;
  }
};

/** A country's government holidays and national days, asked for from the calendar. */
export const submitCalendarRequest = async (
  country: string,
  ipAddress: string,
  userId: string | null
): Promise<IFeedbackMessage> => {
  const doc = await FeedbackMessage.create({
    name: 'Website visitor',
    email: '',
    message: `Calendar request: ${countryLabel(country)}, government holidays and national days`,
    category: [CALENDAR_REQUEST_CATEGORY],
    kind: 'feedback',
    userId,
    ipAddress,
  });
  await sendMail({
    to: REVIEW_INBOX,
    from: 'ansar',
    ...feedbackNotifyAdminEmail(doc, doc._id.toString()),
  });
  return doc;
};

export interface FeedbackListResult {
  messages: IFeedbackMessage[];
  /** By message id: how many other open messages came from the same address. */
  moreOpen: Record<string, number>;
  total: number;
  page: number;
  limit: number;
}

/** Two kinds arrive without a person behind them: a language and a calendar
 *  request, stored as feedback under their own category. */
export type FeedbackType = 'feedback' | 'contact' | 'language' | 'calendar';

const TYPE_FILTERS = new Map<FeedbackType, Record<string, unknown>>([
  [
    'feedback',
    {
      kind: 'feedback',
      category: { $nin: [LANGUAGE_REQUEST_CATEGORY, CALENDAR_REQUEST_CATEGORY] },
    },
  ],
  ['contact', { kind: 'contact' }],
  ['language', { category: LANGUAGE_REQUEST_CATEGORY }],
  ['calendar', { category: CALENDAR_REQUEST_CATEGORY }],
]);

export const isFeedbackType = (v: unknown): v is FeedbackType =>
  TYPE_FILTERS.has(v as FeedbackType);

export interface FeedbackListFilter {
  status?: FeedbackStatus;
  type?: FeedbackType;
  /** Words in the name, the email, the message, our answers or the note. */
  search?: string;
  id?: string;
}

/** The same address, whatever its capitals. */
const SAME_ADDRESS = { locale: 'en', strength: 2 } as const;
const MOST_TOGETHER = 20;

/** One query for a whole page of messages. Only those that have others are named. */
const moreOpenOf = async (messages: IFeedbackMessage[]): Promise<Record<string, number>> => {
  const emails = [...new Set(messages.map((m) => m.email).filter(Boolean))];
  if (emails.length === 0) return {};
  const counts = await FeedbackMessage.aggregate<{ _id: string; open: number }>([
    { $match: { status: 'open', email: { $in: emails } } },
    { $group: { _id: { $toLower: '$email' }, open: { $sum: 1 } } },
  ]).collation(SAME_ADDRESS);
  const openOf = new Map(counts.map((c) => [c._id, c.open]));
  return Object.fromEntries(
    messages
      .filter((m) => m.email)
      .map((m) => {
        const others = (openOf.get(m.email.toLowerCase()) ?? 0) - (m.status === 'open' ? 1 : 0);
        return [m._id.toString(), Math.min(others, MOST_TOGETHER)] as const;
      })
      .filter(([, others]) => others > 0)
  );
};

const SEARCH_FIELDS = ['name', 'email', 'message', 'replies.body', 'adminNote'];

export const listFeedback = async (
  { status, type, search, id }: FeedbackListFilter,
  page: number,
  limit: number,
  sort: 'newest' | 'oldest' = 'newest'
): Promise<FeedbackListResult> => {
  const order = sort === 'oldest' ? 1 : -1;
  const filter = {
    ...(status && { status: { $eq: status } }),
    ...(type && TYPE_FILTERS.get(type)),
    ...(id && { _id: { $eq: id } }),
    ...(search && wordsIn(search, SEARCH_FIELDS)),
  };
  const [messages, total] = await Promise.all([
    FeedbackMessage.find(filter)
      .sort({ createdAt: order, _id: order })
      .skip((page - 1) * limit)
      .limit(limit),
    FeedbackMessage.countDocuments(filter),
  ]);
  return { messages, moreOpen: await moreOpenOf(messages), total, page, limit };
};

/** The other open messages from the address this one came from, oldest first. By
 *  address, not by account: the address is where the answer goes. */
export const openFromSameSender = async (id: string): Promise<IFeedbackMessage[]> => {
  const doc = await FeedbackMessage.findById(id);
  if (!doc) throw httpError(404, 'Feedback message not found');
  if (!doc.email) return [];
  return FeedbackMessage.find({ email: doc.email, status: 'open', _id: { $ne: doc._id } })
    .collation(SAME_ADDRESS)
    .sort({ createdAt: 1, _id: 1 })
    .limit(MOST_TOGETHER);
};

/** One email, in the conversation of `id`. `also`: other open messages of the same
 *  person that it answers too; they are listed below the text. */
export const replyToFeedback = async (
  id: string,
  body: string,
  repliedBy: string,
  sender: EmailSender = 'ansar',
  also: string[] = []
): Promise<IFeedbackMessage> => {
  const doc = await FeedbackMessage.findById(id);
  if (!doc) throw httpError(404, 'Feedback message not found');
  // Anonymised when the sender deleted their account (user.service deleteAccount).
  if (!doc.email)
    throw httpError(
      400,
      'No address to reply to: the sender deleted their account, or sent a language request without an email.'
    );

  const others = also.length
    ? await FeedbackMessage.find({ _id: { $in: also }, email: doc.email, status: 'open' })
        .collation(SAME_ADDRESS)
        .sort({ createdAt: 1, _id: 1 })
    : [];
  // Nothing is sent when a colleague was faster, or the message is someone else's.
  if (others.length !== also.length)
    throw httpError(
      409,
      'One of the chosen messages was already answered or is gone. Nothing was sent. Load the page again and choose once more.'
    );
  const answered = [doc, ...others].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const text = others.length
    ? `${body}\n\n${answeredMessagesText(
        answered.map((m) => m.message),
        doc.lang
      )}`
    : body;

  const messageId = await sendMail({
    to: doc.email,
    subject: REPLY_SUBJECT(doc.kind, doc._id.toString(), doc.lang),
    text,
    html: toSimpleHtml(text),
    from: sender,
    inReplyTo: doc.emailMessageId ?? undefined,
    references: doc.emailMessageId ?? undefined,
  });
  if (!messageId) {
    throw httpError(502, 'Send failed — check System & ops health for the logged error.');
  }

  const sentAt = new Date();
  await FeedbackMessage.updateMany(
    // Not one whose sender deleted their account while the email went out.
    { _id: { $in: answered.map((m) => m._id) }, email: { $ne: '' } },
    {
      $set: { status: 'replied', repliedAt: sentAt, repliedBy },
      $push: { replies: { body, sentAt, sentBy: repliedBy } },
    },
    { runValidators: true }
  );
  return (await FeedbackMessage.findById(doc._id)) ?? doc;
};

/**
 * For when the admin actually replied from the Zoho mail app directly
 * instead of this panel — no email is sent here (it already went out), this
 * only syncs the tracked status so the item stops showing as open.
 */
export const markRepliedExternally = async (
  id: string,
  repliedBy: string
): Promise<IFeedbackMessage> => {
  const doc = await FeedbackMessage.findById(id);
  if (!doc) throw httpError(404, 'Feedback message not found');

  doc.status = 'replied';
  doc.repliedAt = new Date();
  doc.repliedBy = repliedBy;
  await doc.save();
  return doc;
};

/** The team's own note on a message. Empty removes it. */
export const setFeedbackNote = async (id: string, note: string): Promise<IFeedbackMessage> => {
  const doc = await FeedbackMessage.findByIdAndUpdate(
    id,
    { $set: { adminNote: note || null } },
    { returnDocument: 'after', runValidators: true }
  );
  if (!doc) throw httpError(404, 'Feedback message not found');
  return doc;
};

export const archiveFeedback = async (id: string): Promise<IFeedbackMessage> => {
  const doc = await FeedbackMessage.findByIdAndUpdate(
    id,
    { status: 'archived' },
    { returnDocument: 'after' }
  );
  if (!doc) throw httpError(404, 'Feedback message not found');
  return doc;
};

export const deleteFeedback = async (id: string): Promise<void> => {
  const doc = await FeedbackMessage.findByIdAndDelete(id);
  if (!doc) throw httpError(404, 'Feedback message not found');
};

export const countOpenFeedback = async (): Promise<number> =>
  FeedbackMessage.countDocuments({ status: 'open' });
