import AdminAccount, {
  type AdminEmailChoices,
  type IAdminAccount,
} from '../models/AdminAccount.js';
import { adminHostFromEnv } from '../utils/corsOrigins.js';
import { sendMail } from './email.service.js';
import { escapeHtml, toSimpleHtml } from './sadaqahEmail.templates.js';

// Emails from the panel to the people who run it (admin audit N2, N7, N13).
// They never name a donor or a user: the panel shows that, behind its sign-in.

export const adminUrl = (path: string): string =>
  `https://${adminHostFromEnv() ?? 'admin.bustandeen.com'}${path}`;

interface AdminMail {
  to: string;
  subject: string;
  lines: string[];
  /** The page of the panel to open, e.g. '/admin/sadaqah'. */
  page: string;
  linkText?: string;
}

/** Never throws. When one mailbox cannot send, the other one tries: the
 *  news may well be that the first is broken. */
export const mailAdmin = async ({
  to,
  subject,
  lines,
  page,
  linkText = 'Open the admin panel',
}: AdminMail): Promise<boolean> => {
  const url = adminUrl(page);
  const body = lines.join('\n\n');
  const mail = {
    to,
    subject,
    text: `${body}\n\n${url}`,
    html: `${toSimpleHtml(body)}<p><a href="${escapeHtml(url)}">${linkText}</a></p>`,
    fromName: 'Bustandeen Admin',
  };
  return !!(
    (await sendMail({ ...mail, from: 'istiak' })) ?? (await sendMail({ ...mail, from: 'ansar' }))
  );
};

/** Not the spare one: nobody reads its mail day to day. */
export const servantEmails = async (): Promise<string[]> =>
  (
    await AdminAccount.find({ role: 'servant', active: true, spare: { $ne: true } })
      .select('email')
      .lean()
  ).map((a) => a.email);

/** The Servants who want to hear that something is broken. */
export const opsAlertAdmins = (): Promise<IAdminAccount[]> =>
  AdminAccount.find({
    active: true,
    role: 'servant',
    'emailChoices.opsAlerts': { $ne: false },
  });

/** For those who asked to hear of it at once. Without the donor's name. */
export const tellAboutDonation = async (amount: number): Promise<void> => {
  try {
    const admins = await AdminAccount.find({
      active: true,
      'emailChoices.newDonation': true,
      $or: [{ role: 'servant' }, { ansarDomain: 'sadaqah' }],
    })
      .select('email')
      .lean();
    await Promise.all(
      admins.map(({ email }) =>
        mailAdmin({
          to: email,
          subject: 'A new donation to check',
          lines: [`A donation of ৳${amount.toLocaleString('en-US')} was just submitted.`],
          page: '/admin/sadaqah',
        })
      )
    );
  } catch (err) {
    console.error('Failed to tell the admins about a donation:', err);
  }
};

type Choice = keyof AdminEmailChoices;

/** The emails this admin can get at all: an area they cannot open sends none. */
const offered = (account: Pick<IAdminAccount, 'role' | 'ansarDomain'>): Choice[] => {
  if (account.role === 'servant') return ['digest', 'newDonation', 'opsAlerts'];
  return account.ansarDomain === 'sadaqah' ? ['digest', 'newDonation'] : ['digest'];
};

export const getEmailChoices = async (uid: string): Promise<Partial<AdminEmailChoices>> => {
  const account = await AdminAccount.findOne({ firebaseUid: uid });
  if (!account) return {};
  const { digest, newDonation, opsAlerts } = account.emailChoices;
  const all = { digest, newDonation, opsAlerts };
  const mine = offered(account);
  return Object.fromEntries(Object.entries(all).filter(([name]) => mine.includes(name as Choice)));
};

/** Changes only what is given; the answer is every choice as it is now. */
export const setEmailChoices = async (
  uid: string,
  { digest, newDonation, opsAlerts }: Partial<AdminEmailChoices>
): Promise<Partial<AdminEmailChoices>> => {
  await AdminAccount.updateOne(
    { firebaseUid: uid },
    {
      $set: {
        ...(digest === undefined ? {} : { 'emailChoices.digest': digest }),
        ...(newDonation === undefined ? {} : { 'emailChoices.newDonation': newDonation }),
        ...(opsAlerts === undefined ? {} : { 'emailChoices.opsAlerts': opsAlerts }),
      },
    }
  );
  return getEmailChoices(uid);
};
