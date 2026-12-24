import User from '../models/User.js';
import UpdateEmailCampaign, {
  IUpdateEmailCampaign,
  IUpdateEmailRecipient,
  NotSetMode,
  UPDATE_EMAIL_MAX,
  UpdateEmailAudience,
} from '../models/UpdateEmailCampaign.js';
import { sendMail } from './email.service.js';
import { withUnsubscribe } from './emailUpdates.service.js';
import { EMAIL_TAGLINE, SIGN_OFF } from './emailBrand.js';
import { httpError } from '../utils/httpError.js';

/** Emails per request. Small on purpose: each is a real SMTP round trip, and a
 * serverless request has a hard time limit, so the admin page loops. */
const CHUNK_SIZE = 20;
const MAX_RECIPIENTS = 2000;
const SEND_CONCURRENCY = 4;

type Group = 'male' | 'female' | 'unset' | 'custom';

export interface AudienceUser {
  uid: string;
  email: string;
  name: string;
  group: Group;
}

const groupOf = (gender?: string | null): Group =>
  gender === 'male' ? 'male' : gender === 'female' ? 'female' : 'unset';

const firstNameOf = (u: { firstName?: string | null; displayName?: string | null }): string =>
  (u.firstName?.trim() || u.displayName?.trim() || '').split(/\s+/)[0] ?? '';

const REACHABLE = { disabled: { $ne: true }, email: { $exists: true, $ne: '' } };

/** Accounts a group send may reach: open, and not opted out. */
async function loadAudienceUsers(): Promise<AudienceUser[]> {
  const rows = await User.find({ ...REACHABLE, emailOptOutAt: null })
    .select('uid email firstName displayName gender')
    .lean();
  return rows
    .filter((u) => !!u.email)
    .map((u) => ({
      uid: u.uid,
      email: u.email,
      name: firstNameOf(u),
      group: groupOf(u.gender),
    }));
}

export interface AudienceSummary {
  brothers: number;
  sisters: number;
  notSet: number;
  /** Accounts with no brother/sister set (including "other" and "prefer not
   * to say"), listed so they can be picked one by one. Capped for the page. */
  notSetUsers: Array<{ uid: string; email: string; name: string }>;
  notSetListTruncated: boolean;
  /** Turned update emails off, so in none of the counts above. */
  optedOut: number;
  trailer: string;
  /** The longest message that can be sent, closing lines included. */
  maxLength: number;
  sender: string;
}

const NOT_SET_LIST_CAP = 300;

export async function getAudienceSummary(): Promise<AudienceSummary> {
  const [users, optedOut] = await Promise.all([
    loadAudienceUsers(),
    User.countDocuments({ ...REACHABLE, emailOptOutAt: { $ne: null } }),
  ]);
  const unset = users.filter((u) => u.group === 'unset');
  return {
    brothers: users.filter((u) => u.group === 'male').length,
    sisters: users.filter((u) => u.group === 'female').length,
    notSet: unset.length,
    notSetUsers: unset
      .slice(0, NOT_SET_LIST_CAP)
      .map((u) => ({ uid: u.uid, email: u.email, name: u.name })),
    notSetListTruncated: unset.length > NOT_SET_LIST_CAP,
    optedOut,
    trailer: SIGN_OFF,
    maxLength: UPDATE_EMAIL_MAX,
    sender: 'ansar@bustandeen.com',
  };
}

export interface CampaignInput {
  subject: string;
  body: string;
  /** Group selection (brothers / sisters / all + how to treat not-set accounts)... */
  audience?: Exclude<UpdateEmailAudience, 'custom'>;
  notSetMode?: NotSetMode;
  selectedUids?: string[];
  /** ...OR an explicit list of addresses (special or test sends), used instead. */
  customEmails?: string[];
}

/** Who a given selection resolves to. */
export function selectRecipients(
  users: AudienceUser[],
  audience: UpdateEmailAudience,
  notSetMode: NotSetMode,
  selectedUids: string[] = []
): AudienceUser[] {
  const picked = new Set(selectedUids);
  return users.filter((u) => {
    if (u.group === 'male') return audience === 'brother' || audience === 'all';
    if (u.group === 'female') return audience === 'sister' || audience === 'all';
    if (notSetMode === 'include') return true;
    if (notSetMode === 'selected') return picked.has(u.uid);
    return false;
  });
}

