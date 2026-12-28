import mongoose from 'mongoose';
import Nudge, { NUDGE_MESSAGE_MAX } from '../models/Nudge.js';
import User from '../models/User.js';
import { closedAmong, NOT_CLOSED } from './accountDeletion.service.js';
import { getOrCreateProfile, visibleFriendPrivacy, publicPicture } from './social.service.js';
import { NUDGE_GAP_MS, getNudgeStatuses } from './nudgeStore.service.js';

export type SendNudgeResult =
  | { ok: true; nudgedAt: string; left: number; nextAt: string }
  | { ok: false; reason: 'unavailable' }
  /** Too soon after the last one: try again at `nextAt` */
  | { ok: false; reason: 'cooldown'; left: number; nextAt: string | null }
  /** No nudges left for this friend (or in all) today */
  | { ok: false; reason: 'limit'; left: 0; nextAt: null };

interface NudgeSender {
  fromUid: string;
  displayName: string;
  photoUrl?: string;
  avatarId?: string;
}

export interface IncomingNudge extends NudgeSender {
  /** How many times this friend has nudged me (the ones still in my history) */
  count: number;
  /** Their latest short message ('' when they added none) */
  message: string;
  nudgedAt: string;
  /** Some of these nudges have not been announced yet (no dialog or toast has told the recipient) */
  fresh: boolean;
}

export interface NudgeHistoryItem extends NudgeSender {
  id: string;
  message: string;
  nudgedAt: string;
  /** Still waiting as a pop-up (not dismissed yet) */
  unseen: boolean;
}

/** Plain text only: control characters and line breaks become spaces. */
function cleanNudgeMessage(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\p{Cc}+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NUDGE_MESSAGE_MAX);
}

/**
 * Can the sender nudge this person? Any friend the sender can see in their
 * circle (not hidden, not blocked), however active they are: a friend who is
 * doing less than usual is the very one worth a gentle word, and the sender
 * judges that, not a rule. The daily limit and the wait between nudges apply.
 */
async function isNudgeableFriend(viewerUid: string, friendUid: string): Promise<boolean> {
  const profile = await getOrCreateProfile(viewerUid);
  if (!profile.friends.includes(friendUid) || profile.blocked.includes(friendUid)) return false;
  // Hidden friends are in nobody's circle, so they cannot be nudged either.
  return (await visibleFriendPrivacy([friendUid])).has(friendUid);
}

export async function sendNudge(
  fromUid: string,
  toUid: string,
  rawMessage: unknown
): Promise<SendNudgeResult> {
  if (fromUid === toUid) return { ok: false, reason: 'unavailable' };
  if (!(await isNudgeableFriend(fromUid, toUid))) return { ok: false, reason: 'unavailable' };

  const now = new Date();
  const before = (await getNudgeStatuses(fromUid, now)).of(toUid);
  if (before.left === 0) return { ok: false, reason: 'limit', left: 0, nextAt: null };
  if (before.nextAt) {
    return { ok: false, reason: 'cooldown', left: before.left, nextAt: before.nextAt };
  }

  const nextAt = new Date(now.getTime() + NUDGE_GAP_MS).toISOString();
  try {
    await Nudge.create({
      fromUid,
      toUid,
      message: cleanNudgeMessage(rawMessage),
      createdAt: now,
      slot: Math.floor(now.getTime() / NUDGE_GAP_MS),
    });
    return { ok: true, nudgedAt: now.toISOString(), left: before.left - 1, nextAt };
  } catch (err) {
    // Two taps at once: the unique (pair, window) index lets only one land.
    if ((err as { code?: number }).code === 11000) {
      return { ok: false, reason: 'cooldown', left: before.left, nextAt };
    }
    throw err;
  }
}

/** A closed account keeps its place in the history, without its name. */
async function sendersOf(uids: string[]): Promise<Map<string, NudgeSender>> {
  const users = await User.find({ uid: { $in: uids }, ...NOT_CLOSED }).select(
    'uid displayName photoUrl avatarId'
  );
  return new Map(
    users.map((u) => [
      u.uid,
      {
        fromUid: u.uid,
        displayName: u.displayName || 'Bustandeen user',
        ...publicPicture(u),
      },
    ])
  );
}

const unknownSender = (fromUid: string): NudgeSender => ({
  fromUid,
  displayName: 'Bustandeen user',
});

/**
 * Nudges still waiting for me, one entry per friend, with how many times they
 * nudged me. They wait until I open the friend's card and choose Done or Nudge
 * back (seenAt), however many times a pop-up or toast already announced them
 * (notifiedAt), so closing a window never loses one.
 */
