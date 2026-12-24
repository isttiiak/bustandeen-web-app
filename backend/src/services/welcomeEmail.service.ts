import User from '../models/User.js';
import { sendMail } from './email.service.js';
import { welcomeEmail } from './welcomeEmail.templates.js';

/**
 * Fixed-template send, used only by the admin's bulk backfill for legacy
 * accounts (adminUsers.service.ts's sendWelcomeBackfill) where per-user
 * editing isn't practical. Welcome email is otherwise fully admin-triggered
 * and editable per user (see getWelcomeDraft/sendWelcomeEmailEdited in
 * adminUsers.service.ts) — there is no more automatic send on first sign-in.
 * Returns whether the email went out. `welcomeEmailSentAt` is set only then:
 * someone who never got the email stays in the "never welcomed" list. A
 * caller that repeats the backfill must stop when a batch sends nothing.
 */
export const sendWelcomeEmail = async (
  uid: string,
  email: string,
  name?: string
): Promise<boolean> => {
  const messageId = await sendMail({ to: email, from: 'istiak', ...welcomeEmail({ name }) });
  if (!messageId) return false;
  await User.updateOne({ uid }, { $set: { welcomeEmailSentAt: new Date() } });
  return true;
};
