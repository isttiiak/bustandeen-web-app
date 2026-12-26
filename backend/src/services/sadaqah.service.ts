import { runInTransactionRetryingDuplicates as inTx } from '../utils/transaction.js';
import mongoose from 'mongoose';
import Donation, { IDonation } from '../models/Donation.js';
import DonationStats, { IDonationStats, IQuarterlyEntry } from '../models/DonationStats.js';
import SadaqahExpense, { ISadaqahExpense } from '../models/SadaqahExpense.js';
import { sendMail, EmailSender } from './email.service.js';
import { tellAboutDonation } from './adminNotify.service.js';
import {
  donationReceivedEmail,
  donationVerifiedDraft,
  donationRejectedDraft,
  toSimpleHtml,
  REPLY_SUBJECT,
  sadaqahRef,
} from './sadaqahEmail.templates.js';
import {
  buildReceiptPdf,
  receiptFilename,
  verifyReceiptSignature,
} from './sadaqahReceipt.service.js';
import { wordsIn } from '../utils/adminSearch.js';
import { httpError } from '../utils/httpError.js';

export const STATS_ID = 'current';

/** Deterministic, not nodemailer-generated — known before the first email is
 *  even sent, so verify/reject can always thread against it even if the
 *  "received" send itself failed or is still in flight. */
const donationMessageId = (id: string): string => `<sadaqah-${id}@bustandeen.com>`;

/** 'YYYY-Qn' → the calendar-quarter date range, end exclusive. Validated by
 *  the zod schema (`^\d{4}-Q[1-4]$`) before this ever runs. */
const quarterDateRange = (quarter: string): { start: Date; end: Date } => {
  const [yearStr, qStr] = quarter.split('-Q');
  const year = Number(yearStr);
  const q = Number(qStr);
  const startMonth = (q - 1) * 3;
  return {
    start: new Date(Date.UTC(year, startMonth, 1)),
    end: new Date(Date.UTC(year, startMonth + 3, 1)),
  };
};

/**
 * Atomic upsert — avoids the classic "find, if null then create" race where
 * two concurrent requests both see no doc and both try to insert (the second
 * insert then fails on the _id: 'current' collision). findOneAndUpdate with
 * upsert is a single atomic operation at the Mongo level.
 */