/** Every email closes with the tagline, whatever was typed. */
export function withTrailer(body: string): string {
  const trimmed = body.trimEnd();
  return trimmed.endsWith(EMAIL_TAGLINE) ? trimmed : `${trimmed}\n\n${SIGN_OFF}`;
}

/** Lower-cased, de-duplicated addresses from the custom list. */
function normaliseEmails(emails: string[]): string[] {
  return [...new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))];
}

/** `uid` of a typed address that belongs to no account. */
const NO_ACCOUNT = 'custom:';
const OPTED_OUT = 'Turned update emails off';

/** The accounts behind typed addresses, whatever the letter case. */
async function accountsByEmail(
  emails: string[]
): Promise<Map<string, { uid: string; name: string; optedOut: boolean }>> {
  const rows = await User.find({ email: { $in: emails } })
    .collation({ locale: 'en', strength: 2 })
    .select('uid email firstName displayName emailOptOutAt')
    // Two accounts can share an address: the one that opted out comes last and wins.
    .sort({ emailOptOutAt: 1 })
    .lean();
  return new Map(
    rows.map((u) => [
      u.email.toLowerCase(),
      { uid: u.uid, name: firstNameOf(u), optedOut: !!u.emailOptOutAt },
    ])
  );
}

export async function createCampaign(
  input: CampaignInput,
  createdBy: string
): Promise<IUpdateEmailCampaign> {
  const body = withTrailer(input.body);
  if (body.length > UPDATE_EMAIL_MAX) {
    throw httpError(
      400,
      `The message is ${body.length - UPDATE_EMAIL_MAX} characters too long (the closing lines count too).`
    );
  }
  const custom = normaliseEmails(input.customEmails ?? []);
  if (custom.length > 0) {
    // Special or test send: exactly these addresses, except people who turned
    // update emails off. When one belongs to an account, its first name is
    // kept so the history reads well.
    const byEmail = await accountsByEmail(custom);
    const recipients = custom.map((email) => {
      const account = byEmail.get(email);
      return {
        uid: account?.uid ?? `${NO_ACCOUNT}${email}`,
        email,
        name: account?.name ?? '',
        group: 'custom' as const,
        ...(account?.optedOut
          ? { status: 'skipped' as const, error: OPTED_OUT }
          : { status: 'pending' as const }),
      };
    });
    if (!recipients.some((r) => r.status === 'pending')) {
      throw httpError(400, 'Everyone on this list has turned update emails off.');
    }
    return UpdateEmailCampaign.create({
      subject: input.subject,
      body,
      audience: 'custom',
      createdBy,
      recipients,
    });
  }
  if (!input.audience || !input.notSetMode) {
    throw httpError(400, 'Choose a group or enter custom recipients.');
  }
  const users = await loadAudienceUsers();
  const recipients = selectRecipients(users, input.audience, input.notSetMode, input.selectedUids);
  if (recipients.length === 0) throw httpError(400, 'No recipients match this selection.');
  if (recipients.length > MAX_RECIPIENTS) {
    throw httpError(400, `Too many recipients (${recipients.length}). Narrow the audience.`);
  }
  return UpdateEmailCampaign.create({
    subject: input.subject,
    body,
    audience: input.audience,
    notSetMode: input.notSetMode,
    createdBy,
    recipients: recipients.map((r) => ({ ...r, status: 'pending' })),
  });
}

/** Longer than one chunk can take (the function's maxDuration is 30 s), so a
 *  lease only expires on its own when the request holding it died. */
const SEND_LEASE_MS = 60_000;

/** Takes the campaign's send lease, or returns null when another request
 *  holds it. Throws 404 when the campaign does not exist. */
async function takeLease(id: string): Promise<IUpdateEmailCampaign | null> {
  const now = new Date();
  const campaign = await UpdateEmailCampaign.findOneAndUpdate(
    { _id: id, $or: [{ sendingUntil: null }, { sendingUntil: { $lt: now } }] },
    { $set: { sendingUntil: new Date(now.getTime() + SEND_LEASE_MS) } },
    { returnDocument: 'after' }
  );
  if (campaign) return campaign;
  if (!(await UpdateEmailCampaign.exists({ _id: id }))) throw httpError(404, 'Campaign not found');
  return null;
}

/** The campaign as it stands, for a caller that could not take the lease. */
async function current(id: string): Promise<IUpdateEmailCampaign> {
  const campaign = await UpdateEmailCampaign.findById(id);
  if (!campaign) throw httpError(404, 'Campaign not found');
  return campaign;
}

/** Asks again right before sending: a send can be finished days after it began.
 *  Anyone who opted out, was blocked or deleted their account since is skipped. */
