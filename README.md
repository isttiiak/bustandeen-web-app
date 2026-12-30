<div align="center">

# 🌱 Bustandeen

**Nourish Your Deen.** A calm, ad-free companion for the Muslim day.

[**Open the app → bustandeen.com**](https://bustandeen.com/)

[![Live](https://img.shields.io/badge/live-bustandeen.com-7a9e6e?style=flat-square)](https://bustandeen.com/)
![PWA](https://img.shields.io/badge/PWA-installable%20%26%20offline-c9a96e?style=flat-square)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20বাংলা-c4825a?style=flat-square)
[![Changelog](https://img.shields.io/badge/changelog-v5.95-3a3425?style=flat-square)](CHANGELOG.md)

<a href="https://bustandeen.com/"><img src="docs/readme/hero.png" alt="Bustandeen landing page: Worship, beautifully kept" width="900"></a>

</div>

> _Iḥsān is to worship Allah as though you see Him._

Salat, zikr, Quran, fasting, prayer times, a private cycle room for sisters and a dedicated
Ramadan home, all in one place. Free, no ads, private by design, and honest with every
reference: each Quran verse and hadith links to quran.com or sunnah.com with its number and grade.

---

## ✨ Core features

|     | Feature                  | What it does                                                                                                                                                                        |
| --- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🕌  | **Salat Tracker**        | Five fard prayers (Done / Kaza / Miss), sunnah and nafl, jamāʿah and mosque, automatic kaza debt, streaks and analytics. Post-prayer tasbīḥ posts straight to your zikr counter.    |
| 📿  | **Zikr Counter**         | Tap counter with focus mode, daily goals, a verified adhkār library, fair streaks with grace days, and charts. Works offline.                                                       |
| 📖  | **Quran**                | Āyah-by-āyah reader with tafsir, several reciters, khatam journey, **Hifz** (spaced repetition), bookmarks, reading sessions and one unified daily streak.                          |
| 🌙  | **Fasting**              | Fiqh-aware: qaḍā, kaffārah, vows and every sunnah fast. Blocks ḥarām days and warns on disliked ones, each rule cited.                                                              |
| 🌟  | **Ramadan**              | Countdown before the month, then a live home: suhoor and iftar countdown, tarawih, the three ashra, and Ramadan analytics.                                                          |
| 🕐  | **Prayer Times & Qibla** | Calculated on your device with country-aware defaults. Your location never leaves your browser. Qibla compass included.                                                             |
| 🧳  | **Musafir**              | Travel mode: qaṣr and jamʿ on the tracker, both madhab positions, journey duʿās, every concession cited.                                                                            |
| 🌸  | **Rayhanah**             | Cycle and nifās support for sisters. Salat and fasting pause without guilt, qaḍā days are counted for you. Daily notes encrypted, dates never shown to friends, nothing sent to AI. |
| 🤝  | **Friends & Noor**       | Invite friends with one link and encourage each other with **Noor**, a calm daily measure of good deeds (Quran 2:148).                                                              |
| 💚  | **Sadaqah**              | Support the project and keep it free for everyone.                                                                                                                                  |
| 📚  | **Library**              | Morning and evening adhkār, duʿās by situation, Asmāʾ ul-Ḥusnā, zakat calculator, Hijri converter and Ramadan calendars (English, বাংলা, العربية).                                  |

### Built with care

- **Authentic sources only.** Every Quran and hadith reference is verified with its number and grade. Weak narrations are explained, never hidden.
- **A worship day, not a clock day.** The day turns at Fajr by default (or Midnight / Maghrib), so late Isha and suhoor land on the right day.
- **Installable and offline.** A PWA that installs on any phone or desktop, keeps working offline and syncs when you are back.
- **Private by design.** On-device prayer times, encrypted cycle notes, full backup export and per-feature delete.
- **Light and dark themes**, plus a "daylight" mode that follows sunrise and Maghrib.

---

## 🧰 Tech stack

- **Frontend:** React 18 · TypeScript · Vite · Tailwind CSS + DaisyUI · Zustand · TanStack Query · Framer Motion · i18next · PWA (Workbox)
- **Backend:** Node.js · Express 5 · TypeScript · MongoDB Atlas (Mongoose) · Firebase Auth · Zod
- **Hosting:** Vercel (static site + one serverless API function) · prerendered SEO pages

Architecture, local setup and contributor notes: [**docs/README.md**](docs/README.md).

---

## 🤝 Contributing

Issues and pull requests are welcome. New here? After you fork:

1. Read [**CONTRIBUTING.md**](CONTRIBUTING.md). It starts with the first steps.
2. Run `npm run sync-deps` and `npm run dev:frontend`, then open <http://localhost:5173/demo/brother>. No keys needed.
3. Using an AI agent? Have it read [AGENTS.md](AGENTS.md) first, then [CONTRIBUTING.md](CONTRIBUTING.md), then
   [docs/README.md](docs/README.md). CONTRIBUTING.md has a message to paste.
4. One task, one branch, one pull request. `main` is protected, and every change is reviewed.

Any Quran or hadith addition must link to quran.com or sunnah.com with the exact number and grade; if it
cannot be verified, it does not ship.
Spotted a mis-cited reference in the app? Use the "Report it" link beside it.

### Help verify references

Every Quran verse, hadith and source the app cites is listed at
[bustandeen.com/references](https://bustandeen.com/references) (also as
[references.json](https://bustandeen.com/references.json)), with what it is used for and how it was
checked. You do not need to be a scholar to help: pick a reference, open its source, and compare
the number, the wording and the grade with what the app shows. Then open a
[Reference check](https://github.com/isttiiak/bustandeen-web-app/issues/new?template=reference-check.yml)
issue (the "On GitHub" link on each card fills it in), or use the site's feedback form if you have
no GitHub account. Report matches too. An accepted check is marked "Checked at the source" on the
page, with your GitHub username if you agree to be named. Religious wording is only ever changed
from the source itself, by a person.

## 📄 License

The code is [MIT](LICENSE) licensed. The name and logos are not, and the Quran text, audio and some other items carry their own terms: see [NOTICE](NOTICE).

## 📧 Contact

**Istiak Islam** · [@isttiiak](https://github.com/isttiiak) · [bustandeen.com/contact](https://bustandeen.com/contact)

<div align="center"><sub>Built with ❤️ for the Muslim ummah.</sub></div>
