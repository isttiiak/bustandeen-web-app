import mongoose, { Schema, Document } from 'mongoose';

export interface IQuranLog extends Document {
  userId: string;
  /** Local civil date, client-authoritative */
  date: string;
  /** Pages read that day (accumulated; standard 604-page mushaf) */
  pages: number;
  /** Ayat read that day (v4 ayah engine; 1 page ≈ 10 ayat for unit math) */
  ayat: number;
  /** The same day kept apart by track (v5.205.0). Older days only have `ayat`,
   * so these never claim to add up to it. */
  /** Āyāt the khatam bookmark moved forward */
  khatamAyat: number;
  /** Āyāt read outside the khatam */
  readAyat: number;
  /** Āyāt heard on the Listen page */
  listenAyat: number;
  /** Active reading seconds that day, rolled up from QuranReadingSession */
  durationSec: number;
  createdAt: Date;
  updatedAt: Date;
}

const quranLogSchema = new Schema<IQuranLog>(
  {
    userId: { type: String, required: true },
    date: { type: String, required: true },
    pages: { type: Number, default: 0, min: 0, max: 700 },
    ayat: { type: Number, default: 0, min: 0, max: 7000 },
    khatamAyat: { type: Number, default: 0, min: 0 },
    readAyat: { type: Number, default: 0, min: 0 },
    listenAyat: { type: Number, default: 0, min: 0 },
    durationSec: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

quranLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.model<IQuranLog>('QuranLog', quranLogSchema);
