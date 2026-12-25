// What the birthday page quotes. The meanings are in the locales (birthday.*), in plain words;
// here is what must never be retyped: the Arabic, and which ayah or hadith each part rests on.
// The Arabic is copied by script from public/quran/uthmani (Tanzil v1.1): birthday.test.ts
// compares every excerpt with that text.
//
// Left out on purpose (research of 2026-12-25), do not add without a scholar:
// - any act for the birthday itself, a fast included: scholars who allow marking the day give
//   none, and many (the Permanent Committee, Ibn ʿUthaymīn) advise against marking it;
// - the hadith on fasting Mondays ("the day I was born") as a yearly example: it is about
//   every Monday;
// - the hadith of the wise person who takes himself to account (weak) and of the questions
//   about one's life and youth (grade disputed);
// - any claim that deeds before forty count for more: no text says so.
// Why "after he had passed forty" is safe to say of Umar (RA): registry.ts, tirmidhi 3747.

export interface BirthdayRef {
  text: string;
  url: string;
}

export const BIRTHDAY_ARABIC = {
  forty: {
    surah: 46,
    ayah: 15,
    text: 'رَبِّ أَوْزِعْنِىٓ أَنْ أَشْكُرَ نِعْمَتَكَ ٱلَّتِىٓ أَنْعَمْتَ عَلَىَّ وَعَلَىٰ وَٰلِدَىَّ وَأَنْ أَعْمَلَ صَٰلِحًۭا تَرْضَىٰهُ وَأَصْلِحْ لِى فِى ذُرِّيَّتِىٓ ۖ إِنِّى تُبْتُ إِلَيْكَ وَإِنِّى مِنَ ٱلْمُسْلِمِينَ',
  },
  thanks: { surah: 14, ayah: 7, text: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ' },
  parents: { surah: 17, ayah: 24, text: 'رَّبِّ ٱرْحَمْهُمَا كَمَا رَبَّيَانِى صَغِيرًۭا' },
  ahead: { surah: 59, ayah: 18, text: 'وَلْتَنظُرْ نَفْسٌۭ مَّا قَدَّمَتْ لِغَدٍۢ' },
} as const;

export const BIRTHDAY_REFS = {
  shade: { text: 'Ṣaḥīḥ al-Bukhārī 660', url: 'https://sunnah.com/bukhari:660' },
  closer: { text: 'Ṣaḥīḥ al-Bukhārī 6502', url: 'https://sunnah.com/bukhari:6502' },
  forty: { text: 'Quran 46:15', url: 'https://quran.com/46/15' },
  fortyNext: { text: 'Quran 46:16', url: 'https://quran.com/46/16' },
  revelation: { text: 'Ṣaḥīḥ al-Bukhārī 3851', url: 'https://sunnah.com/bukhari:3851' },
  itikaf: { text: 'Ṣaḥīḥ al-Bukhārī 2044', url: 'https://sunnah.com/bukhari:2044' },
  umar: { text: 'Jāmiʿ at-Tirmidhī 3747 · ṣaḥīḥ', url: 'https://sunnah.com/tirmidhi:3747' },
  thanks: { text: 'Quran 14:7', url: 'https://quran.com/14/7' },
  parents: { text: 'Quran 17:24', url: 'https://quran.com/17/24' },
  ahead: { text: 'Quran 59:18', url: 'https://quran.com/59/18' },
  longLife: { text: 'Jāmiʿ at-Tirmidhī 2329 · ḥasan', url: 'https://sunnah.com/tirmidhi:2329' },
} satisfies Record<string, BirthdayRef>;