const getOrCreateStats = async () => {
  const stats = await DonationStats.findOneAndUpdate(
    { _id: STATS_ID },
    { $setOnInsert: { _id: STATS_ID } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
  return stats!;
};

export interface SubmitDonationInput {
  donorName?: string;
  onBehalfOf?: string;
  email: string;
  phone: string;
  paymentMethod: 'bkash' | 'nagad';
  transactionId: string;
  amount: number;
  transactionDate: Date;
  message?: string;
  isAnonymous?: boolean;
}

export const submitDonation = async (
  input: SubmitDonationInput,
  ipAddress: string,
  userId: string | null
): Promise<IDonation> => {
  const isAnonymous = input.isAnonymous ?? false;
  // Anonymous donors are never named, even privately.
  const donorName = isAnonymous ? null : (input.donorName ?? '').trim();

  // Pre-generated so the thread's Message-ID is known before the first email
  // even sends — verify/reject can reference it regardless of whether this
  // first send succeeds.
  const _id = new mongoose.Types.ObjectId();
  const donation = await Donation.create({
    _id,
    donorName,
    onBehalfOf: input.onBehalfOf?.trim() || null,
    email: input.email.trim(),
    phone: input.phone.trim(),
    paymentMethod: input.paymentMethod,
    transactionId: input.transactionId.trim(),
    amount: input.amount,
    transactionDate: input.transactionDate,
    message: input.message?.trim() || null,
    isAnonymous,
    userId,
    ipAddress,
    emailMessageId: donationMessageId(_id.toString()),
  });

  await Promise.all([
    sendMail({
      to: donation.email,
      messageId: donation.emailMessageId ?? undefined,
      ...donationReceivedEmail({
        id: donation._id.toString(),
        donorName: donation.donorName,
        amount: donation.amount,
        transactionId: donation.transactionId,
      }),
    }),
    tellAboutDonation(donation.amount),
  ]);

  return donation;
};

export const getPublicStats = async (): Promise<{
  totalVerifiedAmount: number;
  totalVerifiedCount: number;
  totalContributors: number;
  lastUpdated: Date;
  quarterlyBreakdown: IQuarterlyEntry[];
}> => {
  const [stats, contributors] = await Promise.all([
    getOrCreateStats(),
    // Distinct people, not distinct donations — someone giving twice still
    // counts once, however they typed their email. Donation counts are small
    // enough that a live count is simpler than another incremental counter.
    Donation.aggregate<{ n: number }>([
      { $match: { status: 'verified' } },
      { $group: { _id: { $toLower: '$email' } } },
      { $count: 'n' },
    ]),
  ]);
  return {
    totalVerifiedAmount: stats.totalVerifiedAmount,
    totalVerifiedCount: stats.totalVerifiedCount,
    totalContributors: contributors[0]?.n ?? 0,
    lastUpdated: stats.lastUpdated,
    // Never leak a draft/unpublished quarter to the public endpoint. Checked
    // as `!== false` rather than a truthy check: a quarter entry saved
    // before this field existed has no `published` key in the raw stored
    // document, and Mongoose's schema default does NOT reliably backfill it
    // on every read path for array subdocuments — treating "missing" as
    // published (only an explicit `false` from unpublishQuarterly hides it)
    // is what actually preserves every pre-existing entry's visibility.
    // Newest quarter first: they are stored in the order they were published.
    quarterlyBreakdown: stats.quarterlyBreakdown
      .filter((q) => q.published !== false)
      .sort((a, b) => b.quarter.localeCompare(a.quarter)),
  };
};

/** Bounded — manual verification within 24-48h keeps this queue small in
 *  practice, but a bound protects response size against a pathological backlog. */
export const listPending = async (): Promise<IDonation[]> =>
  Donation.find({ status: 'pending' }).sort({ createdAt: 1 }).limit(200);

export interface DonationListFilter {
  status?: 'pending' | 'verified' | 'rejected';
  /** Transaction ID, email, phone or name. */
  search?: string;
  id?: string;
}

const DONATION_SEARCH_FIELDS = ['transactionId', 'email', 'phone', 'donorName', 'onBehalfOf'];

/** A phone number as a bKash message may write it (+880 1712-345678): stored
 *  as 01712345678. */
const phoneDigits = (text: string): string | null => {
  if (!/^[\d\s+()-]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, '').replace(/^88(?=0)/, '');
  return digits.length >= 4 ? digits : null;
};

const donationSearch = (search: string): Record<string, unknown> => {
  const phone = phoneDigits(search);
  const words = wordsIn(search, DONATION_SEARCH_FIELDS);
  return phone ? { $or: [words, { phone: { $regex: phone } }] } : words;
};

export const donationQuery = ({
  status,
  search,
  id,
}: DonationListFilter): Record<string, unknown> => ({
  ...(status && { status }),
  ...(id && { _id: { $eq: id } }),
  ...(search && donationSearch(search)),
});

export const listAll = async (
  wanted: DonationListFilter,
  page: number,
  limit: number
): Promise<{ donations: IDonation[]; total: number; page: number; limit: number }> => {
  const filter = donationQuery(wanted);
  const [donations, total] = await Promise.all([
    Donation.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Donation.countDocuments(filter),
  ]);
  return { donations, total, page, limit };
};

/**
 * Moves a pending donation to its decision in one atomic step, so two clicks,
 * two tabs, or the Servant and the sadaqah Ansar at the same moment can never
 * both decide it (the stats would count it twice and the donor would get two
 * emails). The loser gets the same 409 as before.
 */
const claimPendingOrThrow = async (
  id: string,
  decision: Record<string, unknown>
): Promise<InstanceType<typeof Donation>> => {
  const donation = await Donation.findOneAndUpdate(
    { _id: id, status: 'pending' },
    { $set: decision },
    // Same schema checks the old save() ran (e.g. note length).
    { returnDocument: 'after', runValidators: true }
  );
  if (donation) return donation;
  const existing = await Donation.findById(id).select('status');
  if (!existing) throw httpError(404, 'Donation not found');
  throw httpError(409, `Donation is already ${existing.status}`);
};

/**
 * Prefilled, editable draft text for the admin dashboard's Verify/Reject
 * textarea — the admin always sees and can edit this before anything sends,
 * so the actual email is whatever they end up submitting, not this template
 * directly. Kept here (not duplicated on the frontend) as the single source
 * of the wording.
 */
export const getEmailDraft = async (
  id: string,
  type: 'verified' | 'rejected'
): Promise<{ subject: string; body: string }> => {
  const donation = await Donation.findById(id);
  if (!donation) throw httpError(404, 'Donation not found');

  const body =
    type === 'verified'
      ? donationVerifiedDraft({
          id: donation._id.toString(),
          donorName: donation.donorName,
          amount: donation.amount,
          transactionId: donation.transactionId,
        })
      : donationRejectedDraft({
          donorName: donation.donorName,
          amount: donation.amount,
          transactionId: donation.transactionId,
        });

  return { subject: REPLY_SUBJECT(donation._id.toString()), body };
};

export interface DonationActionResult {
  donation: IDonation;
  /** Whether the confirmation/rejection email actually went out. `verified`/
   *  `rejected` is a real administrative fact (the admin checked the bank
   *  records) independent of whether the donor got notified — so a failed
   *  send does NOT roll back the status the way a failed feedback reply
   *  does (there, replying IS the entire action). This flag exists so the
   *  failure is surfaced to the admin instead of silently swallowed. */
  emailSent: boolean;
}

export const verifyDonation = async (
  id: string,
  adminEmail: string,
  emailBody: string,
  sender: EmailSender = 'sadaqah'
): Promise<DonationActionResult> => {
  // The decision and the public total land together (audit P1-9): a failure
  // between them used to leave a verified donation missing from the total.
  const donation = await inTx(async () => {
    const claimed = await claimPendingOrThrow(id, {
      status: 'verified',
      verifiedAt: new Date(),
      verifiedBy: adminEmail,
    });
    await getOrCreateStats();
    await DonationStats.updateOne(
      { _id: STATS_ID },
      {
        $inc: { totalVerifiedAmount: claimed.amount, totalVerifiedCount: 1 },
        $set: { lastUpdated: new Date() },
      }
    );
    return claimed;
  });

  // Best-effort: verification is already recorded, so a PDF failure (missing
  // signing key, font problem) must not block the confirmation email.
  const receipt = await generateReceipt(donation).catch((err) => {
    console.error('Failed to build sadaqah receipt PDF:', err);
    return null;
  });

  const messageId = await sendMail({
    to: donation.email,
    subject: REPLY_SUBJECT(donation._id.toString()),
    text: emailBody,
    html: toSimpleHtml(emailBody),
    from: sender,
    inReplyTo: donation.emailMessageId ?? undefined,
    references: donation.emailMessageId ?? undefined,
    attachments: receipt
      ? [
          {
            filename: receiptFilename(donation._id.toString()),
            content: Buffer.from(receipt),
            contentType: 'application/pdf',
          },
        ]
      : undefined,
  });

  return { donation, emailSent: messageId !== null };
};

/** Signed PDF receipt for a verified donation. Only verified ones have one. */
const generateReceipt = async (donation: IDonation): Promise<Uint8Array> => {
  if (donation.status !== 'verified' || !donation.verifiedAt) {
    throw httpError(409, 'A receipt exists only for a verified donation');
  }
  return buildReceiptPdf({
    id: donation._id.toString(),
    donorName: donation.isAnonymous ? null : donation.donorName,
    onBehalfOf: donation.onBehalfOf,
    amount: donation.amount,
    transactionId: donation.transactionId,
    paymentMethod: donation.paymentMethod,
    transactionDate: donation.transactionDate,
    verifiedAt: donation.verifiedAt,
  });
};

export const getReceiptById = async (
  id: string
): Promise<{ pdf: Uint8Array; filename: string }> => {
  const donation = await Donation.findById(id);
  if (!donation) throw httpError(404, 'Donation not found');
  return { pdf: await generateReceipt(donation), filename: receiptFilename(id) };
};

// ── A donor's own history ───────────────────────────────────────────────────
// Only donations the donor chose to link when giving, and only ever read by the
// account they are linked to.

export interface OwnDonation {
  id: string;
  receiptNo: string;
  amount: number;
  status: IDonation['status'];
  paymentMethod: IDonation['paymentMethod'];
  transactionId: string;
  transactionDate: Date;
  onBehalfOf: string | null;
  verifiedAt: Date | null;
}

export const listOwnDonations = async (
  uid: string
): Promise<{ donations: OwnDonation[]; totalVerified: number }> => {
  const rows = await Donation.find({ userId: uid }).sort({ transactionDate: -1, createdAt: -1 });
  return {
    donations: rows.map((d) => ({
      id: d._id.toString(),
      receiptNo: sadaqahRef(d._id.toString()),
      amount: d.amount,
      status: d.status,
      paymentMethod: d.paymentMethod,
      transactionId: d.transactionId,
      transactionDate: d.transactionDate,
      onBehalfOf: d.onBehalfOf,
      // A rejected donation has a decision date too; to the donor it is not "verified".
      verifiedAt: d.status === 'verified' ? d.verifiedAt : null,
    })),
    totalVerified: rows.reduce((sum, d) => sum + (d.status === 'verified' ? d.amount : 0), 0),
  };
};

export const getOwnReceipt = async (
  uid: string,
  id: string
): Promise<{ pdf: Uint8Array; filename: string }> => {
  const donation = await Donation.findOne({ _id: id, userId: uid });
  if (!donation) throw httpError(404, 'Donation not found');
  return { pdf: await generateReceipt(donation), filename: receiptFilename(id) };
};

/** Unlinks a donation from the donor's account. The donation itself stays: it is
 *  a financial record, and the public totals count it. */
export const removeFromHistory = async (uid: string, id: string): Promise<void> => {
  const { matchedCount } = await Donation.updateOne(
    { _id: id, userId: uid },
    { $set: { userId: null } }
  );
  if (matchedCount === 0) throw httpError(404, 'Donation not found');
};

export interface ReceiptCheck {
  valid: boolean;
  receiptNo?: string;
  amount?: number;
  verifiedAt?: Date;
}

/** Public check behind the receipt's QR code. Reveals only headline facts (no
 *  name, no transaction ID), and gives an unknown id and a wrong signature
 *  the identical answer. */
export const checkReceipt = async (id: string, sig: string): Promise<ReceiptCheck> => {
  if (!mongoose.isValidObjectId(id) || !sig) return { valid: false };
  const donation = await Donation.findById(id);
  if (!donation || donation.status !== 'verified' || !donation.verifiedAt) return { valid: false };
  const ok = verifyReceiptSignature(
    {
      id,
      amount: donation.amount,
      transactionId: donation.transactionId,
      verifiedAt: donation.verifiedAt,
    },
    sig
  );
  if (!ok) return { valid: false };
  return {
    valid: true,
    receiptNo: sadaqahRef(id),
    amount: donation.amount,
    verifiedAt: donation.verifiedAt,
  };
};

export const rejectDonation = async (
  id: string,
  adminEmail: string,
  emailBody: string,
  sender: EmailSender = 'sadaqah'
): Promise<DonationActionResult> => {
  const donation = await claimPendingOrThrow(id, {
    status: 'rejected',
    verifiedAt: new Date(),
    verifiedBy: adminEmail,
    // The record of "why" IS what was actually told the donor — same text.
    rejectionReason: emailBody,
  });

  const messageId = await sendMail({
    to: donation.email,
    subject: REPLY_SUBJECT(donation._id.toString()),
    text: emailBody,
    html: toSimpleHtml(emailBody),
    from: sender,
    inReplyTo: donation.emailMessageId ?? undefined,
    references: donation.emailMessageId ?? undefined,
  });

  return { donation, emailSent: messageId !== null };
};

/**
 * Servant-only: puts a verified or rejected donation back in the pending
 * queue, for a decision taken by mistake. Atomic like the decision itself;
 * a verified one comes off the public total. No email goes to the donor;
 * the next verify/reject sends one as usual. Returns the status it had.
 */
export const reopenDonation = async (
  id: string
): Promise<{ donation: IDonation; from: 'verified' | 'rejected' }> => {
  // Status and public total change together (audit P1-9).
  return inTx(async () => {
    const before = await Donation.findOneAndUpdate(
      { _id: id, status: { $in: ['verified', 'rejected'] } },
      { $set: { status: 'pending', verifiedAt: null, verifiedBy: null, rejectionReason: null } },
      { returnDocument: 'before' }
    ).catch((err: { code?: number }) => {
      // A rejected transaction ID may be submitted again; two live donations can't share it.
      if (err.code === 11000) {
        throw httpError(
          409,
          'This transaction ID was submitted again. Decide that donation instead.'
        );
      }
      throw err;
    });
    if (!before) {
      if (!(await Donation.exists({ _id: id }))) throw httpError(404, 'Donation not found');
      throw httpError(409, 'Donation is already pending');
    }
    const from = before.status as 'verified' | 'rejected';
    if (from === 'verified') {
      await getOrCreateStats();
      await DonationStats.updateOne(
        { _id: STATS_ID },
        {
          $inc: { totalVerifiedAmount: -before.amount, totalVerifiedCount: -1 },
          $set: { lastUpdated: new Date() },
        }
      );
    }
    const donation = (await Donation.findById(id))!;
    return { donation, from };
  });
};

/**
 * Removes a donation from view: for erroneous or test entries, not a
 * donor-facing action. The record is KEPT, marked with who deleted it and when
 * (audit 2026-11-16 P1-13: a financial record used to vanish for good, leaving
 * only an id in the admin log), and hidden from every read by the model. Its
 * transaction id is freed (the original is kept in `deletedOriginalTransactionId`)
 * so a mistaken entry cannot lock out the donor's real one. A verified donation
 * comes off the cached public total, in the same transaction.
 */
export const deleteDonation = async (id: string, deletedBy = 'unknown'): Promise<IDonation> =>
  inTx(async () => {
    // Only the request that actually marked it deleted reverses the stats, so
    // two deletes can't subtract it twice (the second finds it hidden: 404).
    const donation = await Donation.findOneAndUpdate(
      { _id: id },
      [
        {
          $set: {
            deletedAt: new Date(),
            deletedBy,
            deletedOriginalTransactionId: '$transactionId',
            transactionId: { $concat: ['DELETED-', { $toString: '$_id' }] },
          },
        },
      ],
      { returnDocument: 'before', updatePipeline: true }
    );
    if (!donation) throw httpError(404, 'Donation not found');

    if (donation.status === 'verified') {
      await getOrCreateStats();
      await DonationStats.updateOne(
        { _id: STATS_ID },
        {
          $inc: { totalVerifiedAmount: -donation.amount, totalVerifiedCount: -1 },
          $set: { lastUpdated: new Date() },
        }
      );
    }
    return donation;
  });

/** Servant-only, admin view — every quarter including unpublished drafts,
 *  unlike getPublicStats which excludes published:false ones. Normalizes a
 *  legacy entry's missing `published` key to `true` here too (see that
 *  field's doc comment) — the admin UI's published/draft badge must agree
 *  with what the public endpoint actually does with the same entry. */
export const listQuarterly = async (): Promise<IQuarterlyEntry[]> => {
  const stats = await getOrCreateStats();
  return [...stats.quarterlyBreakdown]
    .map((q) => ({
      quarter: q.quarter,
      received: q.received,
      spent: q.spent,
      notes: q.notes,
      published: q.published !== false,
    }))
    .sort((a, b) => b.quarter.localeCompare(a.quarter));
};

/**
 * Read-only preview of what a quarter WOULD publish as — never writes
 * anything. `received` sums verified donations by `transactionDate` in the
 * quarter; `spent` sums the itemized "Project costs" ledger by `date` in the
 * quarter, so both figures are always derived from the same records an
 * admin already keeps day-to-day, never re-typed by hand.
 */
export const calculateQuarterlyPreview = async (
  quarter: string
): Promise<{ received: number; spent: number }> => {
  const { start, end } = quarterDateRange(quarter);
  const [receivedAgg, spentAgg] = await Promise.all([
    Donation.aggregate<{ total: number }>([
      { $match: { status: 'verified', transactionDate: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    SadaqahExpense.aggregate<{ total: number }>([
      { $match: { date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);
  return {
    received: receivedAgg[0]?.total ?? 0,
    spent: spentAgg[0]?.total ?? 0,
  };
};

/**
 * Publishes (or re-publishes) a quarter: recomputes received/spent fresh
 * from source data every time, so a published figure can never drift stale
 * — there's no manually-typed amount to fall out of sync. `notes` is the
 * only free-text field, since it's context a number can't capture (e.g.
 * "includes December server renewal"). Publishing an already-published
 * quarter again is just how you refresh its numbers or edit its notes.
 */
export const publishQuarterly = async (
  quarter: string,
  notes: string | undefined
): Promise<IDonationStats> => {
  const { received, spent } = await calculateQuarterlyPreview(quarter);
  // Read, change, save of one document that every quarter shares: in a
  // transaction, two publishes at once conflict and the later one reruns, so
  // neither quarter overwrites the other (audit P1-9).
  return inTx(async () => {
    const stats = await getOrCreateStats();
    const existing = stats.quarterlyBreakdown.find((q) => q.quarter === quarter);
    if (existing) {
      existing.received = received;
      existing.spent = spent;
      existing.published = true;
      if (notes !== undefined) existing.notes = notes;
    } else {
      stats.quarterlyBreakdown.push({
        quarter,
        received,
        spent,
        notes: notes ?? '',
        published: true,
      });
    }
    await stats.save();
    return stats;
  });
};

/** Reversible — hides a quarter from the public page without discarding its
 *  stored notes/numbers, unlike deleteQuarterly below. Publishing again
 *  (which recomputes fresh) is how you bring it back. */
export const unpublishQuarterly = async (quarter: string): Promise<IDonationStats> =>
  inTx(async () => {
    const stats = await getOrCreateStats();
    const existing = stats.quarterlyBreakdown.find((q) => q.quarter === quarter);
    if (!existing) throw httpError(404, 'Quarter not found');
    existing.published = false;
    await stats.save();
    return stats;
  });

export const deleteQuarterly = async (quarter: string): Promise<IDonationStats> =>
  inTx(async () => {
    const stats = await getOrCreateStats();
    stats.quarterlyBreakdown = stats.quarterlyBreakdown.filter(
      (q) => q.quarter !== quarter
    ) as typeof stats.quarterlyBreakdown;
    await stats.save();
    return stats;
  });

/**
 * Internal cost ledger — admin-only, never surfaced publicly. Separate from
 * quarterlyBreakdown.spent (one manually-entered aggregate per quarter for
 * the public page); this is the itemized record behind that figure.
 */
export const listExpenses = async (): Promise<ISadaqahExpense[]> =>
  SadaqahExpense.find().sort({ date: -1 }).limit(500);

export const addExpense = async (
  date: Date,
  amount: number,
  description: string,
  createdBy: string
): Promise<ISadaqahExpense> => SadaqahExpense.create({ date, amount, description, createdBy });

export const deleteExpense = async (id: string): Promise<ISadaqahExpense> => {
  const expense = await SadaqahExpense.findById(id);
  if (!expense) throw httpError(404, 'Expense not found');
  await expense.deleteOne();
  return expense;
};
