import { getSenderDiagnostics, sendMail, type EmailSender } from './email.service.js';
import { withUnsubscribe } from './emailUpdates.service.js';
import { withTrailer } from './updateEmail.service.js';
import { toSimpleHtml } from './sadaqahEmail.templates.js';
import { httpError } from '../utils/httpError.js';

/** 'founder' is every email from the founder's own address: welcome, custom
 *  and composed ones are built the same way. */
export type PreviewKind = 'update' | 'reengagement' | 'founder';

/** The "Stop update emails" link of a preview belongs to no account, so
 *  opening it from a test changes nothing for anyone. */
const NOBODY = 'email-preview';

/** The email as the real send builds it: the same functions, not a copy. */
const build = (kind: PreviewKind, body: string): { text: string; html: string } => {
  if (kind === 'founder') return { text: body, html: toSimpleHtml(body) };
  const { text, html } = withUnsubscribe(kind === 'update' ? withTrailer(body) : body, NOBODY);
  return { text, html };
};

const senderOf = (kind: PreviewKind): EmailSender => (kind === 'founder' ? 'istiak' : 'ansar');

export const previewEmail = (kind: PreviewKind, body: string) => ({
  from: getSenderDiagnostics(senderOf(kind)).resolvedUser,
  html: build(kind, body).html,
});

export const sendTestEmail = async (
  kind: PreviewKind,
  subject: string,
  body: string,
  to: string
): Promise<void> => {
  const sent = await sendMail({
    to,
    subject: `[Test] ${subject}`,
    ...build(kind, body),
    from: senderOf(kind),
  });
  if (!sent) throw httpError(502, 'The test email was not sent. Ops health has the reason.');
};
