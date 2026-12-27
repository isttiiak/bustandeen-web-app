// Bangla readers get a HadeethEnc.com link beside the sunnah.com one: the same
// hadith in Bangla, with its grade and a short explanation (owner, 2026-12-28).
// sunnah.com stays the reference; its own Bangla covers Ṣaḥīḥ al-Bukhārī only.
//
// The number is the HadeethEnc record (hadeethenc.com/bn/browse/hadith/<n>).
// Each was matched to our citation by its Arabic on 2026-12-27 or 2026-12-28.
// Only the link is kept here, none of HadeethEnc's text.
//
// Left out on purpose, until HadeethEnc has answered about their Bangla:
// - Muslim 831: limits the forbidden times to the funeral prayer; the Arabic
//   forbids every prayer at those times.
// - Abū Dāwūd 1517 and Tirmidhī 3577: name a different narrator than the Arabic.
// - Bukhārī 1946: "no reward" where the Arabic says "not righteousness".
// A hadith with no record, or one we could not match for certain, has no entry.

const RECORDS: Readonly<Record<string, number | undefined>> = {
  'bukhari:1': 66511,
  'bukhari:6': 6179,
  'bukhari:45': 65298,
  'bukhari:159': 3313,
  'bukhari:168': 3018,
  'bukhari:248': 3316,
  'bukhari:305': 10010,
  'bukhari:306': 3029,
  'bukhari:324': 7200,
  'bukhari:581': 3081,
  'bukhari:586': 3081,
  'bukhari:597': 65088,
  'bukhari:627': 65479,
  'bukhari:645': 3441,
  'bukhari:660': 66234,
  'bukhari:879': 10036,
  'bukhari:881': 5393,
  'bukhari:900': 3325,
  'bukhari:934': 3107,
  'bukhari:963': 5322,
  'bukhari:971': 7200,
  'bukhari:974': 7200,
  'bukhari:998': 11259,
  'bukhari:1000': 3128,
  'bukhari:1099': 10643,
  'bukhari:1145': 10412,
  'bukhari:1149': 65849,
  'bukhari:1166': 3293,
  'bukhari:1183': 11253,
  'bukhari:1503': 4520,
  'bukhari:1804': 5404,
  'bukhari:1898': 10107,
  'bukhari:1899': 10107,
  'bukhari:1901': 4202,
  'bukhari:1923': 4498,
  'bukhari:1943': 4507,
  'bukhari:1957': 4438,
  'bukhari:1969': 6213,
  'bukhari:1979': 6017,
  'bukhari:1981': 4538,
  'bukhari:1985': 4449,
  'bukhari:1991': 10603,
  'bukhari:2017': 4540,
  'bukhari:2024': 4944,
  'bukhari:2044': 2754,
  'bukhari:2736': 10416,
  'bukhari:2840': 4436,
  'bukhari:2993': 6206,
  'bukhari:2996': 3553,
  'bukhari:3282': 3578,
  'bukhari:3293': 65905,
  'bukhari:3370': 5377,
  'bukhari:3851': 65050,
  'bukhari:5009': 6274,
  'bukhari:5027': 5913,
  'bukhari:5641': 3701,
  'bukhari:6306': 5503,
  'bukhari:6307': 4808,
  'bukhari:6346': 5141,
  'bukhari:6389': 5502,
  'bukhari:6405': 5516,
  'bukhari:6502': 6337,
  'bukhari:6682': 5507,
  'bukhari:7392': 10416,
  'muslim:223': 65004,
  'muslim:276': 10406,
  'muslim:335': 3449,
  'muslim:373': 8402,
  'muslim:596': 6259,
  'muslim:597': 10948,
  'muslim:612': 10596,
  'muslim:684': 65088,
  'muslim:713': 65092,
  'muslim:714': 65091,
  'muslim:758': 10412,
  'muslim:780': 6208,
  'muslim:804': 10851,
  'muslim:809': 6265,
  'muslim:810': 65059,
  'muslim:854': 3711,
  'muslim:1079': 10107,
  'muslim:1134': 6217,
  'muslim:1159': 4541,
  'muslim:1163': 11261,
  'muslim:1348': 8288,
  'muslim:1966': 2971,
  'muslim:2018': 3037,
  'muslim:2137': 5475,
  'muslim:2202': 6018,
  'muslim:2588': 5512,
  'muslim:2677': 10416,
  'muslim:2695': 6211,
  'muslim:2698': 3762,
  'muslim:2702': 4809,
  'muslim:2708': 5932,
  'muslim:2723': 3008,
  'muslim:2726': 5508,
  'muslim:2730': 5141,
  'abudawud:311': 10008,
  'abudawud:1052': 65768,
  'abudawud:2449': 10108,
  'abudawud:2600': 3058,
  'abudawud:4023': 5431,
  'abudawud:5088': 6093,
  'abudawud:5095': 3504,
  'tirmidhi:430': 11252,
  'tirmidhi:747': 5908,
  'tirmidhi:757': 6255,
  'tirmidhi:2083': 6270,
  'tirmidhi:2140': 3142,
  'tirmidhi:2329': 3710,
  'tirmidhi:2910': 6275,
  'tirmidhi:3383': 3567,
  'tirmidhi:3388': 6093,
  'tirmidhi:3391': 5490,
  'tirmidhi:3464': 4201,
  'tirmidhi:3525': 3167,
  'tirmidhi:3575': 6082,
  'hisn:77': 3008,
  // an-Nasāʾī, al-Kubrā 9848, which we link through Bulūgh al-Marām
  'bulugh/2/220': 10950,
};

/** The sunnah.com paths that have a HadeethEnc record in Bangla. */
export const HADEETHENC_PATHS: readonly string[] = Object.keys(RECORDS);

/**
 * The Bangla HadeethEnc page for a sunnah.com hadith link, or null when there
 * is none. Narration letters are ignored: muslim:1079a is muslim:1079.
 */
export function hadeethEncUrl(url: string | null | undefined): string | null {
  const path = url?.match(/^https:\/\/sunnah\.com\/([a-z]+[:/][\d/]*\d)[a-z]?$/)?.[1];
  const record = path ? RECORDS[path] : undefined;
  return record ? `https://hadeethenc.com/bn/browse/hadith/${record}` : null;
}
