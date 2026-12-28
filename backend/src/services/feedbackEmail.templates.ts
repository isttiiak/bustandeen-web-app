import type { SendMailOptions } from './email.service.js';
import { escapeHtml, toSimpleHtml } from './sadaqahEmail.templates.js';
import { SIGN_OFF, SIGN_OFF_BN } from './emailBrand.js';
import type { FeedbackLang } from '../models/FeedbackMessage.js';

export { toSimpleHtml };

interface FeedbackData {
  name: string;
  email: string;
  message: string;
  category: string[];
  kind: 'feedback' | 'contact';
}

/**
 * Short, human-visible discriminator derived from the document's own
 * ObjectId. Without this, every submission of the same `kind` produces a
 * byte-identical subject line — Gmail/Outlook group conversations by
 * (normalized subject + participants) when there's no In-Reply-To/References
 * linking them elsewhere, so two unrelated feedback submissions from the same
 * user silently merge into one thread. Including the ref in every subject
 * (received, reply, and the admin-notify copy) keeps each submission's
 * conversation distinct end to end.
 */
const feedbackRef = (id: string): string => id.slice(-6).toUpperCase();

/** Fixed notification to the review inbox — mirrors zikrRequestNotifyAdminEmail. */
export const feedbackNotifyAdminEmail = (
  d: FeedbackData,
  feedbackId: string
): Omit<SendMailOptions, 'to'> => {
  const lines = [
    `A new ${d.kind} message was submitted.`,
    ``,
    d.email ? `From: ${d.name} <${d.email}>` : `From: ${d.name} (no email given)`,
    d.category.length ? `Category: ${d.category.join(', ')}` : null,
    ``,
    d.message,
    ``,
    `Reply from https://bustandeen.com/admin/feedback`,
  ].filter((l): l is string => l !== null);

  return {
    subject: `New ${d.kind}: ${d.category.join(', ') || 'Message'} [#${feedbackRef(feedbackId)}]`,
    text: lines.join('\n'),
    html: lines.map((l) => `<p>${escapeHtml(l)}</p>`).join(''),
    messageId: `<feedback-admin-${feedbackId}@bustandeen.com>`,
  };
};

type Kind = FeedbackData['kind'];

export const RECEIVED_SUBJECT = (kind: Kind, id: string, lang: FeedbackLang): string => {
  const ref = `[#${feedbackRef(id)}]`;
  if (lang === 'bn') return `Bustandeen-এ আপনার ${kind === 'feedback' ? 'মতামত' : 'বার্তা'} ${ref}`;
  return `Your ${kind === 'feedback' ? 'feedback' : 'message'} to Bustandeen ${ref}`;
};

export const REPLY_SUBJECT = (kind: Kind, id: string, lang: FeedbackLang): string =>
  `Re: ${RECEIVED_SUBJECT(kind, id, lang)}`;

/** The most of one message that is repeated in an answer to several. */
const QUOTE_MAX = 500;

/** Below an answer to several messages: which ones it answers. */
export const answeredMessagesText = (messages: string[], lang: FeedbackLang): string => {
  const title =
    lang === 'bn' ? 'এই ইমেইলে আপনার যে বার্তাগুলোর উত্তর আছে:' : 'Your messages this email answers:';
  const quotes = messages.map((m, i) => {
    const text = m.trim().replace(/\n{2,}/g, '\n');
    const nth = (i + 1).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en');
    return `${nth}. ${text.length > QUOTE_MAX ? `${text.slice(0, QUOTE_MAX).trimEnd()}…` : text}`;
  });
  return [title, ...quotes].join('\n\n');
};

/** Confirmation to the sender, in the language they used the app in.
 *  Establishes the thread every later reply hangs on. */
export const feedbackReceivedText = (kind: Kind, lang: FeedbackLang): string => {
  if (lang === 'bn')
    return `আসসালামু আলাইকুম,\n\nআপনার বার্তা আমরা পেয়েছি। সময় নিয়ে লেখার জন্য জাযাকাল্লাহু খায়রান। প্রতিটি বার্তা একজন মানুষ পড়েন। উত্তর দরকার হলে এই ইমেইলেই লিখব, ইনশাআল্লাহ।\n\n${SIGN_OFF_BN}`;
  return kind === 'feedback'
    ? `Assalamu Alaikum,\n\nJazakAllahu khayran for taking the time to share your feedback. Every note is read by a real person, and it genuinely shapes what Bustandeen becomes next.\n\nIf it needs a reply, we will write back to you right here.\n\n${SIGN_OFF}`
    : `Assalamu Alaikum,\n\nThank you for writing to us. Your message has reached us safely, and we will get back to you here as soon as we can, in sha Allah.\n\n${SIGN_OFF}`;
};
