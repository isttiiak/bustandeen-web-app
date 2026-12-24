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

/** Not switched off and not ended: what visitors can be shown. */
const live = () => ({
  active: true,
  $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
});

/** Corrects the banner visitors see now. It keeps its id, so whoever closed it
 *  for good is not shown it again. An earlier banner is history: "Reopen as
 *  new" publishes it again. */
export const updateAnnouncement = async (
  id: string,
  change: { title: string; body: string; expiresAt: Date | null }
): Promise<IAnnouncement> => {
  const doc = await Announcement.findOneAndUpdate(
    { _id: { $eq: id }, ...live() },
    { $set: change },
    { returnDocument: 'after', runValidators: true }
  );
  if (doc) return doc;
  if (!(await Announcement.exists({ _id: { $eq: id } })))
    throw httpError(404, 'Announcement not found');
  throw httpError(409, 'This banner is no longer shown, so it cannot be edited. Reopen it as new.');
};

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
  Announcement.findOne(live()).sort({ createdAt: -1, _id: -1 });
