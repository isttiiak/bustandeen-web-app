import mongoose, { Schema, Document } from 'mongoose';
import type { PrayerId, PrayerLocation } from './SalatLog.js';

/**
 * "Auto-mark prayers" (owner, 2026-12-14): for someone who prays all five, each prayer is
 * marked Done when its time ends. It is a setting with a consent, so it is kept apart from
 * the kaza record (a backup restore replaces that one) and is not part of a backup.
 * The rules live in services/salatAuto.service.ts.
 */
export interface ISalatAutoMark extends Document {
  userId: string;
  on: boolean;
  /** The prayer date it was last turned on. */
  since: string;
  /** The extras; each is off until chosen. No place = not recorded. */
  place?: PrayerLocation;
  tasbeeh: boolean;
  ayatulKursi: boolean;
  /** Days between check-ins. */
  every: number;
  /** The first prayer date the next check-in asks about. */
  checkFrom: string;
  /** The date of the next check-in. Prayers dated from it on wait for the answer. */
  due: string;
  /** Every prayer date up to here was handled once; what is open there stays the person's. */
  through: string;
  /** The prayers of the running date handled already, so a mark they undo is not redone. */
  partial?: { date: string; ids: PrayerId[] };
  /** Dates that were waiting when it was turned off: never counted as missed. */
  held: string[];
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ISalatAutoMark>(
  {
    userId: { type: String, required: true, unique: true },
    on: { type: Boolean, required: true },
    since: { type: String, required: true },
    place: { type: String, enum: ['home', 'mosque', 'jamat'] },
    tasbeeh: { type: Boolean, default: false },
    ayatulKursi: { type: Boolean, default: false },
    every: { type: Number, required: true, min: 1, max: 30 },
    checkFrom: { type: String, required: true },
    due: { type: String, required: true },
    through: { type: String, required: true },
    partial: {
      type: new Schema({ date: { type: String, required: true }, ids: [String] }, { _id: false }),
    },
    held: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model<ISalatAutoMark>('SalatAutoMark', schema);
