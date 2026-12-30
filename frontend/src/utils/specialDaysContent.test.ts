import { describe, it, expect } from 'vitest';
import en from '../locales/en/common.json';
import bn from '../locales/bn/common.json';
import { SPECIAL_DAYS } from './islamicCalendar.js';

// Special-day content (en + bn locales and the English SPECIAL_DAYS fallbacks):
// no em dashes, and the words themselves stay exactly as they were when the
// dashes were replaced (2026-10-09). The fingerprints below hash each day's
// words with punctuation and case removed, so a punctuation-only edit keeps
// them; changing a word fails here on purpose. Religious text: re-verify the
// source before updating a fingerprint. Updated 2026-10-09 for the verified
// citation fixes (Tirmidhī 747, Bukhārī 963, Ibn Mājah 1390, grade notes,
// Friday ṣalawāt note, Laylat al-Qadr ṣadaqah line from 97:3). Friday updated 2026-11-28:
// brothers' and sisters' guidance (Abū Dāwūd 1067, 567, 1052; Bukhārī 879, 881, 900, 934;
// Muslim 443b, 873a; Quran 24:31; Ibn al-Mundhir, al-Ijmāʿ), each checked on sunnah.com / quran.com.
// Eid al-Fiṭr, Eid al-Aḍḥā and Laylat al-Qadr: the sisters' items (Bukhārī 324, 971, 974).
// Updated again 2026-11-28 (reference audit): quotes now in the cited hadith's own words
// (Muslim 852, Abū Dāwūd 2449, Bukhārī 1979, 953), the Dhul Ḥijjah quote cites Tirmidhī 757,
// and Qurbānī cites Muslim 1966 (the sacrifice) instead of 1977 (hair and nails).
// Laylat al-Barā'ah 2026-11-30: one reference removed (its link does not mention Ibn Rajab), no other word.
// Arafah 2026-12-24: "the best day of the year" had no source (Abū Dāwūd 1765 names the Day of
// Sacrifice); replaced by Muslim 1348, now in its references.
// 2026-12-27 (language audit): the Bangla was rewritten to read naturally and spelled one way
// throughout; every line was compared with the one before it, and no ruling, number or citation
// changed. Quran 5:3 (en), 9:36 and 97:3 now quote published translations (Saheeh International;
// Rawai Al-Bayan). "Do not miss it" became the reason itself (Muslim 1162; Friday's hour).
// 2026-12-27 (owner's answers): the ruling of the Eid prayer left the Eid al-Fiṭr texts for
// /references (fiqh:eid-prayer-ruling); the 15 Shaʿbān fast says scholars differ; the Bangla uses
// the owner's spellings (যুহর, রোজা, ইদ, জাকাত, তারাবি, দ্বীন, জুমুআ), 5:3 and 9:36 kept verbatim.
// 2026-12-28 (citations checked in their context): Muslim 1134 is quoted without "as well"
// (en + bn), and the Bangla of Muslim 443b says it is addressed to women. Both read on sunnah.com.
// 2026-12-30 (owner's choice): the Bangla says রমজান and নামাজ, and no other word changed. The quoted
// hadith (Bukhārī 963, 2017, Muslim 852, 1163, Abū Dāwūd 1067) keep their spelling.
// 2026-12-31 (owner's choice): the Bangla says শা'বান (was শাবান); the quoted Ibn Mājah 1390 keeps its spelling.
type Dict = Record<string, unknown>;

const strings = (v: unknown): string[] =>
  typeof v === 'string'
    ? [v]
    : v && typeof v === 'object'
      ? Object.values(v as Dict).flatMap(strings)
      : [];

const fnv1a = (s: string) => {
  let h = 0x811c9dc5;
  for (const c of s) {
    h ^= c.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
};

const wordsFingerprint = (v: unknown) =>
  fnv1a(
    strings(v)
      .join(' ')
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
      .trim()
      .toLowerCase()
  );

const FINGERPRINTS = {
  en: {
    arafah: 'cf424923',
    ashura: 'd40b1af3',
    ayyam_al_bid: '39a8efaf',
    dhul_hijjah_first10: '09c6fe9f',
    eid_adha: '4f7e1764',
    eid_fitr: 'e8f39f07',
    fast_mon_thu: 'd5f918b7',
    friday: '06322126',
    islamic_new_year: '8f575c4f',
    laylat_qadr: '096aa66d',
    shab_e_barat: '5443a371',
    typeBadge: '5bfd8f7e',
  },
  bn: {
    arafah: '48122984',
    ashura: '72a75821',
    ayyam_al_bid: '1787f5ce',
    dhul_hijjah_first10: 'a4f543a3',
    eid_adha: 'f9f7f880',
    eid_fitr: 'cefd40e3',
    fast_mon_thu: '91182963',
    friday: 'a69eac82',
    islamic_new_year: 'af49aad4',
    laylat_qadr: '94ede1ee',
    shab_e_barat: '016f8cd4',
    typeBadge: '43588a0c',
  },
} as const;

describe('special-day content', () => {
  it.each([
    ['en', en],
    ['bn', bn],
  ] as const)('%s: no em dash in any specialDays string', (_l, dict) => {
    for (const s of strings(dict.specialDays)) expect(s).not.toContain('—');
  });

  it.each([
    ['en', en],
    ['bn', bn],
  ] as const)('%s: words unchanged (punctuation-only edits)', (lang, dict) => {
    const sd = dict.specialDays as Dict;
    const got = Object.fromEntries(
      Object.keys(FINGERPRINTS[lang]).map((k) => [k, wordsFingerprint(sd[k])])
    );
    expect(got).toEqual(FINGERPRINTS[lang]);
  });

  it('SPECIAL_DAYS fallbacks have no em dash or emoji icon', () => {
    for (const day of SPECIAL_DAYS) {
      for (const s of strings(day)) expect(s).not.toContain('—');
      expect(day).not.toHaveProperty('icon');
      for (const todo of day.todos) expect(todo).not.toHaveProperty('icon');
    }
  });

  it('SPECIAL_DAYS fallbacks match the English locale', () => {
    const sd = en.specialDays as unknown as Record<string, unknown>;
    for (const day of SPECIAL_DAYS) {
      const loc = sd[day.id] as {
        name: string;
        shortDesc: string;
        significance: string;
        todos: { action: string; note?: string }[];
        references: { text: string }[];
      };
      expect(day.name).toBe(loc.name);
      expect(day.shortDesc).toBe(loc.shortDesc);
      expect(day.significance).toBe(loc.significance);
      day.todos.forEach((t, i) => {
        expect(t.action).toBe(loc.todos[i].action);
        if (t.note) expect(t.note).toBe(loc.todos[i].note);
      });
      day.references.forEach((r, i) => expect(r.text).toBe(loc.references[i].text));
    }
  });
});
