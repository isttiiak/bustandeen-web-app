import { describe, expect, it } from 'vitest';
import { AVATARS, AVATAR_GROUPS, avatarById } from './AvatarGlyphs.js';
import { AVATAR_ART } from './avatarArt.js';
import en from '../../locales/en/common.json';
import bn from '../../locales/bn/common.json';
import src from '../../../../backend/src/utils/avatars.ts?raw';

// The server only accepts ids in backend/src/utils/avatars.ts; a preset the
// picker offers but the server rejects would fail silently for the user.
describe('preset avatars', () => {
  it('match the backend whitelist exactly', () => {
    const block = src.slice(src.indexOf('AVATAR_IDS = ['), src.indexOf('] as const'));
    const backendIds = [...block.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]);
    expect(AVATARS.map((a) => a.id)).toEqual(backendIds);
  });

  it('keep every id people may already have chosen, first and in order', () => {
    expect(
      AVATARS.slice(0, 12)
        .map((a) => a.id)
        .join(' ')
    ).toBe('leaf palm crescent star lantern arch dome olive rose mountain wave book');
  });

  it('have one drawing, a group the picker shows, and a name in both languages', () => {
    expect(new Set(AVATARS.map((a) => a.id)).size).toBe(AVATARS.length);
    expect(Object.keys(AVATAR_ART).sort()).toEqual(AVATARS.map((a) => a.id).sort());
    for (const g of AVATAR_GROUPS) expect(AVATARS.some((a) => a.group === g)).toBe(true);
    for (const dict of [en, bn]) {
      const names = AVATARS.map((a) => (dict.profile.avatar as Record<string, string>)[a.id]);
      expect(names.every(Boolean)).toBe(true);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('look up by id and ignore unknown ids', () => {
    expect(avatarById('leaf')?.label).toBe('Leaf');
    expect(avatarById('unicorn')).toBeUndefined();
    expect(avatarById(null)).toBeUndefined();
  });
});
