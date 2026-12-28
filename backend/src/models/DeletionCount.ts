import mongoose, { Schema } from 'mongoose';

/** How many accounts were deleted in one month. Numbers only: nothing here says who. */
export interface IDeletionCount {
  /** Bangladesh month, YYYY-MM. */
  _id: string;
  byUser: number;
  byAdmin: number;
}

const deletionCountSchema = new Schema<IDeletionCount>({
  _id: { type: String, required: true },
  byUser: { type: Number, default: 0 },
  byAdmin: { type: Number, default: 0 },
});

export default mongoose.model<IDeletionCount>('DeletionCount', deletionCountSchema);
