import mongoose, { Schema, Document } from 'mongoose';

interface IFastingVow {
  _id: mongoose.Types.ObjectId;
  title: string;
  targetDays: number;
  createdAt: Date;
}

export interface IFastingProfile extends Document {
  userId: string;
  /** Total make-up days the user owes (user-set; completed count derived from logs) */
  qadaOwed: number;
  kaffarah: {
    active: boolean;
    /** 60 for Ramadan-violation kaffarah, 3 for oath kaffarah — user chooses */
    targetDays: number;
    /** First day whose kaffarah fasts count. None on a kaffarah started before v5.254.0 or in an older app. */
    startDate?: string;
    /** The 3 days of an oath only: in a row (also when not set) or apart. See kaffarahCount.ts. */
    oathCount?: 'in_a_row' | 'apart';
  };
  vows: mongoose.Types.DocumentArray<IFastingVow & Document>;
  /** Nights tarawih was prayed, named after the fast that follows the night. Kept apart
   * from the fasts: marking one never makes or changes a fast. Nights marked before
   * v5.194.6 are on the fast's own row (FastingLog.tarawih). */
  tarawihNights: string[];
  createdAt: Date;
  updatedAt: Date;
}

const fastingProfileSchema = new Schema<IFastingProfile>(
  {
    userId: { type: String, required: true, unique: true },
    qadaOwed: { type: Number, default: 0, min: 0, max: 10_000 },
    kaffarah: {
      active: { type: Boolean, default: false },
      targetDays: { type: Number, default: 60, min: 1, max: 10_000 },
      startDate: { type: String },
      oathCount: { type: String, enum: ['in_a_row', 'apart'] },
    },
    vows: {
      type: [
        {
          title: { type: String, required: true, maxlength: 100 },
          targetDays: { type: Number, required: true, min: 1, max: 10_000 },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    tarawihNights: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model<IFastingProfile>('FastingProfile', fastingProfileSchema);
