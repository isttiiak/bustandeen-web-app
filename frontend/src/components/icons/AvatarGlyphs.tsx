// Preset profile avatars: drawn marks (avatarArt.tsx) on a solid theme colour, stored as a
// short id in User.avatarId. No photo uploads: Firebase Storage is not enabled. Keep AVATARS
// in the order of backend/src/utils/avatars.ts, and never remove an id: people have chosen it.

import { AVATAR_ART, type AvatarArtId } from './avatarArt.js';

/** Class names are literal strings so Tailwind generates them. */
const TONE = {
  emerald: 'bg-brand-emerald-dim',
  gold: 'bg-brand-gold-dim',
  info: 'bg-brand-info-dim',
  pink: 'bg-brand-pink-dim',
  warm: 'bg-brand-warm-dim',
} as const;

/** The groups of the picker, in its order. */
export const AVATAR_GROUPS = ['sky', 'masjid', 'land', 'things', 'pattern', 'garden'] as const;

export interface AvatarPreset {
  id: AvatarArtId;
  label: string;
  group: (typeof AVATAR_GROUPS)[number];
  tone: keyof typeof TONE;
}

export const AVATARS: readonly AvatarPreset[] = [
  { id: 'leaf', label: 'Leaf', group: 'garden', tone: 'emerald' },
  { id: 'palm', label: 'Palm', group: 'garden', tone: 'gold' },
  { id: 'crescent', label: 'Crescent', group: 'sky', tone: 'info' },
  { id: 'star', label: 'Star', group: 'pattern', tone: 'gold' },
  { id: 'lantern', label: 'Lantern', group: 'masjid', tone: 'warm' },
  { id: 'arch', label: 'Arch', group: 'masjid', tone: 'emerald' },
  { id: 'dome', label: 'Dome', group: 'masjid', tone: 'info' },
  { id: 'olive', label: 'Olive', group: 'garden', tone: 'info' },
  { id: 'rose', label: 'Rose', group: 'garden', tone: 'pink' },
  { id: 'mountain', label: 'Mountain', group: 'land', tone: 'info' },
  { id: 'wave', label: 'Wave', group: 'land', tone: 'emerald' },
  { id: 'book', label: 'Book', group: 'masjid', tone: 'gold' },
  { id: 'sun', label: 'Sun', group: 'sky', tone: 'gold' },
  { id: 'sunrise', label: 'Sunrise', group: 'sky', tone: 'warm' },
  { id: 'stars', label: 'Stars', group: 'sky', tone: 'emerald' },
  { id: 'cloud', label: 'Rain cloud', group: 'sky', tone: 'pink' },
  { id: 'planet', label: 'Planet', group: 'sky', tone: 'gold' },
  { id: 'minaret', label: 'Minaret', group: 'masjid', tone: 'pink' },
  { id: 'rehal', label: 'Book stand', group: 'masjid', tone: 'warm' },
  { id: 'tasbih', label: 'Tasbih', group: 'masjid', tone: 'emerald' },
  { id: 'mat', label: 'Prayer mat', group: 'masjid', tone: 'info' },
  { id: 'dunes', label: 'Dunes', group: 'land', tone: 'warm' },
  { id: 'boat', label: 'Boat', group: 'land', tone: 'gold' },
  { id: 'tent', label: 'Tent', group: 'land', tone: 'pink' },
  { id: 'bridge', label: 'Bridge', group: 'land', tone: 'info' },
  { id: 'fountain', label: 'Fountain', group: 'land', tone: 'emerald' },
  { id: 'compass', label: 'Compass', group: 'things', tone: 'gold' },
  { id: 'hourglass', label: 'Hourglass', group: 'things', tone: 'info' },
  { id: 'cup', label: 'Cup', group: 'things', tone: 'warm' },
  { id: 'key', label: 'Key', group: 'things', tone: 'emerald' },
  { id: 'pen', label: 'Pen', group: 'things', tone: 'pink' },
  { id: 'ewer', label: 'Ewer', group: 'things', tone: 'gold' },
  { id: 'rosette', label: 'Rosette', group: 'pattern', tone: 'pink' },
  { id: 'weave', label: 'Weave', group: 'pattern', tone: 'emerald' },
  { id: 'tile', label: 'Tile', group: 'pattern', tone: 'warm' },
];

export function avatarById(id: string | null | undefined) {
  return AVATARS.find((a) => a.id === id);
}

/** A preset avatar disc; size via className (e.g. "w-10 h-10"). */
export function AvatarDisc({ id, className = 'w-10 h-10' }: { id: string; className?: string }) {
  const av = avatarById(id);
  if (!av) return null;
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full text-on-color ${TONE[av.tone]} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className="w-[60%] h-[60%]"
      >
        {AVATAR_ART[av.id]}
      </svg>
    </span>
  );
}

/**
 * Anyone's picture: their photo (Google), else their preset avatar, else the
 * first letter of their name.
 */
export function UserAvatar({
  photoUrl,
  avatarId,
  name,
  className = 'w-10 h-10',
}: {
  photoUrl?: string | null;
  avatarId?: string | null;
  name?: string | null;
  className?: string;
}) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt=""
        referrerPolicy="no-referrer"
        className={`rounded-full object-cover ${className}`}
      />
    );
  }
  if (avatarById(avatarId)) return <AvatarDisc id={avatarId!} className={className} />;
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-brand-emerald/20 text-brand-emerald font-bold ${className}`}
    >
      {(name?.trim()?.[0] ?? '?').toUpperCase()}
    </span>
  );
}
