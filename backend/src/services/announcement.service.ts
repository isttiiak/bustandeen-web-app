import Announcement, { IAnnouncement } from '../models/Announcement.js';
import { httpError } from '../utils/httpError.js';

/** What a banner says. Everything is given each time; null is none. */
export interface BannerText {
  title: string;
  body: string;
  titleBn: string | null;
  bodyBn: string | null;
  link: string | null;
  expiresAt: Date | null;
}
export interface NewBanner extends BannerText {
  country: string | null;
  /** Null: now. */
  startsAt: Date | null;
}

type Dates = Pick<IAnnouncement, 'startsAt' | 'createdAt' | '_id'>;
const startOf = (a: Dates) => (a.startsAt ?? a.createdAt).getTime();
const hasStarted = (a: Dates) => startOf(a) <= Date.now();
const hasEnded = (a: IAnnouncement) => !!a.expiresAt && a.expiresAt.getTime() <= Date.now();
/** The last started first; the id settles two of the same millisecond. */
const lastStartedFirst = (a: Dates, b: Dates) =>
  startOf(b) - startOf(a) || String(b._id).localeCompare(String(a._id));

const activeFor = (country: string | null) =>
  // null also finds banners from before v5.220.0, which have no country.
  Announcement.find({ active: true, country: { $eq: country } });

/** Switches off the banners this one took the place of. */
const switchOffBefore = async (doc: IAnnouncement): Promise<void> => {
  const before = (await activeFor(doc.country ?? null)).filter(
    (a) => String(a._id) !== String(doc._id) && hasStarted(a) && lastStartedFirst(doc, a) < 0
  );
  await Announcement.updateMany(
    { _id: { $in: before.map((a) => a._id) } },
    { $set: { active: false } }
  );
};

/** Saves the new banner first: if that fails, the site keeps the one it had.
 *  If switching the others off fails, visitors still get the last started one.
 *  A banner for later changes nothing until it starts. */
export const createAnnouncement = async (
  banner: NewBanner,
  createdBy: string
): Promise<IAnnouncement> => {
  const doc = await Announcement.create({ ...banner, createdBy });
  if (hasStarted(doc)) await switchOffBefore(doc);
  return doc;
};

export const listAnnouncements = async (): Promise<IAnnouncement[]> =>
  Announcement.find().sort({ createdAt: -1 }).limit(50);

/**
 * What visitors can be shown now: for everyone and for each country, the
 * banner that started last. When that one has ended there is none: an earlier
 * banner it replaced does not come back.
 */
export const getLiveAnnouncements = async (): Promise<IAnnouncement[]> => {
  const started = (await Announcement.find({ active: true }))
    .filter(hasStarted)
    .sort(lastStartedFirst);
  const seen = new Set<string | null>();
  return started.filter((a) => {
    const audience = a.country ?? null;
    if (seen.has(audience)) return false;
    seen.add(audience);
    return !hasEnded(a);
  });
};

/** Corrects a banner that is shown now or waits for its start. It keeps its id,
 *  so whoever closed it for good is not shown it again. An earlier banner is
 *  history: "Reopen as new" publishes it again. A start that has passed stays. */
export const updateAnnouncement = async (
  id: string,
  { startsAt, ...text }: BannerText & { startsAt: Date | null }
): Promise<IAnnouncement> => {
  const doc = await Announcement.findById(id);
  if (!doc) throw httpError(404, 'Announcement not found');
  const waits = doc.active && !hasStarted(doc);
  const shown = (await getLiveAnnouncements()).some((a) => String(a._id) === String(doc._id));
  if (!waits && !shown) {
    throw httpError(
      409,
      'This banner is no longer shown, so it cannot be edited. Reopen it as new.'
    );
  }
  doc.set(text);
  if (waits) doc.startsAt = startsAt ?? new Date();
  await doc.save();
  if (waits && hasStarted(doc)) await switchOffBefore(doc);
  return doc;
};

export const deactivateAnnouncement = async (id: string): Promise<IAnnouncement> => {
  const doc = await Announcement.findById(id);
  if (!doc) throw httpError(404, 'Announcement not found');
  // The one it replaced must not come back.
  if (doc.active && hasStarted(doc)) await switchOffBefore(doc);
  doc.active = false;
  await doc.save();
  return doc;
};
