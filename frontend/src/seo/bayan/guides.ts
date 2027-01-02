// Bayan (bayan.bustandeen.com) guides, English and Bangla. Each one says only
// what the app does today, in the app's own words for buttons and pages. No
// rulings: where fiqh matters, the guide points to the screen that shows the
// rule with its source. Update a guide in the same change that changes the
// feature it describes.
//
// EVERY new feature gets its own full guide here (owner, 2026-12-14): what it is, how to turn
// it on, each choice, what happens in special cases, and common questions. It names the main
// guide it belongs under in `parent` (prayer features under salat-and-kaza, fasting features
// under fasting, and so on). See featureGuides.ts.

import { FEATURE_GUIDES } from './featureGuides.js';

export type BayanLang = 'en' | 'bn';

interface GuideSection {
  heading: string;
  paragraphs: string[];
  /** Points under the paragraphs; `steps` are numbered. */
  list?: string[];
  steps?: string[];
}

interface GuideText {
  title: string;
  summary: string;
  sections: GuideSection[];
  /** A short highlighted line, shown after the section it follows. */
  note?: { after: number; bold: string; text: string };
  cta: string;
}

export interface Guide {
  slug: string;
  /** A feature guide: the slug of the main guide it is listed under. */
  parent?: string;
  icon: GuideIcon;
  /** Where "Open ..." goes in the app. */
  appPath: string;
  updated: string; // YYYY-MM-DD
  text: Record<BayanLang, GuideText>;
}

export type GuideIcon = 'start' | 'salat' | 'moon' | 'beads' | 'book' | 'road' | 'leaf' | 'people';

