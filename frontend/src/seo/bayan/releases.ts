// "What's new" on bayan.bustandeen.com: each release in plain words, newest
// first. Written for the people who use the app, not copied from CHANGELOG.md
// (that one is for developers). EVERY version bump adds an entry here, in
// English and Bangla: the newest entry must be the app's version (the footer
// shows it), and bayan.test.ts fails the build otherwise.
import type { BayanLang } from './guides.js';

interface ReleaseText {
  title: string;
  added?: string[];
  fixed?: string[];
  removed?: string[];
}

export interface Release {
  /** The full app version, as the app's footer shows it (e.g. 5.164.1). */
  version: string;
  date: string; // YYYY-MM-DD
  text: Record<BayanLang, ReleaseText>;
}

export const RELEASES: Release[] = [
  {
    version: '5.258.0',
    date: '2027-01-02',
    text: {
      en: {
        title: 'Prayer times for any day',
        added: [
          'On the Prayer Times page you can now see the times of another day. Use the arrows for the day before or after, or tap the date and choose any day from the calendar. You also see when suhoor ends and when iftar is on that day. "Back to today" brings you back.',
        ],
        fixed: [
          "After Isha begins, the list on the Prayer Times page no longer marks this morning's Fajr as the next prayer.",
        ],
      },
      bn: {
        title: 'যেকোনো দিনের নামাজের সময়',
        added: [
          'নামাজের সময়ের পাতায় এখন অন্য দিনের সময়ও দেখা যায়। আগের বা পরের দিনের জন্য তীর চাপুন, অথবা তারিখে চেপে ক্যালেন্ডার থেকে যেকোনো দিন বেছে নিন। সেই দিনের সাহরির শেষ ও ইফতারের সময়ও দেখা যায়। "আজকে ফিরে যান" চাপলে আবার আজকের সময় আসে।',
        ],
        fixed: [
          'এশা শুরু হওয়ার পর নামাজের সময়ের পাতার তালিকায় আজ সকালের ফজরকে আর পরের নামাজ হিসেবে দেখানো হয় না।',
        ],
      },
    },
  },
  {
    version: '5.257.1',
    date: '2027-01-02',
    text: {
      en: {
        title: 'Two corrections: the sunset card and a hadith grade',
        fixed: [
          'On the Prayer Times page, the card for the forbidden time at sunset no longer says that make-up salat can be prayed then.',
          'In the fasting guide, the hadith about fasting only on Saturday (Tirmidhi 744) now shows who gave it which grade. In Bangla, part of it was still in English.',
        ],
      },
      bn: {
        title: 'দুটি সংশোধন: সূর্যাস্তের কার্ড ও একটি হাদীসের মান',
        fixed: [
          'নামাজের সময়ের পাতায় সূর্যাস্তের নিষিদ্ধ সময়ের কার্ডে আর লেখা নেই যে তখন কাযা নামাজ পড়া যায়।',
          'রোজার গাইডে শুধু শনিবার রোজা রাখার হাদীসে (তিরমিযী ৭৪৪) এখন দেখা যায় কে কোন মান দিয়েছেন। আগে বাংলায় এর কিছু অংশ ইংরেজিতে ছিল।',
        ],
      },
    },
  },
  {
    version: '5.257.0',
    date: '2027-01-02',
    text: {
      en: {
        title: 'Isha and Tahajjud: the night now counts from sunset',
        fixed: [
          'The middle and the last third of the night are now counted from sunset to Fajr, not from Isha. In Dhaka, the middle comes about 40 minutes earlier and Tahajjud opens about 30 minutes earlier. Isha still begins at the same time and is valid until Fajr. It is better to pray it before the middle of the night, so we now show that time. Prayers you already marked have not changed.',
        ],
      },
      bn: {
        title: 'এশা ও তাহাজ্জুদ: এখন রাতের হিসাব সূর্যাস্ত থেকে',
        fixed: [
          'রাতের অর্ধেক ও শেষ তৃতীয়াংশ এখন এশা থেকে নয়, সূর্যাস্ত থেকে ফজর পর্যন্ত ধরে হিসাব করা হয়। ঢাকায় রাতের অর্ধেক প্রায় ৪০ মিনিট আগে হয়, আর তাহাজ্জুদের সময় প্রায় ৩০ মিনিট আগে শুরু হয়। এশা আগের সময়েই শুরু হয় এবং ফজর পর্যন্ত আদায় করা যায়। রাতের অর্ধেকের আগে পড়া উত্তম, তাই এখন সেই সময়টি দেখানো হয়। আগে চিহ্নিত করা নামাজে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.256.0',
    date: '2027-01-02',
    text: {
      en: {
        title: 'Asr: on time until sunset',
        fixed: [
          'In the last 17 minutes before sunset, Home and the Salat page treated Asr as already over. Asr now stays the current prayer until sunset (Bukhārī 579), and you see both times: until when it is best, and when it ends. Do not leave it this late without a need (Muslim 622). The 17 minutes are our estimate of when the sun changes colour. Prayers you already marked have not changed.',
        ],
      },
      bn: {
        title: 'আসর: সূর্যাস্ত পর্যন্ত সময় থাকে',
        fixed: [
          'সূর্যাস্তের আগের শেষ ১৭ মিনিটে হোম ও নামাজ পাতায় আসরের সময় শেষ বলে ধরা হতো। এখন সূর্যাস্ত পর্যন্ত আসরই চলতি নামাজ হিসেবে থাকে (বুখারী ৫৭৯)। কোন সময় পর্যন্ত উত্তম আর কখন শেষ, দুটিই দেখা যায়। প্রয়োজন ছাড়া এত দেরি করবেন না (মুসলিম ৬২২)। ১৭ মিনিট হলো সূর্যের রং বদলানোর সময় নিয়ে আমাদের অনুমান। আগে চিহ্নিত করা নামাজে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.255.1',
    date: '2027-01-02',
    text: {
      en: {
        title: 'Fasting: both grades of the day of doubt hadith',
        fixed: [
          'The hadith about fasting on the day of doubt (30 Sha\'bān), Tirmidhī 686, was shown only as Ṣaḥīḥ. Scholars grade it differently, so you now see both grades with the names: Ṣaḥīḥ (al-Albānī); ḍaʿīf (Darussalam). To see it, open Fasting and tap "New to fasting? Start here". The advice about that day has not changed.',
        ],
      },
      bn: {
        title: 'রোজা: সন্দেহের দিনের হাদীসের দুটি মানই দেখুন',
        fixed: [
          'সন্দেহের দিনে (৩০ শা\'বান) রোজা রাখা নিয়ে তিরমিযী ৬৮৬ হাদীসটির মান আগে শুধু "সহীহ" দেখাত। এ বিষয়ে আলেমদের মতভেদ আছে, তাই এখন নামসহ দুটি মানই দেখায়: সহীহ (আলবানী); যঈফ (দারুসসালাম)। দেখতে রোজার পাতায় "রোজায় নতুন? এখান থেকে শুরু করুন" খুলুন। ওই দিনের রোজা নিয়ে পরামর্শ আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.255.0',
    date: '2027-01-02',
    text: {
      en: {
        title: '99 Names of Allah: see each Name large',
        added: [
          'In the Library, open 99 Names of Allah and tap any Name. It opens in a small window with the Arabic in large letters, its number, how to read it and its meaning. To close it, tap Close or anywhere beside the window.',
        ],
      },
      bn: {
        title: 'আল্লাহর ৯৯টি নাম: প্রতিটি নাম বড় করে দেখুন',
        added: [
          'লাইব্রেরিতে "আল্লাহর ৯৯টি নাম" খুলে যেকোনো নামে ট্যাপ করুন। ছোট একটি জানালায় নামটি বড় আরবি অক্ষরে দেখাবে, সঙ্গে থাকবে নামের ক্রম, উচ্চারণ ও অর্থ। বন্ধ করতে "বন্ধ করুন" বাটনে বা জানালার বাইরে ট্যাপ করুন।',
        ],
      },
    },
  },
  {
    version: '5.254.4',
    date: '2027-01-02',
    text: {
      en: {
        title: 'Demo: correct weekday bars at the start of a month',
        fixed: [
          'In the demo, the "By Day of Week" bars in Salat analytics could show 0% or 300% in the first days of a month. They now show possible numbers on every day. Only the sample data of the demo was wrong, your own numbers were not affected.',
        ],
      },
      bn: {
        title: 'ডেমো: মাসের শুরুতেও সপ্তাহের দিনের সঠিক হিসাব',
        fixed: [
          'ডেমোতে নামাজের বিশ্লেষণ পাতার "সপ্তাহের দিন অনুযায়ী" চার্টে মাসের প্রথম কয়েক দিন ০% বা ৩০০% দেখাতে পারত। এখন সব দিনেই সম্ভব সংখ্যা দেখায়। ভুল ছিল শুধু ডেমোর নমুনা তথ্যে, আপনার নিজের হিসাবে কোনো প্রভাব পড়েনি।',
        ],
      },
    },
  },
  {
    version: '5.254.3',
    date: '2026-12-31',
    text: {
      en: {
        title: 'Rayhanah: what is encrypted and what is not',
        fixed: [
          'Some texts called everything in Rayhanah encrypted. They now say it exactly: daily flow, symptoms, mood, Garden of Light, height and weight are encrypted, while dates, your school, pregnancy and the due date are not. Nothing changed in how your entries are kept. The Rayhanah guide and the Privacy page explain it.',
        ],
      },
      bn: {
        title: 'রায়হানাহ: কী এনক্রিপ্ট করা হয় আর কী হয় না',
        fixed: [
          'কিছু লেখায় বলা ছিল যে রায়হানাহর সব তথ্য এনক্রিপ্ট করা। এখন ঠিকভাবে বলা আছে: দৈনিক ফ্লো, উপসর্গ, মেজাজ, নূরের বাগান, উচ্চতা ও ওজন এনক্রিপ্ট করা হয়, কিন্তু তারিখ, মাযহাব, গর্ভাবস্থা ও প্রসবের সম্ভাব্য তারিখ করা হয় না। আপনার তথ্য রাখার নিয়মে কিছু বদলায়নি। বিস্তারিত আছে রায়হানাহর গাইডে ও গোপনীয়তার পাতায়।',
        ],
      },
    },
  },
  {
    version: '5.254.2',
    date: '2026-12-31',
    text: {
      en: {
        title: 'Clearer pages about your data and your account',
        fixed: [
          'The Privacy page now says more exactly what your profile and Rayhanah keep, which parts are encrypted and which are not, and what Firebase receives when you sign in on our phone app. To read it, tap your picture at the top of any page, then Privacy.',
          'The page "Delete your account" and its guide now say that the Android app gives you the same choice as the website: close your account now and have it deleted after 30 days, or delete it right away.',
          'On the website: open Settings, tap the last row, Delete data or account, then Delete account at the bottom. In the Android app: open More, then Account, then Delete account.',
        ],
      },
      bn: {
        title: 'আপনার তথ্য ও অ্যাকাউন্ট নিয়ে আরও স্পষ্ট পাতা',
        fixed: [
          'গোপনীয়তার পাতায় এখন আরও ঠিকভাবে বলা আছে আপনার প্রোফাইল ও রায়হানাহতে কী রাখা হয়, কোন অংশ এনক্রিপ্ট করা হয় আর কোন অংশ হয় না, এবং আমাদের ফোনের অ্যাপে সাইন ইন করলে Firebase কী পায়। পড়তে চাইলে যেকোনো পাতার উপরে আপনার ছবিতে চাপুন, তারপর "গোপনীয়তা"।',
          '"আপনার অ্যাকাউন্ট মুছে ফেলুন" পাতা ও তার গাইডে এখন বলা আছে যে অ্যান্ড্রয়েড অ্যাপেও ওয়েবসাইটের মতো একই দুটি উপায় আছে: এখন বন্ধ করে ৩০ দিন পর মোছা, অথবা এখনই মুছে ফেলা।',
          'ওয়েবসাইটে: সেটিংস খুলুন, শেষ সারি "তথ্য বা অ্যাকাউন্ট মুছুন" চাপুন, তারপর নিচে "অ্যাকাউন্ট মুছে ফেলুন"। অ্যান্ড্রয়েড অ্যাপে: "আরও", তারপর "অ্যাকাউন্ট", তারপর "অ্যাকাউন্ট মুছে ফেলুন" খুলুন।',
        ],
      },
    },
  },
  {
    version: '5.254.1',
    date: '2026-12-31',
    text: {
      en: {
        title: 'Government holidays for 2027 in Bangladesh',
        added: [
          "The calendar now shows Bangladesh's government holidays for 2027, from the government's official list. Open Library, then Bustandeen Calendar. Your country needs to be Bangladesh.",
          'Holidays that depend on the moon, such as Eid, can move by a day. Please follow the local announcement.',
        ],
        fixed: ['In Bangla, the month of Shaʿbān is now spelled the same way everywhere.'],
      },
      bn: {
        title: 'বাংলাদেশের ২০২৭ সালের সরকারি ছুটি',
        added: [
          'ক্যালেন্ডারে এখন বাংলাদেশের ২০২৭ সালের সরকারি ছুটি দেখা যায়, সরকারের প্রকাশিত তালিকা থেকে। লাইব্রেরি থেকে Bustandeen ক্যালেন্ডার খুলুন। আপনার দেশ বাংলাদেশ দেওয়া থাকতে হবে।',
          'ইদের মতো চাঁদনির্ভর ছুটি এক দিন এদিক-ওদিক হতে পারে। স্থানীয় ঘোষণা অনুসরণ করুন।',
        ],
        fixed: ["শা'বান মাসের নাম এখন সব জায়গায় একই বানানে লেখা।"],
      },
    },
  },
  {
    version: '5.254.0',
    date: '2026-12-30',
    text: {
      en: {
        title: 'Three fasts for a broken oath: in a row or apart',
        added: [
          'If you fast three days for a broken oath, you can now choose how they are counted: in a row, or on separate days. Scholars differ on this, so the page names the schools and links the sources. In a row stays the default.',
          'Before you start, the page says that feeding or clothing ten poor people comes first. Fasting is only for someone who cannot do that.',
          'You can set the first day of a kaffarah, so that older fasts are not counted again.',
          'To start: open the Fasting page, tap Manage, then Start under Kaffārah. Choose what it is for, how the days are counted and the first day, then tap Start counting. The new guide "Counting kaffarah fasts" explains every step.',
        ],
        fixed: [
          'A finished kaffarah no longer goes back to zero after two days, once it has a first day. If yours is already running, open Manage on the Fasting page, press Change and confirm the date.',
        ],
      },
      bn: {
        title: 'কসম ভাঙার তিন রোজা: একটানা বা আলাদা দিনে',
        added: [
          'কসম ভাঙার জন্য তিনটি রোজা রাখলে এখন বেছে নিতে পারবেন সেগুলো কীভাবে গোনা হবে: একটানা, নাকি আলাদা দিনে। এ নিয়ে আলেমদের মতভেদ আছে, তাই পাতায় মাযহাবের নাম ও সূত্র দেওয়া আছে। আপনি না বদলালে একটানাই গোনা হবে।',
          'শুরু করার আগেই পাতায় বলা হয় যে আগে দশজন মিসকিনকে খাবার বা কাপড় দিতে হয়। যিনি তা পারেন না, শুধু তাঁর জন্যই রোজা।',
          'কাফফারার প্রথম দিন ঠিক করে দিতে পারবেন, যাতে আগের রোজা আবার গোনা না হয়।',
          'শুরু করতে রোজার পাতায় "হিসাব" খুলে কাফফারার নিচে "শুরু" বোতাম চাপুন। কোন কারণে, কীভাবে গোনা হবে এবং প্রথম দিন বেছে নিয়ে "গণনা শুরু করুন" চাপুন। নতুন গাইড "কাফফারার রোজা গোনা"-তে প্রতিটি ধাপ বলা আছে।',
        ],
        fixed: [
          'প্রথম দিন ঠিক করা থাকলে সম্পন্ন কাফফারা দুই দিন পর আর শূন্যে ফিরে যায় না। আপনার কাফফারা আগে থেকেই চলতে থাকলে রোজার পাতায় "হিসাব" খুলে "বদলান" চাপুন এবং তারিখটি নিশ্চিত করুন।',
        ],
      },
    },
  },
  {
    version: '5.253.7',
    date: '2026-12-30',
    text: {
      en: {
        title: 'More of the website in Bangla',
        fixed: [
          'Texts that still appeared in English when you use Bangla are now translated: the times when prayer is not allowed on Home, zikr auto-play, the zikr charts, Quran text sizes and Hifz.',
          'The numbers in these places are in Bangla too.',
        ],
      },
      bn: {
        title: 'ওয়েবসাইটের আরও লেখা এখন বাংলায়',
        fixed: [
          'বাংলা বেছে নিলেও কিছু লেখা ইংরেজিতে দেখা যেত, সেগুলো এখন বাংলায়: হোমে নামাজের নিষিদ্ধ সময়ের নাম, যিকিরের অটো-প্লে ও চার্ট, কুরআনের লেখার আকার এবং হিফযের পাতা।',
          'এসব জায়গার সংখ্যাগুলোও এখন বাংলায়।',
        ],
      },
    },
  },
  {
    version: '5.253.6',
    date: '2026-12-30',
    text: {
      en: {
        title: 'A clearer Fasting page',
        fixed: [
          'In Bangla, the Fasting page no longer mixes in English words like "Yesterday", and its numbers are in Bangla.',
          'An older day now shows its weekday and date once, and the button names the date.',
        ],
        added: [
          'A tidier main card: the Hijri date on its own line, and more room for the names of your vows and make-up fasts.',
        ],
      },
      bn: {
        title: 'রোজার পাতা এখন আরও পরিষ্কার',
        fixed: [
          'বাংলায় রোজার পাতায় আর "Yesterday"-এর মতো ইংরেজি শব্দ আসে না, সংখ্যাগুলোও এখন বাংলায়।',
          'আগের কোনো দিন বেছে নিলে বার ও তারিখ একবারই দেখা যায়, আর বোতামে তারিখটি লেখা থাকে।',
        ],
        added: [
          'মূল কার্ডটি আরও গোছানো: হিজরি তারিখ আলাদা লাইনে, আর মানত ও কাযা রোজার নামের জন্য বেশি জায়গা।',
        ],
      },
    },
  },
  {
    version: '5.253.5',
    date: '2026-12-30',
    text: {
      en: {
        title: 'A small change to the greeting',
        fixed: ['The colours on the greeting at the top of the page now move from left to right.'],
      },
      bn: {
        title: 'সালামের লেখায় ছোট একটি পরিবর্তন',
        fixed: ['পাতার ওপরের সালামের লেখায় রঙের ঢেউ এখন বাম থেকে ডানে যায়।'],
      },
    },
  },
  {
    version: '5.253.4',
    date: '2026-12-30',
    text: {
      en: {
        title: 'A clearer line in Bangla',
        fixed: [
          'In Bangla, one of the encouraging lines shown on Rayhanah rest days now reads more naturally.',
        ],
      },
      bn: {
        title: 'বাংলায় আরও স্পষ্ট একটি লাইন',
        fixed: [
          'রায়হানাহর বিশ্রামের দিনগুলোতে দেখানো উৎসাহের একটি লাইন এখন আরও স্বাভাবিক বাংলায় লেখা।',
        ],
      },
    },
  },
  {
    version: '5.253.3',
    date: '2026-12-30',
    text: {
      en: {
        title: 'Clearer, more consistent words',
        fixed: [
          'If you fast three days for a broken oath, the Fasting page no longer tells you that a gap breaks the chain. Scholars differ on whether the three days must be in a row, and the page now says so.',
          'Like the phone app, the website now says Salat for the five daily prayers. The settings of that page are called “Salat Tracker settings”.',
          'The Bangla texts now use one spelling for Ramadan, fasting and prayer.',
        ],
      },
      bn: {
        title: 'আরও স্পষ্ট ও একই রকম শব্দ',
        fixed: [
          'কসম ভাঙার জন্য তিনটি রোজা রাখলে, মাঝে বিরতি হলে ধারা ভেঙে গেছে, এমন কথা রোজার পাতায় আর লেখা থাকে না। তিনটি রোজা টানা রাখতে হবে কি না, তা নিয়ে আলেমদের মতভেদ আছে। পাতায় এখন সেটিই বলা হয়।',
          'মোবাইল অ্যাপের মতো ওয়েবসাইটেও এখন নামাজ শব্দটি ব্যবহার করা হয়, আর ওই পাতার সেটিংসের নাম “নামাজ ট্র্যাকার সেটিংস”।',
          'বাংলা লেখায় রমজান, রোজা ও নামাজ এখন এক বানানে লেখা হয়।',
        ],
      },
    },
  },
  {
    version: '5.253.2',
    date: '2026-12-30',
    text: {
      en: {
        title: 'A simpler sign-up',
        fixed: [
          'The sign-up form no longer asks whether you are a brother or a sister. The welcome setup asks once afterwards, and you can leave it unanswered.',
          'A new account now always gets the welcome setup, also in a browser where someone else has used Bustandeen before.',
        ],
      },
      bn: {
        title: 'অ্যাকাউন্ট খোলা এখন আরও সহজ',
        fixed: [
          'অ্যাকাউন্ট খোলার সময় আপনি ভাই নাকি বোন, তা আর জানতে চাওয়া হয় না। অ্যাকাউন্ট খোলার পর শুরুর সেটআপে একবারই জানতে চাওয়া হয়, আর উত্তর না দিলেও চলে।',
          'নতুন অ্যাকাউন্টে এখন সবসময় শুরুর সেটআপ আসে, একই ব্রাউজারে আগে অন্য কেউ Bustandeen ব্যবহার করে থাকলেও।',
        ],
      },
    },
  },
  {
    version: '5.253.1',
    date: '2026-12-29',
    text: {
      en: {
        title: 'Start Musafir on its own page',
        fixed: [
          'The Musafir page now has its own “Start Musafir mode” button. It asks the same short questions as on the Salat page, without leaving the page.',
          'The window that opens now says Musafir, so it is clear what you are starting.',
        ],
      },
      bn: {
        title: 'মুসাফির পাতা থেকেই মুসাফির মোড চালু',
        fixed: [
          'মুসাফির পাতায় এখন নিজস্ব “মুসাফির মোড চালু করুন” বোতাম আছে। নামাজ পাতার মতোই কয়েকটি ছোট প্রশ্ন করে, পাতা ছেড়ে যেতে হয় না।',
          'যে জানালাটি খোলে তাতে এখন মুসাফির কথাটি লেখা, তাই কী চালু করছেন তা স্পষ্ট।',
        ],
      },
    },
  },
  {
    version: '5.253.0',
    date: '2026-12-29',
    text: {
      en: {
        title: 'Start a journey from your prayer tracker',
        added: [
          'Tap the travel icon on the Salat page to start a journey. The app looks at what you have marked today and asks only about the rest.',
          'If a prayer is running and not marked, the app asks whether you prayed it at home. On the road it suggests 2 rak’ahs, and you can choose 4.',
          'Musafir has its own settings page: the view you follow, missed travel prayers, the place for prayer times and past journeys.',
          'The Musafir page is simpler: today’s five prayers on top, then your journey, the du‘ās and the guide.',
        ],
        fixed: [
          'Travel du‘ās can be read at any time, and marked as said only while you are on a journey.',
        ],
        removed: ['The Musafir switch in Settings. The row there now opens the Musafir page.'],
      },
      bn: {
        title: 'নামাজ ট্র্যাকার থেকেই সফর শুরু',
        added: [
          'সফর শুরু করতে নামাজ পাতার সফরের আইকনে চাপুন। আজ যা চিহ্ন দিয়েছেন তা দেখে অ্যাপ শুধু বাকিটুকু জিজ্ঞেস করবে।',
          'কোনো নামাজের ওয়াক্ত চলছে কিন্তু চিহ্ন নেই, তাহলে অ্যাপ জানতে চাইবে বাড়িতে পড়েছেন কি না। পথে পড়লে দুই রাকাত প্রস্তাব করবে, চাইলে চার রাকাত বাছতে পারবেন।',
          'মুসাফিরের এখন নিজস্ব সেটিংস পাতা আছে: আপনার অনুসৃত মত, সফরে ছুটে যাওয়া নামাজ, নামাজের সময়ের জায়গা ও আগের সফর।',
          'মুসাফির পাতা এখন সহজ: উপরে আজকের পাঁচ ওয়াক্ত, তারপর সফর, দোয়া ও নির্দেশিকা।',
        ],
        fixed: ['সফরের দোয়া যেকোনো সময় পড়া যায়, তবে পড়েছেন বলে চিহ্ন দেওয়া যায় শুধু সফরে থাকলে।'],
        removed: ['সেটিংসের মুসাফির সুইচ। সেখানকার সারিটি এখন মুসাফির পাতা খোলে।'],
      },
    },
  },
  {
    version: '5.252.0',
    date: '2026-12-29',
    text: {
      en: {
        title: 'A warmer, richer dark theme',
        added: [
          'The dark theme is now a warm black with a bronze arch, soft leaf green and gold. Buttons are a deep forest green, and text is clearer.',
          'Kaza is still gold and Miss is still red, so you can tell them apart at a glance.',
          'The Quran reading card keeps its colours. Only its text is a little brighter.',
        ],
      },
      bn: {
        title: 'আরও উষ্ণ ও গাঢ় ডার্ক থিম',
        added: [
          'ডার্ক থিমে এখন উষ্ণ কালোর সঙ্গে ব্রোঞ্জ রঙের খিলান, পাতার মতো কোমল সবুজ ও সোনালি রং। বোতামগুলো গাঢ় বন-সবুজ, আর লেখা আরও স্পষ্ট।',
          'কাযা আগের মতোই সোনালি আর ছুটে যাওয়া নামাজ লাল, তাই এক নজরেই আলাদা করা যায়।',
          'কুরআন পড়ার কার্ডের রং আগের মতোই আছে। শুধু লেখা একটু উজ্জ্বল হয়েছে।',
        ],
      },
    },
  },
  {
    version: '5.251.0',
    date: '2026-12-29',
    text: {
      en: {
        title: 'A new Profile page and more avatars',
        added: [
          '23 new drawn pictures for your profile, 35 in all: the sky, the masjid, land and water, everyday things and patterns. None shows a person or an animal.',
          'The Profile page is easier to read: your details are in three short groups, and it says what friends can see.',
          'A bar tells you when something is not saved yet, with Save and Undo.',
        ],
      },
      bn: {
        title: 'নতুন প্রোফাইল পাতা আর আরও ছবি',
        added: [
          'প্রোফাইলের জন্য আঁকা ২৩টি নতুন ছবি, সব মিলিয়ে ৩৫টি: আকাশ, মসজিদ, মাটি ও পানি, নিত্যদিনের জিনিস ও নকশা। কোনোটিতেই মানুষ বা প্রাণীর ছবি নেই।',
          'প্রোফাইল পাতা এখন পড়তে সহজ: আপনার তথ্য তিনটি ছোট ভাগে সাজানো, আর বন্ধুরা কী দেখে তাও লেখা আছে।',
          'কিছু সংরক্ষণ বাকি থাকলে একটি বার তা জানায়, সঙ্গে "সংরক্ষণ" ও "ফিরিয়ে নিন"।',
        ],
      },
    },
  },
  {
    version: '5.250.1',
    date: '2026-12-29',
    text: {
      en: {
        title: 'Settings: edit personal details',
        fixed: [
          'In Settings, the line under your name now says “Edit personal details”, so it is clear what opens when you press it.',
        ],
      },
      bn: {
        title: 'সেটিংস: ব্যক্তিগত তথ্য সম্পাদনা',
        fixed: [
          'সেটিংসে আপনার নামের নিচে এখন “ব্যক্তিগত তথ্য সম্পাদনা করুন” লেখা থাকে, তাই চাপলে কী খুলবে তা সহজেই বোঝা যায়।',
        ],
      },
    },
  },
  {
    version: '5.250.0',
    date: '2026-12-29',
    text: {
      en: {
        title: 'Musafir: add or change a past journey',
        added: [
          'Forgot to turn on Musafir? Add the journey afterwards under “Travel history”, or change one that is already there.',
          'Prayers you already marked stay as they are. Missed or unmarked prayers of that journey count as travel prayers.',
        ],
        fixed: ['Day numbers in Ramadan and Rayhanah are written correctly in Bangla.'],
      },
      bn: {
        title: 'মুসাফির: আগের সফর যোগ করুন বা বদলান',
        added: [
          'মুসাফির চালু করতে ভুলে গেছেন? “সফরের ইতিহাস” অংশে পরে সফরটি যোগ করতে পারবেন, আগে থেকে থাকা সফরও বদলাতে পারবেন।',
          'চিহ্নিত করা নামাজ যেমন আছে তেমনই থাকবে। সেই সফরের ছুটে যাওয়া বা চিহ্নিত না করা নামাজ সফরের নামাজ ধরা হবে।',
        ],
        fixed: ['রমজান ও রায়হানাহতে দিনের সংখ্যা এখন বাংলায় ঠিকভাবে লেখা হয়।'],
      },
    },
  },
  {
    version: '5.249.1',
    date: '2026-12-29',
    text: {
      en: {
        title: 'Taking back a Miss',
        fixed: [
          'On a past day that was already counted, tapping Miss again takes your own mark back: the prayer is shown as “Not logged, counted as owed” again, and your kaza count stays the same.',
        ],
      },
      bn: {
        title: '“ছুটে গেছে” চিহ্ন তুলে নেওয়া',
        fixed: [
          'হিসাব হয়ে যাওয়া আগের কোনো দিনে “ছুটে গেছে” আবার চাপলে শুধু আপনার দেওয়া চিহ্নটি উঠে যায়: নামাজটি আবার “চিহ্ন দেওয়া হয়নি, বাকি ধরা হয়েছে” হিসেবে দেখা যায়, আর কাযার সংখ্যা একই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.249.0',
    date: '2026-12-29',
    text: {
      en: {
        title: 'Musafir: long stays and exact dates',
        added: [
          'Staying long enough to be a resident? Tap “I’ve arrived” when you get there, and the app shows full prayers until you tap “Setting out again”.',
          'You can choose the day and the last prayer when you arrive, leave or come home, also some days later.',
          'If you ended a journey too early, you can continue it. If you turned it on by mistake, you can remove it.',
          'The journey form takes any number of days and shows about how far away your destination is.',
          'When you are home again, one tap sets your prayer times back to your home place.',
        ],
        fixed: [
          'On the day you come home, only the prayers of the journey count as travel prayers.',
          'Travel days you open after coming home show the shortened prayers again.',
          'You can now enter that you left after Isha.',
          'More than your last 12 journeys are kept.',
          'The duʿā for riding now has its last sentence, and one line about shortening was corrected from its source.',
        ],
      },
      bn: {
        title: 'মুসাফির: দীর্ঘ অবস্থান ও সঠিক তারিখ',
        added: [
          'মুকীম হওয়ার মতো সময় থাকবেন? পৌঁছে “পৌঁছে গেছি” চাপুন, “আবার রওনা হচ্ছি” চাপা পর্যন্ত অ্যাপ পূর্ণ নামাজ দেখাবে।',
          'পৌঁছানো, রওনা হওয়া বা বাড়ি ফেরার দিন ও শেষ নামাজ এখন বেছে নেওয়া যায়, কয়েক দিন পরেও।',
          'সফর আগেভাগে শেষ করে ফেললে আবার চালিয়ে যেতে পারবেন। ভুলে চালু হলে মুছে দিতে পারবেন।',
          'সফরের ফর্মে এখন যেকোনো সংখ্যক দিন লেখা যায়, আর গন্তব্য প্রায় কত দূরে তা দেখা যায়।',
          'বাড়ি ফিরলে এক চাপেই নামাজের সময় আবার আপনার বাড়ির জায়গা অনুযায়ী করা যায়।',
        ],
        fixed: [
          'বাড়ি ফেরার দিনে এখন শুধু সফরে পড়া নামাজগুলোই সফরের নামাজ হিসেবে ধরা হয়।',
          'বাড়ি ফেরার পর সফরের কোনো দিন খুললে আবার কসর নামাজই দেখা যায়।',
          'এশার পরে রওনা হলে এখন তা লেখা যায়।',
          'এখন শেষ ১২টির বেশি সফর রাখা হয়।',
          'বাহনে চড়ার দোয়ায় শেষ বাক্যটি যোগ হয়েছে, আর কসর নিয়ে একটি লাইন উৎস দেখে ঠিক করা হয়েছে।',
        ],
      },
    },
  },
  {
    version: '5.248.3',
    date: '2026-12-29',
    text: {
      en: {
        title: 'Small fixes around Settings',
        fixed: [
          'With discreet mode on, the Rayhanah pages and their settings now say Wellness too.',
          'On a narrow phone, the names under Quick sections in the Home settings are shown in full.',
          'Without an account, the Salat and Quran settings no longer show reset buttons that could not do anything.',
        ],
      },
      bn: {
        title: 'সেটিংসে ছোট কিছু ঠিক করা',
        fixed: [
          'সংযত মোড চালু থাকলে রায়হানাহর পাতাগুলো ও সেগুলোর সেটিংসেও এখন "সুস্থতা" লেখা থাকে।',
          'ছোট পর্দার ফোনে হোমের সেটিংসে অংশগুলোর নাম এখন পুরোটা দেখা যায়।',
          'অ্যাকাউন্ট না থাকলে নামাজ ও কুরআনের সেটিংসে রিসেটের বোতাম আর দেখা যায় না, কারণ সেগুলো কোনো কাজে আসত না।',
        ],
      },
    },
  },
  {
    version: '5.248.2',
    date: '2026-12-29',
    text: {
      en: {
        title: 'Taking back a Done or Kaza mark',
        fixed: [
          'If you mark an owed prayer as Done or Kaza and then take the mark back, it is counted as owed again.',
        ],
      },
      bn: {
        title: 'সম্পন্ন বা কাযা চিহ্ন তুলে নেওয়া',
        fixed: [
          'বাকি থাকা কোনো নামাজ সম্পন্ন বা কাযা হিসেবে চিহ্নিত করে পরে চিহ্নটি তুলে নিলে, নামাজটি আবার বাকি হিসেবে গোনা হয়।',
        ],
      },
    },
  },
  {
    version: '5.248.1',
    date: '2026-12-29',
    text: {
      en: {
        title: 'A correct kaza count after a reset',
        fixed: [
          'After you reset your kaza count, marking a prayer from before the reset no longer changes the new count.',
          'If you lower the number by hand and then mark the same prayer as Kaza, it is now counted once, not twice.',
          'Quick-mark kaza now shows only days that are part of your count.',
        ],
      },
      bn: {
        title: 'রিসেটের পরেও কাযার সঠিক হিসাব',
        fixed: [
          'কাযার হিসাব রিসেট করার পর, রিসেটের আগের কোনো নামাজ চিহ্নিত করলে নতুন হিসাব আর বদলায় না।',
          'হাতে সংখ্যা কমানোর পর একই নামাজ কাযা হিসেবে চিহ্নিত করলে এখন তা একবারই গোনা হয়, দুবার নয়।',
          '"কাযা দ্রুত চিহ্নিত করুন" অংশে এখন শুধু আপনার হিসাবের দিনগুলোই দেখা যায়।',
        ],
      },
    },
  },
  {
    version: '5.248.0',
    date: '2026-12-29',
    text: {
      en: {
        title: 'Settings on a computer',
        added: [
          'On a computer, Settings now has a menu at the side, and the page you choose opens next to it. On a phone nothing changes.',
        ],
        fixed: ['The bottom of the front page shows the right version number again.'],
      },
      bn: {
        title: 'কম্পিউটারে সেটিংস',
        added: [
          'কম্পিউটারে সেটিংসের পাশে এখন একটি মেনু আছে, যে পাতা বেছে নেবেন তা তার পাশেই খোলে। ফোনে কিছু বদলায়নি।',
        ],
        fixed: ['প্রথম পাতার নিচে আবার সঠিক সংস্করণ নম্বর দেখা যায়।'],
      },
    },
  },
  {
    version: '5.247.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'Settings, made short and simple',
        added: [
          'Settings is now one short list. Language, your prayer times location and travelling are at the top, and everything else is one tap away on its own small page.',
          'You can change your prayer times location right in Settings.',
          'Shortcuts open the settings of each part, such as Salat or Quran.',
          'Settings works without an account too. Your choices are kept on your device.',
          'In discreet mode, Settings no longer shows the name Rayhanah.',
          'A new guide shows what sits where. Everything you had chosen stays as it was.',
        ],
      },
      bn: {
        title: 'সেটিংস এখন ছোট ও সহজ',
        added: [
          'সেটিংস এখন একটি ছোট তালিকা। ভাষা, নামাজের সময়ের অবস্থান ও সফর সবার উপরে, বাকি সব এক চাপ দূরে নিজের ছোট পাতায়।',
          'নামাজের সময়ের অবস্থান এখন সেটিংস থেকেই বদলানো যায়।',
          'নামাজ বা কুরআনের মতো প্রতিটি অংশের সেটিংস শর্টকাট থেকেই খোলে।',
          'অ্যাকাউন্ট ছাড়াও সেটিংস ব্যবহার করা যায়। আপনার পছন্দগুলো আপনার ডিভাইসেই থাকে।',
          'সংযত মোডে সেটিংসে আর রায়হানাহ নামটি দেখা যায় না।',
          'কোথায় কী আছে, তা নতুন একটি গাইডে দেখানো আছে। আপনার আগের সব পছন্দ আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.246.0',
    date: '2026-12-28',
    text: {
      en: {
        title: '30 days to change your mind',
        added: [
          'If you delete your account on the website, it now closes at once and is deleted after 30 days. Until then you can sign in and bring it back. You can still choose to delete it right away.',
          'A new guide explains it step by step: Deleting your account, and coming back.',
        ],
      },
      bn: {
        title: 'মত বদলানোর জন্য ৩০ দিন',
        added: [
          'ওয়েবসাইটে অ্যাকাউন্ট মুছলে এখন তা সঙ্গে সঙ্গে বন্ধ হয়, আর মুছে যায় ৩০ দিন পর। তার আগে সাইন ইন করে ফিরিয়ে আনতে পারবেন। চাইলে আগের মতো এখনই মুছেও ফেলতে পারেন।',
          'নতুন একটি গাইডে ধাপে ধাপে বোঝানো আছে: অ্যাকাউন্ট মুছে ফেলা, আর ফিরে আসা।',
        ],
      },
    },
  },
  {
    version: '5.245.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'One answer to several messages',
        added: [
          'If you wrote to us more than once, our team can now answer your messages together in one email. Below the answer you see which of your messages it is about.',
        ],
      },
      bn: {
        title: 'কয়েকটি বার্তার একটি উত্তর',
        added: [
          'আপনি একাধিকবার লিখে থাকলে আমাদের টিম এখন এক ইমেইলেই সব কটির উত্তর দিতে পারে। উত্তরের নিচে দেখবেন, সেটি আপনার কোন কোন বার্তার জন্য।',
        ],
      },
    },
  },
  {
    version: '5.244.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'A small help for our team',
        added: [
          'Our team can now copy an address or a number with one click when answering you, so there are fewer typing mistakes. Nothing changes in the app itself.',
        ],
      },
      bn: {
        title: 'আমাদের টিমের কাজে ছোট একটি সুবিধা',
        added: [
          'আপনাকে উত্তর দেওয়ার সময় আমাদের টিম এখন এক চাপেই ঠিকানা বা নম্বর কপি করতে পারে, তাই লেখার ভুল কমবে। অ্যাপে আপনার জন্য কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.243.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'Feedback in your language, and forgotten with your account',
        added: [
          'When you send feedback while using Bustandeen in Bangla, the email that says your message arrived is now in Bangla too.',
          'Before you delete your account, Settings now tells you where to write if you also want the emails you sent us deleted.',
        ],
        fixed: [
          'When you delete your account, your name and email are now also removed from the feedback you sent. Before this, they could stay.',
          'If you were signed in when you sent feedback, it is now part of your backup.',
        ],
      },
      bn: {
        title: 'মতামতের ইমেইল এখন বাংলায়, আর অ্যাকাউন্ট মুছলে নামও মুছে যায়',
        added: [
          'বাংলায় Bustandeen ব্যবহার করে মতামত পাঠালে, বার্তা পৌঁছানোর ইমেইলটিও এখন বাংলায় আসে।',
          'আমাদের পাঠানো আপনার ইমেইলও মুছে দিতে চাইলে কোথায় লিখবেন, অ্যাকাউন্ট মোছার আগে সেটিংসে এখন তা বলা থাকে।',
        ],
        fixed: [
          'অ্যাকাউন্ট মুছলে আপনার পাঠানো মতামত থেকেও এখন আপনার নাম ও ইমেইল মুছে যায়। আগে তা থেকে যেতে পারত।',
          'সাইন ইন করা অবস্থায় মতামত পাঠালে তা এখন আপনার ব্যাকআপেও থাকে।',
        ],
      },
    },
  },
  {
    version: '5.242.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'A Home for everyone, no account needed',
        added: [
          'You can now use Bustandeen without signing in, starting from a real Home: the prayer time now, the Quran, zikr, Qibla, fasting, duas and more, each one tap away. The logo and the back button bring you back there.',
          'If you installed Bustandeen on your phone, it opens on this Home too.',
          'In Quran settings, Reading view is now near the top, right after your daily goal.',
        ],
        fixed: [
          'Full screen in the Quran reader now fills the whole screen on iPhone.',
          'The app opened from our Bangla page is now always in Bangla.',
        ],
        removed: [
          'The zoom buttons no longer show on a phone, so the reading area stays clear. You can still change the text sizes in Quran settings.',
          'The large sign-in button is now a small, quiet link, and the pop-up about unsaved zikr counts is gone. Your counts still stay on your device.',
        ],
      },
      bn: {
        title: 'সবার জন্য হোম, অ্যাকাউন্ট ছাড়াই',
        added: [
          'এখন সাইন ইন না করেই একটি পূর্ণ হোম থেকে Bustandeen ব্যবহার করতে পারবেন: এখনকার নামাজের সময়, কুরআন, যিকির, কিবলা, রোজা, দোয়া ও আরও অনেক কিছু, সব এক চাপেই। লোগো বা পেছনে যাওয়ার বোতাম আপনাকে এখানেই ফিরিয়ে আনবে।',
          'ফোনে Bustandeen ইনস্টল করা থাকলে সেটিও এই হোমেই খুলবে।',
          'কুরআন সেটিংসে পড়ার ধরন এখন উপরের দিকে, দৈনিক লক্ষ্যের ঠিক পরেই।',
        ],
        fixed: [
          'আইফোনে কুরআন পড়ার পাতা ফুল স্ক্রিন করলে এখন পুরো স্ক্রিন জুড়ে দেখা যায়।',
          'আমাদের বাংলা পাতা থেকে খোলা অ্যাপ এখন সবসময় বাংলাতেই খোলে।',
        ],
        removed: [
          'ফোনে জুম বোতাম আর দেখা যায় না, তাই পড়ার জায়গা পরিষ্কার থাকে। লেখার আকার আগের মতোই কুরআন সেটিংসে বদলানো যায়।',
          'বড় সাইন ইন বোতামটি এখন ছোট, শান্ত একটি লিংক। যিকিরের গণনা নিয়ে যে বার্তা ভেসে উঠত, সেটিও আর নেই। আপনার গণনা আগের মতোই ডিভাইসে থাকে।',
        ],
      },
    },
  },
  {
    version: '5.241.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'A past period asks about its first and last day',
        added: [
          'When you log a past period, Rayhanah now asks before or after which prayer it started and stopped, so the prayers you owe on those two days are counted.',
          'If you do not remember, choose "I don\'t remember". Then the whole day counts as excused. Periods you logged before stay as they are.',
        ],
      },
      bn: {
        title: 'আগের মাসিক যোগ করলে প্রথম ও শেষ দিনের কথাও জিজ্ঞেস করা হয়',
        added: [
          'আগের মাসিক যোগ করার সময় রায়হানাহ এখন জিজ্ঞেস করে, কোন নামাজের আগে বা পরে তা শুরু ও বন্ধ হয়েছিল। তাই ওই দুই দিনের যে নামাজ আপনার ওপর থেকে যায়, তা হিসাবে আসে।',
          'মনে না থাকলে "মনে নেই" বেছে নিন। তাহলে পুরো দিনটি ছাড়ের দিন হিসেবে ধরা হবে। আগে যোগ করা মাসিক যেমন ছিল তেমনই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.239.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'We notice problems sooner',
        added: [
          'Behind the scenes, we now keep a record when something on our server fails or is slow, so we can repair it sooner. We only keep a count and the kind of problem, never who you are or what you wrote.',
          'Before our team sends an email or publishes a notice, it more often has to enter its password again.',
        ],
      },
      bn: {
        title: 'সমস্যা এখন আরও আগে চোখে পড়ে',
        added: [
          'আমাদের সার্ভারে কিছু কাজ না করলে বা ধীর হয়ে গেলে এখন তার হিসাব থাকে, তাই আমরা আরও আগে ঠিক করতে পারি। আমরা শুধু সমস্যার ধরন ও সংখ্যা রাখি; আপনি কে বা কী লিখেছেন, তা কখনোই রাখি না।',
          'ইমেইল পাঠানো বা কোনো ঘোষণা প্রকাশের আগে আমাদের টিমকে এখন আরও বেশি ক্ষেত্রে আবার পাসওয়ার্ড দিতে হয়।',
        ],
      },
    },
  },
  {
    version: '5.238.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'Every district town of Bangladesh in the city search',
        added: [
          'All 64 district towns of Bangladesh are now in the city list on your device. You can type the new or the old spelling (Cumilla or Comilla), or the name in Bangla.',
          'Cities appear while you type, and a small spelling mistake still finds the town. What you type is not sent anywhere until you press Search with OpenStreetMap chosen.',
          'On a Bangla page, your saved district town now shows its Bangla name. Places you saved before stay as they are, and their prayer times do not change.',
        ],
        fixed: [
          'When you use your location in Narayanganj, Munshiganj, Uttara or a district town that was missing, the place now gets its right name.',
        ],
      },
      bn: {
        title: 'শহর খোঁজায় বাংলাদেশের সব জেলা শহর',
        added: [
          'বাংলাদেশের ৬৪টি জেলা শহরই এখন আপনার ডিভাইসে থাকা শহরের তালিকায় আছে। ইংরেজিতে নতুন বা পুরোনো বানান (Cumilla বা Comilla), অথবা বাংলা নাম, যেকোনোটি লিখলেই হবে।',
          'লিখতে শুরু করলেই মিলে যাওয়া শহর দেখা যায়, আর বানান একটু ভুল হলেও শহরটি পাওয়া যায়। OpenStreetMap বেছে নিয়ে "খুঁজুন" না চাপলে আপনার লেখা কোথাও পাঠানো হয় না।',
          'বাংলা পাতায় আপনার সংরক্ষিত জেলা শহরের নাম এখন বাংলায় দেখা যায়। আগে সংরক্ষণ করা স্থান যেমন ছিল তেমনই থাকে, নামাজের সময়ও বদলায় না।',
        ],
        fixed: [
          'নারায়ণগঞ্জ, মুন্সীগঞ্জ, উত্তরা বা আগে তালিকায় না থাকা কোনো জেলা শহরে নিজের অবস্থান ব্যবহার করলে এখন জায়গার সঠিক নাম দেখা যায়।',
        ],
      },
    },
  },
  {
    version: '5.237.2',
    date: '2026-12-28',
    text: {
      en: {
        title: 'The reading timer waits for the page',
        fixed: [
          'In the Quran reader, the timer could run while a muṣḥaf page was still loading or could not be loaded. It now starts only when there is something to read on the screen.',
        ],
      },
      bn: {
        title: 'পৃষ্ঠা এলে তবেই পড়ার সময় গোনা শুরু',
        fixed: [
          'কুরআন পড়ার পাতায় মুসহাফের পৃষ্ঠা লোড হওয়ার সময়, বা লোড না হলেও, পড়ার সময় গোনা চলতে পারত। এখন পর্দায় পড়ার মতো কিছু এলে তবেই সময় গোনা শুরু হয়।',
        ],
      },
    },
  },
  {
    version: '5.237.1',
    date: '2026-12-28',
    text: {
      en: {
        title: 'Suhoor near the Myanmar border, and a better setup',
        fixed: [
          'Within 500 m of the border between Bangladesh and Myanmar, on a phone not set to Bangladesh time, suhoor could end 3 minutes later than it should. If you never chose a calculation method, the usual method and ʿAṣr time of Bangladesh are now used there. A method or ʿAṣr time you chose yourself does not change.',
          'When you set up the app, the suggested calculation method and ʿAṣr time now follow the place you choose, not the country your phone is set to. If you set up the app on a phone from another country, please check both in Prayer time settings.',
        ],
      },
      bn: {
        title: 'মিয়ানমার সীমান্তের কাছে সেহরি, আর আরও ঠিকঠাক শুরু',
        fixed: [
          'বাংলাদেশ ও মিয়ানমার সীমান্তের ৫০০ মিটারের মধ্যে, ফোনে বাংলাদেশের সময় সেট করা না থাকলে, সেহরির শেষ সময় ৩ মিনিট দেরিতে দেখাতে পারত। আপনি নিজে গণনা পদ্ধতি বেছে না নিয়ে থাকলে সেখানে এখন বাংলাদেশে প্রচলিত পদ্ধতি ও আসরের সময় ব্যবহার হয়। আপনার নিজের বেছে নেওয়া পদ্ধতি বা আসরের সময় বদলায় না।',
          'অ্যাপ সাজানোর সময় গণনা পদ্ধতি ও আসরের সময় এখন আপনার বেছে নেওয়া জায়গা অনুযায়ী দেখানো হয়, ফোনে সেট করা দেশ অনুযায়ী নয়। অন্য দেশের সময়ে সেট করা ফোনে অ্যাপ সাজিয়ে থাকলে নামাজের সময়ের সেটিংসে এই দুটি একবার দেখে নিন।',
        ],
      },
    },
  },
  {
    version: '5.237.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'Rayhanah asks you, instead of guessing',
        added: [
          'When bleeding goes on past the longest days of your school, Rayhanah asks for your last excused day and shows what each choice changes. Until you choose, nothing is counted as missed. After it, prayers and fasts are open again, and you can go on noting the bleeding.',
          'If a period goes on longer than usual, Rayhanah asks if it is still going. With discreet mode on, this is only on your Rayhanah page.',
          'Before your next period starts, Rayhanah asks once which school you follow. You can change it later in Rayhanah settings.',
          'Fasts to make up are now a list of dates, from this coming Ramadan on. If you correct a period, the list follows. The number you entered before stays, as "Other fasts".',
          'When a period starts after Maghrib on a day of fasting, Rayhanah asks if you completed that fast.',
        ],
        fixed: [
          'Before you remove a period or delete all cycle data, you now see what it changes for your prayers, fasts and streaks.',
          'The privacy page now says that friends never see your fasting.',
        ],
      },
      bn: {
        title: 'রায়হানাহ এখন ধরে নেয় না, আপনাকে জিজ্ঞেস করে',
        added: [
          'রক্তস্রাব আপনার মাযহাবের সর্বোচ্চ দিন পেরিয়ে গেলে রায়হানাহ জিজ্ঞেস করে আপনার ছাড়ের শেষ দিন কোনটি ছিল, আর কোনটি বেছে নিলে কী বদলাবে তা দেখায়। আপনি বেছে না নেওয়া পর্যন্ত কোনো নামাজ ছুটে যাওয়া হিসেবে ধরা হয় না। এরপর নামাজ ও রোজা আবার খুলে যায়, আর রক্তস্রাবের নোটও লিখে যেতে পারেন।',
          'মাসিক স্বাভাবিক সময়ের চেয়ে বেশি দিন চললে রায়হানাহ জিজ্ঞেস করে এখনো চলছে কি না। সংযত মোড চালু থাকলে প্রশ্নটি শুধু রায়হানাহ পাতায় থাকে।',
          'পরের মাসিক শুরুর আগে রায়হানাহ একবার জিজ্ঞেস করে আপনি কোন মাযহাব মানেন। পরে রায়হানাহ সেটিংসে এটি বদলাতে পারবেন।',
          'আসছে রমজান থেকে কাযা রোজা তারিখের তালিকা হিসেবে দেখা যাবে। কোনো মাসিকের তারিখ ঠিক করলে তালিকাটিও ঠিক হয়ে যাবে। আগে যে সংখ্যা লিখেছিলেন, তা "অন্যান্য রোজা" হিসেবে থাকবে।',
          'রোজার দিনে মাগরিবের পরে মাসিক শুরু হলে রায়হানাহ জিজ্ঞেস করে সেই রোজাটি পূর্ণ করেছিলেন কি না।',
        ],
        fixed: [
          'কোনো মাসিক বাদ দেওয়ার বা রায়হানাহর সব তথ্য মোছার আগে এখন দেখা যায়, আপনার নামাজ, রোজা ও ধারাবাহিকতায় কী বদলাবে।',
          'গোপনীয়তা পাতায় এখন লেখা আছে যে বন্ধুরা আপনার রোজা কখনো দেখতে পান না।',
        ],
      },
    },
  },
  {
    version: '5.236.2',
    date: '2026-12-28',
    text: {
      en: {
        title: 'The fast of Shaʿbān',
        fixed: [
          'On the fasting page, the Shaʿbān fast said "Especially the first half". The hadith it cites does not say that, so it now names the whole month.',
        ],
      },
      bn: {
        title: 'শাবানের রোজা',
        fixed: [
          'রোজার পাতায় শাবানের রোজার পাশে লেখা ছিল "বিশেষত শাবানের প্রথমার্ধ"। যে হাদীসের সূত্র দেওয়া আছে, তাতে এ কথা নেই। তাই এখন পুরো শাবান মাসের কথাই লেখা আছে।',
        ],
      },
    },
  },
  {
    version: '5.236.1',
    date: '2026-12-28',
    text: {
      en: {
        title: 'Deleting cycle data, and what friends can see',
        removed: [
          'Friends no longer see your fasting, in any month. It is also left out of the Noor they see, so that can be a little lower than your own. You still see all of your own fasts.',
        ],
        fixed: [
          'Rayhanah: after "Delete all cycle data", the prayers of your excused days are no longer counted as missed or marked as done. A fast you had only planned on one of those days is removed with the data.',
          'Rayhanah: a period can no longer be started on a date that runs into one you already logged.',
        ],
      },
      bn: {
        title: 'চক্রের তথ্য মুছে ফেলা, আর বন্ধুরা যা দেখতে পান',
        removed: [
          'বন্ধুরা এখন আর কোনো মাসেই আপনার রোজা দেখতে পান না। তারা আপনার যে নূর দেখেন, তাতেও রোজা ধরা হয় না, তাই সেটি আপনার নিজের দেখা নূরের চেয়ে একটু কম হতে পারে। আপনি নিজের সব রোজা আগের মতোই দেখতে পাবেন।',
        ],
        fixed: [
          'রায়হানাহ: চক্রের সব তথ্য মুছে ফেললে আপনার ছাড়ের দিনগুলোর নামাজ এখন আর ছুটে যাওয়া হিসেবে ধরা হয় না, আদায় হয়েছে বলেও চিহ্নিত হয় না। ওই দিনগুলোর কোনোটিতে শুধু নিয়ত করা রোজা থাকলে তা তথ্যের সাথে মুছে যায়।',
          'রায়হানাহ: আগে লগ করা কোনো মাসিকের সাথে মিলে যায়, এমন তারিখে এখন আর নতুন মাসিক শুরু করা যায় না।',
        ],
      },
    },
  },
  {
    version: '5.236.0',
    date: '2026-12-28',
    text: {
      en: {
        title: 'Every hadith checked again, and Bangla links',
        added: [
          'In Bangla, many hadith now have a second link, "HadeethEnc বাংলা", beside sunnah.com. It opens the same hadith with a Bangla translation and explanation.',
        ],
        fixed: [
          'We read all 207 hadith in the app again, each beside the screen that uses it. Where our words said more than the hadith, we corrected them: the Witr reminder, the prayer after wuḍūʾ, the sunnah on a journey and the fast of ʿĀshūrāʾ.',
          'Some lines now cite the hadith that really has those words: the traveller’s duʿā, one dhikr in the library, and the steps of ghusl in Rayhanah.',
          'The link for Sūrat al-Kahf on Friday opened the wrong page. It now opens the hadith.',
        ],
      },
      bn: {
        title: 'প্রতিটি হাদীস আবার যাচাই, সাথে বাংলা লিংক',
        added: [
          'বাংলায় অনেক হাদীসের সূত্রে sunnah.com-এর পাশে এখন আরেকটি লিংক আছে: "HadeethEnc বাংলা"। সেখানে একই হাদীসের বাংলা অনুবাদ ও ব্যাখ্যা পড়া যায়।',
        ],
        fixed: [
          'অ্যাপের ২০৭টি হাদীসই আমরা আবার পড়েছি, যে পাতায় আছে তার সাথে মিলিয়ে। যেখানে আমাদের কথা হাদীসের চেয়ে বেশি বলে ফেলেছিল, তা ঠিক করা হয়েছে: বিতরের কার্ড, ওযুর পরের নামাজ, সফরের সুন্নাত ও আশূরার রোজা।',
          'কিছু কথার পাশে এখন ঠিক সেই হাদীসের সূত্র আছে, যেখানে কথাটি এসেছে: মুসাফিরের দোয়া, যিকির লাইব্রেরির একটি যিকির এবং রায়হানায় গোসলের ধাপগুলো।',
          'জুমুআর দিনে সূরা কাহফের লিংকটি ভুল পাতা খুলত। এখন ঠিক হাদীসটিই খোলে।',
        ],
      },
    },
  },
  {
    version: '5.235.1',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Right prayer times near the border of Bangladesh',
        fixed: [
          "In some places near the border, such as Kurigram, Khagrachhari and Rangamati, the app took the place for India. Every time was shown 30 minutes early, iftar too, and the 3 minutes of care for suhoor and iftar were missing. These places now show Bangladesh's time. If you live near the border, please look at your times again.",
          "Some places in India close to the border, such as Khowai and Kamalpur, were shown on Bangladesh's clock, 30 minutes late. They now show India's time.",
          "Right at the border, within about 500 metres, the app follows your phone's own clock and always keeps the 3 minutes of care for suhoor and iftar. All of this is worked out on your device.",
        ],
      },
      bn: {
        title: 'বাংলাদেশের সীমান্ত এলাকায় নামাজের সঠিক সময়',
        fixed: [
          'কুড়িগ্রাম, খাগড়াছড়ি ও রাঙ্গামাটির মতো সীমান্তের কাছের কিছু জায়গাকে অ্যাপ ভারতের জায়গা ধরে নিত। তাই ইফতারসহ সব সময় ৩০ মিনিট আগে দেখাত, আর সেহরি ও ইফতারের ৩ মিনিটের সতর্কতাও বাদ পড়ত। এখন এসব জায়গায় বাংলাদেশের সময় দেখায়। আপনি সীমান্তের কাছে থাকলে আপনার সময়গুলো আবার দেখে নিন।',
          'ভারতের সীমান্তঘেঁষা কিছু জায়গায়, যেমন খোয়াই ও কমলপুরে, বাংলাদেশের ঘড়িতে ৩০ মিনিট পরে সময় দেখাত। এখন সেখানে ভারতের সময় দেখায়।',
          'একেবারে সীমান্তে, প্রায় ৫০০ মিটারের মধ্যে, অ্যাপ আপনার ফোনের নিজের ঘড়ি মেনে চলে, আর সেহরি ও ইফতারের ৩ মিনিটের সতর্কতা সব সময় রাখে। এই সব হিসাব আপনার ডিভাইসেই হয়।',
        ],
      },
    },
  },
  {
    version: '5.235.0',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Calmer words and a quieter Quran reader',
        added: [
          'We read every screen again, in English and Bangla. The Bangla now sounds like Bangla, and each word is spelled one way everywhere.',
          'The Quran reader has fewer buttons. Tap the āyah number at the top to jump to another āyah. Pause, volume and speed appear only while an āyah is being recited.',
          'Tabs and buttons you have chosen are now easy to see.',
          'The footer is much smaller, and links to our other free apps, Pencekeep and Foldline, and to our Facebook page.',
          'In Bangla, the time left until a prayer is now written in Bangla.',
        ],
        fixed: [
          'The Witr and Eid prayer reminders no longer state one school’s ruling for everyone. What each school holds is on the "Sources & checks" page.',
          'The browser tab now shows the name of the page you are on, and in the reader the name of the surah.',
          'Screen readers now read the Bangla app as Bangla.',
          'In Bangla, the list of data you can erase in Settings is now in Bangla.',
        ],
      },
      bn: {
        title: 'আরও সহজ ভাষা, আরও শান্ত কুরআন পাঠ',
        added: [
          'বাংলা ও ইংরেজি, দুই ভাষাতেই প্রতিটি পাতা আমরা আবার পড়ে দেখেছি। বাংলা এখন সহজ ও স্বাভাবিক, আর একই শব্দের বানান সব জায়গায় একই।',
          'কুরআন পড়ার পাতায় বোতাম কমেছে। অন্য আয়াতে যেতে উপরের আয়াত নম্বরে চাপুন। বিরতি, ভলিউম ও গতির বোতাম আসে শুধু তিলাওয়াত চলার সময়।',
          'কোন ট্যাব বা বোতাম বেছে নিয়েছেন, তা এখন সহজেই চোখে পড়ে।',
          'পাতার নিচের অংশ এখন অনেক ছোট। সেখানে আমাদের অন্য দুটি ফ্রি অ্যাপ Pencekeep ও Foldline এবং ফেসবুক পেজের লিংক আছে।',
          'নামাজের কত সময় বাকি, তা এখন বাংলায় লেখা থাকে।',
        ],
        fixed: [
          'বিতর ও ইদের নামাজের কার্ডে এখন শুধু মনে করিয়ে দেওয়া হয়। কোন মাযহাবের কী মত, তা "উৎস ও যাচাই" পাতায় আছে।',
          'ব্রাউজারের ট্যাবে এখন যে পাতায় আছেন তার নাম দেখা যায়, আর কুরআন পড়ার সময় সূরার নাম।',
          'স্ক্রিন রিডার এখন বাংলা অ্যাপকে বাংলা হিসেবেই পড়ে।',
          'সেটিংসে কোন কোন তথ্য মুছতে পারেন, সেই তালিকা এখন বাংলায়।',
        ],
      },
    },
  },
  {
    version: '5.234.5',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Discreet mode leaves fewer hints',
        fixed: [
          'In discreet mode, every prayer marked Done is now the same short row on the Salat and Ramadan pages. Tap it to open it. A prayer you have just marked stays open.',
          'In discreet mode, the Salat statistics no longer show how many days were counted, the weekday card or the mosque trend.',
          'With Rayhanah, a past day on the Salat page now waits until your days are loaded, or says that it needs a connection. Before, it could say "Not logged", which was not true. Today can always be marked.',
        ],
      },
      bn: {
        title: 'সংযত মোডে এখন ইঙ্গিত আরও কম',
        fixed: [
          'সংযত মোডে নামাজ ও রমজানের পাতায় আদায় করা প্রতিটি নামাজ এখন একই রকম ছোট সারিতে দেখায়। খুলতে সেটিতে চাপুন। এইমাত্র চিহ্নিত করা নামাজ খোলা থাকে।',
          'সংযত মোডে নামাজের বিশ্লেষণে কত দিন গণনা হয়েছে, সপ্তাহের দিনের কার্ড ও মসজিদের ধারা আর দেখায় না।',
          'নামাজের পাতায় আগের কোনো দিন এখন আপনার রায়হানাহর দিনগুলো লোড হওয়া পর্যন্ত অপেক্ষা করে, অথবা জানায় যে ইন্টারনেট সংযোগ লাগবে। আগে সেখানে "লগ হয়নি" দেখা যেতে পারত, যা সত্য ছিল না। আজকের নামাজ সব সময় চিহ্নিত করা যায়।',
        ],
      },
    },
  },
  {
    version: '5.234.4',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Clearer when there is no connection',
        fixed: [
          'If you share your cycle status with a friend, sharing now ends when either of you removes or blocks the other. If you connect again later, it stays off until you turn it on.',
          'When your friends, Quran, fasting or Ramadan records cannot be loaded, the page now says so and offers "Try again". Before, it could show 0 or "No friends yet", which was not true.',
          'The number of fasts you owe can be changed only after it has loaded, so it is no longer replaced by 0 by mistake.',
        ],
      },
      bn: {
        title: 'সংযোগ না থাকলে এখন স্পষ্ট বার্তা',
        fixed: [
          'আপনি কোনো বন্ধুর সাথে চক্রের অবস্থা শেয়ার করলে, দুজনের যে কেউ অন্যজনকে সরালে বা ব্লক করলে এখন শেয়ার করা বন্ধ হয়ে যায়। পরে আবার বন্ধু হলেও আপনি নিজে চালু না করা পর্যন্ত এটি বন্ধ থাকবে।',
          'আপনার বন্ধু, কুরআন, রোজা বা রমজানের হিসাব লোড করা না গেলে পাতাটি এখন তা জানায় এবং "আবার চেষ্টা করুন" বোতাম দেখায়। আগে সেখানে ০ বা "এখনো কোনো বন্ধু নেই" দেখা যেতে পারত, যা সত্য ছিল না।',
          'আপনার কাযা রোজার সংখ্যা এখন লোড হওয়ার পরেই বদলানো যায়, তাই ভুল করে সেটি ০ হয়ে যাবে না।',
        ],
      },
    },
  },
  {
    version: '5.234.3',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Less is kept in your browser',
        fixed: [
          "The copy that helps the app open faster now holds only your profile, your zikr records, and today's prayers and fast. Your friends' circle, past days, statistics and streaks are no longer kept in the browser, so nobody can read them there on a shared or borrowed device. You need a connection to see them.",
          'The privacy page now names the prayer and Hijri month reminders of our phone app, and says more exactly what a friend can see.',
        ],
      },
      bn: {
        title: 'আপনার ব্রাউজারে এখন কম তথ্য থাকে',
        fixed: [
          'অ্যাপ দ্রুত খোলার জন্য রাখা কপিতে এখন থাকে শুধু আপনার প্রোফাইল, যিকিরের হিসাব, আর আজকের নামাজ ও রোজা। বন্ধুদের বৃত্ত, আগের দিনের হিসাব, পরিসংখ্যান ও ধারাবাহিকতা আর ব্রাউজারে রাখা হয় না, তাই অন্যের সাথে ভাগ করা বা ধার দেওয়া ডিভাইসে কেউ সেগুলো পড়তে পারবে না। এগুলো দেখতে ইন্টারনেট সংযোগ লাগবে।',
          'গোপনীয়তা পাতায় এখন আমাদের ফোনের অ্যাপের নামাজ ও হিজরি মাসের রিমাইন্ডারের কথা আছে, আর একজন বন্ধু কী দেখতে পারে তা আরও ঠিকভাবে বলা আছে।',
        ],
      },
    },
  },
  {
    version: '5.234.2',
    date: '2026-12-27',
    text: {
      en: {
        title: 'A Bangla tafsir first for Bangla readers',
        added: [
          "With the app in Bangla, the tafsir opens with Abu Bakr Zakaria's. If you chose another one, it stays as you chose it.",
        ],
      },
      bn: {
        title: 'বাংলা পাঠকদের জন্য প্রথমে বাংলা তাফসীর',
        added: [
          'অ্যাপ বাংলায় থাকলে তাফসীর এখন আবু বকর জাকারিয়ার তাফসীর দিয়ে খোলে। আপনি অন্য তাফসীর বেছে নিয়ে থাকলে সেটিই থাকবে।',
        ],
      },
    },
  },
  {
    version: '5.234.1',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Translations that arrive late still appear',
        fixed: [
          'When the connection or our server is slow, the Arabic opens first and the translation and transliteration are added when they arrive. Before, they could stay away until you opened the surah again.',
          'In a tafsir, headings are now bold and Arabic quotes are set from the right. The words are the same.',
        ],
      },
      bn: {
        title: 'দেরিতে এলেও অনুবাদ দেখা যাবে',
        fixed: [
          'ইন্টারনেট বা আমাদের সার্ভার ধীর হলে আগে আরবি খুলবে, আর অনুবাদ ও উচ্চারণ এলেই যোগ হবে। আগে সূরাটি আবার না খোলা পর্যন্ত সেগুলো না-ও আসতে পারত।',
          'তাফসীরে শিরোনাম এখন মোটা অক্ষরে, আর আরবি উদ্ধৃতি ডান দিক থেকে শুরু হয়। লেখা একই আছে।',
        ],
      },
    },
  },
  {
    version: '5.234.0',
    date: '2026-12-27',
    text: {
      en: {
        title: 'The pages of the muṣḥaf',
        added: [
          'The Page view can now show the pages of the muṣḥaf, line by line as in print. Open a surah, choose Page, then Muṣḥaf. Text stays as it was.',
          'The tajwid colours come from Quran Foundation. You can turn them off, and a colour key under each page says what they mean.',
          'A new guide on Bayan explains the muṣḥaf pages.',
        ],
      },
      bn: {
        title: 'মুসহাফের পৃষ্ঠা',
        added: [
          'পৃষ্ঠা ধরনে এখন মুসহাফের পৃষ্ঠা দেখা যায়, ছাপা মুসহাফের মতো লাইনে লাইনে। একটি সূরা খুলে পৃষ্ঠা, তারপর মুসহাফ বেছে নিন। লেখা আগের মতোই আছে।',
          'তাজবীদের রং কুরআন ফাউন্ডেশনের। চাইলে বন্ধ করতে পারেন, আর কোন রঙের কী অর্থ তা প্রতি পৃষ্ঠার নিচে "রঙের অর্থ" বোতামে আছে।',
          'মুসহাফের পৃষ্ঠা নিয়ে বায়ানে নতুন একটি গাইড আছে।',
        ],
      },
    },
  },
  {
    version: '5.233.0',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Four more Bangla translations of the Quran',
        added: [
          'Abu Bakr Zakaria, Taisirul Quran, Rawai Al-bayan and Mujibur Rahman are now in Quran settings, from Quran Foundation. The translation you read now stays as it is until you change it.',
          'A new guide on Bayan explains how to choose a translation.',
        ],
      },
      bn: {
        title: 'কুরআনের আরও চারটি বাংলা অনুবাদ',
        added: [
          'কুরআন সেটিংসে এখন আবু বকর জাকারিয়া, তাইসীরুল কুরআন, রাওয়াই আল-বায়ান ও মুজিবুর রহমানের অনুবাদ আছে, কুরআন ফাউন্ডেশন থেকে। আপনি না বদলানো পর্যন্ত এখনকার অনুবাদই থাকবে।',
          'অনুবাদ কীভাবে বেছে নেবেন, তা নিয়ে বায়ানে নতুন একটি গাইড আছে।',
        ],
      },
    },
  },
  {
    version: '5.232.1',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Tafsir and transliteration from our own server',
        added: [
          'Tafsir and the line in Latin letters now come from a copy on our server that is updated every day, so corrections by Quran Foundation reach you within a day. The texts are the same as before.',
        ],
      },
      bn: {
        title: 'তাফসীর ও উচ্চারণ এখন আমাদের সার্ভার থেকে',
        added: [
          'তাফসীর ও ল্যাটিন হরফের উচ্চারণ এখন আসে আমাদের সার্ভারের কপি থেকে, যা প্রতিদিন হালনাগাদ হয়। তাই কুরআন ফাউন্ডেশনের সংশোধন এক দিনের মধ্যে আপনার কাছে পৌঁছায়। লেখা আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.232.0',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Hijri dates in Bangladesh, on time',
        added: [
          "Our team now gets a reminder on the evening of the moon sighting, so that Bangladesh's Hijri date is entered sooner. Nothing changes on your screens.",
        ],
      },
      bn: {
        title: 'বাংলাদেশের হিজরি তারিখ সময়মতো',
        added: [
          'চাঁদ দেখার সন্ধ্যায় আমাদের টিম এখন একটি রিমাইন্ডার পায়, যাতে বাংলাদেশের হিজরি তারিখ আরও দ্রুত যোগ করা যায়। আপনার স্ক্রিনে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.231.1',
    date: '2026-12-27',
    text: {
      en: {
        title: 'The end of Ramadan, shown correctly',
        fixed: [
          'The day after the 29th fast was shown as Eid before the moon was announced. It now says "30 Ramaḍān or 1 Shawwāl" and asks you to follow your local announcement.',
          'On that day you can log a 30th fast on the Ramadan page. Once the announcement is in, the right date appears by itself.',
        ],
      },
      bn: {
        title: 'রমজানের শেষ দিন এখন ঠিকভাবে দেখা যায়',
        fixed: [
          'চাঁদ দেখার ঘোষণার আগেই ২৯তম রোজার পরের দিনটি ঈদ হিসেবে দেখানো হতো। এখন সেখানে "৩০ রমজান অথবা ১ শাওয়াল" লেখা থাকে এবং স্থানীয় ঘোষণা অনুসরণ করতে বলা হয়।',
          'সেদিন রমজান পাতায় ৩০তম রোজা যোগ করা যায়। ঘোষণা যোগ হলে সঠিক তারিখ নিজে থেকেই দেখা যায়।',
        ],
      },
    },
  },
  {
    version: '5.231.0',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Clearer Arabic in the Quran reader',
        added: [
          'The Quran reader has two corrected Arabic fonts, Clean and Traditional. The older Uthmani choice is gone; if you used it, you now see Traditional.',
          'The Reference map is now called Sources & checks. Its numbers show how many references match their source, and how many are still being checked.',
        ],
        fixed: [
          'An extra small mīm was drawn after some double vowel signs (tanwīn), where a printed Madinah muṣḥaf has none. The Quran text itself was right and has not changed.',
        ],
      },
      bn: {
        title: 'কুরআন রিডারে আরও পরিষ্কার আরবি',
        added: [
          'কুরআন রিডারে এখন দুটি সংশোধিত আরবি ফন্ট: পরিষ্কার ও ঐতিহ্যবাহী। আগের উসমানি ফন্টটি নেই; আপনি সেটি ব্যবহার করলে এখন ঐতিহ্যবাহী ফন্টটি দেখবেন।',
          'রেফারেন্স ম্যাপের নতুন নাম উৎস ও যাচাই। কতগুলো রেফারেন্স সূত্রের সাথে মেলে আর কতগুলোর যাচাই চলছে, সংখ্যায় দেখা যায়।',
        ],
        fixed: [
          'কিছু তানউইনের পরে একটি বাড়তি ছোট মীম আঁকা হতো, যা ছাপা মদিনা মুসহাফে সেখানে নেই। কুরআনের পাঠ ঠিকই ছিল, তা বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.230.0',
    date: '2026-12-27',
    text: {
      en: {
        title: 'Clearer Bangla text, and a choice of font',
        added: [
          'You can choose the Bangla font: Noto Sans, Tiro Bangla, Tiro Bangla with a clear bold, Anek Bangla or Google Sans. It is in Settings, under Language.',
        ],
        fixed: [
          'The Bangla ১ was drawn wrongly and looked almost like ০, so ১১ was hard to read. Bangla text now uses Noto Sans, where every number is clear.',
        ],
      },
      bn: {
        title: 'আরও পরিষ্কার বাংলা লেখা, আর ফন্ট বেছে নেওয়ার সুযোগ',
        added: [
          'এখন বাংলা ফন্ট বেছে নিতে পারবেন: Noto Sans, Tiro Bangla, স্পষ্ট বোল্ডসহ Tiro Bangla, Anek Bangla বা Google Sans। সেটিংসে ভাষা অংশে পাবেন।',
        ],
        fixed: [
          'বাংলা ১ ভুলভাবে আঁকা ছিল, দেখতে প্রায় ০-এর মতো লাগত, তাই ১১ পড়া কঠিন হতো। এখন বাংলা লেখা Noto Sans ফন্টে, যেখানে সব সংখ্যা পরিষ্কার।',
        ],
      },
    },
  },
  {
    version: '5.228.3',
    date: '2026-12-26',
    text: {
      en: {
        title: 'Getting ready for more Quran texts',
        added: [
          'Behind the scenes, our server now keeps its copy of the Quran Foundation texts up to date every day. Nothing changes in the reader yet.',
        ],
      },
      bn: {
        title: 'কুরআনের আরও লেখা যোগ করার প্রস্তুতি',
        added: [
          'আমাদের সার্ভার এখন প্রতিদিন কুরআন ফাউন্ডেশনের লেখাগুলোর নিজস্ব কপি হালনাগাদ করে। রিডারে এখনো কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.228.2',
    date: '2026-12-26',
    text: {
      en: {
        title: 'A better transliteration in the Quran reader',
        fixed: [
          'The line in Latin letters had mistakes: in about 30 āyāt, words were missing or repeated. It now comes from Quran Foundation (Quran.com), the same source as our tafsir. It is spelled differently from before.',
          'This line now needs an internet connection. It is only an aid: for the exact sounds, follow the Arabic and a reciter.',
        ],
      },
      bn: {
        title: 'কুরআন রিডারে আরও ভালো উচ্চারণ',
        fixed: [
          'ল্যাটিন হরফে লেখা উচ্চারণে ভুল ছিল: প্রায় ৩০টি আয়াতে শব্দ বাদ পড়েছিল বা দুবার এসেছিল। এখন এটি আসে কুরআন ফাউন্ডেশন (Quran.com) থেকে, যেখান থেকে আমাদের তাফসীরও আসে। এর বানান আগের চেয়ে আলাদা।',
          'এই উচ্চারণ দেখতে এখন ইন্টারনেট সংযোগ লাগে। এটি শুধু সহায়ক: সঠিক উচ্চারণের জন্য আরবি ও ক্বারীর তিলাওয়াত অনুসরণ করুন।',
        ],
      },
    },
  },
  {
    version: '5.228.1',
    date: '2026-12-26',
    text: {
      en: {
        title: 'The day-of-week chart shows its bars',
        fixed: [
          'In Salat analytics, the "By Day of Week" chart showed the percentages but no bars. The bars are back. Your numbers have not changed.',
        ],
      },
      bn: {
        title: 'সপ্তাহের দিনের চার্টে বার দেখা যায়',
        fixed: [
          'নামাজ বিশ্লেষণ পাতায় সপ্তাহের দিন অনুযায়ী চার্টে শতাংশ দেখা যেত, কিন্তু বার দেখা যেত না। এখন বার দেখা যায়। আপনার হিসাব বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.228.0',
    date: '2026-12-26',
    text: {
      en: {
        title: 'Tafsir is shown in full',
        added: [
          'Our server is getting ready to show tafsir and transliteration in the Android app we are building.',
        ],
        fixed: [
          'In the Quran reader, a long tafsir stopped partway without telling you. You now get the whole text, with clear space between paragraphs.',
        ],
      },
      bn: {
        title: 'তাফসীর এখন পুরোটা দেখা যায়',
        added: [
          'আমরা যে অ্যান্ড্রয়েড অ্যাপ তৈরি করছি, সেখানে তাফসীর ও উচ্চারণ দেখানোর জন্য আমাদের সার্ভার প্রস্তুত হচ্ছে।',
        ],
        fixed: [
          'কুরআন রিডারে লম্বা তাফসীর মাঝপথে থেমে যেত, আর তা জানানোও হতো না। এখন পুরো লেখাটি পাবেন, অনুচ্ছেদগুলোর মাঝে স্পষ্ট ফাঁকাসহ।',
        ],
      },
    },
  },
  {
    version: '5.227.1',
    date: '2026-12-26',
    text: {
      en: {
        title: 'A more exact privacy page',
        added: [
          'The Privacy page has a new part about our phone app, which we are still building: how it uses your location, the compass, reminders and recitations.',
        ],
        fixed: [
          'The Privacy page said that settings such as language and discreet mode stay only on your device. If you are signed in, most settings are saved to your account so they follow you to your other devices. The page now says so and lists them. What we save has not changed.',
          'It now also says when Google and Quran Foundation can see your IP address.',
        ],
      },
      bn: {
        title: 'আরও নির্ভুল গোপনীয়তা পাতা',
        added: [
          'গোপনীয়তা পাতায় আমাদের ফোনের অ্যাপ নিয়ে একটি নতুন অংশ যোগ হয়েছে। অ্যাপটি এখনো তৈরি হচ্ছে। এটি আপনার অবস্থান, কম্পাস, রিমাইন্ডার ও তিলাওয়াত কীভাবে ব্যবহার করে, তা সেখানে লেখা আছে।',
        ],
        fixed: [
          'গোপনীয়তা পাতায় লেখা ছিল, ভাষা ও সংযত মোডের মতো সেটিংস শুধু আপনার ডিভাইসেই থাকে। আসলে সাইন ইন করা থাকলে বেশির ভাগ সেটিংস আপনার অ্যাকাউন্টে রাখা হয়, যাতে আপনার অন্য ডিভাইসেও একই থাকে। পাতায় এখন তা তালিকাসহ লেখা আছে। আমরা যা সংরক্ষণ করি, তা বদলায়নি।',
          'Google ও কুরআন ফাউন্ডেশন কখন আপনার আইপি ঠিকানা দেখতে পায়, তা-ও এখন লেখা আছে।',
        ],
      },
    },
  },
  {
    version: '5.227.0',
    date: '2026-12-26',
    text: {
      en: {
        title: 'A quiet reminder on your birth date',
        added: [
          'If your birth date is in your Profile, Home shows one quiet card on that day. It opens a page to thank Allah, make dua for your parents and plan one good deed. It is not a celebration.',
          'It is on by default. Turn it off on the card, on the page or in Profile, under Birth Date.',
        ],
        fixed: [
          'Clear beside Birth Date in Profile now really removes the date.',
          'In some countries the age in Profile changed one day too early.',
        ],
      },
      bn: {
        title: 'জন্ম তারিখে একটি নীরব রিমাইন্ডার',
        added: [
          'প্রোফাইলে জন্ম তারিখ দেওয়া থাকলে ওই দিন হোমে একটি নীরব কার্ড দেখা যাবে। কার্ডটি খুললে একটি পাতা পাবেন: আল্লাহর শুকরিয়া, মা-বাবার জন্য দুআ, আর একটি ভালো কাজের নিয়ত। এটি কোনো উদযাপন নয়।',
          'এটি শুরু থেকেই চালু থাকে। কার্ডে, পাতায় বা প্রোফাইলে জন্ম তারিখের নিচে বন্ধ করতে পারবেন।',
        ],
        fixed: [
          'প্রোফাইলে জন্ম তারিখের পাশের "মুছুন" এখন তারিখটি সত্যিই মুছে দেয়।',
          'কিছু দেশে প্রোফাইলে বয়স এক দিন আগেই বদলে যেত।',
        ],
      },
    },
  },
  {
    version: '5.226.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'Getting ready for recitation in the Android app',
        added: [
          'Our server is getting ready to play recitations from Quran Foundation in the Android app we are building. Listening on the website works as before.',
        ],
      },
      bn: {
        title: 'অ্যান্ড্রয়েড অ্যাপে তিলাওয়াতের প্রস্তুতি',
        added: [
          'আমরা যে অ্যান্ড্রয়েড অ্যাপ তৈরি করছি, সেখানে Quran Foundation-এর তিলাওয়াত শোনানোর জন্য আমাদের সার্ভার প্রস্তুত হচ্ছে। ওয়েবসাইটে তিলাওয়াত শোনা আগের মতোই চলবে।',
        ],
      },
    },
  },
  {
    version: '5.225.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'More care with the emails we send you',
        added: [
          'Our team now checks an update email twice before it goes to everyone, so you do not get a test by mistake.',
        ],
        fixed: [
          'When we write to thank a donor, their email address no longer appears in our server records of visited addresses.',
        ],
      },
      bn: {
        title: 'আপনাকে পাঠানো ইমেইলে আরও যত্ন',
        added: [
          'সবার কাছে কোনো ইমেইল পাঠানোর আগে আমাদের দল এখন দুবার যাচাই করে, যাতে ভুল করে কোনো পরীক্ষামূলক ইমেইল আপনার কাছে না যায়।',
        ],
        fixed: [
          'দাতাকে ধন্যবাদ জানিয়ে লেখার সময় তাঁর ইমেইল ঠিকানা আর আমাদের সার্ভারের ঠিকানা দেখার রেকর্ডে থাকে না।',
        ],
      },
    },
  },
  {
    version: '5.224.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'Save up to 500 āyāt and 500 duas',
        added: [
          'You can now save up to 500 āyāt and 500 duas from the Quran, instead of 100. If a list is full, we tell you. Before, saving one more āyah quietly removed your oldest one.',
          'Our server is ready for the Android app we are building: an āyah or dua you save there, or a hifz review you do, while offline can be sent later and still count on the right day.',
        ],
      },
      bn: {
        title: '৫০০টি আয়াত ও ৫০০টি দুআ সংরক্ষণ করুন',
        added: [
          'এখন আপনি কুরআনের ৫০০টি আয়াত ও ৫০০টি দুআ সংরক্ষণ করতে পারবেন, আগে ছিল ১০০টি। তালিকা পূর্ণ হলে আমরা আপনাকে জানাব। আগে আরেকটি আয়াত সংরক্ষণ করলে সবচেয়ে পুরোনোটি নীরবে মুছে যেত।',
          'আমরা যে অ্যান্ড্রয়েড অ্যাপ তৈরি করছি, আমাদের সার্ভার এখন তার জন্য প্রস্তুত: ইন্টারনেট ছাড়া সেখানে সংরক্ষণ করা আয়াত বা দুআ এবং হিফজের পুনরাবৃত্তি পরে পাঠানো যাবে, আর হিসাব হবে সঠিক দিনেই।',
        ],
      },
    },
  },
  {
    version: '5.223.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'Better training for the people who help you',
        added: [
          'Those who check donations and answer your messages can now practise with made-up data first. Nothing changes for you in the app.',
        ],
      },
      bn: {
        title: 'যাঁরা আপনাকে সাহায্য করেন, তাঁদের জন্য আরও ভালো প্রশিক্ষণ',
        added: [
          'যাঁরা দান যাচাই করেন ও আপনার বার্তার উত্তর দেন, তাঁরা এখন আগে কাল্পনিক তথ্য দিয়ে অনুশীলন করতে পারেন। অ্যাপে আপনার জন্য কিছুই বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.222.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'More care before we email you',
        added: [
          'An update email to our users now goes out only after a final check by the person responsible.',
        ],
      },
      bn: {
        title: 'আপনাকে ইমেইল পাঠানোর আগে আরও যত্ন',
        added: [
          'ব্যবহারকারীদের কাছে আপডেট ইমেইল এখন দায়িত্বপ্রাপ্ত ব্যক্তির শেষ যাচাইয়ের পরেই পাঠানো হয়।',
        ],
      },
    },
  },
  {
    version: '5.221.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'Announcements in your language, for your country',
        added: [
          'An announcement at the top of the app can now be in Bangla too, and can have a link to read more.',
          'An announcement can be for one country only. Your device decides if it is for you; your country is not sent to us.',
        ],
      },
      bn: {
        title: 'আপনার ভাষায়, আপনার দেশের জন্য ঘোষণা',
        added: [
          'অ্যাপের উপরের ঘোষণা এখন বাংলাতেও দেখা যাবে, আর বিস্তারিত পড়ার লিংকও থাকতে পারে।',
          'কোনো ঘোষণা শুধু একটি দেশের জন্যও হতে পারে। সেটি আপনার জন্য কি না, তা আপনার ডিভাইসই ঠিক করে; আপনার দেশের নাম আমাদের কাছে পাঠানো হয় না।',
        ],
      },
    },
  },
  {
    version: '5.220.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'Getting ready for the Android app',
        added: [
          'We are building a Bustandeen app for Android. Our server can now tell that app when it needs an update. Nothing changes for you on the website.',
        ],
      },
      bn: {
        title: 'অ্যান্ড্রয়েড অ্যাপের প্রস্তুতি',
        added: [
          'আমরা অ্যান্ড্রয়েডের জন্য Bustandeen অ্যাপ তৈরি করছি। অ্যাপটি কখন আপডেট করা দরকার, আমাদের সার্ভার এখন তা জানাতে পারে। ওয়েবসাইটে আপনার জন্য কিছুই বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.219.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'Donations are easier for us to check',
        added: [
          'Our team can now compare the donations that are waiting with the bKash or Nagad statement in one step. A person still confirms every donation.',
          'When you write to us, we find your earlier messages and requests faster.',
        ],
      },
      bn: {
        title: 'দান যাচাই করা এখন আমাদের জন্য আরও সহজ',
        added: [
          'আমাদের দল এখন অপেক্ষায় থাকা দানগুলো বিকাশ বা নগদের স্টেটমেন্টের সঙ্গে একবারেই মিলিয়ে দেখতে পারে। প্রতিটি দান এখনও একজন মানুষই নিশ্চিত করেন।',
          'আপনি আমাদের লিখলে আপনার আগের বার্তা ও অনুরোধ আমরা এখন আরও দ্রুত খুঁজে পাই।',
        ],
      },
    },
  },
  {
    version: '5.218.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'Safer accounts for the team that helps you',
        added: [
          'The people who answer your messages and check donations now choose their own password from the start, and can sign out of every device at once.',
        ],
      },
      bn: {
        title: 'যাঁরা আপনাকে সাহায্য করেন, তাঁদের অ্যাকাউন্ট এখন আরও নিরাপদ',
        added: [
          'যাঁরা আপনার বার্তার উত্তর দেন ও দান যাচাই করেন, তাঁরা এখন শুরু থেকেই নিজের পাসওয়ার্ড নিজে ঠিক করেন, আর একবারেই সব ডিভাইস থেকে সাইন আউট করতে পারেন।',
        ],
      },
    },
  },
  {
    version: '5.217.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'Your donation or message waits less',
        added: [
          'Our team now gets a reminder every morning when a donation, a zikr request or a message is waiting.',
          "We are also reminded to enter Bangladesh's moon-sighting announcement, so the Hijri date in the app follows it sooner.",
        ],
      },
      bn: {
        title: 'আপনার দান বা বার্তার জন্য অপেক্ষা এখন কম',
        added: [
          'কোনো দান, জিকিরের অনুরোধ বা বার্তা অপেক্ষায় থাকলে আমাদের দল এখন প্রতিদিন সকালে তা মনে করিয়ে দেওয়া ইমেইল পায়।',
          'বাংলাদেশের চাঁদ দেখার ঘোষণা যোগ করার কথাও আমাদের মনে করিয়ে দেওয়া হয়, তাই অ্যাপের হিজরি তারিখ আরও দ্রুত ঘোষণা অনুযায়ী ঠিক হয়।',
        ],
      },
    },
  },
  {
    version: '5.216.0',
    date: '2026-12-25',
    text: {
      en: {
        title: 'Clearer answers when you write to us',
        added: [
          'When you write to us, our team now sees what we already answered, so you do not have to explain it twice.',
          'The backup of your data now also has our answers to your messages.',
          'Announcements at the top of the page are easier to read, and we can correct a mistake in one right away.',
        ],
      },
      bn: {
        title: 'আমাদের লিখলে উত্তর এখন আরও গোছানো',
        added: [
          'আপনি আমাদের লিখলে আমাদের দল এখন আগের উত্তরগুলোও দেখতে পায়, তাই একই কথা দুবার বুঝিয়ে বলতে হয় না।',
          'আপনার তথ্যের ব্যাকআপে এখন আপনার বার্তার জবাবে আমাদের উত্তরও থাকে।',
          'পেজের উপরের ঘোষণা এখন পড়তে আরও সহজ, আর তাতে কোনো ভুল থাকলে আমরা সঙ্গে সঙ্গে ঠিক করতে পারি।',
        ],
      },
    },
  },
  {
    version: '5.215.0',
    date: '2026-12-24',
    text: {
      en: {
        title: 'We find your account faster when you ask for help',
        added: [
          'Our team can find an account by first name, last name or country, and sees which emails you were already sent, so you do not get the same one twice.',
        ],
      },
      bn: {
        title: 'সাহায্য চাইলে আমরা এখন আপনার অ্যাকাউন্ট আরও দ্রুত খুঁজে পাই',
        added: [
          'আমাদের দল এখন নামের প্রথম বা শেষ অংশ কিংবা দেশ দিয়ে অ্যাকাউন্ট খুঁজতে পারে। আপনাকে আগে কোন ইমেইল পাঠানো হয়েছে তাও দেখা যায়, যাতে একই ইমেইল দুবার না যায়।',
        ],
      },
    },
  },
  {
    version: '5.214.0',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Nafl in Ramadan, from Maghrib to Maghrib',
        added: [
          'The Ramadan page now counts your nafl prayers by the Islamic day, from one Maghrib to the next. Nafl on the first night of Ramadan counts, and nafl after the last Maghrib of the month does not.',
          'Because of this, the nafl card on the Ramadan page starts fresh at Maghrib. What you marked earlier is still on the Salat page.',
        ],
        fixed: [
          'Nafl marked offline before and after Maghrib is now all kept when you are back online.',
        ],
      },
      bn: {
        title: 'রমজানের নফল, মাগরিব থেকে মাগরিব',
        added: [
          'রমজানের পাতায় নফল নামাজ এখন ইসলামি দিন অনুযায়ী গোনা হয়, এক মাগরিব থেকে পরের মাগরিব পর্যন্ত। রমজানের প্রথম রাতের নফল গোনা হয়, আর মাসের শেষ মাগরিবের পরের নফল গোনা হয় না।',
          'তাই রমজানের পাতায় নফলের কার্ড মাগরিবে নতুন করে শুরু হয়। আগে যা চিহ্নিত করেছেন, তা নামাজের পাতায় থেকে যায়।',
        ],
        fixed: ['অফলাইনে মাগরিবের আগে ও পরে চিহ্নিত করা নফল এখন অনলাইনে ফিরলে সবই থাকে।'],
      },
    },
  },
  {
    version: '5.213.0',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Your messages and requests are easier for us to see',
        added: [
          'Our team now sees every open message, zikr request and donation in one list, the one that has waited longest first.',
        ],
      },
      bn: {
        title: 'আপনার বার্তা ও অনুরোধ এখন আমাদের চোখে সহজে পড়ে',
        added: [
          'আমাদের দল এখন সব নতুন বার্তা, যিকিরের অনুরোধ ও সদাকা একটি তালিকায় দেখে। যেটি সবচেয়ে বেশি দিন অপেক্ষায় আছে, সেটি সবার আগে।',
        ],
      },
    },
  },
  {
    version: '5.212.2',
    date: '2026-12-24',
    text: {
      en: {
        title: 'A fast on an announced Eid is not counted',
        fixed: [
          'If your country announces Eid for a day you had already logged a fast on, that fast is no longer counted in your totals, make-up fasts or vows. It stays in your history until you remove it.',
        ],
      },
      bn: {
        title: 'ঘোষিত ঈদের দিনের রোজা আর গণনায় আসে না',
        fixed: [
          'রোজা লগ করার পর আপনার দেশে সেদিন ঈদ ঘোষণা হলে, সেই রোজা আর মোট সংখ্যা, কাজা বা মানতের হিসাবে ধরা হয় না। আপনি না মোছা পর্যন্ত সেটি ইতিহাসে থেকে যায়।',
        ],
      },
    },
  },
  {
    version: '5.212.1',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Fasting and calendar fixes',
        fixed: [
          'Today\'s intended fast is counted after Maghrib only once your latest record has loaded, so a fast you broke or removed on another device stays that way. Without a connection, tap "I completed it!".',
          'If Eid is announced after you logged a fast for that day, you can now remove it on the Fasting page.',
          'The Islamic calendar says "Expected" for the 30th of a month until the next month is announced.',
        ],
      },
      bn: {
        title: 'রোজা ও ক্যালেন্ডারের কিছু সংশোধন',
        fixed: [
          'আজকের নিয়ত করা রোজা এখন মাগরিবের পর আপনার সর্বশেষ তথ্য আসার পরই সম্পন্ন হিসেবে গণনা হয়। তাই অন্য ডিভাইসে ভাঙা বা মুছে ফেলা রোজা তেমনই থাকে। ইন্টারনেট না থাকলে নিজে সম্পন্ন হিসেবে চিহ্নিত করুন।',
          'কোনো দিনের রোজা লগ করার পর সেদিন ঈদ ঘোষণা হলে, এখন রোজার পাতা থেকেই সেটি মুছে ফেলা যায়।',
          'পরের মাসের ঘোষণা না আসা পর্যন্ত ইসলামি ক্যালেন্ডারে মাসের ৩০ তারিখের পাশে "সম্ভাব্য" লেখা থাকে।',
        ],
      },
    },
  },
  {
    version: '5.212.0',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Easier tools for the team that answers you',
        added: [
          'When someone on our team is writing you a reply and their session ends, the reply is no longer lost. They sign in again and carry on.',
        ],
        fixed: [
          'Our team now sees a clear question before anything is deleted or published, so mistakes are less likely.',
        ],
      },
      bn: {
        title: 'যাঁরা আপনাকে উত্তর দেন, তাঁদের কাজ আরও সহজ',
        added: [
          'আমাদের দলের কেউ আপনাকে উত্তর লেখার সময় তাঁর সেশন শেষ হয়ে গেলে লেখাটি আর হারায় না। আবার সাইন ইন করে সেখান থেকেই লিখতে পারেন।',
        ],
        fixed: [
          'কিছু মুছে ফেলা বা প্রকাশ করার আগে আমাদের দল এখন একটি পরিষ্কার প্রশ্ন দেখে, তাই ভুলের সম্ভাবনা কম।',
        ],
      },
    },
  },
  {
    version: '5.211.0',
    date: '2026-12-24',
    text: {
      en: {
        title: 'You choose whether we send you news',
        added: [
          'Update emails now end with a link to stop them. One tap on the page it opens is enough, without signing in.',
          'Settings has a new Emails part with a switch for update emails. Receipts, replies and sign-in emails always reach you.',
          'A guide to the emails we send: Emails from Bustandeen.',
        ],
      },
      bn: {
        title: 'আমাদের খবর পাবেন কি না, আপনিই ঠিক করুন',
        added: [
          'খবরাখবরের ইমেইলের শেষে এখন তা বন্ধ করার লিঙ্ক থাকে। যে পাতা খোলে সেখানে একবার চাপলেই হয়, সাইন ইন করতে হয় না।',
          'সেটিংসে নতুন ইমেইল অংশে খবরাখবরের ইমেইলের একটি সুইচ আছে। রসিদ, উত্তর ও সাইন-ইনের ইমেইল সব সময়ই পাবেন।',
          'আমাদের পাঠানো ইমেইল নিয়ে একটি গাইড: Bustandeen-এর ইমেইল।',
        ],
      },
    },
  },
  {
    version: '5.210.8',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Better care of your details behind the scenes',
        added: [
          "When someone on our team opens a person's account details, that is now recorded, so it is always clear who looked and when.",
        ],
        fixed: [
          'Our own records no longer keep the full email address of a donor we write to.',
          'Screen readers now say what an "are you sure?" question is about.',
        ],
      },
      bn: {
        title: 'আড়ালে আপনার তথ্যের আরও যত্ন',
        added: [
          'আমাদের দলের কেউ কারও অ্যাকাউন্টের তথ্য খুললে এখন তা লিখে রাখা হয়, তাই কে কখন দেখেছেন তা সব সময় পরিষ্কার থাকে।',
        ],
        fixed: [
          'আমরা যে দাতাকে ইমেইল লিখি, তাঁর পুরো ইমেইল ঠিকানা আর আমাদের নিজস্ব রেকর্ডে রাখা হয় না।',
          '"আপনি কি নিশ্চিত?" ধরনের প্রশ্ন কী নিয়ে, স্ক্রিন রিডার এখন তা বলে দেয়।',
        ],
      },
    },
  },
  {
    version: '5.210.7',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Clearer credit for checked references',
        added: [
          'When our team marks a reference as checked, it now always carries the name of the person or scholar who checked it.',
        ],
        fixed: [
          'Our team now sees every message you send, with the longest waiting first.',
          'A new notice at the top of the site can no longer remove the old one if it fails to save.',
        ],
      },
      bn: {
        title: 'যাচাই করা রেফারেন্সে যাচাইকারীর নাম আরও স্পষ্ট',
        added: [
          'আমাদের দল কোনো রেফারেন্স যাচাই করা হয়েছে বলে চিহ্নিত করলে এখন সব সময় যিনি যাচাই করেছেন, তাঁর বা সেই আলেমের নাম থাকে।',
        ],
        fixed: [
          'আপনাদের পাঠানো প্রতিটি বার্তা এখন আমাদের দল দেখতে পায়, যেটি সবচেয়ে বেশি সময় অপেক্ষায় আছে সেটি আগে।',
          'সাইটের ওপরের নতুন কোনো ঘোষণা সংরক্ষণ না হলে আগেরটি আর মুছে যায় না।',
        ],
      },
    },
  },
  {
    version: '5.210.6',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Home reminds you not to fast a Friday by itself',
        fixed: [
          'When Home suggests a Friday for your next sunnah fast, it now shows the same note as the Fasting page: join it with Thursday or Saturday.',
        ],
      },
      bn: {
        title: 'শুধু শুক্রবার রোজা রাখার বিষয়ে হোমে এখন মনে করিয়ে দেওয়া হয়',
        fixed: [
          'পরবর্তী সুন্নাহ রোজা হিসেবে হোম শুক্রবার দেখালে এখন রোজার পাতার মতোই লেখা থাকে: এর সাথে বৃহস্পতি বা শনিবার যোগ করুন।',
        ],
      },
    },
  },
  {
    version: '5.210.4',
    date: '2026-12-24',
    text: {
      en: {
        title: 'The calendar says "expected" until a month is announced',
        fixed: [
          'At the top of the Islamic calendar, a month that has not been announced in your country yet now says "Expected". Before, it said "Announced" too early. The dates are the same.',
        ],
      },
      bn: {
        title: 'ঘোষণার আগে ক্যালেন্ডারে এখন "সম্ভাব্য" লেখা থাকে',
        fixed: [
          'আপনার দেশে যে মাসের ঘোষণা এখনো আসেনি, ইসলামি ক্যালেন্ডারের উপরে সেটির পাশে এখন "সম্ভাব্য" লেখা থাকে। আগে সেখানেও "ঘোষিত" লেখা থাকত। তারিখ আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.210.3',
    date: '2026-12-24',
    text: {
      en: {
        title: 'The calendar joins the shared rules',
        added: [
          "The Islamic calendar's months, the Bengali date and the days marked on it now sit in the shared home for the website and the coming phone app, so both will show the same. Everything on the calendar is the same as before.",
        ],
      },
      bn: {
        title: 'ক্যালেন্ডারের নিয়ম এক জায়গায়',
        added: [
          'ইসলামি ক্যালেন্ডারের মাস, বাংলা তারিখ আর ক্যালেন্ডারে চিহ্নিত দিনগুলোর নিয়ম এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় রাখা হয়েছে, তাই দুটোতেই একই দেখাবে। ক্যালেন্ডারে সবকিছু আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.210.2',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Behind the scenes: our team sees problems sooner',
        fixed: [
          'When something did not load or save in the tools our team uses, they were often not told. Now they see it at once, so your messages and requests are less likely to be missed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: সমস্যা এখন আরও আগে চোখে পড়ে',
        fixed: [
          'আমাদের দলের কাজের পাতায় কিছু লোড বা সংরক্ষণ না হলে আগে অনেক সময় তা বোঝা যেত না। এখন সঙ্গে সঙ্গে জানা যায়, তাই আপনার বার্তা বা অনুরোধ চোখ এড়িয়ে যাওয়ার আশঙ্কা কম।',
        ],
      },
    },
  },
  {
    version: '5.210.1',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Behind the scenes: more reliable emails from our team',
        fixed: [
          'When an email from our team could not be sent, we were not always told. Now we see it at once and can send it again. An update email that stops halfway can also be finished.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: আমাদের দলের ইমেইল আরও নির্ভরযোগ্য',
        fixed: [
          'আমাদের দলের কোনো ইমেইল পাঠানো না গেলে আগে তা সবসময় জানা যেত না। এখন সঙ্গে সঙ্গে জানা যায় এবং আবার পাঠানো যায়। আপডেটের ইমেইল মাঝপথে থেমে গেলে বাকিদেরও পাঠানো যায়।',
        ],
      },
    },
  },
  {
    version: '5.210.0',
    date: '2026-12-24',
    text: {
      en: {
        title: 'My sadaqah, and a better receipt',
        added: [
          'If you are signed in, you can choose to keep a donation in your own sadaqah history: see where it stands, download its receipt again, or remove it. It is off unless you tick the box.',
          'The sadaqah receipt now carries the Bustandeen logo.',
        ],
        fixed: [
          'The donate form tells you which detail needs fixing, and accepts a bKash number with +880 or spaces.',
          'Just after midnight, the donate form no longer starts with the date of the day before.',
          'The sadaqah cards on Home now say only what their sources say. On the odd nights of late Ramadan, the card no longer says that tonight is Laylat al-Qadr, but to seek it.',
          'The Day of Arafah page now gives its virtue from Sahih Muslim, instead of calling it the best day of the year.',
        ],
        removed: ['The "Show my name publicly" box. Donor names were never shown anywhere.'],
      },
      bn: {
        title: 'আমার সদকা, আর আরও ভালো রসিদ',
        added: [
          'সাইন ইন করা থাকলে চাইলে দানটি নিজের সদকার তালিকায় রাখতে পারেন: কী অবস্থায় আছে দেখা, রসিদ আবার ডাউনলোড করা, বা সরিয়ে দেওয়া যায়। টিক না দিলে এটি বন্ধ থাকে।',
          'সদকার রসিদে এখন Bustandeen-এর লোগো আছে।',
        ],
        fixed: [
          'কোন তথ্যটি ঠিক করতে হবে, দানের ফর্ম এখন তা বলে দেয়। বিকাশ নম্বরে +880 বা ফাঁকা জায়গা থাকলেও চলে।',
          'মধ্যরাতের ঠিক পরে দানের ফর্মে আর আগের দিনের তারিখ বসানো থাকে না।',
          'হোমের সদকার কার্ডগুলো এখন শুধু সূত্রে যা আছে তাই বলে। রমজানের শেষ দশকের বেজোড় রাতে কার্ডটি আর বলে না যে আজই লাইলাতুল কদর, বরং তা তালাশ করতে বলে।',
          'আরাফাহর দিনের পাতায় এখন "বছরের সর্বশ্রেষ্ঠ দিন" না বলে সহীহ মুসলিমে বর্ণিত ফযীলতটি দেওয়া আছে।',
        ],
        removed: ['"আমার নাম প্রকাশ্যে দেখান" ঘরটি। দাতাদের নাম কখনোই কোথাও দেখানো হতো না।'],
      },
    },
  },
  {
    version: '5.209.2',
    date: '2026-12-24',
    text: {
      en: {
        title: 'Behind the scenes: a steadier team sign-in',
        fixed: [
          'Signing in to the tools our team uses to answer your messages and requests is now more reliable. Nothing changes for you in the app, and your data is not affected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: দলের সাইন ইন আরও নির্ভরযোগ্য',
        fixed: [
          'আপনার বার্তা ও অনুরোধের উত্তর দিতে আমাদের দল যে টুল ব্যবহার করে, তাতে সাইন ইন করা এখন আরও নির্ভরযোগ্য। অ্যাপে আপনার জন্য কিছুই বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.209.1',
    date: '2026-12-23',
    text: {
      en: {
        title: 'Intended fasts on Rayhanah days',
        fixed: [
          'If you intended a fast and your days began, that fast is no longer counted as completed on its own. If a fast on the first or last day did stand, you can mark it completed yourself.',
        ],
      },
      bn: {
        title: 'রায়হানাহর দিনে নিয়ত করা রোজা',
        fixed: [
          'রোজার নিয়ত করার পর আপনার দিনগুলো শুরু হলে সেই রোজা আর নিজে থেকে সম্পন্ন হিসেবে গণনা হয় না। প্রথম বা শেষ দিনের রোজাটি হয়ে থাকলে আপনি নিজেই সেটি সম্পন্ন হিসেবে চিহ্নিত করতে পারবেন।',
        ],
      },
    },
  },
  {
    version: '5.209.0',
    date: '2026-12-23',
    text: {
      en: {
        title: 'Move the Hijri date by up to two days',
        added: [
          'You can now set the Hijri date up to two days before or after the Umm al-Qura calendar, in Settings, in the calendar and in the Hijri date converter. Before, it was one day. Automatic still follows the moon sighting announced in your country, and your own choice always comes first.',
        ],
      },
      bn: {
        title: 'হিজরি তারিখ দুই দিন পর্যন্ত সমন্বয় করুন',
        added: [
          'এখন সেটিংস, ক্যালেন্ডার ও হিজরি তারিখ রূপান্তরের পাতায় হিজরি তারিখ উম্মুল কুরা ক্যালেন্ডারের দুই দিন আগে বা পরে পর্যন্ত ঠিক করা যায়। আগে এক দিন পর্যন্ত করা যেত। স্বয়ংক্রিয় থাকলে আগের মতোই আপনার দেশের চাঁদ দেখার ঘোষণা অনুসরণ করে, আর আপনার নিজের বাছাই সবসময় অগ্রাধিকার পায়।',
        ],
      },
    },
  },
  {
    version: '5.208.3',
    date: '2026-12-23',
    text: {
      en: {
        title: 'One day until Ramadan',
        fixed: [
          'On the last day before Ramadan, the countdown and the make-up fast reminders now say "1 day" instead of "1 days".',
        ],
      },
      bn: {
        title: 'রমজানের আগের দিনের লেখা',
        fixed: [
          'রমজানের আগের দিন ইংরেজি পাতায় দিনের সংখ্যাটি এখন ঠিকভাবে লেখা হয়। বাংলা রিমাইন্ডারে রমজান বানানও এক করা হয়েছে।',
        ],
      },
    },
  },
  {
    version: '5.208.2',
    date: '2026-12-15',
    text: {
      en: {
        title: 'No fast on a day it is not allowed',
        fixed: [
          'A fast can no longer be saved for Eid al-Fiṭr, Eid al-Aḍḥā or the three days after it, even from an old page or an offline save. If your country has not yet announced the moon, the day is not blocked, so a 30th fast of Ramaḍān is never refused. The References page now says where Bustandeen blocks these days.',
        ],
      },
      bn: {
        title: 'যে দিনে রোজা রাখা নিষিদ্ধ, সেদিন রোজা নয়',
        fixed: [
          'ঈদুল ফিতর, ঈদুল আযহা ও তার পরের তিন দিনের জন্য এখন আর রোজা সংরক্ষণ করা যাবে না, পুরনো পাতা বা অফলাইন থেকেও না। আপনার দেশ এখনও চাঁদ দেখার ঘোষণা না দিলে দিনটি আটকানো হয় না, তাই রমজানের ৩০তম রোজা কখনও বাদ পড়বে না। রেফারেন্স পাতায় এখন লেখা আছে বুস্তানদীন কোথায় এই দিনগুলো আটকায়।',
        ],
      },
    },
  },
  {
    version: '5.208.1',
    date: '2026-12-15',
    text: {
      en: {
        title: 'The fasting rules join the shared rules',
        added: [
          'Which days are forbidden, recommended or disliked to fast, and when Ramadan begins and ends, now sit in the shared home for the website and the coming phone app, so both will show the same. Everything on the Fasting and Ramadan pages is the same as before.',
        ],
      },
      bn: {
        title: 'রোজার নিয়ম এক জায়গায়',
        added: [
          'কোন দিন রোজা রাখা নিষিদ্ধ, উত্তম বা অপছন্দনীয়, আর রমজান কবে শুরু ও শেষ হয়, এই নিয়মগুলো এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় রাখা হয়েছে, তাই দুটোতেই একই দেখাবে। রোজা ও রমজানের পাতায় সবকিছু আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.208.0',
    date: '2026-12-15',
    text: {
      en: {
        title: 'Three ways to read the Quran, and your own notes',
        added: [
          'The Quran reader now has three views, with three icons at the top. One āyah: one at a time, as before. List: scroll through a surah, one āyah per row with its pronunciation and meaning. Page: only the Arabic, flowing on from surah to surah.',
          'Your place, today’s count and the reading timer are the same in all three. While scrolling, an āyah counts once you have had time to read it.',
          'Write your own note on any āyah: a reflection, a story, something you are grateful for. Your notes are in the Saved tab, between Ayat and Duas. They are encrypted and only you can see them.',
          'Choose the speed of the recitation in Quran settings, from 0.5x to 1.5x.',
          'The pronunciation in Latin letters now shows by default. You can turn it off in Quran settings.',
        ],
        fixed: ['Sharing an āyah from fullscreen now opens the share window in front.'],
      },
      bn: {
        title: 'কুরআন পড়ার তিনটি ধরন, আর আপনার নিজের নোট',
        added: [
          'কুরআন রিডারে এখন তিনভাবে পড়া যায়, উপরে তিনটি আইকন আছে। এক আয়াত: আগের মতো একবারে একটি। তালিকা: স্ক্রল করে একটি সূরা পড়ুন, প্রতি সারিতে একটি আয়াত, উচ্চারণ ও অর্থসহ। পৃষ্ঠা: শুধু আরবি, এক সূরার পর আরেক সূরা একটানা।',
          'আপনার থামার জায়গা, আজকের হিসাব ও পড়ার সময় তিনটিতেই এক। স্ক্রল করার সময় আয়াতটি পড়ার মতো সময় পেলে তবেই সেটি গোনা হয়।',
          'যেকোনো আয়াতে নিজের নোট লিখুন: কোনো ভাবনা, কোনো ঘটনা, কোনো কৃতজ্ঞতা। নোটগুলো সংরক্ষিত ট্যাবে আয়াত ও দু’আর মাঝে থাকে। এগুলো এনক্রিপ্ট করা থাকে, শুধু আপনিই দেখতে পান।',
          'কুরআন সেটিংসে তিলাওয়াতের গতি বেছে নিন, ০.৫ থেকে ১.৫ গুণ।',
          'ল্যাটিন হরফে উচ্চারণ এখন শুরু থেকেই দেখা যায়। কুরআন সেটিংসে বন্ধ করতে পারেন।',
        ],
        fixed: ['ফুলস্ক্রিন থেকে আয়াত শেয়ার করলে শেয়ারের জানালা এখন সামনে খোলে।'],
      },
    },
  },
  {
    version: '5.207.0',
    date: '2026-12-14',
    text: {
      en: {
        title: 'Auto-mark prayers, for those who pray all five',
        added: [
          'New in Salat Tracker settings: Auto-mark prayers. Each prayer is marked Done when its time ends, and Isha at Fajr, so you no longer tap five times a day. It is off until you turn it on, and starts with your next prayer.',
          'Optional extras: your usual place, Tasbīḥ and Ayatul Kursi. Tasbīḥ and Ayatul Kursi are added to your zikr counter, and taken back if you change the prayer to Miss.',
          'Every 3, 5, 7 or your own number of days, the app asks if you prayed them all. You can correct any prayer to Kaza or Miss. Until you answer, new prayers wait and nothing is counted as missed.',
          'Your own marks are always kept, and prayers marked for you say so.',
        ],
      },
      bn: {
        title: 'যারা পাঁচ ওয়াক্তই পড়েন, তাদের নামাজ নিজে থেকে চিহ্নিত হবে',
        added: [
          'নামাজ ট্র্যাকার সেটিংসে নতুন: "নামাজ নিজে থেকে চিহ্নিত করা"। প্রতিটি নামাজের সময় শেষ হলে সেটি সম্পন্ন হিসেবে চিহ্নিত হয়, আর এশা চিহ্নিত হয় ফজরে, তাই দিনে পাঁচবার চাপ দিতে হয় না। আপনি চালু না করা পর্যন্ত এটি বন্ধ থাকে, আর শুরু হয় আপনার পরের নামাজ থেকে।',
          'চাইলে আরও যোগ করতে পারেন: আপনার নামাজের স্থান, তাসবীহ ও আয়াতুল কুরসি। তাসবীহ ও আয়াতুল কুরসি আপনার যিকির কাউন্টারে যোগ হয়, আর নামাজটি ছুটে গেছে করলে আবার বাদ যায়।',
          'প্রতি ৩, ৫, ৭ বা আপনার পছন্দমতো দিন পরপর অ্যাপ জিজ্ঞেস করে, সব নামাজ পড়েছেন কি না। যেকোনো নামাজ কাযা বা ছুটে গেছে করে দিতে পারেন। উত্তর না দেওয়া পর্যন্ত নতুন নামাজ অপেক্ষায় থাকে, কিছুই ছুটে যাওয়া হিসেবে গোনা হয় না।',
          'আপনার নিজের দেওয়া চিহ্ন সবসময় থাকে, আর নিজে থেকে চিহ্নিত নামাজে তা লেখা থাকে।',
        ],
      },
    },
  },
  {
    version: '5.206.0',
    date: '2026-12-14',
    text: {
      en: {
        title: 'Rayhanah days no longer break a streak',
        added: [
          'Your excused days now keep a streak alive. They add nothing to it and take nothing from it, for salat, tahajjud, Monday and Thursday fasts, Quran and hifz.',
          'Forgot to log the end of a period? You can now choose one of the last three days or any other date.',
          'New: a PDF report of your cycles, for a doctor or for yourself. Choose how many cycles and what it includes, see a preview, then download it. It is made on your device and not sent anywhere.',
          'In the prayer calendar, Rayhanah days now look like full days, so you can show or share it. If you want to see them as flowers, turn that on in Rayhanah settings.',
          'Discreet mode now reveals nothing outside the Rayhanah page: Home has no row for it, and excused prayers look like prayers that are done. Nothing is recorded as prayed.',
        ],
        fixed: [
          'After a period ended, its days looked empty on the Salat page and in the prayer calendar. They no longer do.',
          'Changing the end date of a period now asks before or after which prayer it stopped. Before, the whole last day was excused, even the prayers you owed.',
          'Excused days are no longer offered as kaza. Nothing is owed for them.',
          'The CSV export of your history now has all of it. Before, older periods and notes could be missing.',
          'Rayhanah settings are larger and easier to read.',
          'On the first day of a period you can still log the prayers that were due before it began.',
          'The current salat streak now shows its full length for everyone, whichever period you choose in the analytics.',
        ],
      },
      bn: {
        title: 'রায়হানাহর দিনগুলোতে আর ধারাবাহিকতা ভাঙে না',
        added: [
          'অব্যাহতির দিনগুলোতে এখন আপনার ধারাবাহিকতা বজায় থাকে। এতে কিছু যোগও হয় না, কমেও না। নামাজ, তাহাজ্জুদ, সোম ও বৃহস্পতিবারের রোজা, কুরআন ও হিফজ, সবখানেই একই নিয়ম।',
          'রায়হানাহর দিন শেষ হওয়ার কথা লিখতে ভুলে গেছেন? এখন শেষ তিন দিনের একটি বা অন্য যেকোনো তারিখ বেছে নিতে পারবেন।',
          'নতুন: আপনার চক্রের একটি PDF রিপোর্ট, ডাক্তারকে দেখানোর জন্য বা নিজের জন্য। কতগুলো চক্র ও কী কী থাকবে তা বেছে নিন, প্রিভিউ দেখুন, তারপর ডাউনলোড করুন। এটি আপনার ডিভাইসেই তৈরি হয়, কোথাও পাঠানো হয় না।',
          'নামাজের ক্যালেন্ডারে রায়হানাহর দিনগুলো এখন পূর্ণ দিনের মতো দেখায়, তাই ক্যালেন্ডারটি অন্যকে দেখাতে বা শেয়ার করতে পারেন। দিনগুলো ফুল হিসেবে দেখতে চাইলে রায়হানাহ সেটিংস থেকে চালু করুন।',
          'সংযত মোডে এখন রায়হানাহর পাতার বাইরে কিছুই প্রকাশ পায় না: হোমে এর কোনো সারি থাকে না, আর অব্যাহতির নামাজগুলো আদায় করা নামাজের মতোই দেখায়। কিছুই আদায় হিসেবে সংরক্ষণ হয় না।',
        ],
        fixed: [
          'রায়হানাহর দিন শেষ হলে নামাজের পাতায় ও নামাজের ক্যালেন্ডারে সেই দিনগুলো খালি দেখাত। এখন আর তা হয় না।',
          'শেষের তারিখ বদলালে এখন জিজ্ঞেস করা হয়, কোন নামাজের আগে বা পরে শেষ হয়েছে। আগে শেষ দিনের পুরোটাই অব্যাহতি ধরা হতো, এমনকি যে নামাজগুলো আপনার ওপর ফরজ ছিল সেগুলোও।',
          'অব্যাহতির দিনগুলো আর কাযা হিসেবে দেখানো হয় না। সেগুলোর জন্য কিছুই বাকি থাকে না।',
          'আপনার ইতিহাসের CSV ফাইলে এখন সব তথ্য থাকে। আগে পুরোনো মাসিক ও নোট বাদ পড়তে পারত।',
          'রায়হানাহ সেটিংস এখন আরও বড় ও সহজে পড়ার মতো।',
          'প্রথম দিনে, শুরু হওয়ার আগে যে নামাজ ফরজ হয়েছিল, তা এখনো লগ করা যায়।',
          'বিশ্লেষণে যে সময়ই বেছে নিন, চলতি নামাজের ধারাবাহিকতা এখন সবার জন্য পুরোটাই দেখায়।',
        ],
      },
    },
  },
  {
    version: '5.205.0',
    date: '2026-12-14',
    text: {
      en: {
        title: 'Quran tracking that counts what you really read',
        added: [
          'Your khatam, your other reading and your listening now each have their own numbers. Your daily goal is still one goal for all of them.',
          'The session history shows which surahs and āyāt you read or heard, how long you read, how long you spent in tafsir, and which tafsir you opened.',
          'In Quran settings you can choose to keep only the time and the number of āyāt, or clear the details of past sessions. This history is never shown to friends.',
        ],
        fixed: [
          'Going back a few āyāt and forward again no longer fills your goal, even if you leave the page and continue later. Reading a surah again from the start does count again, as many times as you read it.',
          'Listening time is now right when the screen is off, and the player shows all your listening for the day, not only the current surah.',
          'A page left open no longer counts as reading time.',
          'Some words in the Bangla translations showed broken letters and numbers. We checked every āyah and repaired them.',
        ],
      },
      bn: {
        title: 'কুরআনের হিসাব: সত্যিই যতটুকু পড়েছেন',
        added: [
          'আপনার খতম, অন্য পড়া ও শোনার এখন আলাদা আলাদা হিসাব আছে। দৈনিক লক্ষ্য আগের মতোই সবগুলোর জন্য একটি।',
          'সেশন ইতিহাসে দেখা যায় কোন সূরা ও আয়াত পড়েছেন বা শুনেছেন, কতক্ষণ পড়েছেন, তাফসীরে কত সময় দিয়েছেন এবং কোন তাফসীর খুলেছেন।',
          'কুরআন সেটিংসে গিয়ে শুধু সময় ও আয়াতের সংখ্যা রাখতে পারেন, বা আগের সেশনের বিস্তারিত মুছতে পারেন। এই ইতিহাস বন্ধুদের কখনো দেখানো হয় না।',
        ],
        fixed: [
          'কয়েক আয়াত পিছিয়ে আবার সামনে গেলে আর লক্ষ্য পূরণ হয়ে যায় না। পাতা ছেড়ে গিয়ে পরে চালিয়ে গেলেও না। তবে কোনো সূরা শুরু থেকে আবার পড়লে তা আবার গণনা হয়, যতবার পড়বেন ততবার।',
          'স্ক্রিন বন্ধ থাকলেও এখন শোনার সময় ঠিক থাকে, আর প্লেয়ারে শুধু চলতি সূরা নয়, সারা দিনের শোনার সময় দেখা যায়।',
          'পাতা খোলা রেখে দিলে তা আর পড়ার সময় হিসেবে ধরা হয় না।',
          'বাংলা অনুবাদের কিছু শব্দে ভাঙা অক্ষর ও সংখ্যা দেখা যেত। প্রতিটি আয়াত দেখে সেগুলো ঠিক করা হয়েছে।',
        ],
      },
    },
  },
  {
    version: '5.204.1',
    date: '2026-12-14',
    text: {
      en: {
        title: 'Deleting your account: the emails you sent us',
        added: [
          'The Delete account and Privacy pages now say what happens to emails you sent us: they stay in our mailbox only as long as we need them, and we delete them if you ask.',
        ],
      },
      bn: {
        title: 'অ্যাকাউন্ট মোছা: আমাদের পাঠানো আপনার ইমেইল',
        added: [
          'অ্যাকাউন্ট মোছার পাতা ও গোপনীয়তা পাতা এখন জানায় আমাদের পাঠানো আপনার ইমেইলের কী হয়: যতদিন দরকার শুধু ততদিন তা আমাদের মেইলবক্সে থাকে, আর আপনি চাইলে আমরা তা মুছে দিই।',
        ],
      },
    },
  },
  {
    version: '5.204.0',
    date: '2026-12-14',
    text: {
      en: {
        title: 'How to delete your account, on one page',
        added: [
          'A new page, bustandeen.com/delete-account, says how to delete your account, what is deleted and what stays. It opens without signing in, and you can reach it from the Privacy page.',
        ],
        fixed: [
          'The Privacy and Terms pages now name the right place to delete your account: the bottom of Settings, not your Profile page.',
        ],
      },
      bn: {
        title: 'অ্যাকাউন্ট মোছার নিয়ম, এক পাতায়',
        added: [
          'নতুন পাতা bustandeen.com/delete-account জানায় কীভাবে আপনার অ্যাকাউন্ট মুছবেন, কী মুছে যায় আর কী থেকে যায়। এটি সাইন ইন ছাড়াই খোলে, আর গোপনীয়তা পাতা থেকেও যাওয়া যায়।',
        ],
        fixed: [
          'গোপনীয়তা ও শর্তাবলি পাতায় এখন অ্যাকাউন্ট মোছার সঠিক জায়গা লেখা আছে: সেটিংসের একেবারে নিচে, প্রোফাইল পাতায় নয়।',
        ],
      },
    },
  },
  {
    version: '5.203.1',
    date: '2026-12-07',
    text: {
      en: {
        title: 'Kaza counting off: unmarked prayers stay neutral',
        fixed: [
          'With "Count kaza debt" turned off, a prayer you did not mark on an earlier day now shows as "Not logged" instead of in red like a missed prayer. Nothing is decided for you until you mark it.',
        ],
      },
      bn: {
        title: 'কাযা গণনা বন্ধ: চিহ্নিত না করা নামাজ নিরপেক্ষ থাকে',
        fixed: [
          '"কাযা ঋণ গণনা করুন" বন্ধ থাকলে আগের দিনের যে নামাজ চিহ্নিত করেননি, তা এখন ছুটে যাওয়া নামাজের মতো লাল না দেখিয়ে "লগ হয়নি" দেখায়। আপনি চিহ্নিত না করা পর্যন্ত আপনার হয়ে কিছু ঠিক করা হয় না।',
        ],
      },
    },
  },
  {
    version: '5.203.0',
    date: '2026-12-06',
    text: {
      en: {
        title: 'Count kaza debt: your choice',
        added: [
          'A new switch, "Count kaza debt", in the Kaza Debt card on the Salat page. On (as before): a prayer not logged by the end of its day is counted as owed. Off: nothing is counted for you, and a prayer you do not log stays open until you mark it. New accounts choose during setup.',
          'A prayer the app counted by itself now says "Not logged, counted as owed". One tap on Done, Kaza or Miss makes it your own.',
          'Turning it off keeps what was already counted. Turning it on again counts from that day, never the days before.',
        ],
      },
      bn: {
        title: 'কাযা ঋণ গণনা: আপনার পছন্দ',
        added: [
          'নামাজ পাতার কাযা ঋণ কার্ডে নতুন সুইচ "কাযা ঋণ গণনা করুন"। চালু থাকলে (আগের মতো): দিন শেষ হওয়া পর্যন্ত কোনো নামাজ লগ না হলে সেটি বাকি হিসেবে গণনা হয়। বন্ধ থাকলে: নিজে থেকে কিছু গণনা হয় না, আর যে নামাজ লগ করেননি, আপনি চিহ্নিত না করা পর্যন্ত তা খোলা থাকে। নতুন অ্যাকাউন্ট শুরুতেই এটি বেছে নেয়।',
          'অ্যাপ নিজে থেকে যে নামাজ গণনা করেছে, তাতে এখন লেখা থাকে "লগ হয়নি, বাকি হিসেবে গণনা হয়েছে"। সম্পন্ন, কাযা বা ছুটে গেছে-তে এক চাপেই তা আপনার নিজের চিহ্ন হয়ে যায়।',
          'বন্ধ করলে আগে গণনা হওয়াগুলো থেকে যায়। আবার চালু করলে সেদিন থেকে গণনা শুরু হয়, আগের দিনগুলো নয়।',
        ],
      },
    },
  },
  {
    version: '5.202.3',
    date: '2026-12-05',
    text: {
      en: {
        title: "Your country's moon-sighting dates, on every device",
        fixed: [
          'With the Hijri date on Automatic, your profile country picks whose moon-sighting announcements apply. The United Kingdom, Bosnia and Herzegovina, Palestine and Turkey are now always matched to the right country, and the coming phone app will match every country in the list the same way.',
        ],
      },
      bn: {
        title: 'প্রতিটি ডিভাইসে আপনার দেশের চাঁদ দেখার তারিখ',
        fixed: [
          'হিজরি তারিখ স্বয়ংক্রিয় থাকলে আপনার প্রোফাইলের দেশ ঠিক করে কোন দেশের চাঁদ দেখার ঘোষণা মানা হবে। যুক্তরাজ্য, বসনিয়া ও হার্জেগোভিনা, ফিলিস্তিন ও তুরস্ক এখন সবসময় সঠিক দেশের সাথে মিলবে, আর আসন্ন মোবাইল অ্যাপও তালিকার প্রতিটি দেশ একইভাবে মেলাবে।',
        ],
      },
    },
  },
  {
    version: '5.202.2',
    date: '2026-12-05',
    text: {
      en: {
        title: 'The Hijri date joins the shared rules',
        added: [
          "The Hijri date rule (your own -1/+1 day, then your country's moon-sighting announcements, then Umm al-Qura) now sits in the shared home for the website and the coming phone app, so both will show the same date. Your Hijri date is the same as before.",
        ],
      },
      bn: {
        title: 'হিজরি তারিখের হিসাব এক জায়গায়',
        added: [
          'হিজরি তারিখের নিয়ম (আপনার নিজের -১/+১ দিন, তারপর আপনার দেশের চাঁদ দেখার ঘোষণা, তারপর উম্মুল কুরা) এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় রাখা হয়েছে, তাই দুটোতেই একই তারিখ দেখাবে। আপনার হিজরি তারিখ আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.202.1',
    date: '2026-12-04',
    text: {
      en: {
        title: 'The night now ends at the real next Fajr',
        fixed: [
          "The end of the best time for Isha (the middle of the night), the Tahajjud time and the countdown to Fajr now use the real times of yesterday and tomorrow for your place, not today's times moved by a day. Most days this changes them by a minute or less; far north around the equinox by a few minutes.",
          'The home page and the Prayer Times page now always show the same Tahajjud time and the same middle of the night. Before Fajr they could differ by up to a minute, and by a few minutes far north. The rule is unchanged: the night is from Isha to Fajr.',
        ],
      },
      bn: {
        title: 'রাত এখন আসল পরের ফজরে শেষ হয়',
        fixed: [
          'এশার উত্তম সময়ের শেষ (মধ্যরাত), তাহাজ্জুদের সময় ও ফজরের কাউন্টডাউন এখন আপনার জায়গার গতকাল ও আগামীকালের আসল সময় থেকে হিসাব হয়, আজকের সময় এক দিন সরিয়ে নয়। বেশিরভাগ দিনে পার্থক্য এক মিনিট বা তার কম; অনেক উত্তরের দেশে বিষুবের কাছাকাছি কয়েক মিনিট।',
          'হোম পাতা ও নামাজের সময় পাতা এখন সবসময় একই তাহাজ্জুদের সময় ও একই মধ্যরাত দেখায়। আগে ফজরের আগে এক মিনিট পর্যন্ত, আর অনেক উত্তরের দেশে কয়েক মিনিট পার্থক্য হতে পারত। নিয়ম বদলায়নি: রাত এশা থেকে ফজর পর্যন্ত।',
        ],
      },
    },
  },
  {
    version: '5.202.0',
    date: '2026-12-04',
    text: {
      en: {
        title: 'Listen and stay on an āyah in the Quran reader',
        added: [
          'A new Quran setting, "Move to the next āyah", under Auto-play āyāt. Turn it off to stay on an āyah after its recitation and read its meaning or tafsir. The next āyah plays by itself when you open it.',
          'The keyboard shortcuts of the reader are now listed at the bottom of Quran settings.',
        ],
      },
      bn: {
        title: 'কুরআন রিডারে শুনুন, আর আয়াতেই থাকুন',
        added: [
          'কুরআন সেটিংসে "আয়াত স্বয়ংক্রিয়ভাবে চালান"-এর নিচে নতুন সেটিং "পরের আয়াতে নিজে যান"। বন্ধ রাখলে তিলাওয়াত শেষে আয়াতেই থাকবে, যাতে অর্থ বা তাফসীর পড়তে পারেন। পরের আয়াত খুললে সেটি নিজে থেকে বাজবে।',
          'রিডারের কিবোর্ড শর্টকাট এখন কুরআন সেটিংসের নিচে দেখা যায়।',
        ],
      },
    },
  },
  {
    version: '5.201.0',
    date: '2026-12-04',
    text: {
      en: {
        title:
          'Quran settings in the reader, āyah auto-play, and Listen remembers where you stopped',
        added: [
          'A settings button in the Quran reader. Change your translation, transliteration or reciter without leaving the surah.',
          'Auto-play āyāt: turn it on in Quran settings and the reader moves to the next āyah and recites it, until you pause.',
          'Single-āyah recitation in the reader is now Yasser Al-Dossari by default, like Listen. You can pick a different reciter for the reader and for Listen.',
          'Listen remembers where you stopped in each surah. When you come back, continue from there or start over, even if your connection dropped.',
        ],
        removed: ['The "reading as a guest" line in the reader. You can read without signing in.'],
      },
      bn: {
        title: 'রিডারে কুরআন সেটিংস, আয়াত অটো-প্লে, আর শোনায় থামার জায়গা মনে থাকে',
        added: [
          'কুরআন রিডারে সেটিংস বোতাম। সূরা না ছেড়েই অনুবাদ, প্রতিবর্ণীকরণ বা ক্বারী বদলান।',
          'আয়াত অটো-প্লে: কুরআন সেটিংসে চালু করলে রিডার নিজেই পরের আয়াতে যায় ও তিলাওয়াত করে, যতক্ষণ না আপনি থামান।',
          'রিডারে এক আয়াতের তিলাওয়াত এখন শোনার মতোই শুরুতে ইয়াসির আদ-দাওসারির। রিডার ও শোনার জন্য আলাদা ক্বারী বেছে নিতে পারেন।',
          'শোনার সময় প্রতিটি সূরায় কোথায় থেমেছিলেন তা মনে থাকে। ফিরে এলে সেখান থেকে চালিয়ে যান বা শুরু থেকে শুনুন, ইন্টারনেট চলে গেলেও।',
        ],
        removed: ['রিডারে "অতিথি হিসেবে পড়ছেন" লাইনটি। সাইন ইন না করেই পড়তে পারেন।'],
      },
    },
  },
  {
    version: '5.200.3',
    date: '2026-12-04',
    text: {
      en: {
        title: 'The Prayer Times timeline joins the shared rules',
        added: [
          'The times on the Prayer Times page timeline (Ishraq and Duha, the forbidden times, Awwabin, the end of Isha and Tahajjud) are now worked out in the shared home for the website and the coming phone app, so both will show the same times. The page looks and works exactly as before.',
        ],
      },
      bn: {
        title: 'নামাজের সময় পাতার টাইমলাইন এখন একই নিয়মে',
        added: [
          'নামাজের সময় পাতার টাইমলাইনের সময়গুলো (ইশরাক ও দুহা, নিষিদ্ধ সময়, আওয়াবিন, এশার শেষ সময় ও তাহাজ্জুদ) এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় হিসাব হয়, তাই দুটোতেই একই সময় দেখাবে। পাতাটি দেখতে ও কাজে আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.200.2',
    date: '2026-12-04',
    text: {
      en: {
        title: 'The privacy page explains location in the phone app',
        added: [
          'The privacy page now says that in the Bustandeen app for Android and iPhone, "Use my location" asks for your approximate location once, only when you tap it, and never in the background. Your location is still never sent to Bustandeen.',
        ],
      },
      bn: {
        title: 'মোবাইল অ্যাপে অবস্থান নিয়ে গোপনীয়তা পাতায় ব্যাখ্যা',
        added: [
          'গোপনীয়তা পাতায় এখন লেখা আছে, অ্যান্ড্রয়েড ও আইফোনের বুস্তানদীন অ্যাপে "আমার অবস্থান ব্যবহার করুন" শুধু আপনি চাপলে একবার আপনার আনুমানিক অবস্থান চায়, কখনো ব্যাকগ্রাউন্ডে নয়। আপনার অবস্থান আগের মতোই কখনো বুস্তানদীনে পাঠানো হয় না।',
        ],
      },
    },
  },
  {
    version: '5.200.1',
    date: '2026-12-03',
    text: {
      en: {
        title: 'How each day is counted joins the shared rules',
        added: [
          'When a prayer day, a fast, a night and your counting day begin is now worked out in the shared home for the website and the coming phone app, so both will agree on the day. Your days are the same as before.',
        ],
      },
      bn: {
        title: 'দিন গণনার নিয়ম এক জায়গায়',
        added: [
          'নামাজের দিন, রোজা, রাত এবং আপনার গণনার দিন কখন শুরু হয়, তা এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় হিসাব হয়, তাই দুটোতেই দিন একই থাকবে। আপনার দিন আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.200.0',
    date: '2026-12-02',
    text: {
      en: {
        title: 'Every hadith checked again, and you can help',
        added: [
          'The reference page has a new section, Help us check the references. Pick any Quran verse or hadith, open its source, and tell us what you found, on GitHub or through the feedback form. If you agree, your name is shown on the reference once your check is accepted.',
        ],
        fixed: [
          'We looked up every hadith from the six books again through sunnah.com’s own data. A few lines now use the hadith’s exact wording, a few links point to the right narration, and some grades now name both scholars who graded them.',
          'The Arabic of several duʿās on the duʿā pages now matches the narration they cite, word for word.',
          'What still needs a source or a scholar is marked on the reference page with a note, so nothing is hidden.',
        ],
      },
      bn: {
        title: 'প্রতিটি হাদিস আবার যাচাই, আর আপনিও সাহায্য করতে পারেন',
        added: [
          'রেফারেন্স পৃষ্ঠায় নতুন অংশ: রেফারেন্স যাচাইয়ে আমাদের সাহায্য করুন। যেকোনো আয়াত বা হাদিস বেছে নিন, মূল সূত্র খুলুন, আর যা পেলেন GitHub-এ বা মতামত ফর্মে জানান। আপনি রাজি থাকলে যাচাই গৃহীত হওয়ার পর রেফারেন্সে আপনার নাম দেখানো হবে।',
        ],
        fixed: [
          'ছয়টি হাদিস গ্রন্থের প্রতিটি হাদিস sunnah.com-এর নিজস্ব তথ্য দিয়ে আবার খোঁজা হয়েছে। কয়েকটি লাইনে এখন হাদিসের হুবহু শব্দ, কয়েকটি লিংক সঠিক বর্ণনায় যায়, আর কিছু হাদিসে দুইজন মান নির্ধারণকারীর নামই দেখানো হয়।',
          'দোয়ার পৃষ্ঠাগুলোতে কয়েকটি দোয়ার আরবি এখন উল্লিখিত বর্ণনার সাথে হুবহু মেলে।',
          'যেগুলোর জন্য এখনো সূত্র বা আলেমের মত দরকার, সেগুলো রেফারেন্স পৃষ্ঠায় নোটসহ চিহ্নিত আছে, কিছুই লুকানো নয়।',
        ],
      },
    },
  },
  {
    version: '5.199.7',
    date: '2026-12-02',
    text: {
      en: {
        title: 'Prayer times join the shared rules',
        added: [
          'The prayer time calculation now sits in the shared home for the website and the coming phone app, so both will show the same minute. Your prayer times are the same as before.',
        ],
      },
      bn: {
        title: 'নামাজের সময়ের হিসাব এক জায়গায়',
        added: [
          'নামাজের সময়ের হিসাব এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় রাখা হয়েছে, তাই দুটোতেই একই সময় দেখাবে। আপনার নামাজের সময় আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.199.6',
    date: '2026-12-02',
    text: {
      en: {
        title: 'Prayer method settings join the shared rules',
        added: [
          'Your calculation method and ʿAṣr school setting now sit in the shared home for the website and the coming phone app. Your choice and your prayer times are the same as before.',
        ],
      },
      bn: {
        title: 'নামাজের সময় হিসাবের সেটিং এক জায়গায়',
        added: [
          'আপনার হিসাবের পদ্ধতি ও আসরের মাযহাবের সেটিং এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় রাখা হয়েছে। আপনার বেছে নেওয়া সেটিং ও নামাজের সময় আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.199.5',
    date: '2026-12-02',
    text: {
      en: {
        title: 'Your place’s clock joins the shared rules',
        added: [
          'How the site works out the day and time zone of your saved place now sits in the shared home for the website and the coming phone app. Your days and prayer times are the same as before.',
        ],
      },
      bn: {
        title: 'আপনার স্থানের সময় এক জায়গায়',
        added: [
          'আপনার সংরক্ষিত স্থানের দিন ও সময় অঞ্চল যেভাবে হিসাব হয়, তা এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় রাখা হয়েছে। আপনার দিন ও নামাজের সময় আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.199.4',
    date: '2026-12-02',
    text: {
      en: {
        title: 'Country settings join the shared rules',
        added: [
          'Each country’s prayer-time method now sits in the shared home for the website and the coming phone app. Your prayer times are the same as before.',
        ],
      },
      bn: {
        title: 'দেশভিত্তিক হিসাব এক জায়গায়',
        added: [
          'প্রতিটি দেশের নামাজের সময় হিসাবের পদ্ধতি এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় রাখা হয়েছে। আপনার নামাজের সময় আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.199.3',
    date: '2026-12-02',
    text: {
      en: {
        title: 'Security update',
        fixed: [
          'A library the website is built with has been updated to a safer version. Nothing changes for you in this update.',
        ],
      },
      bn: {
        title: 'নিরাপত্তা আপডেট',
        fixed: [
          'ওয়েবসাইটে ব্যবহৃত একটি লাইব্রেরি আরও নিরাপদ সংস্করণে হালনাগাদ করা হয়েছে। এই আপডেটে আপনার জন্য কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.199.2',
    date: '2026-12-02',
    text: {
      en: {
        title: 'Qibla joins the shared rules',
        added: [
          'The Qibla calculation now sits in the shared home for the website and the coming phone app. The direction shown is the same as before.',
        ],
      },
      bn: {
        title: 'কিবলার হিসাব এক জায়গায়',
        added: [
          'কিবলার দিকের হিসাব এখন ওয়েবসাইট ও আসন্ন মোবাইল অ্যাপের জন্য একই জায়গায় রাখা হয়েছে। দেখানো দিক আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.199.1',
    date: '2026-12-01',
    text: {
      en: {
        title: 'Groundwork for the app',
        added: [
          'We are preparing one shared home for the prayer-time and day rules, so the website and the coming phone app always agree. Nothing changes for you in this update.',
        ],
      },
      bn: {
        title: 'অ্যাপের জন্য প্রস্তুতি',
        added: [
          'নামাজের সময় ও দিনের নিয়মগুলো এক জায়গায় রাখার কাজ শুরু হয়েছে, যাতে ওয়েবসাইট আর আসন্ন মোবাইল অ্যাপ সবসময় একই হিসাব দেয়। এই আপডেটে আপনার জন্য কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.199.0',
    date: '2026-12-01',
    text: {
      en: {
        title: 'Nudges now reach you while the app is open',
        added: [
          'When a friend nudges you while you are using the app, you now see a small note with View, and the Home Friends card shows how many friends remembered you.',
          'In Friends, a friend who nudged you shows a Remembered you button. Tap it to see who, how many times and their note, then choose Done or Nudge back.',
          "If you open the app and a nudge was waiting, you still get the opening window, once. Closing it never loses the nudge: it stays on the friend's card until you open it.",
        ],
        fixed: [
          'A nudge sent while a friend already had the app open used to show only after they reopened it. The app now checks about once a minute and when you return to the tab.',
        ],
      },
      bn: {
        title: 'অ্যাপ খোলা থাকলেও এখন মনে করানো পৌঁছায়',
        added: [
          'অ্যাপ ব্যবহারের সময় কোনো বন্ধু মনে করালে এখন ছোট একটি নোট ও দেখুন বোতাম দেখা যায়, আর হোমের বন্ধু কার্ডে দেখায় কতজন আপনাকে মনে করেছেন।',
          'বন্ধু পাতায় যিনি আপনাকে মনে করিয়েছেন, তাঁর পাশে আপনাকে মনে করেছেন বোতাম থাকে। চাপলে দেখবেন কে, কতবার ও তাঁর বার্তা, তারপর ঠিক আছে বা আবার মনে করান বেছে নিতে পারবেন।',
          'অ্যাপ খুলে যদি কোনো মনে করানো অপেক্ষায় থাকে, তবুও একবার শুরুর জানালা পাবেন। জানালা বন্ধ করলে মনে করানো হারায় না: বন্ধুর কার্ডে থাকে, আপনি খোলা পর্যন্ত।',
        ],
        fixed: [
          'বন্ধুর অ্যাপ আগে থেকেই খোলা থাকলে পাঠানো মনে করানো আগে দেখা যেত শুধু অ্যাপ আবার খুললে। এখন অ্যাপ প্রায় প্রতি মিনিটে এবং ট্যাবে ফিরলে দেখে নেয়।',
        ],
      },
    },
  },
  {
    version: '5.198.1',
    date: '2026-12-01',
    text: {
      en: {
        title: 'Nudging, tidied up',
        fixed: [
          'The nudge window now closes once your nudge is sent.',
          'After you nudge a friend, their Nudge button rests with a small countdown, and comes back when you can nudge them again.',
        ],
      },
      bn: {
        title: 'মনে করানো, আরও গোছানো',
        fixed: [
          'মনে করানো পাঠানো হয়ে গেলে এখন পাতাটি বন্ধ হয়ে যায়।',
          'কোনো বন্ধুকে মনে করানোর পর তাঁর বোতামটি ছোট একটি কাউন্টডাউনসহ বিশ্রামে থাকে, আর আবার পাঠানোর সময় হলে ফিরে আসে।',
        ],
      },
    },
  },
  {
    version: '5.198.0',
    date: '2026-11-30',
    text: {
      en: {
        title: 'More nudges, and a history of the ones you sent',
        added: [
          'You can now nudge a friend up to seven times a day, for example once for each prayer, with a short wait of a few minutes between nudges. The Nudge sheet shows how long until the next one and how many are left today.',
          'The nudge history now has two tabs, Received and Sent, so you can also see the nudges you sent.',
          'Settings now has a Nudge history row in the delete area, which clears everything you received and sent in one go. The nudge history links straight to it.',
        ],
        fixed: ['Deleting a single nudge from your history now asks you to confirm first.'],
      },
      bn: {
        title: 'আরও মনে করানো, আর পাঠানোগুলোর ইতিহাস',
        added: [
          'এখন একজন বন্ধুকে দিনে সর্বোচ্চ সাতবার মনে করিয়ে দিতে পারবেন, যেমন প্রতি নামাজে একবার, তবে দুটির মাঝে কয়েক মিনিটের বিরতি থাকবে। মনে করানোর পাতায় দেখা যায় পরেরটি পাঠাতে কত সময় বাকি আর আজ আর কয়টি বাকি।',
          'মনে করানোর ইতিহাসে এখন দুটি ট্যাব, পাওয়া ও পাঠানো, তাই আপনার পাঠানোগুলোও দেখতে পারবেন।',
          'সেটিংসের মোছার অংশে এখন মনে করানোর ইতিহাস নামে একটি সারি আছে, যা আপনার পাওয়া ও পাঠানো সবকিছু একসঙ্গে মুছে দেয়। মনে করানোর ইতিহাস থেকে সরাসরি সেখানে যাওয়া যায়।',
        ],
        fixed: ['ইতিহাস থেকে একটি মনে করানো মোছার আগে এখন নিশ্চিত করতে বলা হয়।'],
      },
    },
  },
  {
    version: '5.197.1',
    date: '2026-11-30',
    text: {
      en: {
        title: "Laylat al-Bara'ah on its own day",
        fixed: [
          "The calendar marks Laylat al-Bara'ah once, on 15 Sha'ban. Its night begins at Maghrib the evening before.",
        ],
        removed: ['A reference on its page whose link did not support it.'],
      },
      bn: {
        title: 'শবে বরাত ঠিক দিনে',
        fixed: [
          'ক্যালেন্ডারে শবে বরাত এখন একবারই দেখায়, ১৫ শাবানে। রাতটি শুরু হয় আগের সন্ধ্যার মাগরিবে।',
        ],
        removed: ['এর পাতার একটি রেফারেন্স, যার লিংকে কথাটির সমর্থন ছিল না।'],
      },
    },
  },
  {
    version: '5.197.0',
    date: '2026-11-30',
    text: {
      en: {
        title: 'Your first day',
        fixed: [
          'For someone new, the first day is counted from the next prayer. Earlier prayers of that day stay open and can still be marked.',
        ],
      },
      bn: {
        title: 'আপনার প্রথম দিন',
        fixed: [
          'নতুন কেউ এলে প্রথম দিনটি পরের নামাজ থেকে গণনা হয়। সেদিনের আগের নামাজগুলো খোলা থাকে, চাইলে চিহ্নিত করা যায়।',
        ],
      },
    },
  },
  {
    version: '5.196.4',
    date: '2026-11-30',
    text: {
      en: {
        title: 'A fair start',
        fixed: [
          'Someone new to the app no longer gets missed prayers from the day before they joined.',
        ],
      },
      bn: {
        title: 'ন্যায্য শুরু',
        fixed: ['অ্যাপে নতুন কেউ এলে যোগ দেওয়ার আগের দিনের নামাজ আর ছুটে যাওয়া হিসেবে যোগ হয় না।'],
      },
    },
  },
  {
    version: '5.196.3',
    date: '2026-11-29',
    text: {
      en: {
        title: 'The edges of the day',
        fixed: [
          'An app left open over Fajr, midnight or Maghrib now moves on to the right day by itself.',
          'In the far north, Home shows Maghrib until Isha really begins, also after midnight.',
          'The Friday hour follows the time at your saved place.',
          'Your kaza list shows every missed prayer, also one missed again after you made it up. Your totals are the same.',
          'Zikr session history shows the same day as your counts.',
        ],
      },
      bn: {
        title: 'দিনের শুরু ও শেষ',
        fixed: [
          'ফজর, মধ্যরাত বা মাগরিব পার হয়ে অ্যাপ খোলা থাকলে এখন নিজে থেকেই সঠিক দিনে চলে যায়।',
          'সুদূর উত্তরে ইশা সত্যিই শুরু না হওয়া পর্যন্ত হোমে মাগরিব দেখায়, মধ্যরাতের পরেও।',
          'জুমুআর দিনের বিশেষ সময়টি আপনার সংরক্ষিত অবস্থানের সময় অনুসরণ করে।',
          'কাযার তালিকায় প্রতিটি ছুটে যাওয়া নামাজ দেখা যায়, আদায় করার পর আবার ছুটলেও। মোট সংখ্যা একই আছে।',
          'যিকিরের সেশন তালিকা এখন আপনার গণনার একই দিন দেখায়।',
        ],
      },
    },
  },
  {
    version: '5.196.2',
    date: '2026-11-29',
    text: {
      en: {
        title: 'Noor and your averages on the right day',
        fixed: [
          'The Fasting & Worship card compares finished days only, so the day still open no longer lowers your averages.',
          'Noor no longer falls at midnight or Maghrib: it follows the prayer day, until Fajr.',
          'A fresh start begins on the right day for prayers and for fasts.',
        ],
      },
      bn: {
        title: 'নূর ও আপনার গড় সঠিক দিনে',
        fixed: [
          'রোজা ও ইবাদত কার্ড এখন শুধু শেষ হওয়া দিনগুলো তুলনা করে, তাই চলমান দিন আর গড় কমিয়ে দেয় না।',
          'মধ্যরাতে বা মাগরিবে নূর আর কমে যায় না: এটি ফজর পর্যন্ত নামাজের দিন অনুসরণ করে।',
          'নতুন শুরু এখন নামাজ ও রোজা দুটোর জন্যই সঠিক দিন থেকে হয়।',
        ],
      },
    },
  },
  {
    version: '5.196.1',
    date: '2026-11-29',
    text: {
      en: {
        title: 'Offline days keep their date',
        fixed: [
          'Zikr counted while you are offline for several days is saved under the day you counted it, for up to 14 days.',
          'A prayer marked offline keeps the time you marked it, and editing it later does not change that time.',
          'In the Salat Journey, the last day before a fresh start is counted correctly.',
        ],
      },
      bn: {
        title: 'অফলাইনের দিনগুলো নিজের তারিখেই থাকে',
        fixed: [
          'কয়েক দিন অফলাইনে থেকে গোনা যিকির এখন যে দিন গোনা হয়েছে সেই দিনেই সংরক্ষিত হয়, ১৪ দিন পর্যন্ত।',
          'অফলাইনে চিহ্নিত নামাজ চিহ্নিত করার সময়টিই রাখে, পরে সম্পাদনা করলেও তা বদলায় না।',
          'নামাজের যাত্রায় নতুন শুরুর আগের শেষ দিনটি এখন ঠিকভাবে গোনা হয়।',
        ],
      },
    },
  },
  {
    version: '5.196.0',
    date: '2026-11-29',
    text: {
      en: {
        title: 'The Hijri day, put right',
        fixed: [
          "If you use the Hijri day, each prayer now stays on its own date, and Friday's Dhuhr is Jumu'ah again.",
          'From Maghrib the Hijri day carries the coming date, the same as the Hijri date.',
          'If you already used it, the app may ask you once to check the prayers of two dates. Nothing on them was counted as missed.',
        ],
      },
      bn: {
        title: 'হিজরি দিন ঠিক করা হলো',
        fixed: [
          'হিজরি দিন ব্যবহার করলে এখন প্রতিটি নামাজ তার নিজের তারিখে থাকে, আর শুক্রবারের যোহর আবার জুমুআ।',
          'মাগরিব থেকে হিজরি দিন আসন্ন তারিখ বহন করে, হিজরি তারিখের মতোই।',
          'আগে থেকে ব্যবহার করে থাকলে অ্যাপ একবার দুটি তারিখের নামাজ দেখে নিতে বলতে পারে। সেগুলোর কিছুই ছুটে যাওয়া হিসেবে গোনা হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.195.0',
    date: '2026-11-29',
    text: {
      en: {
        title: 'Tahajjud, night by night',
        added: [
          'From Isha until Fajr a Tonight card lets you mark tahajjud for the coming date, beside your open Isha. One night counts once, whether you prayed before or after midnight.',
          'Where a date depends on your place, the app now asks for it. You can skip it and keep tracking.',
        ],
      },
      bn: {
        title: 'রাত ধরে তাহাজ্জুদ',
        added: [
          'ইশা থেকে ফজর পর্যন্ত আজ রাতের কার্ডে আসন্ন তারিখের তাহাজ্জুদ চিহ্নিত করা যায়, খোলা ইশার পাশেই। মধ্যরাতের আগে বা পরে, এক রাত একবারই গোনা হয়।',
          'যেখানে তারিখ আপনার অবস্থানের উপর নির্ভর করে, অ্যাপ এখন তা জানতে চায়। এড়িয়ে গিয়েও হিসাব রাখা যায়।',
        ],
      },
    },
  },
  {
    version: '5.194.6',
    date: '2026-11-29',
    text: {
      en: {
        title: 'Tarawih belongs to its night',
        fixed: [
          'Marking Tarawih no longer adds a fast or changes one. It only marks the night.',
          'The Salat tracker and the Ramadan page now mark the same night.',
        ],
      },
      bn: {
        title: 'তারাবীহ তার নিজের রাতের',
        fixed: [
          'তারাবীহ চিহ্নিত করলে আর কোনো রোজা যোগ হয় না বা বদলায় না। শুধু রাতটি চিহ্নিত হয়।',
          'নামাজ ট্র্যাকার ও রমজান পাতা এখন একই রাত চিহ্নিত করে।',
        ],
      },
    },
  },
  {
    version: '5.194.5',
    date: '2026-11-29',
    text: {
      en: {
        title: 'Ramadan and fasting dates',
        fixed: [
          'The Ramadan page saves your fast on the right date, including at suhoor, in every day setting.',
          'After Maghrib, the Fasting page still shows the ruling of the fast you kept today, not of tomorrow.',
          'Tarawih appears from the first night of Ramadan and not on Eid night.',
        ],
      },
      bn: {
        title: 'রমজান ও রোজার তারিখ',
        fixed: [
          'রমজান পাতা এখন সেহরির সময়সহ দিনের সব সেটিংয়ে আপনার রোজা সঠিক তারিখে সংরক্ষণ করে।',
          'মাগরিবের পর রোজার পাতায় এখন আজকের রোজার বিধানই দেখা যায়, আগামীকালের নয়।',
          'তারাবীহ রমজানের প্রথম রাত থেকে দেখা যায়, ঈদের রাতে নয়।',
        ],
      },
    },
  },
  {
    version: '5.194.4',
    date: '2026-11-29',
    text: {
      en: {
        title: 'Isha after midnight',
        fixed: [
          'If your day starts at midnight, or you have not saved a place, Isha is no longer counted as missed at midnight. It stays open until the next Fajr (or until noon if no place is saved).',
          'The day setting now only changes your dhikr, adhkar and Quran day. In the Fajr and Midnight options your prayers keep their own date.',
        ],
      },
      bn: {
        title: 'মধ্যরাতের পরের ইশা',
        fixed: [
          'আপনার দিন মধ্যরাতে শুরু হলে, বা অবস্থান সংরক্ষণ না করলে, ইশা আর মধ্যরাতেই ছুটে যাওয়া হিসেবে গোনা হবে না। পরের ফজর পর্যন্ত (অবস্থান না থাকলে দুপুর ১২টা পর্যন্ত) তা খোলা থাকবে।',
          'দিনের সেটিং এখন শুধু যিকির, আযকার ও কুরআনের দিন বদলায়। ফজর ও মধ্যরাত অপশনে নামাজ তার নিজের তারিখেই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.194.3',
    date: '2026-11-29',
    text: {
      en: {
        title: 'Past months open again',
        fixed: [
          'Salat analytics can show earlier months again. It was wrongly saying that the date on your device did not match.',
        ],
      },
      bn: {
        title: 'আগের মাসগুলো আবার দেখা যাচ্ছে',
        fixed: [
          'নামাজের বিশ্লেষণে আগের মাসগুলো আবার দেখা যাবে। ভুল করে বলা হচ্ছিল যে আপনার ডিভাইসের তারিখ মিলছে না।',
        ],
      },
    },
  },
  {
    version: '5.194.2',
    date: '2026-11-29',
    text: {
      en: {
        title: 'Nudge any friend',
        fixed: [
          'You can now nudge any friend in your circle, once a day, whether they have been active this week or not. A friend who is doing less than usual is often the one who most needs a kind word.',
        ],
      },
      bn: {
        title: 'যেকোনো বন্ধুকে মনে করিয়ে দিন',
        fixed: [
          'এখন আপনার বৃত্তের যেকোনো বন্ধুকে দিনে একবার মনে করিয়ে দিতে পারবেন, এই সপ্তাহে তিনি সক্রিয় থাকুন বা না থাকুন। যিনি আগের চেয়ে কম করছেন, প্রায়ই তাঁরই একটি মিষ্টি কথা সবচেয়ে বেশি দরকার।',
        ],
      },
    },
  },
  {
    version: '5.194.1',
    date: '2026-11-28',
    text: {
      en: {
        title: 'A fuller privacy page',
        added: [
          'The Privacy page now says where your data lives, that your worship records are sensitive and are never used for ads or sent to any AI service, what rights you have, and how we tell you about changes.',
          'Each service in the Privacy list now links to its own privacy policy, where it has one.',
        ],
        fixed: [
          'Bustandeen accounts are now for people aged 13 and over. Guests and the open tools stay available to everyone. The Terms and the Privacy page say so.',
        ],
      },
      bn: {
        title: 'আরও পূর্ণাঙ্গ গোপনীয়তা পাতা',
        added: [
          'গোপনীয়তা পাতায় এখন লেখা আছে আপনার ডেটা কোথায় থাকে, আপনার ইবাদতের রেকর্ড সংবেদনশীল এবং তা কখনো বিজ্ঞাপনে ব্যবহার হয় না বা কোনো এআই সেবায় যায় না, আপনার কী কী অধিকার আছে, এবং পরিবর্তনের কথা আমরা কীভাবে জানাই।',
          'গোপনীয়তা তালিকার প্রতিটি সেবার পাশে এখন তার নিজের গোপনীয়তা নীতির লিংক আছে, যেখানে তা আছে।',
        ],
        fixed: [
          'Bustandeen অ্যাকাউন্ট এখন ১৩ বছর বা তার বেশি বয়সীদের জন্য। অতিথি হিসেবে ব্যবহার এবং খোলা টুলগুলো সবার জন্য উপলব্ধ থাকে। শর্তাবলি ও গোপনীয়তা পাতায় এটি লেখা আছে।',
        ],
      },
    },
  },
  {
    version: '5.194.0',
    date: '2026-11-28',
    text: {
      en: {
        title: 'Nudge a friend, and a calmer Home',
        added: [
          'You can now nudge a friend who has been quiet this week, with a short message if you like. They see a gentle note the next time they open the app, and can close it with the cross.',
          'The quick dhikr buttons on Home now ask before they add anything: open the counter with that number, or add it to your list.',
          'Home now shows the current time under the arch label.',
          'Counts you log yourself now show the time you logged them, one by one, in your zikr history.',
          'Salat analytics now show how many prayers you marked Done, Kaza, and paid back from your kaza debt, instead of guessing from the time you tapped the button.',
          'The Friends menu now has a nudge history where you can delete one nudge or all of them.',
          'Salat analytics now show how you bounce back after a missed prayer, instead of guessing from when you tapped a button.',
          'Privacy and Terms now list where the Quran and hadith content comes from, with our postal address.',
        ],
        fixed: [
          "Rayhanah now asks before or after which prayer your days started and stopped, instead of using the time you tapped. The prayers that are not owed on those two days follow your school, show as a flower, and count as done, so a day can read five of five. This is awaiting a scholar's review.",
          'The Quran reading timer no longer runs while a surah is still loading.',
          'Your Quran settings, including your translation, now stay the same on every device. Changing the app language no longer changes the translation you picked.',
          'Top surahs no longer count surahs you read in the khatam journey, and a surah you listen to all the way through now counts.',
          'The menu on Friends now sits properly inside the arch.',
        ],
      },
      bn: {
        title: 'বন্ধুকে মনে করিয়ে দিন, আর আরও শান্ত হোম',
        added: [
          'এই সপ্তাহে নীরব থাকা বন্ধুকে এখন মনে করিয়ে দিতে পারেন, চাইলে ছোট একটি বার্তাসহ। পরের বার অ্যাপ খুললে তিনি একটি কোমল বার্তা দেখবেন এবং ক্রস চেপে বন্ধ করতে পারবেন।',
          'হোমের দ্রুত যিকির বোতামগুলো এখন কিছু যোগ করার আগে জিজ্ঞেস করে: ওই সংখ্যা নিয়ে কাউন্টার খুলবেন, নাকি তালিকায় যোগ করবেন।',
          'হোমের আর্চের লেবেলের পাশে এখন বর্তমান সময় দেখা যায়।',
          'আপনি নিজে যে গণনা লগ করেন, যিকির ইতিহাসে তা এখন একটি একটি করে, লগ করার সময়সহ দেখা যায়।',
          'নামাজের বিশ্লেষণে এখন বাটন চাপার সময় আন্দাজ না করে দেখানো হয় কয়টি নামাজ সম্পন্ন, কয়টি কাযা এবং কাযা ঋণ থেকে কয়টি আদায় হয়েছে।',
          'বন্ধু মেনুতে এখন মনে করানোর ইতিহাস আছে, যেখান থেকে একটি বা সবকটি মুছতে পারবেন।',
          'নামাজের বিশ্লেষণে এখন বাটন চাপার সময় আন্দাজ না করে দেখানো হয় নামাজ ছুটে যাওয়ার পর আপনি কীভাবে ঘুরে দাঁড়ান।',
          'গোপনীয়তা নীতি ও শর্তে এখন কুরআন ও হাদিসের বিষয়বস্তু কোথা থেকে আসে তা এবং আমাদের ডাক ঠিকানা লেখা আছে।',
        ],
        fixed: [
          'রায়হানাহ এখন বাটন চাপার সময় ব্যবহার না করে জানতে চায় কোন নামাজের আগে বা পরে আপনার দিন শুরু ও শেষ হয়েছে। ওই দুই দিনে যে নামাজ আপনার ওপর নেই তা আপনার মাযহাব অনুযায়ী ঠিক হয়, ফুলের চিহ্নসহ দেখায় ও সম্পন্ন গোনা হয়, ফলে দিনটি পাঁচের মধ্যে পাঁচ দেখাতে পারে। এটি আলিমের পর্যালোচনার অপেক্ষায় আছে।',
          'সূরা লোড হওয়ার সময় কুরআন পড়ার টাইমার আর চলে না।',
          'অনুবাদসহ আপনার কুরআন সেটিংস এখন সব ডিভাইসে একই থাকে। অ্যাপের ভাষা বদলালে আপনার বেছে নেওয়া অনুবাদ আর বদলায় না।',
          'খতম যাত্রায় পড়া সূরা আর শীর্ষ সূরার তালিকায় গোনা হয় না, আর শুরু থেকে শেষ পর্যন্ত শোনা সূরা এখন গোনা হয়।',
          'বন্ধু পাতার মেনু এখন আর্চের ভেতরে ঠিক জায়গায় বসে।',
        ],
      },
    },
  },
  {
    version: '5.193.1',
    date: '2026-11-28',
    text: {
      en: {
        title: 'Reference links point to the exact line',
        fixed: [
          'On the Reference map, tapping where a reference appears now opens that screen with the reference highlighted, so you see the exact line at once.',
        ],
      },
      bn: {
        title: 'রেফারেন্সের লিংক এখন সঠিক লাইনে নিয়ে যায়',
        fixed: [
          'রেফারেন্স ম্যাপে কোনো রেফারেন্স কোথায় আছে তাতে ট্যাপ করলে এখন সেই স্ক্রিন খুলে রেফারেন্সটি হাইলাইট করে দেখায়, তাই সঠিক লাইনটি সাথে সাথে চোখে পড়ে।',
        ],
      },
    },
  },
  {
    version: '5.193.0',
    date: '2026-11-28',
    text: {
      en: {
        title: 'References checked by a person',
        added: [
          'When a reference has been checked by hand at its source, or confirmed by a scholar, the Reference map now shows it right away, with who checked it and when.',
        ],
      },
      bn: {
        title: 'মানুষের হাতে যাচাই করা রেফারেন্স',
        added: [
          'কোনো রেফারেন্স মূল সূত্রে নিজে যাচাই করা হলে, বা কোনো আলেম নিশ্চিত করলে, রেফারেন্স ম্যাপে এখন সাথে সাথে তা দেখায়, কে ও কবে যাচাই করেছেন সহ।',
        ],
      },
    },
  },
  {
    version: '5.192.1',
    date: '2026-11-28',
    text: {
      en: {
        title: 'The reference map shows where',
        fixed: [
          'The Reference map now shows where each reference appears in the app, with a link to that screen and the card it is on, instead of code file names.',
        ],
      },
      bn: {
        title: 'রেফারেন্স ম্যাপে এখন কোথায় তা দেখায়',
        fixed: [
          'রেফারেন্স ম্যাপ এখন কোডের ফাইলের নামের বদলে দেখায় প্রতিটি রেফারেন্স অ্যাপের কোথায় আছে, সেই স্ক্রিনের লিংক ও কার্ডের নামসহ।',
        ],
      },
    },
  },
  {
    version: '5.192.0',
    date: '2026-11-28',
    text: {
      en: {
        title: 'Naseeh has been retired',
        removed: [
          'We removed Naseeh, the AI companion. It relied on an outside AI service that is not built for Islamic knowledge and sits outside our control, and we do not think your worship data should ever travel there. Nothing you record is sent to any AI service now. Your trackers, goals and data are unchanged.',
        ],
      },
      bn: {
        title: 'নাসীহ সরিয়ে দেওয়া হয়েছে',
        removed: [
          'আমরা এআই সহচর নাসীহ সরিয়ে দিয়েছি। এটি একটি বাইরের এআই সেবার ওপর নির্ভর করত, যা ইসলামী জ্ঞানের জন্য তৈরি নয় এবং আমাদের নিয়ন্ত্রণের বাইরে, আর আমরা মনে করি আপনার ইবাদতের তথ্য কখনো সেখানে যাওয়া উচিত নয়। আপনি যা লিখেন তা এখন কোনো এআই সেবায় পাঠানো হয় না। আপনার ট্র্যাকার, লক্ষ্য ও তথ্য আগের মতোই আছে।',
        ],
      },
    },
  },
  {
    version: '5.191.0',
    date: '2026-11-28',
    text: {
      en: {
        title: 'Every reference, checked and mapped',
        added: [
          'A new Reference map lists every Quran verse, hadith and source the app uses: what it is for, where it appears, and how it was checked. Open it from the menu, just above Sign out.',
        ],
        fixed: [
          'We checked every reference against its source and corrected the ones that were wrong: a few hadith numbers (such as Istikhārah and Ḍuḥā), some grades, and quotes that did not match the hadith they cite.',
          'Weak narrations now say they are weak wherever they appear, and one weak hadith was removed from the weekly reflection.',
        ],
      },
      bn: {
        title: 'প্রতিটি রেফারেন্স যাচাই করা ও এক জায়গায় সাজানো',
        added: [
          'নতুন রেফারেন্স ম্যাপে অ্যাপে ব্যবহৃত প্রতিটি আয়াত, হাদিস ও সূত্র আছে: কী কাজে লাগে, কোথায় দেখা যায় এবং কীভাবে যাচাই হয়েছে। মেনু থেকে, সাইন আউটের ঠিক উপরে খুলুন।',
        ],
        fixed: [
          'প্রতিটি রেফারেন্স মূল সূত্রের সাথে মিলিয়ে ভুলগুলো সংশোধন করা হয়েছে: কয়েকটি হাদিস নম্বর (যেমন ইস্তিখারা ও দুহা), কিছু হাদিসের মান, এবং যেসব উদ্ধৃতি উল্লিখিত হাদিসের সাথে মেলেনি।',
          'দুর্বল বর্ণনা এখন যেখানেই আসে, দুর্বল বলে উল্লেখ থাকে; সাপ্তাহিক আত্মসমালোচনা থেকে একটি দুর্বল হাদিস সরানো হয়েছে।',
        ],
      },
    },
  },
  {
    version: '5.190.86',
    date: '2026-11-28',
    text: {
      en: {
        title: 'Rayhanah: when an expected period has passed',
        fixed: [
          'When the date your period was expected has passed and nothing is logged yet, Rayhanah now says so gently instead of still showing that date as expected, and hides the fertile window that has passed.',
        ],
      },
      bn: {
        title: 'রায়হানাহ: প্রত্যাশিত মাসিকের তারিখ পেরিয়ে গেলে',
        fixed: [
          'মাসিকের প্রত্যাশিত তারিখ পেরিয়ে গেলে এবং এখনো কিছু লগ না হলে, রায়হানাহ এখন সেই তারিখকে প্রত্যাশিত হিসেবে না দেখিয়ে কোমলভাবে তা জানায়, আর পেরিয়ে যাওয়া উর্বর সময়টি লুকিয়ে রাখে।',
        ],
      },
    },
  },
  {
    version: '5.190.85',
    date: '2026-11-28',
    text: {
      en: {
        title: 'Eid and Laylat al-Qadr guidance for sisters',
        added: [
          "The Eid pages now tell sisters they are encouraged to attend the Eid gathering, and that during the period you still attend and join the takbīr and du'ā, keeping away from the prayer place. On Laylat al-Qadr, sisters are reminded to pray Fajr on time.",
        ],
      },
      bn: {
        title: 'বোনদের জন্য ঈদ ও লাইলাতুল কদরের নির্দেশনা',
        added: [
          "ঈদের পাতায় এখন বোনদের জানানো হয় যে ঈদের জমায়েতে অংশ নিতে তাদের উৎসাহিত করা হয়েছে, আর মাসিকের সময়ও অংশ নিয়ে তাকবীর ও দু'আয় শরিক হওয়া যায়, তবে নামাজের স্থান থেকে দূরে থেকে। লাইলাতুল কদরে বোনদের সময়মতো ফজর আদায়ের কথা মনে করিয়ে দেওয়া হয়।",
        ],
      },
    },
  },
  {
    version: '5.190.84',
    date: '2026-11-28',
    text: {
      en: {
        title: 'Friday guidance for brothers and sisters',
        added: [
          "The Friday page now gives brothers and sisters their own guidance, each with its references. Sisters: Jumu'ah is not obligatory for you; pray Ẓuhr at home, or attend Jumu'ah at the mosque if you wish, modestly covered and without perfume.",
        ],
        fixed: [
          "For sisters, Friday's Dhuhr in the Salat tracker is now an ordinary Ẓuhr, saved at the place you choose, instead of Jumu'ah at the mosque.",
        ],
      },
      bn: {
        title: "ভাই ও বোনদের জন্য জুমু'আহর নির্দেশনা",
        added: [
          "জুমু'আহর পাতায় এখন ভাই ও বোনদের জন্য আলাদা নির্দেশনা আছে, প্রতিটির দলিলসহ। বোনেরা: আপনার জন্য জুমু'আহ বাধ্যতামূলক নয়; ঘরে যুহর আদায় করুন, অথবা চাইলে শালীন পর্দা করে, সুগন্ধি ছাড়া মসজিদে জুমু'আহয় অংশ নিন।",
        ],
        fixed: [
          "বোনদের জন্য নামাজ ট্র্যাকারে শুক্রবারের যুহর এখন সাধারণ যুহর, আপনার বেছে নেওয়া স্থানে সংরক্ষিত হয়, মসজিদে জুমু'আহ হিসেবে নয়।",
        ],
      },
    },
  },
  {
    version: '5.190.83',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: a security review',
        fixed: [
          'We reviewed every warning from our automatic security scanner and fixed the two small ones that were real. Nothing looks or works differently.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: নিরাপত্তা পর্যালোচনা',
        fixed: [
          'আমাদের স্বয়ংক্রিয় নিরাপত্তা স্ক্যানারের প্রতিটি সতর্কবার্তা পর্যালোচনা করে যে দুটি ছোট সমস্যা সত্যি ছিল, তা ঠিক করা হলো। দেখতে বা কাজে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.82',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: steadier checks',
        fixed: [
          'We made one of the automatic checks behind the Salat tracker more reliable. Nothing looks or works differently.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: আরও নির্ভরযোগ্য পরীক্ষা',
        fixed: [
          'নামাজের ট্র্যাকারের পেছনের একটি স্বয়ংক্রিয় পরীক্ষা আরও নির্ভরযোগ্য করা হলো। দেখতে বা কাজে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.81',
    date: '2026-11-27',
    text: {
      en: {
        title: 'More privacy for Rayhanah',
        fixed: [
          'Your Rayhanah (cycle) data is no longer kept in the copy the app saves on your device to open faster. It is fetched fresh each time, so it cannot be read from a shared or borrowed phone. The privacy page now explains this copy.',
          'In the demo, a bookmarked ayah now shows as bookmarked.',
        ],
      },
      bn: {
        title: 'রায়হানাহর জন্য আরও গোপনীয়তা',
        fixed: [
          'অ্যাপ দ্রুত খোলার জন্য আপনার ডিভাইসে যে কপি রাখে, তাতে আর রায়হানাহর (মাসিক চক্রের) তথ্য থাকে না। প্রতিবার নতুন করে আনা হয়, তাই অন্যের সাথে ভাগ করা বা ধার করা ফোন থেকে তা পড়া যায় না। গোপনীয়তার পাতায় এখন এই কপির কথা বলা আছে।',
          'ডেমোতে বুকমার্ক করা আয়াত এখন বুকমার্ক করা হিসেবেই দেখায়।',
        ],
      },
    },
  },
  {
    version: '5.190.80',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the big code tidy-up is finished',
        fixed: [
          'We finished splitting the largest screens of the app into smaller pieces, so they are easier to look after and to improve. Nothing looks or works differently, and your worship records are exactly as you left them.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: বড় কোড গোছানোর কাজ শেষ',
        fixed: [
          'অ্যাপের সবচেয়ে বড় পাতাগুলোর কোড ছোট ছোট অংশে ভাগ করার কাজ শেষ হলো, যাতে এগুলোর দেখাশোনা ও উন্নতি সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার ইবাদতের হিসাব ঠিক আগের মতোই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.79',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Kaza debt: Escape now keeps your count',
        fixed: [
          'In the Kaza debt card, pressing Escape while typing a count now keeps the count you had. Before, the typed number was saved anyway.',
          'Editing the Kaza debt in the demo no longer shows an error.',
        ],
      },
      bn: {
        title: 'কাযা ঋণ: Escape চাপলে আগের সংখ্যাই থাকে',
        fixed: [
          'কাযা ঋণের কার্ডে সংখ্যা লেখার সময় Escape চাপলে এখন আগের সংখ্যাটিই থেকে যায়। আগে লেখা সংখ্যাটি তবুও সংরক্ষিত হয়ে যেত।',
          'ডেমোতে কাযা ঋণ বদলালে এখন আর কোনো ত্রুটি দেখায় না।',
        ],
      },
    },
  },
  {
    version: '5.190.78',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Salat tracker tidied up (part 3)',
        fixed: [
          'We finished reorganising the code behind the Salat tracker into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your prayer logs are exactly as you left them.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: নামাজের ট্র্যাকারের কোড গোছানো (তৃতীয় ভাগ)',
        fixed: [
          'নামাজের ট্র্যাকারের পেছনের কোড ছোট ছোট অংশে ভাগ করার কাজ শেষ হলো, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার নামাজের হিসাব ঠিক আগের মতোই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.77',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Salat tracker tidied up (part 2)',
        fixed: [
          'We kept reorganising the code behind the Salat tracker into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your prayer logs are exactly as you left them.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: নামাজের ট্র্যাকারের কোড গোছানো (দ্বিতীয় ভাগ)',
        fixed: [
          'নামাজের ট্র্যাকারের পেছনের কোড ছোট ছোট অংশে ভাগ করার কাজ চলছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার নামাজের হিসাব ঠিক আগের মতোই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.76',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Salat tracker tidied up (part 1)',
        fixed: [
          'We started reorganising the code behind the Salat tracker into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your prayer logs are exactly as you left them.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: নামাজের ট্র্যাকারের কোড গোছানো (প্রথম ভাগ)',
        fixed: [
          'নামাজের ট্র্যাকারের পেছনের কোড ছোট ছোট অংশে ভাগ করার কাজ শুরু হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার নামাজের হিসাব ঠিক আগের মতোই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.75',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Musafir screen tidied up',
        fixed: [
          'We reorganised the code behind the Musafir (travel) screen into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your journeys are exactly as you left them.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: মুসাফির পাতার কোড গোছানো হয়েছে',
        fixed: [
          'মুসাফির (সফর) পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার সফরগুলো ঠিক আগের মতোই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.74',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Rayhanah Cycle screen tidied up (part 2)',
        fixed: [
          'We finished reorganising the code behind the Rayhanah Cycle screen into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your data stays private and unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: রায়হানা সাইকেল পাতার কোড গোছানো (দ্বিতীয় ভাগ)',
        fixed: [
          'রায়হানা সাইকেল পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করার কাজ শেষ হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্য আগের মতোই গোপন ও অক্ষত থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.73',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Rayhanah Cycle screen tidied up (part 1)',
        fixed: [
          'We started reorganising the code behind the Rayhanah Cycle screen into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your data stays private and unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: রায়হানা সাইকেল পাতার কোড গোছানো (প্রথম ভাগ)',
        fixed: [
          'রায়হানা সাইকেল পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করার কাজ শুরু হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্য আগের মতোই গোপন ও অক্ষত থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.72',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Prayer Times screen tidied up',
        fixed: [
          'We reorganised the code behind the Prayer Times screen into smaller pieces so it is easier to maintain. Nothing looks or works differently, and the times you see are exactly the same.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: নামাজের সময় পাতার কোড গোছানো হয়েছে',
        fixed: [
          'নামাজের সময় পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনি যে সময়গুলো দেখেন তা হুবহু একই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.71',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Ramadan tracker tidied up',
        fixed: [
          'We reorganised the code behind the Ramadan tracker into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your fasts and prayers are unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: রমজান ট্র্যাকারের কোড গোছানো হয়েছে',
        fixed: [
          'রমজান ট্র্যাকারের পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার রোজা ও নামাজের তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.70',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Home screen tidied up',
        fixed: [
          'We reorganised the code behind the Home screen into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: হোম পাতার কোড গোছানো হয়েছে',
        fixed: [
          'হোম পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.69',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: a check that your location stays on your device',
        fixed: [
          'We added an automatic check that fails our build if anything could ever send your saved location to our servers. Prayer times are still worked out on your device, and nothing looks or works differently.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: আপনার অবস্থান আপনার ডিভাইসেই থাকে, তার স্বয়ংক্রিয় যাচাই',
        fixed: [
          'আপনার সংরক্ষিত অবস্থান কখনো আমাদের সার্ভারে যাওয়ার মতো কিছু ঘটলে আমাদের বিল্ড ব্যর্থ করে দেবে, এমন একটি স্বয়ংক্রিয় যাচাই যোগ করা হয়েছে। নামাজের সময় আগের মতোই আপনার ডিভাইসে হিসাব করা হয়, আর দেখতে বা কাজে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.67',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Quran reader tidied up',
        fixed: [
          'We reorganised the code behind the Quran reading screen into smaller pieces so it is easier to maintain. Nothing looks or works differently, your place and your counts are unchanged, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: কুরআন পাঠের পাতার কোড গোছানো হয়েছে',
        fixed: [
          'কুরআন পড়ার পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার পড়ার জায়গা ও গণনা আগের মতোই আছে, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.66',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Rayhanah analytics page tidied up',
        fixed: [
          'We reorganised the code behind the Rayhanah analytics page into smaller pieces so it is easier to maintain. Nothing looks or works differently, your data stays private on your device, and it is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: রায়হানা বিশ্লেষণ পাতার কোড গোছানো হয়েছে',
        fixed: [
          'রায়হানা বিশ্লেষণ পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্য আগের মতোই আপনার ডিভাইসে গোপন থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.65',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Salat analytics page tidied up',
        fixed: [
          'We reorganised the code behind the Salat analytics page into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: নামাজ বিশ্লেষণ পাতার কোড গোছানো হয়েছে',
        fixed: [
          'নামাজ বিশ্লেষণ পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.64',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Sadaqah admin page tidied up',
        fixed: [
          'We reorganised the code behind the Sadaqah admin page into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: সদকা অ্যাডমিন পাতার কোড গোছানো হয়েছে',
        fixed: [
          'সদকা অ্যাডমিন পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.63',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Zikr analytics page tidied up',
        fixed: [
          'We reorganised the code behind the Zikr analytics page into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: যিকর বিশ্লেষণ পাতার কোড গোছানো হয়েছে',
        fixed: [
          'যিকর বিশ্লেষণ পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.62',
    date: '2026-11-27',
    text: {
      en: {
        title: 'Behind the scenes: the Settings page tidied up',
        fixed: [
          'We reorganised the code behind the Settings page into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: সেটিংস পাতার কোড গোছানো হয়েছে',
        fixed: [
          'সেটিংস পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.61',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: the Friends page tidied up',
        fixed: [
          'We reorganised the code behind the Friends page into smaller pieces so it is easier to maintain. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: ফ্রেন্ডস পাতার কোড গোছানো হয়েছে',
        fixed: [
          'ফ্রেন্ডস পাতার পেছনের কোড ছোট ছোট অংশে ভাগ করা হয়েছে, যাতে রক্ষণাবেক্ষণ সহজ হয়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.60',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: preparing to tidy the biggest pages',
        fixed: [
          'We added automatic checks that photograph every main screen before we reorganise the code behind them, so we can prove nothing changes for you. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: বড় পাতাগুলো গোছানোর প্রস্তুতি',
        fixed: [
          'প্রধান পাতাগুলোর পেছনের কোড নতুন করে সাজানোর আগে আমরা প্রতিটি পাতার ছবি তুলে রাখার স্বয়ংক্রিয় যাচাই যোগ করেছি, যাতে আপনার জন্য কিছুই বদলায়নি তা প্রমাণ করা যায়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.59',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: more unused code removed',
        fixed: [
          'We finished clearing out code the server no longer uses, and the automatic checks now guard both the app and the server against it coming back. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: আরও অব্যবহৃত কোড সরানো হয়েছে',
        fixed: [
          'সার্ভার আর যে কোড ব্যবহার করে না তা পুরোপুরি সরানো হয়েছে, আর স্বয়ংক্রিয় যাচাই এখন অ্যাপ ও সার্ভার দুই দিকেই তা ফিরে আসা ঠেকাবে। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.58',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: unused code removed',
        fixed: [
          'We removed code the app no longer uses and added a check so unused code cannot pile up again. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: অব্যবহৃত কোড সরানো হয়েছে',
        fixed: [
          'অ্যাপ আর যে কোড ব্যবহার করে না তা সরিয়ে ফেলা হয়েছে, আর নতুন করে অব্যবহৃত কোড জমে না ওঠার জন্য একটি যাচাই যোগ করা হয়েছে। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.57',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: a tool to find unused code',
        fixed: [
          'We added a tool that lists code nothing uses any more, so the app stays lean and easier to keep correct. It only reports for now. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: অব্যবহৃত কোড খুঁজে বের করার সরঞ্জাম',
        fixed: [
          'আমরা এমন একটি সরঞ্জাম যোগ করেছি যা যে কোডগুলো আর কোথাও ব্যবহার হয় না তার তালিকা দেয়, যাতে অ্যাপ হালকা থাকে এবং ঠিক রাখা সহজ হয়। আপাতত এটি শুধু তালিকা দেখায়। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.56',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: safer page logic',
        fixed: [
          'We reviewed the places where a page updates itself in the background and wrote down why each one is correct. Nothing looks or works differently, and your data is unaffected.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: পাতার ভেতরের কাজে আরও নিরাপত্তা',
        fixed: [
          'যেসব জায়গায় কোনো পাতা নিজে নিজে হালনাগাদ হয় সেগুলো খতিয়ে দেখা হয়েছে এবং প্রতিটি কেন ঠিক তা লিখে রাখা হয়েছে। দেখতে বা কাজে কিছু বদলায়নি, আপনার তথ্যেও কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.55',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Settings, prayer and Quran-goal messages now appear in your language',
        fixed: [
          'Messages in Settings, the Quran reading goal, offline prayer logging and "too many requests" now appear in Bangla if you use Bangla. With this, every message the app shows can follow your language. Your data is unaffected.',
        ],
      },
      bn: {
        title: 'সেটিংস, নামাজ ও কুরআনের লক্ষ্যের বার্তা এখন আপনার ভাষায়',
        fixed: [
          'সেটিংস, কুরআন পড়ার লক্ষ্য, অফলাইনে নামাজ লগ করা এবং “অনেকগুলো অনুরোধ” এর বার্তা এখন বাংলা ব্যবহার করলে বাংলায় দেখাবে। এর ফলে অ্যাপের প্রতিটি বার্তাই আপনার ভাষা অনুসরণ করতে পারে। আপনার তথ্যে কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.54',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Cycle and fasting messages now appear in your language',
        fixed: [
          'When something goes wrong while saving in Rayhanah or the fasting tracker, or when you are offline, the message now appears in Bangla if you use Bangla. Your data is unaffected.',
        ],
      },
      bn: {
        title: 'রায়হানাহ ও রোজার বার্তা এখন আপনার ভাষায়',
        fixed: [
          'রায়হানাহ বা রোজা ট্র্যাকারে সংরক্ষণের সময় কিছু ঠিকমতো না হলে, কিংবা আপনি অফলাইনে থাকলে, আপনি বাংলা ব্যবহার করলে এখন বার্তাটি বাংলায় দেখাবে। আপনার তথ্যে কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.53',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Friends messages now appear in your language',
        fixed: [
          'When something goes wrong on the Friends page, such as removing a friend or accepting a request, the message now appears in Bangla if you use Bangla. Nothing in your data changed.',
        ],
      },
      bn: {
        title: 'বন্ধুদের পাতার বার্তা এখন আপনার ভাষায়',
        fixed: [
          'বন্ধুদের পাতায় কিছু ঠিকমতো না হলে, যেমন বন্ধু সরানো বা অনুরোধ গ্রহণ করা, আপনি বাংলা ব্যবহার করলে এখন বার্তাটি বাংলায় দেখাবে। আপনার তথ্যে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.52',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: tidier code for settings and feedback',
        fixed: [
          'We reorganised how the settings, feedback and prayer-name prompts talk to our servers, so the code is easier to keep correct. They look and work the same. Nothing in your data changed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: সেটিংস ও মতামতের জন্য গোছানো কোড',
        fixed: [
          'সেটিংস, মতামত ও ছোট প্রশ্নের অংশগুলো আমাদের সার্ভারের সঙ্গে যেভাবে যোগাযোগ করে তা নতুন করে সাজানো হয়েছে, যাতে কোড ঠিক রাখা সহজ হয়। দেখতে ও কাজে আগের মতোই। আপনার তথ্যে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.51',
    date: '2026-11-26',
    text: {
      en: {
        title: 'One page having a problem no longer stops the whole app',
        fixed: [
          'If a single page runs into a problem, only that page shows a short message. The menu and the rest of the app keep working, and you can try again or go to another page. Your worship data is unaffected.',
        ],
      },
      bn: {
        title: 'একটি পৃষ্ঠায় সমস্যা হলে আর পুরো অ্যাপ থেমে যাবে না',
        fixed: [
          'কোনো একটি পৃষ্ঠায় সমস্যা হলে শুধু সেই পৃষ্ঠায় একটি ছোট বার্তা দেখাবে। মেনু ও অ্যাপের বাকি অংশ চলতেই থাকবে, আর আপনি আবার চেষ্টা করতে বা অন্য পৃষ্ঠায় যেতে পারবেন। আপনার ইবাদতের তথ্যে কোনো প্রভাব পড়ে না।',
        ],
      },
    },
  },
  {
    version: '5.190.50',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: safer code for your counters',
        fixed: [
          'We tidied the code that handles your zikr list and backups so mistakes are caught before they reach you. Your counts and lists work exactly as before. Nothing in your data changed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: আপনার কাউন্টারের জন্য আরও নিরাপদ কোড',
        fixed: [
          'আপনার জিকিরের তালিকা ও ব্যাকআপ সামলানোর কোড গুছিয়ে নেওয়া হয়েছে, যাতে ভুল আপনার কাছে পৌঁছানোর আগেই ধরা পড়ে। আপনার গণনা ও তালিকা আগের মতোই কাজ করে। আপনার তথ্যে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.49',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: planning notes saved',
        fixed: [
          'We saved a design sketch for a printable Ramadan sheet with our other planning notes. It is only a sketch and the app does not use it yet. Nothing in your data changed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: পরিকল্পনার নোট সংরক্ষিত',
        fixed: [
          'ছাপার উপযোগী রমজানের ছকের একটি নকশার খসড়া আমাদের অন্যান্য পরিকল্পনার নোটের সঙ্গে সংরক্ষণ করা হয়েছে। এটি শুধু খসড়া, অ্যাপ এখনো এটি ব্যবহার করে না। আপনার তথ্যে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.48',
    date: '2026-11-26',
    text: {
      en: {
        title: 'Behind the scenes: guide for builders updated',
        fixed: [
          'We brought the technical guide for people who build and maintain the app up to date, so it matches how the app works today. Nothing in your data changed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: নির্মাতাদের নির্দেশিকা হালনাগাদ',
        fixed: [
          'যাঁরা অ্যাপটি বানান ও দেখভাল করেন তাঁদের জন্য কারিগরি নির্দেশিকা হালনাগাদ করা হয়েছে, যাতে তা আজকের অ্যাপের সঙ্গে মেলে। আপনার তথ্যে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.47',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: clear terms for the code',
        fixed: [
          'We added a licence and a security policy to our public code page, so everyone knows how the code may be used and how to report a problem. Nothing in your data changed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: কোডের জন্য স্পষ্ট শর্ত',
        fixed: [
          'আমাদের প্রকাশ্য কোড-পাতায় একটি লাইসেন্স ও নিরাপত্তা-নীতি যোগ করা হয়েছে, যাতে সবাই জানতে পারেন কোড কীভাবে ব্যবহার করা যাবে এবং কোনো সমস্যা কীভাবে জানাতে হবে। আপনার তথ্যে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.46',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: safer testing',
        fixed: [
          'We set up a separate practice space for trying new changes, so tests use practice data and never touch yours. Nothing in your data changed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: নিরাপদ পরীক্ষা',
        fixed: [
          'নতুন পরিবর্তন যাচাই করার জন্য আলাদা একটি অনুশীলন-ক্ষেত্র তৈরি হয়েছে। পরীক্ষায় শুধু নমুনা তথ্য ব্যবহার হয়, আপনার তথ্যে হাত পড়ে না। আপনার তথ্যে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.45',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: counter engine updated',
        fixed: [
          'We updated the part of the app that keeps your counters and settings in memory. We checked how it is used, and your counts and settings work as before. Nothing in your data changed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: কাউন্টারের ইঞ্জিন হালনাগাদ',
        fixed: [
          'অ্যাপের যে অংশ আপনার কাউন্টার ও সেটিংস মনে রাখে সেটি হালনাগাদ করা হয়েছে। কীভাবে ব্যবহার হচ্ছে তা যাচাই করা হয়েছে, আপনার গণনা ও সেটিংস আগের মতোই কাজ করে। আপনার তথ্যে কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.44',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: translation tools updated',
        fixed: [
          'We updated the tools that show the app in English and Bangla. Nothing should look different, and your data is untouched.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: অনুবাদ টুল হালনাগাদ',
        fixed: [
          'অ্যাপ ইংরেজি ও বাংলায় দেখানোর টুলগুলো হালনাগাদ করা হয়েছে। দেখতে কিছু আলাদা হওয়ার কথা নয়, আর আপনার তথ্য অপরিবর্তিত।',
        ],
      },
    },
  },
  {
    version: '5.190.43',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: updated test tools',
        fixed: [
          'We updated the tools we use to test our file-storage safety rules. Nothing changes in the app and your data is untouched.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: হালনাগাদ পরীক্ষার টুল',
        fixed: [
          'ফাইল সংরক্ষণের নিরাপত্তা নিয়ম পরীক্ষা করার জন্য যে টুল ব্যবহার করি তা হালনাগাদ করা হয়েছে। অ্যাপে কিছু বদলায়নি এবং আপনার তথ্য অপরিবর্তিত।',
        ],
      },
    },
  },
  {
    version: '5.190.42',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: up-to-date build tools',
        fixed: [
          'We updated the automatic tools that check each update before it reaches you. Nothing changes in the app and your data is untouched.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: হালনাগাদ বিল্ড টুল',
        fixed: [
          'প্রতিটি আপডেট আপনার কাছে পৌঁছানোর আগে যে স্বয়ংক্রিয় টুল তা যাচাই করে, সেগুলো হালনাগাদ করা হয়েছে। অ্যাপে কিছু বদলায়নি এবং আপনার তথ্য অপরিবর্তিত।',
        ],
      },
    },
  },
  {
    version: '5.190.41',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: a lighter toolbox',
        fixed: [
          'We removed a development tool that nothing was using. Nothing changes in the app and your data is untouched.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: হালকা টুলবক্স',
        fixed: [
          'আমরা এমন একটি ডেভেলপমেন্ট টুল সরিয়ে দিয়েছি যা কেউ ব্যবহার করছিল না। অ্যাপে কিছু বদলায়নি এবং আপনার তথ্য অপরিবর্তিত।',
        ],
      },
    },
  },
  {
    version: '5.190.40',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: exact package versions',
        fixed: [
          'When the app is built for the website, it now uses exactly the package versions we tested, instead of whatever is newest. Nothing changes in the app and your data is untouched.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: নির্দিষ্ট প্যাকেজ সংস্করণ',
        fixed: [
          'ওয়েবসাইটের জন্য অ্যাপ তৈরির সময় এখন আমরা যে প্যাকেজ সংস্করণগুলো পরীক্ষা করেছি ঠিক সেগুলোই ব্যবহার হয়, নতুনতম যেটা পাওয়া যায় সেটা নয়। অ্যাপে কিছু বদলায়নি এবং আপনার তথ্য অপরিবর্তিত।',
        ],
      },
    },
  },
  {
    version: '5.190.39',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: stronger safety checks',
        fixed: [
          'We tightened the automatic safety checks that run before every update, including a scan for accidentally exposed secrets. Nothing changes in the app and your data is untouched.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: আরও শক্ত নিরাপত্তা যাচাই',
        fixed: [
          'প্রতিটি আপডেটের আগে যে স্বয়ংক্রিয় নিরাপত্তা যাচাই চলে তা আরও কঠোর করা হয়েছে, এর মধ্যে ভুলবশত প্রকাশ হয়ে যাওয়া গোপন তথ্যের স্ক্যানও আছে। অ্যাপে কিছু বদলায়নি এবং আপনার তথ্য অপরিবর্তিত।',
        ],
      },
    },
  },
  {
    version: '5.190.38',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: safer data tools',
        fixed: [
          'We added a safer way for us to make changes to stored data, with a practice run first, and a guard so a tool cannot change live data by accident. Nothing changes in the app and your data is untouched.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: আরও নিরাপদ ডেটা টুল',
        fixed: [
          'সংরক্ষিত তথ্যে পরিবর্তন আনার জন্য আমরা আরও নিরাপদ একটি পদ্ধতি যোগ করেছি, যেখানে আগে একটি মহড়া চলে, আর ভুলবশত আসল তথ্য বদলে ফেলা ঠেকাতে একটি সুরক্ষা আছে। অ্যাপে কিছু বদলায়নি এবং আপনার তথ্য অপরিবর্তিত।',
        ],
      },
    },
  },
  {
    version: '5.190.37',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Behind the scenes: steadier checks',
        fixed: [
          'We made the checks we run before every update use the same exact tool version everywhere. Nothing changes in the app and your data is untouched.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে: আরও স্থির যাচাই',
        fixed: [
          'প্রতিটি আপডেটের আগে আমরা যে যাচাই চালাই, তা এখন সব জায়গায় একই সংস্করণের টুলে চলে। অ্যাপে কিছু বদলায়নি এবং আপনার তথ্য অপরিবর্তিত।',
        ],
      },
    },
  },
  {
    version: '5.190.36',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Prayer days: checked, nothing changes',
        fixed: [
          'We checked that a prayer you log after midnight but before Fajr, such as Isha at 1 AM, counts for the day before. It already did, in all three day-start choices.',
          'We added tests so this stays true. Your saved prayers were not changed.',
        ],
      },
      bn: {
        title: 'নামাজের দিন: যাচাই করা হয়েছে, কিছু বদলায়নি',
        fixed: [
          'মধ্যরাতের পরে কিন্তু ফজরের আগে, যেমন রাত ১টায় ইশার নামাজ লগ করলে সেটি আগের দিনের হিসাবে যায় কি না যাচাই করা হয়েছে। দিন শুরুর তিনটি পছন্দেই এটি আগে থেকেই ঠিক ছিল।',
          'এটি যাতে ঠিক থাকে সেজন্য পরীক্ষা যোগ করা হয়েছে। আপনার সংরক্ষিত নামাজের হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.35',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Zikr counts when the app is open in two tabs',
        fixed: [
          'If Bustandeen is open in two tabs or windows, your zikr taps can no longer be counted twice. Each tab now looks after its own unsent taps.',
          'If a tab closes before its taps are saved, another open tab or your next visit sends them once, on the right day.',
          'Your saved counts were not changed.',
        ],
      },
      bn: {
        title: 'দুটি ট্যাবে অ্যাপ খোলা থাকলে যিকিরের গণনা',
        fixed: [
          'বুস্তানদীন দুটি ট্যাব বা উইন্ডোতে খোলা থাকলে আপনার যিকিরের গণনা আর দুবার যোগ হবে না। এখন প্রতিটি ট্যাব নিজের না-পাঠানো গণনা নিজে সামলায়।',
          'কোনো ট্যাব গণনা সংরক্ষণের আগেই বন্ধ হয়ে গেলে, খোলা থাকা অন্য ট্যাব বা আপনার পরের বার ঢোকার সময় সেটি ঠিক দিনে একবারই পাঠানো হয়।',
          'আপনার সংরক্ষিত কোনো গণনা বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.34',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Safer admin tools behind the scenes',
        fixed: [
          'Our team panel now asks for a fresh password before deleting messages, and asks "are you sure?" before changing what the public sees.',
          'A past announcement banner can be reopened, edited and published again in a few taps.',
          'Nothing in your own records changed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে আরও নিরাপদ অ্যাডমিন টুল',
        fixed: [
          'আমাদের টিমের প্যানেল এখন বার্তা মুছে ফেলার আগে নতুন করে পাসওয়ার্ড চায়, আর সবাই যা দেখে তা বদলানোর আগে "আপনি কি নিশ্চিত?" জিজ্ঞেস করে।',
          'আগের কোনো ঘোষণার ব্যানার আবার খুলে সম্পাদনা করে কয়েকটি ট্যাপেই নতুন করে প্রকাশ করা যায়।',
          'আপনার নিজের সংরক্ষিত তথ্যে কোনো পরিবর্তন হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.33',
    date: '2026-11-25',
    text: {
      en: {
        title: 'The visit-counting question is in English and Bangla',
        fixed: [
          'The small question about counting visits to our public pages now shows in English or Bangla only. The Arabic wording is removed until a native reader has checked it.',
          'Nothing about your choice or your saved records changed.',
        ],
      },
      bn: {
        title: 'ভিজিট গণনার প্রশ্নটি এখন ইংরেজি ও বাংলায়',
        fixed: [
          'আমাদের পাবলিক পাতার ভিজিট গণনার ছোট প্রশ্নটি এখন শুধু ইংরেজি বা বাংলায় দেখানো হয়। আরবি লেখাটি সরানো হয়েছে, কোনো আরবি-ভাষী পাঠক দেখে দেওয়ার আগে তা ফেরানো হবে না।',
          'আপনার দেওয়া উত্তর বা সংরক্ষিত তথ্যে কোনো পরিবর্তন হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.32',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Hifz: a few small fixes',
        fixed: [
          'Your daily Hifz goal and streak are now counted on the same day the screen shows, including in the evening and after midnight.',
          'The "next ayah" button now always adds a new ayah. It skips ones already in your list.',
          'Tapping twice quickly no longer causes an error, and an ayah number that does not exist in a surah is no longer accepted.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'হিফজ: কিছু ছোট সংশোধন',
        fixed: [
          'আপনার দৈনিক হিফজ লক্ষ্য ও ধারা এখন ঠিক সেই দিনেই গোনা হয় যে দিন স্ক্রিনে দেখানো হয়, সন্ধ্যায় এবং মধ্যরাতের পরেও।',
          '"পরের আয়াত" বোতাম এখন সবসময় নতুন একটি আয়াত যোগ করে। আপনার তালিকায় থাকা আয়াত এড়িয়ে যায়।',
          'দ্রুত দুবার চাপলে আর ত্রুটি হয় না, আর কোনো সূরায় নেই এমন আয়াত নম্বর এখন গ্রহণ করা হয় না।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.31',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Visit counting now starts only if you say yes',
        added: [
          'A small note now asks once whether we may count visits to our public pages. If you say no, or do not answer, nothing is loaded from Google and no cookie is set.',
          'You can change your mind at any time in Settings, under Accessibility.',
        ],
        fixed: ['Nothing in your saved records was changed.'],
      },
      bn: {
        title: 'ভিজিট গণনা এখন শুধু আপনি হ্যাঁ বললেই শুরু হয়',
        added: [
          'একটি ছোট বার্তা এখন একবার জিজ্ঞাসা করে আমরা আমাদের পাবলিক পাতার ভিজিট গুনতে পারি কি না। আপনি না বললে বা উত্তর না দিলে Google থেকে কিছুই লোড হয় না এবং কোনো কুকি বসানো হয় না।',
          'আপনি যেকোনো সময় সেটিংসের অ্যাক্সেসিবিলিটি অংশে মত বদলাতে পারেন।',
        ],
        fixed: ['আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।'],
      },
    },
  },
  {
    version: '5.190.30',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Restoring a backup is checked before the file is read',
        fixed: [
          'When you restore a backup file, the app now confirms it is you, and that you have not restored too many times, before it reads the file. A file that is not a Bustandeen backup is turned away with a clear message.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'ব্যাকআপ ফাইল পড়ার আগেই যাচাই করা হয়',
        fixed: [
          'ব্যাকআপ ফাইল পুনরুদ্ধার করার সময় অ্যাপ এখন ফাইল পড়ার আগেই নিশ্চিত করে নেয় যে এটি আপনি, এবং আপনি অনেকবার পুনরুদ্ধার করেননি। বুস্তানদীনের ব্যাকআপ নয় এমন ফাইল পরিষ্কার বার্তা দিয়ে ফিরিয়ে দেওয়া হয়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.29',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Stronger new passwords, and a signed-out device stays signed out',
        fixed: [
          'New passwords now need at least 8 characters. If your password is shorter, you can still sign in with it as usual.',
          'If you reset your password or sign out everywhere, sensitive actions such as exporting or deleting your data now ask you to sign in again on a device that was signed out.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'নতুন পাসওয়ার্ড আরও শক্ত, আর সাইন-আউট হওয়া ডিভাইস সাইন-আউটই থাকে',
        fixed: [
          'নতুন পাসওয়ার্ড এখন কমপক্ষে ৮ অক্ষরের হতে হবে। আপনার পাসওয়ার্ড ছোট হলেও আগের মতোই সাইন ইন করতে পারবেন।',
          'পাসওয়ার্ড রিসেট বা সব জায়গা থেকে সাইন-আউট করলে, যে ডিভাইস সাইন-আউট হয়েছে সেখানে ডেটা এক্সপোর্ট বা মুছে ফেলার মতো সংবেদনশীল কাজে এখন আবার সাইন ইন করতে বলা হয়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.28',
    date: '2026-11-25',
    text: {
      en: {
        title: 'Connecting Google is now checked more carefully',
        fixed: [
          'When you connect your Google account, the app now confirms which Google account you really connected, instead of relying on what your device reports.',
          'Nothing in your saved records was changed, and accounts already connected stay as they are.',
        ],
      },
      bn: {
        title: 'গুগল সংযোগ এখন আরও যত্নে যাচাই হয়',
        fixed: [
          'আপনি গুগল অ্যাকাউন্ট যুক্ত করলে অ্যাপ এখন আপনার ডিভাইসের দেওয়া তথ্যের ওপর নির্ভর না করে নিজে যাচাই করে দেখে আসলে কোন গুগল অ্যাকাউন্টটি যুক্ত হয়েছে।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি, আর আগে যুক্ত করা অ্যাকাউন্ট যেমন ছিল তেমনই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.190.27',
    date: '2026-11-24',
    text: {
      en: {
        title: 'Small safety clean-ups on public pages and offline saving',
        fixed: [
          'Hidden page information for search engines is now written in a way that cannot break the page, whatever the text says.',
          'Offline saving of Quran text now keeps only complete, successful answers, so a failed answer is never kept by mistake.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'পাবলিক পাতা ও অফলাইন সংরক্ষণে ছোট নিরাপত্তা পরিষ্কার',
        fixed: [
          'সার্চ ইঞ্জিনের জন্য পাতার লুকানো তথ্য এখন এমনভাবে লেখা হয় যাতে লেখা যা-ই হোক পাতা ভেঙে না যায়।',
          'কুরআনের লেখা অফলাইনে সংরক্ষণে এখন শুধু সম্পূর্ণ ও সফল উত্তর রাখা হয়, তাই ব্যর্থ উত্তর ভুলে রয়ে যায় না।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.26',
    date: '2026-11-24',
    text: {
      en: {
        title: 'Safer source links on zikr',
        fixed: [
          'Source links on suggested zikr and dua must now be secure web addresses starting with https://. Anything else is not accepted, and is never shown as a link.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'যিকরের সূত্র লিঙ্ক আরও নিরাপদ',
        fixed: [
          'প্রস্তাবিত যিকর ও দোয়ার সূত্র লিঙ্ক এখন https:// দিয়ে শুরু হওয়া নিরাপদ ওয়েব ঠিকানা হতে হবে। অন্য কিছু গ্রহণ করা হয় না, আর কখনো লিঙ্ক হিসেবে দেখানোও হয় না।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.25',
    date: '2026-11-24',
    text: {
      en: {
        title: 'Less kept in our server logs',
        fixed: [
          'Our server no longer writes a line for every visit. It now notes only failed requests, and only the kind of page, the result and how long it took. No page address, IP address, browser or account.',
          'The privacy page now says this.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'আমাদের সার্ভার লগে আরও কম তথ্য থাকে',
        fixed: [
          'আমাদের সার্ভার এখন প্রতিটি ভিজিটের জন্য লাইন লেখে না। শুধু ব্যর্থ অনুরোধ লেখা হয়, আর তাতে থাকে কেবল পাতার ধরন, ফলাফল ও কত সময় লেগেছে। কোনো পেজের ঠিকানা, আইপি ঠিকানা, ব্রাউজার বা অ্যাকাউন্ট থাকে না।',
          'গোপনীয়তা পাতায় এখন এটি লেখা আছে।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.24',
    date: '2026-11-24',
    text: {
      en: {
        title: 'Naseeh is steadier and more careful',
        fixed: [
          'If the AI companion is slow to answer, the app now stops waiting after a few seconds and shows the usual plain message instead.',
          'Saving your own AI key is now limited to a few times an hour.',
          'The weekly reflection now only uses your own numbers.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'নাসীহ এখন আরও স্থিতিশীল ও সতর্ক',
        fixed: [
          'এআই সঙ্গী উত্তর দিতে দেরি করলে অ্যাপ এখন কয়েক সেকেন্ড পরে অপেক্ষা থামিয়ে সাধারণ বার্তাটি দেখায়।',
          'নিজের এআই কী সংরক্ষণ এখন ঘণ্টায় কয়েকবারের মধ্যে সীমিত।',
          'সাপ্তাহিক প্রতিফলনে এখন শুধু আপনার নিজের সংখ্যাগুলো ব্যবহার হয়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.23',
    date: '2026-11-20',
    text: {
      en: {
        title: 'A small limit on zikr suggestions',
        fixed: [
          "You can now send up to five zikr or dua suggestions a day. This keeps the review team's inbox calm so each suggestion gets a careful look.",
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'যিকর প্রস্তাবে সামান্য সীমা',
        fixed: [
          'আপনি এখন দিনে পাঁচটি পর্যন্ত যিকর বা দোয়ার প্রস্তাব পাঠাতে পারবেন। এতে পর্যালোচনা দলের ইনবক্স শান্ত থাকে এবং প্রতিটি প্রস্তাব যত্ন নিয়ে দেখা যায়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.22',
    date: '2026-11-20',
    text: {
      en: {
        title: 'Your private notes are better protected',
        fixed: [
          'Private Rayhanah notes and your own saved AI key are now locked to your account, so they cannot be opened if copied somewhere else.',
          'If a private note ever cannot be read, the app now stops instead of replacing it with a blank one.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'আপনার ব্যক্তিগত নোট আরও ভালোভাবে সুরক্ষিত',
        fixed: [
          'রায়হানার ব্যক্তিগত নোট এবং আপনার নিজের সংরক্ষিত AI কী এখন আপনার অ্যাকাউন্টের সাথে বাঁধা, তাই অন্য কোথাও কপি করলে তা খোলা যাবে না।',
          'কোনো ব্যক্তিগত নোট কখনো পড়া না গেলে অ্যাপ এখন সেটি ফাঁকা নোট দিয়ে বদলে না দিয়ে থেমে যায়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.21',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Your first day is now counted correctly in the Americas',
        fixed: [
          'If you started using the app in the evening in a place west of Greenwich, such as the Americas, the first day could be skipped when counting missed prayers. It now starts from your own first day.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'আমেরিকা অঞ্চলে আপনার প্রথম দিন এখন ঠিকভাবে গণনা হয়',
        fixed: [
          'গ্রিনিচের পশ্চিমে, যেমন আমেরিকায়, সন্ধ্যায় অ্যাপ ব্যবহার শুরু করলে ছুটে যাওয়া নামাজ গোনার সময় প্রথম দিনটি বাদ পড়তে পারত। এখন আপনার নিজের প্রথম দিন থেকেই গণনা শুরু হয়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.20',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Your charts and kaza pages load faster for long histories',
        fixed: [
          'The missed-prayer chart, the kaza insights and the rest-day check now do their sums more efficiently, so they stay quick even after years of use.',
          'Every number shown is the same as before. Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'দীর্ঘ ইতিহাস থাকলেও আপনার চার্ট ও কাজা পাতা দ্রুত খোলে',
        fixed: [
          'ছুটে যাওয়া নামাজের চার্ট, কাজার অন্তর্দৃষ্টি এবং বিশ্রামের দিনের যাচাই এখন আরও দক্ষভাবে হিসাব করে, তাই বছরের পর বছর ব্যবহারের পরেও দ্রুত থাকে।',
          'দেখানো প্রতিটি সংখ্যা আগের মতোই। আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.19',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Donation records are no longer erased for good',
        fixed: [
          'When an administrator removes a donation entry, the record is now kept with who removed it and when, instead of disappearing. It stays hidden from every list and total.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'অনুদানের রেকর্ড আর চিরতরে মুছে যায় না',
        fixed: [
          'কোনো প্রশাসক অনুদানের এন্ট্রি সরালে এখন রেকর্ডটি হারিয়ে না গিয়ে কে কখন সরিয়েছেন সেই তথ্যসহ রাখা হয়। এটি সব তালিকা ও মোট থেকে লুকানো থাকে।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.18',
    date: '2026-11-17',
    text: {
      en: {
        title: 'A few lists now have sensible limits',
        fixed: [
          'Your zikr list can hold up to 200 names, your waiting friend requests up to 100, and your blocked list up to 500. These are far above normal use. If you ever reach one, the app tells you plainly.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'কয়েকটি তালিকার এখন যুক্তিসঙ্গত সীমা আছে',
        fixed: [
          'আপনার যিকিরের তালিকায় সর্বোচ্চ ২০০টি নাম, অপেক্ষমাণ বন্ধুর অনুরোধ সর্বোচ্চ ১০০টি এবং ব্লক তালিকায় সর্বোচ্চ ৫০০ জন থাকতে পারে। এগুলো স্বাভাবিক ব্যবহারের চেয়ে অনেক বেশি। কখনো সীমায় পৌঁছালে অ্যাপ স্পষ্ট করে জানাবে।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.17',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Deleting your account now clears more',
        fixed: [
          'When you delete your account, the network address saved with a donation is now removed, and anyone who had linked you as their partner no longer points to you.',
          'If something goes wrong part-way through deleting, your account stays so you can simply delete again and finish.',
          'The privacy page now says this.',
        ],
      },
      bn: {
        title: 'অ্যাকাউন্ট মুছলে এখন আরও কিছু মুছে যায়',
        fixed: [
          'আপনি অ্যাকাউন্ট মুছলে দানের সঙ্গে সংরক্ষিত নেটওয়ার্ক ঠিকানা এখন মুছে ফেলা হয়, আর যিনি আপনাকে সঙ্গী হিসেবে যুক্ত করেছিলেন তাঁর প্রোফাইল আর আপনার দিকে নির্দেশ করে না।',
          'মুছে ফেলার মাঝপথে কোনো সমস্যা হলে আপনার অ্যাকাউন্ট থেকে যায়, যাতে আপনি আবার মুছে সম্পন্ন করতে পারেন।',
          'গোপনীয়তা পাতায় এখন এ কথা লেখা আছে।',
        ],
      },
    },
  },
  {
    version: '5.190.16',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Retried saves are now recognised in more places',
        fixed: [
          'If a save reached our server but the reply was lost, and the app tried again, a few kinds of saves could be applied twice. Paying back a missed prayer, adding to your hifz, reviewing a hifz entry and correcting a day of zikr are now protected the same way as your other counts.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'আবার পাঠানো সংরক্ষণ এখন আরও জায়গায় চিনে নেওয়া হয়',
        fixed: [
          'কোনো সংরক্ষণ আমাদের সার্ভারে পৌঁছালেও উত্তর হারিয়ে গেলে এবং অ্যাপ আবার চেষ্টা করলে কয়েক ধরনের সংরক্ষণ দুইবার প্রযুক্ত হতে পারত। ছুটে যাওয়া নামাজ পূরণ করা, হিফয যোগ করা, হিফযের পুনরাবৃত্তি লেখা এবং কোনো দিনের যিকির সংশোধন এখন আপনার অন্য গণনার মতোই সুরক্ষিত।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.15',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Friend requests, zikr renames and donation totals are safer',
        fixed: [
          'Accepting two friend requests at the same moment can no longer go past the 50-friend limit, and a request can no longer end up half accepted.',
          'Renaming a zikr now moves its name, total and history together, so a problem part-way cannot leave them apart.',
          'Behind the scenes, verifying or removing a donation now updates the public total at the same time as the donation itself.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'বন্ধুর অনুরোধ, যিকিরের নাম বদল ও অনুদানের মোট এখন আরও নিরাপদ',
        fixed: [
          'একই মুহূর্তে দুটি বন্ধুর অনুরোধ গ্রহণ করলেও এখন ৫০ বন্ধুর সীমা ছাড়ানো যায় না, আর কোনো অনুরোধ অর্ধেক গৃহীত অবস্থায় থেকে যায় না।',
          'যিকিরের নাম বদলালে এখন নাম, মোট সংখ্যা ও ইতিহাস একসঙ্গে সরে যায়, তাই মাঝপথে সমস্যা হলে সেগুলো আলাদা হয়ে পড়ে না।',
          'পর্দার আড়ালে, কোনো অনুদান যাচাই বা মুছে ফেললে এখন অনুদানের সঙ্গেই প্রকাশ্য মোটও একসঙ্গে হালনাগাদ হয়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.14',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Rayhanah can no longer start two cycles at once',
        fixed: [
          'If you tapped "My period started" twice quickly, or on two devices at the same moment, Rayhanah could end up with two cycles open at once. Only one can be open now, and you get a clear message if one is already running.',
          'Restoring a backup that held two open cycles keeps the most recent one.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'রায়হানায় এখন একসঙ্গে দুটি চক্র শুরু হতে পারে না',
        fixed: [
          '"আমার মাসিক শুরু হয়েছে" দ্রুত দুইবার চাপলে বা একই সময়ে দুই ডিভাইস থেকে চাপলে রায়হানায় একসঙ্গে দুটি চক্র চালু থাকতে পারত। এখন একটিই চালু থাকতে পারে, আর একটি চলমান থাকলে স্পষ্ট বার্তা দেখানো হয়।',
          'দুটি চালু চক্র থাকা ব্যাকআপ পুনরুদ্ধার করলে সবচেয়ে সাম্প্রতিকটি রাখা হয়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.13',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Restoring a backup is now safer',
        fixed: [
          'When you restore a backup file, the app now checks every date and number in it first, and leaves out anything that makes no sense instead of saving it.',
          'A restore now happens all at once. If something goes wrong part-way, your records stay exactly as they were, instead of being left half replaced.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'ব্যাকআপ পুনরুদ্ধার এখন আরও নিরাপদ',
        fixed: [
          'ব্যাকআপ ফাইল পুনরুদ্ধারের সময় অ্যাপ এখন তার প্রতিটি তারিখ ও সংখ্যা আগে যাচাই করে, এবং যা অর্থহীন তা সংরক্ষণ না করে বাদ দেয়।',
          'পুনরুদ্ধার এখন একসঙ্গে সম্পন্ন হয়। মাঝপথে কিছু ভুল হলে আপনার হিসাব ঠিক আগের মতোই থাকে, অর্ধেক বদলানো অবস্থায় পড়ে থাকে না।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.12',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Signing out now warns you about changes that are not saved yet',
        fixed: [
          'If you had counts or prayer updates that were still waiting to be saved and you signed out, they were lost without telling you what. The sign-out screen now shows what is waiting and offers to save it first.',
          'If it cannot be saved because you are offline, you can try again, cancel, or sign out anyway.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'সাইন আউটের সময় এখন সংরক্ষিত না হওয়া পরিবর্তনের কথা জানানো হয়',
        fixed: [
          'সংরক্ষণের অপেক্ষায় থাকা গণনা বা নামাজের পরিবর্তন থাকা অবস্থায় সাইন আউট করলে সেগুলো কী ছিল না জানিয়েই হারিয়ে যেত। এখন সাইন আউটের পর্দায় কী অপেক্ষা করছে তা দেখানো হয় এবং আগে সেগুলো সংরক্ষণ করার সুযোগ দেওয়া হয়।',
          'ইন্টারনেট না থাকায় সংরক্ষণ করা না গেলে আপনি আবার চেষ্টা করতে পারেন, বাতিল করতে পারেন, অথবা তবুও সাইন আউট করতে পারেন।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.11',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Changes you make offline are no longer lost when the server is busy',
        fixed: [
          'If you marked a prayer or logged something while offline, and the server was busy or briefly unavailable when the app tried to send it, that change could be lost. It is now kept and sent again by itself after a short wait.',
          'If your changes stay unsent for a while, you now see a calm message, and it goes away once everything is saved.',
          'A prayer update that can never be saved now tells you, so you can mark it again.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'অফলাইনে করা পরিবর্তন সার্ভার ব্যস্ত থাকলেও আর হারাবে না',
        fixed: [
          'অফলাইনে থাকার সময় কোনো নামাজ চিহ্নিত করলে বা কিছু লিখলে, পাঠানোর সময় সার্ভার ব্যস্ত থাকলে বা কিছুক্ষণ না পাওয়া গেলে সেই পরিবর্তন হারিয়ে যেতে পারত। এখন তা রেখে দেওয়া হয় এবং অল্প অপেক্ষার পর নিজে থেকেই আবার পাঠানো হয়।',
          'আপনার পরিবর্তন কিছুক্ষণ পাঠানো না গেলে এখন একটি শান্ত বার্তা দেখা যায়, আর সব সংরক্ষিত হয়ে গেলে তা সরে যায়।',
          'কোনো নামাজের পরিবর্তন কখনোই সংরক্ষণ করা না গেলে এখন তা জানানো হয়, যাতে আপনি আবার চিহ্নিত করতে পারেন।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.10',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Your missed-prayer count is safer after a long break',
        fixed: [
          'When you open the app after days away, it counts the prayers you did not mark. If something went wrong while it was counting, those days could be skipped for good. It now counts in steps and only moves on when each step is saved, so it picks up where it stopped.',
          'If the counting fails, your prayer pages still open normally and it tries again next time.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'দীর্ঘ বিরতির পর কাজা নামাজের হিসাব এখন আরও নিরাপদ',
        fixed: [
          'কয়েক দিন পর অ্যাপ খুললে আপনি যে নামাজগুলো চিহ্নিত করেননি, অ্যাপ তা গুনে নেয়। গুনতে গিয়ে কিছু ভুল হলে সেই দিনগুলো চিরতরে বাদ পড়ে যেতে পারত। এখন ধাপে ধাপে গোনা হয় এবং প্রতিটি ধাপ সংরক্ষিত হলেই পরেরটিতে যাওয়া হয়, তাই যেখানে থেমেছিল সেখান থেকেই আবার শুরু হয়।',
          'গণনা ব্যর্থ হলেও আপনার নামাজের পাতা স্বাভাবিকভাবেই খোলে এবং পরের বার আবার চেষ্টা করা হয়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.9',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Missed prayers are no longer counted twice',
        fixed: [
          'If you marked a prayer as missed with a fast double tap, or from two devices at the same moment, it could be added to your kaza count more than once. It is now counted once.',
          'Marking a prayer on a day that has no record yet could sometimes fail with an error. That is fixed.',
          'Nothing in your saved records was changed. If an earlier double count is in your kaza total, you can still correct it with Set exact count.',
        ],
      },
      bn: {
        title: 'কাজা নামাজ আর দুইবার গণনা হবে না',
        fixed: [
          'দ্রুত দুইবার চাপ দিয়ে বা একই সময়ে দুই ডিভাইস থেকে কোনো নামাজ ছুটে গেছে বলে চিহ্নিত করলে তা আপনার কাজার হিসাবে একাধিকবার যোগ হতে পারত। এখন একবারই গণনা হয়।',
          'যে দিনের কোনো রেকর্ড এখনো নেই সেই দিনে নামাজ চিহ্নিত করতে গিয়ে কখনো কখনো ত্রুটি আসত। তা ঠিক করা হয়েছে।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি। আগের কোনো দ্বিগুণ গণনা কাজার মোটে থেকে থাকলে “সঠিক সংখ্যা সেট করুন” দিয়ে তা ঠিক করে নিতে পারবেন।',
        ],
      },
    },
  },
  {
    version: '5.190.8',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Zikr counts are no longer lost at the start of a new day',
        fixed: [
          'If the day changed (at Fajr by default) while some of your zikr taps were still waiting to be sent, those taps could disappear. They are now sent as the day they were counted on.',
          'If your device date was wrong, your taps used to vanish. They are now kept, and you are asked to fix the date. If a count can never be saved, you are now told how many were affected.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'নতুন দিন শুরুর সময় যিকিরের গণনা আর হারাবে না',
        fixed: [
          'পাঠানোর অপেক্ষায় থাকা যিকিরের গণনা থাকতে দিন বদলে গেলে (ডিফল্টে ফজরে) সেই গণনা হারিয়ে যেতে পারত। এখন সেগুলো যে দিনে গণনা হয়েছিল সেই দিনেই পাঠানো হয়।',
          'ডিভাইসের তারিখ ভুল থাকলে আপনার গণনা আগে হারিয়ে যেত। এখন তা রেখে দেওয়া হয় এবং তারিখ ঠিক করতে বলা হয়। কোনো গণনা কখনোই সংরক্ষণ করা না গেলে এখন জানানো হয় কতগুলো গণনা প্রভাবিত হয়েছে।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.7',
    date: '2026-11-17',
    text: {
      en: {
        title: 'Zikr counts are safer when you close the app',
        fixed: [
          'If you closed the tab or app right after counting, the same zikr could be counted twice the next time you opened it. Your taps are now saved to your device before they are sent, so they are counted once.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'অ্যাপ বন্ধ করলেও যিকিরের গণনা এখন আরও নিরাপদ',
        fixed: [
          'গণনার ঠিক পরে ট্যাব বা অ্যাপ বন্ধ করলে পরের বার খুললে একই যিকির দুইবার গণনা হতে পারত। এখন আপনার গণনা পাঠানোর আগেই ডিভাইসে সংরক্ষণ করা হয়, তাই তা একবারই গণনা হবে।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.6',
    date: '2026-11-16',
    text: {
      en: {
        title: 'Buttons now match what you see',
        fixed: [
          'Several buttons now have names that match the words drawn on them, such as the days in the week strips and the zikr shortcuts on Home. This helps voice control (say what you see) and screen readers.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'বোতামের নাম এখন পর্দায় যা দেখেন তার সঙ্গে মেলে',
        fixed: [
          'সপ্তাহের দিনের সারি এবং হোমের যিকিরের শর্টকাটের মতো কয়েকটি বোতামের নাম এখন তাতে লেখা শব্দের সঙ্গে মেলে। এতে ভয়েস কন্ট্রোল (যা দেখছেন তা বলুন) ও স্ক্রিন রিডারে সুবিধা হয়।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.5',
    date: '2026-11-16',
    text: {
      en: {
        title: 'Behind-the-scenes check for your records',
        fixed: [
          'We added a private check that helps us find any prayer records that an earlier wrong device date may have affected, so we can look after them properly.',
          'Nothing you see in the app changes, and nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'আপনার হিসাবের জন্য পর্দার আড়ালে একটি যাচাই',
        fixed: [
          'আগে ডিভাইসের তারিখ ভুল থাকার কারণে যে নামাজের হিসাবগুলো প্রভাবিত হয়ে থাকতে পারে, সেগুলো খুঁজে বের করার জন্য আমরা একটি ব্যক্তিগত যাচাই যোগ করেছি, যাতে সেগুলোর যত্ন নেওয়া যায়।',
          'অ্যাপে আপনি যা দেখেন তাতে কোনো পরিবর্তন নেই, এবং আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.4',
    date: '2026-11-16',
    text: {
      en: {
        title: 'A clear message when your device date is wrong',
        fixed: [
          'If the date on your device is wrong, Bustandeen now tells you, instead of leaving screens empty or a count unsaved. Set the date and time on your device to automatic and it works as before.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'ডিভাইসের তারিখ ভুল থাকলে এখন পরিষ্কার বার্তা',
        fixed: [
          'আপনার ডিভাইসের তারিখ ভুল থাকলে বুস্তানদীন এখন তা জানিয়ে দেয়। আগে পর্দা খালি থাকত বা গণনা সংরক্ষণ হতো না, কিছুই বলা হতো না। ডিভাইসের তারিখ ও সময় স্বয়ংক্রিয় করে নিলে সব আগের মতোই চলবে।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.3',
    date: '2026-11-16',
    text: {
      en: {
        title: 'A safety fix behind the scenes',
        fixed: [
          "The server now ignores any extra information sent along with a request that it did not ask for. This is a security tightening for the app's administrators.",
          'Nothing you see in the app changes, and nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'পর্দার আড়ালে একটি নিরাপত্তা সংশোধন',
        fixed: [
          'অনুরোধের সঙ্গে সার্ভারের চাওয়া হয়নি এমন বাড়তি তথ্য এলে সার্ভার এখন সেটি উপেক্ষা করে। এটি অ্যাপের প্রশাসকদের জন্য একটি নিরাপত্তা জোরদার করা।',
          'অ্যাপে আপনি যা দেখেন তাতে কোনো পরিবর্তন নেই, এবং আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.2',
    date: '2026-11-16',
    text: {
      en: {
        title: 'Zikr and Quran saves can no longer count twice',
        fixed: [
          'If saving your zikr or Quran reading failed part-way and the app tried again, the same count could be added twice. A save now either goes through completely or not at all, so your totals stay true to what you did.',
          'Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'যিকির ও কুরআনের হিসাব আর দুইবার গণনা হবে না',
        fixed: [
          'যিকির বা কুরআন পড়ার হিসাব সংরক্ষণ মাঝপথে ব্যর্থ হলে এবং অ্যাপ আবার চেষ্টা করলে একই গণনা দুইবার যোগ হতে পারত। এখন একটি সংরক্ষণ হয় পুরোপুরি হবে, নয়তো মোটেই হবে না। তাই আপনার মোট সংখ্যা আপনি যা করেছেন তা-ই থাকবে।',
          'আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.1',
    date: '2026-11-16',
    text: {
      en: {
        title: 'Safety fixes for your records',
        fixed: [
          'If the date on your device is off by more than a day or two, the server no longer accepts it as today. This keeps your prayer and zikr records from being counted under a wrong day. Set the right date and time on your device and it works as before.',
          'When saving a zikr count fails, it is no longer added to your lifetime total without being added to that day.',
          'Several security fixes behind the scenes. Nothing in your saved records was changed.',
        ],
      },
      bn: {
        title: 'আপনার হিসাবের নিরাপত্তায় কিছু সংশোধন',
        fixed: [
          'আপনার ডিভাইসের তারিখ এক-দুই দিনের বেশি ভুল থাকলে সার্ভার আর সেটিকে আজকের তারিখ হিসেবে গ্রহণ করে না। এতে আপনার নামাজ ও যিকিরের হিসাব ভুল দিনে গণনা হওয়া থেকে রক্ষা পায়। ডিভাইসে সঠিক তারিখ ও সময় ঠিক করে নিলে সব আগের মতোই চলবে।',
          'যিকিরের গণনা সংরক্ষণ ব্যর্থ হলে সেটি আর সেই দিনের হিসাবে যোগ না হয়ে মোট সংখ্যায় যোগ হয় না।',
          'ভেতরে কিছু নিরাপত্তা সংশোধন করা হয়েছে। আপনার সংরক্ষিত কোনো হিসাব বদলানো হয়নি।',
        ],
      },
    },
  },
  {
    version: '5.190.0',
    date: '2026-10-18',
    text: {
      en: {
        title: 'Your Journey, suhoor and iftar times, and a better calendar download',
        added: [
          'A new Journey page in the menu: one card for each of Salat, Zikr, Quran and Fasting since your last fresh start, and a reset tracker that shows how many times you reset each one, and when.',
          'Zikr, Quran and Fasting analytics have a Journey tab too. Salat Journey also lists your Kaza debt resets.',
          'You can now reset your Kaza debt from the main Settings as well. It is never part of "Reset all stats".',
          "Prayer Times now shows when suhoor ends and when iftar is, for today's fast or, after Maghrib, for tomorrow's.",
          'Calendar download: choose to shade the weekend and pick its days, add lines for notes, and turn on a guide if you want one.',
        ],
        fixed: [
          'The Library calendar is now called Bustandeen Calendar.',
          'After the best time for Isha, Home now says the best time has passed and until when Isha is still valid.',
          'Friday and other special-day cards now always sit right under the prayer times on Home.',
          'When the Hijri calendar comes first, its dates use our heading font, on screen and in the PDF.',
          'The printed calendar only says "no holidays" when government holidays are included, and leaves the list out when nothing is included. The moon note is now in the "Before you save" message.',
          'The calendar screen shows the next 3 months instead of the next 30 days.',
          'Your Appearance choice (light, dark, system or daylight) now follows you to your other devices.',
        ],
      },
      bn: {
        title: 'আপনার যাত্রা, সেহরি ও ইফতারের সময়, আর আরও ভালো ক্যালেন্ডার ডাউনলোড',
        added: [
          'মেনুতে নতুন "যাত্রা" পাতা: শেষ নতুন শুরুর পর থেকে নামাজ, যিকির, কুরআন ও রোজার জন্য একটি করে কার্ড, আর রিসেটের হিসাব: কোনটি কতবার, কবে রিসেট করেছেন।',
          'যিকির, কুরআন ও রোজার বিশ্লেষণেও এখন "যাত্রা" ট্যাব আছে। নামাজের যাত্রায় কাযা ঋণ রিসেটও দেখা যায়।',
          'এখন মূল সেটিংস থেকেও কাযা ঋণ রিসেট করা যায়। এটি কখনো "সব হিসাব রিসেট"-এর অংশ নয়।',
          'নামাজের সময় পাতায় এখন সেহরির শেষ সময় ও ইফতারের সময় দেখা যায়: আজকের রোজার, আর মাগরিবের পর আগামীকালের রোজার।',
          'ক্যালেন্ডার ডাউনলোড: সাপ্তাহিক ছুটি রাঙানো ও তার দিন বেছে নেওয়া, নোটের জন্য লাইন, আর চাইলে নির্দেশিকা।',
        ],
        fixed: [
          'লাইব্রেরির ক্যালেন্ডারের নাম এখন Bustandeen ক্যালেন্ডার।',
          'এশার উত্তম সময় পেরিয়ে গেলে হোমে এখন লেখা থাকে উত্তম সময় পেরিয়ে গেছে, আর কখন পর্যন্ত আদায় করা যায়।',
          'জুমা ও অন্যান্য বিশেষ দিনের কার্ড এখন হোমে সবসময় নামাজের সময়ের ঠিক নিচে থাকে।',
          'হিজরি ক্যালেন্ডার প্রথমে থাকলে তার তারিখ আমাদের শিরোনামের ফন্টে দেখায়, পর্দায় ও PDF-এ।',
          'ছাপা ক্যালেন্ডারে "কোনো ছুটি নেই" লেখা থাকে শুধু সরকারি ছুটি যুক্ত করলে, আর কিছুই যুক্ত না করলে তালিকাটি থাকে না। চাঁদ নিয়ে নোটটি এখন "সংরক্ষণের আগে" বার্তায়।',
          'ক্যালেন্ডার পাতায় আগামী ৩০ দিনের বদলে আগামী ৩ মাস দেখা যায়।',
          'আপনার চেহারার পছন্দ (লাইট, ডার্ক, সিস্টেম বা দিনের আলো) এখন আপনার অন্য ডিভাইসেও যায়।',
        ],
      },
    },
  },
  {
    version: '5.189.0',
    date: '2026-10-18',
    text: {
      en: {
        title: 'Print your Ramadan: three sheets',
        added: [
          'Every Ramadan calendar now prints one of three A4 pages: the timetable with the Laylat al-Qadr duʿā and a Zakat al-Fitr reminder, the timetable with boxes for your prayers, tarawih, Quran and nafl, or a Ramadan checklist. Each in colour or black and white.',
          'The odd nights of the last ten are marked with a star, and the page shows your shortest and longest fast.',
          'All the notes about dates and times are now in one place on the page, so the printed sheet stays clean.',
        ],
      },
      bn: {
        title: 'আপনার রমজান প্রিন্ট করুন: তিনটি পাতা',
        added: [
          'প্রতিটি রমজান ক্যালেন্ডার এখন তিন ধরনের A4 পাতা প্রিন্ট করে: লাইলাতুল কদরের দোয়া ও সাদাকাতুল ফিতরের কথাসহ সময়সূচি, নামাজ, তারাবীহ, কুরআন ও নফলের ঘরসহ সময়সূচি, অথবা রমজান চেকলিস্ট। প্রতিটি রঙিন বা সাদা-কালো।',
          'শেষ দশকের বেজোড় রাত তারকা চিহ্নে দেখানো হয়, আর পাতায় সবচেয়ে ছোট ও সবচেয়ে বড় রোজার সময় দেখা যায়।',
          'তারিখ ও সময়ের সব ব্যাখ্যা এখন পাতার এক জায়গায়, তাই প্রিন্ট করা পাতা পরিষ্কার থাকে।',
        ],
      },
    },
  },
  {
    version: '5.188.1',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Prayer times follow your saved place',
        fixed: [
          "If you saved a place in a country the app has no usual method for, such as Kenya, the default prayer-time method came from your phone's country. It now uses the same worldwide default as our website. A method you chose yourself never changes.",
          'More places in Kazakhstan, the United States, Canada and Spain now get their country’s usual method.',
          'The "Usual in" label now names the country of your saved place.',
        ],
      },
      bn: {
        title: 'নামাজের সময় এখন আপনার সংরক্ষিত স্থান অনুযায়ী',
        fixed: [
          'যে দেশের প্রচলিত হিসাব পদ্ধতি অ্যাপে নেই (যেমন কেনিয়া), সেখানকার স্থান সংরক্ষণ করলে নামাজের সময়ের পদ্ধতি আপনার ফোনের দেশ অনুযায়ী ঠিক হতো। এখন আমাদের ওয়েবসাইটের মতোই বিশ্বব্যাপী পদ্ধতি ব্যবহার হয়। আপনি নিজে যে পদ্ধতি বেছে নিয়েছেন, তা কখনো বদলায় না।',
          'কাজাখস্তান, যুক্তরাষ্ট্র, কানাডা ও স্পেনের আরও অনেক স্থান এখন নিজ দেশের প্রচলিত পদ্ধতি পায়।',
          '"প্রচলিত" লেবেলে এখন আপনার সংরক্ষিত স্থানের দেশের নাম দেখায়।',
        ],
      },
    },
  },
  {
    version: '5.188.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Adjust the Ramadan calendar for your area',
        added: [
          "Did Ramadan begin a day earlier or later where you live? On the website's Ramadan calendars you can now move the month by one day. Sehri and iftar times stay the same; only the fast numbers move, and your printed sheet follows. Your choice is kept on your device.",
        ],
      },
      bn: {
        title: 'আপনার এলাকার জন্য রমজান ক্যালেন্ডার মিলিয়ে নিন',
        added: [
          'আপনার এলাকায় রমজান কি এক দিন আগে বা পরে শুরু হয়েছে? ওয়েবসাইটের রমজান ক্যালেন্ডারে এখন মাসটি এক দিন সরিয়ে নেওয়া যায়। সেহরি ও ইফতারের সময় একই থাকে, শুধু রোজার নম্বর সরে যায়, আর প্রিন্ট করা শিটেও তা-ই আসে। আপনার পছন্দ আপনার ডিভাইসেই থাকে।',
        ],
      },
    },
  },
  {
    version: '5.187.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'A Ramadan timetable for your own town',
        added: [
          "The Ramadan page can now download this Ramadan's sehri and iftar timetable for your saved location, as one A4 page. It works for any town, even without internet once the app is open.",
          'The Ramadan calendars on the website now point to the app when your town has no page of its own.',
        ],
      },
      bn: {
        title: 'আপনার নিজের এলাকার রমজানের সময়সূচি',
        added: [
          'রমজানের পাতা থেকে এখন আপনার সেভ করা অবস্থানের জন্য এবারের রমজানের সাহরি ও ইফতারের সময়সূচি এক পাতার A4-এ ডাউনলোড করা যায়। যেকোনো এলাকার জন্য চলে, অ্যাপ খোলা থাকলে ইন্টারনেট ছাড়াও।',
          'ওয়েবসাইটের রমজান ক্যালেন্ডারে আপনার এলাকার আলাদা পাতা না থাকলে এখন অ্যাপে যাওয়ার পথ দেখানো হয়।',
        ],
      },
    },
  },
  {
    version: '5.186.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Malaysia: every prayer time matches JAKIM',
        fixed: [
          "In Malaysia, Dhuhr, Asr and Isha now never begin before JAKIM's official times, and sunrise never comes after JAKIM's syuruk. Before, they could be up to 3 minutes off.",
        ],
      },
      bn: {
        title: 'মালয়েশিয়া: প্রতিটি নামাজের সময় এখন JAKIM অনুযায়ী',
        fixed: [
          'মালয়েশিয়ায় যোহর, আসর ও ইশা এখন কখনো JAKIM-এর সরকারি সময়ের আগে শুরু হয় না, আর সূর্যোদয় কখনো JAKIM-এর সূর্যোদয়ের সময়ের পরে আসে না। আগে এগুলো সর্বোচ্চ ৩ মিনিট এদিক-ওদিক হতে পারত।',
        ],
      },
    },
  },
  {
    version: '5.184.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Calendars follow the moon sighting sooner',
        added: [
          "When a moon-sighting announcement is entered, the website's Ramadan calendars and timetables now update within about 15 minutes, instead of waiting for the monthly update.",
        ],
      },
      bn: {
        title: 'চাঁদ দেখার ঘোষণার পর ক্যালেন্ডার আরও দ্রুত হালনাগাদ',
        added: [
          'চাঁদ দেখার ঘোষণা যোগ করার পর ওয়েবসাইটের রমজান ক্যালেন্ডার ও সময়সূচি এখন প্রায় ১৫ মিনিটের মধ্যেই হালনাগাদ হয়, মাসিক হালনাগাদের অপেক্ষা করতে হয় না।',
        ],
      },
    },
  },
  {
    version: '5.183.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Ramadan nights in the right place',
        fixed: [
          'A Ramadan night comes before its day: the 21st night begins at iftar of the 20th fast. After iftar, tarawih now counts for the coming night, and the Ramadan page shows which night it is.',
          'The last ten nights card now appears from iftar of the 20th fast, and on odd nights it says so.',
        ],
      },
      bn: {
        title: 'রমজানের রাত এখন সঠিক জায়গায়',
        fixed: [
          'রমজানের রাত আসে তার দিনের আগে: ২১তম রাত শুরু হয় ২০তম রোজার ইফতারে। ইফতারের পর তারাবীহ এখন আসন্ন রাতের হিসেবে গোনা হয়, আর রমজানের পাতায় দেখা যায় এটি কোন রাত।',
          'শেষ দশ রাতের কার্ড এখন ২০তম রোজার ইফতার থেকেই দেখা যায়, আর বেজোড় রাতে তা জানিয়ে দেয়।',
        ],
      },
    },
  },
  {
    version: '5.182.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Iftar is labelled "Iftar (Maghrib)"',
        fixed: [
          'The Fasting page and Home now say "Iftar (Maghrib)", like the Ramadan page.',
          "In Prayer time settings, a short line tells you when your country's times are matched to its published timetable and kept on the safe side.",
        ],
      },
      bn: {
        title: 'ইফতার এখন "ইফতার (মাগরিব)" নামে',
        fixed: [
          'রোজার পাতা আর হোমে এখন "ইফতার (মাগরিব)" লেখা থাকে, রমজানের পাতার মতোই।',
          'নামাজের সময়ের সেটিংসে একটি ছোট লাইন জানায়, কখন আপনার দেশের সময় সেখানকার প্রকাশিত সময়সূচির সঙ্গে মিলিয়ে নিরাপদ দিকে রাখা হয়েছে।',
        ],
      },
    },
  },
  {
    version: '5.181.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Sehri and iftar checked in nine more countries',
        fixed: [
          'We compared our times with the timetables published in Turkey, Singapore, Indonesia, Saudi Arabia, Qatar, the UAE, Egypt, Morocco and the UK. Where ours ended sehri a little later or put iftar a little earlier, we moved them by a few minutes, so they are now on the safe side.',
          'Morocco now uses its own way of finding Fajr and Maghrib, as the Ministry of Habous does. The Ramadan calendar pages of these countries say which timetable they were checked against.',
        ],
      },
      bn: {
        title: 'আরও নয়টি দেশে সেহরি ও ইফতার মিলিয়ে দেখা হয়েছে',
        fixed: [
          'তুরস্ক, সিঙ্গাপুর, ইন্দোনেশিয়া, সৌদি আরব, কাতার, আমিরাত, মিশর, মরক্কো ও যুক্তরাজ্যে প্রকাশিত সময়সূচির সঙ্গে আমাদের সময় মিলিয়ে দেখা হয়েছে। যেখানে সেহরি একটু দেরিতে শেষ হচ্ছিল বা ইফতার একটু আগে হচ্ছিল, সেখানে কয়েক মিনিট সরিয়ে নিরাপদ দিকে রাখা হয়েছে।',
          'মরক্কোতে এখন সেখানকার হাবুস মন্ত্রণালয়ের নিয়মেই ফজর ও মাগরিবের সময় হিসাব হয়। এসব দেশের রমজান ক্যালেন্ডার পাতায় লেখা থাকে কোন সময়সূচির সঙ্গে মেলানো হয়েছে।',
        ],
      },
    },
  },
  {
    version: '5.180.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Malaysia: Fajr matches JAKIM',
        fixed: [
          "In Malaysia, Fajr now follows JAKIM's timetable and never begins before JAKIM's Subuh. Before, it could show up to 12 minutes early.",
          "Sehri ends a little before Fajr and iftar is a little after sunset, so both stay on the safe side of JAKIM's times.",
        ],
      },
      bn: {
        title: 'মালয়েশিয়া: ফজর এখন জাকিমের সঙ্গে মিলিয়ে',
        fixed: [
          'মালয়েশিয়ায় ফজর এখন জাকিমের সময়সূচি অনুযায়ী, জাকিমের সুবহের আগে কখনো শুরু হয় না। আগে এটি ১২ মিনিট পর্যন্ত আগে দেখাতে পারত।',
          'সেহরি ফজরের একটু আগে শেষ হয় আর ইফতার সূর্যাস্তের একটু পরে, তাই দুটোই জাকিমের সময়ের নিরাপদ দিকে থাকে।',
        ],
      },
    },
  },
  {
    version: '5.179.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Bangladesh sehri and iftar match Islamic Foundation',
        fixed: [
          'In Bangladesh, suhoor now ends 3 minutes before Fajr and iftar is 3 minutes after sunset, matched to the Islamic Foundation Bangladesh timetable. The Fajr prayer time itself does not change. The app and the website show the same times.',
          'If you picked a different calculation method in Settings, your times stay as that method gives them.',
        ],
      },
      bn: {
        title: 'বাংলাদেশে সেহরি ও ইফতার ইসলামিক ফাউন্ডেশনের সঙ্গে মিলিয়ে',
        fixed: [
          'বাংলাদেশে সেহরি এখন শেষ হয় ফজরের ৩ মিনিট আগে, ইফতার সূর্যাস্তের ৩ মিনিট পরে, ইসলামিক ফাউন্ডেশন বাংলাদেশের সময়সূচির সঙ্গে মিলিয়ে। ফজরের নামাজের সময় বদলায়নি। অ্যাপ আর ওয়েবসাইটে একই সময় দেখায়।',
          'সেটিংসে অন্য হিসাব পদ্ধতি বেছে নিয়ে থাকলে আপনার সময় সেই পদ্ধতি অনুযায়ীই থাকবে।',
        ],
      },
    },
  },
  {
    version: '5.178.1',
    date: '2026-10-17',
    text: {
      en: {
        title: 'A second person for moon sightings',
        added: [
          "A second member of our team can now enter Bangladesh's moon sighting each month, so the Hijri dates and the Ramadan calendars never wait on one person. Every entry is recorded with who made it. Nothing changes in the app for you.",
        ],
      },
      bn: {
        title: 'চাঁদ দেখার তথ্যে আরও একজন',
        added: [
          'আমাদের দলের আরও একজন সদস্য এখন প্রতি মাসে বাংলাদেশের চাঁদ দেখার তথ্য দিতে পারবেন, তাই হিজরি তারিখ ও রমজান ক্যালেন্ডার কখনো একজনের অপেক্ষায় থাকবে না। প্রতিটি তথ্য কে দিয়েছেন তা লেখা থাকে। অ্যাপে আপনার জন্য কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.178.0',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Clearer Ramadan calendars',
        fixed: [
          "The Bangladesh Ramadan calendars now say why the first fast is 9 February: Bangladesh's latest moon sighting, not the Umm al-Qura calendar. When the committee announces Ramadan, the calendars follow its date.",
          'Every Ramadan calendar in the world now has a row for a possible 30th fast, on the page and on the printed sheet.',
          'Smaller towns in Bangladesh, like Tongi and Saidpur, now follow the same moon sighting as the district calendars.',
        ],
        added: [
          'Ramadan calendars outside Bangladesh now say which calculation method they use and remind you to follow your local masjid.',
          'The Ramadan countdown in the app now says what its expected date is based on.',
        ],
      },
      bn: {
        title: 'আরও স্পষ্ট রমজান ক্যালেন্ডার',
        fixed: [
          'বাংলাদেশের রমজান ক্যালেন্ডারে এখন লেখা থাকে প্রথম রোজা কেন ৯ ফেব্রুয়ারি: বাংলাদেশের সর্বশেষ চাঁদ দেখা অনুযায়ী, উম্মুল কুরা ক্যালেন্ডার অনুযায়ী নয়। কমিটি রমজানের ঘোষণা দিলে ক্যালেন্ডার সেই তারিখ অনুসরণ করবে।',
          'পৃথিবীর সব রমজান ক্যালেন্ডারে এখন সম্ভাব্য ৩০তম রোজার একটি সারি আছে, পাতায় ও ছাপা শিটে।',
          'টঙ্গী, সৈয়দপুরের মতো বাংলাদেশের ছোট শহরগুলো এখন জেলার ক্যালেন্ডারের মতোই একই চাঁদ দেখা অনুসরণ করে।',
        ],
        added: [
          'বাংলাদেশের বাইরের রমজান ক্যালেন্ডারে এখন লেখা থাকে কোন হিসাব পদ্ধতি ব্যবহার করা হয়েছে, আর স্থানীয় মসজিদ অনুসরণ করার কথা।',
          'অ্যাপের রমজান কাউন্টডাউনে এখন লেখা থাকে সম্ভাব্য তারিখটি কিসের ভিত্তিতে।',
        ],
      },
    },
  },
  {
    version: '5.177.1',
    date: '2026-10-17',
    text: {
      en: {
        title: 'Fewer false alarms from our status check',
        fixed: [
          'Our server check sometimes said the database was down for a moment at night when it was not. Nothing was lost and the app kept working; the check now waits for a quick reconnect before it raises an alarm.',
        ],
      },
      bn: {
        title: 'স্ট্যাটাস চেকে ভুল সতর্কতা কমেছে',
        fixed: [
          'রাতে আমাদের সার্ভার চেক মাঝে মাঝে বলত ডাটাবেস বন্ধ, যদিও তা চালু ছিল। কোনো তথ্য হারায়নি, অ্যাপও ঠিকমতো চলেছে। এখন চেকটি সতর্কতা দেওয়ার আগে দ্রুত আবার সংযোগের জন্য অপেক্ষা করে।',
        ],
      },
    },
  },
  {
    version: '5.177.0',
    date: '2026-10-16',
    text: {
      en: {
        title: 'A calmer printed calendar',
        added: [
          'Days that come every week or month are no longer written in every box. Mondays and Thursdays get a small ring, the White Days a small full moon, and Jumu\'ah is named once above the Friday column. The side of the page lists them once under "Every week and month".',
          '"Blank for writing" keeps the colour marks and the list of the month\'s days, so you still see which days are special. Only the names leave the boxes.',
          'The colour guide now shows a big 1 next to the first calendar and a small 2 next to the second, like the day boxes.',
        ],
        fixed: [
          'No Sunnah fast is marked on the two Eids or the days of Tashriq (11 to 13 Dhul Hijjah), when fasting is not allowed.',
        ],
      },
      bn: {
        title: 'আরও গোছানো ছাপা ক্যালেন্ডার',
        added: [
          'প্রতি সপ্তাহে বা প্রতি মাসে আসা দিনগুলো এখন আর প্রতিটি ঘরে লেখা থাকে না। সোম ও বৃহস্পতিবারে একটি ছোট বৃত্ত, আইয়ামুল বীযে একটি ছোট পূর্ণ চাঁদ, আর শুক্রবারের কলামের ওপরে একবার জুমু\'আহ লেখা থাকে। পাতার পাশে "প্রতি সপ্তাহে ও মাসে" অংশে এগুলো একবার করে লেখা থাকে।',
          '"লেখার জন্য ফাঁকা" বেছে নিলেও রঙের চিহ্ন আর মাসের দিনগুলোর তালিকা থাকে, তাই কোন দিন বিশেষ তা দেখা যায়। শুধু নামগুলো ঘর থেকে সরে যায়।',
          'রঙের নির্দেশিকায় এখন প্রথম ক্যালেন্ডারের পাশে বড় ১ আর দ্বিতীয়টির পাশে ছোট ২, ঠিক দিনের ঘরের মতো।',
        ],
        fixed: [
          'দুই ঈদ ও আইয়ামুত তাশরীকে (১১ থেকে ১৩ যুলহিজ্জাহ) রোজা রাখা নিষেধ, তাই এসব দিনে আর সুন্নাত রোজার চিহ্ন দেখানো হয় না।',
        ],
      },
    },
  },
  {
    version: '5.176.0',
    date: '2026-10-16',
    text: {
      en: {
        title: 'National days for more countries',
        added: [
          'The Islamic calendar now shows national days for Pakistan, India, Saudi Arabia, the UAE, Malaysia, Indonesia, Egypt, Türkiye, the United Kingdom, Germany, France, Italy, the Netherlands, Belgium, Sweden, Spain, Austria, Switzerland, Norway, Denmark, the United States, Canada and Australia, such as Independence Day or National Day.',
          'Calendar downloads in these countries include national days unless you turn them off.',
        ],
      },
      bn: {
        title: 'আরও দেশের জাতীয় দিবস',
        added: [
          'ইসলামী ক্যালেন্ডারে এখন পাকিস্তান, ভারত, সৌদি আরব, সংযুক্ত আরব আমিরাত, মালয়েশিয়া, ইন্দোনেশিয়া, মিসর, তুরস্ক, যুক্তরাজ্য, জার্মানি, ফ্রান্স, ইতালি, নেদারল্যান্ডস, বেলজিয়াম, সুইডেন, স্পেন, অস্ট্রিয়া, সুইজারল্যান্ড, নরওয়ে, ডেনমার্ক, যুক্তরাষ্ট্র, কানাডা ও অস্ট্রেলিয়ার জাতীয় দিবস দেখায়, যেমন স্বাধীনতা দিবস বা জাতীয় দিবস।',
          'এসব দেশে ক্যালেন্ডার ডাউনলোডে জাতীয় দিবস থাকে, চাইলে বন্ধ করে দিতে পারেন।',
        ],
      },
    },
  },
  {
    version: '5.175.0',
    date: '2026-10-16',
    text: {
      en: {
        title: 'Choose what your calendar download includes',
        added: [
          'When you download the Islamic calendar, choose what it lists: Islamic days, with Sunnah fasts and Fridays as extra choices, national days and, in Bangladesh, government holidays.',
          'Without government holidays you can download any year nearby, up to 12 months at a time. Government holidays are added by hand each year, so with them the download stays within last year to next year.',
          "Outside Bangladesh, ask for your country's holidays and national days with a short form, without leaving the calendar.",
          'Request a language on the Help site now opens a short form on the same page.',
          "The calendar's top card now shows the next Hijri month and when it begins: announced, or expected and able to move by a day with the moon sighting.",
        ],
        fixed: [
          'Without a saved location, the calendar now says plainly that its Hijri date changes at midnight, and that saving your location makes it change at Maghrib.',
        ],
      },
      bn: {
        title: 'ক্যালেন্ডার ডাউনলোডে কী থাকবে, আপনি বাছুন',
        added: [
          'ইসলামী ক্যালেন্ডার ডাউনলোডের সময় বাছুন কী থাকবে: ইসলামী দিন (সাথে চাইলে সুন্নাত রোজা ও শুক্রবার), জাতীয় দিবস এবং বাংলাদেশে সরকারি ছুটি।',
          'সরকারি ছুটি ছাড়া কাছাকাছি যেকোনো বছর ডাউনলোড করা যায়, একবারে সর্বোচ্চ ১২ মাস। সরকারি ছুটি প্রতি বছর হাতে যোগ করা হয়, তাই এগুলো থাকলে ডাউনলোড গত বছর থেকে আগামী বছরের মধ্যে থাকে।',
          'বাংলাদেশের বাইরে থাকলে ছোট একটি ফর্মে আপনার দেশের ছুটি ও জাতীয় দিবস চেয়ে নিন, ক্যালেন্ডার ছেড়ে না গিয়েই।',
          'সাহায্য সাইটে ভাষার অনুরোধ এখন একই পাতায় ছোট একটি ফর্ম খোলে।',
          'ক্যালেন্ডারের ওপরের কার্ডে এখন পরের হিজরি মাস ও তা কবে শুরু হবে দেখায়: ঘোষিত, নাকি সম্ভাব্য এবং চাঁদ দেখার ওপর এক দিন এদিক-ওদিক হতে পারে।',
        ],
        fixed: [
          'অবস্থান সংরক্ষণ না থাকলে ক্যালেন্ডার এখন স্পষ্ট বলে যে হিজরি তারিখ মধ্যরাতে বদলায়, আর অবস্থান সংরক্ষণ করলে তা মাগরিবে বদলাবে।',
        ],
      },
    },
  },
  {
    version: '5.174.0',
    date: '2026-10-16',
    text: {
      en: {
        title: 'Clearer Islamic calendar dates',
        added: [
          'The Islamic calendar shows last year, this year and next year, where its dates are most reliable, and downloads cover the same years.',
          'It tells you when a year has no government holiday list yet, reminds you that dates that depend on the moon can differ by a day, and links to where the holiday list comes from.',
        ],
      },
      bn: {
        title: 'ইসলামী ক্যালেন্ডারের তারিখ আরও স্পষ্ট',
        added: [
          'ইসলামী ক্যালেন্ডার এখন গত বছর, এই বছর ও আগামী বছর দেখায়, যেখানে এর তারিখ সবচেয়ে নির্ভরযোগ্য; ডাউনলোডও এই বছরগুলোর।',
          'কোনো বছরের সরকারি ছুটির তালিকা এখনো না এলে তা জানায়, মনে করিয়ে দেয় যে চাঁদনির্ভর তারিখ এক দিন এদিক-ওদিক হতে পারে, আর ছুটির তালিকার সূত্রের লিংক দেয়।',
        ],
      },
    },
  },
  {
    version: '5.173.1',
    date: '2026-10-15',
    text: {
      en: {
        title: 'Calendar fixes',
        fixed: [
          'After Maghrib the Islamic calendar now shows the new Hijri date, the same as Home and Settings.',
          'A calendar downloaded with "Blank for writing" keeps the day boxes empty and gives you lined space for notes beside the month.',
        ],
      },
      bn: {
        title: 'ক্যালেন্ডারের সংশোধন',
        fixed: [
          'মাগরিবের পর ইসলামী ক্যালেন্ডার এখন নতুন হিজরি তারিখ দেখায়, হোম ও সেটিংসের মতোই।',
          '"লেখার জন্য ফাঁকা" বেছে ডাউনলোড করা ক্যালেন্ডারে দিনের ঘরগুলো ফাঁকা থাকে, আর মাসের পাশে নোট লেখার জন্য দাগ টানা জায়গা পাবেন।',
        ],
      },
    },
  },
  {
    version: '5.173.0',
    date: '2026-10-15',
    text: {
      en: {
        title: 'Download the Islamic calendar',
        added: [
          'In Library, Islamic calendar, tap Download: save a month, a whole year or a range of months as a PDF to print or share. Choose which calendars and in what order, events in each day or space to write, A4 or Letter, landscape or portrait, and a colour template or black and white.',
        ],
      },
      bn: {
        title: 'ইসলামী ক্যালেন্ডার ডাউনলোড করুন',
        added: [
          'লাইব্রেরির ইসলামী ক্যালেন্ডারে ডাউনলোডে চাপুন: একটি মাস, পুরো বছর বা কয়েক মাস PDF হিসেবে সংরক্ষণ করুন, প্রিন্ট বা শেয়ার করার জন্য। কোন ক্যালেন্ডার ও কোন ক্রমে, প্রতিটি দিনে দিবস নাকি লেখার জায়গা, A4 নাকি Letter, আড়াআড়ি নাকি খাড়া, আর রঙিন নকশা নাকি সাদা-কালো, সবই বেছে নিতে পারবেন।',
        ],
      },
    },
  },
  {
    version: '5.172.0',
    date: '2026-10-15',
    text: {
      en: {
        title: 'An Islamic calendar in the Library',
        added: [
          "Open Library, Islamic calendar (or tap the Hijri date on Home): today's Hijri date, when it changes at Maghrib, and what is coming up. Browse any month in English or Hijri, with special Islamic days, Bangladesh's government holidays and national days marked.",
          "Calendar settings let you add the Bangla calendar, choose the order, your weekend days and your location. The Hijri date follows your country's moon sighting, as everywhere in the app.",
        ],
      },
      bn: {
        title: 'লাইব্রেরিতে ইসলামী ক্যালেন্ডার',
        added: [
          'লাইব্রেরি থেকে ইসলামী ক্যালেন্ডার খুলুন (বা হোমে হিজরি তারিখে চাপুন): আজকের হিজরি তারিখ, মাগরিবে তা কখন বদলায়, আর সামনে কী আছে। যেকোনো মাস ইংরেজি বা হিজরিতে দেখুন, ইসলামী বিশেষ দিন, বাংলাদেশের সরকারি ছুটি ও জাতীয় দিবস চিহ্নিত।',
          'ক্যালেন্ডার সেটিংসে বাংলা সন যোগ করতে, ক্রম, সাপ্তাহিক ছুটির দিন ও অবস্থান বেছে নিতে পারবেন। হিজরি তারিখ অ্যাপের সব জায়গার মতোই আপনার দেশের চাঁদ দেখা অনুযায়ী চলে।',
        ],
      },
    },
  },
  {
    version: '5.171.0',
    date: '2026-10-15',
    text: {
      en: {
        title: 'Getting the Islamic calendar ready',
        added: [
          'We are building an Islamic calendar for the Library: Hijri and English dates together, the Bangla calendar if you want it, special Islamic days and Bangladesh government holidays. This update lays its groundwork; nothing changes on your screen yet.',
        ],
      },
      bn: {
        title: 'ইসলামী ক্যালেন্ডারের প্রস্তুতি',
        added: [
          'লাইব্রেরির জন্য একটি ইসলামী ক্যালেন্ডার তৈরি হচ্ছে: হিজরি ও ইংরেজি তারিখ একসাথে, চাইলে বাংলা সন, ইসলামী বিশেষ দিন আর বাংলাদেশের সরকারি ছুটি। এই হালনাগাদে তার ভিত্তি তৈরি হলো; আপনার পর্দায় এখনো কিছু বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.170.3',
    date: '2026-10-15',
    text: {
      en: {
        title: 'A faster first load',
        fixed: [
          'We moved to a newer build tool. The app now downloads less code before its first screen, and the information pages stay as light as before.',
        ],
      },
      bn: {
        title: 'প্রথমবার আরও দ্রুত খোলে',
        fixed: [
          'আমরা নতুন একটি বিল্ড টুলে গেছি। প্রথম পাতা দেখানোর আগে অ্যাপ এখন কম কোড ডাউনলোড করে, আর তথ্যের পাতাগুলো আগের মতোই হালকা থাকে।',
        ],
      },
    },
  },
  {
    version: '5.170.2',
    date: '2026-10-15',
    text: {
      en: {
        title: 'Behind-the-scenes updates',
        fixed: [
          'We updated the building blocks the app runs on, including sign-in and the server. Nothing changes in how you use Bustandeen.',
        ],
      },
      bn: {
        title: 'ভেতরের কিছু হালনাগাদ',
        fixed: [
          'অ্যাপ যেসব উপকরণের ওপর চলে, সাইন ইন ও সার্ভারসহ সেগুলো হালনাগাদ করা হয়েছে। Bustandeen ব্যবহারে কিছুই বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.170.1',
    date: '2026-10-15',
    text: {
      en: {
        title: 'The Hijri date no longer repeats a day',
        fixed: [
          'When a month began a day later than the Umm al-Qura calendar, the day before it could show the same Hijri date twice (11 and 12 October both read 30 Rabīʿ al-Ākhir). Every month now has 29 or 30 days, and each day has its own date.',
        ],
      },
      bn: {
        title: 'হিজরি তারিখ আর একই দিন দুবার দেখায় না',
        fixed: [
          'কোনো মাস উম্মুল কুরা ক্যালেন্ডারের এক দিন পরে শুরু হলে, তার আগের দিনগুলোতে একই হিজরি তারিখ দুবার দেখাতে পারত (১১ ও ১২ অক্টোবর দুই দিনই ৩০ রবিউল আখির)। এখন প্রতিটি মাস ২৯ বা ৩০ দিনের, আর প্রতিটি দিনের নিজের তারিখ।',
        ],
      },
    },
  },
  {
    version: '5.170.0',
    date: '2026-10-15',
    text: {
      en: {
        title: 'One globe for language, and ask for yours',
        added: [
          'The language button is now a single globe. On the information pages it opens a short menu of languages, with Request a language: tell us which language you want Bustandeen in, without leaving the page. You can also choose Request a language on the Feedback page.',
        ],
        fixed: [
          "City prayer-time and Ramadan pages are now in English, and Bangladesh's are in Bangla too. Arabic pages are gone, and old Arabic links open the English page.",
        ],
      },
      bn: {
        title: 'ভাষার জন্য একটি গ্লোব, আর নিজের ভাষা চেয়ে নিন',
        added: [
          'ভাষার বোতাম এখন শুধু একটি গ্লোব। তথ্যের পাতাগুলোতে এটি ভাষার একটি ছোট তালিকা খোলে, সাথে ভাষার অনুরোধ: পাতা না ছেড়েই জানান কোন ভাষায় Bustandeen চান। মতামতের পাতাতেও ভাষার অনুরোধ বেছে নিতে পারেন।',
        ],
        fixed: [
          'শহরের নামাজের সময় ও রমজানের পাতা এখন ইংরেজিতে, আর বাংলাদেশের পাতা বাংলাতেও। আরবি পাতা আর নেই, পুরোনো আরবি লিংক ইংরেজি পাতা খোলে।',
        ],
      },
    },
  },
  {
    version: '5.169.0',
    date: '2026-10-15',
    text: {
      en: {
        title: 'City pages where they help most',
        fixed: [
          'Prayer-time and Ramadan-calendar pages now cover about 500 cities chosen by need: every city in Bangladesh, many cities where Muslims are a minority (such as the UK, Germany, Sweden, Belgium, Japan and Korea), and one to three main cities in Muslim-majority countries.',
          'For the Qibla, use the live Qibla compass in the app: it works for any place. Old city Qibla links now open it.',
        ],
      },
      bn: {
        title: 'যেখানে সবচেয়ে দরকার, সেখানে শহরের পাতা',
        fixed: [
          'নামাজের সময় ও রমজান ক্যালেন্ডারের পাতা এখন প্রয়োজন দেখে বাছাই করা প্রায় ৫০০ শহরের জন্য: বাংলাদেশের সব শহর, যেসব দেশে মুসলিমরা সংখ্যালঘু সেখানে অনেক শহর (যেমন যুক্তরাজ্য, জার্মানি, সুইডেন, বেলজিয়াম, জাপান ও কোরিয়া), আর মুসলিম-প্রধান দেশে এক থেকে তিনটি প্রধান শহর।',
          'কিবলার জন্য অ্যাপের লাইভ কিবলা কম্পাস ব্যবহার করুন: এটি যেকোনো জায়গায় কাজ করে। শহরের পুরোনো কিবলা লিংক এখন এটিই খোলে।',
        ],
      },
    },
  },
  {
    version: '5.168.0',
    date: '2026-10-14',
    text: {
      en: {
        title: 'A calmer first Home',
        fixed: [
          "A new Home now starts with just the Zikr section and Today's goals. Turn on Salat, Quran or Fasting whenever you like, in the welcome setup or in Settings. Your own choices stay as they are.",
          'The welcome setup explains what each Home section gives you.',
          'The Zikr section is now sage green instead of yellow, and Open counter and Log counts look and feel like buttons.',
          'The language button at the top is now the same size as the theme button, with its icon centred.',
        ],
      },
      bn: {
        title: 'আরও শান্ত প্রথম হোম',
        fixed: [
          'নতুন হোম এখন শুধু যিকির অংশ ও আজকের লক্ষ্য দিয়ে শুরু হয়। নামাজ, কুরআন বা রোজা যখন খুশি চালু করুন, স্বাগত সেটআপে বা সেটিংসে। আপনার নিজের বেছে নেওয়া সব আগের মতোই থাকবে।',
          'স্বাগত সেটআপ এখন বলে দেয় হোমের প্রতিটি অংশে কী পাবেন।',
          'যিকির অংশ এখন হলুদের বদলে সবুজাভ, আর “কাউন্টার খুলুন” ও “গণনা লগ করুন” এখন সত্যিকারের বোতামের মতো দেখায়।',
          'ওপরের ভাষার বোতাম এখন থিম বোতামের সমান, আর তার আইকন ঠিক মাঝখানে।',
        ],
      },
    },
  },
  {
    version: '5.167.0',
    date: '2026-10-14',
    text: {
      en: {
        title: 'Sign-up emails watched every day',
        added: [
          'Every day the app checks that it can still send its emails (sign-up links and password resets). If that ever stops working, we are told right away instead of finding out from you.',
        ],
      },
      bn: {
        title: 'সাইন-আপ ইমেইল প্রতিদিন পরীক্ষা হয়',
        added: [
          'অ্যাপ প্রতিদিন পরীক্ষা করে যে সে এখনও ইমেইল (সাইন-আপের লিংক ও পাসওয়ার্ড রিসেট) পাঠাতে পারছে কি না। কখনো তা বন্ধ হয়ে গেলে আপনার কাছ থেকে জানার আগেই আমরা সাথে সাথে খবর পাই।',
        ],
      },
    },
  },
  {
    version: '5.166.2',
    date: '2026-10-14',
    text: {
      en: {
        title: 'Faster notice when sync has trouble',
        added: [
          'Our status page now also checks the database itself, so if saving and syncing ever stop working, we hear about it within minutes.',
        ],
      },
      bn: {
        title: 'সিঙ্কে সমস্যা হলে দ্রুত জানা যায়',
        added: [
          'আমাদের স্ট্যাটাস পাতা এখন ডেটাবেসও সরাসরি পরীক্ষা করে, তাই কখনো সংরক্ষণ ও সিঙ্ক বন্ধ হয়ে গেলে আমরা কয়েক মিনিটের মধ্যেই জানতে পারি।',
        ],
      },
    },
  },
  {
    version: '5.166.1',
    date: '2026-10-14',
    text: {
      en: {
        title: 'Your data is now backed up every week',
        added: [
          "Once a week, the app's database is copied, locked with strong encryption, and kept in a private place. Each copy is opened and checked right after it is made, so we know it can be brought back if something goes wrong.",
        ],
      },
      bn: {
        title: 'আপনার ডেটার এখন প্রতি সপ্তাহে ব্যাকআপ হয়',
        added: [
          'সপ্তাহে একবার অ্যাপের ডেটাবেসের একটি কপি তৈরি হয়, শক্ত এনক্রিপশনে তালাবদ্ধ করে একটি ব্যক্তিগত জায়গায় রাখা হয়। প্রতিটি কপি তৈরির পরপরই খুলে পরীক্ষা করা হয়, যাতে কোনো সমস্যা হলে তা ফিরিয়ে আনা যায়।',
        ],
      },
    },
  },
  {
    version: '5.166.0',
    date: '2026-10-14',
    text: {
      en: {
        title: 'Monthly page refresh made more reliable',
        fixed: [
          'The district prayer timetables and Ramadan calendars refresh on the 1st of every month. That refresh now runs on our own hosting, so it keeps going even in months with no app update.',
        ],
      },
      bn: {
        title: 'মাসিক পাতা হালনাগাদ আরও নির্ভরযোগ্য',
        fixed: [
          'জেলার নামাজের সময়সূচি ও রমজানের ক্যালেন্ডার প্রতি মাসের ১ তারিখে হালনাগাদ হয়। এই কাজ এখন আমাদের নিজের হোস্টিং থেকে চলে, তাই যে মাসে অ্যাপের কোনো আপডেট নেই সে মাসেও তা চলতে থাকে।',
        ],
      },
    },
  },
  {
    version: '5.165.0',
    date: '2026-10-14',
    text: {
      en: {
        title: 'One look for every on/off switch',
        fixed: [
          'Every on/off switch in the app now looks the same, in the dark and light themes, and is easier to tap.',
          'The cards on Salat analytics now match the rest of the app.',
        ],
      },
      bn: {
        title: 'সব চালু/বন্ধ সুইচ এক রকম',
        fixed: [
          'অ্যাপের প্রতিটি চালু/বন্ধ সুইচ এখন গাঢ় ও হালকা দুই থিমেই এক রকম দেখায়, আর চাপতেও সহজ।',
          'নামাজ বিশ্লেষণের কার্ডগুলো এখন অ্যাপের বাকি অংশের সাথে মিলে যায়।',
        ],
      },
    },
  },
  {
    version: '5.164.2',
    date: '2026-10-14',
    text: {
      en: {
        title: 'What’s new lists every release',
        added: [
          'This page now has an entry for every version of the app, so the newest one here always matches the version in the app’s footer.',
        ],
      },
      bn: {
        title: 'নতুন কী পাতায় এখন প্রতিটি আপডেট',
        added: [
          'এই পাতায় এখন অ্যাপের প্রতিটি সংস্করণের জন্য একটি করে লেখা থাকে, তাই এখানকার সবচেয়ে নতুনটি সবসময় অ্যাপের ফুটারের সংস্করণের সাথে মেলে।',
        ],
      },
    },
  },
  {
    version: '5.164.1',
    date: '2026-10-14',
    text: {
      en: {
        title: 'Clear “not found” on this help site',
        fixed: [
          'A mistyped address on bayan.bustandeen.com now shows “not found” instead of an empty app page.',
        ],
      },
      bn: {
        title: 'সাহায্য সাইটে স্পষ্ট “পাওয়া যায়নি”',
        fixed: [
          'bayan.bustandeen.com-এ ভুল ঠিকানা লিখলে এখন খালি অ্যাপ পাতার বদলে “পাওয়া যায়নি” দেখায়।',
        ],
      },
    },
  },
  {
    version: '5.164.0',
    date: '2026-10-14',
    text: {
      en: {
        title: 'Help & updates',
        added: [
          'This site: short guides for every part of Bustandeen, what changed in each release, how prayer times, the Hijri date and kaza are worked out, and credits. In English and Bangla.',
          'A “Help & updates” link in the app’s footer and on the About page.',
        ],
      },
      bn: {
        title: 'সাহায্য ও আপডেট',
        added: [
          'এই সাইট: Bustandeen-এর প্রতিটি অংশের ছোট নির্দেশিকা, প্রতিটি আপডেটে কী বদলেছে, নামাজের সময়, হিজরি তারিখ ও কাযা কীভাবে হিসাব হয়, আর কৃতজ্ঞতা। ইংরেজি ও বাংলায়।',
          'অ্যাপের ফুটার ও পরিচিতি পাতায় “সাহায্য ও আপডেট” লিংক।',
        ],
      },
    },
  },
  {
    version: '5.163.0',
    date: '2026-10-14',
    text: {
      en: {
        title: 'The admin panel has its own address',
        added: [
          'The team’s admin panel moved to its own site, so its sign-ins are kept fully apart from yours. Nothing changes in the app for you.',
        ],
      },
      bn: {
        title: 'অ্যাডমিন প্যানেলের নিজস্ব ঠিকানা',
        added: [
          'দলের অ্যাডমিন প্যানেল নিজস্ব সাইটে সরে গেছে, তাই এর সাইন ইন আপনার সাইন ইন থেকে পুরোপুরি আলাদা থাকে। আপনার জন্য অ্যাপে কিছুই বদলায়নি।',
        ],
      },
    },
  },
  {
    version: '5.162.0',
    date: '2026-10-14',
    text: {
      en: {
        title: 'Quran habit and Ramadan open before signing in',
        added: [
          'The Quran habit, Khatam, Hifz, Bookmarks and Ramadan pages can be explored before you sign in. You are asked to sign in when you first save something.',
          'A Status link in the footer and on About shows whether the app, the website and the server are up.',
        ],
      },
      bn: {
        title: 'সাইন ইনের আগেই কুরআন অভ্যাস ও রমজান',
        added: [
          'কুরআন অভ্যাস, খতম, হিফয, বুকমার্ক ও রমজান পাতা সাইন ইনের আগেই ঘুরে দেখা যায়। প্রথমবার কিছু সংরক্ষণ করতে গেলে সাইন ইন চাওয়া হয়।',
          'ফুটার ও পরিচিতি পাতায় একটি স্ট্যাটাস লিংক দেখায় অ্যাপ, ওয়েবসাইট ও সার্ভার চালু আছে কি না।',
        ],
      },
    },
  },
  {
    version: '5.161.0',
    date: '2026-10-14',
    text: {
      en: {
        title: 'Explore freely, sign in to save',
        added: [
          'Look around every page before you sign up. You are asked to sign in only when you save something, with a short reason why an account helps.',
          'The surah list is now at /quran/read, next to each surah.',
        ],
        fixed: ['Zikr counts made before signing in are no longer lost.'],
      },
      bn: {
        title: 'ঘুরে দেখুন, সংরক্ষণে সাইন ইন',
        added: [
          'সাইন আপের আগেই প্রতিটি পাতা ঘুরে দেখুন। কিছু সংরক্ষণ করতে গেলেই শুধু সাইন ইন চাওয়া হয়, সাথে ছোট করে বলা হয় অ্যাকাউন্ট কেন কাজে আসে।',
          'সূরার তালিকা এখন /quran/read এ, প্রতিটি সূরার পাশেই।',
        ],
        fixed: ['সাইন ইনের আগে করা যিকিরের গণনা আর হারায় না।'],
      },
    },
  },
  {
    version: '5.160.0',
    date: '2026-10-13',
    text: {
      en: {
        title: 'Your saved place sets the day everywhere',
        added: [
          'If you saved a place far from your phone clock, its day is used everywhere: zikr, salat and Quran.',
        ],
        fixed: [
          'A zikr day could look split in two after a time zone change; today’s total and the charts now count the whole day.',
        ],
      },
      bn: {
        title: 'সংরক্ষিত স্থানই সব জায়গায় দিন ঠিক করে',
        added: [
          'ফোনের ঘড়ি থেকে দূরের কোনো স্থান সংরক্ষণ করলে যিকির, নামাজ ও কুরআন সব জায়গায় সেই স্থানের দিন ধরা হয়।',
        ],
        fixed: [
          'সময় অঞ্চল বদলানোর পর যিকিরের একটি দিন দুই ভাগ হয়ে যেতে পারত; এখন আজকের মোট ও চার্ট পুরো দিনটাই গোনে।',
        ],
      },
    },
  },
  {
    version: '5.159.0',
    date: '2026-10-12',
    text: {
      en: {
        title: 'Prayer times right wherever your phone clock is set',
        fixed: [
          'With a saved place in another time zone than your phone, prayer times, the Hijri date and Friday now follow that place’s day.',
          'The Hijri date no longer jumps two days on the night clocks change.',
        ],
      },
      bn: {
        title: 'ফোনের ঘড়ি যেখানেই থাকুক, নামাজের সময় ঠিক',
        fixed: [
          'ফোনের চেয়ে ভিন্ন সময় অঞ্চলের কোনো স্থান সংরক্ষণ করলে নামাজের সময়, হিজরি তারিখ ও জুমা এখন সেই স্থানের দিন অনুযায়ী চলে।',
          'ঘড়ির সময় বদলানোর রাতে হিজরি তারিখ আর দুই দিন লাফিয়ে যায় না।',
        ],
      },
    },
  },
  {
    version: '5.157.0',
    date: '2026-10-11',
    text: {
      en: {
        title: 'Hijri months start on the announced sighting',
        added: [
          'A moon-sighting record now says when a month began in your country, so a 30th day of Ramadan can show when the month has 30 days.',
        ],
      },
      bn: {
        title: 'ঘোষিত চাঁদ দেখা থেকেই হিজরি মাস শুরু',
        added: [
          'চাঁদ দেখার রেকর্ড এখন বলে আপনার দেশে মাস কবে শুরু হয়েছে, তাই মাস ৩০ দিনের হলে রমজানের ৩০তম দিনও দেখা যায়।',
        ],
      },
    },
  },
  {
    version: '5.156.0',
    date: '2026-10-11',
    text: {
      en: {
        title: 'Sign up confirms your email first',
        added: [
          'Email sign-up now sends a link first. Your account is created when you open it and choose a password, so no one can sign up with an email that is not theirs.',
        ],
      },
      bn: {
        title: 'সাইন আপে আগে ইমেইল নিশ্চিত করা হয়',
        added: [
          'ইমেইলে সাইন আপ করলে এখন আগে একটি লিংক পাঠানো হয়। লিংক খুলে পাসওয়ার্ড ঠিক করলে তবেই অ্যাকাউন্ট তৈরি হয়, তাই কেউ অন্যের ইমেইল দিয়ে সাইন আপ করতে পারে না।',
        ],
      },
    },
  },
  {
    version: '5.155.0',
    date: '2026-10-11',
    text: {
      en: { title: 'A new Bustandeen logo', added: ['A new logo across the app and the website.'] },
      bn: {
        title: 'Bustandeen-এর নতুন লোগো',
        added: ['অ্যাপ ও ওয়েবসাইট জুড়ে নতুন লোগো।'],
      },
    },
  },
  {
    version: '5.153.0',
    date: '2026-10-11',
    text: {
      en: {
        title: 'Read the Quran without an account',
        added: [
          'Browsing the surahs, reading any surah and the listening room no longer ask for an account.',
        ],
      },
      bn: {
        title: 'অ্যাকাউন্ট ছাড়াই কুরআন পড়ুন',
        added: ['সূরার তালিকা দেখা, যেকোনো সূরা পড়া ও শোনার ঘর এখন আর অ্যাকাউন্ট চায় না।'],
      },
    },
  },
];
