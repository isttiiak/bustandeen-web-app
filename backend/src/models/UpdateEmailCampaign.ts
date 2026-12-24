import mongoose, { Document, Schema } from 'mongoose';

/** The whole message, closing lines included (updateEmail.service withTrailer). */
export const UPDATE_EMAIL_MAX = 10_000;

export type UpdateEmailAudience = 'brother' | 'sister' | 'all' | 'custom';
export type NotSetMode = 'include' | 'skip' | 'selected';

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
 * went to and what happened to each address. Sent from ansar@bustandeen.com in
 * small chunks (see updateEmail.service.ts) so a large audience never has to
 * fit inside one serverless request.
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
  /** Set while one request sends a chunk (or resets failed ones), so a
   *  second tab or a retried request never sends the same chunk again.
   *  Expires on its own if that request dies. */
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
  sendingUntil: { type: Date, default: null },
});

export default mongoose.model<IUpdateEmailCampaign>('UpdateEmailCampaign', campaignSchema);