/** The main guides, one per part of the app. */
const MAIN_GUIDES: Guide[] = [
  {
    slug: 'getting-started',
    icon: 'start',
    appPath: '/home',
    updated: '2026-12-28',
    text: {
      en: {
        title: 'Getting started',
        summary: 'Your first day: place, prayer times, what to track.',
        sections: [
          {
            heading: 'Look around first',
            paragraphs: [
              'You do not need an account. Tap Open the app and you are on Home: the prayer time now, the Quran, zikr, Qibla, fasting, duas and more, each one tap away. The logo at the top always brings you back there.',
              'You are asked to sign in only when you save to a record, like marking a salat or starting a khatam. Reading and listening to the Quran, prayer times, Qibla and Musafir never ask.',
              'An account is your choice. It keeps your record safe on every device. Sign up with your email (we send a link to confirm it first) or with Google. It is free.',
            ],
          },
          {
            heading: 'Your place and prayer times',
            paragraphs: [
              'Open Prayer times and choose your city, or allow your location once. Cities appear while you type, also when the spelling is a little off. All 64 district towns of Bangladesh are there, in English and Bangla. Times are worked out on your phone, and your location never leaves it.',
              'To see another day, use the arrows above the list of times, or tap the date and choose any day from the calendar.',
              'The calculation method and ʿAṣr school that most mosques in your country use are set for you. You can change both in Salat Tracker settings.',
            ],
          },
          {
            heading: 'When your day starts',
            paragraphs: [
              'By default your day starts at Fajr, not at midnight. So ʿIshāʾ prayed late at night and suhoor still belong to the day before. In Settings you can start the day at midnight or at Maghrib instead.',
            ],
          },
          {
            heading: 'Keep it on your home screen',
            paragraphs: [
              'Install Bustandeen like an app from your browser menu ("Add to home screen" or "Install"). Prayer times work offline, and zikr counts and salat marks made offline are saved once you are back online.',
            ],
          },
        ],
        cta: 'Open Bustandeen',
      },
      bn: {
        title: 'শুরু করা',
        summary: 'প্রথম দিন: স্থান, নামাজের সময়, কী কী ট্র্যাক করবেন।',
        sections: [
          {
            heading: 'আগে ঘুরে দেখুন',
            paragraphs: [
              'শুরু করতে অ্যাকাউন্ট লাগে না। অ্যাপ খুলুন চাপলেই হোম: এখনকার নামাজের সময়, কুরআন, যিকির, কিবলা, রোজা, দোয়া ও আরও অনেক কিছু, সব এক চাপেই। উপরের লোগোতে চাপ দিলে যেকোনো পাতা থেকে এখানেই ফিরে আসবেন।',
              'কিছু সংরক্ষণ করতে গেলেই শুধু সাইন ইন চাওয়া হয়, যেমন নামাজ চিহ্নিত করা বা খতম শুরু করা। কুরআন পড়া ও শোনা, নামাজের সময়, কিবলা ও মুসাফির কখনো সাইন ইন চায় না।',
              'অ্যাকাউন্ট খোলা আপনার ইচ্ছা। থাকলে আপনার রেকর্ড সব ডিভাইসে নিরাপদ থাকে। ইমেইল দিয়ে সাইন আপ করুন (আগে একটি লিংক পাঠিয়ে ইমেইলটি নিশ্চিত করা হয়), অথবা Google দিয়ে। এটি ফ্রি।',
            ],
          },
          {
            heading: 'আপনার স্থান ও নামাজের সময়',
            paragraphs: [
              'নামাজের সময় পাতা খুলে আপনার শহর বেছে নিন, অথবা একবার অবস্থান ব্যবহারের অনুমতি দিন। লিখতে শুরু করলেই মিলে যাওয়া শহর দেখা যায়, বানান একটু ভুল হলেও। বাংলাদেশের ৬৪ জেলা শহরের সবই আছে, বাংলা ও ইংরেজি দুই নামেই। সময় আপনার ফোনেই হিসাব হয়, আর আপনার অবস্থান ফোনের বাইরে যায় না।',
              'অন্য দিনের সময় দেখতে সময়ের তালিকার উপরের তীর চাপুন, অথবা তারিখে চেপে ক্যালেন্ডার থেকে যেকোনো দিন বেছে নিন।',
              'আপনার দেশের বেশিরভাগ মসজিদ যে হিসাব পদ্ধতি ও আসরের মাযহাব মেনে চলে, সেটিই ঠিক করে দেওয়া থাকে। দুটোই নামাজ ট্র্যাকার সেটিংসে বদলানো যায়।',
            ],
          },
          {
            heading: 'আপনার দিন কখন শুরু হয়',
            paragraphs: [
              'স্বাভাবিকভাবে আপনার দিন শুরু হয় ফজরে, মধ্যরাতে নয়। তাই গভীর রাতে পড়া এশা ও সাহরি আগের দিনেরই থাকে। সেটিংসে চাইলে দিন মধ্যরাত বা মাগরিব থেকে শুরু করতে পারেন।',
            ],
          },
          {
            heading: 'হোম স্ক্রিনে রাখুন',
            paragraphs: [
              'ব্রাউজারের মেনু থেকে ("হোম স্ক্রিনে যোগ করুন" বা "ইনস্টল") Bustandeen অ্যাপের মতো ইনস্টল করুন। নামাজের সময় অফলাইনেও কাজ করে, আর অফলাইনে করা যিকিরের গণনা ও নামাজের চিহ্ন অনলাইনে ফিরলেই সংরক্ষিত হয়।',
            ],
          },
        ],
        cta: 'Bustandeen খুলুন',
      },
    },
  },
  {
    slug: 'salat-and-kaza',
    icon: 'salat',
    appPath: '/salat',
    updated: '2026-12-14',
    text: {
      en: {
        title: 'Salat and kaza',
        summary: 'Done, Kaza, Miss, and how missed salat are counted.',
        sections: [
          {
            heading: 'Marking a salat',
            paragraphs: [
              'Each salat card has three choices. Done means you prayed it on time. Kaza means you prayed it late; it still counts as prayed. Miss means it was not prayed.',
              'After Done, Details lets you note where you prayed (at home, in jamat, at the mosque). Tapping Tasbīḥ or Ayatul Kursi adds those counts to your zikr counter; you can turn that off in Salat Tracker settings.',
            ],
          },
          {
            heading: 'Auto-mark salat',
            paragraphs: [
              'If you already pray all five, you can turn on Auto-mark salat in Salat Tracker settings. Each salat is then marked Done when its time ends, and Isha at Fajr. It can also note your usual place, and add your Tasbīḥ and Ayatul Kursi to the zikr counter; these are off until you turn them on.',
              'Every few days (3, 5, 7 or your own number) the app asks if the marks are right. Until you answer, new salat wait: they are neither Done nor Miss. Your own marks are always kept.',
            ],
          },
          {
            heading: 'When a salat is missed',
            paragraphs: [
              'When a day ends and one of its salat is still unmarked, the app marks it Miss and adds it to your make-up count, so nothing is forgotten. If you mark it Done or Kaza later, it comes off the count again.',
            ],
          },
          {
            heading: 'Making up kaza',
            paragraphs: [
              'Open the Salat Tracker, then the Make-up salat plan. Mark each make-up salat as you pray it: the count goes down and the history keeps the date.',
            ],
          },
          {
            heading: 'Travel',
            paragraphs: [
              'On a journey, turn on Musafir: four-rakʿah salat are shown shortened, and the app offers to join salat when you are on the move. See the Musafir guide.',
            ],
          },
        ],
        note: {
          after: 2,
          bold: 'Your day starts at Fajr.',
          text: ' ʿIshāʾ prayed at 1 AM still belongs to the day before. You can change this in Settings.',
        },
        cta: 'Open the Salat Tracker',
      },
      bn: {
        title: 'নামাজ ও কাযা',
        summary: 'সম্পন্ন, কাযা, ছুটে গেছে, আর ছুটে যাওয়া নামাজ যেভাবে গোনা হয়।',
        sections: [
          {
            heading: 'নামাজ চিহ্নিত করা',
            paragraphs: [
              'প্রতিটি নামাজের কার্ডে তিনটি বিকল্প আছে। সম্পন্ন মানে সময়মতো পড়েছেন। কাযা মানে দেরিতে পড়েছেন; এটিও পড়া হিসেবেই গোনা হয়। ছুটে গেছে মানে পড়া হয়নি।',
              'সম্পন্ন করার পর বিস্তারিত থেকে কোথায় পড়েছেন লিখে রাখতে পারেন (বাসায়, জামাতে, মসজিদে)। তাসবীহ বা আয়াতুল কুরসিতে চাপ দিলে সেই গণনা আপনার যিকির কাউন্টারে যোগ হয়; নামাজ ট্র্যাকার সেটিংসে এটি বন্ধ করা যায়।',
            ],
          },
          {
            heading: 'নামাজ নিজে থেকে চিহ্নিত করা',
            paragraphs: [
              'নিয়মিত পাঁচ ওয়াক্তই পড়লে নামাজ ট্র্যাকার সেটিংসে "নামাজ নিজে থেকে চিহ্নিত করা" চালু করতে পারেন। তখন প্রতিটি নামাজের সময় শেষ হলে সেটি সম্পন্ন হিসেবে চিহ্নিত হয়, আর এশা চিহ্নিত হয় ফজরে। চাইলে নামাজের স্থানও লেখা হবে, আর তাসবীহ ও আয়াতুল কুরসি যিকির কাউন্টারে যোগ হবে; এগুলো আপনি চালু না করা পর্যন্ত বন্ধ থাকে।',
              'কয়েক দিন পরপর (৩, ৫, ৭ বা আপনার পছন্দমতো) অ্যাপ জিজ্ঞেস করে চিহ্নগুলো ঠিক আছে কি না। উত্তর না দেওয়া পর্যন্ত নতুন নামাজ অপেক্ষায় থাকে: সম্পন্নও নয়, ছুটে যাওয়াও নয়। আপনার নিজের দেওয়া চিহ্ন সবসময় থাকে।',
            ],
          },
          {
            heading: 'নামাজ ছুটে গেলে',
            paragraphs: [
              'দিন শেষ হওয়ার পরও কোনো নামাজে চিহ্ন না থাকলে অ্যাপ সেটিকে ছুটে গেছে হিসেবে চিহ্নিত করে কাযার হিসাবে যোগ করে, যেন কিছু ভুলে না যান। পরে সম্পন্ন বা কাযা চিহ্ন দিলে সেটি আবার হিসাব থেকে বাদ যায়।',
            ],
          },
          {
            heading: 'কাযা আদায়',
            paragraphs: [
              'নামাজ খুলুন, তারপর কাযা নামাজের পরিকল্পনা। প্রতিটি কাযা নামাজ পড়ার পর চিহ্ন দিন: সংখ্যা কমবে, আর ইতিহাসে তারিখ থেকে যাবে।',
            ],
          },
          {
            heading: 'সফর',
            paragraphs: [
              'সফরে মুসাফির চালু করুন: চার রাকাতের নামাজ সংক্ষেপে দেখানো হয়, আর চলার পথে দুই নামাজ একসাথে পড়ার সুযোগ দেখানো হয়। মুসাফির নির্দেশিকা দেখুন।',
            ],
          },
        ],
        note: {
          after: 2,
          bold: 'আপনার দিন শুরু হয় ফজরে।',
          text: ' রাত ১টায় পড়া এশা আগের দিনেরই থাকে। সেটিংসে এটি বদলাতে পারেন।',
        },
        cta: 'নামাজ খুলুন',
      },
    },
  },
  {
    slug: 'fasting',
    icon: 'moon',
    appPath: '/fasting',
    updated: '2026-10-14',
    text: {
      en: {
        title: 'Fasting',
        summary: 'Ramadan, make-up days, vows and voluntary fasts.',
        sections: [
          {
            heading: 'Four kinds of fast',
            paragraphs: [
              'Fasting keeps Ramadan fasts, make-up days for missed Ramadan fasts, vows (each with its own name) and voluntary fasts such as Mondays and Thursdays, the white days, ʿArafah and ʿĀshūrāʾ.',
              'Pick the day, the kind of fast, then mark it. A fast is kept by its calendar date.',
            ],
          },
          {
            heading: 'Make-up days',
            paragraphs: [
              'Ramadan days you did not fast go to your make-up count. Each make-up fast you log takes one off.',
            ],
          },
          {
            heading: 'Days with a ruling',
            paragraphs: [
              'On the two Eids fasting is not allowed, so the app does not offer a fast on those days. On days when a voluntary fast alone is disliked, it shows a gentle note with its source before you save.',
            ],
          },
        ],
        cta: 'Open Fasting',
      },
      bn: {
        title: 'রোজা',
        summary: 'রমজান, কাযা রোজা, মানত ও নফল রোজা।',
        sections: [
          {
            heading: 'চার ধরনের রোজা',
            paragraphs: [
              'রোজা পাতায় থাকে রমজানের রোজা, রমজানে ছুটে যাওয়া রোজার কাযা, মানত (প্রতিটির নিজস্ব নাম সহ) এবং নফল রোজা, যেমন সোম ও বৃহস্পতিবার, আইয়ামে বীয, আরাফা ও আশুরা।',
              'দিন বেছে নিন, রোজার ধরন বেছে নিন, তারপর চিহ্ন দিন। রোজা তার ক্যালেন্ডারের তারিখ অনুযায়ীই রাখা হয়।',
            ],
          },
          {
            heading: 'কাযা রোজা',
            paragraphs: [
              'রমজানে যে দিনগুলো রোজা রাখা হয়নি, সেগুলো কাযার হিসাবে যায়। প্রতিটি কাযা রোজা লগ করলে একটি কমে।',
            ],
          },
          {
            heading: 'যে দিনগুলোর বিশেষ বিধান আছে',
            paragraphs: [
              'দুই ইদে রোজা রাখা জায়েয নয়, তাই অ্যাপ সেই দিনগুলোতে রোজা লগ করার সুযোগ দেয় না। যে দিনে শুধু নফল রোজা মাকরূহ, সংরক্ষণের আগে সেখানে সূত্রসহ একটি নরম সতর্কবার্তা দেখানো হয়।',
            ],
          },
        ],
        cta: 'রোজা খুলুন',
      },
    },
  },
  {
    slug: 'zikr-counter',
    icon: 'beads',
    appPath: '/zikr',
    updated: '2026-10-14',
    text: {
      en: {
        title: 'Zikr counter',
        summary: 'Counting, goals, streaks and saving counts.',
        sections: [
          {
            heading: 'Counting',
            paragraphs: [
              'Pick a zikr and tap Count, or tap anywhere in full screen. Counts are saved as you go, and counts made offline are saved once you are back online.',
              'Tasbih mode counts down from a target you pick, and marks the set complete when you reach it.',
            ],
          },
          {
            heading: 'Goals and streaks',
            paragraphs: [
              'Set a daily goal and the counter shows how close you are. Each day you reach your goal adds a day to your streak.',
            ],
          },
          {
            heading: 'Counted somewhere else?',
            paragraphs: [
              'Log counts adds counts you made on beads or by heart. Correct a day fixes a past day, as far back as you allow in its settings.',
            ],
          },
          {
            heading: 'Before you sign in',
            paragraphs: [
              'Counting is never interrupted. Your counts stay on this device, a small note under Count shows how many are waiting, and they are added to your record when you sign in.',
            ],
          },
        ],
        cta: 'Open Zikr',
      },
      bn: {
        title: 'যিকির কাউন্টার',
        summary: 'গণনা, লক্ষ্য, ধারাবাহিকতা ও সংরক্ষণ।',
        sections: [
          {
            heading: 'গণনা',
            paragraphs: [
              'একটি যিকির বেছে নিয়ে গণনায় চাপ দিন, অথবা পূর্ণ স্ক্রিনে যেকোনো জায়গায় চাপ দিন। গণনা সাথে সাথে সংরক্ষিত হয়, আর অফলাইনে করা গণনা অনলাইনে ফিরলেই সংরক্ষিত হয়।',
              'তাসবীহ মোড আপনার বেছে নেওয়া লক্ষ্য থেকে উল্টো দিকে গোনে, আর লক্ষ্যে পৌঁছালে সেটটি সম্পূর্ণ দেখায়।',
            ],
          },
          {
            heading: 'লক্ষ্য ও ধারাবাহিকতা',
            paragraphs: [
              'দৈনিক লক্ষ্য ঠিক করুন, কাউন্টার দেখাবে আর কতটা বাকি। যেদিন লক্ষ্যে পৌঁছান, সেদিন আপনার ধারাবাহিকতায় একটি দিন যোগ হয়।',
            ],
          },
          {
            heading: 'অন্য কোথাও গুনেছেন?',
            paragraphs: [
              'গণনা যোগ করুন দিয়ে তাসবীহ দানা বা মুখে মুখে করা গণনা যোগ করুন। একটি দিন ঠিক করুন দিয়ে আগের কোনো দিন ঠিক করা যায়, সেটিংসে যত দিন পেছনে যাওয়ার অনুমতি দেন।',
            ],
          },
          {
            heading: 'সাইন ইনের আগে',
            paragraphs: [
              'গণনায় কখনো বাধা পড়ে না। আপনার গণনা এই ডিভাইসে থাকে, গণনা বোতামের নিচে ছোট একটি লেখা দেখায় কতগুলো অপেক্ষায় আছে, আর সাইন ইন করলে সেগুলো আপনার রেকর্ডে যোগ হয়।',
            ],
          },
        ],
        cta: 'যিকির খুলুন',
      },
    },
  },
  {
    slug: 'quran-habit',
    icon: 'book',
    appPath: '/quran',
    updated: '2026-10-14',
    text: {
      en: {
        title: 'Quran habit',
        summary: 'Reading time, khatam journeys and hifz review.',
        sections: [
          {
            heading: 'Read and listen',
            paragraphs: [
              'Any surah can be read or listened to without an account. Signed in, the reader keeps your place in each surah, times your reading, and listening can count towards your daily goal (a setting).',
            ],
          },
          {
            heading: 'Khatam',
            paragraphs: [
              'A khatam is a read-through of the whole Quran in order, at your own pace. It starts only when you choose to begin, from Al-Fatihah, and Continue always opens where you stopped.',
            ],
          },
          {
            heading: 'Hifz',
            paragraphs: [
              'Memorise new āyāt one at a time, after reading them first. Each one comes back for review when it is due: āyāt you know well come back less often, ones you find hard come back sooner. Set your daily new and review targets.',
            ],
          },
          {
            heading: 'Bookmarks and duʿās',
            paragraphs: [
              'Bookmark any āyah in the reader and save Quranic duʿās from the Quran page. Both are on the Bookmarks tab. Any āyah can be shared as an image.',
            ],
          },
        ],
        cta: 'Open Quran',
      },
      bn: {
        title: 'কুরআন অভ্যাস',
        summary: 'তিলাওয়াতের সময়, খতম ও হিফয পুনরাবৃত্তি।',
        sections: [
          {
            heading: 'পড়ুন ও শুনুন',
            paragraphs: [
              'অ্যাকাউন্ট ছাড়াই যেকোনো সূরা পড়া বা শোনা যায়। সাইন ইন করা থাকলে রিডার প্রতিটি সূরায় আপনার জায়গা মনে রাখে, পড়ার সময় গোনে, আর শোনাও দৈনিক লক্ষ্যে গোনা যায় (একটি সেটিং)।',
            ],
          },
          {
            heading: 'খতম',
            paragraphs: [
              'খতম মানে নিজের গতিতে ক্রমানুসারে পুরো কুরআন পড়া। আপনি শুরু করতে চাইলে তবেই এটি শুরু হয়, সূরা আল-ফাতিহা থেকে, আর চালিয়ে যান সবসময় যেখানে থেমেছিলেন সেখান থেকে খোলে।',
            ],
          },
          {
            heading: 'হিফয',
            paragraphs: [
              'আগে পড়ে নিয়ে একটি একটি করে নতুন আয়াত মুখস্থ করুন। প্রতিটি আয়াত সময় হলে পুনরাবৃত্তির জন্য ফিরে আসে: ভালো জানা আয়াত দেরিতে ফেরে, কঠিন লাগা আয়াত তাড়াতাড়ি। দৈনিক নতুন ও পুনরাবৃত্তির লক্ষ্য ঠিক করুন।',
            ],
          },
          {
            heading: 'বুকমার্ক ও দোয়া',
            paragraphs: [
              'রিডারে যেকোনো আয়াত বুকমার্ক করুন, আর কুরআন পাতা থেকে কুরআনের দোয়া সংরক্ষণ করুন। দুটোই বুকমার্ক ট্যাবে থাকে। যেকোনো আয়াত ছবি হিসেবে শেয়ার করা যায়।',
            ],
          },
        ],
        cta: 'কুরআন খুলুন',
      },
    },
  },
  {
    slug: 'musafir',
    icon: 'road',
    appPath: '/musafir',
    updated: '2026-12-29',
    text: {
      en: {
        title: 'Musafir',
        summary: 'Shortening and joining salat while travelling.',
        sections: [
          {
            heading: 'Turn it on when you set out',
            paragraphs: [
              'Open the Musafir page and tap “Start Musafir mode”, or tap the travel icon at the top of the Salat Tracker page. The app looks at what you have marked today and asks only about the rest: if ʿAṣr is running and not marked, it asks whether you prayed it at home. Then it tells you with which salat travel starts.',
              'You can change every answer, choose an earlier day, or add your destination and length of stay later. Which madhab you follow is chosen once, in Musafir settings.',
              'If you are far from your saved home and Musafir is off, the app may ask whether you are travelling. The distance is worked out on your phone.',
            ],
          },
          {
            heading: 'While travelling',
            paragraphs: [
              'Four-rakʿah salat are shown shortened on the Salat Tracker page. On the move, the app offers to pray two salat together, in the time of the first or of the second.',
              'If you stay in one place, tap “Staying a while” and say for how many days. Long enough to be a resident in your madhab? Then tap “I’ve arrived” when you are there. The app shows full salat until you tap “Setting out again”.',
            ],
          },
          {
            heading: 'After the journey',
            paragraphs: [
              'Tap “I’m home” and say which salat was the last on the road. Forgot to? Choose the day you came back. If your prayer times still follow the place you visited, one tap sets them back.',
              'Salat missed on the journey are kept apart as travel kaza, and past journeys stay in your history. Remove a journey and its days stop counting as travel days.',
              'Forgot to turn it on? On the Musafir page, under “Past journeys”, you can add a past journey or change one. Salat you already marked stay as they are; missed or unmarked ones count as travel salat.',
            ],
          },
        ],
        cta: 'Open Musafir',
      },
      bn: {
        title: 'মুসাফির',
        summary: 'সফরে নামাজ কসর ও একসাথে আদায়।',
        sections: [
          {
            heading: 'রওনা দেওয়ার সময় চালু করুন',
            paragraphs: [
              'মুসাফির পাতায় “মুসাফির মোড চালু করুন” চাপুন, অথবা নামাজ পাতার উপরের সফরের আইকনে চাপুন। আজ যা চিহ্ন দিয়েছেন তা দেখে অ্যাপ শুধু বাকিটুকু জিজ্ঞেস করে: আসরের ওয়াক্ত চলছে কিন্তু চিহ্ন নেই, তাহলে জানতে চায় বাড়িতে পড়েছেন কি না। তারপর জানায় কোন নামাজ থেকে সফর শুরু।',
              'প্রতিটি উত্তর বদলানো যায়, আগের কোনো দিনও বাছা যায়, আর গন্তব্য ও থাকার সময় পরে যোগ করা যায়। কোন মাযহাব অনুসরণ করেন তা একবারই ঠিক করবেন, মুসাফির সেটিংসে।',
              'সংরক্ষিত বাসা থেকে অনেক দূরে থাকলে আর মুসাফির বন্ধ থাকলে অ্যাপ জিজ্ঞেস করতে পারে আপনি সফরে আছেন কি না। দূরত্ব আপনার ফোনেই হিসাব হয়।',
            ],
          },
          {
            heading: 'সফরের সময়',
            paragraphs: [
              'নামাজ পাতায় চার রাকাতের নামাজ সংক্ষেপে দেখানো হয়। চলার পথে অ্যাপ দুই নামাজ একসাথে পড়ার সুযোগ দেখায়, প্রথমটির বা দ্বিতীয়টির সময়ে।',
              'এক জায়গায় থাকলে “কিছুদিন থাকব” চেপে কত দিন তা জানান। আপনার মাযহাবে মুকীম হওয়ার মতো সময় হলে পৌঁছে “পৌঁছে গেছি” চাপুন। “আবার রওনা হচ্ছি” চাপা পর্যন্ত অ্যাপ পূর্ণ নামাজ দেখাবে।',
            ],
          },
          {
            heading: 'সফরের পরে',
            paragraphs: [
              '“বাড়ি ফিরেছি” চেপে বলুন পথে শেষ কোন নামাজ পড়েছেন। চাপতে ভুলে গেলে যেদিন ফিরেছেন সেই দিনটি বেছে নিন। নামাজের সময় তখনও সফরের জায়গা অনুযায়ী থাকলে এক চাপেই আগের জায়গায় ফেরানো যায়।',
              'সফরে ছুটে যাওয়া নামাজ আলাদাভাবে সফরের কাযা হিসেবে রাখা হয়, আর আগের সফরগুলো ইতিহাসে থাকে। কোনো সফর মুছে দিলে তার দিনগুলো আর সফরের দিন হিসেবে গোনা হয় না।',
              'চালু করতে ভুলে গেছেন? মুসাফির পাতার “আগের সফর” অংশে আগের সফর যোগ করতে বা বদলাতে পারবেন। চিহ্নিত করা নামাজ যেমন আছে তেমনই থাকবে; ছুটে যাওয়া বা চিহ্নিত না করা নামাজ সফরের নামাজ ধরা হবে।',
            ],
          },
        ],
        cta: 'মুসাফির খুলুন',
      },
    },
  },
  {
    slug: 'rayhanah',
    icon: 'leaf',
    appPath: '/cycle',
    updated: '2026-12-31',
    text: {
      en: {
        title: 'Rayhanah',
        summary: 'Your cycle, kept private.',
        sections: [
          {
            heading: 'Your days, your worship',
            paragraphs: [
              'Rayhanah keeps your cycle next to your worship. On your days salat is excused, so no kaza is added, and the fasts of Ramadan are listed to be made up later. These days keep your streaks alive without adding to them.',
            ],
          },
          {
            heading: 'When it starts and ends',
            paragraphs: [
              'Before your first period Rayhanah asks once which school you follow, Ḥanafī or the majority. You can change it later in Rayhanah settings.',
              'It then asks before or after which salat the period started. If that was in Maghrib or Isha time on a day of Ramadan, or on a day you had planned to fast, it also asks if you completed the fast, because that fast had already ended.',
              'When a period goes on two days longer than usual, the page asks if it is still going, and asks again every two days. Home shows the question as one line. With discreet mode on, it is only on your Rayhanah page.',
              'You can add earlier periods in Rayhanah Analytics, under Full history. It asks the same about the first and last day. If you do not remember, say so, and the whole day counts as excused.',
            ],
          },
          {
            heading: 'Bleeding past the longest days',
            paragraphs: [
              'Scholars differ on which days count once the bleeding passes the longest days of a school. Rayhanah does not decide this for you. It asks for your last excused day and shows what each choice changes: your usual length, the longest length, or a day you choose. Until you choose, nothing is counted as missed.',
              'After your choice the salat and fasts of the later days are open again, and you can go on noting the bleeding. You can change your choice at any time. Please confirm it with a scholar you trust.',
            ],
          },
          {
            heading: 'Fasts to make up',
            paragraphs: [
              'From Ramadan 2027 (1448) on, Rayhanah works out from your periods which fasts are to be made up, and shows them as a list of dates. If you correct or remove a period, the list follows. When you log a qaḍāʾ fast, the oldest one is ticked.',
              'A number you entered yourself stays as "Other fasts" and is made up first. From now on, enter only your other fasts there, such as those of earlier years, an illness or a journey, not the ones from your Rayhanah days.',
            ],
          },
          {
            heading: 'Removing and deleting',
            paragraphs: [
              'When you remove one period, its days become ordinary days again, so salat and fasts you did not log on them can count as missed.',
              'Delete all cycle data, in Settings, adds no salat or fast to what you owe. Fasts still to be made up stay as a number without dates, and your streaks can become shorter.',
            ],
          },
          {
            heading: 'A report for your doctor',
            paragraphs: [
              'In Rayhanah Analytics, under Full history, you can make a PDF of your cycles. Choose how many cycles and what it includes, look at the preview, then download it. It is made on your device and not sent anywhere.',
            ],
          },
          {
            heading: 'Private by design',
            paragraphs: [
              'Daily flow, symptoms, mood, Garden of Light, height and weight are encrypted before they are stored. Dates, your school, pregnancy and the due date are not. Friends never see your dates or notes; if you wish, you can share only a yes or no with one friend. Nothing is sent to any AI. Rayhanah needs your own account; nothing is entered or kept for a guest.',
              'Discreet mode hides the Rayhanah and cycle-day wording from the home screen and menu (it says Wellness instead, also on the Rayhanah pages themselves) and shows excused salat like salat that are done, for a shared phone. Nothing is recorded as prayed.',
            ],
          },
        ],
        cta: 'Open Rayhanah',
      },
      bn: {
        title: 'রায়হানাহ',
        summary: 'আপনার চক্র, একান্তই আপনার।',
        sections: [
          {
            heading: 'আপনার দিন, আপনার ইবাদত',
            paragraphs: [
              'রায়হানাহ আপনার চক্রকে ইবাদতের পাশেই রাখে। আপনার দিনগুলোতে নামাজ মাফ, তাই কোনো কাযা যোগ হয় না, আর রমজানের রোজাগুলো পরে কাযা করার তালিকায় থাকে। এই দিনগুলোতে আপনার ধারাবাহিকতা ভাঙে না, আবার কিছু যোগও হয় না।',
            ],
          },
          {
            heading: 'শুরু ও শেষের দিন',
            paragraphs: [
              'প্রথম মাসিকের আগে রায়হানাহ একবার জিজ্ঞেস করে আপনি কোন মাযহাব মানেন, হানাফী নাকি অধিকাংশ আলেমের মত। পরে রায়হানাহ সেটিংসে এটি বদলাতে পারবেন।',
              'এরপর জিজ্ঞেস করে, কোন নামাজের আগে বা পরে মাসিক শুরু হয়েছিল। রমজানের কোনো দিনে, বা রোজার নিয়ত করা কোনো দিনে মাগরিব বা এশার সময়ে শুরু হলে জিজ্ঞেস করে রোজাটি পূর্ণ করেছিলেন কি না, কারণ সেই রোজা ততক্ষণে শেষ হয়ে গিয়েছিল।',
              'মাসিক স্বাভাবিক সময়ের চেয়ে দুই দিন বেশি চললে পাতাটি জিজ্ঞেস করে এখনো চলছে কি না, আর প্রতি দুই দিন পর আবার জিজ্ঞেস করে। হোমে প্রশ্নটি এক লাইনে দেখা যায়। সংযত মোড চালু থাকলে প্রশ্নটি শুধু রায়হানাহ পাতায় থাকে।',
              'আগের মাসিক রায়হানাহ বিশ্লেষণের সম্পূর্ণ ইতিহাস অংশে যোগ করতে পারবেন। তখন প্রথম ও শেষ দিন নিয়ে একই কথা জিজ্ঞেস করা হয়। মনে না থাকলে "মনে নেই" বেছে নিন, তাহলে পুরো দিনটি ছাড়ের দিন হিসেবে ধরা হবে।',
            ],
          },
          {
            heading: 'সর্বোচ্চ দিনের পরেও রক্তস্রাব চললে',
            paragraphs: [
              'রক্তস্রাব মাযহাবের সর্বোচ্চ দিন পেরিয়ে গেলে কোন দিনগুলো ধরা হবে, তা নিয়ে আলেমদের মতভেদ আছে। রায়হানাহ নিজে থেকে এটি ঠিক করে দেয় না। আপনার ছাড়ের শেষ দিন কোনটি ছিল তা জিজ্ঞেস করে, আর কোনটি বেছে নিলে কী বদলাবে তা দেখায়: আপনার স্বাভাবিক সময়, সর্বোচ্চ সময়, অথবা আপনার বেছে নেওয়া কোনো দিন। আপনি বেছে না নেওয়া পর্যন্ত কোনো নামাজ ছুটে যাওয়া হিসেবে ধরা হয় না।',
              'বেছে নেওয়ার পর পরের দিনগুলোর নামাজ ও রোজা আবার খুলে যায়, আর রক্তস্রাবের নোটও লিখে যেতে পারেন। যেকোনো সময় পছন্দ বদলাতে পারবেন। আস্থাভাজন আলেমের কাছে জেনে নিন।',
            ],
          },
          {
            heading: 'কাযা রোজা',
            paragraphs: [
              '২০২৭ সালের রমজান (১৪৪৮) থেকে রায়হানাহ আপনার মাসিকের দিন দেখে হিসাব করে কোন রোজাগুলো কাযা করতে হবে, আর তারিখের তালিকা দেখায়। কোনো মাসিকের তারিখ ঠিক করলে বা বাদ দিলে তালিকাটিও ঠিক হয়ে যায়। কাযা রোজা লিখলে সবচেয়ে পুরোনোটিতে টিক পড়ে।',
              'আপনি নিজে যে সংখ্যা লিখেছিলেন, তা "অন্যান্য রোজা" হিসেবে থাকে এবং আগে আদায় হয়। এখন থেকে সেখানে শুধু অন্য কাযা রোজা লিখুন, যেমন আগের বছরের, অসুস্থতার বা সফরের। রায়হানাহর দিনগুলোর রোজা নয়।',
            ],
          },
          {
            heading: 'বাদ দেওয়া ও মুছে ফেলা',
            paragraphs: [
              'একটি মাসিক বাদ দিলে তার দিনগুলো আবার সাধারণ দিন হয়ে যায়, তাই ওই দিনগুলোতে যে নামাজ ও রোজা লেখা নেই তা ছুটে যাওয়া হিসেবে ধরা হতে পারে।',
              'সেটিংস থেকে রায়হানাহর সব তথ্য মুছলে আপনার কাযার হিসাবে কোনো নামাজ বা রোজা যোগ হয় না। যে কাযা রোজা বাকি আছে, তার সংখ্যা থেকে যায়, তারিখ থাকে না। আপনার ধারাবাহিকতা কমে যেতে পারে।',
            ],
          },
          {
            heading: 'ডাক্তারের জন্য রিপোর্ট',
            paragraphs: [
              'রায়হানাহ বিশ্লেষণের সম্পূর্ণ ইতিহাস অংশে আপনার চক্রের একটি PDF তৈরি করতে পারেন। কতগুলো চক্র ও কী কী থাকবে তা বেছে নিন, প্রিভিউ দেখুন, তারপর ডাউনলোড করুন। এটি আপনার ডিভাইসেই তৈরি হয়, কোথাও পাঠানো হয় না।',
            ],
          },
          {
            heading: 'গোপনীয়তাই এর ভিত্তি',
            paragraphs: [
              'দৈনিক ফ্লো, উপসর্গ, মেজাজ, নূরের বাগান, উচ্চতা ও ওজন সংরক্ষণের আগেই এনক্রিপ্ট করা হয়। তারিখ, মাযহাব, গর্ভাবস্থা ও প্রসবের সম্ভাব্য তারিখ এভাবে এনক্রিপ্ট করা হয় না। বন্ধুরা কখনো আপনার তারিখ বা নোট দেখে না; চাইলে একজন বন্ধুর সাথে শুধু হ্যাঁ বা না ভাগ করতে পারেন। কোনো তথ্য AI-তে পাঠানো হয় না। রায়হানাহর জন্য আপনার নিজের অ্যাকাউন্ট লাগে; অতিথির জন্য কিছু লেখা বা রাখা হয় না।',
              'সংযত মোড হোম স্ক্রিন ও মেনু থেকে রায়হানাহ ও চক্রের দিনের লেখা লুকিয়ে রাখে (সেখানে সুস্থতা লেখা থাকে, রায়হানাহর নিজের পাতাগুলোতেও), আর অব্যাহতির নামাজ আদায় করা নামাজের মতোই দেখায়, শেয়ার করা ফোনের জন্য। কিছুই আদায় হিসেবে সংরক্ষণ হয় না।',
            ],
          },
        ],
        cta: 'রায়হানাহ খুলুন',
      },
    },
  },
  {
    slug: 'friends-and-noor',
    icon: 'people',
    appPath: '/friends',
    updated: '2026-12-27',
    text: {
      en: {
        title: 'Friends and Noor',
        summary: 'Three privacy levels, secret deeds, no ranking.',
        sections: [
          {
            heading: 'Add a friend',
            paragraphs: [
              'Share your invite link from Friends. It works once; after your friend joins, a new one replaces it.',
            ],
          },
          {
            heading: 'You choose what friends see',
            paragraphs: [
              'Pick one of three levels: Nothing (you leave every friend’s circle), Consistency only (streaks and active days) or Full detail.',
              'Secret deeds: keep salat, zikr or Quran secret, and friends never see that area. It is also left out of the Noor they see, and it still counts for you. Your fasting is never shown to friends.',
            ],
          },
          {
            heading: 'Noor, not a race',
            paragraphs: [
              'Send Noor to lift a friend’s day. Friends are listed with you first, then by the longest visible streak. There is no ranking and no competing.',
            ],
          },
        ],
        cta: 'Open Friends',
      },
      bn: {
        title: 'বন্ধু ও নূর',
        summary: 'তিন স্তরের গোপনীয়তা, গোপন আমল, কোনো র‍্যাংকিং নেই।',
        sections: [
          {
            heading: 'বন্ধু যোগ করুন',
            paragraphs: [
              'বন্ধু পাতা থেকে আপনার আমন্ত্রণ লিংক শেয়ার করুন। লিংকটি একবারই কাজ করে; বন্ধু যোগ দেওয়ার পর নতুন একটি লিংক তার জায়গা নেয়।',
            ],
          },
          {
            heading: 'বন্ধুরা কী দেখবে, আপনিই ঠিক করেন',
            paragraphs: [
              'তিনটির একটি বেছে নিন: কিছুই না (সব বন্ধুর তালিকা থেকে বেরিয়ে যান), শুধু ধারাবাহিকতা (ধারাবাহিকতা ও সক্রিয় দিন), অথবা সম্পূর্ণ বিবরণ।',
              'গোপন আমল: নামাজ, যিকির বা কুরআন গোপন রাখুন, বন্ধুরা সেই অংশ কখনো দেখবে না। বন্ধুরা যে নূর দেখে সেখান থেকেও এটি বাদ যায়, আর আপনার জন্য এটি গোনা হতেই থাকে। আপনার রোজা কখনো বন্ধুদের দেখানো হয় না।',
            ],
          },
          {
            heading: 'নূর, প্রতিযোগিতা নয়',
            paragraphs: [
              'বন্ধুর দিন উজ্জ্বল করতে নূর পাঠান। তালিকায় প্রথমে আপনি, তারপর যার দৃশ্যমান ধারাবাহিকতা সবচেয়ে লম্বা। কোনো র‍্যাংকিং নেই, কোনো প্রতিযোগিতা নেই।',
            ],
          },
        ],
        cta: 'বন্ধু খুলুন',
      },
    },
  },
];

/** Every guide: the main ones, then the features listed under them. */
export const GUIDES: Guide[] = [...MAIN_GUIDES, ...FEATURE_GUIDES];
