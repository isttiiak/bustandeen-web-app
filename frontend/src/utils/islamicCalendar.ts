// Islamic calendar utilities: Hijri date detection and special day definitions.
// Uses Intl.DateTimeFormat with the islamic-umalqura calendar.
// The Islamic day starts at Maghrib: getHijriToday() accounts for this.

import {
  readSavedPlace,
  weekdayOfYmd,
  ymdNoon,
  calcPrayerTimes,
  getIslamicDay,
} from '@bustandeen/core';
import {
  clampOffset,
  resolveHijriDay,
  type HijriDaySource,
  type MoonSightingRecord,
} from './hijriOffset.js';
import i18n from '../i18n.js';
import { specialDayIds } from './specialDayRules.js';
import type { HijriInputs } from './calendarMonth.js';
import { mayBeEid, moonOpen, openDay, type OpenDay } from './openDay.js';
import { openHijriDay } from './openDayText.js';

interface SpecialDayTodo {
  action: string;
  note?: string;
  /** Shown only to brothers or only to sisters (both, labelled, when gender is unknown). */
  for?: 'brothers' | 'sisters';
}

interface SpecialDayRef {
  text: string;
  url: string;
  grade?: string; // e.g. "Ṣaḥīḥ", "Ḥasan"
}

export interface SpecialDayInfo {
  id: string;
  name: string;
  arabicName: string;
  color: string; // Tailwind-compatible CSS color token
  type: 'weekly' | 'monthly' | 'annual' | 'ramadan';
  shortDesc: string;
  significance: string;
  todos: SpecialDayTodo[];
  references: SpecialDayRef[];
  replaceDhuhrWithJumah?: boolean;
}

// ── All special day definitions ──────────────────────────────────────────────

