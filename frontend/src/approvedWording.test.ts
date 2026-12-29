import { describe, expect, it } from 'vitest';
import bn from './locales/bn/common.json';
import en from './locales/en/common.json';

// Words the owner approved for the website and the phone app (2026-12-30): রমজান, রোজা and নামাজ
// everywhere, রামাদান only in the greeting, and "Prayer" in English. The phone app has the same test.
const OLD = /রমযান|রমাদান|রামাযান|রোযা|নামায|সালাত/;

/** Published wording of a hadith or an ayah keeps its spelling until the owner decides about it. */
const QUOTED = [
  /রমযান শুরু হলে জান্নাতের দরজাগুলো/g, // Bukhari 1898/1899
  /রমযানের পর সর্বোত্তম রোজা/g, // Muslim 1163
  /রমযানের শেষ দশকের বেজোড় রাতগুলোতে তা তালাশ করো/g, // Bukhari 2017
  /আশায় রমযানে নামায পড়ে/g, // Bukhari 37
  /পর ছয় রাকাত নামায পড়ে/g, // Ibn Majah 1167
  /ফজরের নামাযের পর সূর্য উদিত হওয়া পর্যন্ত কোনো নামায নেই/g, // Bukhari 586
  /তিন সময়ে আমাদের নামায পড়তে নিষেধ/g, // Muslim 831
  /দুই রাকাত দুহা নামায পড়তে/g, // Bukhari 1981
  /ফরয নামাযের পর (সবচেয়ে উত্তম|সর্বোত্তম) নামায হলো রাতের নামায/g, // Muslim 1163
  /শুরু হলে নামায ছেড়ে দাও, আর শেষ হলে রক্ত ধুয়ে নিয়ে নামায পড়ো/g, // the hadith of Fatimah
  /দুই আযানের মাঝে নামায আছে/g, // agreed upon
  /দুই ইদের সালাত খুতবার আগে/g, // Bukhari 963
  /মুসলিম বান্দা নামাযরত অবস্থায়/g, // Muslim 852
  /জুমুআর সালাত জামাতে আদায় করা/g, // Abu Dawud 1067
  /প্রতি ফরয নামাযের পর আয়াতুল কুরসি পাঠ করে/g, // an-Nasa'i, al-Kubra 9848
  /চাশতের নামায চার রাকাত/g, // Muslim 719
  /তোমাদের রাতের নামাযের শেষে/g, // Bukhari 998
  /দুই রাকাত নামায (পড়ে, তার|না পড়া পর্যন্ত|পড়ে, তারপর)/g, // Bukhari 159, 1163; Tirmidhi 479
];
/** The narrations on the Musafir page and of the Friday hour: `textBn`, beside their source. */
const NARRATION = /textBn:\s*'(?:\\.|[^'\\])*'/g;
/** Names of prayers and of a surah, not the word itself. */
const NAMES = /সালাতু[লদতযসশ]|মুরসালাত/g;
/** The tile that opens the prayer page from Settings, next to "Prayer times": its name is not decided yet. */
const OPEN = /"group": \{[^}]*"salat": "সালাত"/g;

const clean = (s: string) =>
  [...QUOTED, NARRATION, NAMES, OPEN].reduce((out, re) => out.replace(re, ''), s);

const sources = import.meta.glob<string>(
  [
    './**/*.{ts,tsx,json}',
    '!./**/*.test.{ts,tsx}',
    // the duas of the prophets, retold from the Quran
    '!./utils/quranMeta.ts',
  ],
  { query: '?raw', import: 'default', eager: true }
);

const strings = (v: unknown, path = ''): Array<[string, string]> =>
  typeof v === 'string'
    ? [[path, v]]
    : Object.entries(v as object).flatMap(([k, x]) => strings(x, path ? `${path}.${k}` : k));

describe('approved wording', () => {
  it('Bangla: রমজান, রোজা and নামাজ in every text of the website', () => {
    expect(Object.keys(sources)).toContain('./locales/bn/common.json');
    const bad = Object.entries(sources).flatMap(([file, text]) =>
      clean(text)
        .split('\n')
        .filter((line) => OLD.test(line))
        .map((line) => `${file}: ${line.trim()}`)
    );
    expect(bad).toEqual([]);
  });

  it('Bangla: রামাদান only in the greeting', () => {
    const all = Object.values(sources).join('\n');
    expect(all.match(/রামাদান[^"']{0,8}/g)).toEqual(['রামাদান মুবারক!']);
    expect(bn.fasting.ramadanMubarak).toBe('রামাদান মুবারক!');
  });

  it('English: "Prayer", with "Salat" only in the names of prayers', () => {
    const bad = strings(en)
      .filter(([key]) => key !== 'settings.erase.group.salat') // see OPEN
      .map(([key, v]) => [key, v.replace(/\{\{salat\}\}/g, '')] as const)
      .filter(([, v]) => /(^|[^\p{L}])[sṣ]al[aā][th]h?(?!\p{L})(?! al-)/iu.test(v))
      .map(([key]) => key);
    expect(bad).toEqual([]);
  });

  it('the settings of the Prayer Tracker have one name everywhere', () => {
    expect(en.salatSettings.title).toBe('Prayer Tracker settings');
    expect(bn.salatSettings.title).toBe('নামাজ ট্র্যাকার সেটিংস');
    const all = Object.values(sources).join('\n');
    expect(all.match(/salat settings|(সালাত|নামাজের|নামাজ) সেটিংস/gi)).toBeNull();
  });
});
