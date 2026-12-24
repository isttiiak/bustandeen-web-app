import User from '../models/User.js';
import { APP_URL } from '../utils/authActionLink.js';
import { httpError } from '../utils/httpError.js';
import { readUnsubscribeToken, unsubscribeToken } from '../utils/unsubscribeToken.js';
import { toSimpleHtml } from './sadaqahEmail.templates.js';

/**
 * Update and re-engagement emails can be turned off (User.emailOptOutAt):
 * by the link in the email, by the mail app's own Unsubscribe button, or in
 * Settings. Receipts, replies, sign-in and other service emails do not ask
 * this and are always sent.
 */

interface OptionalEmail {
  text: string;
  html: string;
  headers?: Record<string, string>;
}

/** Adds the way out to an email people may refuse. `uid` is null for an
 *  address that has no account (a test send), which has nothing to turn off. */
export function withUnsubscribe(body: string, uid: string | null): OptionalEmail {
  if (!uid) {
    const note = 'To stop these emails, reply to this one and tell us.';
    return { text: `${body}\n\n--\n${note}`, html: `${toSimpleHtml(body)}<hr><p>${note}</p>` };
  }
  const query = new URLSearchParams({ token: unsubscribeToken(uid) }).toString();
  // The page asks before it changes anything: mail scanners open every link.
  const page = `${APP_URL}/unsubscribe?${query}`;
  const why = 'You get this email because you have a Bustandeen account.';
  return {
    text: `${body}\n\n--\n${why}\nStop update emails: ${page}`,
    html: `${toSimpleHtml(body)}<hr><p>${why} <a href="${page}">Stop update emails</a></p>`,
    // The mail app's own Unsubscribe button (RFC 2369, one-click RFC 8058).
    headers: {
      'List-Unsubscribe': `<${APP_URL}/api/email/unsubscribe?${query}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

/** Turns update emails on or off for the account a link was written for. An
 *  account that no longer exists is fine: it gets no email either way. */
export async function setEmailUpdatesByToken(token: string, on: boolean): Promise<void> {
  const uid = readUnsubscribeToken(token);
  if (!uid) throw httpError(400, 'link_invalid');
  // The filter keeps the first date when a link is used twice.
  await User.updateOne(on ? { uid } : { uid, emailOptOutAt: null }, {
    $set: { emailOptOutAt: on ? null : new Date() },
  });
}
