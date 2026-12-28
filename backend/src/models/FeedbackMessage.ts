import mongoose, { Document, Schema } from 'mongoose';
import type { AccountCloser } from './User.js';

/**
 * Replaces the old Web3Forms-only path (frontend POSTed straight to a
 * third-party form API — nothing was ever stored or manageable). Both
 * /feedback and /contact submit here now; `kind` distinguishes them for
 * filtering only, the review flow is identical.
 */
type FeedbackKind = 'feedback' | 'contact';
export type FeedbackLang = 'en' | 'bn';
export type FeedbackStatus = 'open' | 'replied' | 'archived';

/** An answer that was sent from the panel, as the person received it. */
interface FeedbackReply {
  body: string;
  sentAt: Date;
  sentBy: string;
}

export interface IFeedbackMessage extends Document {
  name: string;
  email: string;
  message: string;
  category: string[];
  kind: FeedbackKind;
  /** The account it was sent from, or null for a guest. */
  userId: string | null;
  /** Set when the sender's account was closed or deleted, and by whom. */
  accountDeletedBy?: AccountCloser | null;
  /** The language of the confirmation email. Answers repeat its subject. */
  lang: FeedbackLang;
  status: FeedbackStatus;
  /** For the team only, never sent. */
  adminNote?: string | null;
  /** Kept since v5.216.0; older answers are only in the mailbox. */
  replies: FeedbackReply[];
  emailMessageId: string | null;
  repliedAt?: Date | null;
  repliedBy?: string | null;
  ipAddress?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const feedbackMessageSchema = new Schema<IFeedbackMessage>(
  {
    name: { type: String, required: true, maxlength: 200 },
    // Empty for a language request (no email asked) and after account
    // deletion; the feedback form itself always requires one (zod schema).
    email: { type: String, default: '', maxlength: 200 },
    message: { type: String, required: true, maxlength: 4000 },
    category: { type: [String], default: [] },
    kind: { type: String, enum: ['feedback', 'contact'], required: true },
    userId: { type: String, default: null },
    accountDeletedBy: { type: String, enum: ['user', 'admin', null], default: null },
    lang: { type: String, enum: ['en', 'bn'], default: 'en' },
    status: { type: String, enum: ['open', 'replied', 'archived'], default: 'open', index: true },
    adminNote: { type: String, default: null, maxlength: 2000 },
    replies: {
      type: [
        new Schema<FeedbackReply>(
          {
            body: { type: String, required: true },
            sentAt: { type: Date, required: true },
            sentBy: { type: String, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    emailMessageId: { type: String, default: null },
    repliedAt: { type: Date, default: null },
    repliedBy: { type: String, default: null },
    // Abuse-investigation only, never returned by any API response, mirrors
    // Donation.ipAddress's select:false convention.
    ipAddress: { type: String, default: null, select: false },
  },
  { timestamps: true }
);

feedbackMessageSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model<IFeedbackMessage>('FeedbackMessage', feedbackMessageSchema);
