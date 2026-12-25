import mongoose, { Document, Schema } from 'mongoose';

/** The whole message, closing lines included (updateEmail.service withTrailer). */
export const UPDATE_EMAIL_MAX = 10_000;

export type UpdateEmailAudience = 'brother' | 'sister' | 'all' | 'custom';
export type NotSetMode = 'include' | 'skip' | 'selected';

/** prepared: written by an Ansar, waits for the Servant to send it.
 *  cancelled: the people still waiting never get it. */
export type CampaignState = 'prepared' | 'sending' | 'paused' | 'cancelled' | 'done';

export interface IUpdateEmailRecipient {
  uid: string;
  email: string;
  name: string;
  /** The group the account was picked from. */
  group: 'male' | 'female' | 'unset' | 'custom';
  /** skipped: the person turned update emails off, or the account is blocked or gone. */
  status: 'pending' | 'sent' | 'failed' | 'skipped';
  sentAt?: Date;
  error?: string;
}

/**
 * One "send an update email" action from the admin Broadcast page: who it
 * went to and what happened to each address. Sent from ansar@bustandeen.com by
 * the server, after the answer (see updateEmail.service.ts).
 */
export interface IUpdateEmailCampaign extends Document {
  subject: string;
  body: string;
  audience: UpdateEmailAudience;
  /** Not used for a custom-recipient send. */
  notSetMode?: NotSetMode;
  createdBy: string;
  createdAt: Date;
  recipients: IUpdateEmailRecipient[];
  /** What the team wants. Null: from before v5.220.0, so its sending stopped
   *  with the tab; only a person starts it again. */
  state?: CampaignState | null;
  /** Why the server paused it by itself. */
  pausedReason?: string | null;
  /** Set while one request sends (or resets failed ones), so a second one
   *  never sends the same emails. Expires on its own if that request dies. */
  sendingUntil?: Date | null;
}

const recipientSchema = new Schema<IUpdateEmailRecipient>(
  {
    uid: { type: String, required: true },
    email: { type: String, required: true },
    name: { type: String, default: '' },
    group: { type: String, enum: ['male', 'female', 'unset', 'custom'], required: true },
    status: { type: String, enum: ['pending', 'sent', 'failed', 'skipped'], default: 'pending' },
    sentAt: { type: Date },
    error: { type: String, maxlength: 300 },
  },
  { _id: false }
);

const campaignSchema = new Schema<IUpdateEmailCampaign>({
  subject: { type: String, required: true, maxlength: 200 },
  body: { type: String, required: true, maxlength: UPDATE_EMAIL_MAX },
  audience: { type: String, enum: ['brother', 'sister', 'all', 'custom'], required: true },
  notSetMode: { type: String, enum: ['include', 'skip', 'selected'] },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, index: true },
  recipients: { type: [recipientSchema], default: [] },
  state: {
    type: String,
    enum: ['prepared', 'sending', 'paused', 'cancelled', 'done', null],
    default: null,
  },
  pausedReason: { type: String, default: null, maxlength: 300 },
  sendingUntil: { type: Date, default: null },
});

export default mongoose.model<IUpdateEmailCampaign>('UpdateEmailCampaign', campaignSchema);