async function skipUnwilling(batch: IUpdateEmailRecipient[]): Promise<IUpdateEmailRecipient[]> {
  const accounts = batch.filter((r) => !r.uid.startsWith(NO_ACCOUNT));
  const rows = await User.find({ uid: { $in: accounts.map((r) => r.uid) } })
    .select('uid disabled emailOptOutAt')
    .lean();
  const byUid = new Map(rows.map((u) => [u.uid, u]));
  for (const r of accounts) {
    const user = byUid.get(r.uid);
    if (user && !user.disabled && !user.emailOptOutAt) continue;
    r.status = 'skipped';
    r.error = user?.emailOptOutAt ? OPTED_OUT : 'Account blocked or deleted';
  }
  return batch.filter((r) => r.status === 'pending');
}

/**
 * Sends the next CHUNK_SIZE pending recipients. Safe to call repeatedly and
 * from two tabs at once: only the request holding the lease sends; any other
 * gets the campaign back with `busy: true` and nothing sent.
 */
export async function sendNextChunk(
  id: string
): Promise<{ campaign: IUpdateEmailCampaign; busy: boolean }> {
  const campaign = await takeLease(id);
  if (!campaign) return { campaign: await current(id), busy: true };

  try {
    const batch = await skipUnwilling(
      campaign.recipients.filter((r) => r.status === 'pending').slice(0, CHUNK_SIZE)
    );
    const sendOne = async (r: IUpdateEmailRecipient): Promise<void> => {
      // One shared message for everyone; only the unsubscribe link is personal.
      const messageId = await sendMail({
        to: r.email,
        subject: campaign.subject,
        ...withUnsubscribe(campaign.body, r.uid.startsWith(NO_ACCOUNT) ? null : r.uid),
        from: 'ansar',
      });
      if (messageId) {
        r.status = 'sent';
        r.sentAt = new Date();
        r.error = undefined;
      } else {
        r.status = 'failed';
        r.error = 'Send failed (see System & ops health)';
      }
    };

    for (let i = 0; i < batch.length; i += SEND_CONCURRENCY) {
      await Promise.all(batch.slice(i, i + SEND_CONCURRENCY).map(sendOne));
      // Saved after every group: if this request dies, resuming can repeat at
      // most the group in progress, not the whole chunk.
      await campaign.save();
    }
  } finally {
    campaign.sendingUntil = null;
    await campaign.save();
  }
  return { campaign, busy: false };
}

/** Puts failed recipients back to pending. Refused (409) while a chunk is
 *  being sent, since that send saves the whole recipient list when it ends. */
export async function retryFailed(id: string): Promise<IUpdateEmailCampaign> {
  const campaign = await takeLease(id);
  if (!campaign) throw httpError(409, 'Sending is in progress. Try again in a minute.');
  for (const r of campaign.recipients) if (r.status === 'failed') r.status = 'pending';
  campaign.markModified('recipients');
  campaign.sendingUntil = null;
  await campaign.save();
  return campaign;
}

export interface CampaignSummary {
  _id: string;
  subject: string;
  audience: UpdateEmailAudience;
  notSetMode?: NotSetMode;
  createdBy: string;
  createdAt: Date;
  total: number;
  sent: number;
  failed: number;
  pending: number;
  skipped: number;
}

export const summarise = (c: IUpdateEmailCampaign): CampaignSummary => ({
  _id: c._id.toString(),
  subject: c.subject,
  audience: c.audience,
  notSetMode: c.notSetMode,
  createdBy: c.createdBy,
  createdAt: c.createdAt,
  total: c.recipients.length,
  sent: c.recipients.filter((r) => r.status === 'sent').length,
  failed: c.recipients.filter((r) => r.status === 'failed').length,
  pending: c.recipients.filter((r) => r.status === 'pending').length,
  skipped: c.recipients.filter((r) => r.status === 'skipped').length,
});

export async function listCampaigns(): Promise<CampaignSummary[]> {
  const rows = await UpdateEmailCampaign.find().sort({ createdAt: -1 }).limit(50);
  return rows.map(summarise);
}

export async function getCampaign(
  id: string
): Promise<{ summary: CampaignSummary; body: string; recipients: IUpdateEmailRecipient[] }> {
  const c = await UpdateEmailCampaign.findById(id);
  if (!c) throw httpError(404, 'Campaign not found');
  return { summary: summarise(c), body: c.body, recipients: c.recipients };
}
