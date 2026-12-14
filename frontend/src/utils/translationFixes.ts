// Repairs for letters lost in the two Bangla translations we offer.
//
// The files come from tanzil.net by way of alquran.cloud, and the damage is in
// Tanzil's own copy (checked 2026-12-14 against tanzil.net/trans/bn.bengali), so
// every site that took it shows the same: a conjunct of the old font became
// "?2480;" or a stray foreign letter.
//
// Nothing here is our wording. Only the damaged word is given back, read from a
// copy of the same translation that did not pass through Tanzil
// (ebanglalibrary.com/topics/<surah>-<ayah>), where the letters around the
// conjunct are whole, and from how the same edition spells the word elsewhere
// (74:3, 56:71, 50:10, 11:70). That copy has no page for 26:211: there the
// damaged code itself names the letter. 2:138, 3:33, 3:156, 4:11, 6:99, 7:181,
// 11:79, 37:35 and the three of bn.hoque are slips of one or two signs.
//
// Each pair is [as it arrives, as it should read]. All 6236 āyāt of both were
// scanned; once the source mends one, its pair simply no longer matches.

type Fix = readonly [broken: string, whole: string];

export const TRANSLATION_FIXES: Record<string, Record<string, Fix>> = {
  'bn.bengali': {
    '2:138': ['পারে?আমরা', 'পারে? আমরা'],
    '2:230': ['কতৃ\ua9a32453;', 'কর্তৃক'],
    '3:33': ['\u0360ও', ' ও'],
    '3:97': ['সামর্থ?2480;', 'সামর্থ্য র'],
    '3:125': ['চিহি\u07e6#2468;', 'চিহ্নিত'],
    '3:156': ['কিছুৃই', 'কিছুই'],
    '4:11': ['দু?জন', 'দু’জন'],
    '5:9': ['তা\u02e6#2503;দর', 'তাদের'],
    '5:64': ['প্রজ্জ?482;িত', 'প্রজ্জ্বলিত'],
    '6:83': ['সম্প্র\u07a6#2470;া', 'সম্প্রদা'],
    '6:99': ['সেুগ', 'সেগ'],
    '6:151': ['দারিদ্রে?480;', 'দারিদ্র্যের'],
    '7:181': ['চিার', 'বিচার'],
    '9:28': ['দারিদ্রে?480;', 'দারিদ্র্যের'],
    '9:86': ['সামর্থ?476;ান', 'সামর্থ্যবান'],
    '10:83': ['কর্ত\ua9a32499;ত্ব', 'কর্তৃত্ব'],
    '11:40': ['পূর্বহে\u07e6#2439;', 'পূর্বাহ্নেই'],
    '11:79': ['বলল ু তুমি', 'বলল তুমি'],
    '12:76': ['কিু\u6826#2438;ল্লাহ', 'কিন্তু আল্লাহ'],
    '13:4': ['খজ্জ\ua9a32497;র', 'খর্জুর'],
    '16:5': ['আহার্যে?2474;', 'আহার্য্যে প'],
    '16:7': ['পরিশ্র\u06e6#2478;', 'পরিশ্রম'],
    '16:44': ['নি\ua9a32503;দশাবলী', 'নির্দেশাবলী'],
    '17:59': ['কতৃ\ua9a32453;', 'কর্তৃক'],
    '17:111': ['মাহাত্ন?2476;', 'মাহাত্ম্য ব'],
    '18:95': ['সামর্থ?2470;', 'সামর্থ্য দ'],
    '20:59': ['পূর্বাহে\u07e0', 'পূর্বাহ্নে '],
    '20:96': ['পদচিহে\u07e6#2480;', 'পদচিহ্নের'],
    '22:3': ['সম্প\ua9a32503;ক', 'সম্পর্কে'],
    '22:41': ['সামর্থ?2470;', 'সামর্থ্য দ'],
    '23:68': ['সম্প\ua9a32503;ক', 'সম্পর্কে'],
    '23:71': ['মধ্যবর্ত\ua9a32496;', 'মধ্যবর্তী'],
    '23:88': ['কতৃর্\ua9a32468;্ব', 'কর্তৃত্ব'],
    '24:55': ['কতৃ\ua9a32468;্ব', 'কর্তৃত্ব'],
    '24:60': ['ন্দর্য?2474;', 'ন্দর্য্য প'],
    '26:211': ['সামর্থ?451;', 'সামর্থ্যও'],
    '27:19': ['সামর্থ?2470;', 'সামর্থ্য দ'],
    '27:64': ['মর্ত?2469;', 'মর্ত্য থ'],
    '28:40': ['সমু\u02e6#2503;দ্র', 'সমুদ্রে'],
    '28:46': ['পূ\ua9a32503;ব', 'পূর্বে'],
    '28:71': ['কর্ণ\ua9a32474;াত', 'কর্ণপাত'],
    '30:18': ['অপরাহে\u07e0ও মধ্যাহে\u07e6#2404;', 'অপরাহ্নে ও মধ্যাহ্নে।'],
    '37:35': ['েনই', 'নেই'],
    '40:3': ['সামর্থ?476;ান', 'সামর্থ্যবান'],
    '46:15': ['সামর্থে?480;', 'সামর্থ্যের'],
    '47:4': ['তা\u02e6#2503;দর', 'তাদের'],
    '51:34': ['চিহি\u07e6#2468;', 'চিহ্নিত'],
    '52:48': ['পালনকর্ত\ua9a32494;র', 'পালনকর্তার'],
    '59:23': ['মাহাত্ন?486;ীল', 'মাহাত্ম্যশীল'],
    '65:6': ['সামর্থ?2437;ন', 'সামর্থ্য অন'],
    '82:19': ['কতৃ\ua9a32468;্ব', 'কর্তৃত্ব'],
  },
  'bn.hoque': {
    '33:10': ['বিারিত', 'বিস্ফারিত'],
    '34:36': ['অধিাকাংশ', 'অধিকাংশ'],
    '69:11': ['করেলিাম', 'করেছিলাম'],
  },
};

/** One āyah's translation with its damaged word, if it has one, made whole. */
export function mendTranslation(edition: string, surah: number, ayah: number, text: string) {
  const fix = TRANSLATION_FIXES[edition]?.[`${surah}:${ayah}`];
  return fix ? text.replace(fix[0], fix[1]) : text;
}