export async function getIncomingNudges(userId: string): Promise<IncomingNudge[]> {
  const rows = await Nudge.find({ toUid: userId, seenAt: null, hiddenAt: null })
    .sort({ createdAt: -1 })
    .limit(50);
  if (!rows.length) return [];
  const profile = await getOrCreateProfile(userId);
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) {
    if (profile.friends.includes(r.fromUid) && !latest.has(r.fromUid)) latest.set(r.fromUid, r);
  }
  for (const uid of await closedAmong([...latest.keys()])) latest.delete(uid);
  const senders = await sendersOf([...latest.keys()]);
  return Promise.all(
    [...latest.entries()].slice(0, 20).map(async ([fromUid, r]) => ({
      ...(senders.get(fromUid) ?? unknownSender(fromUid)),
      count: await Nudge.countDocuments({ fromUid, toUid: userId, hiddenAt: null }),
      message: r.message ?? '',
      nudgedAt: r.createdAt.toISOString(),
      fresh: rows.some((x) => x.fromUid === fromUid && x.notifiedAt === null),
    }))
  );
}

/** I opened the friend's card and chose Done or Nudge back (every waiting one, or only these senders'). */
export async function dismissNudges(userId: string, fromUids?: string[]): Promise<void> {
  const now = new Date();
  const waiting = {
    toUid: userId,
    seenAt: null,
    ...(fromUids?.length ? { fromUid: { $in: fromUids } } : {}),
  };
  // Opening a card also counts as being told, whatever announced it (or nothing did).
  await Nudge.updateMany({ ...waiting, notifiedAt: null }, { $set: { notifiedAt: now } });
  await Nudge.updateMany(waiting, { $set: { seenAt: now } });
}

/** A dialog or toast told me about these (all, or these senders'); they keep waiting on the friend's card. */
export async function markNudgesNotified(userId: string, fromUids?: string[]): Promise<void> {
  await Nudge.updateMany(
    {
      toUid: userId,
      seenAt: null,
      notifiedAt: null,
      ...(fromUids?.length ? { fromUid: { $in: fromUids } } : {}),
    },
    { $set: { notifiedAt: new Date() } }
  );
}

/** The nudges I have received and not deleted, newest first. */
export async function getNudgeHistory(userId: string): Promise<NudgeHistoryItem[]> {
  const rows = await Nudge.find({ toUid: userId, hiddenAt: null })
    .sort({ createdAt: -1 })
    .limit(100);
  if (!rows.length) return [];
  const senders = await sendersOf([...new Set(rows.map((r) => r.fromUid))]);
  return rows.map((r) => ({
    ...(senders.get(r.fromUid) ?? unknownSender(r.fromUid)),
    id: String(r._id),
    message: r.message ?? '',
    nudgedAt: r.createdAt.toISOString(),
    unseen: r.seenAt === null,
  }));
}

/** Delete one nudge from my history. Returns false when it is not mine or already gone. */
export async function deleteNudge(userId: string, id: string): Promise<boolean> {
  if (!mongoose.isValidObjectId(id)) return false;
  const now = new Date();
  const res = await Nudge.updateOne(
    { _id: id, toUid: userId, hiddenAt: null },
    { $set: { hiddenAt: now, seenAt: now } }
  );
  return res.modifiedCount === 1;
}

export interface SentNudgeItem {
  id: string;
  /** The friend I nudged */
  toUid: string;
  displayName: string;
  photoUrl?: string;
  avatarId?: string;
  message: string;
  nudgedAt: string;
}

/** The nudges I have sent and not deleted from my sent list, newest first. */
export async function getSentNudges(userId: string): Promise<SentNudgeItem[]> {
  const rows = await Nudge.find({ fromUid: userId, senderHiddenAt: null })
    .sort({ createdAt: -1 })
    .limit(100);
  if (!rows.length) return [];
  const friends = await sendersOf([...new Set(rows.map((r) => r.toUid))]);
  return rows.map((r) => {
    const { displayName, photoUrl, avatarId } = friends.get(r.toUid) ?? unknownSender(r.toUid);
    return {
      id: String(r._id),
      toUid: r.toUid,
      displayName,
      ...(photoUrl ? { photoUrl } : {}),
      ...(avatarId ? { avatarId } : {}),
      message: r.message ?? '',
      nudgedAt: r.createdAt.toISOString(),
    };
  });
}

/** Delete one nudge from my sent list (the friend's copy is theirs). False when it is not mine. */
export async function deleteSentNudge(userId: string, id: string): Promise<boolean> {
  if (!mongoose.isValidObjectId(id)) return false;
  const res = await Nudge.updateOne(
    { _id: id, fromUid: userId, senderHiddenAt: null },
    { $set: { senderHiddenAt: new Date() } }
  );
  return res.modifiedCount === 1;
}

/** Delete my whole nudge history, received and sent. Returns how many entries were removed. */
export async function clearNudgeHistory(userId: string): Promise<number> {
  const now = new Date();
  const [received, sent] = await Promise.all([
    Nudge.updateMany({ toUid: userId, hiddenAt: null }, { $set: { hiddenAt: now, seenAt: now } }),
    Nudge.updateMany({ fromUid: userId, senderHiddenAt: null }, { $set: { senderHiddenAt: now } }),
  ]);
  return received.modifiedCount + sent.modifiedCount;
}
