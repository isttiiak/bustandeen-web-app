import mongoose, { Document, Schema } from 'mongoose';

/**
 * An in-app banner the team can publish without a code deploy (e.g. "Ramadan
 * hours changed"). Each audience (everyone, or one country) sees at most one:
 * the one that started last (announcement.service.ts).
 */
export interface IAnnouncement extends Document {
  title: string;
  body: string;
  /** Bangla, both or none. Without it Bangla readers get the text above. */
  titleBn?: string | null;
  bodyBn?: string | null;
  /** An https address, or a path of the site ("/calendar"). */
  link?: string | null;
  /** ISO code; null is everyone. Each device decides if it is meant. */
  country?: string | null;
  active: boolean;
  createdBy: string;
  createdAt: Date;
  /** Missing on banners from before v5.220.0: they started when created. */
  startsAt?: Date | null;
  expiresAt?: Date | null;
}

const announcementSchema = new Schema<IAnnouncement>({
  title: { type: String, required: true, maxlength: 200 },
  body: { type: String, required: true, maxlength: 2000 },
  titleBn: { type: String, default: null, maxlength: 200 },
  bodyBn: { type: String, default: null, maxlength: 2000 },
  link: { type: String, default: null, maxlength: 500 },
  country: { type: String, default: null, maxlength: 2 },
  active: { type: Boolean, default: true, index: true },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  startsAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
});

export default mongoose.model<IAnnouncement>('Announcement', announcementSchema);
