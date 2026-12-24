import mongoose, { Document, Schema } from 'mongoose';

/** A saved answer to a common question, written by the team. {{name}} in the
 *  text becomes the person's name when it is put into a reply. */
export interface IReplyTemplate extends Document {
  title: string;
  /** At least one of the two languages is filled in. */
  en: string;
  bn: string;
  updatedBy: string;
  updatedAt: Date;
}

const replyTemplateSchema = new Schema<IReplyTemplate>(
  {
    title: { type: String, required: true, maxlength: 100 },
    en: { type: String, default: '', maxlength: 4000 },
    bn: { type: String, default: '', maxlength: 4000 },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model<IReplyTemplate>('ReplyTemplate', replyTemplateSchema);
