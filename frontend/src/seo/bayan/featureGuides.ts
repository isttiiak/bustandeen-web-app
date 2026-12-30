// Bayan: one full guide per feature, listed under the main guide named in `parent`. Every new
// feature adds one, in the same change (the rule is in guides.ts).
import type { Guide } from './guides.js';

export const FEATURE_GUIDES: Guide[] = [
  {
    slug: 'auto-mark-prayers',
    parent: 'salat-and-kaza',
    icon: 'salat',
    appPath: '/salat',
    updated: '2026-12-14',
    text: {
      en: {
        title: 'Auto-mark salat',
        summary: 'For those who pray all five: each salat is marked Done when its time ends.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'If you already pray all five every day, tapping Done five times a day can become a chore. Auto-mark does it for you, so you can give your attention to kaza, zikr, the Quran and voluntary worship.',
              'It is a helper for your record, not a judge of your salat. The app cannot know whether you prayed. That is why it is off until you turn it on, and why it asks you every few days if the marks are right.',
              'If you are still building the habit, marking by hand is better: each tap is a small reminder.',
            ],
          },
          {
            heading: 'Turning it on',
            paragraphs: ['You need to be signed in.'],
            steps: [
              'Open the Salat Tracker and tap the settings button at the top.',
              'Switch on Auto-mark salat. A short page explains what will be marked, when, and when you will be asked.',
              'Tick "I understand" and tap Turn on.',
            ],
          },
          {
            heading: 'When each salat is marked',
            paragraphs: [
              'A salat is marked when its time is completely over, never earlier. Until then the card says when it will be marked.',
            ],
            list: [
              'Fajr: at sunrise.',
              'Dhuhr: when ʿAṣr begins.',
              'ʿAṣr: at sunset.',
              'Maghrib: when ʿIshāʾ begins.',
              'ʿIshāʾ: at the next Fajr, on the date it belongs to. ʿIshāʾ can be prayed late in the night, so the app waits.',
            ],
          },
          {
            heading: 'It starts with your next salat',
            paragraphs: [
              'Salat whose time had already begun when you turned it on are left for you to mark. Older days and your kaza count are not changed.',
              'You do not need to keep the app open. The next time you open it, everything whose time has ended is marked.',
              'The times come from your saved place. Without one, a day is marked only once the whole day is over.',
            ],
          },
          {
            heading: 'The extras',
            paragraphs: [
              'These appear under the switch once the mode is on. Each is off until you choose it, and a change applies from then on.',
            ],
            list: [
              'Place: at home, at the mosque or in jamat. Left off, no place is recorded, and your place statistics are not affected.',
              'Tasbīḥ: marks it on each salat and adds it to your zikr counter, in the style you chose in Salat Tracker settings (33, 33, 34, or 33 three times and the tahlīl).',
              'Ayatul Kursi: marks it on each salat and adds one to your zikr counter.',
              'If Auto-count dhikr is off in Salat Tracker settings, Tasbīḥ and Ayatul Kursi are only ticked on the salat and nothing is added to the counter.',
            ],
          },
          {
            heading: 'Changing a mark',
            paragraphs: [
              'A salat marked for you has a dashed Done and the words "Marked automatically". Tap Kaza or Miss to correct it, or Done to make it your own.',
              'Your own mark always wins. The app never changes it, and a salat you clear is not marked again.',
              'When you change a salat to Miss, the zikr that was added for it is taken back and the salat joins your kaza count. Changing it to Kaza keeps the zikr.',
            ],
          },
          {
            heading: 'The check-in',
            paragraphs: [
              'Every 3 days the app asks: did you pray all of these? You can choose 3, 5 or 7 days, or your own number from 1 to 30. The question covers the app until you answer.',
              'For example, you turn it on during Dhuhr on Monday. ʿAṣr is the first salat marked. On Thursday you are asked about Monday to Wednesday. Answer that day, and the next check-in is on Sunday.',
            ],
            list: [
              'Yes, I prayed them all: the marks stay and the next check-in is set.',
              'Some were Kaza or Miss: a table of your salat opens. Tap one once for Kaza, twice for Miss, then save.',
              'Turn off auto-mark: the marks already made stay.',
            ],
          },
          {
            heading: 'If you do not answer',
            paragraphs: [
              'From the day of the check-in, new salat wait. They are neither Done nor Miss, and nothing is added to your kaza count, however long you are away.',
              'When you come back, you answer for the waiting days too. If you turn the mode off instead, those days are listed on the Salat Tracker page for you to mark.',
            ],
          },
          {
            heading: 'Fridays, travel and Rayhanah',
            paragraphs: [],
            list: [
              "Friday: for brothers, Dhuhr is marked as Jumu'ah at the mosque. For sisters it is an ordinary Dhuhr.",
              "On a journey (Musafir): no Jumu'ah is marked. If your madhab lets you join salat on a journey, Dhuhr waits until sunset and Maghrib until Fajr, because you may still pray them with the next one. The app never says that you shortened or joined a salat.",
              'Rayhanah: excused salat are never marked. If you log a period late, the automatic marks on those salat and their zikr are taken back.',
            ],
          },
          {
            heading: 'Streaks and friends',
            paragraphs: [
              'Salat marked for you count in your streak and your statistics, and in what friends see if you share it, like any other Done.',
            ],
          },
          {
            heading: 'Your privacy',
            paragraphs: [
              'Your location stays on your device. The app works out the times there, and tells our server which of today’s salat have begun or ended and whether you are on a journey, but not where you are.',
            ],
          },
          {
            heading: 'Turning it off',
            paragraphs: [
              'Use the same switch at any time. Salat already marked stay as they are. From then on you mark by hand again, and an unmarked salat is counted as before.',
            ],
          },
        ],
        note: {
          after: 5,
          bold: 'Please correct a wrong mark.',
          text: ' A salat you missed should not stay as Done: change it to Miss, so that your kaza count is right.',
        },
        cta: 'Open the Salat Tracker',
      },
      bn: {
        title: 'নামাজ নিজে থেকে চিহ্নিত করা',
        summary: 'যারা পাঁচ ওয়াক্তই পড়েন: প্রতিটি নামাজের সময় শেষ হলে সেটি সম্পন্ন হিসেবে চিহ্নিত হয়।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'আপনি যদি প্রতিদিন পাঁচ ওয়াক্তই পড়েন, তাহলে দিনে পাঁচবার সম্পন্ন চাপা ঝামেলা মনে হতে পারে। এটি চালু থাকলে অ্যাপ আপনার হয়ে চিহ্ন দেয়, আর আপনি কাযা, যিকির, কুরআন ও নফল ইবাদতে মন দিতে পারেন।',
              'এটি আপনার হিসাব রাখতে সাহায্য করে, আপনার নামাজের বিচার করে না। আপনি নামাজ পড়েছেন কি না তা অ্যাপ জানতে পারে না। তাই আপনি চালু না করা পর্যন্ত এটি বন্ধ থাকে, আর কয়েক দিন পরপর জিজ্ঞেস করে চিহ্নগুলো ঠিক আছে কি না।',
              'নামাজের অভ্যাস এখনো গড়ে উঠছে এমন হলে নিজে চিহ্ন দেওয়াই ভালো: প্রতিটি চাপ একটি ছোট স্মরণ।',
            ],
          },
          {
            heading: 'যেভাবে চালু করবেন',
            paragraphs: ['আগে সাইন ইন করা থাকতে হবে।'],
            steps: [
              'নামাজ খুলে উপরের সেটিংস বোতামে চাপ দিন।',
              '"নামাজ নিজে থেকে চিহ্নিত করা" চালু করুন। কী চিহ্নিত হবে, কখন হবে, আর কবে আপনাকে জিজ্ঞেস করা হবে তা ছোট একটি পাতায় দেখানো হবে।',
              '"আমি বুঝেছি" লেখায় টিক দিয়ে চালু করুন চাপুন।',
            ],
          },
          {
            heading: 'কোন নামাজ কখন চিহ্নিত হয়',
            paragraphs: [
              'নামাজের সময় পুরোপুরি শেষ হলেই চিহ্ন পড়ে, তার আগে নয়। ততক্ষণ কার্ডে লেখা থাকে কখন চিহ্নিত হবে।',
            ],
            list: [
              'ফজর: সূর্যোদয়ে।',
              'যুহর: আসরের সময় শুরু হলে।',
              'আসর: সূর্যাস্তে।',
              'মাগরিব: এশার সময় শুরু হলে।',
              'এশা: পরের ফজরে, তবে যে তারিখের এশা সেই তারিখেই। এশা গভীর রাতেও পড়া যায়, তাই অ্যাপ অপেক্ষা করে।',
            ],
          },
          {
            heading: 'শুরু হয় আপনার পরের নামাজ থেকে',
            paragraphs: [
              'চালু করার সময় যে নামাজের সময় শুরু হয়ে গেছে, সেগুলো আপনি নিজে চিহ্নিত করবেন। আগের দিনগুলো ও আপনার কাযার হিসাব বদলায় না।',
              'অ্যাপ খোলা রাখতে হবে না। পরের বার খুললেই যে নামাজগুলোর সময় শেষ হয়েছে সেগুলো চিহ্নিত হয়ে যাবে।',
              'সময় হিসাব হয় আপনার সংরক্ষিত স্থান থেকে। স্থান দেওয়া না থাকলে পুরো দিন শেষ হওয়ার পর সেই দিনের নামাজ চিহ্নিত হয়।',
            ],
          },
          {
            heading: 'বাড়তি সুবিধা',
            paragraphs: [
              'এটি চালু করলে সুইচের নিচে এগুলো দেখা যায়। প্রতিটি আপনি বেছে না নেওয়া পর্যন্ত বন্ধ থাকে, আর কোনো বদল তখন থেকেই কার্যকর হয়।',
            ],
            list: [
              'স্থান: বাড়িতে, মসজিদে বা জামাতে। বন্ধ রাখলে কোনো স্থান লেখা হয় না, আর আপনার স্থানের পরিসংখ্যানেও প্রভাব পড়ে না।',
              'তাসবীহ: প্রতিটি নামাজে চিহ্ন দেয় এবং আপনার যিকির কাউন্টারে যোগ করে, নামাজ ট্র্যাকার সেটিংসে আপনার বেছে নেওয়া নিয়মে (৩৩, ৩৩, ৩৪, অথবা তিনবার ৩৩ ও তাহলীল)।',
              'আয়াতুল কুরসি: প্রতিটি নামাজে চিহ্ন দেয় এবং যিকির কাউন্টারে এক যোগ করে।',
              'নামাজ ট্র্যাকার সেটিংসে "যিকির নিজে থেকেই যোগ হোক" বন্ধ থাকলে তাসবীহ ও আয়াতুল কুরসি শুধু নামাজে টিক হয়, কাউন্টারে কিছু যোগ হয় না।',
            ],
          },
          {
            heading: 'চিহ্ন বদলানো',
            paragraphs: [
              'অ্যাপের দেওয়া চিহ্নে সম্পন্ন বোতামের চারপাশে কাটা কাটা দাগ থাকে, আর লেখা থাকে "নিজে থেকে চিহ্নিত"। ঠিক করতে কাযা বা ছুটে গেছে চাপুন, অথবা সম্পন্ন চেপে নিজে নিশ্চিত করুন।',
              'আপনার দেওয়া চিহ্নই সবসময় থাকে। অ্যাপ সেটি বদলায় না, আর আপনি যে নামাজের চিহ্ন তুলে দেন তাতে আবার চিহ্ন দেয় না।',
              'কোনো নামাজ ছুটে গেছে করলে তার জন্য যোগ হওয়া যিকির বাদ যায় এবং নামাজটি কাযার হিসাবে যোগ হয়। কাযা করলে যিকির থেকে যায়।',
            ],
          },
          {
            heading: 'কয়েক দিন পরপর যাচাই',
            paragraphs: [
              'প্রতি ৩ দিন পরপর অ্যাপ জিজ্ঞেস করে: এই নামাজগুলো কি সব পড়েছেন? আপনি ৩, ৫ বা ৭ দিন, কিংবা ১ থেকে ৩০ এর মধ্যে নিজের পছন্দের সংখ্যা বেছে নিতে পারেন। উত্তর না দেওয়া পর্যন্ত প্রশ্নটি পুরো অ্যাপ ঢেকে রাখে।',
              'যেমন, সোমবার যুহরের সময় চালু করলেন। প্রথম চিহ্নিত হবে আসর। বৃহস্পতিবার আপনাকে সোম থেকে বুধবারের নামাজ নিয়ে জিজ্ঞেস করা হবে। সেদিনই উত্তর দিলে পরের বার জিজ্ঞেস করা হবে রবিবার।',
            ],
            list: [
              'হ্যাঁ, সব পড়েছি: চিহ্নগুলো থাকে এবং পরের যাচাইয়ের তারিখ ঠিক হয়।',
              'কিছু কাযা বা ছুটে গেছে: আপনার নামাজের একটি ছক খোলে। একবার চাপলে কাযা, দুইবার চাপলে ছুটে গেছে, তারপর সংরক্ষণ করুন।',
              'নিজে থেকে চিহ্নিত করা বন্ধ করুন: আগের চিহ্নগুলো থেকে যায়।',
            ],
          },
          {
            heading: 'উত্তর না দিলে',
            paragraphs: [
              'যাচাইয়ের দিন থেকে নতুন নামাজ অপেক্ষায় থাকে। সেগুলো সম্পন্নও নয়, ছুটে যাওয়াও নয়, আর যত দিনই দূরে থাকুন কাযার হিসাবে কিছু যোগ হয় না।',
              'ফিরে এসে অপেক্ষায় থাকা দিনগুলোর উত্তরও একসাথে দেবেন। তার বদলে এটি বন্ধ করলে দিনগুলো নামাজের পাতায় দেখানো হয়, যেন আপনি নিজে চিহ্নিত করতে পারেন।',
            ],
          },
          {
            heading: 'শুক্রবার, সফর ও রায়হানাহ',
            paragraphs: [],
            list: [
              'শুক্রবার: ভাইদের জন্য যুহর মসজিদে জুমুআ হিসেবে চিহ্নিত হয়। বোনদের জন্য এটি সাধারণ যুহর।',
              'সফরে (মুসাফির): জুমুআ চিহ্নিত হয় না। আপনার মাযহাবে সফরে দুই নামাজ একসাথে পড়ার সুযোগ থাকলে যুহর সূর্যাস্ত পর্যন্ত আর মাগরিব ফজর পর্যন্ত অপেক্ষা করে, কারণ তখনো পরেরটির সাথে পড়া যায়। কোনো নামাজ কসর করেছেন বা একসাথে পড়েছেন, অ্যাপ নিজে থেকে এমন কিছু লেখে না।',
              'রায়হানাহ: অব্যাহতির নামাজ কখনো চিহ্নিত হয় না। মাসিকের তারিখ দেরিতে লিখলে সেই নামাজগুলোর স্বয়ংক্রিয় চিহ্ন ও তাদের যিকির বাদ যায়।',
            ],
          },
          {
            heading: 'ধারাবাহিকতা ও বন্ধু',
            paragraphs: [
              'অ্যাপের চিহ্নিত নামাজ অন্য যেকোনো সম্পন্ন নামাজের মতোই আপনার ধারাবাহিকতা ও পরিসংখ্যানে গোনা হয়, আর আপনি শেয়ার করলে বন্ধুরা যা দেখে তাতেও।',
            ],
          },
          {
            heading: 'আপনার গোপনীয়তা',
            paragraphs: [
              'আপনার অবস্থান আপনার ডিভাইসেই থাকে। সময় সেখানেই হিসাব হয়, আর আমাদের সার্ভারকে জানানো হয় আজকের কোন নামাজগুলোর সময় শুরু বা শেষ হয়েছে এবং আপনি সফরে আছেন কি না, কিন্তু আপনি কোথায় আছেন তা নয়।',
            ],
          },
          {
            heading: 'বন্ধ করা',
            paragraphs: [
              'যেকোনো সময় একই সুইচ দিয়ে বন্ধ করতে পারেন। আগে চিহ্নিত নামাজ যেমন আছে তেমনই থাকে। এরপর থেকে আবার নিজে চিহ্ন দেবেন, আর চিহ্ন না দেওয়া নামাজ আগের নিয়মেই গোনা হবে।',
            ],
          },
        ],
        note: {
          after: 5,
          bold: 'ভুল চিহ্ন ঠিক করে দিন।',
          text: ' যে নামাজ ছুটে গেছে সেটি সম্পন্ন হিসেবে রেখে দেবেন না: ছুটে গেছে করে দিন, যেন আপনার কাযার হিসাব ঠিক থাকে।',
        },
        cta: 'নামাজ খুলুন',
      },
    },
  },
  {
    slug: 'reading-views',
    parent: 'quran-habit',
    icon: 'book',
    appPath: '/quran/read',
    updated: '2026-12-15',
    text: {
      en: {
        title: 'Three ways to read',
        summary: 'One āyah at a time, a surah to scroll, or a full page of Arabic.',
        sections: [
          {
            heading: 'Choosing a view',
            paragraphs: [
              'Open any surah. At the top there are three icons: One āyah, List and Page. Tap one at any time. You stay at the same āyah, and the app remembers your choice. It is also in Quran settings, under Reading view.',
            ],
          },
          {
            heading: 'One āyah',
            paragraphs: [
              'One āyah fills the card, with its pronunciation and meaning. Next takes you on and Previous takes you back. It is good for reading slowly and thinking about the meaning.',
            ],
          },
          {
            heading: 'List',
            paragraphs: [
              'One surah to scroll, with an āyah in each row and its pronunciation and meaning under it. The number of an āyah turns green when it has been counted.',
              'At the end of the surah you can go to the next or the previous one, or use the back button at the top.',
            ],
          },
          {
            heading: 'Page',
            paragraphs: [
              'Only the Arabic, for those who read fast. The āyāt follow each other without a break. When a surah ends, the next one begins under an arch with its name, for as long as you want to read.',
              'Nothing else is on the page. Tap an āyah to bring up its buttons, and tap it again to hide them.',
              'At the top you can choose between Text and Muṣḥaf. Muṣḥaf shows the pages as they are printed. It has its own guide.',
            ],
          },
          {
            heading: 'The buttons of an āyah',
            paragraphs: ['They are the same in every view.'],
            list: [
              'Recite: hear this āyah.',
              'Save: keep it in the Saved tab.',
              'Notes: write your own note on it.',
              'Share: make an image of it.',
              'Tafsir: read its explanation (when signed in).',
            ],
          },
          {
            heading: 'What counts as read',
            paragraphs: [
              'In One āyah, an āyah counts when you go on to the next. In List and Page it counts when it was on your screen long enough to be read and you have scrolled past it. Āyāt you scroll past quickly are not counted.',
              'An āyah counts once in a reading, even if you change the view. In a khatam your bookmark moves only over āyāt read in order.',
            ],
          },
          {
            heading: 'Listening while you read',
            paragraphs: [
              'Tap Recite and a small bar appears with pause, volume, speed and stop. With Auto-play āyāt on in Quran settings, One āyah and List go on to the next āyah by themselves. Page recites only the āyah you tapped.',
              'In List the page follows the recitation. If you scroll away, a button takes you back to the āyah being recited.',
            ],
          },
          {
            heading: 'Pronunciation and meaning',
            paragraphs: [
              'The pronunciation in Latin letters is on at first. You can turn it off in Quran settings, choose the translations you want, and change the size of the text.',
            ],
          },
        ],
        cta: 'Open the Quran',
      },
      bn: {
        title: 'পড়ার তিনটি ধরন',
        summary: 'একবারে একটি আয়াত, স্ক্রল করে একটি সূরা, অথবা পুরো পৃষ্ঠা আরবি।',
        sections: [
          {
            heading: 'ধরন বেছে নেওয়া',
            paragraphs: [
              'যেকোনো সূরা খুলুন। উপরে তিনটি আইকন আছে: এক আয়াত, তালিকা ও পৃষ্ঠা। যেকোনো সময় চাপুন। আপনি একই আয়াতে থাকবেন, আর অ্যাপ আপনার পছন্দ মনে রাখবে। কুরআন সেটিংসেও "পড়ার ধরন" নামে এটি আছে।',
            ],
          },
          {
            heading: 'এক আয়াত',
            paragraphs: [
              'কার্ডে একটি আয়াত থাকে, সাথে উচ্চারণ ও অর্থ। পরবর্তী চাপলে সামনে যায়, পূর্ববর্তী চাপলে পেছনে। ধীরে পড়া ও অর্থ নিয়ে ভাবার জন্য এটি ভালো।',
            ],
          },
          {
            heading: 'তালিকা',
            paragraphs: [
              'স্ক্রল করে একটি সূরা পড়ুন। প্রতি সারিতে একটি আয়াত, নিচে উচ্চারণ ও অর্থ। আয়াতটি গোনা হলে তার নম্বর সবুজ হয়ে যায়।',
              'সূরার শেষে পরের বা আগের সূরায় যেতে পারেন, অথবা উপরের ফিরে যাওয়ার বোতাম চাপতে পারেন।',
            ],
          },
          {
            heading: 'পৃষ্ঠা',
            paragraphs: [
              'শুধু আরবি, যারা দ্রুত পড়েন তাদের জন্য। আয়াতগুলো একটির পর একটি একটানা চলে। একটি সূরা শেষ হলে পরেরটি তার নাম লেখা খিলানের নিচে শুরু হয়, যতক্ষণ আপনি পড়তে চান।',
              'পাতায় আর কিছু থাকে না। বোতাম দেখতে আয়াতে ট্যাপ করুন, আবার ট্যাপ করলে চলে যাবে।',
              'উপরে লেখা ও মুসহাফের মধ্যে বেছে নিতে পারেন। মুসহাফে পৃষ্ঠাগুলো ছাপা মুসহাফের মতো দেখায়। এর আলাদা গাইড আছে।',
            ],
          },
          {
            heading: 'আয়াতের বোতামগুলো',
            paragraphs: ['সব ধরনেই এগুলো এক।'],
            list: [
              'তিলাওয়াত: আয়াতটি শুনুন।',
              'সেভ: সংরক্ষিত ট্যাবে রাখুন।',
              'নোট: আয়াতটি নিয়ে নিজের নোট লিখুন।',
              'শেয়ার: আয়াতটির ছবি তৈরি করুন।',
              'তাফসীর: ব্যাখ্যা পড়ুন (সাইন ইন করা থাকলে)।',
            ],
          },
          {
            heading: 'কোনটি পড়া হিসেবে গোনা হয়',
            paragraphs: [
              'এক আয়াতে, পরেরটিতে গেলে আয়াতটি গোনা হয়। তালিকা ও পৃষ্ঠায় আয়াতটি পড়ার মতো সময় পর্দায় থাকলে এবং আপনি সেটি পেরিয়ে গেলে গোনা হয়। দ্রুত স্ক্রল করে পেরিয়ে যাওয়া আয়াত গোনা হয় না।',
              'ধরন বদলালেও একবারের পড়ায় একটি আয়াত একবারই গোনা হয়। খতমে আপনার বুকমার্ক শুধু ক্রমানুসারে পড়া আয়াতের ওপর দিয়ে এগোয়।',
            ],
          },
          {
            heading: 'পড়ার সাথে শোনা',
            paragraphs: [
              'তিলাওয়াত চাপলে ছোট একটি বার আসে, তাতে বিরতি, ভলিউম, গতি ও থামানোর বোতাম থাকে। কুরআন সেটিংসে "আয়াত নিজে থেকেই চলতে থাকুক" চালু থাকলে এক আয়াত ও তালিকা নিজে থেকেই পরের আয়াতে যায়। পৃষ্ঠায় শুধু যে আয়াতে ট্যাপ করেছেন সেটিই তিলাওয়াত হয়।',
              'তালিকায় পাতাটি তিলাওয়াতের সাথে সাথে চলে। স্ক্রল করে দূরে গেলে একটি বোতাম আপনাকে চলমান আয়াতে ফিরিয়ে আনে।',
            ],
          },
          {
            heading: 'উচ্চারণ ও অর্থ',
            paragraphs: [
              'ল্যাটিন হরফে উচ্চারণ শুরুতে চালু থাকে। কুরআন সেটিংসে এটি বন্ধ করতে, পছন্দের অনুবাদ বেছে নিতে এবং লেখার আকার বদলাতে পারেন।',
            ],
          },
        ],
        cta: 'কুরআন খুলুন',
      },
    },
  },
  {
    slug: 'mushaf-pages',
    parent: 'quran-habit',
    icon: 'book',
    appPath: '/quran/read',
    updated: '2026-12-27',
    text: {
      en: {
        title: 'The muṣḥaf pages',
        summary: 'Read the Quran page by page as in print, with or without tajwid colours.',
        sections: [
          {
            heading: 'Opening the muṣḥaf',
            paragraphs: ['The muṣḥaf is part of the Page view.'],
            steps: [
              'Open any surah.',
              'At the top, tap the third icon, Page.',
              'Under it, choose Muṣḥaf. To go back, choose Text.',
            ],
          },
          {
            heading: 'How it looks',
            paragraphs: [
              'There are 604 pages. Almost every page has 15 lines, and each line has the same words as in the muṣḥaf printed in Madinah. If you learn by heart from that one, every āyah is in the place you know. Other printings, such as many in Bangladesh, can have other lines and pages.',
              'The letters are as large as your screen allows, so the letter size in Quran settings does not change them. Turn your phone sideways for larger letters.',
              'A few āyāt chosen for you, such as a duʿā, are shown as text, because they are not whole pages.',
            ],
          },
          {
            heading: 'Moving through the pages',
            paragraphs: [
              'The page with your āyah opens first. Scroll down and the next pages follow. The button at the top adds the page before.',
              'The menu with the āyah number takes you to any āyah of the surah. The page number and the juz are under each page.',
            ],
          },
          {
            heading: 'Tajwid colours',
            paragraphs: [
              'The colours show where a rule of tajwid applies, such as a madd or a ghunna. They come from Quran Foundation, the makers of Quran.com, and are part of its fonts. We did not choose them.',
              'Tap Colour key under a page to see what each colour means. The numbers in it are counts, the length of a madd.',
              'The switch Tajwid colours at the top turns them off and on. The colours are a help. They do not replace learning to recite with a teacher.',
            ],
          },
          {
            heading: 'The buttons of an āyah',
            paragraphs: [
              'Tap an āyah to recite, save, share or note it, or to read its tafsir. Tap it again to hide the buttons. Your place, your daily goal and the timer work as in the other views.',
            ],
          },
          {
            heading: 'Without internet',
            paragraphs: [
              'A page needs the internet the first time you open it. Pages you have opened before also open without it. If a page cannot be loaded, you can read on as text at once.',
            ],
          },
          {
            heading: 'With a screen reader',
            paragraphs: [
              'A screen reader reads the same āyāt from our Arabic text, one at a time, and each one is a button.',
            ],
          },
        ],
        cta: 'Open the Quran',
      },
      bn: {
        title: 'মুসহাফের পৃষ্ঠা',
        summary: 'ছাপা মুসহাফের মতো পৃষ্ঠা ধরে কুরআন পড়ুন, তাজবীদের রংসহ বা রং ছাড়া।',
        sections: [
          {
            heading: 'মুসহাফ খোলা',
            paragraphs: ['মুসহাফ পাবেন পৃষ্ঠা ধরনের ভেতরে।'],
            steps: [
              'যেকোনো সূরা খুলুন।',
              'উপরে তৃতীয় আইকন, পৃষ্ঠা, চাপুন।',
              'তার নিচে মুসহাফ বেছে নিন। ফিরে যেতে লেখা বেছে নিন।',
            ],
          },
          {
            heading: 'দেখতে কেমন',
            paragraphs: [
              'মোট ৬০৪টি পৃষ্ঠা। প্রায় সব পৃষ্ঠায় ১৫টি লাইন, আর প্রতি লাইনে মদীনায় ছাপা মুসহাফের একই শব্দ থাকে। সেই মুসহাফ দেখে হিফয করলে প্রতিটি আয়াত আপনার চেনা জায়গাতেই পাবেন। বাংলাদেশের অনেক মুসহাফসহ অন্য ছাপায় লাইন ও পৃষ্ঠা আলাদা হতে পারে।',
              'পর্দায় যতটা জায়গা আছে, হরফ ততটাই বড় হয়। তাই কুরআন সেটিংসের লেখার আকারে এটি বদলায় না। আরও বড় হরফের জন্য ফোন আড়াআড়ি ধরুন।',
              'দুআর মতো বেছে দেওয়া কয়েকটি আয়াত লেখা হিসেবেই দেখায়, কারণ সেগুলো পুরো পৃষ্ঠা নয়।',
            ],
          },
          {
            heading: 'এক পৃষ্ঠা থেকে অন্য পৃষ্ঠায়',
            paragraphs: [
              'প্রথমে আপনার আয়াতের পৃষ্ঠাটি খোলে। নিচে স্ক্রল করলে পরের পৃষ্ঠাগুলো আসে। উপরের বোতামে আগের পৃষ্ঠা যোগ হয়।',
              'আয়াত নম্বরের মেনু থেকে সূরার যেকোনো আয়াতে যেতে পারেন। প্রতি পৃষ্ঠার নিচে পৃষ্ঠা নম্বর ও জুয লেখা থাকে।',
            ],
          },
          {
            heading: 'তাজবীদের রং',
            paragraphs: [
              'কোথায় তাজবীদের কোন নিয়ম আছে, যেমন মাদ বা গুন্নাহ, রং তা দেখায়। রংগুলো Quran.com-এর নির্মাতা কুরআন ফাউন্ডেশনের, তাদের ফন্টেরই অংশ। আমরা এগুলো বেছে নিইনি।',
              'কোন রঙের কী অর্থ, তা দেখতে পৃষ্ঠার নিচে "রঙের অর্থ" চাপুন। সেখানে সংখ্যাগুলো মাদ কতটুকু লম্বা হবে তার মাত্রা।',
              'উপরের "তাজবীদের রং" সুইচ দিয়ে রং বন্ধ বা চালু করুন। রং শুধু সহায়ক। শিক্ষকের কাছে তিলাওয়াত শেখার বিকল্প নয়।',
            ],
          },
          {
            heading: 'আয়াতের বোতামগুলো',
            paragraphs: [
              'আয়াতে ট্যাপ করে তিলাওয়াত শুনুন, সেভ করুন, শেয়ার করুন, নোট লিখুন বা তাফসীর পড়ুন। আবার ট্যাপ করলে বোতামগুলো চলে যায়। আপনার পড়ার জায়গা, দৈনিক লক্ষ্য ও টাইমার অন্য ধরনগুলোর মতোই চলে।',
            ],
          },
          {
            heading: 'ইন্টারনেট ছাড়া',
            paragraphs: [
              'কোনো পৃষ্ঠা প্রথমবার খুলতে ইন্টারনেট লাগে। আগে খোলা পৃষ্ঠা ইন্টারনেট ছাড়াও খোলে। কোনো পৃষ্ঠা লোড না হলে তখনই লেখা হিসেবে পড়তে পারেন।',
            ],
          },
          {
            heading: 'স্ক্রিন রিডারে',
            paragraphs: [
              'স্ক্রিন রিডার একই আয়াতগুলো আমাদের আরবি লেখা থেকে একটি একটি করে পড়ে, আর প্রতিটি আয়াত একটি বোতাম।',
            ],
          },
        ],
        cta: 'কুরআন খুলুন',
      },
    },
  },
  {
    slug: 'quran-translations',
    parent: 'quran-habit',
    icon: 'book',
    appPath: '/quran',
    updated: '2026-12-26',
    text: {
      en: {
        title: 'Choosing a translation',
        summary: 'Six Bangla translations and one English. Read one, or two together.',
        sections: [
          {
            heading: 'Changing the translation',
            paragraphs: ['Your choice stays until you change it, also when you switch language.'],
            steps: [
              'Open Quran settings with the gear icon in the Quran section.',
              'Under Translations, choose the first one in Primary.',
              'If you want two together, choose another in Second.',
              'It is saved at once. The reader shows your choice under each āyah in the One āyah and List views.',
            ],
          },
          {
            heading: 'The translations',
            paragraphs: ['You can choose from these:'],
            list: [
              'English: Ṣaḥīḥ International',
              'Bangla: Muhiuddin Khan. This is the first choice when the app is in Bangla.',
              'Bangla: Zohurul Hoque',
              'Bangla: Abu Bakr Zakaria',
              'Bangla: Taisirul Quran (Tawheed Publication)',
              'Bangla: Rawai Al-bayan (Bayaan Foundation)',
              'Bangla: Mujibur Rahman (Darussalaam Publication)',
            ],
          },
          {
            heading: 'Numbers in brackets',
            paragraphs: [
              "Abu Bakr Zakaria's translation has numbers such as [1]. They point to the notes in his tafsir, which you can choose in the tafsir panel. They are not part of the āyah.",
            ],
          },
          {
            heading: 'Without internet',
            paragraphs: [
              'A surah you have opened stays on your device and opens without a connection. The last four come from Quran Foundation. They are renewed when you are online, so corrections reach you. A copy not renewed for a week is removed the next time you read online.',
            ],
          },
        ],
        note: {
          after: 1,
          bold: 'A translation carries the meaning, not the Quran itself.',
          text: ' Translators choose different words. If something is unclear, read a tafsir or ask a scholar.',
        },
        cta: 'Open the Quran',
      },
      bn: {
        title: 'অনুবাদ বেছে নেওয়া',
        summary: 'ছয়টি বাংলা ও একটি ইংরেজি অনুবাদ। একটি পড়ুন, বা দুটি একসাথে।',
        sections: [
          {
            heading: 'অনুবাদ বদলানো',
            paragraphs: ['আপনি না বদলানো পর্যন্ত পছন্দটি থাকে, অ্যাপের ভাষা বদলালেও।'],
            steps: [
              'কুরআন অংশে গিয়ার আইকন চেপে কুরআন সেটিংস খুলুন।',
              'অনুবাদের নিচে "প্রথম" ঘরে প্রথমটি বেছে নিন।',
              'দুটি একসাথে চাইলে "দ্বিতীয় (ঐচ্ছিক)" ঘরে আরেকটি বেছে নিন।',
              'সাথে সাথেই সেভ হয়। এক আয়াত ও তালিকায় প্রতিটি আয়াতের নিচে আপনার পছন্দের অনুবাদ দেখা যাবে।',
            ],
          },
          {
            heading: 'অনুবাদগুলো',
            paragraphs: ['এগুলো থেকে বেছে নিতে পারেন:'],
            list: [
              'ইংরেজি: Ṣaḥīḥ International',
              'বাংলা: মুহিউদ্দীন খান। অ্যাপ বাংলায় থাকলে শুরুতে এটিই থাকে।',
              'বাংলা: জহুরুল হক',
              'বাংলা: আবু বকর জাকারিয়া',
              'বাংলা: তাইসীরুল কুরআন (তাওহীদ পাবলিকেশন)',
              'বাংলা: রাওয়াই আল-বায়ান (বায়ান ফাউন্ডেশন)',
              'বাংলা: মুজিবুর রহমান (দারুসসালাম পাবলিকেশন)',
            ],
          },
          {
            heading: 'বন্ধনীর সংখ্যা',
            paragraphs: [
              'আবু বকর জাকারিয়ার অনুবাদে [1]-এর মতো সংখ্যা আছে। এগুলো তাঁর তাফসীরের টীকার নম্বর। তাফসীর অংশে সেই তাফসীর বেছে নিতে পারেন। সংখ্যাগুলো আয়াতের অংশ নয়।',
            ],
          },
          {
            heading: 'ইন্টারনেট ছাড়া',
            paragraphs: [
              'যে সূরা একবার খুলেছেন তা আপনার ডিভাইসে থাকে এবং সংযোগ ছাড়াই খোলে। শেষ চারটি আসে কুরআন ফাউন্ডেশন থেকে। অনলাইনে থাকলে এগুলো হালনাগাদ হয়, তাই সংশোধন আপনার কাছে পৌঁছায়। এক সপ্তাহ হালনাগাদ না হলে, পরের বার অনলাইনে পড়ার সময় সেই কপি মুছে যায়।',
            ],
          },
        ],
        note: {
          after: 1,
          bold: 'অনুবাদ কুরআনের অর্থ তুলে ধরে, এটি নিজে কুরআন নয়।',
          text: ' অনুবাদকেরা ভিন্ন ভিন্ন শব্দ বেছে নেন। কিছু অস্পষ্ট লাগলে তাফসীর পড়ুন বা আলেমকে জিজ্ঞেস করুন।',
        },
        cta: 'কুরআন খুলুন',
      },
    },
  },
  {
    slug: 'notes-on-ayat',
    parent: 'quran-habit',
    icon: 'book',
    appPath: '/quran/bookmarks',
    updated: '2026-12-15',
    text: {
      en: {
        title: 'Notes on an āyah',
        summary: 'Write what an āyah means to you and find it again in the Saved tab.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'Some āyāt stay with you: they answer a worry, remind you of a day, or make you grateful. A note keeps that beside the āyah, in your own words.',
            ],
          },
          {
            heading: 'Writing a note',
            paragraphs: ['You need to be signed in.'],
            steps: [
              'Open a surah and tap Notes under the āyah, beside Save. In the Page view, tap the āyah first.',
              'Write as much as you like, up to 4,000 characters. The āyah and its meaning stay above your text.',
              'Tap Save note. The Notes button is filled on āyāt that have one.',
            ],
          },
          {
            heading: 'Finding your notes',
            paragraphs: [
              'Open Saved in the Quran section and choose Notes, between Ayat and Duas. Each note is shown with its āyah, the newest first. From there you can edit it or open the āyah.',
            ],
          },
          {
            heading: 'Changing or deleting',
            paragraphs: [
              'Open the note again to change it. Delete removes it for good. If you leave with unsaved words, the app asks you first.',
            ],
          },
          {
            heading: 'Time for writing',
            paragraphs: [
              'Take your time. The minutes you spend writing are kept in your Quran session history as note time, apart from reading and tafsir.',
            ],
          },
          {
            heading: 'Your privacy',
            paragraphs: [
              'Only you see your notes in the app; friends never do. They are encrypted before they are stored, they are in the backup you can download, and they are deleted with your Quran data or your account.',
            ],
          },
        ],
        note: {
          after: 0,
          bold: 'A note is your own reflection, not a tafsir.',
          text: ' For what an āyah means, read its tafsir or ask a scholar.',
        },
        cta: 'Open Saved',
      },
      bn: {
        title: 'আয়াতে নোট',
        summary: 'একটি আয়াত আপনার কাছে কী অর্থ বহন করে লিখে রাখুন, সংরক্ষিত ট্যাবে আবার খুঁজে পান।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'কিছু আয়াত মনে থেকে যায়: কোনো দুশ্চিন্তার উত্তর দেয়, কোনো দিনের কথা মনে করায়, বা মনে কৃতজ্ঞতা আনে। নোট সেই কথাটি আপনার নিজের ভাষায় আয়াতের পাশে রেখে দেয়।',
            ],
          },
          {
            heading: 'নোট লেখা',
            paragraphs: ['আগে সাইন ইন করা থাকতে হবে।'],
            steps: [
              'একটি সূরা খুলে আয়াতের নিচে সেভের পাশে নোট চাপুন। পৃষ্ঠায় আগে আয়াতে ট্যাপ করুন।',
              'যত ইচ্ছা লিখুন, সর্বোচ্চ ৪,০০০ অক্ষর। আয়াত ও তার অর্থ আপনার লেখার উপরে থাকে।',
              'নোট সেভ করুন চাপুন। যে আয়াতে নোট আছে সেখানে নোট বোতামটি ভরাট দেখায়।',
            ],
          },
          {
            heading: 'নোট খুঁজে পাওয়া',
            paragraphs: [
              'কুরআন অংশে সংরক্ষিত খুলে আয়াত ও দোয়ার মাঝে নোট বেছে নিন। প্রতিটি নোট তার আয়াতসহ দেখা যায়, নতুনটি আগে। সেখান থেকে নোট সম্পাদনা করতে বা আয়াতটি খুলতে পারেন।',
            ],
          },
          {
            heading: 'বদলানো বা মুছে ফেলা',
            paragraphs: [
              'বদলাতে নোটটি আবার খুলুন। মুছুন চাপলে সেটি স্থায়ীভাবে চলে যায়। সেভ না করে বের হতে চাইলে অ্যাপ আগে জিজ্ঞেস করে।',
            ],
          },
          {
            heading: 'লেখার সময়',
            paragraphs: [
              'সময় নিয়ে লিখুন। লেখার মিনিটগুলো আপনার কুরআন সেশনের ইতিহাসে নোটের সময় হিসেবে থাকে, পড়া ও তাফসীর থেকে আলাদা।',
            ],
          },
          {
            heading: 'আপনার গোপনীয়তা',
            paragraphs: [
              'অ্যাপে আপনার নোট শুধু আপনিই দেখেন, বন্ধুরা কখনো নয়। সংরক্ষণের আগে এগুলো এনক্রিপ্ট করা হয়, আপনার ডাউনলোড করা ব্যাকআপে থাকে, আর কুরআনের ডেটা বা অ্যাকাউন্ট মুছলে মুছে যায়।',
            ],
          },
        ],
        note: {
          after: 0,
          bold: 'নোট আপনার নিজের ভাবনা, তাফসীর নয়।',
          text: ' আয়াতের অর্থ জানতে তাফসীর পড়ুন বা আলেমকে জিজ্ঞেস করুন।',
        },
        cta: 'সংরক্ষিত খুলুন',
      },
    },
  },
  {
    slug: 'sadaqah-history',
    parent: 'getting-started',
    icon: 'people',
    appPath: '/sadaqah/history',
    updated: '2026-12-24',
    text: {
      en: {
        title: 'My sadaqah',
        summary: 'Keep a private record of what you gave to Bustandeen, only if you want one.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'Some people like to look back at what they gave, or need a receipt again. Others prefer to give and leave no trace in their account. Both are fine: you decide for each donation.',
              'It covers sadaqah given to Bustandeen through this app, nothing else.',
            ],
          },
          {
            heading: 'Keeping a donation',
            paragraphs: ['You need to be signed in. The box is off until you tick it.'],
            steps: [
              'Open Sadaqah and tap Give Sadaqah.',
              'Fill in the form and tick "Keep this in my sadaqah history".',
              'Submit. You will find it under Sadaqah, My sadaqah.',
            ],
          },
          {
            heading: 'What you see there',
            paragraphs: [
              'Each donation shows its amount, date, Transaction ID and where it stands. The total counts verified donations only.',
            ],
            list: [
              'Being checked: we have not compared it with our records yet.',
              'Verified: it reached us. You can download the receipt again.',
              'Not matched: we could not find it. The email we sent says what to check.',
            ],
          },
          {
            heading: 'If you leave the box off',
            paragraphs: [
              'The donation is not linked to your account and does not appear in My sadaqah. You still get the emails and the receipt. A donation given without the box, or as a guest, cannot be added later.',
            ],
          },
          {
            heading: 'Giving without your name',
            paragraphs: [
              '"Don\'t record my name" and the history are separate choices. With both on, no name is stored, but the donation is still linked to your account so that you can see it.',
            ],
          },
          {
            heading: 'The name on the receipt',
            paragraphs: [
              'The receipt is in English. Write your name, or the name of the person you give for, in English letters, or that line is left out.',
            ],
          },
          {
            heading: 'Removing and privacy',
            paragraphs: [
              'Remove from history unlinks a donation from your account, and it cannot be added back. The donation itself is not affected: we keep its record for accountability.',
              'Only you see your history, friends never do. If you delete your account, every link is removed.',
            ],
          },
        ],
        cta: 'Open My sadaqah',
      },
      bn: {
        title: 'আমার সদকা',
        summary: 'Bustandeen-এ যা দান করেছেন তার ব্যক্তিগত তালিকা, শুধু আপনি চাইলে।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'কেউ পরে ফিরে দেখতে চান কী দান করেছেন, বা রসিদটি আবার দরকার হয়। কেউ আবার চান অ্যাকাউন্টে কোনো চিহ্ন না থাকুক। দুটোই ঠিক আছে: প্রতিটি দানের সময় আপনিই ঠিক করবেন।',
              'এখানে শুধু এই অ্যাপ দিয়ে Bustandeen-কে দেওয়া সদকাই থাকে।',
            ],
          },
          {
            heading: 'দান তালিকায় রাখা',
            paragraphs: ['সাইন ইন করা থাকতে হবে। আপনি টিক না দেওয়া পর্যন্ত এটি বন্ধ থাকে।'],
            steps: [
              'সদকা খুলে দান করার বোতাম চাপুন।',
              'ফর্ম পূরণ করে "এটি আমার সদকার তালিকায় রাখুন"-এ টিক দিন।',
              'জমা দিন। সদকা পাতার আমার সদকায় এটি পাবেন।',
            ],
          },
          {
            heading: 'সেখানে কী দেখবেন',
            paragraphs: [
              'প্রতিটি দানের পরিমাণ, তারিখ, ট্রানজ্যাকশন আইডি ও বর্তমান অবস্থা দেখা যায়। মোট হিসাবে শুধু যাচাই হওয়া দান ধরা হয়।',
            ],
            list: [
              'যাচাই চলছে: আমরা এখনো রেকর্ডের সাথে মিলিয়ে দেখিনি।',
              'যাচাই হয়েছে: দানটি আমরা পেয়েছি। রসিদ আবার ডাউনলোড করতে পারবেন।',
              'মেলেনি: আমরা দানটি খুঁজে পাইনি। কী মিলিয়ে দেখতে হবে, তা ইমেইলে লেখা আছে।',
            ],
          },
          {
            heading: 'টিক না দিলে',
            paragraphs: [
              'দানটি আপনার অ্যাকাউন্টের সাথে যুক্ত হয় না, আমার সদকাতেও দেখা যায় না। ইমেইল ও রসিদ ঠিকই পাবেন। টিক ছাড়া বা সাইন ইন না করে দেওয়া দান পরে যোগ করা যায় না।',
            ],
          },
          {
            heading: 'নাম ছাড়া দান',
            paragraphs: [
              'নাম সংরক্ষণ না করা আর তালিকায় রাখা দুটি আলাদা পছন্দ। দুটোই বেছে নিলে কোনো নাম রাখা হয় না, তবে আপনি যেন দেখতে পান সেজন্য দানটি আপনার অ্যাকাউন্টের সাথে যুক্ত থাকে।',
            ],
          },
          {
            heading: 'রসিদে নাম',
            paragraphs: [
              'রসিদ ইংরেজিতে। আপনার নাম, বা যার পক্ষ থেকে দিচ্ছেন তার নাম, ইংরেজি অক্ষরে লিখুন। না হলে সেই লাইনটি রসিদে থাকে না।',
            ],
          },
          {
            heading: 'সরানো ও গোপনীয়তা',
            paragraphs: [
              'তালিকা থেকে সরান চাপলে দানটি আর আপনার অ্যাকাউন্টের সাথে যুক্ত থাকে না, পরে আবার যোগও করা যায় না। দানটি যেমন আছে তেমনই থাকে: জবাবদিহির জন্য এর রেকর্ড আমরা রাখি।',
              'আপনার তালিকা শুধু আপনিই দেখেন, বন্ধুরা কখনো নয়। অ্যাকাউন্ট মুছলে সব সংযোগ মুছে যায়।',
            ],
          },
        ],
        cta: 'আমার সদকা খুলুন',
      },
    },
  },
  {
    slug: 'settings-page',
    parent: 'getting-started',
    icon: 'start',
    appPath: '/settings',
    updated: '2026-12-29',
    text: {
      en: {
        title: 'Finding your way in Settings',
        summary: 'What sits where in Settings, with or without an account.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'Settings opens as one short list. What people change often is at the top and changes right there. Everything else is one tap away, on a small page of its own.',
              'On a computer, all the pages are in a menu at the side, and the one you choose opens next to it.',
              'Open it from the menu behind your picture, at the top of the app. Without an account, go to bustandeen.com/settings.',
            ],
          },
          {
            heading: 'Everyday',
            paragraphs: ['Three things, at the very top.'],
            list: [
              'Language: tap English or বাংলা.',
              'Prayer times location: see it, change it or clear it. It never leaves your device.',
              'I am travelling: switches Musafir mode on or off. While it is on, a row below opens your journey.',
            ],
          },
          {
            heading: 'The app',
            paragraphs: ['Under each name you see what is chosen now.'],
            list: [
              'Theme, font and comfort: dark or light, the Bangla font, high contrast, vibration and fewer animations.',
              'Home screen: how much Home shows about special days, and which parts it has.',
              'Hijri date and new day: the Hijri date of your country, and when a new day starts for zikr, Quran, adhkar and hifz.',
            ],
          },
          {
            heading: 'Settings for each part',
            paragraphs: [
              'Prayer times, the Salat Tracker, Quran and the others keep their own settings. A tap here opens them for you, so you do not have to look for the gear icon first. The zikr library is here too.',
            ],
          },
          {
            heading: 'Your data',
            paragraphs: ['For people with an account.'],
            list: [
              'Backup and restore: save a copy, bring it back, or download an Excel report.',
              'Fresh start: count again from today. Nothing is deleted.',
              'Emails and visit counting: choose whether we may send news, and whether visits may be counted.',
              'Delete data or account: the last row, on its own. Each part of the app is deleted separately, and it always asks first.',
            ],
          },
          {
            heading: 'Without an account',
            paragraphs: [
              'You can use Settings without signing in. Your choices are kept on this device. Backups, the zikr library and deleting need an account, so they are not in the list.',
            ],
          },
          {
            heading: 'Common questions',
            paragraphs: [
              'Did my old choices change? No. Everything you had chosen stays as it was, only its place is new.',
              'Do old links still work? Yes. A link from an old email opens the right page.',
            ],
          },
        ],
        cta: 'Open Settings',
      },
      bn: {
        title: 'সেটিংসে কোথায় কী আছে',
        summary: 'সেটিংসে কোনটি কোথায় পাবেন, অ্যাকাউন্ট থাকুক বা না থাকুক।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'সেটিংস এখন একটি ছোট তালিকা। যা মানুষ বেশি বদলান, তা সবার উপরে, আর সেখানেই বদলে যায়। বাকি সব এক চাপ দূরে, নিজের ছোট পাতায়।',
              'কম্পিউটারে সব পাতা পাশের একটি মেনুতে থাকে, আর যেটি বেছে নেবেন তা তার পাশেই খোলে।',
              'অ্যাপের উপরে আপনার ছবিতে চাপলে যে মেনু আসে, সেখান থেকে খুলুন। অ্যাকাউন্ট না থাকলে যান bustandeen.com/settings ঠিকানায়।',
            ],
          },
          {
            heading: 'প্রতিদিনের',
            paragraphs: ['সবার উপরে তিনটি জিনিস।'],
            list: [
              'ভাষা: English বা বাংলা চাপুন।',
              'নামাজের সময়ের অবস্থান: দেখুন, বদলান বা মুছুন। এটি আপনার ডিভাইসের বাইরে যায় না।',
              'আমি সফরে আছি: মুসাফির মোড চালু বা বন্ধ করে। চালু থাকলে নিচের একটি সারি থেকে সফরের বিস্তারিত খোলে।',
            ],
          },
          {
            heading: 'অ্যাপ',
            paragraphs: ['প্রতিটি নামের নিচে দেখবেন এখন কী বাছা আছে।'],
            list: [
              'থিম, ফন্ট ও স্বাচ্ছন্দ্য: ডার্ক বা লাইট, বাংলা ফন্ট, উচ্চ কনট্রাস্ট, কম্পন ও কম অ্যানিমেশন।',
              'হোম স্ক্রিন: বিশেষ দিন হোমে কতটা দেখাবে, আর হোমে কোন কোন অংশ থাকবে।',
              'হিজরি তারিখ ও নতুন দিন: আপনার দেশের হিজরি তারিখ, আর যিকির, কুরআন, আযকার ও হিফযের নতুন দিন কখন শুরু হবে।',
            ],
          },
          {
            heading: 'প্রতিটি অংশের সেটিংস',
            paragraphs: [
              'নামাজের সময়, নামাজ, কুরআন ও অন্য অংশগুলোর নিজের সেটিংস আছে। এখানে চাপলে সরাসরি সেটিই খোলে, আগে গিয়ার আইকন খুঁজতে হয় না। যিকির লাইব্রেরিও এখানে।',
            ],
          },
          {
            heading: 'আপনার তথ্য',
            paragraphs: ['যাদের অ্যাকাউন্ট আছে, তাদের জন্য।'],
            list: [
              'ব্যাকআপ ও পুনরুদ্ধার: একটি কপি রাখুন, ফিরিয়ে আনুন, বা এক্সেল রিপোর্ট নামান।',
              'নতুন শুরু: আজ থেকে আবার গণনা। কিছুই মুছবে না।',
              'ইমেইল ও ভিজিট গণনা: আমরা খবর পাঠাব কি না, আর ভিজিট গোনা যাবে কি না, বেছে নিন।',
              'তথ্য বা অ্যাকাউন্ট মুছুন: শেষ সারি, আলাদা করে রাখা। অ্যাপের প্রতিটি অংশ আলাদা মোছা যায়, আর মোছার আগে সবসময় জিজ্ঞেস করে।',
            ],
          },
          {
            heading: 'অ্যাকাউন্ট ছাড়া',
            paragraphs: [
              'সাইন ইন না করেও সেটিংস ব্যবহার করতে পারেন। আপনার পছন্দগুলো এই ডিভাইসেই থাকে। ব্যাকআপ, যিকির লাইব্রেরি ও তথ্য মোছার জন্য অ্যাকাউন্ট লাগে, তাই সেগুলো তালিকায় থাকে না।',
            ],
          },
          {
            heading: 'সাধারণ প্রশ্ন',
            paragraphs: [
              'আমার আগের পছন্দগুলো কি বদলে গেছে? না। যা বেছেছিলেন সব আগের মতোই আছে, শুধু জায়গা নতুন।',
              'পুরোনো লিংক কি কাজ করে? হ্যাঁ। পুরোনো ইমেইলের লিংক ঠিক পাতাতেই নিয়ে যায়।',
            ],
          },
        ],
        cta: 'সেটিংস খুলুন',
      },
    },
  },
  {
    slug: 'your-profile',
    parent: 'getting-started',
    icon: 'start',
    appPath: '/profile',
    updated: '2026-12-29',
    text: {
      en: {
        title: 'Your profile and picture',
        summary: 'Change your name, picture and details, and see what friends can see.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'Profile holds what the app knows about you. Everything except your sign-in email is optional, and you can change it whenever you like.',
            ],
          },
          {
            heading: 'Open it',
            paragraphs: ['It is one tap away in two places.'],
            list: [
              'Tap your picture at the top of any page, then your name.',
              'In Settings, tap your name.',
            ],
          },
          {
            heading: 'Choose a picture',
            paragraphs: [
              'There are 35 drawn pictures: the sky, the masjid, land and water, everyday things, patterns and the garden. None of them shows a person or an animal.',
            ],
            steps: ['Tap Change picture.', 'Tap the one you like. It is saved at once.'],
          },
          {
            heading: 'Your Google photo',
            paragraphs: [
              'If you signed in with Google and have a photo there, it is the first choice in the same list. You cannot upload a photo of your own.',
            ],
          },
          {
            heading: 'Change your details',
            paragraphs: [
              'Fill in what you want and leave the rest empty. A bar at the bottom shows that something is not saved yet.',
            ],
            steps: ['Change a field.', 'Tap Save, or Undo to go back to what was saved.'],
          },
          {
            heading: 'What friends see',
            paragraphs: [
              'From this page, friends see only your display name, picture and country. They do not see your birth date, gender, city, bio or work.',
            ],
          },
          {
            heading: 'Common questions',
            paragraphs: [
              'Do I lose the picture I had? No. It is still there, drawn in the new style.',
              'Can I have no picture? Until you choose one, the first letter of your name is shown.',
            ],
          },
        ],
        cta: 'Open Profile',
      },
      bn: {
        title: 'আপনার প্রোফাইল ও ছবি',
        summary: 'নাম, ছবি ও অন্য তথ্য বদলান, আর বন্ধুরা কী দেখে তা জানুন।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'অ্যাপ আপনার সম্পর্কে যা জানে, তা প্রোফাইলে থাকে। সাইন ইনের ইমেইল ছাড়া সবই ঐচ্ছিক, আর যখন ইচ্ছা বদলাতে পারেন।',
            ],
          },
          {
            heading: 'কোথায় পাবেন',
            paragraphs: ['দুই জায়গা থেকে এক চাপেই খোলে।'],
            list: [
              'যেকোনো পাতার উপরে আপনার ছবিতে চাপুন, তারপর আপনার নামে।',
              'সেটিংসে আপনার নামে চাপুন।',
            ],
          },
          {
            heading: 'ছবি বেছে নিন',
            paragraphs: [
              'আঁকা ৩৫টি ছবি আছে: আকাশ, মসজিদ, মাটি ও পানি, নিত্যদিনের জিনিস, নকশা ও বাগান। কোনোটিতেই মানুষ বা প্রাণীর ছবি নেই।',
            ],
            steps: ['"ছবি বদলান" চাপুন।', 'যেটি ভালো লাগে তাতে চাপুন। সঙ্গে সঙ্গেই সংরক্ষণ হয়।'],
          },
          {
            heading: 'আপনার গুগল ছবি',
            paragraphs: [
              'গুগল দিয়ে সাইন ইন করলে আর সেখানে ছবি থাকলে, একই তালিকার শুরুতে সেটি পাবেন। নিজের ছবি আপলোড করা যায় না।',
            ],
          },
          {
            heading: 'তথ্য বদলান',
            paragraphs: [
              'যা ইচ্ছা লিখুন, বাকিটা খালি রাখুন। কিছু সংরক্ষণ বাকি থাকলে নিচে একটি বার তা জানায়।',
            ],
            steps: ['কোনো ঘর বদলান।', '"সংরক্ষণ" চাপুন, আর আগের তথ্যে ফিরতে "ফিরিয়ে নিন" চাপুন।'],
          },
          {
            heading: 'বন্ধুরা কী দেখে',
            paragraphs: [
              'এই পাতা থেকে বন্ধুরা শুধু আপনার প্রদর্শিত নাম, ছবি ও দেশ দেখে। জন্ম তারিখ, লিঙ্গ, শহর, বায়ো বা পেশা দেখে না।',
            ],
          },
          {
            heading: 'সাধারণ প্রশ্ন',
            paragraphs: [
              'আমার আগের ছবিটি কি হারিয়ে গেছে? না। সেটি আছে, শুধু নতুন ভাবে আঁকা।',
              'ছবি না রাখলে কী হয়? ছবি না বাছা পর্যন্ত আপনার নামের প্রথম অক্ষর দেখা যায়।',
            ],
          },
        ],
        cta: 'প্রোফাইল খুলুন',
      },
    },
  },
  {
    slug: 'deleting-your-account',
    parent: 'getting-started',
    icon: 'start',
    appPath: '/settings/erase#delete-account',
    updated: '2026-12-31',
    text: {
      en: {
        title: 'Deleting your account, and coming back',
        summary:
          'What happens when you delete your account, and how to bring it back within 30 days.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'Your account is yours, and you can leave whenever you like. Sometimes people change their mind, or tap something by mistake. That is why you can close your account first and have it deleted only after 30 days.',
            ],
          },
          {
            heading: 'How to delete it',
            paragraphs: [
              'Would you like to keep a copy? Open Backup and restore in Settings first.',
            ],
            steps: [
              'Sign in, open Settings and tap the last row, Delete data or account.',
              'At the bottom, tap Delete account and choose one of the two ways.',
              'Verify with your password or with Google that it is you.',
            ],
          },
          {
            heading: 'The two ways',
            paragraphs: ['The first one is chosen until you pick the other.'],
            list: [
              'Close now, delete after 30 days: nothing is lost yet, and you can come back.',
              'Delete now, for good: everything is erased right away and cannot be brought back.',
            ],
          },
          {
            heading: 'During the 30 days',
            paragraphs: ['Your account is closed on every device. Your records stay as they were.'],
            list: [
              'Your friends no longer see you, and your invite link does not work.',
              'We send you no more update emails.',
              'Nothing new is recorded.',
            ],
          },
          {
            heading: 'Coming back',
            paragraphs: [
              'Sign in as before and tap "Bring my account back". Your records and your friends are there again. Signing in alone changes nothing: a phone that is still signed in cannot undo your choice.',
              'The two lines you may have written on the birthday page are kept only on your device, so they are removed at once and do not come back.',
            ],
          },
          {
            heading: 'After 30 days',
            paragraphs: [
              'Everything you logged is deleted, and your login with it. This cannot be undone. You are always welcome to open a new account. What stays, such as donation records, is listed on the page "Delete your account".',
            ],
          },
          {
            heading: 'In the Android app',
            paragraphs: [
              'You have the same two ways in the app. Open More, then Account, then Delete account, and choose one. Then verify with your password or with Google that it is you.',
            ],
          },
          {
            heading: 'If our team closed your account',
            paragraphs: [
              'Signing in then shows the day it will be deleted. If you think it is a mistake, write to ansar@bustandeen.com before that day.',
            ],
          },
        ],
        cta: 'Open Settings',
      },
      bn: {
        title: 'অ্যাকাউন্ট মুছে ফেলা, আর ফিরে আসা',
        summary: 'অ্যাকাউন্ট মুছলে কী হয়, আর ৩০ দিনের মধ্যে কীভাবে তা ফিরিয়ে আনবেন।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'অ্যাকাউন্টটি আপনার, যখন ইচ্ছা আপনি চলে যেতে পারেন। কখনো মানুষ মত বদলান, কখনো ভুল করে কিছু চেপে ফেলেন। তাই আগে অ্যাকাউন্ট বন্ধ করা যায়, যা মুছে যায় ৩০ দিন পর।',
            ],
          },
          {
            heading: 'কীভাবে মুছবেন',
            paragraphs: ['একটি কপি রাখতে চান? আগে সেটিংসে "ব্যাকআপ ও পুনরুদ্ধার" খুলুন।'],
            steps: [
              'সাইন ইন করে সেটিংস খুলুন, শেষ সারি "তথ্য বা অ্যাকাউন্ট মুছুন" চাপুন।',
              'নিচে "অ্যাকাউন্ট মুছে ফেলুন" চাপুন এবং দুটি উপায়ের একটি বেছে নিন।',
              'পাসওয়ার্ড বা গুগল দিয়ে যাচাই করুন যে এটি আপনিই।',
            ],
          },
          {
            heading: 'দুটি উপায়',
            paragraphs: ['আপনি অন্যটি না বাছা পর্যন্ত প্রথমটিই বাছা থাকে।'],
            list: [
              'এখন বন্ধ করুন, ৩০ দিন পর মুছে যাবে: এখনই কিছু হারায় না, আপনি ফিরে আসতে পারেন।',
              'এখনই চিরতরে মুছুন: সবকিছু সঙ্গে সঙ্গে মুছে যায়, আর ফেরানো যায় না।',
            ],
          },
          {
            heading: 'এই ৩০ দিনে',
            paragraphs: ['সব ডিভাইসে আপনার অ্যাকাউন্ট বন্ধ থাকে। আপনার রেকর্ড যেমন ছিল তেমনই থাকে।'],
            list: [
              'বন্ধুরা আপনাকে আর দেখেন না, আপনার আমন্ত্রণের লিংকও কাজ করে না।',
              'আমরা আপনাকে আর খবরের ইমেইল পাঠাই না।',
              'নতুন কিছু রেকর্ড হয় না।',
            ],
          },
          {
            heading: 'ফিরে আসা',
            paragraphs: [
              'আগের মতো সাইন ইন করে "আমার অ্যাকাউন্ট ফিরিয়ে আনুন" চাপুন। আপনার রেকর্ড ও বন্ধুরা আবার আগের মতো থাকবে। শুধু সাইন ইন করলে কিছু বদলায় না: কোনো ফোনে সাইন ইন করা থেকে গেলেও তা আপনার সিদ্ধান্ত বাতিল করতে পারে না।',
              'জন্মদিনের পাতায় যে দুটি কথা লিখেছিলেন, তা শুধু আপনার ডিভাইসে থাকে। তাই সেগুলো সঙ্গে সঙ্গে মুছে যায়, আর ফিরে আসে না।',
            ],
          },
          {
            heading: '৩০ দিন পর',
            paragraphs: [
              'আপনার লেখা সবকিছু এবং আপনার লগইন মুছে যায়। এটি আর ফেরানো যায় না। চাইলে যেকোনো সময় নতুন অ্যাকাউন্ট খুলতে পারেন। দানের রেকর্ডের মতো যা থেকে যায়, তার তালিকা আছে "আপনার অ্যাকাউন্ট মুছে ফেলুন" পাতায়।',
            ],
          },
          {
            heading: 'অ্যান্ড্রয়েড অ্যাপে',
            paragraphs: [
              'অ্যাপেও একই দুটি উপায় আছে। "আরও", তারপর "অ্যাকাউন্ট", তারপর "অ্যাকাউন্ট মুছে ফেলুন" খুলে একটি বেছে নিন। তারপর পাসওয়ার্ড বা গুগল দিয়ে যাচাই করুন যে এটি আপনিই।',
            ],
          },
          {
            heading: 'আমাদের টিম অ্যাকাউন্ট বন্ধ করলে',
            paragraphs: [
              'তখন সাইন ইন করলে দেখবেন কোন দিন তা মুছে যাবে। ভুল মনে হলে সেই দিনের আগে ansar@bustandeen.com ঠিকানায় লিখুন।',
            ],
          },
        ],
        cta: 'সেটিংস খুলুন',
      },
    },
  },
  {
    slug: 'emails-from-bustandeen',
    parent: 'getting-started',
    icon: 'start',
    appPath: '/settings/privacy',
    updated: '2026-12-28',
    text: {
      en: {
        title: 'Emails from Bustandeen',
        summary: 'Which emails we send, and how to stop the ones you do not want.',
        sections: [
          {
            heading: 'Emails you can turn off',
            paragraphs: ['We call these update emails. We send them rarely.'],
            list: [
              'News about Bustandeen, such as a new feature.',
              'A gentle note when you have been away for a long time.',
            ],
          },
          {
            heading: 'Emails that always reach you',
            paragraphs: ['These answer something you did, so the switch does not change them.'],
            list: [
              'Links to sign up, confirm your email or reset your password.',
              'Replies to feedback, zikr requests and other messages you send us.',
              'The status and the receipt of your sadaqah.',
            ],
          },
          {
            heading: 'Turning them off from an email',
            paragraphs: ['You do not need to sign in.'],
            steps: [
              'Open any update email and go to its last line.',
              'Tap "Stop update emails".',
              'On the page that opens, tap Stop update emails to confirm.',
            ],
          },
          {
            heading: 'Turning them off in the app',
            paragraphs: ['You need to be signed in.'],
            steps: [
              'Open Settings.',
              'Under Your data, tap Emails and visit counting.',
              'Switch Update emails off.',
            ],
          },
          {
            heading: 'Changing your mind',
            paragraphs: [
              'Switch Update emails on again in Settings, or tap "Turn them back on" on the page the link opens. The link in an old email keeps working.',
            ],
          },
          {
            heading: 'Common questions',
            paragraphs: [
              'Some mail apps show their own Unsubscribe button beside our name. It does the same thing.',
              'An email that was already on its way may still arrive after you turn them off.',
              'If you forward an update email, the person who gets it can use your link too. It can only turn these emails off or on, nothing else.',
            ],
          },
        ],
        cta: 'Open Settings',
      },
      bn: {
        title: 'Bustandeen-এর ইমেইল',
        summary: 'আমরা কোন ইমেইল পাঠাই, আর যেগুলো চান না সেগুলো কীভাবে বন্ধ করবেন।',
        sections: [
          {
            heading: 'যে ইমেইল বন্ধ করা যায়',
            paragraphs: ['এগুলোকে আমরা খবরাখবরের ইমেইল বলি। এমন ইমেইল আমরা কমই পাঠাই।'],
            list: [
              'Bustandeen-এর খবর, যেমন নতুন কোনো ফিচার।',
              'অনেক দিন অ্যাপে না এলে একটি কোমল বার্তা।',
            ],
          },
          {
            heading: 'যে ইমেইল সব সময় পাবেন',
            paragraphs: ['এগুলো আপনার কোনো কাজের জবাবে যায়, তাই সুইচটি এগুলো বদলায় না।'],
            list: [
              'সাইন আপ, ইমেইল নিশ্চিত করা বা পাসওয়ার্ড রিসেটের লিংক।',
              'মতামত, যিকিরের অনুরোধ ও আপনার অন্য বার্তার উত্তর।',
              'আপনার সদকার অবস্থা ও রসিদ।',
            ],
          },
          {
            heading: 'ইমেইল থেকে বন্ধ করা',
            paragraphs: ['সাইন ইন করতে হবে না।'],
            steps: [
              'যেকোনো খবরাখবরের ইমেইল খুলে শেষ লাইনে যান।',
              '"Stop update emails" চাপুন।',
              'যে পাতা খুলবে সেখানে খবরাখবরের ইমেইল বন্ধ করুন চেপে নিশ্চিত করুন।',
            ],
          },
          {
            heading: 'অ্যাপ থেকে বন্ধ করা',
            paragraphs: ['সাইন ইন করা থাকতে হবে।'],
            steps: [
              'সেটিংস খুলুন।',
              '"আপনার তথ্য" অংশে "ইমেইল ও ভিজিট গণনা" চাপুন।',
              'খবরাখবরের ইমেইল সুইচটি বন্ধ করুন।',
            ],
          },
          {
            heading: 'মত বদলালে',
            paragraphs: [
              'সেটিংসে খবরাখবরের ইমেইল আবার চালু করুন, অথবা লিংকের পাতায় "আবার চালু করুন" চাপুন। পুরোনো ইমেইলের লিংকও কাজ করে।',
            ],
          },
          {
            heading: 'সাধারণ প্রশ্ন',
            paragraphs: [
              'কিছু ইমেইল অ্যাপ আমাদের নামের পাশে নিজেদের Unsubscribe বোতাম দেখায়। সেটিও একই কাজ করে।',
              'বন্ধ করার আগেই পাঠানো হয়ে গেছে এমন ইমেইল পরে এসে পৌঁছাতে পারে।',
              'খবরাখবরের ইমেইল কাউকে ফরোয়ার্ড করলে তিনিও আপনার লিংকটি ব্যবহার করতে পারবেন। লিংকটি দিয়ে শুধু এই ইমেইল বন্ধ বা চালু করা যায়, আর কিছু নয়।',
            ],
          },
        ],
        cta: 'সেটিংস খুলুন',
      },
    },
  },
  {
    slug: 'birth-date-reminder',
    parent: 'getting-started',
    icon: 'leaf',
    appPath: '/birthday',
    updated: '2026-12-26',
    text: {
      en: {
        title: 'A quiet reminder on your birth date',
        summary: 'One card a year to look back, give thanks and plan one good deed.',
        sections: [
          {
            heading: 'What it is, and what it is not',
            paragraphs: [
              'The date is only a reminder of how far you have come. There is no greeting, no party and no special worship for it. Scholars differ on marking a birthday, and many say not to celebrate it, so we do not.',
              'Everything on the page is good on any day of the year.',
            ],
          },
          {
            heading: 'Turning it on',
            paragraphs: ['It is on by default, but it needs your birth date.'],
            steps: [
              'Sign in and open Profile.',
              'Choose your Birth Date and save.',
              'On that day, Home shows one card. Tap it to open the page.',
            ],
          },
          {
            heading: 'What is on the page',
            paragraphs: ['One part changes with your age. The rest is the same for everyone.'],
            list: [
              'Under 40: two hadith that encourage you to do more good.',
              'At 40: the dua the Quran gives for that age.',
              'After 40: examples of great deeds that came later in life.',
              'For everyone: thanks to Allah, a dua for your parents, and two short questions to answer for yourself.',
            ],
          },
          {
            heading: 'What you write',
            paragraphs: [
              "Your two answers stay in the browser you wrote them in. We never receive them, so they are not in your backup and do not appear on your other devices. If you clear the site's data, they are gone.",
            ],
          },
          {
            heading: 'Turning it off',
            paragraphs: ['Any one of these is enough, and it works on all your devices.'],
            list: [
              'On the Home card: Turn off this reminder.',
              'At the bottom of the page: Turn off this reminder.',
              'In Profile, under Birth Date: the switch Remind me quietly on this day.',
            ],
          },
          {
            heading: 'Common questions',
            paragraphs: [
              'Do friends see it? No. Friends never see your birth date or this card, and we send no email about it.',
              'Is the sadaqah link a birthday charity? No. It is the same sadaqah you can give on any day.',
              'I was born on 29 February. In a year without that day, the card comes on 1 March.',
              'Can I open the page later? Yes. In Profile, tap See the page under Birth Date.',
              'How do I remove my birth date? In Profile, tap Clear beside it and save.',
            ],
          },
        ],
        cta: 'Open the page',
      },
      bn: {
        title: 'জন্ম তারিখে একটি নীরব রিমাইন্ডার',
        summary: 'বছরে একটি কার্ড: ফিরে দেখা, শুকরিয়া আর একটি ভালো কাজের নিয়ত।',
        sections: [
          {
            heading: 'এটি কী, আর কী নয়',
            paragraphs: [
              'তারিখটি শুধু মনে করিয়ে দেয়, আপনি কতটা পথ এসেছেন। এখানে কোনো শুভেচ্ছা, উদযাপন বা এই দিনের আলাদা ইবাদত নেই। জন্মদিন পালন নিয়ে আলেমদের মতভেদ আছে, অনেকেই তা উদযাপন করতে নিষেধ করেন। তাই আমরাও করি না।',
              'পাতার সবকিছু বছরের যেকোনো দিনই ভালো।',
            ],
          },
          {
            heading: 'চালু করা',
            paragraphs: ['এটি শুরু থেকেই চালু থাকে, তবে আপনার জন্ম তারিখ দেওয়া থাকতে হবে।'],
            steps: [
              'সাইন ইন করে প্রোফাইল খুলুন।',
              'জন্ম তারিখ বেছে নিয়ে সংরক্ষণ করুন।',
              'ওই দিন হোমে একটি কার্ড দেখা যাবে। চাপলে পাতাটি খুলবে।',
            ],
          },
          {
            heading: 'পাতায় কী আছে',
            paragraphs: ['একটি অংশ বয়স অনুযায়ী বদলায়। বাকিটা সবার জন্য একই।'],
            list: [
              '৪০-এর আগে: আরও ভালো কাজে উৎসাহ দেয় এমন দুটি হাদীস।',
              '৪০ বছরে: কুরআনে এই বয়সের জন্য যে দোয়া এসেছে।',
              '৪০-এর পরে: জীবনের পরের ভাগে করা বড় আমলের উদাহরণ।',
              'সবার জন্য: আল্লাহর শুকরিয়া, মা-বাবার জন্য দোয়া, আর নিজের জন্য দুটি ছোট প্রশ্ন।',
            ],
          },
          {
            heading: 'আপনি যা লেখেন',
            paragraphs: [
              'আপনার উত্তর দুটি যে ব্রাউজারে লিখেছেন সেখানেই থাকে। আমরা কখনো পাই না, তাই ব্যাকআপে থাকে না এবং আপনার অন্য ডিভাইসেও দেখা যায় না। সাইটের ডেটা মুছলে লেখাগুলোও মুছে যাবে।',
            ],
          },
          {
            heading: 'বন্ধ করা',
            paragraphs: ['নিচের যেকোনো একটিই যথেষ্ট, আর তা আপনার সব ডিভাইসে কাজ করে।'],
            list: [
              'হোমের কার্ডে: এই রিমাইন্ডার বন্ধ করুন।',
              'পাতার নিচে: এই রিমাইন্ডার বন্ধ করুন।',
              'প্রোফাইলে জন্ম তারিখের নিচে: এই দিনে আমাকে নীরবে মনে করিয়ে দিন সুইচটি।',
            ],
          },
          {
            heading: 'সাধারণ প্রশ্ন',
            paragraphs: [
              'বন্ধুরা কি দেখবেন? না। বন্ধুরা আপনার জন্ম তারিখ বা এই কার্ড কখনো দেখেন না, আর এ নিয়ে আমরা কোনো ইমেইল পাঠাই না।',
              'সদকার লিংকটি কি জন্মদিনের দান? না। যেকোনো দিন যে সদকা করেন, এটি সেই সাধারণ সদকাই।',
              'আমার জন্ম ২৯ ফেব্রুয়ারি। যে বছর এই তারিখ নেই, সে বছর কার্ডটি ১ মার্চ আসবে।',
              'পরে কি পাতাটি খোলা যাবে? হ্যাঁ। প্রোফাইলে জন্ম তারিখের নিচে "পাতাটি দেখুন" চাপুন।',
              'জন্ম তারিখ কীভাবে সরাব? প্রোফাইলে তারিখের পাশে "মুছুন" চেপে সংরক্ষণ করুন।',
            ],
          },
        ],
        cta: 'পাতাটি খুলুন',
      },
    },
  },
  {
    slug: 'bangla-font',
    parent: 'getting-started',
    icon: 'leaf',
    appPath: '/settings/look',
    updated: '2026-12-28',
    text: {
      en: {
        title: 'Choosing the Bangla font',
        summary: 'Five ways to show Bangla text, with a sample of each.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'Bangla text in the app is shown in Noto Sans. It is clear at small sizes, and its numbers all have the same width, so clocks and counters stay steady.',
              'If another style is easier for your eyes, you can choose it. Only the look changes, never the words.',
            ],
          },
          {
            heading: 'Changing it',
            paragraphs: ['You do not need to be signed in.'],
            steps: [
              'Open Settings and tap Theme, font and comfort.',
              'Tap Bangla font. The list opens, and each sample is drawn in its own font.',
              'Tap the one you like. The whole app changes at once.',
            ],
          },
          {
            heading: 'The choices',
            paragraphs: ['Try one for a day before you decide.'],
            list: [
              'Noto Sans: the default. Plain and even.',
              'Tiro Bangla: like a printed book. It has no real bold, so headings look light.',
              'Tiro Bangla + Noto Serif: the same book style, with a clear bold.',
              'Anek Bangla: modern, with taller letters.',
              'Google Sans: soft and a little heavier.',
            ],
          },
          {
            heading: 'Where it does not apply',
            paragraphs: [
              'Print sheets, share cards and the Rayhanah report always use Noto Sans, because their layout is fixed. This help site and the public pages use it too.',
              'English and Arabic text do not change. The Quran reader has its own Arabic font setting.',
            ],
          },
          {
            heading: 'Common questions',
            paragraphs: [
              'Does it use more data? A font downloads the first time it is shown. Opening the list downloads all of them, about 0.6 MB in total.',
              'Will my other devices change too? Yes, if you are signed in. Otherwise the choice stays in this browser.',
              'How do I go back? Choose Noto Sans, the first one in the list.',
            ],
          },
        ],
        cta: 'Open Settings',
      },
      bn: {
        title: 'বাংলা ফন্ট বেছে নেওয়া',
        summary: 'বাংলা লেখা দেখার পাঁচটি ধরন, প্রতিটির নমুনাসহ।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'অ্যাপের বাংলা লেখা Noto Sans ফন্টে দেখানো হয়। ছোট আকারেও এটি পরিষ্কার, আর এর সব সংখ্যার প্রস্থ সমান, তাই ঘড়ি ও কাউন্টার স্থির থাকে।',
              'অন্য কোনো ধরন আপনার চোখে আরাম দিলে সেটি বেছে নিতে পারেন। শুধু দেখতে বদলায়, কথা কখনো বদলায় না।',
            ],
          },
          {
            heading: 'বদলানো',
            paragraphs: ['এর জন্য সাইন ইন করতে হয় না।'],
            steps: [
              'সেটিংস খুলে "থিম, ফন্ট ও স্বাচ্ছন্দ্য" চাপুন।',
              'বাংলা ফন্ট চাপুন। তালিকা খুলবে, প্রতিটি নমুনা তার নিজের ফন্টে লেখা।',
              'পছন্দেরটি চাপুন। পুরো অ্যাপ সঙ্গে সঙ্গে বদলে যাবে।',
            ],
          },
          {
            heading: 'কী কী আছে',
            paragraphs: ['সিদ্ধান্ত নেওয়ার আগে একদিন ব্যবহার করে দেখুন।'],
            list: [
              'Noto Sans: ডিফল্ট। সাদামাটা ও সমান।',
              'Tiro Bangla: ছাপা বইয়ের মতো। এর আসল বোল্ড নেই, তাই শিরোনাম হালকা দেখায়।',
              'Tiro Bangla + Noto Serif: একই বইয়ের ধাঁচ, সঙ্গে স্পষ্ট বোল্ড।',
              'Anek Bangla: আধুনিক, অক্ষর একটু লম্বা।',
              'Google Sans: কোমল, একটু ভারী।',
            ],
          },
          {
            heading: 'যেখানে বদলায় না',
            paragraphs: [
              'প্রিন্ট শিট, শেয়ার কার্ড ও রায়হানাহ রিপোর্টে সবসময় Noto Sans থাকে, কারণ এগুলোর বিন্যাস নির্দিষ্ট। এই সাহায্যের সাইট ও পাবলিক পাতাগুলোতেও তাই।',
              'ইংরেজি ও আরবি লেখা বদলায় না। কুরআন রিডারে আরবি ফন্টের আলাদা সেটিং আছে।',
            ],
          },
          {
            heading: 'সাধারণ প্রশ্ন',
            paragraphs: [
              'এতে কি বেশি ডেটা লাগে? কোনো ফন্ট প্রথমবার দেখানোর সময় ডাউনলোড হয়। তালিকা খুললে সবগুলো ডাউনলোড হয়, মোট প্রায় ০.৬ এমবি।',
              'আমার অন্য ডিভাইসেও কি বদলাবে? সাইন ইন করা থাকলে হ্যাঁ। না থাকলে পছন্দটি শুধু এই ব্রাউজারে থাকে।',
              'আগের মতো করব কীভাবে? তালিকার প্রথমটি, Noto Sans বেছে নিন।',
            ],
          },
        ],
        cta: 'সেটিংস খুলুন',
      },
    },
  },
  {
    slug: 'arabic-font',
    parent: 'quran-habit',
    icon: 'book',
    appPath: '/quran/read',
    updated: '2026-12-27',
    text: {
      en: {
        title: 'The Arabic font of the Quran',
        summary: 'Two fonts for reading, both without the extra small mīm.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'You can read the Quran in one of two Arabic fonts. Only the drawing of the letters changes. The text is always the Tanzil Uthmani text, unchanged.',
            ],
          },
          {
            heading: 'Changing it',
            paragraphs: ['You do not need to be signed in.'],
            steps: [
              'Open the Quran reader and tap the settings button.',
              'Find Arabic font and choose one. A sample is shown below it.',
              'If the letters are too small, change the Arabic size under Text sizes.',
            ],
          },
          {
            heading: 'The two fonts',
            paragraphs: ['Both download only when they are first shown.'],
            list: [
              'Clean: open and simple letters. This is the default.',
              'Traditional: closer to a printed book.',
            ],
          },
          {
            heading: 'The extra small mīm',
            paragraphs: [
              'Many ordinary fonts draw a small mīm after some double vowel signs (tanwīn) where a printed Madinah muṣḥaf has none. It comes from how the text is stored in computers, not from the Quran.',
              'We corrected this in both fonts. The small mīm that belongs there is still shown.',
            ],
          },
          {
            heading: 'Common questions',
            paragraphs: [
              'Where did Uthmani go? It drew the extra mīm too, so we removed it. If you had chosen it, you now see Traditional.',
              'Do duas and adhkar change? No. This setting is for the Quran.',
              'Will my other devices change too? Yes, if you are signed in.',
              'I see something wrong. Please tell us through the feedback form, with the surah and āyah number.',
            ],
          },
        ],
        cta: 'Open the Quran',
      },
      bn: {
        title: 'কুরআনের আরবি ফন্ট',
        summary: 'পড়ার জন্য দুটি ফন্ট, কোনোটিতেই বাড়তি ছোট মীম নেই।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'দুটি আরবি ফন্টের যেকোনো একটিতে কুরআন পড়তে পারেন। শুধু অক্ষরের আঁকা বদলায়। পাঠ সবসময় তানজিলের উসমানি পাঠ, অপরিবর্তিত।',
            ],
          },
          {
            heading: 'বদলানো',
            paragraphs: ['এর জন্য সাইন ইন করতে হয় না।'],
            steps: [
              'কুরআন রিডার খুলে সেটিংস বোতাম চাপুন।',
              'আরবি ফন্ট খুঁজে একটি বেছে নিন। নিচে নমুনা দেখা যাবে।',
              'অক্ষর ছোট লাগলে লেখার আকার অংশে আরবির আকার বদলান।',
            ],
          },
          {
            heading: 'ফন্ট দুটি',
            paragraphs: ['প্রথমবার দেখানোর সময়ই কেবল ডাউনলোড হয়।'],
            list: ['পরিষ্কার: খোলা ও সহজ অক্ষর। এটিই ডিফল্ট।', 'ঐতিহ্যবাহী: ছাপা বইয়ের কাছাকাছি।'],
          },
          {
            heading: 'বাড়তি ছোট মীম',
            paragraphs: [
              'অনেক সাধারণ ফন্ট কিছু তানউইনের পরে একটি ছোট মীম আঁকে, যা ছাপা মদিনা মুসহাফে সেখানে নেই। এটি আসে কম্পিউটারে লেখা রাখার নিয়ম থেকে, কুরআন থেকে নয়।',
              'দুটি ফন্টেই আমরা এটি ঠিক করেছি। যেখানে ছোট মীম থাকার কথা, সেখানে তা আগের মতোই আছে।',
            ],
          },
          {
            heading: 'সাধারণ প্রশ্ন',
            paragraphs: [
              'উসমানি ফন্টটি কোথায় গেল? সেটিও বাড়তি মীম আঁকত, তাই সরানো হয়েছে। আপনি সেটি বেছে নিয়ে থাকলে এখন ঐতিহ্যবাহী ফন্টটি দেখবেন।',
              'দোয়া ও যিকিরের লেখাও কি বদলায়? না। এই সেটিং শুধু কুরআনের জন্য।',
              'আমার অন্য ডিভাইসেও কি বদলাবে? সাইন ইন করা থাকলে হ্যাঁ।',
              'কোনো ভুল চোখে পড়লে? সূরা ও আয়াত নম্বরসহ মতামত ফর্মে আমাদের জানান।',
            ],
          },
        ],
        cta: 'কুরআন খুলুন',
      },
    },
  },
  {
    slug: 'kaffarah-fasts',
    parent: 'fasting',
    icon: 'moon',
    appPath: '/fasting',
    updated: '2026-12-30',
    text: {
      en: {
        title: 'Counting kaffarah fasts',
        summary: 'The 60 days, or the 3 days for a broken oath: in a row or apart.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'If you are fasting as a kaffarah (expiation), the Fasting page can count the days for you. It is off until you start it, so only start it if it applies to you.',
              'The app only counts. It does not decide whether you owe a kaffarah. The rules and their sources are shown on the panel itself.',
            ],
          },
          {
            heading: 'Starting the count',
            paragraphs: ['Nothing is saved until the last step.'],
            steps: [
              'Open the Fasting page and tap Manage.',
              'Find "Kaffārah: expiation" and tap Start.',
              'Under "What is it for?", choose 60 days for a Ramadan fast, or 3 days for a broken oath.',
              'For 3 days, first read the note about feeding or clothing ten poor people. Then choose In a row or May be apart.',
              'Check "First day of this kaffarah". If the date was suggested from your logged fasts, change it if it is not right.',
              'Tap Start counting.',
            ],
          },
          {
            heading: 'In a row or apart',
            paragraphs: [
              'This choice is only for the 3 days of a broken oath. Scholars differ on it, so the panel names the schools and links the sources. Follow the scholars you trust.',
            ],
            list: [
              'In a row: after a gap, the count begins again. This is the default.',
              'May be apart: every kaffarah fast from your first day on is counted, also with days between them.',
              'The 60 days are always counted in a row.',
            ],
          },
          {
            heading: 'Logging a kaffarah fast',
            paragraphs: ['Only fasts logged as kaffarah are counted.'],
            steps: [
              'On the Fasting page, pick the day.',
              'Open the kinds of fast and choose "Kaffārah: expiation day".',
              'Tap "I fasted today". For another day, the button names that day.',
            ],
          },
          {
            heading: 'Changing or stopping it',
            paragraphs: [
              'Open Manage. Change lets you correct the first day or the way the 3 days are counted. Stop ends the count. The fasts you logged stay as they are in both cases.',
            ],
          },
          {
            heading: 'Common questions',
            paragraphs: [
              'Why did my finished kaffarah go back to zero? If you started it before 30 December 2026, it has no first day. Open Manage, tap Change, check the date and tap Save. It then stays complete.',
              'Why did my count begin again? There was a day without a kaffarah fast between two of them. Days marked in Rayhanah do not restart the count. If you are not sure about your own case, please ask a scholar.',
              'Are my older kaffarah fasts counted too? Only those from the first day you set.',
            ],
          },
        ],
        cta: 'Open Fasting',
      },
      bn: {
        title: 'কাফফারার রোজা গোনা',
        summary: '৬০ দিন, অথবা কসম ভাঙার ৩ দিন: একটানা বা আলাদা দিনে।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'কাফফারার রোজা রাখলে রোজার পাতা আপনার হয়ে দিনগুলো গুনে রাখতে পারে। আপনি শুরু না করা পর্যন্ত এটি বন্ধ থাকে, তাই আপনার জন্য প্রযোজ্য হলেই শুরু করুন।',
              'অ্যাপ শুধু গোনে। আপনার ওপর কাফফারা আছে কি না, তা অ্যাপ ঠিক করে না। নিয়ম ও সূত্র সেই অংশেই দেখানো আছে।',
            ],
          },
          {
            heading: 'গণনা শুরু করা',
            paragraphs: ['শেষ ধাপের আগে কিছুই সংরক্ষণ হয় না।'],
            steps: [
              'রোজার পাতা খুলে "হিসাব" চাপুন।',
              '"কাফফারার রোজা" খুঁজে "শুরু" বোতাম চাপুন।',
              '"কোন কারণে?" অংশে রমজানের রোজার জন্য ৬০ দিন, অথবা কসম ভাঙার জন্য ৩ দিন বেছে নিন।',
              '৩ দিন হলে আগে দশজন মিসকিনকে খাবার বা কাপড় দেওয়ার কথাটি পড়ুন। তারপর "একটানা" বা "আলাদা দিনেও রাখা যায়" বেছে নিন।',
              '"এই কাফফারার প্রথম দিন" দেখে নিন। আপনার যোগ করা রোজা দেখে তারিখ প্রস্তাব করা হলে, ঠিক না হলে বদলে নিন।',
              '"গণনা শুরু করুন" চাপুন।',
            ],
          },
          {
            heading: 'একটানা, নাকি আলাদা দিনে',
            paragraphs: [
              'এই পছন্দটি শুধু কসম ভাঙার ৩ দিনের জন্য। এ নিয়ে আলেমদের মতভেদ আছে, তাই সেখানে মাযহাবের নাম ও সূত্র দেওয়া আছে। আপনি যাঁদের ওপর আস্থা রাখেন, তাঁদের মত মেনে চলুন।',
            ],
            list: [
              'একটানা: মাঝে বিরতি পড়লে গণনা আবার শুরু হয়। আপনি না বদলালে এভাবেই গোনা হয়।',
              'আলাদা দিনেও রাখা যায়: প্রথম দিন থেকে রাখা সব কাফফারার রোজা গোনা হয়, মাঝে বিরতি থাকলেও।',
              '৬০ দিন সবসময় একটানা হিসেবেই গোনা হয়।',
            ],
          },
          {
            heading: 'কাফফারার রোজা যোগ করা',
            paragraphs: ['শুধু কাফফারা হিসেবে যোগ করা রোজাই গোনা হয়।'],
            steps: [
              'রোজার পাতায় দিনটি বেছে নিন।',
              'রোজার ধরন খুলে "কাফফারার দিন" বেছে নিন।',
              '"আজ আমি রোজা রেখেছি" চাপুন। অন্য দিন হলে বোতামে সেই দিনের নাম থাকে।',
            ],
          },
          {
            heading: 'বদলানো বা বন্ধ করা',
            paragraphs: [
              '"হিসাব" খুলুন। "বদলান" চাপলে প্রথম দিন বা ৩ দিন গোনার নিয়ম ঠিক করতে পারবেন। "বন্ধ" চাপলে গণনা থেমে যায়। দুই ক্ষেত্রেই আপনার যোগ করা রোজা আগের মতোই থাকে।',
            ],
          },
          {
            heading: 'সাধারণ প্রশ্ন',
            paragraphs: [
              'আমার সম্পন্ন কাফফারা শূন্যে ফিরে গেল কেন? ৩০ ডিসেম্বর ২০২৬-এর আগে শুরু করে থাকলে তাতে প্রথম দিন দেওয়া নেই। "হিসাব" খুলে "বদলান" চাপুন, তারিখটি দেখে সংরক্ষণ করুন। এরপর তা সম্পন্নই থাকবে।',
              'গণনা আবার শুরু হলো কেন? দুটি কাফফারার রোজার মাঝে একটি দিন বাদ পড়েছে। রায়হানাহতে চিহ্নিত দিনের জন্য গণনা আবার শুরু হয় না। নিজের ক্ষেত্রে নিশ্চিত না হলে একজন আলেমকে জিজ্ঞেস করুন।',
              'আগের কাফফারার রোজাও কি গোনা হয়? আপনি যে প্রথম দিন ঠিক করেছেন, শুধু সেদিন থেকে রাখা রোজা গোনা হয়।',
            ],
          },
        ],
        cta: 'রোজা খুলুন',
      },
    },
  },
];