export const SPECIAL_DAYS: SpecialDayInfo[] = [
  // ── FRIDAY ────────────────────────────────────────────────────────────────
  {
    id: 'friday',
    name: "Friday (Jumu'ah)",
    arabicName: 'يَوْمُ الجُمُعَة',
    color: '#7a9e6e',
    type: 'weekly',
    replaceDhuhrWithJumah: true,
    shortDesc:
      "The master of days. Read Surah Al-Kahf, send abundant ṣalawāt, and brothers attend Jumu'ah.",
    significance:
      "Friday is the best day the sun rises upon. Allah made it a day of gathering (Jumu'ah), supplication, ṣalawāt on the Prophet ﷺ, and the reading of Surah Al-Kahf. There is a hidden hour on Friday in which any du'ā is accepted. The Jumu'ah prayer (khutbah + 2 rak'ahs in congregation) replaces Dhuhr for adult Muslim men. For women it is not obligatory: they pray Ẓuhr at home, or may pray Jumu'ah with the imam.",
    todos: [
      {
        action: "Perform ghusl (ritual bath) before Jumu'ah",
        note: 'Sunnah, highly recommended',

        for: 'brothers',
      },
      {
        action: "Attend Jumu'ah prayer in congregation at a mosque",
        note: 'Farḍ: obligatory for adult Muslim men',

        for: 'brothers',
      },
      {
        action: 'Read Surah Al-Kahf (Quran 18)',
        note: 'Illuminates with light from Friday to Friday',
      },
      {
        action: 'Send abundant ṣalawāt on the Prophet ﷺ',
        note: 'As much as you can, as he ﷺ asked (Sunan Abū Dāwūd 1047)',
      },
      {
        action: "Make du'ā between Asr and Maghrib",
        note: 'The hidden hour of acceptance. Do not miss it',
      },
      {
        action: 'Increase dhikr, istighfār, and Quran recitation throughout the day',
        note: '',
      },
      {
        action: 'Cut nails, wear best clothes, use miswāk and fragrance',
        note: 'Sunnah of the day',
      },
      {
        action: 'Go early to the mosque',
        note: 'Going in the first hour is like offering a camel (Ṣaḥīḥ al-Bukhārī 881)',
        for: 'brothers',
      },
      {
        action: 'Listen to the khutbah in silence',
        note: 'Even asking someone to keep quiet during it is wrong (Ṣaḥīḥ al-Bukhārī 934)',
        for: 'brothers',
      },
      {
        action: "Never leave Jumu'ah out of carelessness",
        note: 'Leaving three in a row out of slackness seals the heart (Sunan Abū Dāwūd 1052)',
        for: 'brothers',
      },
      {
        action: 'Pray Ẓuhr, 4 rakʿahs, at home',
        note: "Jumu'ah is not obligatory for women, and your home is better for prayer (Sunan Abū Dāwūd 1067, 567)",
        for: 'sisters',
      },
      {
        action: "Or attend Jumu'ah at the mosque, if you wish",
        note: "Women heard the Prophet's ﷺ khutbah (Ṣaḥīḥ Muslim 873a). Prayed with the imam, it replaces Ẓuhr (Ibn al-Mundhir, al-Ijmāʿ)",
        for: 'sisters',
      },
      {
        action: 'If you go, dress modestly and fully covered, without perfume',
        note: 'Quran 24:31; Ṣaḥīḥ Muslim 443b',
        for: 'sisters',
      },
    ],
    references: [
      {
        text: '"The best day the sun rises upon is Friday." · Ṣaḥīḥ Muslim 854',
        url: 'https://sunnah.com/muslim:854',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: "Jumu'ah prayer obligation · Quran 62:9",
        url: 'https://quran.com/62/9',
        grade: 'Quran',
      },
      {
        text: '"Whoever reads Surah Al-Kahf on Friday will be illuminated between the two Fridays." · al-Mustadrak 2/399',
        url: 'https://sunnah.com/nawawi40',
        grade: 'Ṣaḥīḥ by al-Albānī',
      },
      {
        text: '"There is a time on Friday at which no Muslim servant would pray and ask Allah for a good thing but He would give it to him." · Ṣaḥīḥ Muslim 852',
        url: 'https://sunnah.com/muslim:852',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"Send abundant ṣalawāt on me on Fridays, for your ṣalawāt is presented to me." · Sunan Abū Dāwūd 1047',
        url: 'https://sunnah.com/abudawud:1047',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"The Friday prayer in congregation is a necessary duty for every Muslim, with four exceptions: a slave, a woman, a boy, and a sick person." · Sunan Abū Dāwūd 1067',
        url: 'https://sunnah.com/abudawud:1067',
        grade: 'Ṣaḥīḥ (al-Albānī)',
      },
      {
        text: '"Do not prevent your women from visiting the mosque; but their houses are better for them." · Sunan Abū Dāwūd 567',
        url: 'https://sunnah.com/abudawud:567',
        grade: 'Ṣaḥīḥ (al-Albānī)',
      },
      {
        text: '"Do not stop Allah\'s women-slaves from going to Allah\'s mosques." · Ṣaḥīḥ al-Bukhārī 900',
        url: 'https://sunnah.com/bukhari:900',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'Umm Hishām learnt Sūrah Qāf from the Prophet ﷺ reciting it on the pulpit every Friday · Ṣaḥīḥ Muslim 873a',
        url: 'https://sunnah.com/muslim:873a',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"When any one of you comes to the mosque, she should not apply perfume." · Ṣaḥīḥ Muslim 443b',
        url: 'https://sunnah.com/muslim:443b',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: "Women's modest dress and covering · Quran 24:31",
        url: 'https://quran.com/24/31',
        grade: 'Quran',
      },
      {
        text: "Scholars agree that a woman who prays Jumu'ah with the imam has fulfilled her duty · Ibn al-Mundhir, al-Ijmāʿ 52-53",
        url: 'https://islamqa.info/en/answers/73339',
        grade: 'Reference',
      },
      {
        text: '"The taking of a bath on Friday is compulsory for every male (Muslim) who has attained the age of puberty." · Ṣaḥīḥ al-Bukhārī 879',
        url: 'https://sunnah.com/bukhari:879',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: "Going to Jumu'ah in the first hour is like sacrificing a camel · Ṣaḥīḥ al-Bukhārī 881",
        url: 'https://sunnah.com/bukhari:881',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"When the Imam is delivering the Khutba, and you ask your companion to keep quiet and listen, then no doubt you have done an evil act." · Ṣaḥīḥ al-Bukhārī 934',
        url: 'https://sunnah.com/bukhari:934',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"He who leaves the Friday prayer (continuously) for three Fridays on account of slackness, Allah will print a stamp on his heart." · Sunan Abū Dāwūd 1052',
        url: 'https://sunnah.com/abudawud:1052',
        grade: 'Ḥasan Ṣaḥīḥ (al-Albānī)',
      },
    ],
  },

  // ── MONDAY & THURSDAY FASTING ──────────────────────────────────────────────
  {
    id: 'fast_mon_thu',
    name: 'Sunnah Fast Day',
    arabicName: 'صيام الاثنين والخميس',
    color: '#5a9e8e',
    type: 'weekly',
    shortDesc: 'Monday & Thursday: the Prophet ﷺ fasted these days. Deeds are presented to Allah.',
    significance:
      "The Prophet ﷺ was asked about fasting on Monday and Thursday. He said: 'Those are two days on which people's deeds are presented to the Lord of the Worlds and I would like my deeds to be presented when I am fasting.' Fasting Monday and Thursday is among the most regularly observed sunnah fasts.",
    todos: [
      {
        action: 'Make intention (niyyah) for fasting before Fajr',
        note: 'Or you may intend in the morning if you have not eaten',
      },
      { action: 'Have suhūr (pre-dawn meal) for blessing', note: '' },
      { action: 'Increase dhikr and istighfār throughout the fasting hours', note: '' },
      {
        action: "Make du'ā at iftār: the fasting person's du'ā is not rejected",
        note: '',
      },
    ],
    references: [
      {
        text: '"Deeds are presented on Monday and Thursday, and I love that my deeds be presented while I am fasting." · Sunan al-Tirmidhī 747',
        url: 'https://sunnah.com/tirmidhi:747',
        grade: 'Ḥasan (Darussalam); Ṣaḥīḥ per al-Albānī',
      },
      {
        text: '"The du\'ā of a fasting person at the time of breaking fast is not rejected." · Sunan Ibn Mājah 1753',
        url: 'https://sunnah.com/ibnmajah:1753',
        grade: 'Ḥasan (Darussalam); Ḍaʿīf per al-Albānī',
      },
    ],
  },

  // ── AYYAM AL-BID (Three White Days) ──────────────────────────────────────
  {
    id: 'ayyam_al_bid',
    name: 'Ayyām al-Bīḍ',
    arabicName: 'أيام البيض',
    color: '#c9a96e',
    type: 'monthly',
    shortDesc:
      '13th, 14th, 15th of every Islamic month: fasting equivalent to fasting the whole month.',
    significance:
      "The Prophet ﷺ never abandoned fasting the three white days: the 13th, 14th, and 15th of each Islamic month. These are called 'the white days' because the full moon illuminates the night. Fasting these three days is like fasting the entire month, for each good deed is multiplied ten times.",
    todos: [
      {
        action: 'Fast the three white days (13th, 14th, 15th)',
        note: 'Equivalent to fasting the whole month',
      },
      { action: "Observe the full moon; reflect on Allah's creation", note: '' },
      { action: 'Increase Quran recitation in these blessed nights', note: '' },
    ],
    references: [
      {
        text: '"The Messenger of Allah ﷺ used to command us to fast the white days: the thirteenth, fourteenth and fifteenth." · Sunan Abū Dāwūd 2449',
        url: 'https://sunnah.com/abudawud:2449',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"The fasting of three days a month is equal to the fasting of the whole year." · Ṣaḥīḥ al-Bukhārī 1979',
        url: 'https://sunnah.com/bukhari:1979',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },

  // ── ASHURA (10th Muharram) ─────────────────────────────────────────────────
  {
    id: 'ashura',
    name: "'Āshūrā",
    arabicName: 'عاشوراء',
    color: '#5a9e8e',
    type: 'annual',
    shortDesc: "10th Muharram: fasting expiates the previous year's sins. Also fast the 9th.",
    significance:
      "The Prophet ﷺ arrived in Medina and found the Jews fasting on this day. They told him it was the day Allah saved Musa (Moses) ﷺ and drowned Pharaoh. The Prophet ﷺ said 'We have more right to Musa than you do' and fasted and commanded fasting. He intended to also fast the 9th to differ from the People of the Book. Fasting 'Āshūrā expiates the sins of the previous year.",
    todos: [
      {
        action: "Fast the 9th of Muharram (Tāsū'ā)",
        note: 'To differ from the People of the Book. The Prophet intended to do this',
      },
      {
        action: "Fast the 10th of Muharram ('Āshūrā)",
        note: 'Expiates one year of sins',
      },
      { action: "Make du'ā and increase istighfār", note: '' },
      {
        action: "Reflect on the story of Musa ﷺ: Allah's deliverance of the believers",
        note: '',
      },
    ],
    references: [
      {
        text: '"Fasting the day of \'Āshūrā expiates the sins of the previous year." · Ṣaḥīḥ Muslim 1162',
        url: 'https://sunnah.com/muslim:1162',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"If I live until next year, I will fast the 9th as well." · Ṣaḥīḥ Muslim 1134',
        url: 'https://sunnah.com/muslim:1134',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },

  // ── FIRST 10 DAYS OF DHUL HIJJAH ──────────────────────────────────────────
  {
    id: 'dhul_hijjah_first10',
    name: 'First 10 Days of Dhul Ḥijjah',
    arabicName: 'أيام ذو الحجة',
    color: '#c9a96e',
    type: 'annual',
    shortDesc: 'The greatest days for good deeds; they outweigh even jihād in virtue.',
    significance:
      "These are the ten days Allah swore by in the Quran (89:2). The Prophet ﷺ said: 'There are no days in which righteous deeds are more beloved to Allah than these ten days.' Good deeds in these days, including fasting, dhikr (especially tahlīl, takbīr, taḥmīd), Quran recitation, ṣadaqah, and qiyām, are multiplied and more beloved to Allah than even those done in other times.",
    todos: [
      {
        action:
          'Increase tahlīl (Lā ilāha illallāh), takbīr (Allāhu Akbar), taḥmīd (Alḥamdulillāh), and tasbīḥ (SubḥānAllāh)',
        note: '',
      },
      {
        action: 'Fast the first 9 days if able (especially Day of Arafah, 9th)',
        note: '',
      },
      { action: 'Give ṣadaqah generously throughout these 10 days', note: '' },
      {
        action: 'Increase Quran recitation and complete a khatm if possible',
        note: '',
      },
      { action: 'Perform extra nawāfil prayers, especially Tahajjud', note: '' },
      {
        action: 'If planning Qurbānī, do not cut hair or nails from 1st Dhul Ḥijjah',
        note: 'Sunnah for those offering sacrifice',
      },
    ],
    references: [
      {
        text: '"There are no days in which righteous deeds are more beloved to Allah than these ten days." · Jāmiʿ al-Tirmidhī 757',
        url: 'https://sunnah.com/tirmidhi:757',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: "By the dawn; and the ten nights (89:1-2). These are the ten days of Dhul Ḥijjah, per Ibn 'Abbās (RA)",
        url: 'https://quran.com/89',
        grade: 'Quran',
      },
    ],
  },

  // ── DAY OF ARAFAH ──────────────────────────────────────────────────────────
  {
    id: 'arafah',
    name: 'Day of Arafah',
    arabicName: 'يَوْم عَرَفَة',
    color: '#c9a96e',
    type: 'annual',
    shortDesc:
      '9th Dhul Ḥijjah: the day Allah frees the most servants from the Fire. Fasting expiates two years of sins.',
    significance:
      'There is no day on which Allah frees more servants from the Fire than the Day of Arafah. On this day, millions of pilgrims stand on the plain of Arafah in the greatest act of worship. For those not on Ḥajj, the Prophet ﷺ strongly recommended fasting: it expiates the sins of the previous year and the coming year. Allah descends and boasts to His angels about the people of Arafah. This is also the day Islam was perfected.',
    todos: [
      {
        action: 'Fast the Day of Arafah (9th Dhul Ḥijjah)',
        note: 'Expiates two years of sins. Do not miss it!',
      },
      {
        action: "Spend the day in du'ā, dhikr, and Quran",
        note: "Best du'ā: \"Lā ilāha illAllāhu waḥdahu lā sharīka lahu, lahu l-mulku wa lahu l-ḥamdu wa huwa 'alā kulli shay'in qadīr\"",
      },
      { action: 'Recite takbīr (Allāhu Akbar) abundantly', note: '' },
      { action: 'Give ṣadaqah and increase in righteous deeds', note: '' },
    ],
    references: [
      {
        text: '"Fasting the Day of Arafah expiates the sins of the previous and coming year." · Ṣaḥīḥ Muslim 1162',
        url: 'https://sunnah.com/muslim:1162',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"The best du\'ā is du\'ā on the Day of Arafah." · Tirmidhī 3585',
        url: 'https://sunnah.com/tirmidhi:3585',
        grade: 'Ḥasan',
      },
      {
        text: '"Today I have perfected your religion for you..." · Quran 5:3',
        url: 'https://quran.com/5/3',
        grade: 'Quran',
      },
      {
        text: 'On no day does Allah free more servants from the Fire than on the Day of Arafah · Ṣaḥīḥ Muslim 1348',
        url: 'https://sunnah.com/muslim:1348',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },

  // ── EID AL-FITR ─────────────────────────────────────────────────────────────
  {
    id: 'eid_fitr',
    name: 'Eid al-Fiṭr',
    arabicName: 'عيد الفطر',
    color: '#7a9e6e',
    type: 'annual',
    shortDesc: '1st Shawwāl: celebrate the completion of Ramadan. Eid prayer is wājib.',
    significance:
      "Eid al-Fiṭr marks the end of Ramadan and is a day of pure joy and gratitude. Fasting on this day is forbidden (ḥarām). The Eid prayer is wājib (required by many scholars) or Sunnah Muakkadah. Muslims pay Zakāt al-Fiṭr before the prayer, exchange Eid greetings, visit family, and celebrate Allah's blessing of completing Ramadan.",
    todos: [
      {
        action: 'Attend Eid prayer in congregation',
        note: 'Wājib/Sunnah Muakkadah. Do not miss it',
      },
      {
        action: 'Pay Zakāt al-Fiṭr before the Eid prayer',
        note: 'Must be paid before prayer to count (a grain-based charity)',
      },
      {
        action: 'Eat something sweet (dates) before Eid prayer',
        note: 'Sunnah: the Prophet ﷺ ate an odd number of dates before going out',
      },
      {
        action: 'Recite takbīr until the Eid prayer begins',
        note: 'Allāhu Akbar, Allāhu Akbar, Lā ilāha illAllāhu, Allāhu Akbar, Allāhu Akbar wa lillāhil ḥamd',
      },
      { action: 'Visit family, exchange gifts, spread joy', note: '' },
      { action: 'Do NOT fast today: fasting is ḥarām on Eid al-Fiṭr', note: '' },
      {
        action: 'Attend the Eid gathering',
        note: "Sisters are encouraged to attend; during your period, attend and join the takbīr and du'ā but keep away from the prayer place (Ṣaḥīḥ al-Bukhārī 324, 971, 974)",
        for: 'sisters',
      },
    ],
    references: [
      {
        text: '"The Messenger of Allah ﷺ, Abū Bakr and \'Umar used to offer the two Eid prayers before the khuṭbah." · Ṣaḥīḥ al-Bukhārī 963',
        url: 'https://sunnah.com/bukhari:963',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"The Messenger of Allah ﷺ never went out on the day of Eid al-Fiṭr until he had eaten some dates, and he ate an odd number." · Ṣaḥīḥ al-Bukhārī 953',
        url: 'https://sunnah.com/bukhari:953',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"We used to be ordered to come out on the Day of `Id and even bring out the virgin girls from their houses and menstruating women so that they might stand behind the men and say Takbir along with them and invoke Allah along with them." · Ṣaḥīḥ al-Bukhārī 971',
        url: 'https://sunnah.com/bukhari:971',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'Menstruating women attend the Eid gathering but keep away from the prayer place · Ṣaḥīḥ al-Bukhārī 324, 974',
        url: 'https://sunnah.com/bukhari:974',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },

  // ── EID AL-ADHA ─────────────────────────────────────────────────────────────
  {
    id: 'eid_adha',
    name: 'Eid al-Aḍḥā',
    arabicName: 'عيد الأضحى',
    color: '#c9a96e',
    type: 'annual',
    shortDesc: '10th Dhul Ḥijjah: the greater Eid. Eid prayer, Qurbānī, and celebration.',
    significance:
      'Eid al-Aḍḥā is the greater Eid, coinciding with the Day of Naḥr (sacrifice) when Ḥājjīs perform their sacrifice after the Day of Arafah. Muslims worldwide offer Qurbānī (an animal sacrifice) to commemorate the sacrifice of Ibrāhīm ﷺ. It is a day of gratitude, prayer, and celebration. Fasting on this day is ḥarām.',
    todos: [
      { action: 'Attend Eid prayer in congregation', note: '' },
      {
        action: 'Offer Qurbānī (Uḍḥiyyah): sacrifice an animal',
        note: 'Wājib (Ḥanafī) or Sunnah Muakkadah (other madhāhib) for those who are able',
      },
      {
        action: 'Recite takbīr al-Tashrīq from Fajr of 9th to Asr of 13th Dhul Ḥijjah',
        note: '',
      },
      {
        action: 'Distribute Qurbānī meat: 1/3 family, 1/3 neighbours, 1/3 poor',
        note: '',
      },
      { action: 'Do NOT fast today: fasting is ḥarām on Eid al-Aḍḥā', note: '' },
      {
        action: 'Attend the Eid gathering',
        note: "Sisters are encouraged to attend; during your period, attend and join the takbīr and du'ā but keep away from the prayer place (Ṣaḥīḥ al-Bukhārī 324, 971, 974)",
        for: 'sisters',
      },
    ],
    references: [
      {
        text: 'Qurbānī (Uḍḥiyyah): the Prophet ﷺ sacrificed two horned rams with his own hand · Ṣaḥīḥ Muslim 1966',
        url: 'https://sunnah.com/muslim:1966',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'Eid al-Adha prayer · Ṣaḥīḥ al-Bukhārī 956',
        url: 'https://sunnah.com/bukhari:956',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '"We used to be ordered to come out on the Day of `Id and even bring out the virgin girls from their houses and menstruating women so that they might stand behind the men and say Takbir along with them and invoke Allah along with them." · Ṣaḥīḥ al-Bukhārī 971',
        url: 'https://sunnah.com/bukhari:971',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'Menstruating women attend the Eid gathering but keep away from the prayer place · Ṣaḥīḥ al-Bukhārī 324, 974',
        url: 'https://sunnah.com/bukhari:974',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },

  // ── LAYLAT AL-QADR ─────────────────────────────────────────────────────────
  {
    id: 'laylat_qadr',
    name: 'Laylat al-Qadr',
    arabicName: 'لَيْلَةُ القَدْر',
    color: '#c4825a',
    type: 'ramadan',
    shortDesc: 'Odd nights of the last 10 of Ramadan: better than 1000 months of worship.',
    significance:
      "Laylat al-Qadr is the night the Quran was revealed and the greatest night of the year. Worship on this single night is better than 83+ years of worship. The Prophet ﷺ would seclude himself (i'tikāf) in the last 10 nights of Ramadan and seek it especially on odd nights. The signs include a calm, temperate night and the sun rising with no rays the next morning.",
    todos: [
      { action: 'Pray Tarāwīḥ/Qiyām al-Layl throughout the night', note: '' },
      {
        action: "Recite the du'ā: 'Allāhumma innaka 'afuwwun tuḥibb al-'afwa fa'fu 'annī'",
        note: '"O Allah, You are Most Forgiving and love forgiveness, so forgive me." · Tirmidhī 3513',
      },
      { action: 'Recite the Quran extensively throughout the night', note: '' },
      { action: 'Make abundant istighfār, ṣalawāt, and dhikr', note: '' },
      {
        action: 'Give ṣadaqah: this night is better than a thousand months (Quran 97:3)',
        note: '',
      },
      { action: 'Pray Fajr in congregation, completing the night', note: '', for: 'brothers' },
      {
        action: 'Pray Fajr on time, completing the night',
        note: '',
        for: 'sisters',
      },
    ],
    references: [
      {
        text: '"Laylat al-Qadr is better than a thousand months." · Quran 97:3',
        url: 'https://quran.com/97',
        grade: 'Quran',
      },
      {
        text: '"Seek it in the odd nights of the last ten of Ramadan." · Ṣaḥīḥ al-Bukhārī 2017',
        url: 'https://sunnah.com/bukhari:2017',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: "The Laylat al-Qadr du'ā · Sunan al-Tirmidhī 3513",
        url: 'https://sunnah.com/tirmidhi:3513',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },

  // ── SHAB-E-BARAT / LAYLAT AL-BARA'AH ──────────────────────────────────────
  {
    id: 'shab_e_barat',
    name: "Laylat al-Barā'ah",
    arabicName: 'ليلة البراءة',
    color: '#5a9e8e',
    type: 'annual',
    shortDesc:
      "15th Sha'bān night: Allah forgives abundantly. Some scholars consider this established.",
    significance:
      "On the night of the 15th of Sha'bān (i.e., the night between 14th and 15th), some hadith reports indicate that Allah looks upon His creation and forgives all except those who associate partners with Him and those who harbour enmity. Many scholars (including Imam Ahmad, Ibn Rajab, and al-Albānī) consider this night to have virtue. However, there is scholarly disagreement: the reports are weak by some standards but ḥasan by others. Observe this night with worship if you believe in its virtue, but don't innovate specific rituals with no established basis.",
    todos: [
      { action: "Spend the night in qiyām, du'ā, and dhikr", note: '' },
      {
        action: "Fast on the 15th of Sha'bān",
        note: 'Many scholars recommend fasting this day',
      },
      { action: 'Seek forgiveness (istighfār) abundantly', note: '' },
      { action: 'Recite Quran and reflect on your life', note: '' },
    ],
    references: [
      {
        text: '"Allah looks down on the night of the 15th of Sha\'bān and forgives all His creation except a mushrik or a spiteful person." · Sunan Ibn Mājah 1390',
        url: 'https://sunnah.com/ibnmajah:1390',
        grade: 'Ḥasan per al-Albānī; Ḍaʿīf (Darussalam)',
      },
    ],
  },

  // ── ISLAMIC NEW YEAR ──────────────────────────────────────────────────────
  {
    id: 'islamic_new_year',
    name: 'Islamic New Year',
    arabicName: 'رأس السنة الهجرية',
    color: '#7a9e6e',
    type: 'annual',
    shortDesc: "1st Muḥarram: the Hijrī year begins. Reflect on the Prophet ﷺ's migration.",
    significance:
      "The Islamic New Year marks the beginning of the Hijrī calendar, established after the migration (Hijra) of the Prophet ﷺ from Mecca to Medina. Muḥarram is one of the four sacred months in Islam. It is a time for reflection, renewed intentions, and increased worship. The Quran mentions: 'Allah's count of months is twelve' (9:36). There is no specific act of worship legislated for this day; it is a time for reflection.",
    todos: [
      {
        action: 'Reflect on the Hijra and its lessons of sacrifice and trust in Allah',
        note: '',
      },
      { action: 'Renew your intention (niyyah) for the year ahead', note: '' },
      { action: 'Increase worship in this sacred month of Muḥarram', note: '' },
      { action: "Prepare for 'Āshūrā fasting (9th and 10th Muḥarram)", note: '' },
    ],
    references: [
      {
        text: '"The best fasting after Ramadan is fasting in the month of Muḥarram." · Ṣaḥīḥ Muslim 1163',
        url: 'https://sunnah.com/muslim:1163',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'The four sacred months · Quran 9:36',
        url: 'https://quran.com/9/36',
        grade: 'Quran',
      },
    ],
  },
];

// ── Hijri date detection ────────────────────────────────────────────────────

export interface HijriDate {
  day: number;
  month: number;
  year: number;
  monthName: string;
  weekday: number; // 0=Sun, 5=Fri
  /** Set on a day the moon has not settled yet: it is then written as both dates it may be. */
  open?: OpenDay | null;
}

const HIJRI_MONTH_NAMES = [
  'Muḥarram',
  'Ṣafar',
  "Rabī' al-Awwal",
  "Rabī' al-Ākhir",
  'Jumādā al-Ūlā',
  'Jumādā al-Ākhirah',
  'Rajab',
  "Sha'bān",
  'Ramaḍān',
  'Shawwāl',
  "Dhul Qa'dah",
  'Dhul Ḥijjah',
];

// ── Regional moon-sighting adjustment ───────────────────────────────────────
// Umm al-Qura follows Saudi sighting; a country's committee often starts a
// month a day earlier or later (Bangladesh is frequently a day behind).
// T4.1: in this order, the first that applies wins (all on-device):
//   1. the user's own offset (Settings: -2 to +2 days);
//   2. "Automatic": their country's month-start records ("Ramadan 1448 began
//      on 9 Feb in BD"), entered by the admin from the national committee's
//      announcement (rule in hijriOffset.ts resolveHijriDay);
//   3. plain Umm al-Qura: no guessed default (Istiak, T4.1).

const HIJRI_ADJUSTMENT_KEY = 'bustandeen_hijri_offset';
/** '1' = the user picked their own offset; '0' = Automatic. Absent on devices
 * from before T4.1: a non-zero offset counts as chosen (0 was the default). */
const HIJRI_MANUAL_KEY = 'bustandeen_hijri_manual';
/** Cached active records from /api/calendar/moon-sighting (useMoonSighting) */
export const MOON_SIGHTING_KEY = 'bustandeen_moon_sighting';
/** ISO country used for Automatic: profile country, else the time zone's */
export const HIJRI_COUNTRY_KEY = 'bustandeen_hijri_country';

export { resolveHijriDay, type HijriDaySource, type MoonSightingRecord } from './hijriOffset.js';

/** Fired when the cached records or the country change. The Hijri date is
 * read during render, so without it a new committee record only showed after
 * a reload (12 Oct 2026: 1 Jumādā al-Ūlā instead of 30 Rabīʿ al-Ākhir). */
export const HIJRI_INPUTS_EVENT = 'bustandeen-hijri-inputs-change';

/** Stores a Hijri input (null removes it). Fires HIJRI_INPUTS_EVENT and
 * returns true only when the stored value actually changed. */
export function writeHijriInput(key: string, value: string | null): boolean {
  try {
    if (localStorage.getItem(key) === value) return false;
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    return false; // private mode: nothing stored, nothing changed
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(HIJRI_INPUTS_EVENT));
  return true;
}

/** Local YYYY-MM-DD of a Date (the device's calendar day). */
function localDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** The user's own stored offset (used only when they chose it, see isHijriManual). */
export function readUserOffset(): number {
  return clampOffset(parseInt(localStorage.getItem(HIJRI_ADJUSTMENT_KEY) ?? '0', 10));
}

export function isHijriManual(): boolean {
  const raw = localStorage.getItem(HIJRI_MANUAL_KEY);
  if (raw === '1') return true;
  if (raw === '0') return false;
  return readUserOffset() !== 0;
}

export function readMoonSightingCache(): MoonSightingRecord[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(MOON_SIGHTING_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is MoonSightingRecord =>
        !!r &&
        typeof r.country === 'string' &&
        typeof r.startDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.startDate) &&
        typeof r.hijriYear === 'number' &&
        typeof r.hijriMonth === 'number'
    );
  } catch {
    return [];
  }
}

/** Everything the Hijri date depends on, read from the device once (the
 * calendar builds a month of days from one read: calendarMonth.ts). */
export function readHijriInputs(): HijriInputs {
  return {
    manual: isHijriManual(),
    userOffset: readUserOffset(),
    country: localStorage.getItem(HIJRI_COUNTRY_KEY),
    records: readMoonSightingCache(),
  };
}

/** The Hijri date of `date`'s calendar day, and where it comes from. */
export function getHijriOffsetSource(date: Date = new Date()): HijriDaySource {
  return resolveHijriDay({ ...readHijriInputs(), day: localDay(date) });
}

export function getHijriAdjustment(date: Date = new Date()): number {
  return getHijriOffsetSource(date).offset;
}

/** The user's own choice: from now on it wins over their country's record. */
export function setHijriAdjustment(days: number): void {
  localStorage.setItem(HIJRI_ADJUSTMENT_KEY, String(clampOffset(days)));
  localStorage.setItem(HIJRI_MANUAL_KEY, '1');
}

/** Back to Automatic: follow the country's moon-sighting record. */
export function setHijriAutomatic(): void {
  localStorage.setItem(HIJRI_ADJUSTMENT_KEY, '0');
  localStorage.setItem(HIJRI_MANUAL_KEY, '0');
}

/** Mirror the server's values (session start): offset + whether it is manual. */
export function syncHijriFromServer(offset: number, manual: boolean | undefined): void {
  localStorage.setItem(HIJRI_ADJUSTMENT_KEY, String(clampOffset(offset)));
  if (manual !== undefined) localStorage.setItem(HIJRI_MANUAL_KEY, manual ? '1' : '0');
}

export function getHijriDate(date: Date = new Date()): HijriDate | null {
  try {
    const { hijri } = getHijriOffsetSource(date);
    if (!hijri.year || !hijri.month || !hijri.day) return null;
    return {
      ...hijri,
      monthName: HIJRI_MONTH_NAMES[hijri.month - 1] ?? '',
      weekday: date.getDay(),
    };
  } catch {
    return null;
  }
}

/** Format Hijri date for display: month name, day, and year all follow the
 * app's selected language (via the shared `hijriMonths.*` locale keys and
 * বাংলা digits in Bengali mode). */
export function formatHijriDate(h: HijriDate): string {
  const lang = (i18n.language || 'en').split('-')[0];
  const monthName = i18n.t(`hijriMonths.${h.month - 1}`, { defaultValue: h.monthName });
  const ah = i18n.t('hijriMonths.ah', { defaultValue: 'AH' });
  // useGrouping off: a year is "১৪৪৭", never "১,৪৪৭".
  const bnDigits = (n: number) => n.toLocaleString('bn', { useGrouping: false });
  const num = (n: number) => (lang === 'bn' ? bnDigits(n) : String(n));
  const year = num(h.year);
  if (h.open) return `${openHijriDay(h.open, i18n.t, num)} ${year} ${ah}`;
  return `${num(h.day)} ${monthName} ${year} ${ah}`;
}

/**
 * Whether the current time is past Maghrib (Islamic day has advanced).
 * Returns false when no saved location is available.
 */
export function isPostMaghrib(now: Date = new Date()): boolean {
  try {
    const loc = readSavedPlace();
    if (!loc) return false;
    const times = calcPrayerTimes(loc.latitude, loc.longitude, now);
    return now >= times.maghrib;
  } catch {
    return false;
  }
}

/**
 * Hijri date for the current ISLAMIC day; advances at Maghrib, not midnight.
 * Use this for display ("today's Hijri date") and special-day detection.
 * For calendar/historical conversions, use getHijriDate(specificDate) instead.
 */
export function getHijriToday(): HijriDate | null {
  const day = getIslamicDay();
  const h = getHijriDate(ymdNoon(day));
  return h && { ...h, open: openDay(readHijriInputs(), day) };
}

/** The Hijri date of a day a screen shows (YYYY-MM-DD): a day the moon has not settled names both dates it may be. */
export function getHijriOfDay(ymd: string): HijriDate | null {
  const h = getHijriDate(ymdNoon(ymd));
  return h && { ...h, open: moonOpen(readHijriInputs(), getIslamicDay()).openOf(ymd) };
}

/** Returns all special days active today (Maghrib-aware) */
export function getTodaySpecialDays(date?: Date): SpecialDayInfo[] {
  const day = date ? localDay(date) : getIslamicDay();
  const h = date ? getHijriDate(date) : getHijriToday();
  // Weekly events must also shift at Maghrib: after Maghrib on Wed → Islamic Thu
  const weekday = date ? date.getDay() : weekdayOfYmd(getIslamicDay()); // 0=Sun, 5=Fri

  // Never Eid before it is announced, nor a Monday or Thursday fast on a day that may be Eid.
  const inputs = readHijriInputs();
  const notYet = (id: string) =>
    h !== null &&
    ((id === 'eid_fitr' && openDay(inputs, day) !== null) ||
      (id === 'fast_mon_thu' && mayBeEid(inputs, day)));

  return specialDayIds(h, weekday)
    .filter((id) => !notYet(id))
    .map((id) => SPECIAL_DAYS.find((d) => d.id === id))
    .filter((d): d is SpecialDayInfo => d !== undefined);
}

/** Returns true if the current Islamic day is Friday (Jumu'ah), Maghrib-aware */
export function isFriday(): boolean {
  return weekdayOfYmd(getIslamicDay()) === 5;
}
