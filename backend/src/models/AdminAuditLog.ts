import mongoose, { Document, Schema } from 'mongoose';

/**
 * Append-only trail of every mutating /api/admin/* action, plus sign-ins and
 * who opened whose details. Only entries with `expiresAt` (sign-ins) ever
 * leave it, by themselves. Never updated or deleted from the API — the point is an honest record of what an Ansar (a
 * real, independently-revocable account, not "the second name on a shared
 * password") actually did, for a Servant reviewing later. `metadata` stays
 * small and cheap (e.g. a status transition), never a full before/after
 * document dump.
 */
interface IAdminAuditLog extends Document {
  actorEmail: string;
  /** Firebase uid of the AdminAccount (R9a): stays the same person if the
   *  email is ever changed. Entries before v5.210.8 may have only the
   *  email. */
  actorUid?: string;
  actorRole: 'servant' | 'ansar';
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  /** Set only on sign-ins: MongoDB removes the entry after this moment. */
  expiresAt?: Date;
}

const adminAuditLogSchema = new Schema<IAdminAuditLog>({
  actorEmail: { type: String, required: true },
  actorUid: { type: String },
  actorRole: { type: String, enum: ['servant', 'ansar'], required: true },
  action: { type: String, required: true },
  targetType: { type: String, required: true },
  targetId: { type: String, required: true },
  metadata: { type: Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date },
});

adminAuditLogSchema.index({ createdAt: -1 });
adminAuditLogSchema.index({ actorEmail: 1, createdAt: -1 });
// An entry without expiresAt is never removed.
adminAuditLogSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model<IAdminAuditLog>('AdminAuditLog', adminAuditLogSchema);
