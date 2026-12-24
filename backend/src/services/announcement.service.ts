import Announcement, { IAnnouncement } from '../models/Announcement.js';
import { httpError } from '../utils/httpError.js';

export const createAnnouncement = async (
  title: string,
  body: string,
  createdBy: string,
  expiresAt?: Date
): Promise<IAnnouncement> => {
  // One active announcement at a time. Save the new one first: if that fails,
  // the site keeps the banner it had. If switching the others off fails,
  // visitors still get the newest (getActiveAnnouncement). Only earlier ones
  // are switched off, so two people publishing together cannot end with none.
  const doc = await Announcement.create({ title, body, createdBy, expiresAt: expiresAt ?? null });
  await Announcement.updateMany(
    {
      active: true,
      // The id settles two banners saved in the same millisecond.
      $or: [
        { createdAt: { $lt: doc.createdAt } },
        { createdAt: doc.createdAt, _id: { $lt: doc._id } },
      ],
    },
    { $set: { active: false } }
  );
  return doc;
};

export const listAnnouncements = async (): Promise<IAnnouncement[]> =>
  Announcement.find().sort({ createdAt: -1 }).limit(50);

export const deactivateAnnouncement = async (id: string): Promise<IAnnouncement> => {
  const doc = await Announcement.findByIdAndUpdate(
    id,
    { active: false },
    { returnDocument: 'after' }
  );
  if (!doc) throw httpError(404, 'Announcement not found');
  return doc;
};

/** Public — no auth. Never returns a deactivated or expired announcement. */
export const getActiveAnnouncement = async (): Promise<IAnnouncement | null> =>
  Announcement.findOne({
    active: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  }).sort({ createdAt: -1, _id: -1 });
