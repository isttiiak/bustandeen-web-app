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
        title: 'Auto-mark prayers',
        summary: 'For those who pray all five: each prayer is marked Done when its time ends.',
        sections: [
          {
            heading: 'What it is for',
            paragraphs: [
              'If you already pray all five every day, tapping Done five times a day can become a chore. Auto-mark does it for you, so you can give your attention to kaza, zikr, the Quran and voluntary worship.',
              'It is a helper for your record, not a judge of your prayer. The app cannot know whether you prayed. That is why it is off until you turn it on, and why it asks you every few days if the marks are right.',
              'If you are still building the habit, marking by hand is better: each tap is a small reminder.',
            ],
          },
          {
            heading: 'Turning it on',
            paragraphs: ['You need to be signed in.'],
            steps: [
              'Open Salat and tap the settings button at the top.',
              'Switch on Auto-mark prayers. A short page explains what will be marked, when, and when you will be asked.',
              'Tick "I understand" and tap Turn on.',
            ],
          },
          {
            heading: 'When each prayer is marked',
            paragraphs: [
              'A prayer is marked when its time is completely over, never earlier. Until then the card says when it will be marked.',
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
            heading: 'It starts with your next prayer',
            paragraphs: [
              'Prayers whose time had already begun when you turned it on are left for you to mark. Older days and your kaza count are not changed.',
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
              'Tasbīḥ: marks it on each prayer and adds it to your zikr counter, in the style you chose in Salat settings (33, 33, 34, or 33 three times and the tahlīl).',
              'Ayatul Kursi: marks it on each prayer and adds one to your zikr counter.',
              'If Auto-count dhikr is off in Salat settings, Tasbīḥ and Ayatul Kursi are only ticked on the prayer and nothing is added to the counter.',
            ],
          },
          {
            heading: 'Changing a mark',
            paragraphs: [
              'A prayer marked for you has a dashed Done and the words "Marked automatically". Tap Kaza or Miss to correct it, or Done to make it your own.',
              'Your own mark always wins. The app never changes it, and a prayer you clear is not marked again.',
              'When you change a prayer to Miss, the zikr that was added for it is taken back and the prayer joins your kaza count. Changing it to Kaza keeps the zikr.',
            ],
          },
          {
            heading: 'The check-in',
            paragraphs: [
              'Every 3 days the app asks: did you pray all of these? You can choose 3, 5 or 7 days, or your own number from 1 to 30. The question covers the app until you answer.',
              'For example, you turn it on during Dhuhr on Monday. ʿAṣr is the first prayer marked. On Thursday you are asked about Monday to Wednesday. Answer that day, and the next check-in is on Sunday.',
            ],
            list: [
              'Yes, I prayed them all: the marks stay and the next check-in is set.',
              'Some were Kaza or Miss: a table of your prayers opens. Tap one once for Kaza, twice for Miss, then save.',
              'Turn off auto-mark: the marks already made stay.',
            ],
          },
          {
            heading: 'If you do not answer',
            paragraphs: [
              'From the day of the check-in, new prayers wait. They are neither Done nor Miss, and nothing is added to your kaza count, however long you are away.',
              'When you come back, you answer for the waiting days too. If you turn the mode off instead, those days are listed on the Salat page for you to mark.',
            ],
          },
          {
            heading: 'Fridays, travel and Rayhanah',
            paragraphs: [],
            list: [
              "Friday: for brothers, Dhuhr is marked as Jumu'ah at the mosque. For sisters it is an ordinary Dhuhr.",
              "On a journey (Musafir): no Jumu'ah is marked. If your madhab lets you join prayers on a journey, Dhuhr waits until sunset and Maghrib until Fajr, because you may still pray them with the next one. The app never says that you shortened or joined a prayer.",
              'Rayhanah: excused prayers are never marked. If you log a period late, the automatic marks on those prayers and their zikr are taken back.',
            ],
          },
          {
            heading: 'Streaks and friends',
            paragraphs: [
              'Prayers marked for you count in your streak and your statistics, and in what friends see if you share it, like any other Done.',
            ],
          },
          {
            heading: 'Your privacy',
            paragraphs: [
              'Your location stays on your device. The app works out the times there, and tells our server which of today’s prayers have begun or ended and whether you are on a journey, but not where you are.',
            ],
          },
          {
            heading: 'Turning it off',
            paragraphs: [
              'Use the same switch at any time. Prayers already marked stay as they are. From then on you mark by hand again, and an unmarked prayer is counted as before.',
            ],
          },
        ],
        note: {
          after: 5,
          bold: 'Please correct a wrong mark.',
          text: ' A prayer you missed should not stay as Done: change it to Miss, so that your kaza count is right.',
        },
        cta: 'Open Salat',
      },
      bn: {
        title: 'নামায নিজে থেকে চিহ্নিত করা',
        summary: 'যারা পাঁচ ওয়াক্তই পড়েন: প্রতিটি নামাযের সময় শেষ হলে সেটি সম্পন্ন হিসেবে চিহ্নিত হয়।',
        sections: [
          {
            heading: 'এটি কেন',
            paragraphs: [
              'আপনি যদি প্রতিদিন পাঁচ ওয়াক্তই পড়েন, তাহলে দিনে পাঁচবার সম্পন্ন চাপা ঝামেলা মনে হতে পারে। এটি চালু থাকলে অ্যাপ আপনার হয়ে চিহ্ন দেয়, আর আপনি কাযা, যিকির, কুরআন ও নফল ইবাদতে মন দিতে পারেন।',
              'এটি আপনার হিসাব রাখতে সাহায্য করে, আপনার নামাযের বিচার করে না। আপনি নামায পড়েছেন কি না তা অ্যাপ জানতে পারে না। তাই আপনি চালু না করা পর্যন্ত এটি বন্ধ থাকে, আর কয়েক দিন পরপর জিজ্ঞেস করে চিহ্নগুলো ঠিক আছে কি না।',
              'নামাযের অভ্যাস এখনো গড়ে উঠছে এমন হলে নিজে চিহ্ন দেওয়াই ভালো: প্রতিটি চাপ একটি ছোট স্মরণ।',
            ],
          },
          {
            heading: 'যেভাবে চালু করবেন',
            paragraphs: ['আগে সাইন ইন করা থাকতে হবে।'],
            steps: [
              'নামায খুলে উপরের সেটিংস বোতামে চাপ দিন।',
              '"নামায নিজে থেকে চিহ্নিত করা" চালু করুন। কী চিহ্নিত হবে, কখন হবে, আর কবে আপনাকে জিজ্ঞেস করা হবে তা ছোট একটি পাতায় দেখানো হবে।',
              '"আমি বুঝেছি" লেখায় টিক দিয়ে চালু করুন চাপুন।',
            ],
          },
          {
            heading: 'কোন নামায কখন চিহ্নিত হয়',
            paragraphs: [
              'নামাযের সময় পুরোপুরি শেষ হলেই চিহ্ন পড়ে, তার আগে নয়। ততক্ষণ কার্ডে লেখা থাকে কখন চিহ্নিত হবে।',
            ],
            list: [
              'ফজর: সূর্যোদয়ে।',
              'যোহর: আসরের সময় শুরু হলে।',
              'আসর: সূর্যাস্তে।',
              'মাগরিব: এশার সময় শুরু হলে।',
              'এশা: পরের ফজরে, তবে যে তারিখের এশা সেই তারিখেই। এশা গভীর রাতেও পড়া যায়, তাই অ্যাপ অপেক্ষা করে।',
            ],
          },
          {
            heading: 'শুরু হয় আপনার পরের নামায থেকে',
            paragraphs: [
              'চালু করার সময় যে নামাযের সময় শুরু হয়ে গেছে, সেগুলো আপনি নিজে চিহ্নিত করবেন। আগের দিনগুলো ও আপনার কাযার হিসাব বদলায় না।',
              'অ্যাপ খোলা রাখতে হবে না। পরের বার খুললেই যে নামাযগুলোর সময় শেষ হয়েছে সেগুলো চিহ্নিত হয়ে যাবে।',
              'সময় হিসাব হয় আপনার সংরক্ষিত স্থান থেকে। স্থান দেওয়া না থাকলে পুরো দিন শেষ হওয়ার পর সেই দিনের নামায চিহ্নিত হয়।',
            ],
          },
          {
            heading: 'বাড়তি সুবিধা',
            paragraphs: [
              'এটি চালু করলে সুইচের নিচে এগুলো দেখা যায়। প্রতিটি আপনি বেছে না নেওয়া পর্যন্ত বন্ধ থাকে, আর কোনো বদল তখন থেকেই কার্যকর হয়।',
            ],
            list: [
              'স্থান: বাড়িতে, মসজিদে বা জামাতে। বন্ধ রাখলে কোনো স্থান লেখা হয় না, আর আপনার স্থানের পরিসংখ্যানেও প্রভাব পড়ে না।',
              'তাসবীহ: প্রতিটি নামাযে চিহ্ন দেয় এবং আপনার যিকির কাউন্টারে যোগ করে, নামাযের সেটিংসে আপনার বেছে নেওয়া নিয়মে (৩৩, ৩৩, ৩৪, অথবা তিনবার ৩৩ ও তাহলীল)।',
              'আয়াতুল কুরসি: প্রতিটি নামাযে চিহ্ন দেয় এবং যিকির কাউন্টারে এক যোগ করে।',
              'নামাযের সেটিংসে "স্বয়ংক্রিয় যিকির গণনা" বন্ধ থাকলে তাসবীহ ও আয়াতুল কুরসি শুধু নামাযে টিক হয়, কাউন্টারে কিছু যোগ হয় না।',
            ],
          },
          {
            heading: 'চিহ্ন বদলানো',
            paragraphs: [
              'অ্যাপের দেওয়া চিহ্নে সম্পন্ন বোতামের চারপাশে কাটা কাটা দাগ থাকে, আর লেখা থাকে "নিজে থেকে চিহ্নিত"। ঠিক করতে কাযা বা ছুটে গেছে চাপুন, অথবা সম্পন্ন চেপে নিজে নিশ্চিত করুন।',
              'আপনার দেওয়া চিহ্নই সবসময় থাকে। অ্যাপ সেটি বদলায় না, আর আপনি যে নামাযের চিহ্ন তুলে দেন তাতে আবার চিহ্ন দেয় না।',
              'কোনো নামায ছুটে গেছে করলে তার জন্য যোগ হওয়া যিকির বাদ যায় এবং নামাযটি কাযার হিসাবে যোগ হয়। কাযা করলে যিকির থেকে যায়।',
            ],
          },
          {
            heading: 'কয়েক দিন পরপর যাচাই',
            paragraphs: [
              'প্রতি ৩ দিন পরপর অ্যাপ জিজ্ঞেস করে: এই নামাযগুলো কি সব পড়েছেন? আপনি ৩, ৫ বা ৭ দিন, কিংবা ১ থেকে ৩০ এর মধ্যে নিজের পছন্দের সংখ্যা বেছে নিতে পারেন। উত্তর না দেওয়া পর্যন্ত প্রশ্নটি পুরো অ্যাপ ঢেকে রাখে।',
              'যেমন, সোমবার যোহরের সময় চালু করলেন। প্রথম চিহ্নিত হবে আসর। বৃহস্পতিবার আপনাকে সোম থেকে বুধবারের নামায নিয়ে জিজ্ঞেস করা হবে। সেদিনই উত্তর দিলে পরের বার জিজ্ঞেস করা হবে রবিবার।',
            ],
            list: [
              'হ্যাঁ, সব পড়েছি: চিহ্নগুলো থাকে এবং পরের যাচাইয়ের তারিখ ঠিক হয়।',
              'কিছু কাযা বা ছুটে গেছে: আপনার নামাযের একটি ছক খোলে। একবার চাপলে কাযা, দুইবার চাপলে ছুটে গেছে, তারপর সংরক্ষণ করুন।',
              'নিজে থেকে চিহ্নিত করা বন্ধ করুন: আগের চিহ্নগুলো থেকে যায়।',
            ],
          },
          {
            heading: 'উত্তর না দিলে',
            paragraphs: [
              'যাচাইয়ের দিন থেকে নতুন নামায অপেক্ষায় থাকে। সেগুলো সম্পন্নও নয়, ছুটে যাওয়াও নয়, আর যত দিনই দূরে থাকুন কাযার হিসাবে কিছু যোগ হয় না।',
              'ফিরে এসে অপেক্ষায় থাকা দিনগুলোর উত্তরও একসাথে দেবেন। তার বদলে এটি বন্ধ করলে দিনগুলো নামাযের পাতায় দেখানো হয়, যেন আপনি নিজে চিহ্নিত করতে পারেন।',
            ],
          },
          {
            heading: 'শুক্রবার, সফর ও রায়হানাহ',
            paragraphs: [],
            list: [
              'শুক্রবার: ভাইদের জন্য যোহর মসজিদে জুমুআ হিসেবে চিহ্নিত হয়। বোনদের জন্য এটি সাধারণ যোহর।',
              'সফরে (মুসাফির): জুমুআ চিহ্নিত হয় না। আপনার মাযহাবে সফরে দুই নামায একসাথে পড়ার সুযোগ থাকলে যোহর সূর্যাস্ত পর্যন্ত আর মাগরিব ফজর পর্যন্ত অপেক্ষা করে, কারণ তখনো পরেরটির সাথে পড়া যায়। কোনো নামায কসর করেছেন বা একসাথে পড়েছেন, অ্যাপ নিজে থেকে এমন কিছু লেখে না।',
              'রায়হানাহ: অব্যাহতির নামায কখনো চিহ্নিত হয় না। মাসিকের তারিখ দেরিতে লিখলে সেই নামাযগুলোর স্বয়ংক্রিয় চিহ্ন ও তাদের যিকির বাদ যায়।',
            ],
          },
          {
            heading: 'ধারাবাহিকতা ও বন্ধু',
            paragraphs: [
              'অ্যাপের চিহ্নিত নামায অন্য যেকোনো সম্পন্ন নামাযের মতোই আপনার ধারাবাহিকতা ও পরিসংখ্যানে গোনা হয়, আর আপনি শেয়ার করলে বন্ধুরা যা দেখে তাতেও।',
            ],
          },
          {
            heading: 'আপনার গোপনীয়তা',
            paragraphs: [
              'আপনার অবস্থান আপনার ডিভাইসেই থাকে। সময় সেখানেই হিসাব হয়, আর আমাদের সার্ভারকে জানানো হয় আজকের কোন নামাযগুলোর সময় শুরু বা শেষ হয়েছে এবং আপনি সফরে আছেন কি না, কিন্তু আপনি কোথায় আছেন তা নয়।',
            ],
          },
          {
            heading: 'বন্ধ করা',
            paragraphs: [
              'যেকোনো সময় একই সুইচ দিয়ে বন্ধ করতে পারেন। আগে চিহ্নিত নামায যেমন আছে তেমনই থাকে। এরপর থেকে আবার নিজে চিহ্ন দেবেন, আর চিহ্ন না দেওয়া নামায আগের নিয়মেই গোনা হবে।',
            ],
          },
        ],
        note: {
          after: 5,
          bold: 'ভুল চিহ্ন ঠিক করে দিন।',
          text: ' যে নামায ছুটে গেছে সেটি সম্পন্ন হিসেবে রেখে দেবেন না: ছুটে গেছে করে দিন, যেন আপনার কাযার হিসাব ঠিক থাকে।',
        },
        cta: 'নামায খুলুন',
      },
    },
  },
];
