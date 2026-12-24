import mongoose, { Schema } from 'mongoose';
import type { AnsarDomain } from './AdminAccount.js';

/**
 * An invitation to become an Ansar (admin audit N15). It is gone once it is
 * accepted or cancelled; the audit log keeps what happened. An expired one
 * stays on the list so the Servant can send it again.
 */
export interface IAdminInvite {
  /** Made from the email (adminInvite.service), so an address has one
   *  invitation at a time without an extra index. */
  _id: string;
  email: string;
  displayName: string | null;
  ansarDomain: AnsarDomain;
  /** SHA-256 of the token in the link; the token itself is never stored. */
  tokenHash: string;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
}

const adminInviteSchema = new Schema<IAdminInvite>(
  {
    _id: { type: String, required: true },
    email: { type: String, required: true },
    displayName: { type: String, default: null },
    ansarDomain: { type: String, enum: ['sadaqah', 'general'], required: true },
    tokenHash: { type: String, required: true },
    createdBy: { type: String, required: true },
    createdAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false }
);

export default mongoose.model<IAdminInvite>('AdminInvite', adminInviteSchema);
