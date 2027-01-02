# Changelog

All notable changes to Ihsan are documented here. Format is loosely [Keep a Changelog](https://keepachangelog.com/); versioning follows the project's existing convention (see ["Versioning — when to bump"](docs/README.md#versioning) in the architecture notes) rather than strict semver — patch = fixes, minor = a feature batch, major = a milestone.

## v5.258.0 - Prayer Times for any day - 2027-01-02

### Added

- **Prayer Times lists any day**: a day back, a day on, or a day from the browser's own calendar, 1940 to 2076 (owner's request, 2027-01-02; the phone app has the two arrows). Under the arch, whose clock stays on now. Another day shows its Hijri date, its suhoor and iftar and "Back to today"; nothing in its list is marked as past, current or next.

### Fixed

- **After ʿIshāʾ begins, this morning's Fajr is no longer marked "Next" in the day's list.** The next Fajr is tomorrow's, which the arch already showed. The phone app has had this rule.

### Tests

- `prayer-times-any-day.spec.ts` (browser) and `dayRange.test.ts`. The saved records of the page gain the new row; the two records after ʿIshāʾ lose "Next" on Fajr.

### Notes

- No core change: the times come from `calcPrayerTimesForDay` and `dayTimeline`, as before.
- Known, not new: where the sun does not rise or set (far north), some rows read "Invalid Date", today and on other days.

## v5.257.1 - The sunset card and the grade of Tirmidhī 744 - 2027-01-02

### Fixed

- **The card for the forbidden time at sunset no longer says that make-up salat are permitted then** (owner's decision, 2027-01-02). The line named no source. The card's line on today's own ʿAṣr (Bukhārī 579) is unchanged.
- **Tirmidhī 744 (singling out Saturday) names its graders**: ḥasan (al-Tirmidhī, Darussalam), ṣaḥīḥ (al-Albānī, at Abū Dāwūd 2421, the same report). In Bangla the grade was half in English. The rule about Saturday has not changed.

### Notes

- No core change. The phone app has the same sunset line in its own texts, and the same hadith in its fasting guide.

## v5.257.0 - The night is counted from sunset, for ʿIshāʾ and Tahajjud - 2027-01-02

### Changed

- **The night runs from sunset to the next Fajr**, no longer from ʿIshāʾ (owner's decision, 2027-01-02), for its middle and its last third. In Dhaka the middle is about 40 minutes earlier and Tahajjud opens about 30 minutes earlier. ʿIshāʾ begins when it did and lasts until Fajr. Counted from the sun's own sunset, not the Maghrib shown 3 minutes later in Bangladesh. The sources are in core's changelog (0.20.0).
- **ʿIshāʾ's words**: "Better before …" in place of "Best until …", and the time in place of "better before midnight", which read as 12:00. The sources call the time until the middle permitted, and the best earlier.
- The Prayer Times clock counts ʿIshāʾ down to Fajr (it said "Ends in" for the middle of the night), and the day's list shows ʿIshāʾ's end at Fajr all day.
- **Far north in summer** ʿIshāʾ can begin after the middle and the last third. Then only its end at Fajr is shown, and Tahajjud does not open before ʿIshāʾ. No source found speaks of this exact case: it is the owner's careful choice, not a ruling.
- In the polar night (no sunset, though ʿIshāʾ and Fajr exist) the night is still counted from ʿIshāʾ.

### Tests

- `nightSunset.test.ts` (core): the worked examples of two sources, Dhaka in winter and summer, both sides of the middle and of civil midnight, both clock-change nights, London in June and the polar night. `isha-night-from-sunset.spec.ts`: the three pages.
- The older records are not rewritten: they are compared with the new sums written out a second time in `nightFromSunset.ts`, and every other answer must be as recorded.

### Notes

- `windowEnd` saved with a new ʿIshāʾ log is the new middle; nothing is calculated from it, and saved prayers are unaffected.
- The phone app needs a core sync to 0.20.0. Its ʿIshāʾ reminder keeps its time, but the texts that say "best" need the new words.

## v5.256.0 - ʿAṣr is on time until sunset - 2027-01-02

### Changed

- **ʿAṣr stays the current prayer until sunset** on Home, Salat and Prayer Times (owner's decision, 2027-01-02). In the 17 minutes before sunset Home showed only "Forbidden Time", Salat said "window closed" and the clock "After: Asr". Best before the sun turns pale (Muslim 612d), on time until sunset (Bukhārī 579), not to be left so late without a need (Muslim 622 blames waiting for it). The 17 minutes stay our estimate.
- **Both ends are shown**: "Best until …, ends at sunset …", then "Best time has passed, still valid until …", as ʿIshāʾ has it.
- **The forbidden time at sunset** stays, for other prayers. While it runs, its card says that today's ʿAṣr can still be prayed.

### Added

- `@bustandeen/core` 0.19.0: `getPrayerFinalEndTime`, `getAsrPhase`, `getMandatoryWidget().asr` and `getCurrentAndNextPrayer().currentEnded`. Additions only: every recorded answer is the same.
- Bukhārī 579 and Muslim 622 in the reference register.

### Tests

- `asrPhase.test.ts` (core): 18, 17 and 1 minute before sunset, at sunset, before Maghrib begins, and the older answers. `asr-until-sunset.spec.ts`: the three pages.
- The recorded pages and timelines were rewritten for ʿAṣr's second end only.

### Notes

- `windowEnd` saved with a log keeps its meaning (ʿAṣr's best end), so saved prayers are unaffected.
- The phone app needs a core sync to 0.19.0 and must then use the new answers: the sync alone changes nothing on its screens.

## v5.255.1 - Fasting: both grades of the day of doubt hadith - 2027-01-02

### Fixed

- **Tirmidhī 686 (day of doubt, 30 Shaʿbān)** was shown only as "Ṣaḥīḥ". Graders differ, so the Fasting page, the notice before logging that day, `/references` and `references.json` now show both with their names: Ṣaḥīḥ (al-Albānī); ḍaʿīf (Darussalam), in Bangla সহীহ (আলবানী); যঈফ (দারুসসালাম). On sunnah.com, Darussalam's grade is at Tirmidhī 686 and al-Albānī's at the same report, Abū Dāwūd 2334. The rule itself has not changed.

### Tests

- `fastingRules.test.ts` checks both graders in English and Bangla, and that the register shows the same grade.

### Notes

- `packages/core` states no grade: no core change. The phone app keeps its own copy of this grade and must change it too.

## v5.255.0 - 99 Names of Allah: open a Name in a pop-up - 2027-01-02

### Added

- **A pop-up for each Name** on `/library/asma-ul-husna`, by Niloy Ahsan (PR 585): tapping a card shows the Arabic large, with its number, transliteration and meaning. The keyboard focus moves into it, stays there, and returns to the card.
- **Pronunciation audio, prepared but off** (also PR 585): the player, the play buttons and the file name of 98 Names are in the code. `ASMA_AUDIO_BASE` in `utils/asmaAudio.ts` is empty until a source with clear permission is found, so no button is shown and nothing is requested.

### Notes

- To turn the audio on: an approved source, a listening check by someone with good Arabic, then `ASMA_AUDIO_BASE`. If the files are not on our own site: also `media-src` in `vercel.json`, the Privacy page and the table in `docs/README.md`.

## v5.254.4 - Demo: possible weekday bars in the first days of a month - 2027-01-02

### Fixed

- **Demo, Salat analytics, "By Day of Week"**: in the first days of a month the demo data gave a weekday fewer salat than its own kaza and missed, so bars showed 0% or up to 300%. Each weekday now has at least 4 salat, so every bar stays between 0% and 100%. Real accounts were never affected: the server counts their days from the log.

### Tests

- `weekday-bars.spec.ts` runs on fixed days at the start, middle and end of a month, and also checks that no bar is above 100%.
- `accountWait.e2e.test.js` sends the real day instead of 2026-12-28, which the server began to refuse as too old (the backend job was red since 31 December).

## v5.254.3 - Rayhanah: say exactly what is encrypted - 2026-12-31

### Fixed

- **Texts that called all Rayhanah data encrypted**: the About card, the sign-in notice of Rayhanah, the Bayan guide and the README. Only daily flow, symptoms, mood, Garden of Light, height and weight are; dates, the school, pregnancy and the due date are not (as Privacy says since v5.254.2).
- **"Never shared with friends"** in the same texts now says that friends never see dates or notes, because a sister can choose to share a yes or no with one friend.

### Notes

- Texts only: no change to how entries are stored or shared.

## v5.254.2 - Privacy and account deletion pages brought up to date - 2026-12-31

### Fixed

- **Privacy, What we store**: the profile line names first and last name, gender, city, occupation and About me, says that a Google sign-up copies the name and photo, and what friends see of a profile. The Rayhanah line names the salat at which a period began or ended, the madhab, pregnancy and the due date.
- **Privacy, encryption**: the texts name exactly what is encrypted with AES-256-GCM (daily flow, symptoms, mood, Garden of Light, height, weight, notes on āyāt) instead of "notes and body stats". They also say openly that the dates, the salat, the madhab, pregnancy and the due date are not.
- **Privacy, Firebase**: the phone app also sends the phone's brand and model, the Android version and the install source ([Firebase's data disclosure](https://firebase.google.com/docs/android/play-data-disclosure)).
- **Deleting an account in the Android app**: Privacy, `/delete-account` and the Bayan guide said the app always deletes at once. It offers both ways now: close and delete after 30 days, or delete right away.

### Notes

- Texts only: no change to behaviour, models or the API.

## v5.254.1 - Bangladesh government holidays for 2027 - 2026-12-31

### Added

- **The 2027 government holidays of Bangladesh** in the calendar (`data/calendar/bd.ts`, PR 612): 28 entries from the Ministry of Public Administration notification of 5 November 2026, which the calendar settings link as the source. The list held 2026 only, so the calendar would have shown none from 1 January.

### Changed

- **Bangla: শা'বান everywhere** (was শাবান in the app's texts and the Hijri converter, শা'বান in the timetables), the owner's spelling. The quoted translation of Ibn Majah 1390 and older What's new entries are unchanged.

### Notes

- Chaitra Sankranti (13 April) is left out: it is a general holiday in three hill districts only.
- `moon` follows the notification's own mark, so Jumatul Bidaa and Janmashtami do not have it in 2027.
- The tests for a year without a list use 2028 now.

## v5.254.0 - The 3 fasts for a broken oath: in a row or apart - 2026-12-30

### Added

- **A choice for the 3 fasts of a broken oath** (issue 590): "In a row" (default) or "May be apart", with the schools named and their sources linked. The 60 days for a Ramadan fast stay in a row (Bukhari 1936).
- **A start panel for a kaffarah** (`KaffarahSettings.tsx`): which kaffarah it is, that feeding or clothing ten poor people comes first, how the days are counted, and the first day. Nothing is saved before "Start counting". For a kaffarah already running, "Change" suggests the first day of its latest run (`kaffarahStart.ts`).
- **A guide on Bayan**, "Counting kaffarah fasts", in English and Bangla under Fasting: starting the count step by step, each choice, logging a fast, changing or stopping it, and common questions.
- API, additive: `kaffarah.oathCount` in the fasting profile and `kaffarah.runStart` in the summary. The existing `startDate` is now used.

### Fixed

- **A finished kaffarah lost "Complete" two days after its last fast**, 3 and 60 days alike. With a start date it now stays complete. Without one (started earlier, or in a phone app that does not send it) it is counted as before, because an old finished kaffarah must not make a new one look complete.

### Notes

- The count moved to `kaffarahCount.ts`. No saved fast is changed and there is no migration.

## v5.253.7 - The remaining English texts in Bangla - 2026-12-30

Follow-up to v5.253.6: the same fault, a text in neither language file, on other pages.

### Fixed

- About 25 texts that Bangla readers saw in English: the forbidden times and "Tap to begin" on Home, the zikr auto-play panel, the notice for an approved zikr suggestion, the zikr chart tooltips, the labels in Quran text sizes, surah names in Hifz, the profile menu and the loading text.
- Counters, percentages, text sizes and surah numbers on these screens use Bangla digits.
- The Quran bar-chart tooltip shows a readable date ("Oct 10, 2026: 14 āyāt").

### Added

- `i18n:check` fails when a screen uses a `t('...')` key that is in neither language file. Admin keys are left out (English only), and keys built at run time are not seen.
- `forbiddenName.ts` maps the forbidden-time labels of `packages/core` to translations; its test covers every label core returns.

## v5.253.6 - The Fasting page in proper Bangla, with a clearer arch - 2026-12-30

Owner's finding: in Bangla the page said "Yesterday", "আমি yesterday রোজা রেখেছি" and "0/3".

### Fixed

- `common.yesterday` and `common.tomorrow` were used by the page but were in neither language file, so Bangla showed the English fallback.
- Progress ("০/৩"), the day strip, the month calendar and the fasting analytics use Bangla digits (`fractionText`, `formatLocaleNumber`).
- An older day read "সোম ২৮ ডিসে" over "সোমবার ২৮ ডিসেম্বর". It is now the weekday over the date, and the button names the date ("I fasted on December 28", which was "I fasted mon, dec 28").
- A vow is মানত everywhere in Bangla; some texts said নযর.

### Changed

- **The arch follows the phone app:** the Hijri date has its own line, the empty medallion is gone, make-up fasts and vows are 44 px pills with room for their name, and tomorrow's intention is the main button. A finished make-up count no longer shows there.
- The last day in the strip shows its weekday instead of "+1".
- The pills moved to `FastingDebtCapsules.tsx`.

## v5.253.5 - The greeting shimmer runs left to right - 2026-12-30

### Changed

- The colour shimmer on the navbar greeting moves from left to right, on phones and computers (by Niloy Ahsan). The 24 Home baselines hold the new gradient angle; nothing else on Home changed.

## v5.253.4 - Clearer Bangla on the rest-day card - 2026-12-30

### Changed

- The Bangla encouragement line on the excused-day card reads এই দিনগুলোতেও আপনার নূর জ্বলে থাকে, the owner's wording. It uses the same word, নূর, as the text below it. The English line is unchanged.

## v5.253.3 - The same words as the phone app - 2026-12-30

### Fixed

- **Three fasts for a broken oath:** scholars differ on whether they must be in a row, so the page no longer says "consecutive" or "chain broken" and no longer cites Bukhari 1936 for them (`KaffarahGap.tsx`). The 60-day texts are unchanged, and so is the server count.

### Changed

- **One word for each thing:** Bangla says রমজান, রোজা and নামাজ; English says Salat instead of prayer. "Prayer times", the verb "pray", quoted Quran and hadith, names of prayers, search titles, URLs, keys and API fields are unchanged.
- **"Salat settings" is "Salat Tracker settings"** (নামাজ ট্র্যাকার সেটিংস), also in the sentences that point there.
- The excused-day line reads "Your light still shines on these days".
- `approvedWording.test.ts` keeps the old words from coming back.

## v5.253.2 - "Brother or sister?" is asked once, after sign-up - 2026-12-30

Owner's finding with a fresh account: the sign-up form required a gender, and the app then asked for it again.

### Changed

- **The sign-up form no longer asks for a gender**, and its Rayhanah hint is gone. The first-run setup asks instead, as its first step (`OnboardingAboutStep.tsx`), only when the account has no answer. It can be left open.
- The slim "brother or sister?" bar is only for older accounts. Closed once, it stays closed for that account on that device.

### Fixed

- The bar was drawn before the server's reply arrived, so it asked people who had just answered. It now waits for the profile.
- "Setup done" was remembered per browser: a second account in the same browser never got the first-run setup. It now belongs to the account.
- A new account's first profile request could come before the account existed, and Home then never opened the setup. The profile is asked for again once the account is there.

### API

- `POST /api/auth/signup/start`: `gender` is optional; `signup/complete` returns it only when it was given. Released phone apps still send it, and it is kept as before.

## v5.253.1 - Start Musafir on its own page - 2026-12-29

### Fixed

- **The Musafir page starts a journey itself.** Its button only led to the prayer tracker. It now opens the same start sheet in place (`MusafirStart.tsx`, shared with the tracker), with the same questions and marks.
- **The start sheet says what it starts:** its title and button read "Start Musafir mode". It said "Starting a journey", without the word Musafir.

## v5.253.0 - Musafir starts from the prayer tracker - 2026-12-29

Owner's request: Musafir could be switched on in Settings without saying with which prayer the journey began, du'as could be ticked with it off, and the page mixed everything.

### Added

- **A start sheet on the prayer tracker** (`MusafirStartSheet.tsx`, `planStart` in `utils/musafirStart.ts`). It reads today's marks. A running prayer that nobody marked is asked about: prayed at home (marked Done when the journey starts), or on the road, suggested as 2 rak'ahs with 4 as a choice. The day, last prayer, destination, stay and school can all be set by hand.
- **Musafir settings** (`/settings/musafir`): the school, how missed travel prayers are made up, the place for prayer times, past journeys.

### Changed

- **Musafir is turned on only from the prayer tracker.** Settings and Home open things and switch nothing.
- **The Musafir page** shows today's five prayers and what can be done now, then Journey, Du'as and Guide as parts.
- **"Staying a while"** asks for how many days. Fewer than the school's limit only saves the days.
- Selected choices use the shared option style, in the colours of v5.252.0.

### Fixed

- Du'as can no longer be ticked without a journey; they can still be read.
- The chosen "2 or 4 rak'ahs" option for travel kaza had too little contrast in the dark theme.

### Data

- New synced setting `bustandeen_musafir_school`. Saved journeys, past journeys and marked prayers are unchanged.

## v5.252.0 - A warmer, richer dark theme - 2026-12-29

The dark theme looked faded. Owner's choice after three demos: bronze arch, forest green buttons, calm and natural colours.

### Changed

- **Dark theme tokens** (`styles/global.css`, `tailwind.config.js`): warm black page, bronze arch, leaf green marks, brass gold, ivory text. Solid buttons are forest green (white text 8.2:1, was 4.8:1). Kaza stays gold and Miss stays red. The light theme keeps its colours.
- **The Quran reading card keeps its colours**; its Arabic, translation and transliteration are a step brighter.
- **Very faint text on dark has a floor** (`--ink-text-floor`, `--accent-text-floor`), as on the light theme, so small notes stay readable.

### Fixed

- Some chosen tabs (Quran and Salat analytics) filled with the pale green instead of the button green.
- A chosen odd night in Ramadan and the ovulation day in the cycle calendar had text too close to its background.

## v5.251.0 - A new Profile page and more avatars - 2026-12-29

### Added

- **23 new avatars, 35 in all** (`avatarArt.tsx`): sky, masjid, land and water, things, patterns and garden. Objects and places only: no person and no animal. The first twelve keep their ids and are redrawn in the same style, on solid theme colours.
- Guide "Your profile and picture" on Bayan, in English and Bangla.

### Changed

- **Profile.** On a wide screen the arch stands beside the fields. The fields are in three cards (your name, about you, where you live), sign-in and email come last, and the page says what friends see.
- **One picker for the picture** instead of two dialogs (`ProfilePicturePicker.tsx`): the Google photo first, then the avatars by group.
- **A save bar** follows the screen only while something is not saved, with Undo. It works in demo mode too.
- The age tile is gone; the age stays under the birth date. Without a picture the page shows the first letter of the name, like the rest of the app.

### Data

- `AVATAR_IDS` has 23 new values. Saved pictures are unaffected.

## v5.250.1 - Settings: edit personal details - 2026-12-29

### Changed

- **The arch in Settings says "Edit personal details"** under the name, in the colour of an action, on wide screens and phones. It listed "Name, photo and email", which did not say that it opens the profile to change them.

## v5.250.0 - Musafir: past journeys - 2026-12-29

### Added

- **Add a past journey, or change one,** under "Travel history" (`PastJourneyForm.tsx`, `savePastJourney` in `musafir.ts`): destination, the day and last prayer of leaving and coming home, the view followed, and a long stay as a resident. Days in the future, days of another journey and a return before the first travel prayer are refused. A full history says so instead of dropping the oldest journey.
- Prayer logs are never touched. Marked prayers read as before, automatic marks included (`live` keeps which prayers were travel while the journey was on). Only missed or unmarked prayers of the days added become travel prayers, so a missed one is listed under Travel kaza. The number owed does not change.

### Fixed

- **Bangla day numbers in Ramadan and Rayhanah.** An ending was glued to the number, which is wrong for most of the first ten (২তম for ২য়). The number now stands on its own, and a test keeps it that way.

### Data

- Only a new optional field (`live`) in `bustandeen_musafir_history`. Journeys already saved are unaffected.

## v5.249.1 - Taking back a Miss - 2026-12-29

### Fixed

- **The person's own Miss, taken back on a day the daily count has passed, is automatic again.** Automatic, Miss, Miss used to leave the prayer open and lower the kaza count by one, while the statistics still called it missed. It is now "not logged, counted as owed" again and the count does not change, as for Done and Kaza since v5.248.2.
- A Miss on a prayer the daily count had left alone (a date held for confirmation or a check-in, a day while "Count kaza debt" was off, a first-day prayer that is not counted, a former rest day) still goes away completely when it is taken back. Done or Kaza on top of such a Miss, taken back, now also leaves the prayer open instead of owed.
- Unchanged: a day still open, a day before the count began or cleared by a reset, an excused prayer, a prayer paid back by hand.

### Data

- One new optional field, `KazaUnit.uncounted`, set when such a Miss is made. Nothing saved is rewritten, and no index changes. A Miss made before this version on a day while counting was off, or on a former rest day, has no such field: taken back, it stays owed.

## v5.249.0 - Musafir: long stays and exact dates - 2026-12-29

### Added

- **"I've arrived" and "Setting out again".** A planned stay that makes someone a resident (4+ days in the majority view, 15+ in the Ḥanafī view, as before) now has an effect: from arriving until setting out again the app shows full prayers, no joining, and Ramadan fasts as at home. Stored as `stays` in `bustandeen_musafir` and in the history.
- The day and the last prayer can be chosen for arriving, leaving and coming home. A journey ended too early can be continued, and one turned on by mistake removed without filing it.
- Any number of days for the stay, and the straight-line distance to the destination next to where travel starts in the chosen view (`useDestinationDistance.ts`).
- "Back home?" on Home, only when location permission was already given, and one tap to set prayer times back to the place the journey began from. That place is kept on the device only and removed when it is no longer needed.

### Fixed

- Long stays were shortened to the end, although the page promised full prayers.
- The whole day of return counted as travel, and a forgotten ending could not be dated back.
- Travel days opened after coming home were shown and logged as full prayers, and a Friday as Jumu'ah.
- Leaving after ʿIshāʾ could not be entered, a start in the forenoon suggested "left before Fajr", and a prayer already prayed at home could count as travel.
- The Ramadan notice told residents that they may break their fast.
- The choice to make up a missed travel prayer as 4 rak'ahs was ignored on the tracker.
- The history keeps up to 60 journeys instead of 12, within the size the server accepts. The page follows the day when it stays open past midnight.
- **Two texts follow their sources:** ʿUthmān is no longer named among those who never prayed more than two on a journey (Ṣaḥīḥ al-Bukhārī 1082), and the riding duʿā has its last sentence (Ṣaḥīḥ Muslim 1342).
- "Clear" in the location settings also removes the copy Musafir keeps.

### Data

- Only new optional fields. Journeys saved before this version keep exactly the travel prayers they had (`musafir.test.ts`).

### Open

- The residency rule (`fiqh:residence-days`) still waits for a scholar's check. The phone app does not read `stays` yet.

## v5.248.3 - Small fixes around Settings - 2026-12-29

### Fixed

- **Discreet mode on the Rayhanah pages themselves.** The page names, the settings title and every sentence there that named Rayhanah now use the neutral name (Wellness, সুস্থতা) or none. Only the wording changes; the rules, days and numbers are the same. The explanation of discreet mode says so.
- **Settings > Home, "Quick sections": names are shown in full.** A long name takes a second line, and on a very narrow phone (320px) the buttons go under the name.
- **A guest no longer sees "Fresh start", "Reset progress" or the link to delete data** in the Salat and Quran settings: there is nothing saved to reset. Zikr settings already did this.

## v5.248.2 - Taking back a Done or Kaza mark - 2026-12-29

### Fixed

- **Un-marking an owed prayer makes it owed again.** Done or Kaza on an owed prayer lowers the kaza count; taking the mark back left the count one too low. The prayer now goes back to "not logged, counted as owed", as before the mark (`isOwedUnmarked` in `salatDebt.service.ts`). Nothing is added for a day before the count began, an excused day, a day that has not ended, a prayer that was never owed, or one already paid back by hand.
- The same un-mark sent twice changes the count once.

### Data

- Migration `004-kaza-count-repair` (v5.248.1) also covers marks that were taken back before this version: those prayers are owed again. Not yet run on live when this was written.

## v5.248.1 - Kaza count after a reset - 2026-12-29

### Fixed

- **A mark on a prayer from before a reset no longer changes the new kaza count.** The count covers prayers from `since` on (the first day, or the last reset). Changing an older missed prayer to Done or Kaza lowered it, so it could show less than is owed; changing one to Miss raised it. Now neither does, and both directions cancel out. The same holds for "made it up" on such a day, and for days before a person began (`isInCount` in `salatDebt.service.ts`).
- A prayer already missed on the day of the reset itself is remembered as outside the new count (`KazaUnit.clearedByReset`), also when that day is later excused. A minus tap settles a prayer that is in the count, not one from before the reset.
- Quick-mark kaza lists only days from `since` on. A new account no longer shows the last 90 days.
- **A prayer paid back by hand and then marked Kaza on its own day is counted once.** Lowering the number by hand settles that many of the oldest missed days (`followByHand`), so their own mark does not lower it again. Raising it again reopens them, so a number typed wrong and put right changes nothing.
- The kaza insights name only prayers that are in the count, never one from before a reset.
- Plus, minus and typed numbers change the count by the same amount as before.

### Data

- Migration `004-kaza-count-repair` puts right counts the fault had changed. To be run after this version is live: `npm run migrate --prefix backend` shows what would change.

## v5.248.0 - Settings on a wide screen - 2026-12-29

### Changed

- **From 1024px Settings has a side menu** with every page of it, and the open page beside it (`components/settings/SettingsShell.tsx`). Before, the phone's list was stretched into two columns. Phones and tablets keep the list. The rows come from one place for both (`useSettingsRows.ts`).

### Fixed

- The footer of the prerendered landing page said "vdev" instead of the version: the prerender build (`vite.ssr.config.ts`) never got it.

## v5.247.0 - A shorter, simpler Settings page - 2026-12-28

### Changed

- **The main Settings page is one short list** (about two phone screens instead of more than ten). Language and Musafir mode change in place at the top; the rest opens on nine small pages under `/settings/…` (`components/settings/settingsPages.ts`, `pages/SettingsPage.tsx`). On a computer the list has two columns. No stored value, key or rule changed.
- **Delete rows are folded per feature**, on their own page with a link to the backup. Deleting the account sits in its own card below them. The same confirmations as before.
- What each day start means is explained in place instead of in a pop-up window. The form to suggest a zikr opens on a tap.
- Links into Settings lead to the right page. The old ones (`/settings#delete-account`, `#nudge-history`, `#zikr-lib-…`, also in emails already sent) are sent on, hash included.

### Added

- **Settings works without an account**: language, location, travelling, theme, font, comfort, special days on Home, Hijri date, day start, visit counting and the shortcuts, with one small sign-in link. Pages that need an account still show the reason for one.
- **The prayer times location can be changed in Settings**; before it could only be cleared there.
- **Shortcuts open the settings of each part** (`?settings=1`, `hooks/useSettingsLink.ts`). A guest's zikr settings show only what is kept on the device.
- A guide on Bayan: Finding your way in Settings.

### Fixed

- In discreet mode Settings says "Wellness" instead of Rayhanah, also in the delete rows and the note about the Excel report.
- The links to data deletion in the Quran and Zikr settings no longer reload the whole app.

## v5.246.0 - 30 days to come back after deleting an account - 2026-12-28

### Added

- **An account deleted on the website closes at once and is deleted after 30 days** (`accountDeletion.service.ts`, `User.deleteAfter`). Until then nobody can use it, friends do not see it, its invite link is not found and it gets no update, welcome or re-engagement emails. Signing in shows a page with the day and "Bring my account back". It never comes back by itself: a session still open on another device must not undo the choice. "Delete now, for good" stays as the second choice.
- The wait has its own address (`POST /api/user/me/close`). `DELETE /api/user/me` still deletes at once: the Android app calls it and tells the person so.
- **An admin can delete an account now, or after 7, 15 or 30 days**, and can keep one they closed until its day. What a person asked for themselves only that person can take back.
- **Feedback shows "Account deleted by the user" or "by an admin"** on the messages of someone whose account is closed or deleted. Accounts deleted before this version have no tag.
- **Admin overview, Deleted accounts**: numbers per month, by the user and by an admin, and how many are closed and waiting. `DeletionCount` holds only numbers and starts with this version.
- **A feedback card says "3 more open messages from this person"** next to Reply, so it is clear before clicking that one reply can answer several. It opens the same reply box; nothing is ticked beforehand. The list sends the numbers in one query (`moreOpen`).
- A daily job (`/api/cron/account-deletions`, 01:00 in Bangladesh, watched on Ops health) deletes the accounts whose day has come. It removes the sign-in first, so a failed run finds the account again the next day. A login that became an admin meanwhile is never deleted, and is reported.
- A guide on Bayan, and the new rules on `/privacy`, `/delete-account`, the terms and in Settings.

## v5.245.0 - One reply to several messages - 2026-12-28

### Added

- **One email can answer several messages of the same person** (admin, Feedback). Reply shows the other open messages from that email address; the admin ticks the ones the reply answers too, or all of them. Nothing is ticked at first: a message that is forgotten stays open and is seen again. The rest stay open for their own reply.
- The email goes into the conversation of the message where Reply was pressed, with the answered messages listed below the text (each cut after 500 letters). Every answered message becomes replied, keeps the answer, and has its own line in the audit log.
- If a chosen message was answered or removed meanwhile, or belongs to another address, nothing is sent and the admin is told. If the email fails, all of them stay open.
- **A reply opens with a start and an end already written**: the greeting with the person's name, a thank you, and the ending of our other emails, in the language the person used the site in. English and Bangla can be switched without losing what was typed. It cannot be sent while nothing was added.

### Changed

- A saved reply put between that start and end leaves out its own greeting and ending, so nobody is greeted twice.

## v5.244.0 - Copy with one click in the admin panel - 2026-12-28

### Added

- **A copy button beside what an admin takes elsewhere** (`Copyable`, around the `CopyButton` the donation cards already had): email addresses on Users, a person, Ansars and open invitations, Feedback, Founder mailbox, Compose, zikr requests, donations, top donors, recipients of an update email, the audit log and failed emails; the user ID on a person; the full ID of what was acted on in the audit log; the transaction ID in the list of donations; the number from a feedback email's subject (without the #, for the search in Zoho); an error on Ops health with its place.
- The button is a full 44 px target on a phone and smaller with a mouse. In the list of users it copies without opening the person.

## v5.243.0 - Feedback: your language, and forgotten with your account - 2026-12-28

### Fixed

- **Deleting an account now removes the name and email from the feedback that person sent**, as `/privacy` says. The public form never saved whose message it was (`req.user` is not set on a route without `requireAuth`), so the clean-up in `purgeAccountData` found nothing. The form now saves the account with `signedInUid`, and a sign-in that no longer works never refuses a message. Messages without an account (all earlier ones, and those sent while signed out) are found by the account's address. The old test wrote the account id into the database by hand; `feedbackSubmit.e2e` goes through the form.
- With the account saved, feedback also appears in the person's own backup and in their timeline in the admin panel. Both already asked for it.

### Changed

- **The confirmation of a feedback message is in Bangla for someone who uses the app in Bangla.** `FeedbackMessage.lang` keeps the language, so our answer has the same subject and stays in the same conversation. Messages from before are `en`.
- **Each message in the admin panel shows the number from its email subject** (`#A1B2C3`), so its emails can be found in Zoho after the sender's name is gone.
- **Settings, Delete account** says that the emails with someone's messages stay in our mailbox only as long as we need them, and where to write to have them deleted. On purpose only a sentence, no button.
- The Feedback page no longer says "No auto-responses", because that confirmation is one.

## v5.242.0 - A Home for everyone, no account needed - 2026-12-28

A guest could use most of the app but had no way in: "Explore" opened the prayer tracker and Home went back to the landing page. Owner's list, 2026-12-28.

### Added

- **A guest Home at `/home`** (`pages/GuestHome.tsx`): the prayer arch, today's special days, eight pages a guest can use, the library, and one calm card about the account at the end. `/` inside the app sends a guest there; signed in, `/home` goes to `/`.
- The landing's first button is "Open the app" (to `/home`); the account is the second. An installed app with nobody signed in opens on Home (`static-entry.ts`).

### Changed

- **Quran settings: Reading view is right under the daily goal** (`ReaderViewSettings.tsx`).
- **The guest's "Sign In" in the navbar and on the landing is a text link**, not a filled button. The install card sits at the end of the guest Home instead of floating over the page.

### Fixed

- **Fullscreen in the Quran reader on iPhone.** The card had `relative` and `fixed` together and `relative` won in the built CSS; only browsers with native fullscreen hid it. It also kept the list's top margin.
- Opening the app from `/bn` with no saved language keeps it in Bangla.

### Removed

- The reader's zoom buttons on phones (below 768px wide or 500px high); a zoom saved on a wide screen is not applied there.
- The "Don't lose your counts" pop-up (`UnsavedWarning`): counts stay on the device, and the counter says so. The in-app copy of the landing (`pages/Landing.tsx`), which nobody can reach now.

## v5.241.0 - A past period asks before or after which prayer - 2026-12-28

"Log a past period" sent only the two dates, so the whole first and last day counted as excused and a prayer she owes there was never shown. Starting, ending and editing already asked (WEB-13).

### Added

- **`POST /api/cycle/logs` takes `startMark`, `endMark` and `madhab`**, all optional and checked as in the start, end and edit requests. Without them everything is as before: released apps and queued offline requests send none.
- **The two questions in the dialog**, by her school, once each date is chosen. "I don't remember" is an answer too: no mark is sent and that whole day stays excused, as the dialog says. Another date clears the answer of its day.
- **Her school is asked first** when she never chose one, as before her first period (`RayhanahSchoolQuestion.tsx`, now shared by both dialogs).

The excusal rules (`utils/cycleExcusal.ts`) are unchanged and still wait for a scholar (issue 431). Periods already logged stay as they are.

## v5.239.0 - The admin panel sees what stopped - 2026-12-28

Wave 1 of the admin plan: notice what breaks, and always have a way back in.

### Added

- **Server errors** (`ServerErrorDaily`, 30 days): every answer of 500 and up is counted per day, route pattern, scrubbed message, place in our code and version, and so is every answer over 3 seconds. No uid, address, query or body. Ops health shows them; the morning email tells when yesterday had many; ten within ten minutes send an email at once, at most one an hour (not from previews).
- **`/api/health/alerts`**: 503 when the morning email job failed or stopped, for an outside monitor. That job reports all the others, so nothing inside could report it.
- **Backups report to the panel** (`ops/backup/report.sh`, `POST /api/cron/backup-report`, own key `BACKUP_REPORT_KEY`). The panel and the morning email say when the last good one is older than two days, or when there is none.
- **A spare Servant** (`npm run admin:spare-servant`, `ops/recovery/README.md`): made only from the command line, its password shown once, no daily emails, and every admin hears when it is used. The guide lists every way back into the panel.

### Changed

- **"Everything works" counts jobs that are late or never ran**, not only those that failed (`JOBS` in `cron.service.ts`; a test compares it with `vercel.json`).
- **The backup workflow runs daily** instead of weekly and keeps 30 files in the tree. It takes effect once the workflow in the private repo is replaced.
- **A password from the last 30 minutes** for what cannot be called back: Compose, a user's custom, welcome and reminder emails, the welcome backfill, donor emails, publishing or editing a banner, entering or withdrawing a moon record, publishing a quarter. Deleting still asks after 5 minutes.
- **Compose sends at most 30 emails an hour** per admin.

After the deploy: `sync-indexes` for the two indexes of `ServerErrorDaily`.

## v5.238.0 - Every district town of Bangladesh in the city search - 2026-12-28

The on-device list knew 30 of the 64 district towns, some only by an old spelling, and no Bangla name. Found while testing the phone app ("Kurigram").

### Added

- **All 64 district towns** in `placeIndex.generated.json`, under their official English names. Coordinates: GeoNames (CC BY 4.0), each entry read again on 2026-12-28; Bangla names: equal to the list on bangladesh.gov.bd; other spellings: `scripts/bdSpellings.mjs`. Rows gain an optional fifth element (`PlaceExtra`); the first four are as before. `cities.generated.json`, the public city pages and their addresses are unchanged.
- **Suggestions while typing** in the location picker (onboarding, Prayer times, its settings, Islamic calendar), with arrow keys, Enter and Escape. Always from the list on the device, also with OpenStreetMap chosen: nothing is sent before Search.
- **Spelling mistakes** ("Kurigarm", "Laxmipur", কুরিগ্রাম): when no name begins with what was typed, the nearest spellings are offered under "Did you mean". They are never chosen for the person.
- **Bangla names of saved places** on every screen (`utils/placeLabel.ts`). What is saved is still the English name, and nothing saved is rewritten.
- **GeoNames** in the public credits and in NOTICE, where it was missing.

### Changed

- **Names for a location in Bangladesh** (`utils/placeSearch.ts`): within 5 km of a district town, that town (Narayanganj was "Dhaka", Munshiganj "Narayanganj"); Dhaka reaches 19 km (Uttara was "Tungi"); only places in Bangladesh give the name. In other countries the 34 new towns are not used, so names there stay as they were. Prayer times never use the name.
- "{{place}} time" in Bangla puts the ending on the name (ঢাকার সময়, not ঢাকা-এর সময়).

### Known

- Savar still reads "Tungi": it needs a row of its own.

## v5.237.2 - The reading clock waits for the page - 2026-12-28

### Fixed

- **The reading clock ran on an empty muṣḥaf page.** It waited for the surah's text only, so while a page of the muṣḥaf was loading or could not be had, that time was saved as reading. It now stands still until a page, or our text, is on screen (`pageEmpty` in `useQuranReader.ts`). No āyāt were counted: there were none on the page.
- **A false alarm in Ops health.** A page left open across a deploy asks for a file that is gone; `staleChunkReload` then updates and reloads it, but the crash in between ("reading 'default'") was reported as an app error. Render crashes are no longer reported while that update is under way.

## v5.237.1 - Suhoor at the Myanmar border, and setup follows the place - 2026-12-28

### Fixed

- **Suhoor at the Myanmar border had lost Bangladesh's 3 minutes** on a phone that is not on Bangladesh time, for someone who never chose a calculation method: Myanmar has no usual method in our table, so the worldwide default was used, and the 3 minutes only go with Karachi. Within 500 m of the border the default method and ʿAṣr school are now Bangladesh's (Karachi, Ḥanafī), on both sides and on any phone (core 0.18.0, `regionPrayerDefaults`; owner, 2026-12-28). A saved choice, the Hijri date and every place further away are unchanged. Musafir mode starts from the ʿAṣr school, so there it now starts on Ḥanafī too (it can be changed in the mode). `borderZones.test.ts` walks the whole line on four phone zones.
- **The setup page suggested the phone's country's times, not the chosen place's**: the method and ʿAṣr school were read when the page opened, before the place was set, and Next saved them. Someone on a London phone who picked Dhaka saved the worldwide method and standard ʿAṣr. Both now follow the place until the person picks one (`Onboarding.tsx`).

## v5.237.0 - Rayhanah asks instead of guessing - 2026-12-28

Findings A1, A4, A5, A6 and B5 of the Rayhanah review, before Ramadan 1448. Each design was chosen by the owner from pictures. The product still rules on nothing: which days count once bleeding passes the longest days is open for a scholar (issue 431).

### Added

- **Her last excused day.** Past the longest days of her school the page asks, with no default: her usual length, the longest length, or a day she picks, and what each changes. Until she answers, nothing counts as missed. Afterwards prayers and fasts are open again while she goes on noting the bleeding, and the choice can be changed. The rest card on Salat, Fasting and Ramadan carries the question too, never in discreet mode. A period that already ended past the longest days is asked about for 30 days (`CycleLog.lastExcusedDay`, `RayhanahLastDay.tsx`).
- **"Is it still going?"** two days after her usual length, again every two days: on her page and as one line on Home, never on Home in discreet mode (`CycleLog.stillGoingOn`).
- **Her school is asked once**, before the next period is started, instead of standing on "majority" unasked (`CycleProfile.madhabChosen`). Those who never chose are asked too.
- **Fasts to make up, as dates.** From Ramadan 1448 on they are worked out from her periods (`fastEpisodes` in the cycle summary, `utils/fastsToMakeUp.ts`), so correcting or removing a period corrects the list. The number she entered stays, as "Other fasts" (earlier years, illness, travel), and is made up first. On her device, because the Hijri dates follow her own settings.
- **The fast of the day it began.** When a period begins in Maghrib or Isha time of a fasting day, the start window asks if she completed that fast. It had already ended, so it is no longer lost or listed as missed.

### Changed

- The question "add these days to your qaḍā counter?" after a period is gone: closing it lost the days, and reopening a period counted them twice.
- Removing one period, and deleting all cycle data, say what happens to prayers, fasts and streaks. Deleting all keeps how many fasts are left, as a number (`DELETE /api/cycle/all` takes an optional `fastsLeft`).
- The "Fasting" switch under Secret deeds is gone, and the privacy page and guides say that friends never see fasting (v5.236.1).
- In discreet mode a running period is left out of the number of fasts outside her own pages.

### Notes

- The API only adds fields. Older clients keep working: they show the entered number alone, and keep the rest card on days she has opened again. The phone app follows in its own repository.

## v5.236.2 - The fast of Shaʿbān says what its hadith says - 2026-12-28

### Fixed

- **Fasting page, Shaʿbān**: "Especially the first half" is not in the hadith it cites (Bukhārī 1969: the Prophet ﷺ fasted more in Shaʿbān than in any month besides Ramadan). It now says "During the month of Shaʿbān", in English and Bangla.

## v5.236.1 - Deleting cycle data, and what friends can see - 2026-12-28

### Changed

- **Friends no longer see fasting**, for everybody and all year (owner). In Ramadan a sister's row showed "fasting" on her days only when she reached her zikr goal, and in other months it could show a fast for someone who never fasts. A friend's row now has no `fastedToday`, `fastsThisMonth`, `week.fasts` or `actsToday`, and fasting is left out of the Noor friends see (at most 5 points a day). A person's own row and Noor are unchanged. Older versions of the website already handle the missing fields (`secretForFriends` in `social.service.ts`).

### Fixed

- **"Delete all cycle data" turned her excused days into missed prayers**, or marked them as done with "Auto-mark prayers" on. They now stay open, today and the days not settled yet included (`cycleDelete.service.ts`; `SalatDebt.leftOpen` holds those until the next salat read, and is in no answer and no data export). A fast only planned on one of her days is removed with the record instead of completing itself; tarawih and fasts she marked herself stay. Removing ONE period still makes its days ordinary again. `DELETE /api/cycle/all` accepts an optional `today`.
- Starting a period before one that is already logged is refused, as adding and correcting already did.
- The first visit to Rayhanah could fail when several requests created the profile at once.

## v5.236.0 - Every hadith checked where it is used, and HadeethEnc links in Bangla - 2026-12-28

All 207 hadith the app cites were read again beside the place that cites them (sunnah.com's text): does the hadith say what the screen says?

### Added

- **HadeethEnc beside sunnah.com, in Bangla**: a "HadeethEnc বাংলা" link opens the same hadith with a Bangla translation and explanation. sunnah.com stays the reference; its own Bangla covers Ṣaḥīḥ al-Bukhārī only. 120 hadith have one (`data/references/hadeethEnc.ts`, `components/HadeethEncLink.tsx`). Four are left out because their Bangla does not match the Arabic (Muslim 831, Bukhārī 1946, Abū Dāwūd 1517, Tirmidhī 3577). None of HadeethEnc's text is stored, and nothing loads from it until the link is opened.

### Fixed

- **Taḥiyyat al-wuḍūʾ**: Bilāl (RA) was quoted as saying "two rakʿahs"; Bukhārī 1149 says "as much as was written for me". The two rakʿahs are quoted from Bukhārī 159.
- **Witr reminder**: "never abandoned it, even while travelling" was not in Bukhārī 998. It now says the Prophet ﷺ prayed it on journeys, even while riding (Bukhārī 1000).
- **Sunnah on a journey**: Fajr's two rakʿahs and Witr have their own sources (Muslim 681, Bukhārī 1000) beside Muslim 689a.
- **Musafir, three accepted duʿās**: "a father for his child" is Ibn Mājah 3862; the cited Tirmidhī 1905 says "against his child".
- **Zikr library, Subḥānallāhil-ʿAẓīm wa biḥamdih**: cites Tirmidhī 3464, which has this phrase, with its own virtue and both grades (ṣaḥīḥ, al-Albānī; ḍaʿīf, Darussalam), instead of Bukhārī 6682.
- **Friday, Sūrat al-Kahf**: the link opened the Forty Hadith of an-Nawawī; it opens the hadith.
- **ʿĀshūrāʾ**: "as well" was our word inside the quote of Muslim 1134.
- **Rayhanah**: the ghusl steps that Bukhārī 248 does not mention name their sources (Bukhārī 1, 306 and 168, Muslim 332c), and Bukhārī 306 sits on "prayer resumes" only. The fresh wuḍūʾ for each prayer still waits for a scholar's answer.
- The Bangla of Muslim 443b says that it is addressed to women.

## v5.235.1 - The right clock near the border of Bangladesh - 2026-12-27

### Fixed

- **Places in Bangladesh near the border were taken for India or Myanmar** (WEB-12): the zone map (`@photostructure/tz-lookup`) is coarse, and was wrong for about 9% of the country, up to 59 km inside it, among them the district towns Kurigram, Khagrachhari and Rangamati. Every time was shown on India's clock, 30 minutes behind, and suhoor and iftar went without Bangladesh's 3 minutes of care. Core 0.17.0 now asks an outline of Bangladesh first (`bangladeshBorder.ts`). Within 500 m of the line the phone's own zone decides the clock, and Bangladesh's 3 minutes for suhoor and iftar stay on, on both sides and on any phone (`timetableCountryAt`).
- The same the other way: parts of India and Myanmar (Khowai, Kamalpur, Mankachar) were shown on Bangladesh's clock with its minutes, so suhoor looked about 30 minutes later than it is.
- A wrong zone saved on a device (`bustandeen_place_zone`) is corrected when it is read, before the map loads. No other country changes: `borderZones.test.ts` compares every town of the GeoNames list.

### Added

- `npm run data:bd-border` builds the outline from OpenStreetMap's border (through `geo-tz`). The file is under the ODbL, named in `NOTICE` and in Bayan's credits.

## v5.235.0 - Calmer words, a quieter reader, and a small footer - 2026-12-27

A language and usability audit of every screen, in English and Bangla (`docs/UX-LANGUAGE-AUDIT-2026-12-27.md`).

### Added

- **Our other sites**: Pencekeep, Foldline and the Facebook page in the footer and on About; one line to Pencekeep on both Zakat calculators. Plain links: nothing loads from them until they are opened (`components/SisterSites.tsx`, `utils/siteLinks.ts`).
- **Every page has its own tab title** (`components/RouteTitle.tsx`). Profile, Settings, Friends, analytics and the Quran tabs kept the title of the page before them. The reader shows the surah; in discreet mode the cycle pages say "Wellness".

### Changed

- **Bangla**: 921 lines rewritten or respelled, 63 added. One spelling for each word everywhere (নামায, রোজা, রমযান, জাকাত, ইদ, জুমুআ, যুহর, তারাবি, দ্বীন ...; the owner's choice), and word-for-word lines rewritten in natural Bangla. Discreet mode has one name, সংযত মোড (the Privacy page said গোপন মোড). English was softened where it pushed ("light the fire", "Danger zone").
- **Quran quotes in Bangla use published translations**: 2:148 (Abu Bakr Zakaria), 7:204, 9:36 and 97:3 (Rawai Al-Bayan). English: Saheeh International, and Abdel Haleem for 2:148.
- **Rulings are not on the reminder cards**: Witr and the Eid prayer are only reminded of. What each school holds is on /references (`fiqh:witr-ruling`, `fiqh:eid-prayer-ruling`).
- Ishraq says its reward is reported and the grade disputed; Awwābīn says its hadith is very weak; 15 Shaʿbān says scholars differ on the fast. Two lines for excused days no longer make a claim about Allah without a source.
- **Footer**: one component for the app and the public pages, 209px on a phone instead of 329, with a new line in place of "Made with love for the ummah".
- **Quran reader**: two lines at the top in all three views, the place is the jump menu, and pause, volume, speed and stop come up only while an āyah is recited. 16 controls instead of 21.
- **What is chosen looks chosen**: solid green tabs and buttons, a ring on the chosen day.
- Public pages (prayer times, Ramadan, duas, zakat) use the app's own colours, cards and header.
- The navbar names About, Privacy, Terms, Feedback and Contact in Bangla too; the khatam card no longer says "begin" when part of the Quran is already read.
- Lengths of time, hours of the day and the prayer clock are in Bangla ("১ ঘণ্টা ৫ মিনিট"). "Press Space to count" shows only where there is a keyboard.

### Fixed

- In Bangla, the list of data to erase in Settings and the notes under the sunnah prayers were in English (`settings.erase.*`, `salatTracker.sunnahNote.*`).
- `<html lang>` did not follow the app's language, so screen readers read Bangla with an English voice.
- The fasting calendar had two days with the same letter in Bangla.
- On phones narrower than 360px the Done button covered the names Dhuhr and Maghrib.
- An empty card in the privacy section of the landing page, and no footer on it.

## v5.234.5 - The Salat screens match the phone app - 2026-12-27

### Fixed

- **For a sister, a past day read as "Not logged" or a Miss, with buttons, before her excused days were known.** The Salat tracker now waits for them, or says "Connect to the internet to see this day." with "Try again". Until then past days have no dot in the week strip and the month calendar, and the prayer calendar in the statistics is left out. Today can always be marked, and nothing changes for a brother, who can still mark a past day without a connection (`components/salat/PastDayWaits.tsx`).
- **Discreet mode, tracker and Ramadan page:** an excused prayer looked different from one that was done. Every Done prayer is now the same short row, for a screen reader too. A tap opens it, or says that there is nothing to change; one just marked stays open. An excused prayer whose time has not come looks like the others, Nafl and Tahajjud no longer disappear on an excused day, and the lines of "Auto-mark prayers" are left out (`components/salat/DiscreetPrayerRow.tsx`).
- **Discreet mode, statistics:** no number of tracked days (summary, prayer cards, Journey), no weekday card and no mosque trend, for any period. For a sister it counts as on until her days and the setting itself have been read (`useDiscreetStats`, `utils/prefsPulled.ts`).

## v5.234.4 - Cycle sharing ends with the friendship, and no untrue zeros - 2026-12-27

### Fixed

- **Cycle sharing outlived the friendship.** Removing or blocking a friend left "Share cycle status" pointing at them, so it started again by itself when the two connected later. It now ends with the friendship, whichever of the two ends it, and every new friendship starts with it off, which also covers choices left over from before (`endPartnerShareBetween` in `cycle.service.ts`). Same routes and answers, so the native app gets it too.
- **A page that could not load said something untrue**: "No friends yet", 0 fasts, "Begin a khatam". More common since v5.234.3 keeps less in the browser. Friends (the circle, the friends list, requests, nudges, blocked people), Quran, Khatam, saved āyāt and duʿās, Fasting, Ramadan, their statistics, the cycle statistics and the Journey cards now say what could not be loaded, with "Try again", and show "–" for a number that is not known (`utils/loadFailed.ts`, `components/LoadFailed.tsx`). A request that waits for a connection counts as not loaded: React Query pauses it and reports no error.
- **"Manage" on the Fasting page** filled in 0 owed fasts when the summary had not loaded, and saving that replaced the real number. It opens once the number is known.
- **The bookmark on a duʿā** on the Quran page switches it over, so a saved one that was not known to be saved was removed by a tap. It is off until that is known.

## v5.234.3 - A smaller, safer copy in the browser - 2026-12-27

### Fixed

- The copy of answers kept in the browser (IndexedDB, plain text) could show when a sister was on her cycle: a friend's row carries `onCycle` in the browser of the friend she shares it with, and past prayers, fasts, statistics and streaks showed the excused days as gaps. `utils/persistPolicy.ts` now names what may be saved, for everybody: zikr, profile, public answers, tafsir texts, and today's prayers and fast. Everything else is fetched on each visit. Older copies are dropped when the app opens (`buster` v3).
- A change that waited for the connection (a due date, body stats) was saved in the same copy. It never could be sent after a reload; it is no longer saved.
- Privacy page: names the prayer and Hijri month reminders of the phone app, says what happens without exact alarms, lists what the browser copy holds, and no longer says that friends can never see anything of Rayhanah: she can share a yes or no with one friend.

## v5.234.2 - Bangla readers see a Bangla tafsir first - 2026-12-27

### Changed

- With the app in Bangla, the tafsir panel opens with Abu Bakr Zakaria's tafsir (166) instead of the English Ibn Kathir. A tafsir the user chose stays, in both languages and on all their devices; the default is never stored (`utils/tafsir.ts`).

### Fixed

- A choice that arrived from the account while the reader was open was not used until it was opened again.

## v5.234.1 - Late translations still appear, and tafsir is easier to read - 2026-12-27

### Fixed

- **After a quiet time our server can need 8 seconds for its first answer, and the reader stopped waiting after 5**: the translation or transliteration then stayed away until the surah was opened again. The Arabic now waits 1.5 seconds at most, and the other lines are added when they arrive (up to 20 seconds), without moving the reader. The same goes for the translations of alquran.cloud, and for share cards, Hifz, saved āyāt and notes (`loadSurahText`, `onLate`).
- A translation kept on the device is shown when its renewal is slow; the renewed one is there at the next visit.
- **Tafsir** (`TafsirText.tsx`): headings are bold, a quote that is all Arabic is set from the right, and "no text for this āyah" is also in Bangla. The words are unchanged.
- The line about the numbers in Zakaria's translation wrote [১]; the text has [1].

## v5.234.0 - The pages of the muṣḥaf - 2026-12-27

### Added

- **The Page view can show the pages of the muṣḥaf** (Muṣḥaf | Text in the header; Text stays the default): Quran Foundation's 604 pages with their QCF V4 tajwid fonts, the printed lines, one page under another. A few chosen āyāt (`bundle`) stay text. Listening, saving, notes, sharing, tafsir, place, count and timer work as before.
- **Tajwid colours** only from the fonts themselves (their palettes 0 and 1), with a switch (their plain palettes 3 and 4) and a colour key with Quran.com's names. No colour is ours.
- `mushafs:19` joins the daily content sync. `services/quranMushaf.shape.ts` checks every word, line and heading and refuses a copy that is not whole. It is always synced last, so one that fails cannot take the time of the other texts.
- `GET /api/quran/mushaf/index`, `/mushaf/page?page=` and `/mushaf/font?font=&page=`, open to guests. Fonts are handed on by our server, so Quran Foundation does not see the reader's device. Without a copy: 503 (`mushaf_unavailable`).
- The codes of a page are other Arabic letters in any other font, so nothing of a page is shown before its font is there. Screen readers and the keyboard get our Tanzil text, an āyah at a time.
- Opened pages work offline: the lines in IndexedDB (asked again after a day, deleted when not renewed for 7 days), the fonts in their own cache of the service worker (`mushaf-fonts`).
- `npm run check:mushaf-sync` (backend) says whether our account may sync the pages. It uses no database.
- Bayan guide `mushaf-pages`, Privacy page, credits and references updated.

## v5.233.0 - Four Bangla translations from Quran Foundation - 2026-12-27

### Added

- **Quran settings and share cards offer four more Bangla translations**: Abu Bakr Zakaria (213), Taisirul Quran (161), Rawai Al-bayan (162) and Mujibur Rahman (163). Khan and Hoque stay, Khan stays the default for Bangla, and nobody's choice changes.
- `GET /api/quran/translation?id=&surah=`, open to guests, reads our synced copy: one text per āyah, only markup removed. Other ids are refused, and without a copy it answers 503 (`translation_unavailable`).
- The website keeps an opened surah in IndexedDB (`utils/quranTranslationQf.ts`), asks again after a day and deletes copies not renewed for 7 days. A text that our server has no more is removed from the device too.
- One line in Quran settings explains the numbers in Zakaria's translation. Quran Foundation is credited where these translations are shown, except on share cards. Bayan guide `quran-translations`, Privacy page, credits and references updated.

## v5.232.1 - Tafsir and transliteration come from our synced copy - 2026-12-27

### Changed

- **`GET /api/quran/tafsir` and `/api/quran/transliteration` read our synced copy** instead of asking Quran Foundation when a reader opens something. Same addresses and same answers, so the website and the phone app need no change. A correction by Quran Foundation reaches readers within a day.
- A tafsir text that explains several āyāt is now found by its range. An āyah that stands in more than one text gets all of them.
- Without a copy (local development, previews) both answer 503, as they did without the keys. Recitations still ask Quran Foundation directly.
- The permissions `content.tafsirs.read` and `content.quran.read` are no longer used.

## v5.232.0 - The moon sighting is easier to enter on time - 2026-12-27

### Added

- **An evening reminder for admins.** Two daily jobs, `GET /api/cron/moon-evening` (13:00 UTC, 19:00 in Bangladesh) and `/moon-night` (15:00 UTC, 21:00), do nothing except around the 29th of a Hijri month. Every month: one email on the evening of the 29th with the two possible dates. For Ramadan, Shawwal and Dhul Hijjah: again at 21:00, then every morning and evening until the month is entered, also to an admin who turned the daily email off. One email per admin and slot (`AdminAccount.moonMailSlot`), because Vercel may call a job twice.
- **The moon-sighting form offers the two possible dates**, counted from the month before, with nothing chosen in advance. "Another date" stays, but not one that gives a month 28 or 31 days. When the month before is missing, the form says so.
- `POST /api/admin/moon-sighting` accepts an optional `replaces` (the id of the month's active record): the date is changed in one write, so devices are never without a record. The old one is kept, deactivated; the audit log has `moonSighting.replace`.

### Fixed

- The form suggested its month from Umm al-Qura, so on 9 January it would have offered Ramadan instead of Sha'ban. It now follows the country's last record.
- The panel's reminder for Ramadan, Shawwal and Dhul Hijjah stopped about three days after the 29th. It now stays until the month is entered.

## v5.231.1 - No Eid before it is announced - 2026-12-27

### Fixed

- **The day after the 29th fast was shown as Eid al-Fitr until Shawwal was entered**: fasting was called haram and the 30th fast could not be logged. The same rule as in the native app now applies (`utils/openDay.ts`): until the record is there, that day is "30 Ramadan or 1 Shawwal", on Home, Fasting, Ramadan, its analytics, Salat, Prayer times, the calendar and its prints. It also applies to a person's own Hijri number and in countries without records.
- The day after that may still be Eid, so no sunnah fast is suggested on it. The next sunnah fast on Home skips both days.
- The Ramadan page keeps a possible 30th day that can be logged, and tarawih on the night before it. No suhoor is counted down to when the next day may be Eid.
- An open page follows a new moon record without being opened again. On such a day the records are asked for every 5 minutes. Browsers keep the answer for 4 minutes instead of 15.

### Known

- A 30th fast that was not logged on the day itself cannot be added later, as before.

## v5.231.0 - Corrected Arabic fonts for the Quran reader, and Sources & checks - 2026-12-27

### Fixed

- **The reader drew a small meem that a printed mushaf does not have**, 6,643 times. Tanzil writes the sequential tanwin as a tanwin plus a small meem, and ordinary fonts draw both. `scripts/build-quran-fonts.py` makes corrected copies of Noto Naskh Arabic and Scheherazade New: the pair becomes the font's own sequential tanwin, and iqlab (339) one stroke plus the meem. It checks every ayah. The Quran text is not changed.
- **References page**: the "Weak" filter missed 6 entries that the audit had also corrected, and no card said that 18 are still being checked. In Bangla its title in the top bar was in English.

### Changed

- **Arabic font setting**: Clean ('Bustandeen Naskh', 37 KB, default; it was the device's Tahoma) and Traditional ('Bustandeen Quran', 70 KB). The Uthmani choice (Amiri) is removed; a saved or synced `uthmani` shows as Traditional. The server still accepts it, because the phone app has it.
- The Reference map is called **Sources & checks**, still at `/references`. Its cards: total, match the source, still being checked, checked by a person.

## v5.230.0 - Noto Sans Bengali, and a choice of Bangla font - 2026-12-27

### Fixed

- **Hind Siliguri draws ১ (U+09E7) wrongly at weights 400, 500 and 600**, so ১১ looked almost like ০০. Bangla text now uses Noto Sans Bengali: one 106 KB file instead of four (282 KB).

### Added

- **Settings → Language → Bangla font**: Noto Sans (default), Tiro Bangla, Tiro Bangla with Noto Serif Bengali for its bold, Anek Bangla, Google Sans. The choice sets `data-bangla-font` on `<html>`, which changes the `--font-bangla` token (`styles/banglaFonts.css`, `utils/banglaFont.ts`). A face downloads only when text uses it. Synced as `bustandeen_bangla_font`.
- Print sheets, share cards and the Rayhanah report name Noto Sans Bengali directly: their layouts are fixed.
- A Bayan guide, and font credits in Bayan and `NOTICE` (Hind Siliguri had been missing there).

## v5.228.3 - Our own synced copy of Quran Foundation's texts - 2026-12-26

### Added

- **A daily job keeps a private copy of 11 texts through Quran Foundation's Content Sync** (`GET /api/cron/quran-texts`, 02:00 in Bangladesh): the six tafsirs, the transliteration and four Bangla translations. Their terms ask for this on websites, at least every 7 days. **Nothing reads the copy yet**: the reader still asks Quran Foundation as before.
- Each text has its own checkpoint, so one that fails does not stop the others and keeps its last copy. A changed text is fetched whole, checked, stored beside the old copy and then switched. A copy with a missing āyah or word is refused.
- A text that Quran Foundation withdraws is deleted from our copy too. The admin is told about that, and when a text misses two days in a row.
- New collections `SyncedText` and `SyncedTextSurah` (compressed, about 20 MB, no new indexes). The job runs in `api/send.ts`, which may take 300 seconds.

## v5.228.2 - The transliteration comes from Quran Foundation - 2026-12-26

### Fixed

- **The transliteration line had words missing or repeated.** alquran.cloud's `en.transliteration`, compared with Tanzil's, is damaged in about 30 āyāt: 17:2 stops halfway, 37:60 has other words, 13:23 repeats a phrase, and there are many small slips ("udal" for "hudal" in 2:2). surahquran.com has the same edition with the same damage in 17:2 and 37:60, so there was nothing to mend it from. The reader, share cards and hifz now show Quran Foundation's word-by-word one, the same as the native app, through `GET /api/quran/transliteration` (`utils/quranTransliteration.ts`).
- Copies kept in the browser with the old line give up their translations and are deleted.

### Changed

- The line is kept in memory only (Quran Foundation's terms), so it needs a connection. The Arabic and the saved translations still open offline, and the Arabic waits 5 seconds for it at most.
- Its source is named where it is shown, except on share cards. The settings text says it is only an aid. Privacy page, Bayan credits and references updated.

### Known

- Quran Foundation's text drops some doubled letters, in about 2% of the words compared (both names of Allah at the start of 2:255, for example). We show it unchanged.

## v5.228.1 - The "By Day of Week" chart shows its bars - 2026-12-26

### Fixed

- **Salat analytics, "By Day of Week"**: the percentages showed but no bar drew, because each bar's % height sat in a column without a height. Same cause and fix as "Completed fasts per month" on the fasting page. The numbers did not change.

### Tests

- `weekday-bars.spec.ts` measures the bars in the browser: each is as tall as its percentage says.

## v5.228.0 - Whole tafsir texts, from Quran Foundation - 2026-12-26

Tafsir and a transliteration for the native app. The website's tafsir moves to the same source.

### Added

- **`GET /api/quran/transliteration?surah=`**: Quran Foundation's word-by-word transliteration, one line per āyah, for the native app. A surah with a missing word is refused (503), never shown with a hole. Their full-āyah one (resource 57) is not used: words run together in it.
- **`GET /api/quran/tafsir/editions`**: the six editions with author or publisher, so that the app needs no new build when the list changes.
- **`GET /api/quran/tafsir`** also says whether there is a text (`available`), which paragraphs are headings (`headings`), which āyāt the text covers (`verses`), the `author` and the `provider`. `cut` is always false.

### Changed

- **Tafsir comes from Quran Foundation's account API** instead of the public `api.quran.com`, and guests may ask for it (the website still offers it to signed-in people). It now needs the `QF_` keys with the permission `content.tafsirs.read`: without them it answers 503 `tafsir_unavailable` (it was 502). An āyah that does not exist is refused with 400.
- One client for Quran Foundation (`quranFoundation.client.ts`), taken out of `recitation.service.ts`. Each permission has its own token and pause, so a missing one cannot stop recitations; a 429 stops all, because they count our address.

### Fixed

- **Long tafsir was cut at 12,000 characters without a word about it.** It is now shown whole. Paragraphs have an empty line between them, and a "<" in the text no longer swallows what follows.

### Tests

- `quranText.e2e.test.js` and `htmlToParagraphs.test.js`, against a fake Quran Foundation with made-up texts. `recitation.e2e.test.js` passes with only the name of its reset function changed.

## v5.227.1 - The Privacy page says exactly what is saved and what the phone app does - 2026-12-26

Task WEB-01 of the native app, recheck of 2026-12-26. Wording only: what is collected did not change.

### Fixed

- **Settings**: the page said that language, units, discreet mode and hide BMI stay on the device. For signed-in people they are saved to the account (`userPrefs.service.ts`, `prefsSync.ts`), with most other settings, the Musafir journey and the last 12 journeys. "What we store" now lists them, and "Stays on your device only" names what really stays.
- **Google**: it sees the IP address at sign-in and when a Google profile photo loads, a friend's included.
- **"This update"** still named 28 November 2026 under a later "Last updated" date.
- **quran.com and Quran Foundation**: "never sees you" is now said only of reading tafsir, which our server fetches. In the phone app a recitation loads straight from `download.quranicaudio.com`, which sees the IP address and the recording. The website's own player does not contact that host.

### Added

- Section **"In our phone app"**: location, Qibla compass, reminders made on the phone, exact alarms, listening with the screen off, and what stays on the phone after sign-out.

### Tests

- `aboutPrivacyFeedbackScreen.test.ts`: every line written for a Privacy section is shown, and "This update (date)" is the last-updated date, in both languages.

## v5.227.0 - A quiet reminder on your birth date - 2026-12-26

Not a celebration and no act of worship for the date: a day to look back and plan one good deed. Prototype: `docs/design/birthday-reflection.html`.

### Added

- **Birthday page** (`/birthday`): one part by age (under 40: grow in good deeds; 40: the dua of Quran 46:15; after 40: the best can still be ahead), thanks to Allah, dua for parents, and two private lines. The lines stay in this browser, per account, and go with account deletion.
- **Home card** on that day only, by the civil date at the person's place. Born on 29 February: 1 March in a common year. On by default; it is turned off on the card, on the page or in Profile under Birth Date (`bustandeen_birthday_reminder`, synced between devices).
- The sadaqah link there says it is not a birthday charity.
- Eleven references, the Bayan guide "A quiet reminder on your birth date", and two lines on the Privacy page.

### Fixed

- **Clear** beside Birth Date in Profile did not remove the date from the server: nothing was sent, so it came back. `PATCH /api/user/me` now takes `birthDate: null`.
- The age in Profile could be a day early west of London.

### Tests

- `birthday.test.ts`, `birthdayScreen.test.ts`, `e2e/birthday.spec.ts`, `userUpdate.unit.test.js`.

## v5.226.0 - A surah's audio address from Quran Foundation, for the native app - 2026-12-25

Task WEB-07 of the native app. Quran Foundation needs a client secret, which may only live on the server. So the app asks us where the audio is, then streams it straight from them.

### Added

- **`GET /api/quran/recitation?reciter=&surah=`** answers `{ ok, reciter, surah, url, durationMs, ayat }`, where `ayat` holds `[ayah, fromMs, toMs]`. Guests may call it. Only our 7 reciters and 114 surahs get through, and only https addresses on Quran Foundation's audio hosts are passed on.
- An answer is kept in memory for a day, and parallel requests for one surah share one call. A failure is remembered for 30 seconds, and a 429 is respected.
- Settings `QF_CLIENT_ID`, `QF_CLIENT_SECRET` and `QF_ENV`. Until they are set the route answers 503 with `code: 'recitation_unavailable'`, and all else works.

The website's own player is unchanged.

### Tests

- `recitation.e2e.test.js`, against a mocked Quran Foundation.

## v5.225.0 - A test email cannot go to everyone by mistake - 2026-12-25

Found while the owner tested the emails of the admin panel on 2026-12-25.

### Changed

- **Update emails** (admin): no group is chosen beforehand, and none after a send. The question before sending says who gets it ("all brothers and sisters (26 accounts)"), not only how many. A group send of a text that was not sent as a test since the panel was opened asks once more. The page remembers "Custom recipients" while the panel is open.
- **Re-engagement draft**: "It has been about N days" only from 7 days on, and the page says so when the person was here in the last 7 days. It said "about 0 days" to someone active.

### Fixed

- The draft of an email to a donor is asked for with `POST /api/admin/sadaqah/donor-email-draft` instead of `GET ?email=`, so the donor's address is no longer in a URL, which servers log.

### Tests

- `updateAudience.test.ts`, `e2e/admin-emails.spec.ts`, `emailCopy.unit.test.js`, `sadaqahAudit.e2e.test.js`.

## v5.224.0 - Quran bookmarks and hifz writes are safe to send again, and up to 500 can be saved - 2026-12-25

Task P6-05 of the native app (F-42, F-45, backend change B4). The app queues writes offline and may send one twice, or days later.

### Added

- **`saved: true | false`** (optional) on `POST /api/quran/bookmark` and `/api/quran/dua-bookmark`. The server sets that state, so the same write twice leaves the same result, also when both arrive at once. Without it, the bookmark flips as before.

### Changed

- **Up to 500 saved āyāt and 500 saved duas** (was 100). A new one on a full list is refused with 400 and `code: 'bookmark_limit_reached'`, and the website says so. Before, the 101st āyah silently removed the oldest, and the 101st dua was silently not saved.
- **Hifz writes accept a past day** (`/api/hifz/next`, `/entries`, `/review`), as Quran reading does. A review is scheduled from the day it was done. Before, a day more than 2 days back was refused. A day that has not come yet is still refused, and the reads (`/summary`, `/queue`) keep the old rule.

### Tests

- `offlineSafeWrites.e2e.test.js`, `bookmarkLimit.test.ts`. `hifz.e2e.test.js` no longer expects a past day to be refused.

## v5.223.0 - Practice mode and a guide for a new Ansar - 2026-12-25

Fifteenth and last part of the admin panel audit of 2026-12-24 (items N16, Q4, Q6).

### Added

- **Practice mode** (N16): `/admin/practice/sadaqah` and `/admin/practice/general` open the real panel with made-up people. Every request is answered inside the page, so nothing is saved, sent or asked of the server, and what it cannot do it refuses. It needs no sign-in, never sees the real one, and a gold bar says "Practice" on every page. "Start over" brings the data back.
- **Guide** (Q6): one page in the panel's menu with what each area does, what to do when unsure, and how to look after the account. An Ansar sees their own area.

### Changed

- Three large files are split (Q4): `AdminUserDetail`, `AdminZikrRequests` and `AdminUpdateEmails`. The three email forms of a person are one component. Nothing works differently.

### Tests

- `practice.test.ts`, `e2e/admin-practice.spec.ts`.

## v5.222.0 - Only the Servant sends update emails - 2026-12-25

Owner decision D2 of the admin panel audit of 2026-12-24.

### Changed

- An update email written by a general Ansar, to a group or to typed addresses, is saved as "Prepared". Only the Servant can send it, with a recent password. Resuming and retrying are for the Servant too.
- An Ansar can still preview, send a test to their own address, and pause or cancel.

## v5.221.0 - Banners with dates, Bangla and a country, and update emails the server sends by itself - 2026-12-25

Fourteenth part of the admin panel audit of 2026-12-24 (items N8, N9).

### Added

- **Better banners** (N8): a start, an end, a Bangla text, a link, and everyone or one country. Each audience has one banner; a visitor sees the last started one that is for them. The device compares the country, which is never sent. A banner that waits for its start can be corrected or dropped.
- **The server sends update emails** (N9): the panel page can be closed. A campaign can be paused, resumed or cancelled, each recorded in the audit log. After 8 refused emails in a row the server pauses it, so the rest is not lost.

### Changed

- Vercel's Hobby plan allows a cron job once a day and refuses a deployment with a more frequent one. So a run goes on after the answer (Vercel's `waitUntil`, no new dependency) in a second function, `api/send.ts`, for up to 200 seconds. What is left is sent while a Broadcast page is open, or by the new daily job `/api/cron/update-emails` (10:00 in Bangladesh).
- An unfinished campaign from before this version is never started by itself: it says "Paused" and waits for Resume or Cancel.
- `GET /api/announcements/active` answers a list, `announcements`; the old field `announcement` stays for pages that are still open.
- There will be no private admin notes about a person (owner decision D7).

### Tests

- `updateEmailSending.e2e.test.js`, `banners.e2e.test.js`, `banners.test.ts`, `bannerForm.test.ts`, `e2e/banners.spec.ts`.

## v5.220.0 - The server can tell the Android app which versions still work - 2026-12-25

Task WEB-06 of the native app (N-12, backend change B2).

### Added

- **`GET /api/app/config`** (public): the oldest supported and the newest Android build, a maintenance switch with a message in English and Bangla, and the store address. The values are in `backend/src/config/appConfig.ts`, so a change is a reviewed PR. Everything starts open (`minBuild` 1, no maintenance). From now on fields are only added, because installed apps read this shape.
- It reads no database and nothing about the caller, and is cached for 5 minutes. It is mounted before the general per-address limit, because many phones in Bangladesh share one address.

### Tests

- `appConfig.e2e.test.js`.

## v5.219.0 - The admin panel has a search, a timeline of each person, CSV files and statement matching - 2026-12-25

Thirteenth part of the admin panel audit of 2026-12-24 (items N3, N5, N11, N12).

### Added

- **Search** (N3) with Ctrl K, Cmd K or the Search button: pages, people, donations, zikr requests and feedback. `GET /api/admin/search` looks only where the admin's role and area may.
- **A timeline on a person's page** (N5), in place of the list of emails: joined, last seen, emails with update emails, messages, zikr requests, admin actions and donations. Only donations the person kept in their account, and none given with "Don't record my name". Never worship or cycle data. `GET /api/admin/users/:uid/timeline` replaces `/emails`. Private notes wait for the owner's decision (D7).
- **Compare a bKash or Nagad statement** (N11) with the pending donations: same amount, different amount, more than once or not found. The CSV file is read in the browser and never sent or stored, and an admin still decides each donation.
- **CSV files** (N12) of the donations, the costs and the audit log, with the filters on screen. Servant only, with a recent password, and recorded. Text that looks like a formula cannot run, and the donor's message is left out. At most 10,000 rows in one file.

### Tests

- `adminTimeline.e2e.test.js`, `statement.test.ts`, `statementPrivacy.test.ts`, `e2e/admin-search.spec.ts`.

## v5.218.0 - Admins have an account page, and an Ansar is invited by a link - 2026-12-25

Twelfth part of the admin panel audit of 2026-12-24 (items N6, N15).

### Added

- **My account** (N6, `/admin/account`), for every admin, from the menu: name, password, authenticator, sign-ins of the last 90 days (up to 20) and the email choices, which moved here from Home. `GET` and `PATCH /api/admin/auth/account`.
- **New backup codes** and **removing your own authenticator** (for a new phone). Both need a recent password and a current code. `POST /api/admin/auth/mfa/backup-codes` and `/mfa/remove`.
- **Sign out everywhere** ends every sign-in to the panel, this one too. A sign-in to the app itself stays. `POST /api/admin/auth/sign-out-everywhere`.
- **Invite an Ansar by a link** (N15). It works once, for 48 hours, and can be sent again or cancelled. The invited person chooses their own password; someone with a verified Bustandeen account keeps theirs. If the email does not go out, the Servant gets the link to pass on. Only a hash of the link is stored (`AdminInvite`).
- **The Servant can edit any admin's name.** The menu shows your own.

### Removed

- `POST /api/admin/accounts` and its form, where the Servant made up a temporary password.

### Fixed

- The admin sign-in page had no main landmark for screen readers.

### Tests

- `adminInvite.e2e.test.js`, `adminOwnAccount.e2e.test.js`, `e2e/admin-account.spec.ts`.

## v5.217.0 - The admin panel writes to its admins when something waits or breaks - 2026-12-25

Eleventh part of the admin panel audit of 2026-12-24 (items N2, N7, N13, N14).

### Added

- **A daily email of what waits** (N2) to every active admin, between 08:00 and 09:00 in Bangladesh, for their own area only, and only when something waits. Cron `/api/cron/admin-morning`.
- **An email for every new donation, at once** (N2), for those who turn it on. It has the amount and never the donor's name.
- **"Emails to me" on Home**: each admin chooses. `GET` and `PATCH /api/admin/auth/email-choices` (`AdminAccount.emailChoices`).
- **Ops alerts** (N13): the Servant gets one email a day at most when a scheduled job failed, the daily email check did not run, the database is 70% full, 3 or more emails failed in 24 hours, or app errors tripled (and are at least 20). A check that cannot run is reported too. When the first mailbox cannot send, the second one tries.
- **Sign-in alerts** (N7): the admin and the Servant get an email when an account is signed in to with a browser and system it has not used in 90 days. A re-linked account now tells the admin as well as the Servant.
- **Moon-sighting reminder** (N14): from the 29th of the month in Bangladesh until the record is entered, on Home and in the daily email. It only reminds; an admin always enters the announcement.

### Tests

- `adminAlerts.e2e.test.js`, two more in `e2e/admin-home.spec.ts`.

## v5.216.0 - The admin panel's queues and content tools do more of the work - 2026-12-25

Tenth part of the admin panel audit of 2026-12-24 (items E16 to E24, N4, N10).

### Added

- **Search donations** (E16) by transaction ID, email, phone number (in any spelling) or name.
- **Feedback as a work queue** (E19): search, a type filter and a team note. A reply is looked at once more before it is sent, and its text, sender and time are kept and shown (`FeedbackMessage.replies`). Older answers were never saved. Deleting an account removes the note and the replies; a person's own backup has the replies, without the admin's address.
- **Saved replies** (N4): the team's own texts in English and Bangla, with the person's name filled in, for feedback and Compose. `/api/admin/reply-templates`; only the Servant deletes one.
- **Preview and test** (N10) for update, welcome, re-engagement and custom emails, made by the same code that sends them and shown in a sealed frame. A test goes only to the admin's own address. `/api/admin/email-preview`.
- **Correct a live banner in place** (E21): `PATCH /api/admin/announcements/:id`, with character counts and a preview made of the site's own banner, at phone and desktop width.
- **Audit log** (E23): filter by action and dates, open the person, donation, message or request an entry names, and details in plain words.

### Changed

- **Checking a donation** (E17): copy buttons for the transaction ID and phone number, when it was submitted and how long it waits. The longest waiting comes first.
- **Quarterly report** (E18): quarters are chosen from a list that starts with the last finished one. Publishing one that has not ended warns first.
- **Library** (E20): search, category in the edit form, and Arabic large enough to check, marked as Arabic.
- **Reference checks** (E22): 25 at a time, a filter for every status, larger links, and a question before "Confirmed by a scholar" is public.
- **Ops health** (E24): one overall status at the top, "Checked at", Refresh, and a new look every minute. A check that cannot be loaded never looks fine.
- What an admin types to find a person is sent in the `X-Admin-Search` header, not in the request address, so names and email addresses stay out of server logs.
- The banner's second line on the site has more contrast.

### Tests

- `adminQueueTools.e2e.test.js`, `adminQueueTools.test.ts`, `e2e/admin-queues.spec.ts`.

## v5.215.0 - The admin panel finds people faster, and its lists stay as you left them - 2026-12-24

Ninth part of the admin panel audit of 2026-12-24 (items E10 to E15, Q5).

### Added

- **More filters on Users** (E12): country, brothers or sisters, joined from and until, not seen for 30, 60 or 90 days. Someone never seen since they joined counts from the day they joined. "Clear filters" resets them all.
- **Emails sent on a person's page** (E15): welcome, re-engagement and custom emails with date and sender, from the audit log. `GET /api/admin/users/:uid/emails`.

### Changed

- **Search** (E10): also first and last names, several words in any order, and an exact uid. It waits 300 ms after the last letter, and the old rows stay until the new ones arrive. The audit log's admin filter does the same, and part of an address is enough.
- **Lists keep their filters** (E11): filter, order, tab and page are in the address on Users, Sadaqah, Zikr requests, Feedback, Compose email, Reference checks and the audit log. What was typed to find a person stays in memory, never in the address.
- **Tables are cards on a phone** (E13): users, donations, top donors, admins and the audit log, without sideways scrolling (`AdminTable`).
- **Deleting an account** (E14) lists what is deleted and what is kept, and needs the person's email typed by hand.

### Checked

- **Indexes** (Q5): with 20,000 made-up users every list query took under 50 ms without a new index, so none is added. Donations by transaction ID already have one.

### Tests

- `adminUserList.e2e.test.js`, `listAddress.test.ts`, `e2e/admin-users.spec.ts`.

## v5.214.0 - Nafl counts for Ramadan from Maghrib to Maghrib - 2026-12-24

Native app task P7-06. Owner, 2026-12-23: nafl must "strictly follow the hijri time boundary". Nafl is kept by prayer date (Fajr to Fajr), so a prayer date holds parts of two Hijri days. The first night of Ramadan was missing and the evening after the last fast would have counted.

### Added

- **`SalatLog.nafl.byDay`**: how much of the entry belongs to each of its two Hijri days (the date, and after Maghrib the next one). The entry's own total is unchanged, so the Salat page, Noor, analytics and exports read what they always did. Backups carry it.
- **`PUT /api/salat/nafl/day`** sets all the nafl of one Hijri day, tapped on prayer date `date`. It takes `X-Client-Op-Id`.
- **`GET /api/salat/nafl/days?from&to`** lists the Hijri days that have nafl (62 days at most).
- **`PATCH /api/salat/nafl`** takes an optional `day`, the Hijri day of the tap. Without it (an older website tab or app build, or a mark on a past date) the nafl is saved as before and has no Hijri day.

### Changed

- **The Ramadan page** shows and marks the nafl of the Hijri day, so its card and its tile start again at Maghrib. The five prayers there still go by the prayer date.
- **The Salat page** looks the same. Its marks on the running prayer date now also say their Hijri day.
- Nafl saved before this version has no Hijri day and is not guessed: it stays on the Salat page and is not counted for Ramadan. Tahajjud has its own record by night, and is not part of these days.

### Fixed

- Offline, a nafl tap before Maghrib and one after it on the same prayer date are both kept, and a tap on one page shows on the other, so the next tap there does not take it off.

### Tests

- Server: the split on both sides of Maghrib, 400 random runs of taps (each day reads back as set, parts fit the total, a repeat changes nothing), the first night and the evening after the last fast, replays, two taps at once, older clients, a backup. Website: the day of a tap in the afternoon, evening and night, the offline queue, both pages offline, and that the Hijri day is always the prayer date or the next in six places across a year.
- `route-error.spec.ts` no longer races the app's one automatic reload, which its crashing Salat page set off when that page was fetched ahead. It failed about one run in five on main.

## v5.213.0 - The admin panel shows what waits, and where everything is - 2026-12-24

Eighth part of the admin panel audit of 2026-12-24 (items E3, E4, E6, E7, E8, N1; decision D3). Sketch: `docs/design/admin-navigation.html`.

### Added

- **"Waiting for you" on Home** (N1): donations, zikr requests and open feedback in one list, oldest first, with how long each has waited (gold after a day, red after three). `GET /api/admin/stats/queue` sends each admin only their own area, and no name or email.
- **Counts in the menu** (E4): what waits stands beside Sadaqah, Zikr requests and Feedback. It is asked for again every minute and after every action.
- **Recent admin activity on Home** (E8): the last 5 actions, without sign-ins, with a link to the audit log. Servant only.

### Changed

- **A sidebar instead of the top bar and the Tools menu** (E3): every page an admin can open, grouped as Review, People, Messages, Site and System. On a phone, one line with a Menu button. The menu is one list (`adminNav.ts`), and a test compares it with the route guards.
- **Small page titles** (E6): the arch stays on Home only. Titles say the same as the menu.
- **The numbers on Home open their page** (E7). The cards that repeated the menu are gone.
- An Ansar's Home no longer asks for the Servant's numbers.

### Tests

- `adminQueue.e2e.test.js`, `adminNav.test.ts`, `adminWaiting.test.ts`, `e2e/admin-home.spec.ts`.

## v5.212.2 - A fast on an announced Eid counts towards nothing - 2026-12-24

### Changed

- A fast logged on a day that the country then announced as Eid or Tashrīq is left out of every number on the fasting summary and the analytics charts: totals, qaḍāʾ, kaffārah, vows, and the Monday and Thursday streak, which steps over the day. An intention there is no longer completed by itself. The log is kept and shown until the person removes it.
- The website sends the announced days with the summary (`haram`, optional; core 0.16.0 `announcedHaramDays`). Older apps do not send it and count as before. Only a country's announcements count, never a forecast or the person's own date adjustment.
- A kaffārah run treats such a day as it always treated an Eid with nothing logged. No rule about that was added.

## v5.212.1 - Fasting: safer counting, removal on Eid, and an expected 30th - 2026-12-24

### Fixed

- **Today's intended fast is counted only from a log the server gave after Maghrib.** The Fasting page counted whatever copy it had: one read before Maghrib could miss that the fast was broken or removed on another device, and the save wrote over that. An older copy is now read again first; offline nothing is counted and "I completed it!" is there. A tap, and the roll-back of a save that failed, no longer pass for a fresh read, and nothing is counted while an offline change to the day is waiting. Never on a ḥarām day.
- **A fast on a day that turned out to be ḥarām can be removed on the Fasting page.** When Eid was announced after the fast was logged, the page showed only the ruling. It now has "Remove this fast log" under it (`FastingHaramDay.tsx`).
- **The calendar says "Expected" for a 30th that no announcement has fixed.** Until the next month is announced, an announced month may still end on the 29th. Core 0.15.0 adds `CalendarDay.certain` for it. The dates do not change.

## v5.212.0 - The admin panel keeps your work and works by keyboard - 2026-12-24

Seventh part of the admin panel audit of 2026-12-24 (items E1, E2, E5, E9).

### Added

- **"Forgot password?" on the admin sign-in page** (E1). It emails a link to an active admin and answers every address the same, in the same time, so it never tells who is an admin. 5 tries an hour per network, 3 per address, and each request for a real admin is in the audit log with whether the email went out.
- **A session that ends no longer costs what you were writing** (E2). The page stays open, out of sight, while the same admin signs in again. Another admin, or "Close my page and sign out", drops it. 10 minutes before the 12 hours end the panel says so, and the password starts them again.
- **Drafts are kept while you look at another page** (E2): feedback and mailbox replies, composed emails, a person's email, the banner and the update email. In memory only, never in browser storage, and gone at sign-out or reload.

### Changed

- **One dialog for the whole panel** (E5, `AdminDialog`): focus moves into it, Tab stays inside, Escape closes it, focus goes back. Every browser prompt and "click again" button now asks through it (`askAdmin()`), and names what is about to happen.
- A donation is deleted with a button that says Delete, not a cross.

### Fixed

- The Tools menu closes on Escape and when Tab leaves it.
- A person in the users list opens by keyboard, and in a new tab (E9): the email is a real link.

### Tests

- `e2e/admin-dialogs.spec.ts`, `adminDialog.test.ts`, `adminSessionTime.test.ts`, `adminPassword.e2e.test.js`.

## v5.211.0 - Update emails can be turned off - 2026-12-24

Sixth part of the admin panel audit of 2026-12-24 (item S9, decision D1).

### Added

- **A way out of every update and re-engagement email**: a signed link at the end, and the headers that give mail apps their own Unsubscribe button (`List-Unsubscribe`, one-click per RFC 8058). The link opens `/unsubscribe`, which asks first, because mail scanners open every link. It needs no sign-in, never expires, and can only turn these emails off or on for one account.
- **Settings, Emails**: a switch for update emails (`emailUpdates` on the user the app gets; `User.emailOptOutAt` in the database).
- **Nobody who opted out is emailed**: group sends leave them out and show how many, a typed address that opted out is skipped, and each person is checked again right before sending, so a send finished days later respects a change made in between. A re-engagement email to them is refused.
- A Bayan guide: Emails from Bustandeen. `/privacy` names the switch and the date we keep.

### Changed

- A stopped update that is resumed also skips accounts that were blocked or deleted since. The history shows "skipped" with the reason.

Receipts, replies, welcome emails sent by hand, one-off emails from the panel, sign-up and password emails are not affected.

### Tests

- `emailUnsubscribe.e2e.test.js`, `e2e/unsubscribe.spec.ts`, `e2e/admin-emails.spec.ts`.

## v5.210.8 - The admin panel records more, and asks before it changes access - 2026-12-24

Fifth part of the admin panel audit of 2026-12-24 (items S1 to S8).

### Added

- **Sign-in history** (S4). The audit log records each time an admin enters their password: when, which browser and which system. Never the network address or the full browser text. These entries leave by themselves after 90 days. "Last login" was really the last time the panel was opened, so it is now called "Last active".
- **Opening a person's details is recorded** (S6), once per admin, person and day.
- **A reason when deleting an account** (S5), optional, kept in the audit log.

### Changed

- **A recent password is needed** (S1) to change an Ansar's area, disable a user, or start an update email. Not to continue one, or a long send would stop halfway.
- **Deactivating or reactivating an admin and changing their area ask first** (S2), naming the person and what changes.
- **An admin whose Firebase login was made again** (same email) is still let in, but it is now recorded, ends every older sign-in and is emailed to the Servant (S3).
- **Deletes keep what matters** (S5): the amount, date and description of an expense; the amount, status and date of a donation; the name of a library item; the join date of a person, never their email.
- **Every audit entry has the admin's uid** (S8): one helper (`utils/audit.ts`) replaces 46 hand-written copies.

### Fixed

- The audit log stored the full address of a donor or of the person a composed email went to (S7). It now stores the donation's id or a masked address. Older entries are unchanged.
- The app's shared confirm dialog had no name for screen readers.

### Deploy

- One new index removes old sign-ins (`AdminAuditLog.expiresAt`). Run `npm run sync-indexes --prefix backend`; until then nothing breaks, but no sign-in is removed.

### Tests

- `adminRecords.e2e.test.js`, `deviceName.unit.test.js`, `e2e/admin-records.spec.ts`.

## v5.210.7 - The admin panel shows and saves correct data - 2026-12-24

Fourth part of the admin panel audit of 2026-12-24 (items B9, B15, B17 to B21, B23 to B26, Q7).

### Fixed

- **Reference checks could name the wrong person on the public page** (B9). There is no default name any more: "Checked by" is required and starts with the admin's own name, and "Confirmed by a scholar" asks for that scholar's name. Changing a note keeps the original name and date. Admins also see which account last saved each check; visitors do not. Existing checks are unchanged.
- **Feedback beyond the newest 50 could not be reached** (B15). The inbox and the Compose picker have pages, and open messages start with the longest waiting. A page that becomes empty steps back by itself.
- **Zikr requests:** "Add to library & notify" did nothing when a required field was empty; every missing field now says so (B18). Approving or reopening refreshes "Manage library" (B17), and Edit starts from the current text, not an old copy (B24).
- **The user list** stayed out of date after disabling, enabling, deleting or emailing someone (B19).
- **Banners:** a failed publish could leave the site with no banner; the new one is now saved before the old one is switched off (B20). A banner can have an end, which must be in the future (B21).
- **Refused actions keep their reason:** one shared handler (`utils/httpError.ts`) replaces ten copies with different lists of statuses, so a refusal is no longer reported as a crash (B23).
- **Labels:** the fields of a new email have names, and the menu says "Compose email" (B25).

### Removed

- The retired `aiEnabled` from the admin user list and detail (B26).

### Tests

- `adminCorrectData.e2e.test.js`, `e2e/admin-data.spec.ts`, `zikrEntry.test.ts`, and a check that payments and costs on the first and last day count in their quarter (Q7).

## v5.210.6 - Home says when a suggested Friday should not be fasted alone - 2026-12-24

### Fixed

- Home's "Next sunnah fast" could suggest a Friday in the first days of Dhul Ḥijjah without the note the Fasting page gives. It now shows the same note, unless today's fast is the Thursday before it. A Friday with its own virtue (ʿArafah, ʿĀshūrāʾ, the white days) needs none, as on the Fasting page. The native app says the same.

## v5.210.4 - The calendar says "expected" until a month is announced - 2026-12-24

### Fixed

- The Islamic calendar's arch said "Announced in Bangladesh" for every month once the country had any announcement, also for a later month that only follows it. It now says "Expected in Bangladesh" until that month itself is announced, like the month's status and the sentence under a day already did. The dates do not change. The native app says the same (task P7-12).

## v5.210.3 - The calendar's rules move to the shared rules - 2026-12-24

### Changed (code only)

- The Islamic calendar's months, the Bengali date and which events fall on a day moved from `frontend/src/utils/calendarMonth.ts`, `bengaliCalendar.ts` and `calendarEvents.ts` to `packages/core` (0.14.0), every answer unchanged. The three files keep their exports, so no import path changed. Month names, Bangla digits, the holiday lists and the national days stay on the website; core takes the lists as input. Native app task P7-11: the app shows the same dates from the same rule.

### Tests

- Every answer of v5.210.0 is recorded from before the move as golden vectors in `packages/core/fixtures/calendar.json`. The website (`calendar.recorded.test.ts`) and core both replay them; the native app will on Hermes.

## v5.210.2 - The admin panel says when something failed - 2026-12-24

Third part of the admin panel audit of 2026-12-24 (items B8, B16, Q1, Q2 and most of Q3).

### Fixed

- **A failed load looked like an empty list** on 12 of 13 admin screens. Every list and panel now says what could not be loaded and has a Retry button (`QueryState.tsx`). A refresh that fails keeps the old data and says it may be out of date.
- **A failed action said nothing**: replies, archiving, zikr decisions, library edits, banners, switching accounts off, area changes. The panel's query client (`adminQueryClient.ts`) now reports every failed action, so a new button is covered too. Actions with a message beside their form keep it. Actions that make a row disappear say that they worked.
- **Without a connection** an action waited silently and went out by itself later. It now fails at once and says so.
- **Home** showed 0 when the numbers had not loaded; it shows a dash. **System health** loads each part on its own, so one failing check no longer hides the rest.
- **Wrong statements after a failed load**: Accounts showed two-step sign-in as Off, Moon sighting said that every country uses Umm al-Qura, Update emails said 0 recipients, and Reference checks listed every reference as unchecked, where marking one would have replaced the real check.
- **Accessibility**: wide tables can be scrolled with the keyboard, and the donation filter, the cost date and the zikr category have names.

### Changed

- One pager (`AdminPager.tsx`) instead of four, and the shared input style where it was copied.

### Tests

- `e2e/admin-screens.spec.ts`: all 13 signed-in screens with data (phone width, axe, both themes), with a failing server, and every main action refused or offline; both Ansar areas.
- `adminWriteAccess.e2e.test.js`: who may use each of the 48 admin writes and which need a recent password. A new write fails the test until its rule is added.

## v5.210.1 - The admin panel says "sent" only when an email went out - 2026-12-24

Second part of the admin panel audit of 2026-12-24 (items B5, B6, B7 and B14).

### Fixed

- **Welcome, re-engagement and custom emails** were reported as sent, stamped and logged even when sending failed. A failed send now answers 502, changes nothing, and the panel says so and keeps the text. The welcome backfill stamps only people who got the email and also returns `failed`; whoever repeats it must stop when a batch sends nothing.
- **An update email that stopped halfway** (tab closed, connection lost) could not be finished. The history now shows how many are waiting and a Resume button, which asks first. The browser warns before the page is closed while sending.
- **A crash during sending** could email up to 20 people again on resuming. Progress is now saved after every 4. The send is written to the audit log before the first email, not after.
- **Compose email** kept the reply written for one person in the box when another was opened. Every message now has its own draft.
- **A long update email** passed the form's check and then failed with a server error, because the closing lines were added afterwards. The limit now counts them, the server says how much is too long, and the form shows a counter.

### Tests

- `adminEmailTruth.e2e.test.js`, with `support/stubMail.js` standing in for the mail server; `e2e/admin-emails.spec.ts` for the panel.

## v5.210.0 - My sadaqah, the new logo on the receipt, and an audit - 2026-12-24

Owner, 2026-12-24: audit the sadaqah feature, fix what is wrong, and put the current logo on the receipt. Signed-in donors may keep a history of their sadaqah, or not. The receipt stays in English.

### Added

- **My sadaqah** (`/sadaqah/history`, signed in): the donations a donor chose to keep, with status, receipt download and Remove from history. The choice is a box on the donate form, off by default, asked for each donation. `GET /api/sadaqah/mine`, `GET /mine/:id/receipt`, `DELETE /mine/:id`: only ever the caller's own. Removing sets `userId` to null and keeps the financial record. An expired sign-in never loses a donation: it is saved unlinked and the thank-you page says so. Earlier donations were never linked, so they do not appear. Not saved in the on-device cache, not reported to analytics; `/privacy` updated.
- **Bayan guide**: `sadaqah-history`.

### Removed

- "Show my name publicly" on the donate form: no page ever showed a name. The stored field stays for old records.

### Changed

- **Sadaqah cards on Home**: each says only what its source says. The Laylat al-Qadr card said it was tonight and that charity is multiplied; it now says to seek it in the odd nights (Bukhari 2017, Quran 97:3). Arafah is no longer called the best day of the year (Abu Dawud 1765 names the Day of Sacrifice).
- **Day of Arafah page**: "the best day of the year" is replaced by what Muslim 1348 says, that on no day does Allah free more servants from the Fire; the hadith is added to its references.

- **Receipt PDF**: the Bustandeen mark (`brandMark.ts`, v5.155.0) replaces the old plain crescent and star. It is drawn as vectors with its own gradients (`receiptLogo.ts`); a test fails if the app's logo and the receipt's ever differ.

### Fixed

- **Receipt PDF**: a name in Bangla or Arabic left "Given by" with nothing after it. The receipt is in English only: that line is now left out, and the donate form asks for English letters. A letter such as "ḥ" loses only its dot. A long name wraps instead of running under the VERIFIED seal.
- **Receipt QR link**: with more than one address in `FRONTEND_ORIGIN` the link was the whole list, so it could not open. It now uses the first https one. The receipt no longer says that visiting bustandeen.com confirms it: only the code does.
- **Donate form**: a refusal said only "Validation failed", in English. Each field now says what it needs, in both languages. "+880", spaces and Bangla digits in the bKash number, and spaces in the Transaction ID, are accepted. Between midnight and 6:00 in Bangladesh the date started on yesterday. If the bKash number cannot load, the page says so instead of "loading..." for ever.
- **Receipt check page**: the date follows the app's language, and is the Dhaka day printed on the receipt.
- **Public page**: quarters are listed newest first, not in publishing order.
- **Admin**: a thank-you email that failed to send looked sent; it is now an error (502). The draft was "not found" for a donor who typed capitals in their email, and greeted an anonymous donor as "there". An empty cost was saved as 0 BDT. One quarter's notes were carried into the next one published. A failed action showed nothing. Deleting the last row of the last page left an empty table. Reopening a donation whose Transaction ID was submitted again now says why it cannot.
- **Contributors count** (`/api/sadaqah/stats`): counted deleted donations, and one person twice if they typed their email in different cases. A user's own data export also misses no donation for that reason any more.

### Tests

- `receiptPdf.unit.test.js`, `sadaqahAudit.e2e.test.js`, `sadaqahHistory.e2e.test.js`, `sadaqahForm.test.ts`. No stored donation is changed.

## v5.209.2 - Signing in to the admin panel works every time - 2026-12-24

First part of the admin panel audit of 2026-12-24 (items B1 to B4 and B10 to B13).

### Fixed

- **Signing in again after a refused session** did nothing until the page was reloaded. The panel kept the old Firebase sign-in, and Firebase does not announce the same admin twice. It now signs out of Firebase too, and checks the session right after the password.
- **An outage no longer signs an admin out.** The server answered 401 for any error; when the database or Firebase cannot be reached it now answers 503 `admin_unavailable`. The panel says "Could not reach the server", or "Too many tries" for a rate limit, and offers another try without the password. "Not registered as a Bustandeen admin" is only said when that is the reason. A request whose token cannot be refreshed offline fails instead of ending the session.
- **The sign-in limit** (20 in 15 minutes per IP) counted every page load. It now counts refused checks only. Confirmed sessions and "password changed" have their own limits per admin.
- **The sign-in form, the password prompt and the password dialog** name the problem (wrong password, no connection, too many attempts, account switched off) instead of always blaming the password. What was typed is kept unless it was wrong.
- **Changing the password**: when only ending the other sign-ins fails, the dialog says the password was changed and offers to try that step again.
- **The next admin in the same tab** saw the previous admin's loaded data, and could have confirmed their waiting delete. Both are dropped the moment an admin leaves, also when another admin signs in from another tab.

### Changed

- A sign-in ended by a password reset is now reported as ended, not as an account that is not an admin.

### Tests

- `adminSessionOutage.e2e.test.js`: a failing database, Firebase's error codes, and what the limit counts. `adminSession.test.ts` and `api.adminReauth.test.ts`: each answer, trying again, late answers, and forgetting the previous admin.
- `e2e/admin-sign-in.spec.ts`: the signed-in panel in a browser for the first time, with Firebase and the API answered by `e2e/adminMock.ts`.

## v5.209.1 - An intended fast on a Rayhanah day is not counted on its own - 2026-12-23

Found while building the native app's Fasting page (P7-07). Owner, 2026-12-23: fix it on the website too.

### Fixed

- **Server** (`getSummary`): once a day has passed, an intended fast becomes completed. It no longer does on a day inside a Rayhanah episode, first and last day included. Before, such a day could take one off the make-up fasts owed, or count towards a kaffārah or a vow. The intention stays as it is.
- **Fasting page**: the same after Maghrib today (`useCountIntention`), and nothing is counted before her days have arrived. She can still mark the fast completed herself.
- Fasts already counted this way are not changed: they cannot be told apart from fasts she completed herself.

### Tests

- `rayhanahStreaks.e2e.test.js`: days before, inside, at both ends of and after an episode, a running episode, and no episode. `useCountIntention.test.ts`: before and after Maghrib, a running episode, its last day, and days not yet known.

## v5.209.0 - Hijri date adjustment up to two days - 2026-12-23

Owner, 2026-12-23 (D42): the person's own Hijri adjustment goes up to two days either way. Automatic, which follows the country's moon-sighting announcements, stays the default, and the person's own choice still wins over it.

### Changed

- **Settings and the calendar's settings drawer** offer -2, -1, Umm al-Qura, +1 and +2. Umm al-Qura has its own row, so the four shifts fit a small phone. The public Hijri converter, which shares the choice on the same device, offers the same five.
- **`PATCH /api/user/me`** accepts `hijriOffset` from -2 to 2 (was -1 to 1), and the `User` model stores it. `null` is still Automatic.
- **Core 0.13.0**: `clampOffset` keeps -2 to +2 (was -1 to +1).
- An older website tab or app build shows a stored 2 as plain Umm al-Qura until it updates. It never saves that over the choice: only a tap on the setting writes it.

### Fixed

- Restoring a backup with an adjustment of two days passed the import's own check but not the model's limit.

### Tests

- Golden vectors for -2 and +2 (`packages/core/fixtures/hijri.json`, 1 Nov 2026 to 30 Apr 2027); core: 1 Ramadan and Eid 1448 at both ends. Server: -2 and 2 saved, 3 refused, reading and other saves leave the choice alone, a backup with -2 restored. Website: -2 and 2 kept from Settings and from the server.

## v5.208.3 - "1 day" until Ramadan, not "1 days" - 2026-12-23

Found while building the native app's Fasting page (P7-05). Owner, 2026-12-23: fix it in both places.

### Fixed

- The make-up reminder on the Fasting page and on Rayhanah, and the Ramadan countdown, said "1 days" on the last day before Ramadan. The day count is now a plural key (`fasting.untilRamadan`), and the countdown has `ramadan.dayAway`.
- The two Bangla reminders now spell the month রমজান, as most of the site does.
- The backend's `domutils` is held at 4.1.2 or later (`overrides`), for six high advisories that fail CI's audit. It comes through `mailparser`, whose newest release still pulls in 3.x. The Admin mailbox never calls the affected functions, and a mail parses the same before and after.

### Tests

- `untilRamadan.test.ts`: both reminders for 1 and 2 days, in English and Bangla.

## v5.208.2 - The server refuses a fast on a ḥarām day - 2026-12-15

Native app task P7-02. Owner, 2026-12-06: "ḥarām is ḥarām", a day that is ḥarām to fast is blocked, on the server too and not only in the page. Owner, 2026-12-15: only when the person's own Hijri date makes the day ḥarām, never because of a moon-sighting forecast.

### Changed

- **`PUT /api/fasting/log` takes `hijriDay`** (optional: `{ year, month, day, certain }`), the person's own Hijri date of the fast's day as their settings give it (core `resolveHijriDay`, with `certain` from core 0.12.0). On 1 Shawwāl, 10 Dhul Ḥijjah and 11 to 13 Dhul Ḥijjah with `certain: true` the server answers 400 with `code: 'fast_day_haram'` and saves nothing, whatever the status or category. A forecast day is accepted: with Ramaḍān 1448 announced a day late in Bangladesh and no Shawwāl record yet, 10 March 2027 is a forecast 1 Shawwāl but may be the 30th fast. A request without `hijriDay` (older website tabs and app builds) is not checked, and `PUT /api/fasting/tarawih` never is. The server never computes a Hijri date: it does not know the person's offset or country. `backend/src/utils/fastingDay.ts` copies core's `haramFast` (the backend cannot import core); a test replays core's golden vectors against it.
- `validate()` copies any of the codes a client translates itself (`client_day_mismatch`, `fast_day_haram`) to the top of a 400.
- **The website sends `hijriDay`** with every logged fast, worked out at the tap so a queued fast keeps the day the person saw (`utils/fastingHijriDay.ts`), and says why when the server refuses one ("Fasting is not allowed on this day", en + bn) instead of "Could not save".
- **`/references`**: the entries for Bukhārī 1991 and Muslim 1141 say that Bustandeen declares those days ḥarām to fast and blocks logging a fast on them.

### Tests

- `fastingHaramGuard.e2e.test.js`: each ḥarām day refused when certain (every status), the forecast 10 March 2027 accepted as a Ramaḍān fast, no `hijriDay` not checked, 30 Shaʿbān, ʿArafah and 14 Dhul Ḥijjah accepted, a malformed date refused without the code, tarawih never refused. `fastingHaramDay.unit.test.js`: the server copy gives core's ḥarām id for every recorded Hijri day. `fastingHijriDay.test.ts`: the date sent in each 1448 case.

## v5.208.1 - Fasting rules move to the shared rules - 2026-12-15

### Changed (code only)

- Which fasting day a day is (ḥarām, Ramaḍān, recommended, disliked), the Ramadan window and the special-day rule moved from `frontend/src/utils/fastingRules.ts`, `ramadan.ts` and `specialDayRules.ts` to `packages/core` (0.12.0, `fasting.ts` and `specialDays.ts`), every answer unchanged. Core decides by ids; the Fasting page's titles, details and references stay in `fastingRules.ts`, and `getRamadanWindow` keeps its `?preview=live` dev flag. `specialDayRules.ts` re-exports core, so no import path changed. Native app task P7-01: the app and the coming server check read the same rule.
- New in core: the Hijri date says whether it is `certain` (the person's own offset, or a day the country's announced records fix) or a forecast (Umm al-Qura alone, or a shift carried forward). With Ramaḍān 1448 announced a day late in Bangladesh and no Shawwāl record yet, 10 March 2027 is forecast as 1 Shawwāl though it may be the 30th fast; the server will refuse a fast as ḥarām only on a certain day (owner, 2026-12-15). Nothing on the website reads it yet.

### Tests

- Every answer of v5.208.0 is recorded from before the move as golden vectors in `packages/core/fixtures/fasting.json` (the native app replays them on Hermes): the fasting day and the special days for every Hijri month and day on every weekday and with no Hijri date, and the Ramadan window every day from 15 Dec 2026 to 15 Apr 2027 with Umm al-Qura alone, a late record carried forward, Ramaḍān announced late without and with a Shawwāl record, and the user's -1; plus `certain` for 1 Feb to 15 Mar 2027. The website (`fasting.recorded.test.ts`) and core both replay them; core adds the exact 1448 cases.

## v5.208.0 - Three ways to read the Quran, notes on āyāt, recitation speed - 2026-12-15

Owner, 2026-12-15: reading āyah by āyah with a button does not suit those who want to scroll, or who read fast. The reader gets three views of the same reading. Prototype: `docs/design/quran-scroll-reading.html`.

### Added

- **Reading views** (three icons in the reader's top bar, and in Quran settings; synced, "One āyah" until another is chosen). The place in the surah, today's count, the timer, the juz and the session history are the same in each.
  - **One āyah**: the card as before. Recite, Save, Notes, Share and Tafsir are now a labelled row above Previous and Next; "Previous surah" is offered at the end.
  - **List**: one surah to scroll, an āyah per row with its pronunciation, meaning and the same five buttons. The number turns green once the āyah is counted. Next and Previous surah are at the end.
  - **Page**: Arabic only, the āyāt flow into each other and on from surah to surah, each opening with its arch. Tap an āyah for its buttons, tap again to hide them.
- **Notes on an āyah**: up to 4,000 characters each, 1,000 notes. They are in the Saved tab between Ayat and Duas, work offline, and are in the JSON backup. The time spent writing is shown apart in the session history.
- **Recitation speed** (0.5x to 1.5x, Quran settings and the player bar), for the reader and Listen.
- **A player bar in List and Page**: pause, volume, speed, stop. The page follows the recitation; scroll away and "Back to āyah N" returns to it. Auto-play goes on down the surah in List; Page recites only the āyah that was tapped.

### Changed

- **The pronunciation (transliteration) is on unless it was turned off.** Share cards still carry it only for those who turned it on.
- Share from fullscreen leaves fullscreen first: the dialog opened behind it.

### Rules

- **What counts as read while scrolling** (`utils/scrollCounter.ts`): the āyah was on screen long enough for its length and its end has passed the reading line. An āyah flung past is not counted, nothing counts while a sheet is open or the page is in the background, and each counts once per reading across all views. A khatam bookmark still moves only over āyāt in order.
- A surah is credited as finished only when none of its āyāt was left out.

### Privacy

- Notes are encrypted (AES-256-GCM, bound to the person and the āyah) before they are stored, are never written to the on-device query cache, and are removed with "All Quran data" and with the account. `/privacy` says so.

### Notes

- New collection `qurannotes` with a unique index on `userId, surah, ayah` (**to be created on production with `sync-indexes` before release**). Quran sessions gain `notesSec` and `notes`. No migration; saved data does not change.
- New: `/api/quran/notes` (GET, PUT).

## v5.207.0 - Auto-mark prayers - 2026-12-14

Owner, 2026-12-14: for people who already pray all five, marking each prayer by hand is tedious. An opt-in mode marks them, with a check-in that keeps the record honest. Prototype: `docs/design/auto-mark-prayers.html`.

### Added

- **"Auto-mark prayers"** (Salat settings, off at first, behind an "I understand" sheet). A prayer is marked Done when its time ends: Fajr at sunrise, Dhuhr at Asr, Asr at the real sunset, Maghrib at Isha, Isha at the next Fajr on its own prayer date. It starts with the next prayer and is never back-dated. Without a saved place a date is marked once it is over.
- **Extras, each off at first**: place (home, mosque, jamaat), tasbeeh and Ayatul Kursi. The last two add to the zikr counter in the person's chosen style, unless "Auto-count dhikr" is off. On Friday a brother's Dhuhr is marked as Jumu'ah at the mosque, not on a journey.
- **The check-in** every 3 (default), 5, 7 or 1 to 30 days covers the app until it is answered: all prayed, some were Kaza or Miss (a grid), or turn it off. From its date on prayers wait, neither done nor missed. Turned off while some wait, those dates are listed on the Salat page to mark, and never swept.
- Prayers marked by the app have a dashed Done and say "Marked automatically"; an open one says when it will be marked.

- **Bayan has feature guides**: a full page per feature, listed under its main guide and found by the search. The first is "Auto-mark prayers" under "Salat and kaza" (`featureGuides.ts`). Every new feature adds one.

### Rules

- The person's own mark always stands, and one they undo is not marked again.
- A mark changed to Miss takes back exactly the zikr it added (`credit` on the prayer entry); Kaza keeps it.
- Rayhanah: excused prayers are never marked. A period logged later takes the automatic marks and their zikr back; if it is removed they return. The check-in reply never says that a prayer is excused (salat answers may be kept on the device); the app joins that on screen, and discreet mode shows those as done.
- On a journey where joining is followed, Dhuhr waits for the end of Asr's time and Maghrib for the end of Isha's. Qasr and joining are never claimed.
- A mark without a place counts in no place statistic.

### Notes

- New collection `salatautomarks` with a unique index on `userId` (created on production 2026-12-14). No migration; nobody's saved data changes until they turn the mode on.
- New: `/api/salat/auto-mark` (GET, PUT) and `/api/salat/auto-mark/check-in` (POST). Salat reads take `closed` and `travel`; the native app and older clients send neither and are unaffected.

## v5.206.0 - Rayhanah: excused days stay excused, and keep a streak alive - 2026-12-14

Owner, 2026-12-14: after a period ended its excused prayers showed empty, the heat map had empty boxes, and the streak was lost for those days. One rule for the whole app, without hurting privacy or the fiqh.

### The rule

- **An excused day is neither done nor missed.** It keeps a streak alive and adds nothing to it. On the first and last day the prayers still owed decide. It holds for salat, tahajjud, Monday and Thursday fasts, Quran and hifz (the schools differ on reciting). Zikr is unchanged: it stays open to her.

### Fixed

- **Days of a finished period** showed empty on the Salat page, the week strip, the month and the heat map: the app only knew the first and last day. They now show as excused on the Salat page, and as full days on the heat map (see below) (`excusedDays` in the cycle summary; `partialDays` stays for the native app and older clients).
- **"Quick-mark kaza" offered excused days.** It never does now, and waits until the excused days are known.
- **The first day of a period**: prayers owed from before it began can be logged; they were hidden, and could later be counted as kaza.
- **The current salat streak was cut at the chosen window** ("30d"). It is now counted back to its real start, for everyone (`getRunningStreaks`).
- **Changing the end date in "Edit this cycle" excused the whole end day**, so prayers she owed were hidden: the dialog did not ask before or after which prayer it stopped. It now asks for every date that changes, and cannot be saved without the answer (`startMark` / `endMark` on `PATCH /api/cycle/logs/:id`).
- Adding, editing or deleting a period now refreshes salat, fasting, Quran and hifz at once.
- **The CSV export left out older data without saying so**: it was built from the summary, which holds 24 episodes and 60 days of notes. It now reads `GET /api/cycle/history` (everything, `no-store`), and the day of a note has its own column instead of replacing the start date.
- **Rayhanah settings** were narrow with small text and a header that scrolled away. They now open like the other settings drawers, with larger text, 44px controls and no example numbers that looked like saved ones.
- Analytics shows no "0%" when no prayer was due in the window.

### Added

- **The end and the start of a period can be logged late**: the last three days as pills ("Today, 14 Dec", "Yesterday, 13 Dec", "12 Dec") or any date, which then shows as a chosen pill of its own (`CycleDayPicker`).
- **"Rayhanah days on the prayer calendar"** (Rayhanah settings; synced, off at first). Off: an excused day on the heat map reads as 5 done, with no flower, legend or note, so the calendar can be shown or shared. On: a flower. Display only: nothing is written as prayed, the cycle's dates stay the record, and the statistics still leave those days out. The setting says when Discreet mode is what hides the flowers.
- **PDF report for a doctor** (Rayhanah Analytics, Full history). She picks how many cycles (full, last 7, last 15, or her own number) and switches each part on or off: name (off at first), age, height and weight, BMI, pregnancy, total cycles, average cycle and period, shortest and longest, regularity, next expected period, the length chart, the days of each period coloured by flow (with dots, so it reads in black and white), the history table, symptoms, mood and daily notes. The preview is the very pages of the file. English or Bangla, after the app language. Lengths the averages leave out (a cycle under 15 or over 60 days, a period over 15) are said and still listed. No prayer, school or garden data is in it.

### Privacy

- Excused dates are only in the cycle summary, which is never saved on the device, and are joined to salat data on screen. Salat responses do not carry them. What friends see is unchanged.
- **The report is made on the device** (`cycleReport.ts`, `cycleReportPages.ts`, `pdfFile.ts`: the browser draws the pages, no library and no server), and is not stored. In discreet mode the PDF and the CSV get a neutral file name.
- **Discreet mode reveals nothing outside the Rayhanah pages** (`useDiscreet.ts`). Home has no row for it (neither the days nor the heads-up before them). An excused prayer looks like a prayer that is done once its time has begun (five done at noon would be a hint too), on Home, the Salat page, the week strip, the month, the heat map and the Ramadan page. A fast is never drawn as done, because Ramadan's are made up later: that day reads as not logged. The Ramadan flowers, legends and notes, the istihada reminder, her own "on her cycle" line and the Quran player note are hidden.

### Notes

- No migration and no index change; no saved prayer, fast or reading is touched. `cycleExcusal.ts` is unchanged: days past a school's maximum wait for the scholar (issue 431).

### Tests

- `rayhanahStreaks.e2e.test.js`, `cycleHistory.e2e.test.js` (backend); `cycleReport.test.ts` and `cycle-report.spec.ts` (choose, preview, download); `salatExcusedDays.test.ts`, `useDiscreet.test.ts`, a Home test that no word or colour tells in discreet mode and two new Salat page renders (frontend).

## v5.205.0 - Honest Quran tracking: khatam, reading and listening apart - 2026-12-14

Owner, 2026-12-14: stepping back two or three āyāt and forward again filled the daily goal, the khatam and general reading shared one count, the listening timer stopped with the screen off and restarted with each surah, and a session said nothing about what was done in it.

### Changed

- **An āyah counts once per reading of its surah.** Stepping back and forward, jumping back, and "Continue" after leaving (on this device or another) stay in the same reading and add nothing until you pass the furthest place you reached. Finishing the surah, "Start over" or choosing its first āyah begins a new reading, so a surah read three times in a day counts three times (`utils/surahReading.ts`). The app now says which āyāt were read (`ayat` + `track` on `POST /api/quran/read-ayat`), and the saved place carries how far that reading had got (`reach` on `PUT /api/quran/resume`, `readerReach`). Listening follows the same rule. In the khatam an āyah counts once per khatam. Older app versions that send a bare count still work.
- **The khatam, general reading and listening have their own numbers** (`khatamAyat`, `readAyat`, `listenAyat` per day). The daily goal stays one goal for all three. The khatam page shows its own pace, and its finish estimate uses khatam reading only.
- **The khatam bookmark moves only over āyāt read in order.** Nothing behind it counts again, and an āyah read ahead waits until the gap is read.
- **Listening time comes from the recitation itself** (`utils/listenMeter.ts`), not a one-second timer, so it is right with the screen off. The player shows "Listened today" over all surahs, and it goes into the statistics.

### Added

- **Richer session history**: khatam, reading or listening, which surahs and āyāt, time spent reading and time in tafsir, and which āyah's tafsir was opened. Time on a page left open stops counting after a pause that fits the length of the āyah.
- **Quran statistics** can show all, khatam, reading or listening, and the time spent in tafsir.
- **Privacy**: Quran settings can keep only the time and the number of āyāt (the server then stores nothing else), and can clear the details of past sessions (`DELETE /api/quran/session-details`). `/privacy` says all of this.

### Fixed

- A session or āyāt that could not be saved (offline, or the page closed) were lost; they now wait in the outbox. A late, older save never shortens a session.
- **Broken words in the Bangla translations** (owner: 3:97, 3:125). All 6236 āyāt of both Bangla editions were scanned: 51 of Muhiuddin Khan's and 3 of Zohurul Hoque's had a damaged word, already in Tanzil's own file. They are mended when shown, so copies saved on a device are too (`utils/translationFixes.ts`, sources there).
- Offline, a surah that could not be loaded showed the one before it under its own name, and going on credited it as read. Nothing is shown or counted until its text is there.
- A surah heard to its end no longer offers to "Continue" from its last second.

### Notes

- Days before this version have no split between khatam, reading and listening; their totals are unchanged. No migration and no index change.

### Tests

- `quranTracking.e2e.test.js` (backend), `quranTracking.test.ts` (frontend), and Playwright cases that step back and forward in the khatam and in general reading, and read a surah again.

## v5.204.1 - Deleting an account: the emails you sent us - 2026-12-14

Owner, 2026-12-14: emails people write to us are kept after an account is deleted, and the site says so.

### Changed

- **`/delete-account` ("What stays") and Privacy ("Your control")** say that emails sent to us stay in our mailbox, with the name and address, only as long as they are needed to help or to keep a record of the request, and are deleted on request. English and Bangla. Text only: the deletion is unchanged.

### Tests

- `deleteAccountPage.test.ts`: both pages carry the same sentence in both languages.

## v5.204.0 - A public page on deleting your account - 2026-12-14

Google Play asks for a web link, open without signing in, that says how to delete an account and its data (task WEB-05). The deletion itself is unchanged: the page explains and points to the one flow in Settings.

### Added

- **`/delete-account`**, public, in English and Bangla: the three ways (Settings on the website, More > Account > Delete account in the Android app, an email to ansar@bustandeen.com for someone who cannot sign in), what is deleted, what stays and for how long, and how to delete only some data. No form. Linked from Privacy ("Your control"), in the sitemap and `llms.txt`.
- **`/settings#delete-account`** scrolls to the delete account panel. The scroll of `#nudge-history` moved to `hooks/useScrollToHash.ts`, shared by both.

### Fixed

- **Privacy and Terms named the wrong place.** Privacy said to delete the account from the Profile page and Terms said "from Settings and your Profile"; the panel is only in Settings. Both are corrected in English and Bangla, with new dates.
- **The sign-in gate keeps the `#` part of the address**, so a guest who opens `/settings#delete-account` lands on the panel after signing in (`SignInSheet.tsx`).

### Tests

- `deleteAccountPage.test.ts` and `e2e/delete-account.spec.ts` (signed out on a phone-sized screen in both languages, the return path through sign-in, the panel in view); the route walk and the axe check cover the page.

## v5.203.1 - Count kaza debt off: a past prayer stays neutral - 2026-12-07

Owner, 2026-12-07: with "Count kaza debt" off, nothing is counted for the person, so a prayer they did not mark is not shown as a Miss.

### Changed

- **Off: an unmarked prayer on a past day reads "Not logged", not as a Miss.** The Salat page painted such a prayer red, as if missed (`readsMissed` in `useSalatTrackerState.ts`), in the prayer card and in the day's summary (screen readers heard "Miss"). With the setting off it now keeps the neutral card and the "Not logged" line. On is unchanged.
- Decided with it: the Bangla strings of v5.203.0 are approved, and the rules apply from v5.203.0 on. Rows the sweep marked before it (no `auto` flag) stay as they are, a plain Miss.

### Tests

- New Salat render baseline `past-day-unlogged-counting-off-reads-neutral`: the day of `past-day-unlogged-reads-as-missed` with the setting off.

## v5.203.0 - Count kaza debt: on or off - 2026-12-06

The owner's decision of 2026-12-06 (task WEB-04): the app helps and never decides, so its automatic marks are visible and undoable, and counting the kaza debt is the person's choice.

### Added

- **"Count kaza debt" on/off** in the Kaza Debt card on the Salat page, and as a choice on the onboarding "Your prayer times" step (default on). Stored on the debt record as `SalatDebt.counting`: absent on every existing record means on, so nothing changes for existing accounts and an app that does not know the field keeps working. `PUT /api/salat/debt/counting` (`{ on }`, with the usual `today`/`openDay` query); every debt reply now carries `counting`.
- **Off:** the sweep counts nothing and moves nothing; an unlogged past prayer stays pending and shows "Not logged". The days already over are counted first, as they were while it was on, and the debt already counted stays (reset stays available). A Miss the person taps still adds one owed.
- **On again:** counting starts on that prayer date. The cursor moves to the day before (`$max`, never backwards), so the days while it was off are never counted back-dated; a rest day that stops being one while off is not counted either.
- **Automatic marks are visible:** the sweep's `missed` now carries `prayers.<id>.auto: true` and shows "Not logged, counted as owed", with a dashed Miss. Any mark of the person's own clears it; a tap on Miss confirms it as theirs instead of clearing it, Done or Kaza changes it in one tap and pays the unit back as before. Rows swept before this release have no flag and show as a plain Miss.

### Unchanged

- The sweep already counts at the end of the prayer date (`openDay`, v5.194.4), not the civil date; the server still computes no prayer times. Showing each prayer's own end time stays display-only and can come later from core.
- The compare-and-swap on the cursor is kept and now also refuses a sweep once the setting is off, so a read racing the switch counts nothing twice. Rest days never create debt in either mode.

### Changed (code only)

- The onboarding "Your prayer times" step moved to `components/onboarding/OnboardingPrayerStep.tsx` (ʿAṣr school and method unchanged, still saved on Next; the kaza choice is saved on the tap), and `useSalatDebt` with the `SalatDebt` type moved to `hooks/useSalatDebt.ts`, re-exported from `useSalatLog.ts`. `Onboarding.tsx` is off the size list; `useSalatLog.ts`'s cap is lowered to 824.

### Tests

- `kazaDebtSetting.e2e.test.js` (22): an old record is on, never marked kaza, an entry made before the sweep, off counts the days over first and then nothing, a hand Miss counts while off, reset while off, a first choice before any record (onboarding), on again never back-dated, toggling mid-day both ways, a mark made while off, three rest-day cases, concurrent sweeps and reads racing the switch, and over HTTP an old client that sends only `today`. Frontend: the Miss tap on an automatic mark, the row labels (`salatPrayerRowAuto.test.ts`), and the demo's switch. The two Salat render baselines of a past day gain the "Not logged" line.

## v5.202.3 - The Hijri date's country, the same on every device - 2026-12-05

### Fixed

- **The profile country picks the right moon-sighting records on every engine** (core 0.11.0): `autoHijriCountry` built its country-name map from `Intl.DisplayNames`, which the native app's engine (Hermes) lacks, so the app would have ignored the profile country and used the zone. The map is now a static table in core, `PROFILE_COUNTRY_CODES`, which is also the profile page's country list (`profileParts.tsx` reads `COUNTRY_CODES` from it), so every country a user can pick maps.
- **United Kingdom is GB:** Node named the reserved code `UK` "United Kingdom", so a UK profile got `UK` while a UK zone got `GB`. Moon-sighting records use ISO codes, so a UK committee's records are `GB`.
- Bosnia and Herzegovina, Palestine and Turkey from the profile list now map (Node spells them "Bosnia & Herzegovina", "Palestinian Territories" and "Türkiye", so they fell back to the zone); those three spellings map too.

### Tests

- `packages/core/fixtures/hijri.json`: the `country` answers are rerecorded with seven more names; only "United Kingdom" changed (UK → GB). Every Hijri day and moment is unchanged. Core replays the names with `Intl.DisplayNames` removed; the website checks its country list is core's table.

## v5.202.2 - The Hijri date moves to the shared rules - 2026-12-05

### Changed (code only)

- The Hijri date rule moved from `frontend/src/utils/hijriOffset.ts` and `hijriCountry.ts` to `packages/core` (0.10.0), rule unchanged: the user's own -1/0/+1 offset first, then the country's moon-sighting records (late and early month starts carried back to the nearest month that can take the day, a 30th day when the next month's record starts later), then plain Umm al-Qura. The Umm al-Qura formatter and its per-day cache moved with it, so the prerendered Ramadan calendars still build one formatter. The two website files now re-export core, so no import path changed.
- `autoHijriCountry` and `countryCodeFromName` (profile country, else the saved place's, else the phone's) moved with it. `HijriInputs` is core's; `calendarMonth.ts` re-exports it.
- New in core: `resolveHijriToday(inputs, now?)`, the Hijri date of the Islamic day (from Maghrib at the saved place) from explicit inputs, for the native app. The storage keys, the records cache, `syncHijriFromServer`, the window event and `formatHijriDate` stay in `islamicCalendar.ts`.

### Tests

- Every answer of v5.202.1 is recorded from before the move as golden vectors in `packages/core/fixtures/hijri.json` (the native app replays them on Hermes): `resolveHijriDay` for every day from 1 Nov 2026 to 30 Apr 2027 in 16 cases (no record, a record on time, late, two days late and early, a 30th day, the user's -1 and +1, records that contradict each other, a record too far from Umm al-Qura, another country's record), `autoHijriCountry` for profile names, and the Hijri date of the Islamic day every 30 minutes around 1 Ramadan 1448 in Dhaka. The website and core both replay them.

## v5.202.1 - One night for Home and the Prayer Times page - 2026-12-04

No rule changed: the night is still ʿIshāʾ to Fajr. The end of ʿIshāʾ's preferred time (the Islamic midnight), the Tahajjud window and the next Fajr now come from the saved place's real yesterday and tomorrow instead of today's times ± 24 h, from one helper in core (0.9.0, `getNight`), so Home and the Prayer Times page can no longer show two answers.

### Fixed

- **Home and Prayer Times agree on the night:** before Fajr, Home's Tahajjud start and ʿIshāʾ countdown used today's ʿIshāʾ - 24 h while the Prayer Times timeline used yesterday's real ʿIshāʾ: up to 40 s (Tahajjud) and 60 s (midnight) apart in Dhaka and London, and at the equinox up to 150 s in Reykjavik and 200 s in Tromso. Both now read `getNight`.
- **The night's end is the real next Fajr:** ʿIshāʾ's best end, Tahajjud and "next: Fajr" after ʿIshāʾ used today's Fajr + 24 h. The difference is how far Fajr or ʿIshāʾ moves in a day: up to 1 min in Dhaka (2 min at the March equinox), 3 min in London, 5 min in Reykjavik and 11 min in Tromso at the equinox. The Islamic midnight moves by half of it, the last third by up to two thirds.
- The place is passed from every caller: the Home widget and hero (`getMandatoryWidget`), Home's Today timeline, the Prayer Times page's clock card and timeline, and the Salat page (ʿIshāʾ's end and final end, the overdue check and the early/mid/late window it records).

### Tests

- The night's answers in core 0.8.0 are recorded before the change (`packages/core/tests/night.recorded.json`, 1,665 moments): Dhaka, London (default and 18° methods, both clock changes), Reykjavik and Tromso at the solstices and the March equinox. Without a place every answer is unchanged; with a place every change is the dropped shortcut's size or listed in the test, and Home and the page agree at every moment. The timeline record and the page baselines (`prayerTimeline.baselines/`, `salatTrackerRender.baselines/`) change only in ʿIshāʾ's best and final end and Tahajjud.

## v5.202.0 - Quran reader: stay on an āyah while auto-play goes on - 2026-12-04

### Added

- **Move to the next āyah** (Quran settings, under Auto-play āyāt, on by default, `bustandeen_quran_autonext`, synced across devices): off, the end of an āyah no longer opens the next one. The reader stays on it, so its meaning and tafsir can be read, and the listening run goes on: the next āyah the reader opens is recited by itself. On, nothing changes from v5.201.0. The setting is read at each āyah's end.

### Changed

- "Auto-play āyāt" describes what it does now: after play, each āyah opened is recited until pause.
- The reader's reciter setting reads "Reciter in the reader (āyah by āyah)".
- The keyboard hint ("Keys: ← → · F fullscreen") left the reader's top bar; the Quran settings drawer lists the shortcuts at its bottom (← →, F, Esc), on wider screens only, like before.

## v5.201.0 - Quran: settings in the reader, āyah auto-play, Yasser Al-Dossari everywhere, and Listen remembers where you stopped - 2026-12-04

### Added

- **Reader settings:** a gear in the reader's top bar opens the Quran settings drawer on the page. Translations and transliteration chosen there swap in place (`useReaderText` keys the editions on translations + transliteration), so a translation that follows the app language can be fixed without leaving the surah.
- **Auto-play āyāt** (Quran settings, off by default, `bustandeen_quran_autoplay`): during a listening run the end of an āyah moves the reader on and recites the next, until pause, an error or the last āyah in view. The setting is read at each āyah's end, so a change applies to the next one.
- **Reciter in the reader** (`bustandeen_ayah_reciter`, default `dossari`): the one-āyah recitation now defaults to Yasser Al-Dossari from EveryAyah (`everyayah.com/data/Yasser_Ad-Dussary_128kbps/`), with Abdul Basit, Husary, Sudais, Maher and Minshawi from EveryAyah and Alafasy from Islamic Network. The Listen reciter setting is renamed "Reciter in Listen".
- **Listen: continue or start over.** The heard position (`audio.currentTime`) is saved per surah and reciter on this device (`bustandeen_listen_pos`, 30 most recent surahs): about once a second while playing, and at once on pause, surah or reciter change, tab hidden and page leave. Returning to the surah with the same reciter offers Continue (2 s before the saved second) or Start over. A dropped connection stops playback where the buffer ran out, so the saved point is the last one heard. All seven Listen reciters' files are constant-bitrate MP3 with byte ranges (checked 2026-12-04), so the seek lands on the saved second. Finishing the surah or seeking under 5 s forgets it.
- Both new reader prefs sync across devices (`prefsSync.ts` and `userPrefs.service.ts` allowlists).

### Changed

- **Credit for EveryAyah:** bayan Credits splits recitation into its own entries, "Āyah-by-āyah recitation in the reader: EveryAyah.com" (linked) and "Whole-surah recitation in Listen: mp3quran.net and Islamic Network"; the reader's reciter setting and the Listen footer name their audio source (Listen no longer says "the Islamic Network CDN" for all of it). EveryAyah publishes no terms of use we could find, so it is credited wherever its audio is used. Privacy and sources also name EveryAyah as the source of single-āyah audio; `vercel.json` adds `https://everyayah.com` to `media-src`; the `data:quran-audio` reference covers it.

### Removed

- The reader's "You are reading as a guest" line. Guests read without a sign-in prompt; saving (a bookmark) still asks.

### Tests

- `utils/listenResume.test.ts`; `QuranSettings.tsx` split into `ReciterSettings.tsx` and `SettingsToggleCard.tsx` (cap 590), `QuranAudioPlayer.tsx` cap 506.

## v5.200.3 - The Prayer Times timeline moves to the shared rules - 2026-12-04

Code only: the page looks and behaves exactly as before. This prepares the phone app's Prayer Times screen, which will take every time from core.

### Changed (code only)

- The window-time math of the Prayer Times page's day timeline moved from `frontend/src/components/prayerTimes/timeline.ts` to `packages/core` (0.8.0) as `dayTimeline(times, place, now)`, rules unchanged: Ishrāq/Ḍuḥā (sunrise + 20 min to the Istiwāʾ window), the three forbidden windows, sunset, Awwābīn, ʿIshāʾ's best end (the Islamic midnight) and final end, the Tahajjud window (the last third of the night), and, before Fajr, yesterday's ʿIshāʾ at the place. Core returns ids, kinds and instants in time order; `buildTimeline` keeps every label, note, hadith and link, keyed by id.
- The timeline's forbidden windows now come from `getForbiddenWindows` (what Home shows), whose times were already the same: 0 minutes apart in every recorded case.

### Tests

- Every id, kind and instant of the timeline in v5.200.2 is recorded from before the move (`packages/core/tests/dayTimeline.recorded.json`): Dhaka, London, Reykjavik and Tromso on the March equinox and both solstices, every 3 hours over 36 hours, plus before Fajr, midday and after Maghrib, and once without a saved place. The website replays it through `buildTimeline` with the real zone map, core through `dayTimeline` with the recorded zones; the page's full-text baselines (`prayerTimeline.baselines/`) are unchanged.

## v5.200.2 - Privacy: the phone app asks for approximate location only - 2026-12-04

Text-only: no behaviour change. The native app (Android and iPhone) now has a saved place for prayer times, so the privacy page says how it asks for location.

### Changed

- **Privacy, stays on your device only:** the prayer-times location line adds that in the Bustandeen app for Android and iPhone, "Use my location" asks for your approximate location once, only when you tap it, and never in the background (Android coarse location only, iOS when-in-use). The rest is unchanged: times are computed on the phone, the location never goes to our servers, and only the opt-in OpenStreetMap place names send a fix rounded to about 1 km to Nominatim (`privacy.deviceOnly.body1`).
- **Privacy:** "Last updated" is 4 December 2026 (the terms page keeps its own date).

## v5.200.1 - The five days move to the shared rules - 2026-12-03

### Changed (code only)

- `frontend/src/utils/dayModel.ts` and `frontend/src/utils/trackingDay.ts` moved to `packages/core` (0.7.0), with `getIslamicDay` from `utils/islamicCalendar.ts`, rules unchanged: the prayer date, the fast date, the night, the Islamic day and the counter day, and the tracking day that zikr, Quran, adhkar and hifz send. The native app will now name every day exactly as the website does.
- `islamicCalendar.ts` imports `getIslamicDay` from `@bustandeen/core`; the rest of it moves later.

### Tests

- Every answer of v5.200.0 is recorded from before the move: 7 saved places and none, every hour over 3 days around a clock change in each hemisphere and both solstices; each of the five days, the counter day in every mode, the tracking day and its midday, each counter day's range, the stored mode, and blocked storage. The website replays it with the real zone map, core with the recorded zones only.

## v5.200.0 - Hadith references checked against the sunnah.com API, and open to everyone to check - 2026-12-02

Every hadith reference from the six books, Ḥiṣn al-Muslim and at-Targhīb (197 entries, in three requests) was looked up again through the official sunnah.com API, and its English, Arabic and graders were read beside what the app shows and what it uses the hadith for. Only our ids are kept in the repo; nothing the API returned is stored here.

### Fixed

- **Wording:** the fasting page's white-days line now uses the hadith's wording (Abū Dāwūd 2449, as the calendar); the Fajr sunnah note no longer says "never left even on a journey" (not in Muslim 725); the Mulk note after ʿIshāʾ uses the Quran page's line (Tirmidhī 2891 does not say "before sleeping"); Bukhārī 1981 (Ḍuḥā and Witr) moved from the Awwābīn row to the Ishrāq/Ḍuḥā row; the zikr counter says "100 times a day" (Bukhārī 6405).
- **Citations:** the Ramadan "gates of Paradise" line cites Muslim 1079a (its Arabic has the whole line; Bukhārī 1899's Arabic says the gates of the sky), the weak-narration explainer's alternative Bukhārī 1898, and the Ramadan sheet's 30th fast Muslim 1081a (Bukhārī 1909 completes Shaʿbān); the Ramadan analytics last-ten quote cites Bukhārī 2024 (not 2017) and the sadaqah Ramadan line Bukhārī 6 (not 1902), the hadith that have those words; the nafl list's "2 rakʿahs after wuḍūʾ" also cites Bukhārī 159, and Ṣalāt al-Ḥājah cites Tirmidhī 479 (ḍaʿīf, Darussalam) first, where the ṣalawāt wording is; travelling on Friday also cites Bukhārī 45 (the day at ʿArafah was a Friday); the forbidden-times note's "nafl is allowed between ʿAṣr and this window" cites Abū Dāwūd 1274. The twelve rawātib also cite Tirmidhī 415, which lists them (Muslim 728 does not); the Rayhanah adhkar cite Bukhārī 6682, which has the phrases in our order (6406 has them reversed; its registry entry is removed); Musafir links Muslim 684c and 706b, and the Tashrīq line Muslim 1141b, where the quoted words are.
- **Grades:** Tirmidhī 586 (Ishrāq) shows al-Albānī's ḥasan and Darussalam's ḍaʿīf, inline as the Awwābīn grade on the same timeline; Tirmidhī 3391 and 2083 show Darussalam's ṣaḥīḥ instead of an unnamed "Ḥasan"; the Ibn Mājah 1167 note names Darussalam's grade correctly.
- **Arabic on the duʿā pages** now follows the cited narration: Bukhārī 6369 (al-jubni wal-bukhli), 3282 (no ar-rajīm), 1032 (no Allāhumma), 6306 (laka bidhanbī), Abū Dāwūd 5095 (lā ḥawla) and 4023 (hādhā aṭ-ṭaʿām), with their transliteration and translations. Two Arabic notes lose words that are not in the hadith.

### Added

- `/references`: a "sunnah.com API check" mark on each reference it covered, the check in "How each reference is checked", and **Help us check the references**: every card links to a prefilled GitHub issue form (`.github/ISSUE_TEMPLATE/reference-check.yml`) and to the feedback form. Accepted checks are marked in the admin panel as "Checked at the source" with the contributor's GitHub username, if they agree. README: "Help verify references".
- `references.json` carries `apiCheck` (date, method) and `contribute` (the two forms); each reference has `apiCheck` when the check covered it.
- Bangla citations name the graders (al-Albānī → আলবানী, Darussalam → দারুসসালাম).

### Still open (marked "Desk check incomplete" with a note on /references)

- Owner's or scholar's decision: Bukhārī 6682 (the zikr library item's phrase is in Tirmidhī 3464, graded differently), 306 (in Bukhārī 228 the wuḍūʾ for every prayer is ʿUrwah's report).
- Waiting for wording from the owner: Bukhārī 1149 (Bilāl's words).
- With a scholar: Tirmidhī 686 (day of doubt grade), and the forbidden-times note (now sourced, but madhhabs differ).
- Waiting for explainer text: Tirmidhī 3585 (ʿArafah duʿā) is ḍaʿīf per Darussalam; a special day with a ḍaʿīf grade must show a weak-narration explainer (`specialDayScreen.test.ts`), so the page keeps "Ḥasan" until that text is written.
- Bukhārī 248 (ghusl steps from other narrations), Muslim 689 (travel note), Muslim 2709a link.

### Tests

- The API check lists only registry hadith, never the ones it did not cover, and every entry it changed is dated. The GitHub link fills the form's fields (ids checked against the template) and the feedback link carries the id. Bangla graders. The adhkar grade test allows a named grader and still refuses any weak grade. Timeline, salat tracker and Rayhanah baselines updated for the changed lines only.

## v5.199.7 - Prayer times move to the shared rules - 2026-12-02

### Changed (code only)

- `frontend/src/utils/prayerTimes.ts` moved to `packages/core` (0.6.0), rules unchanged: the place's prayer times with its country calibration, ʿAṣr by school, the forbidden and nafl windows, ʿIshāʾ's preferred time, the current and next prayer, and the time format. `adhan` is still the website's own copy.
- `formatTime` takes the language from the host: `frontend/src/coreHost.ts` binds it to i18next's instance (the library, not `src/i18n.ts`, so no entry takes the English strings with it).

### Tests

- Every answer of v5.199.6 is recorded from before the move: 12 places (Apia across the date line, Reykjavik and Tromsø in the midnight sun) x 6 days with the country default, every method and both ʿAṣr schools; the current and next prayer, nafl window, ʿIshāʾ phase and home widget every 20 minutes over two days for 4 places; the time format in English and Bangla, at home and abroad. The website replays it with the real zone map, core with the recorded zones only.

## v5.199.6 - The prayer method settings move to the shared rules - 2026-12-02

### Changed (code only)

- The prayer method and ʿAṣr school settings moved from `frontend/src/utils/salatPrefs.ts` to `packages/core/src/prayerSettings.ts` (core 0.5.0), rules unchanged: the saved choice, else the country's convention, the one-time migration and the "your country usually uses" offer. `salatPrefs.ts` keeps the tasbīḥ, dhikr-credit and guide switches.
- `salatPrefs.ts` no longer needs its knip exception: its unused exports were the moved defaults.

### Fixed

- The References page listed the ʿAṣr shadow rule under "Salat settings: tasbīḥ after prayer", because the file held both. It now shows under the Prayer Times settings, where the ʿAṣr school is chosen.

### Tests

- Every answer of v5.199.5 is recorded from before the move: 6 phone zones, 6 saved places, zone map loaded or not, every stored method and school (valid, invalid, none), then migrating, suggesting, accepting and dismissing, 648 combinations in all, plus blocked storage. The website replays it with the real zone map, core with the recorded zones only.

## v5.199.5 - The place clock moves to the shared rules - 2026-12-02

### Changed (code only)

- `frontend/src/utils/placeClock.ts` and `frontend/src/utils/timezone.ts` moved to `packages/core` (0.4.0): the zone and day of the saved place, the device's own day, and the offset sent with every day. The rules are unchanged. Core no longer reaches for `localStorage` or the zone map itself: the new `frontend/src/coreHost.ts` binds them, and every entry (app, admin, static pages, prerender) imports it first.
- The location privacy test scans `packages/core/src` too, so the place-reading code is still checked for network calls.

### Tests

- Every answer of v5.199.4 is recorded from before the move: 12 places (half-hour, quarter-hour and date-line zones, both hemispheres' clock changes) at 16 instants, before and after the zone map loads, and what is stored. The website replays it with the real zone map, core with the recorded zones only.

## v5.199.4 - The country defaults move to the shared rules - 2026-12-02

### Changed (code only)

- `frontend/src/utils/countryDefaults.ts` moved to `packages/core` (0.3.0), code unchanged: each country's method and Asr school, its national calibration, and time zone to country. The app and the static pages import it from `@bustandeen/core`.
- The reference scan reads `packages/core/src` too, so a source cited by a moved rule keeps its place in the reference map.

### Tests

- Every answer of v5.199.2 is recorded from before the move: 53 countries, 11 calibrations, 114 time zones, every two-letter code with every method. The official-timetable tests stay on the website, since they also test its prayer times.

## v5.199.3 - websocket-driver security update - 2026-12-02

### Security

- `websocket-driver` 0.7.5 -> 0.8.2 in the backend and frontend lockfiles (with `websocket-extensions` 0.1.4 -> 0.3.0). It comes with Firebase's Realtime Database, which the app does not use. Five advisories published 2026-12-01 (crashes, memory exhaustion): GHSA-c4gv-fww2-jp3r, GHSA-v36f-rjg3-3v46, GHSA-9g4r-f5gq-qjrr, GHSA-7487-9gcw-9w8w, GHSA-v674-7268-hvqh. 0.8.2 fixes all five; 0.8.3 was a few hours old.

## v5.199.2 - The Qibla bearing moves to the shared rules - 2026-12-02

### Changed (code only)

- `calcQiblaBearing` moved from `frontend/src/utils/qibla.ts` to `packages/core` (0.2.0), code unchanged: the first rule there. The Qibla page imports it from `@bustandeen/core`.

### Tests

- The Qibla bearing had no test. 17 places, the date line, the Kaaba's own meridian and the Kaaba itself are recorded from the code before the move, and compared with `adhan`'s own Qibla.

## v5.199.1 - A place for the rules the website and the app share - 2026-12-01

### Added

- **`packages/core` (`@bustandeen/core` 0.1.0):** the empty package the prayer-time, day and fiqh rules will move to, one file per pull request, so the website and the native app use the same code. It has its environment (`configureCore`), tests and build. No rule has moved and nothing in the site uses it yet.

### Changed (code only)

- Every build and the tests read core's source through `frontend/coreAlias.ts`. Vercel installs and builds nothing new. `adhan` stays one copy in each build.
- Core has its own lockfile: `npm run sync-deps` and `check-deps` cover it. CI lints, type-checks, tests and builds it. Core may not use the browser or React (lint, and no DOM types).

## v5.199.0 - Nudges reach you while the app is open - 2026-12-01

The web cannot be pushed to (push notifications stay an anti-feature), so the app asks, and a nudge now waits where it can always be found.

### Added

- **Polling:** `GET /api/social/nudges` is refetched every 60 s while the tab is visible (30 s stale time) and once when the tab becomes visible again (`App.tsx`, that one query only, never a blanket refetch; window-focus refetch stays off).
- **Delivery in layers:** the opening **dialog** shows once, on the first server answer of a page load, for nudges not yet announced; a nudge arriving **mid-use** is a toast with View (no blocking window); the **Home Friends card** shows "N remembered you"; in **Friends** the friend's button becomes **Remembered you** and opens a card (who, count, time, note) with **Done** and **Nudge back**.
- **notified vs seen:** new `Nudge.notifiedAt` (a dialog or toast told the person) next to `seenAt` (they opened the card and chose Done or Nudge back). `POST /api/social/nudges/notified { fromUids? }`; `GET /api/social/nudges` entries carry `fresh`. Closing the dialog only notifies, so the nudge stays on the card; `dismiss` sets both. Reading the Received tab of the history counts as seeing them (also clears a nudge from a friend with no card). No index change.

### Tests

- Backend: notified keeps a nudge waiting and fresh turns false. Frontend (jsdom): the opening dialog and its close, no repeat, a later toast once, the card button states, Done and Nudge back, Nudge back resting.

## v5.198.1 - Nudge sheet closes after a send, the friend's button waits - 2026-12-01

### Fixed

- **Nudge sheet** closes after a successful send (it stayed open showing the countdown). Opened during a wait it still shows the countdown and what is left.
- **Friend's card:** after a nudge the Nudge button rests (disabled, with an m:ss countdown) until the 5-minute wait ends, then comes back; with all of today's nudges used it shows "Nudged". The circle row is updated at once from the send answer, then refreshed from the server.

## v5.198.0 - More nudges, a sent history, delete-all moved to Settings - 2026-11-30

### Changed

- **Nudge limits:** a friend can be nudged up to **7 times a day** (5 for the five prayers, 2 extra; rolling 24 hours), at least **5 minutes apart**, 40 a day across all friends (was 1 a day per friend, 10 friends a day). `POST /api/social/nudge/:uid` answers `{ ok, nudgedAt, left, nextAt }`; a refusal is `cooldown` (with `left`, `nextAt`) or `limit`. The circle row carries `nudgeLeft` and `nudgeNextAt` (replacing `nudged`). The unique slot index is unchanged: the slot is now the 5-minute window, so no index change or migration is needed (old rows used day numbers and cannot collide). Limiter 60 an hour.
- **Nudge sheet** stays open after a send, disables Send while waiting and shows a dim countdown plus "N of 7 nudges left today".
- **Nudge history:** Received and Sent tabs. Deleting one nudge asks first. "Delete all" left the sheet for **Settings, Friends delete group** (`#nudge-history`, linked from the sheet); it clears received and sent in one go, from the person's own lists only.

### Added

- **Sent nudges:** `GET /api/social/nudges/sent`, `DELETE /api/social/nudges/sent/:id`. A sender's delete only sets `senderHiddenAt` (their limits still count it; the friend keeps their copy). Privacy text (en + bn) updated.

## v5.197.1 - Laylat al-Bara'ah on 15 Sha'ban only - 2026-11-30

### Fixed

- **Laylat al-Bara'ah** is marked on 15 Sha'ban only (time audit M26). The night is the one between 14 and 15, as the event's own text says; 14 was marked too, and there the calendar said the night begins at Maghrib on the 13th. Home still shows it from Maghrib of 14.

### Removed

- The Ibn Rajab reference of that night, from the event and the reference map: its link (IslamQA 8907) does not mention Ibn Rajab. No other text of the event is changed.

## v5.197.0 - The first day is counted from the next prayer - 2026-11-30

### Changed

- A new person's first day counts as missed only the prayers that begin after they start. Those that had begun before (the running one too) stay open: they are not added to kaza, not missed and not part of the total in the statistics, and can be marked by hand. With no place known that day, nothing of it is counted; with a place saved later that day, it is counted from then.
- Salat reads send `begun` (0 to 5, or `none`); the kaza record keeps it as `firstDay`, also in a backup. Additive: older apps and existing people are counted as before.

## v5.196.4 - A new person owes nothing from before they started - 2026-11-30

### Fixed

- Since v5.194.4, someone new with no saved place who first opened the app before noon started counting from yesterday, and five prayers of that day were added to their kaza after noon. A new record now starts today. Nothing already stored is changed.

## v5.196.3 - The edges of the day, and clear names for it - 2026-11-29

Time audit k, M6, M13 to M16, M19, M20. The last fix of the audit.

### Fixed

- **Home's prayers** have the times of their own date: Isha marked after midnight no longer saves tonight's window, and far north it stays Maghrib, with the evening adhkar, until that Isha begins.
- **The Friday hour** follows Friday at the saved place, not on the phone.
- **Screens left open** over Fajr, midnight or Maghrib follow the day: special days, Friday and Ramadan times, and the adhkar routine. The Salat page moves on when you come back to it, not while it is on view.
- **Rayhanah ended yesterday** asks for the missed fasts up to that day only.
- **Kaza list:** a manual +1 no longer takes the place of a prayer really missed that day; a prayer missed again after it was made up is listed again; "made it up" pays the oldest. The totals were right and do not change.
- **Zikr session history** shows the person's own day, like the counts.

### Changed (code only)

- One name per day: `fastDate`, `getTrackingDay` (counter day), `salatToday` (prayer date). The unclear `localTodayStr`, `civilToday` and `trackingToday` are gone.

### API

- New optional fields `start` and `end` on zikr sessions; without them the civil day, as before. Nothing stored is changed.

## v5.196.2 - Insights, Noor and fresh starts on each area's own day - 2026-11-29

Time audit j, M10, M11, M12, M21.

### Fixed

- **Insights** compare finished days only: before the next Fajr the open day counted as a full one, and today's empty zikr and Quran lowered the averages. Prayers excused by Rayhanah are not counted as missed.
- **Noor and the friends circle:** prayers, fasts and the Noor score follow the prayer date, zikr and Quran the counter day, so the score no longer falls at midnight or Maghrib. The number of prayers due uses the real times at the viewer's place (fixed hours without one).
- **Noor on the day an episode starts or ends:** the prayers she prayed count; it is never below a rest day.
- Seeing a friend's row no longer writes to that friend's longest streak.
- **Fresh start:** salat begins on its prayer date and fasting on its fast date.

### API

- New optional fields: `salatDay` and `prayersDue` (friends summary), `salatDay` and `fastDay` (fresh start). Requests without them behave as before. Nothing stored is changed.

## v5.196.1 - Offline days keep their date, marks keep their moment - 2026-11-29

Time audit h, i, M8, M9, M22.

### Fixed

- **Zikr counted offline for days:** a batch that waited over 4 days was refused and lost; it is now taken for 14 days, under its own day. Counts of several offline days no longer fall together on one day: a closed day that cannot be sent yet waits in the offline queue. A refusal is always shown.
- **The moment of a prayer:** `prayedAt` and the nafl `completedAt` are the time of the tap, also when it is synced days later, and an edit (place, tasbih, rakat) no longer moves them. Stored moments are not changed.
- **Salat Journey:** the last day of a closed phase is a finished day, so its unmarked prayers count as missed there. Kaza is not affected.
- Salat history ends on the day it is asked for. The journey and the analytics start on the sign-up date at the person's place, not in UTC.
- A date that has not happened anywhere is refused for salat, nafl, adhkar, Quran and Rayhanah (fasts may still be planned). Nothing stored is changed.

### API

- New optional fields: `prayedAt`, `completedAt`, `timezoneOffset` (salat analytics and journey), `openDay` (journey). Requests without them behave as before.

## v5.196.0 - The Hijri day is the Islamic day, and moves no prayer - 2026-11-29

Time audit a, b, M4, M5. The Hijri day is one of the three day settings (stored as `maghrib`).

### Fixed

- **Prayers:** in the Hijri day, Friday's Fajr, Dhuhr and Asr were stored under Thursday, and Friday's Dhuhr was not seen as Jumu'ah. The five prayers, kaza, Jumu'ah, Rayhanah and Musafir now use the prayer date in every setting.
- **The label:** from Maghrib the Hijri day carries the date of the daylight that follows, the same as the Hijri date. It carried the date of the sunset.
- Home offers Done and Kaza in the Hijri day too.
- Near the polar night, zikr counted after Maghrib was refused when the next noon was over 24 hours away (limit now 26 hours).

### The switch, for anyone already in this mode

- No stored row is changed. The first request of an updated app marks the prayer date of the switch (`User.prayerDatesFrom`, never sent to clients); the sweep does not count that date and the one before, and the Salat page asks the person to confirm them (30 days). Old clients are handled as before.
- The zikr streak forgives one skipped date there, once.
- New optional fields: `prayerDates=1` on salat reads (this mode only), `prayerDatesFrom` on a mode change, `confirmDates` in the kaza debt reply. No new collection or index.

## v5.195.0 - Tahajjud by night, with a Tonight card - 2026-11-29

Time audit g. Owner's sketch, shown from Isha.

### Added

- **Tonight card** on the Salat page and the Ramadan page, from Isha to Fajr, beside the still-open Isha: tahajjud for the night of the coming date. At any other time, and on a past date, it is the night of the date on screen, so a night can be marked late. It keeps the moment and the real date, and counts one night once. It says nothing about when the last third begins.
- `GET` and `PUT /api/salat/tahajjud`; kept on the `SalatLog` row of the date that follows the night. No new collection or index. Streak by night; a Rayhanah rest day neither breaks nor extends it.
- **Asking for a place:** the tahajjud card and the tarawih row ask for one where the date depends on it. Nothing is blocked; without one the phone's date is kept.

### Changed

- Tahajjud is no longer in the nafl list (an older mark still shows and stays where it is). It still counts as a voluntary prayer in Noor and in the nafl days.

## v5.194.6 - Tarawih belongs to its night - 2026-11-29

Time audit e and M2.

### Fixed

- **Tarawih no longer makes a fast.** A tap saved an intended Ramadan fast, which became a completed one the next day even for someone who did not fast. From the Salat tracker it could also replace a qada fast. A tarawih tap now marks only the night; no intention is set.
- **One night, one date:** the Salat tracker and the Ramadan page marked the same night on different dates. Both use the night's own date (`nightDate` in `utils/dayModel.ts`: the fast that follows it).
- Clearing a fast keeps the night's mark.

### Added

- `GET` and `PUT /api/fasting/tarawih`; nights are kept in `FastingProfile.tarawihNights`. Marks already on a fast's row are read as before, nothing is moved. A backup keeps the nights, and an older backup does not remove them. An older app still marks on the row, but can no longer replace another kind of fast.

Without a saved place, an evening tap still marks that date (there is no Maghrib to ask).

## v5.194.5 - Ramadan and fasting keep the fast's own date - 2026-11-29

Time audit d, f, M1 and M3.

### Fixed

- **Ramadan page, Ramadan analytics, Home countdown:** they followed the day setting, so before Fajr (and, in Maghrib mode, all day) 1 Ramadan was "not Ramadan" and a fast was saved on the day before; Maghrib mode also called Eid Ramadan. They now use the civil date at the place.
- **Fasting page and Home fasting card, after Maghrib:** today's fast took the next Hijri day's ruling (the Arafah fast showed as haram, 13 Dhul Hijjah as allowed, the 12th as Ayyam al-Bid). A fast now takes its own date's ruling and Hijri label.
- **Tarawih in the Salat tracker** was shown by Umm al-Qura on the phone's date: hidden on the first night, shown on Eid night. It follows the app's Hijri date (moon sighting, manual adjustment, Maghrib).

No stored fast is moved or changed.

## v5.194.4 - Isha after midnight is never missed early - 2026-11-29

Prayers are stored by prayer date, whatever the day setting says (time audit, claim c). Maghrib mode keeps its rows until its own fix.

### Fixed

- **Midnight mode and no saved place:** an open Isha was counted as missed, with kaza, from midnight; marking it done then showed a repaid kaza. The missed-prayer sweep and the analytics now wait for the next Fajr at the saved place. Without a place, yesterday stays open until noon on the phone.
- **Midnight mode, Home and the tracker at 00:30:** the evening's row is shown and Isha can be marked. Rayhanah and Musafir days follow the same row.
- **Dhikr after Isha:** a credit given before midnight is no longer taken from the next counter day when it is un-tapped after midnight.

### Added

- `utils/dayModel.ts` (prayer date, open prayer date, counter day) and `utils/salatDay.ts`, tested in all three modes.
- Optional `openDay` on the salat reads: the earliest day still open. A client that sends only `today` is swept as before.

### Changed

- The day setting no longer lists prayers (en + bn text).
- Tests that encoded the old rule: `todayTimeline.test.ts` (midnight mode could not mark from Home before Fajr, because prayers followed the setting), `salatDay.test.ts`, `salatAnalyticsToday.test.ts`, `salatSettingsScreen.test.ts` (salat dates had to come from `getTrackingDay`).

## v5.194.3 - Past months open again in Salat analytics - 2026-11-29

### Fixed

- **Salat analytics, past months:** choosing an earlier month was refused since v5.190.1 and said the device date was wrong, because the month's last day was sent as `today` (time audit M7). `GET /api/salat/analytics` and `/api/salat/debt/history` now take an optional `until` (the window's last day); `today` stays the real tracking day, where the missed-prayer sweep stops. The last day of a past window counts as a finished day. Additive: a client that sends no `until` gets the same answer as before.

## v5.194.2 - Nudge any friend, Ansar can mark references - 2026-11-29

### Changed

- **Friend nudge:** the "no active day this week" rule is gone. Any friend visible in your circle can be nudged, once a day (ten a day in all), however active they are; you judge when a friend needs a kind word. Hidden and blocked friends still cannot be nudged. `canNudge` is now set on every friend's row. The send request no longer needs `today` / `timezoneOffset` (older app versions may still send them; they are ignored). Privacy section on nudges (en + bn) updated to match.
- **Reference checks:** the general Ansar can now list, set and clear manual reference checks, like the Servant (`requireDomain('general')`, as for moon sighting). The sadaqah Ansar stays out. Every change is still audit-logged with who made it. A "Reference checks" link shows in the general Ansar's admin menu.

## v5.194.1 - A fuller privacy page (WEB-01) - 2026-11-28

Text-only: no behaviour change. Answers the privacy review (`C2`, items A1 to A12) with the parts that are true today.

### Added

- **Privacy:** new sections "Your worship records are sensitive" (A1 acknowledgement; the sign-up consent step is WEB-02), "Where your data lives" (Singapore, transfers outside the user's country, providers' Standard Contractual Clauses), "Your rights" (access, correct, delete, change choices, complain to a data protection authority) and "Age" (13 and over). "What we never do" adds no advertising profiles and nothing sent to or used to train AI; "How it's protected" adds the separate, logged admin sign-in; "Changes" says how users are told.
- **Privacy, who handles your data:** a "Privacy policy" link per service that publishes one (opens in a new tab, `rel="noopener noreferrer"`). Rows with no policy we could find (sunnah.com, IRD Foundation, flagcdn, and the alquran.cloud / Islamic Network / mp3quran row) have no link rather than a guessed one.

### Changed

- **Terms:** accounts are for people aged 13 and over (was "under 13 with a parent's permission"); guests and the open tools stay available to everyone; an account found to belong to someone under 13 is closed and its data deleted.

### Not claimed yet (waiting on the owner)

Data protection agreements with each provider, Atlas encryption at rest and backup retention (so no "backups within N days"), a key-rotation cadence, and the 24-hour incident-response promise. Each is one line to add once true.

## v5.194.0 - Friend nudges, quick dhikr confirmation, honest analytics - 2026-11-28

A batch from daily use.

### Added

- **Friend nudge:** a friend with no active day this week shows a **Nudge** button in the circle. The sender may add a short message (140 characters); the friend sees a dismissible dialog with who nudged, how many times, a kind predefined line and the note. One nudge per friend per day, ten a day, only to connected friends who are visible in the circle. Each nudge is its own `Nudge` record. Endpoints: `POST /api/social/nudge/:uid`, `GET /api/social/nudges`, `POST /api/social/nudges/dismiss`. Web shows the dialog only; the app will deliver it its own way.
- **Nudge history** in the Friends menu: every nudge received, delete one or all. Deleting only hides it for the recipient (the sender's one-a-day limit still counts it); unfriend, block, account deletion and the 90-day expiry remove records for real. `GET/DELETE /api/social/nudges/history`, `DELETE /api/social/nudges/history/:id`.
- **Friends menu** is three horizontal lines (was three dots).
- **How you bounce back** replaces the Isha-and-Fajr card (which read the time Done was tapped): after a day with a missed prayer, how often the next day has all five done, next to how often a full day follows a full day. Only Done/Kaza/Miss marks, finished days, rest days left out. `GET /api/salat/correlations` is now `GET /api/salat/bounce-back`.
- **Rayhanah, the day an episode starts and the day it ends:** counted by the school's rule (Hanafi or majority, from Rayhanah settings), not by the time a button was tapped. Starting and ending an episode now ask "before or after which prayer?" (in Fajr time, after sunrise before Dhuhr, in Dhuhr, Asr, Maghrib or Isha time) with one or two yes/no follow-ups; the answers are kept on the episode (`startMark`, `endMark`). The rule is `backend/src/utils/cycleExcusal.ts`: prayers whose whole time ended before she became pure are excused, the prayer she became pure in is owed when enough time was left (Hanafi: ghusl, dressing and the takbir; majority: one rakʿah) and the majority also owe Dhuhr with Asr and Maghrib with Isha; on the start day, prayers whose time ended before it began stay owed, the prayer in whose time it began is not owed (Hanafi) or owed only if one rakʿah's time had passed (majority), later prayers are excused. Excused prayers are not missed and add no kaza (the sweep and the debt release work per prayer), count as done in the day and the streaks, show as a Rayhanah flower (instead of a leaf) on the Salat page and the Home arch, and need no logging. Episodes without answers (older ones, or entered by date only) keep excusing their whole start and end day. The server returns the excused prayers per day in the cycle summary (`partialDays`). The rule is awaiting a scholar's review: GitHub issue 431 lists the sources and open points.
- **Privacy** now shows the postal address (Gazipur-1750, Dhaka, Bangladesh) and the 30-day answer promise.
- **Quick dhikr asks first:** the three Home chips open a dialog: open the counter with that number as the target, or add it to the list. The old "one tap does" setting is gone.
- **Home arch shows the time now** after its label ("Current · 03:45 PM"), on the saved place's clock, ticking on the minute.
- **Logged counts keep their time:** Zikr session history lists each Log counts entry as its own row with the time it was logged (and the day, when it counts for another day) instead of one "Manual log" row.
- **Salat "How You Prayed"** replaces "Prayer Timing": Done, Kaza and kaza debt repaid in the period. `GET /api/salat/analytics` drops `timeOfWindow` and adds `debtRepaidCount`.
- **Privacy and Terms** name the content sources (Quran Foundation / Quran.com, sunnah.com, Islamic Network, IRD Foundation, King Fahd Complex, QUL by Tarteel), what each receives (nothing about the user), and the no-redistribution rule. Both pages updated in English and Bangla. The nudge is described under "What friends can see".

### Fixed

- **Quran reading timer** started when the screen opened, before the surah loaded (up to 10 to 12 seconds). It now starts when the āyāt are on screen.
- **Quran settings across devices:** the server returned the legacy profile copy of a setting (stamped with the profile's last update, which moves on every read) instead of a newer saved choice, so translations and other choices reverted. A saved choice now always wins.
- **Translation and the language button:** the language button no longer rewrites the translation setting. Until the user chooses translations in Quran settings, the first one follows the app language; a choice is kept and synced (`bustandeen_quran_translations_manual`). The open reader swaps translations when the language changes.
- **Top surahs** no longer count surahs finished in the khatam journey (server and client), and a surah listened to the end on the Listen page now counts. Counts already recorded from khatam cannot be separated and stay.
- **Friends:** the three-dot menu sat outside the arch's curve; it is now level with the icon, inside the arch.
- The "Allāhu Akbar" card hadith was already fixed in v5.191.0.

## v5.193.1 - Reference map links highlight the citation - 2026-11-28

### Changed

- **Every place on the reference map now opens the screen with the citation highlighted.** The links use URL text fragments (`/special-day/friday#:~:text=Sunan%20Abū%20Dāwūd%201052`): the browser scrolls to the citation and marks it, as on `/friends#:~:text=…`. 393 of 402 places carry the exact text shown there (the citation, or the card title where a card names its source only, such as the Duʿā library); the rest open the screen without a highlight.
- In Bangla the link carries the Bangla form of the citation and the English one; the browser highlights the one it finds.
- The links are plain page loads, since browsers apply text fragments only on a load. A citation inside a closed panel (such as a nafl card or the prayer-time Sources) opens the screen; the highlight shows once the panel is open only if the browser finds it on load.
- The scan records the visible text per place (`places[].text` in `usage.generated.json` and `/references.json`). Tests check the encoding, the Bangla second directive, and that over 95% of places have text.

## v5.193.0 - Mark references as checked from the admin panel - 2026-11-28

### Added

- **Manual reference checks are saved from the admin panel and show at once.** In **Tools → Reference checks** (Servant only), choose "Checked at the source", "Confirmed by a scholar" or "Needs correction" next to a reference, with who checked it and a note. It saves straight to the server and the public reference map (`/references`) shows it within a minute. No file to paste, no command, no deploy.
- **Server:** `ReferenceCheck` model (one per reference id, unique index on `refId`), `GET /api/references/checks` (public, cached 60 s), and Servant-only `GET`/`PUT /api/admin/references/checks` and `DELETE /api/admin/references/checks/:refId`. Every save and clear is in the admin audit log with the values before and after, under the new "Reference checks" area. Clearing a mark asks first. Tests: `tests/referenceCheck.e2e.test.js`.
- **Native app:** `/references.json` keeps the references and where each is used; manual checks are live at `manualChecksUrl` (`/api/references/checks`).

### Security

- The reference-check service builds every query with `{ refId: { $eq: id } }` after checking the id is a string in the registry's id format, so a request value can never act as a MongoDB operator, even if the route's validation were bypassed (CodeQL `js/sql-injection` #373, #374 on PR 429). Test: the service refuses `{ $ne: null }` and malformed ids.

### Removed

- `frontend/src/data/references/manualChecks.json` and the copy-and-paste flow (it held no marks yet). `npm run refs:update` is still needed only when a reference is added to or moved in the code.

### Deploy note

- The `refId` unique index is created with `npm run sync-indexes --prefix backend -- --apply --production` (staging first). Saving works without it; the index guards against a duplicate from two saves at the same moment.

## v5.192.1 - The reference map shows where in the app - 2026-11-28

### Changed

- **`/references` now says where each reference appears in the app**, not which code files cite it. Each one lists the screens it shows on (linked), the section, and the card or item, for example "Salat tracker › Nafl prayers list › Istikharah". Calendar references link to their own day page (`/special-day/friday`).
- A citation that only appears in a code comment (it explains a rule, such as Islamic midnight) is no longer listed as a place; the page says it is the basis of a rule the app follows.
- The code file list moved to the admin checklist (Tools → Reference checks), with the places.
- `usage.generated.json` and `/references.json` now carry `places` (screen, section, item, deep link) for each reference; `files` stays in the JSON for the native app. Tests pin a few known places (`references.test.ts`).

## v5.192.0 - Naseeh retired, no more third-party AI - 2026-11-28

Owner's decision of 2026-11-28: Bustandeen no longer sends anything to a third-party AI service. Naseeh (the optional AI companion) was built entirely on Groq's hosted models, which are not Islamic models and run outside our control, so the whole feature is removed rather than hidden. The source before removal is kept as git tag `naseeh-final` and as a local zip (`archive/naseeh-backup-2026-11-28.zip`).

### Removed

- **Backend:** `/api/ai/*`, `/api/naseeh/*` and `/api/natural-log/*` (controllers, routes, services, schemas, per-user and per-IP AI rate limiters, and their tests). The three prefixes now answer `410 Gone` so a cached PWA gets a clear message. No code calls Groq any more; the API CSP never allowed it.
- **Frontend:** the `/naseeh` page (now redirects to Home), the AI cards on Home and Fasting, the quick-log sparkle button and its modal, the Naseeh and Groq-key sections of Settings, the "AI companion enabled" row in admin user details, and the matching English and Bangla strings.
- **Privacy, Terms, About:** the Naseeh sections, the Groq row in the data-flow table, and the "your own AI key" mentions. A line in "Changes" says the AI companion was removed (privacy page now dated November 2026).
- **Config:** `GROQ_API_KEY` is no longer read or documented, the `groqKey` field-encryption context and the Groq key in the key-rotation script are gone, and the data export no longer lists a saved Groq key.

### Added

- **Migration `003-retire-naseeh`** (dry run by default): unsets `groqApiKeyEnc` / `groqApiKeySetAt` on every user and sets `aiEnabled` back to false. Run `npm run migrate --prefix backend`, then `-- --apply --production` (ask first). Idempotent.

### Kept on purpose

- The `NaseehPlan` model and its collection: saved weekly plans are the user's own data, still in their export and removed with their account. Dropping the collection is a separate owner decision.
- `User.aiEnabled` stays in the schema (always false after the migration) so old clients and old backup files still validate.

### Owner actions

- Delete `GROQ_API_KEY` from Vercel (Production and Preview) and revoke it at console.groq.com. Run migration `003-retire-naseeh` so users' own saved Groq keys are removed from the database.

## v5.191.0 - Reference audit and the reference map - 2026-11-28

Every Quran, hadith, scholarly and data reference in the web app was audited, and the app now has a public reference map. Each hadith number was opened in the hadith-api dataset (the sunnah.com English text and grades) or, where it has none, on sunnah.com and in the grading literature; each Quran citation was compared with quran.com (Sahih International) and the bundled Tanzil text. 250 references in all.

### Added

- **Reference map at `/references`** (public, no sign-in): every reference with its grade (and who graded it), what the app uses it for, the screens it shows on, the desk-check result and note, and a manual-check mark. Search, filters by type and check status, English and Bangla page text (citations stay in English to match the sources). Linked in the account menu directly above Sign out, in the footer, and on About. Also in the sitemap and `llms.txt`.
- **`/references.json`**: the same map as one file, for the native app (`bustandeen-app`) to reuse instead of finding the sources again.
- **Manual checks:** `frontend/src/data/references/manualChecks.json` holds marks made by a person at the source or confirmed by a scholar (status, who, date, note). A Servant-only admin page, **Tools → Reference checks** (`/admin/references`), drafts those marks in the browser and copies the finished file; nothing is sent to the server.
- **The map stays current by test:** `src/data/references/references.test.ts` scans the code and fails on a Quran or hadith citation the registry (`registry.ts`) does not know, on a registry entry nothing uses any more, on a citing file without a screen (`pages.ts`), and when `usage.generated.json` or `public/references.json` is out of date. After adding a reference: `npm run refs:update --prefix frontend`.

### Fixed (wrong number, wrong grade, or wording that did not match the cited hadith)

- **Ṣalāt al-Istikhārah** cited Bukhārī 1162 (talking after the Fajr sunnah). It is Bukhārī 1166.
- **Ḍuḥā, four rakʿahs** cited Muslim 717 (ʿĀʾishah on Ḍuḥā after journeys). It is Muslim 719 (nafl list, prayer-times card and sources).
- **Forbidden times:** the zenith quote put "nor when it is at its peak" into Bukhārī 585, which only mentions sunrise and sunset; the zenith now cites Muslim 831 alone. The sunrise quote's wording is Bukhārī 586, not 581.
- **Āyat al-Kursī after every prayer** linked to `sunnah.com/nasai:9928`, which does not exist. It is an-Nasāʾī, al-Sunan al-Kubrā 9848 (ṣaḥīḥ; Ibn Ḥibbān, al-Albānī); the link opens Bulūgh al-Marām, which quotes it. The salat legend's "Read now" line now names it next to Abū Dāwūd 1523 (the Muʿawwidhāt).
- **Weak narrations shown without their grade now say so:** six rakʿahs after Maghrib (Ibn Mājah 1167, very weak), Ṣalāt al-Ḥājah (Ibn Mājah 1384, very weak), the last three verses of al-Ḥashr morning and evening (Tirmidhī 2922, ḍaʿīf; it said "gharīb, noted"). Ishrāq (Tirmidhī 586) now shows "ḥasan".
- **Weekly muḥāsabah:** Tirmidhī 2459 ("the wise one takes account of himself") was labelled "Ḥasan (al-Albānī)"; al-Albānī and Darussalam grade it ḍaʿīf. It was removed from the rotation (the six Quran passages stay).
- **Entering the home duʿā** (Abū Dāwūd 5096) was labelled Ṣaḥīḥ; al-Albānī grades it ḍaʿīf. The page shows that, and points to Muslim 2018 (saying Bismillāh on entering).
- **Zikr counter cards:** the "Allāhu Akbar" card quoted a hadith about lā ilāha illā-llāh; it now quotes Muslim 2695, which names Allāhu akbar. The "Lā ilāha illā-llāh" card quoted "renew your faith" (Musnad Aḥmad 8695, weak chain per Darussalam) with "Ḥasan"; it now quotes Tirmidhī 3383 (the best dhikr is lā ilāha illā-llāh, ḥasan).
- **Zikr library:** "Aʿūdhu bikalimātillāhit-tāmmāti…" said it protects "in the evening"; Muslim 2708 is about stopping at a place (the evening story is Muslim 2709). Tirmidhī 3525 and 3577 now show al-Albānī's ṣaḥīḥ.
- **Quran duʿās:** Tirmidhī 2892 (as-Sajdah and al-Mulk before sleep) now shows both grades instead of ḥasan, because the graders differ: ṣaḥīḥ per al-Albānī (al-Ṣaḥīḥah 585), ḍaʿīf per Darussalam on sunnah.com (owner's decision, 2026-11-28); the 3:8 note said the Prophet ﷺ "swore" by "O Turner of the hearts", it now says he often said it (Tirmidhī 2140); the 3:38 note said Yaḥyā was "given" while Zakariyyā prayed, it now says the angels gave the glad tidings then (3:39). English and Bangla.
- **Islamic calendar quotes now use the cited hadith's own words:** the hour on Friday (Muslim 852), the white days (Abū Dāwūd 2449), three days a month (Bukhārī 1979), dates before Eid al-Fiṭr (Bukhārī 953). The Dhul Ḥijjah quote ("no days in which righteous deeds are more beloved to Allah") is Tirmidhī 757's wording, not Bukhārī 969's; it now cites Tirmidhī 757 (calendar, fasting guide, sadaqah). Qurbānī cited Muslim 1977 (not cutting hair and nails); it now cites Muslim 1966 (the Prophet ﷺ sacrificed two rams). English and Bangla. `specialDaysContent.test.ts` fingerprints updated with the reason.
- **Small grade labels:** Abū Dāwūd 3767 (Bismillāh before eating) Ḥasan → Ṣaḥīḥ (al-Albānī); the morning adhkar card named "Ṣaḥīḥ Muslim 2723" but opened Ḥiṣn al-Muslim 77, it now names both.
- A code note cited Bukhārī 2010 for the Prophet ﷺ praying Tarāwīḥ with the people; that is Bukhārī 1129.

### Still open (marked on the map for a manual check)

- Page or item numbers that could not be checked against a printed edition: Ibn al-Mundhir, al-Ijmāʿ 52–53; al-Mustadrak 2/399 (sources give 2/399 or 2/368); Ibn al-Qayyim, Zād al-Maʿād (no page cited).
- Fiqh positions stated without a book citation: qaṣr distance, the stay that ends travel, the longest menses, nifās (Shāfiʿī 60 days), the ʿAṣr shadow; and the Mālikī / Ibn Taymiyyah view on reciting Quran during menses.

## v5.190.86 - Rayhanah: an expected period that has passed - 2026-11-28

Part 3 of the 2026-11-28 work.

### Fixed

- **Rayhanah no longer shows a past date as "expected".** The prediction is the last start plus the average cycle length, and once that day had gone by the card still said "your next period is expected around" it, with a fertile window that had also passed (seen on 2026-11-27: "expected around Nov 8").
  - Now, while no period is logged, it says "Your period was expected around {date}. Cycles vary, so log it when it starts." and hides the past fertile window.
  - The PMS countdown already stopped after the date.
  - No medical or pregnancy wording, as agreed. English and Bangla.
  - New server render `quiet-expected-period-has-passed`; the other Rayhanah renders are unchanged. Cycle Analytics already drops windows that are well past.

## v5.190.85 - Eid and Laylat al-Qadr guidance for sisters - 2026-11-28

Part 2 of the 2026-11-28 ruling work (part 1 is v5.190.84). References checked on sunnah.com.

### Changed

- **Eid al-Fiṭr and Eid al-Aḍḥā:** a sisters' item, "Attend the Eid gathering". Sisters are encouraged to attend; during your period, attend and join the takbīr and du'ā, but keep away from the prayer place (Ṣaḥīḥ al-Bukhārī 324, 971, 974). Two references added to each Eid. "Attend Eid prayer in congregation" stays for everyone.
- **Laylat al-Qadr:** "Pray Fajr in congregation, completing the night" is now shown to brothers; sisters see "Pray Fajr on time, completing the night". A guest sees both, labelled.
- English and Bangla. The words of the other eight special days are unchanged (fingerprint test).

## v5.190.84 - Jumu'ah for sisters, and Friday guidance for brothers and sisters - 2026-11-28

Owner's ruling of 2026-11-28: Jumu'ah is not obligatory for women. A sister prays Ẓuhr (4 rakʿahs) at home, or may attend Jumu'ah at the mosque with proper covering. Every reference below was checked on sunnah.com or quran.com (wording, number, grade).

### Changed

- **Salat tracker, a sister's Friday:** Friday's Dhuhr is shown as Ẓuhr, not "Jumu'ah, replaces Dhuhr, prayed at the mosque". It gets the normal Ẓuhr sunnah guidance and the "Where" picker, with a hint: "Prayed Jumu'ah with the imam at the mosque? Choose At Mosque." A travelling sister no longer sees "Ẓuhr instead of Jumu'ah". Brothers, and anyone without a saved gender, see Friday exactly as before.
- **Server:** a sister's Friday Ẓuhr keeps the place she picked; it was always saved as "mosque" (Done) or "home" (Kaza). Gender is read only for a Friday Ẓuhr marked Done or Kaza. Brothers' Friday Ẓuhr is unchanged, and so are records saved before this change (`tests/jumuahSisters.e2e.test.js`).
- **Salat analytics:** sisters no longer see a "Jumu'ah Attendance" rate.
- **The Friday page (`/special-day/friday`) now has guidance for brothers and for sisters.** Each person sees their own, and a guest sees both under "For brothers" and "For sisters". Shared items (Sūrat al-Kahf, ṣalawāt, the hour of du'ā, dhikr, grooming) stay for everyone.
  - **Brothers:** ghusl and attending Jumu'ah (existing), going early (Bukhārī 881), listening in silence (Bukhārī 934), not leaving it out of carelessness (Abū Dāwūd 1052).
  - **Sisters:** pray Ẓuhr at home; Jumu'ah is not obligatory, and the home is better (Abū Dāwūd 1067, 567). Or attend Jumu'ah if you wish: women heard the Prophet's ﷺ khutbah (Muslim 873a), and prayed with the imam it replaces Ẓuhr (Ibn al-Mundhir, al-Ijmāʿ 52-53, quoted by IslamQA 73339 and listed with the grade "Reference", as the project does for sources outside quran.com and sunnah.com). If you go, dress modestly and fully covered, without perfume (Quran 24:31, Muslim 443b).
  - Eleven references added (also Bukhārī 879, 900). The short description no longer tells everyone to attend Jumu'ah, and the significance text adds that it is not obligatory for women. English and Bangla.

### Security

- **The dev and test sign-in now accepts only a plain string user ID.** With `DEV_AUTH_BYPASS` the token is read without verification, and its `uid` went into `req.user` unchecked. A token whose `uid` was an object such as `{"$ne": null}` reached every MongoDB query as an operator ("any user"). Now `requireAuth` and `/api/auth/verify` refuse anything but a non-empty string (401), and `uid` is set last so nothing else in the token can replace it.
  - Production verifies tokens with Firebase and never allows the bypass, so it was not exposed there.
  - This is the source CodeQL traced into its `js/sql-injection` alerts, including the new #370 on this PR.
  - Test `tests/devAuthUid.e2e.test.js`: five of its cases fail on the old code.
- **CodeQL now analyses the production sign-in path only.** The unverified token reader moved to `backend/src/dev/unverifiedJwt.ts` (still exported from `config/firebaseAdmin.ts`, so the code and the test mocks are unchanged). `.github/codeql/codeql-config.yml` excludes that one folder, with the reason written in it.
  - CodeQL's trace for #370 started at the Authorization header, went through this dev reader into `req.user.uid`, and ended in the query.
  - For this rule CodeQL reports any user-controlled value in a query, so a type check cannot satisfy it while the dev reader is analysed.
  - Every other file keeps the full default suite.
- **Backend tests run in one recycled worker instead of in-band.** The CI job ran out of memory twice in a row on this PR: one in-band process collected memory across 112 test files and hit the 4 GB heap. It now uses `jest --maxWorkers=1 --workerIdleMemoryLimit=1536MB`, so files still run one at a time, but Jest restarts the worker once it grows past 1.5 GB. Locally 112 suites and 980 tests pass, peaking at about 2.5 GB.

## v5.190.83 - CodeQL triage: two real fixes - 2026-11-27

CodeQL was switched on in audit P3-4 (2026-11-25) and left 355 alerts open. All were triaged: two are real and fixed here; the rest are false positives, tests, or a design file that is not deployed (the full list and reasons are in the PR).

### Fixed

- **The landing page's FAQ structured data now escapes "<".** `frontend/scripts/prerender.mjs` built the landing FAQ JSON-LD with `.replace(/</g, '\u003c')`, which in a JavaScript string replaces "<" with "<", so it escaped nothing. A "</script>" in a FAQ answer could have ended the script block early. The text is our own, so it was never exploitable, but the escape now matches `jsonLdString` (audit P2-11), which every other page already used. Today's FAQ has no "<", so the built page is byte-for-byte the same. Test: `seo/prerenderJsonLd.test.ts`.
- **`GET /api/salat/journey` now validates `today`** like every other Salat read (`clientToday`, audit P0-3). It read the value straight from the query string, so a malformed or repeated `today` reached the history query. It was read-only and limited to the caller's own records, but it was the one Salat read without the check. Test in `auditP0.e2e.test.js`.

## v5.190.82 - A timing-safe Salat details test - 2026-11-27

Tests only, nothing changes in the app.

- `salat: the details toggle opens and closes, and shows what was marked` (from PR 416) took its snapshots while the dhikr toast (2.2 s) and the offline toast (4 s) were still on screen. On a slow CI runner the dhikr toast was caught mid-exit, which failed PR 420's first run (it passed on re-run). The test now waits until every toast is gone before its two snapshots, so `salat.details-closed-with-badges` and `salat.details-reopened` no longer hold toasts. Both toasts stay recorded by the tests that are about them (`salat.tasbeeh-on`, the offline outbox tests). The page content in the two baselines is unchanged.
- Stress-checked locally: 8 parallel runs passed 32 of 32. With 16 browsers on one preview server, some runs timed out loading the page before the first tap; none failed at the toast wait or a snapshot.

## v5.190.81 - Rayhanah data no longer kept in the on-device cache; Salat handler unit tests; demo bookmarks - 2026-11-27

Owner decisions of 2026-11-27 on the four items left open after audit P4-1.

### Privacy

- **Rayhanah (cycle) data is no longer saved in the browser's on-device query cache.** The app saves its recent answers to IndexedDB, in plain text for up to a day, so a reload paints at once. That included cycle data, which the server keeps encrypted. On a shared or borrowed device it could be read from the browser's storage. Queries under the `cycle` key are now never saved and are fetched fresh each visit (`utils/persistPolicy.ts`, tested). The cache `buster` goes from `v1` to `v2`, so copies saved before this change are thrown away at the next load. Trade-off, accepted: after a reload, Rayhanah and the Salat tracker's excused card wait for the network instead of painting at once, and offline they show only after reconnecting.
- `/privacy` ("Stays on your device only") now says what the cache keeps, how long, that sign-out wipes it, and that Rayhanah data is never in it (en + bn).
- The six CodeQL `js/clear-text-storage-of-sensitive-data` alerts about gender (#4, #5, #6, #8, #9, #11) were dismissed as "won't fix", with the reason recorded. Gender is kept only in the user's own browser, the app needs it at first paint to choose which features show, and encrypting it inside the same page would give no protection.

### Tests

- `jsdom` and `@testing-library/react` (+ `@testing-library/dom`) added as **dev dependencies only**, pinned. Nothing ships to users. `npm audit --omit=dev` still reports 0, and the dev audit shows the same 7 low/moderate findings as before.
- New `components/salat/salatHandlers.test.ts` (22 tests) runs the Salat tracker's handler hooks directly:
  - Every write opens the sign-in sheet for a guest instead of writing (13 taps, including sub-tags, qaṣr and joining, which the demo cannot reach).
  - The kaza debt clamp (0..9999), and that an unchanged count sends nothing.
  - The hard block on a prayer whose time has not come (and its jamʿ exception).
  - Un-marking takes the credited dhikr back first.
  - Un-marking one half of a joined pair un-joins the other first.
  - Qaṣr defaults on a travel day; `joinPair`, `toggleJoined` and "prayed as".
  - Checked by breaking the clamp and one guest check on purpose: both failures were caught.
- The demo now keeps Quran bookmarks for the visit and answers a toggle with the list, as the server does. The bookmark browser test now checks that the icon fills ("Remove bookmark"); before, the demo answered `{ ok: true }` and the icon never changed, so the test proved nothing. The `quran-reader.bookmarked` and `quran-reader.share-open` baselines were re-recorded for the filled icon. `utils/demoDebt.test.ts` becomes `demoWrites.test.ts` and also covers the bookmarks.

## v5.190.80 - Big pages split: close-out (audit P4-1 done) - 2026-11-27

Audit P4-1 is done. The 13 pages that were over (or near) 1,000 lines were split into small files by pure extraction, one page per PR (#400 to #417, three pages in more than one step). No behaviour, markup, copy, data, requests or routes changed. This PR only tightens the guard and tidies the proof.

### The series in numbers

| Page           | Before     | After     |
| -------------- | ---------- | --------- |
| SalatTracker   | 1,828      | 466       |
| RayhanahCycle  | 1,628      | 145       |
| Settings       | 1,499      | 127       |
| SalatAnalytics | 1,416      | 206       |
| QuranReader    | 1,360      | 100       |
| Friends        | 1,309      | 142       |
| ZikrAnalytics  | 1,167      | 367       |
| CycleAnalytics | 1,151      | 196       |
| Home           | 1,145      | 127       |
| MusafirMode    | 1,086      | 111       |
| RamadanTracker | 1,057      | 100       |
| PrayerTimes    | 1,018      | 208       |
| AdminSadaqah   | 989        | 58        |
| **Total**      | **16,653** | **2,353** |

The proof: 217 browser characterization tests (normalised DOM dumps and the exact requests each write queues), 323 browser baselines and 114 server-render or golden files, each recorded on the old page before its move and passing unchanged after it. Line checks show every moved line accounted for. Two real bugs found along the way were fixed separately (v5.190.79).

### Changed

- `fileSize.test.ts`: `CAP_SLACK` goes from 30 to 10, so a capped file that shrinks must lower its cap sooner. The comments say the split is done. The six pages and eight parts still listed are not part of P4-1 and are held at their current length.
- Five browser baselines were byte-identical to another one by design (the test's point was "back to how it was"). Those tests now compare against the original name, and the copies are deleted: `salat.debt-unchanged` (now `salat.debt-open`), `salat.back-then-forward` (now `salat.at-1540`), `musafir.home-cancelled` (now `musafir.journey`), `musafir.form-old-date-ignored` (now `musafir.form-filled`), `salat.nafl-duha-rakat.outbox` (now `salat.nafl-duha-more.outbox`). No baseline is orphaned: a logged run shows all 323 in use.

## v5.190.79 - Kaza debt: Escape keeps the saved count; the demo's debt edits work - 2026-11-27

Two bugs found while recording the Salat tracker for audit P4-1 (PR 16), fixed here.

### Fixed

- **Escape in a Kaza debt field now keeps the saved count.** It dropped the typed draft, but the blur that follows still read the typed number from the field and saved it. The field now holds the saved count again before the blur, so the blur sees no change and sends nothing (`SalatKazaDebtCard.tsx`).
- **Editing the Kaza debt in the demo no longer breaks the page.** The demo answered every debt write with `{ ok: true }`. The tracker puts the answer straight into its cache as the debt, found no counts, and showed its error card. The demo now keeps its debt for the visit and answers set, adjust and reset with the whole debt, the same shape the server sends (`utils/demoData.ts`, tested in `utils/demoDebt.test.ts`).

### Tests

- The two browser tests that pinned the bugs now check the fixed behaviour. A changed count shows 9999 (clamped) and the `salat.debt-changed` baseline shows the card instead of the error card. Escape leaves the field at the saved count, and the page matches the `salat.debt-open` baseline. The old `salat.debt-escape` baseline is removed.

## v5.190.78 - Salat Tracker, last third of the split (audit P4-1, step 16) - 2026-11-27

`pages/SalatTracker.tsx` goes from 1,113 to 476 lines (1,828 before the split began), so its entry in `fileSize.test.ts` is removed. This last step moves the page's state and its tap handlers into four hooks. Nothing changes for anyone: same markup, copy, requests and order of requests.

### What moved (verbatim, only imports, `export`, hook signatures, destructuring and returns added)

Four hooks in `components/salat/`, called by the page in this order, so React sees its state in the same sequence as before:

- `useSalatTrackerState`: the selected day (from `?date=`), the Musafir helpers, the start date, the minute tick, today's times and the adhkar window, the calendar, the log and analytics queries, Tarawih (with `toggleTarawih`), the Friday hour, the zikr store selectors, and the nafl and kaza debt state.
- `useSalatNaflDebt`: `commitDebtEdit` and the nafl toggle, type and rakʿah handlers.
- `useSalatDhikrCredit`: `creditDhikr` (Salat to Zikr), handed to the handlers explicitly.
- `useSalatPrayerHandlers`: `handleStatus`, `handleMissedReason`, `setQasr`, `joinPair`, `toggleJoined`, `handleSubTag`, plus `normaliseStatus`, `locationTagText` and `completedCount`.

The handlers stay plain functions recreated every render (no `useCallback`, no changed dependency lists). `useAuthStore()` keeps its whole-store call.

### Proof

- **Commit 1 (before any move):** 11 new browser tests on the OLD page: nafl off and on, a type chosen, its rakʿah up and down, removed (the queued request after every step); un-marking a prayer that had tasbeeh and Ayatul Kursi (the dhikr counts and the credit record before and after); un-marking one half of a joined pair (the partner is un-joined first, then the prayer); the kaza debt card opened, an unchanged count (nothing sent), a changed count, a day chip, the reset pointer; the month calendar (open, previous and next month, a day picked); the legend and the settings drawer; and as a signed-out guest, Done, Kaza, Miss, nafl and Tarawih in Ramadan open the sign-in sheet and queue nothing. Plus `salatGuestGate.test.ts`: every write in the page sits after the guest check of its handler (11 handlers, one check each). Built the way CI builds.
- **Commit 2 (the move):** these and the 34 earlier Salat browser tests and 16 server renders pass untouched; the guest and location guard tests now read the page and the four hooks.
- Every non-blank line of the old file is in the new ones, apart from 33 import lines regrouped per file.
- **Noted, not changed:** in the demo, a changed kaza debt count breaks the page into its error card, because the demo answers the write with no counts; and Escape in a debt field drops the draft, but the blur that follows still saves the typed number. Both are pinned by the tests as they are.

## v5.190.77 - Salat Tracker, second third of the split (audit P4-1, step 15) - 2026-11-27

`pages/SalatTracker.tsx` goes from 1,537 to 1113 lines (1,828 before the split began). This step takes out the prayer card itself: its row, its strip for a traveller's Friday, its two drawers and its Details toggle. Nothing changes for anyone: same markup, copy, hadith and requests. The state and the tap handlers (Done / Kaza / Miss, the sub-tags, the joining, the dhikr crediting, the nafl and kaza-debt edits) have NOT moved; they are the last third.

### What moved (verbatim, only imports, `export` and prop names added)

Four components in `components/salat/`:

- `SalatPrayerRow`: the name with its "now", "window closed", qaṣr and joined badges, the start and end times (and ʿIshāʾ's final window), "not yet" for a locked prayer, and the Done / Kaza / Miss buttons.
- `SalatFridayTravel`: the full-width strip for a traveller praying Ẓuhr on a Friday.
- `SalatPrayerDetails`: the sub-tags drawer (where it was prayed, the Jumuʿah and Kaza notes, "prayed as" 2 or 4, "joined with", the after-salat tasbeeh and Ayatul Kursi, the optional recitations with their ḍaʿīf badge) and the optional "why was it missed" drawer.
- `SalatPrayerToggle`: the Details / Less button, with a badge for what was marked.

### Proof

- **Commit 1 (before any move):** 10 new browser tests on the OLD page (the cards' own controls, compared as the requests they queue and the toasts and badges they leave): where a prayer was prayed (mosque, then jamat) with the congregation toast; tasbeeh and Ayatul Kursi on and off, with the dhikr credited and taken back (and the stored credit record after each); auto-count off (marked, nothing counted); a prayer marked on yesterday (it writes yesterday's date); the optional missed reason, chosen and cleared; the Details toggle, closed with its badges and reopened; on a journey, "prayed as" full and qaṣr; two prayers flagged as joined and un-flagged; the arrow stopping at the day tracking began; back then forward. Together with the 24 browser tests and the 16 server-rendered pages recorded for the first third. Built the way CI builds.
- **Commit 2 (the move):** every one of them passes untouched.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords, the four component tags and four lines prettier re-wrapped.
- **Noted, not changed:** on an earlier day, marking a prayer offline does not show as marked until it syncs (the request is queued with that day's date), so the "dhikr counts are only added for today" toast cannot be reached offline. This is how the page behaved before.
- The `SalatTracker.tsx` cap in `fileSize.test.ts` is lowered to 1113.

## v5.190.76 - Salat Tracker, first third of the split (audit P4-1, step 14) - 2026-11-27

`pages/SalatTracker.tsx` is the last and largest of the 13 pages (1,828 lines in one component). It is being split in three careful steps; this first one takes out the notes under each prayer card and leaves it at 1537 lines. Nothing changes for anyone: same markup, copy, hadith and references, and the same requests. The tap handlers, the Done / Kaza / Miss logic and the dhikr crediting have NOT moved yet; they move last, with the most proof.

### What moved (verbatim, only imports, `export` and prop names added)

Three components in `components/salat/`, each a plain list of the cards that follow a prayer row, in the same order:

- `SalatCardTop`: the morning/evening adhkār while its window is open, and Tarawih in Ramadan (it writes the same fasting record as the Ramadan page).
- `SalatCardJoining`: on a journey, the offer to pray a pair together (jamʿ taqdīm and taʾkhīr, with their hadith) and the Ḥanafī note with its one-tap switch to the majority view.
- `SalatCardGuidance`: the light travel sunnah, the sunnah and nafl guidance (including Jumuʿah's), the Witr reminder and the istiḥāḍa wuḍū reminder.

### Proof

- **Commit 1 (before any move):** 24 browser tests (13 times of the day for the cards, one in Bangla, no saved place, the guidance and adhkar switched off, Tarawih in Ramadan and the request it writes, a journey at Dhuhr, Asr and Maghrib with the joining offers and the requests they write, the Ḥanafī note and its switch, a journey's Isha, a Rayhanah period and the day before it), and 16 server-rendered HTML files (`salatTrackerRender.baselines/`) for what the demo cannot reach: a guest; a full day with every tag; all five done with nafl; a past day (unlogged reads as missed) and the day tracking began; a bad date in the address; a Rayhanah day; the istiḥāḍa reminder; Tarawih not yet and done; a journey with shortened and joined prayers; the Ḥanafī view; a journey on Friday; Friday's hour of response; no saved place. Recorded on the OLD page, built the way CI builds.
- **Commit 2 (the move):** all of them pass untouched, with the existing Salat baselines.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords, the three component tags and two lines prettier re-wrapped.
- The `SalatTracker.tsx` cap in `fileSize.test.ts` is lowered to 1537.

## v5.190.75 - Musafir Mode page split into parts (audit P4-1, step 13) - 2026-11-27

`pages/MusafirMode.tsx` was 1,086 lines in one component. It is now 110. The state moved into one hook and the screen into eleven small files under `components/musafir/` (largest 193 lines). Nothing changes for anyone: same markup, copy, hadith and references, and the same journey saved in the same place. `utils/musafir.ts` (the qaṣr, jamʿ and resident rules) is untouched.

### What moved (verbatim, only imports, `export`, hook plumbing and prop names added)

- `useMusafirPage.ts`: the form (start, edit, back-dating up to 60 days), ending a journey, the du'a checklist, the open cards and the numbers the screen derives (day of the journey, resident or traveller, may-be-joined, rak'ahs saved).
- `musafirShared.ts` (the prayer list, stay presets and class strings), `MusafirBits.tsx` (the cited quote and the journey road), and the cards: `MusafirHero` (the arch), `MusafirReturned` (welcome home), `MusafirForm`, `MusafirPrayers`, `MusafirRewards`, `MusafirDuas`, `MusafirRulings` (the concessions with their evidence), `MusafirSchools` (where the madhabs differ) and `MusafirHistory` (travel history).
- The page keeps the "coming home" card, the disclaimer and the two confirmation dialogs.

### Proof

- **Commit 1 (before any move):** 13 new browser tests on the OLD page, with the journey kept in storage and compared after each write: a journey in Bangla; a Ḥanafī 20-day stay (a resident, and joining not allowed); starting a journey with a chosen last prayer, stay and destination (and a date older than 60 days being ignored); cancelling the form; editing a journey from the "change" link; "I'm home" asked, cancelled and confirmed (the welcome and what it leaves in the history); removing a past journey (asked, cancelled, confirmed); every du'a marked said and another opened; a concession card opened and closed; and the link to the Salat tracker. Built the way CI builds.
- **Commit 2 (the move):** these 13, the 3 earlier Musafir baselines and the other pages that show the journey (Home, Salat, Settings) pass untouched.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords and one line prettier re-wrapped.
- `musafirScreen.test.ts` (no emoji or em dash, no hex colour, every key in both languages, one arch hero, an icon for every ruling and du'a) now reads all fifteen files, and counts the arch across the page and its parts. The `MusafirMode.tsx` cap is removed from `fileSize.test.ts`.

## v5.190.74 - Rayhanah Cycle page, second half of the split (audit P4-1, step 12) - 2026-11-27

`pages/RayhanahCycle.tsx` was 1,119 lines after the first half and is now 145 (it was 1,628 before the split began). The state moved into one hook and the rest of the screen into five components, all under `components/cycle/`. Nothing changes for anyone: same markup, copy, requests and behaviour. The Rayhanah privacy rule is untouched: nothing here imports an AI hook, and the only thing taken from the social hooks is the friends list for the opt-in "share my status with one friend" picker (`cyclePrivacy.test.ts` checks both for every file in `components/cycle/`).

### What moved (verbatim, only imports, `export`, hook plumbing and prop names added)

- `useRayhanahPage.ts` (263 lines): the queries and writes, the day navigation, the Garden of Light toggles and its one-time move of an old local checklist to the server (with its one `exhaustive-deps` suppression and reason unchanged), the "not done yet" offer, the flow, symptom and mood handlers, ending a period (the ghusl guide and the Ramadan qaḍā prompt, also for an end saved offline), adding qaḍā, the prediction and PMS countdown, the fasting makeup numbers and every dialog's open state. No hook comes after a condition; the signed-out and gender gates stay in the page, after the hook.
- `RayhanahArch` (loading, error, active period, pregnancy and quiet states), `RayhanahTodayNote` ("How are you today?" with the day navigation), `RayhanahLastEnded` (the "Ended too early?" offer), `RayhanahSharing` (the share-status switch and friend picker, the pregnancy switch and form, the privacy note) and `RayhanahDialogs` (the start dialog, the ghusl guide and the qaḍā prompt, still portaled to the body).
- The page keeps the tabs, the settings button, the gates and the composition.

### Proof

- **Commit 1 (before any move):** 13 browser tests recorded on the OLD page with a started period. The demo keeps none, so the test rewrites the demo's cycle summary in the built script before it runs (the page code is untouched, and the test fails loudly if the text it rewrites is not found). They cover: an active period in English and Bangla; past the maximum; a pregnancy and turning it off; a garden item, then a flow, a symptom and a mood (and the one request they queue); going back a day, editing it, back to the start and back to today; ending the period and the ghusl guide's steps (and the end request); a period that fell in Ramadan and its qaḍā prompt, added and dismissed; a cycle ended two days ago and reopened; the old local Garden checklist moved up and cleared; and the start dialog with a chosen date and a backdrop tap. Built the way CI builds.
- **Commit 2 (the move):** all of them pass untouched, with the 23 server-rendered baselines and the 9 browser baselines from v5.190.73, and the existing cycle baselines.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords, the page's `<RayhanahArch />` and the like, `return createPortal(` and prettier re-wrapping.
- **Noted, not changed:** adding qaḍā offline writes nothing to the outbox, so the prompt stays open until the request succeeds. This is how the page behaved before; the baselines pin it.
- `rayhanahScreen.test.ts` (no emoji or em dash, no AI import) now reads the six new files too. The `RayhanahCycle.tsx` cap is removed from `fileSize.test.ts`.

## v5.190.73 - Rayhanah Cycle page, first half of the split (audit P4-1, step 11) - 2026-11-27

`pages/RayhanahCycle.tsx` was 1,628 lines in one component. This first half takes out everything that holds no state of its own: it is now 1,119 lines, and the second half (the state and the dialogs) follows in the next release. Nothing changes for anyone: same markup, copy, du'a, references and requests. The Rayhanah privacy rule is untouched: no cycle data goes to an AI or to friends (`cyclePrivacy.test.ts` already covers every file in `components/cycle/`).

### What moved (verbatim, only imports, `export` and prop names added)

- `rayhanahShared.ts`: the constants and helpers: the eight daily phrases, the Garden of Light items, the ghusl steps (Bukhārī 248), the flow, symptom and mood options, the shared class strings, the three date helpers, the six curated du'a with their references (`EXCUSED_ADHKAR`) and `ramadanDaysIn`.
- `RayhanahBits.tsx`: the citation link (`Ref`) and the arch medallion.
- `RayhanahGarden`, `RayhanahAdhkar`, `RayhanahFastingMakeup` and `RayhanahFiqhCompanion` (the "Paused for now / Fully open to you" card and the istiḥāḍa guide). The page still decides when each one shows.
- The page keeps the hooks, the effects, the arch, "How are you today?", the sharing and pregnancy card and the three dialogs (next release).

### Proof

- **Commit 1 (before any move):** `rayhanahRender.test.ts` server-renders the unmodified page for 23 states the demo cannot reach (the demo keeps no started period): loading; an active day with notes and a half-full Garden, with no notes, and a full garden; past the maximum (majority) and (Ḥanafī nifās); pregnant with and without a week; quiet with no history, with a prediction and the fertile window, and a period possibly starting today, tomorrow and in three days; a cycle ended two days ago (the "not done yet" offer) and four days ago (none); owed fasts (three, one and none remaining, and with Ramadan 19 days away); sharing with a friend and with a friend not yet loaded; a brother (the gate); signed out. The HTML is in `rayhanahRender.baselines/`. Nine browser states were recorded on the OLD page too: a nifās start begun offline (and the request it writes), the pregnancy form and its save offline, the share picker and cancel, the settings drawer, the istiḥāḍa guide, the Analytics tab and a brother's gate. Built the way CI builds.
- **Commit 2 (the move):** all of those match byte for byte, with the existing cycle baselines.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths and `export` keywords.
- **Not covered by a test:** the one-time move of an old local Garden checklist to the server and the day-by-day navigation (effects and clicks that need a started period); both stay in the page in this release and move with the state next.
- `rayhanahScreen.test.ts` (no emoji or em dash, no AI import) now also reads the six new files. The `RayhanahCycle.tsx` cap in `fileSize.test.ts` is lowered to 1,119.

## v5.190.72 - Prayer Times page split into parts (audit P4-1, step 10) - 2026-11-27

`pages/PrayerTimes.tsx` was 1,018 lines. It is now 208. The timeline table moved to its own file and the screen into three components under `components/prayerTimes/` (largest 264 lines). Nothing changes for anyone: same times, windows, copy, requests and clock.

### What moved (verbatim, only imports, `export`, and prop names added)

- `timeline.ts`: the timeline types and `buildTimeline`, the fiqh table (the forbidden windows around sunrise, the zenith and sunset, the Ishraq/Duha, Awwabin and Tahajjud windows, and the ʿIshāʾ and night arithmetic with yesterday's ʿIshāʾ before Fajr). No instant, wording or hadith link was touched.
- `LiveClockCard` (the arch: the self-ticking clock, current and next prayer, the fast's suhoor and iftar, the active forbidden or nafl window), `PrayerTimeline` (the rows and the tap-to-open evidence) and `PrayerSources`. The open-entry and sources state stay in the page, as before.
- The page keeps the saved place, the minute tick, the calculation effect, the self-heal rename of a coordinates-only name, the toolbar, the settings sheet and the composition.

### Proof

- **Commit 1 (before any move):** `prayerTimeline.test.ts` records `buildTimeline`'s output (as ISO instants, with the translation keys and fallbacks) for five places (Dhaka, London, Makkah, Sydney, Tromsø) at seven moments (before Fajr, after Islamic midnight, late morning, afternoon, night, midsummer noon, midwinter dawn) and with no saved place: 36 files in `prayerTimeline.baselines/`. 20 browser baselines were also recorded on the OLD page: the timeline at eleven times of the day (every window), before dawn in Bangla, no saved place, a place on another time zone (London), a name that is only coordinates (renamed on the device), an open forbidden entry and an open nafl entry (and closed again), a changed calculation method (the times recompute when the sheet closes), and the Qibla link. Built the way CI builds. The only change to old code in that commit is the word `export` on `buildTimeline`.
- **Commit 2 (the move):** the 36 files match byte for byte, and the 4 existing Prayer Times baselines and the 20 new ones pass untouched.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths and `export` keywords.
- **Noted, not changed:** at Tromsø (69.6°N) in midsummer and midwinter some calculated times are invalid dates, so those entries show no time. This is how the page behaved before; the baselines pin it.
- `prayerTimesScreen.test.ts` (no emoji or em dash, one arch, no hex colour, every key in both languages) now reads the page and its four parts together. `locationStaysOnDevice.test.ts` passes: none of the new files makes a network call. The `PrayerTimes.tsx` cap is removed from `fileSize.test.ts`.

## v5.190.71 - Ramadan tracker split into parts (audit P4-1, step 9) - 2026-11-27

`pages/RamadanTracker.tsx` was 1,057 lines in one component. It is now 100 lines. The state moved into one hook and the screen into six parts under `components/ramadan/` (largest 298 lines). Nothing changes for anyone: same markup, copy, suhoor and iftar times, nights and requests.

### What moved (verbatim, only imports, `export`, hook plumbing and prop names added)

- `useRamadanPage.ts`: the queries (fasting history, cycle summary, salat, zikr, Quran), the excused-day check, suhoor and iftar from the saved place, tomorrow's end of sehri, the one-second clock and the once-a-minute night (`nightFastDate`, the R10 rule that a night belongs to the fast that follows it), the suhoor/iftar countdown (`fastClock`, with the post-Maghrib rollover to tomorrow), the worship strip numbers, and the two writes (log today's fast, toggle tarawih on its night's fast) with their sign-in checks. No hook comes after a condition.
- `ramadanShared.ts`: the three ʿashra table with its ḍaʿīf note, the four worship tiles, the two shared class strings and the three date formatters.
- `RamadanCountdown` (before the month: days away, the basis note, prepare rows, citations), `RamadanDayArch` (today's arch: the countdown pill, month progress, suhoor and iftar, the "I fasted today" and "logged by mistake" actions), `RamadanWorshipStrip`, `RamadanLastTen` (the odd nights) and `RamadanMonthGrid` (the 30 days in three ʿashra, the legend and the Rayhanah note).
- The page keeps the tabs, the early return for the countdown, the salat card, the sheet card and the ḍaʿīf explainer.

### Proof

- **Commit 1 (before any move):** `ramadanRender.test.ts` server-renders the unmodified page for what the demo cannot show (it never keeps a logged fast or a started period): today fasted with "logged by mistake", an excused day today, excused days in the past, tarawih saved on the eve of the last ten, the last ten with marks, a guest and no saved place. The HTML is in `ramadanRender.baselines/`. 12 browser states were recorded on the OLD code too: no saved place, before dawn, after Maghrib (the rollover), the eve of the last ten (English and Bangla), a day in the last ten, the sister view, the preview flag, tarawih saved offline (the request is recorded), and a worship tile opening its tracker. Built the way CI builds.
- **Commit 2 (the move):** the same files match byte for byte, and the existing Ramadan baselines (countdown and in-month, English and Bangla, fasted and salat done offline) pass untouched.
- **Not recorded in a browser:** the confirm-and-remove step of "logged by mistake" (the offline demo never shows a logged fast, so the button is unreachable); its markup is covered by the server render and its handler is a moved block.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords, the `inLastTen` condition now written around `<RamadanLastTen />`, and prettier re-wrapping. No fiqh util was touched (`utils/ramadan.ts`, `prayerTimes.ts`, `placeClock.ts` are unchanged).
- `ramadanScreen.test.ts` (no emoji, the prepare-row citation rule) now also reads the new folder, and its citation checks read `RamadanCountdown`; `signInSheet.test.ts` reads the page and its hook (the gate, `{gate.sheet}` and both save checks). The `RamadanTracker.tsx` cap is removed from `fileSize.test.ts`.

## v5.190.70 - Home page split into parts (audit P4-1, step 8) - 2026-11-27

`pages/Home.tsx` was 1,145 lines in one component. It is now 127 lines. The queries and everything derived from them moved into one hook, and the screen into eight components under `components/home/` (largest 285 lines). Nothing changes for anyone: same markup, copy, prayer window and requests.

### What moved (verbatim, only imports, `export`, hook plumbing and prop names added)

- `useHomeData.ts`: the queries (zikr, salat, fasting, Quran, cycle, profile), the minute clock, the prayer-widget calculation, the section and goals settings, the special-day layout and the pre-period countdown, with their two `useMemo` dependency suppressions and reasons unchanged. The page has no early return and no hook after a condition.
- `HomeSetupCard`, `HomeCycleBanners` (the pre-period heads-up and the Rayhanah days banner, with the discreet wording), `HomePrayerHero` (the arch: forbidden time, current prayer, nafl, free time, next prayer, the countdown, or the invitation to set a place), `HomeSpecialBlock`, `HomeMusafirGlance`, `HomeGoals` (the four goal rows and their badges) and `HomeLinks` (friends, library, footer).
- The page keeps the comfort nudge, the zone-mismatch card, the special-day strip, the quick sections and the composition.

### Proof

- **Commit 1 (before any move):** `homeRender.test.ts` server-renders the unmodified page for the states the demo cannot reach (the demo does not keep a started period): the Rayhanah days banner (normal and discreet), the "period may begin" notice for today, one and two days away (and discreet), four days away (no notice), the first-run setup card, no saved place and a brother. It records the HTML in `homeRender.baselines/` (250 KB). A one-character change to the three-day rule failed exactly the two-days cases.
- **Commit 2 (the move):** the same ten files match byte for byte.
- The 96 browser baselines of v5.190.67 pass untouched, and 18 new Home tests (18 snapshots) were recorded on the OLD code first and pass on the split: the prayer window at ten times of the day (just after sunrise and just after sunset, forbidden; Duha; ʿAṣr; the 11:37 zenith try; Maghrib; ʿIshāʾ early, close to midnight and after Islamic midnight; Tahajjud), every quick section on, a custom goals card (order, one row off, no badges), the goals card off, no saved place, Friday with the pills and the full special-day layouts, the setup card dismissed, and the Ramadan pill opening the tracker. Built the way CI builds.
- **Not recorded:** the zone-mismatch card (only for a signed-in non-demo user with the phone on another zone) and the "Travelling?" hint (needs the location permission); both are moved blocks. The 11:37 case did not land inside the zenith window, so that forbidden time is only covered through the sunrise and sunset cases.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords, `const specialBlock = ... ? (` and `{specialBlock}` (now `<HomeSpecialBlock />`) and prettier re-wrapping.
- `todayHighlights.test.ts` (Home renders the strip, the arch chips and the full block) now reads the page, the hero and the special block. The `Home.tsx` cap is removed from `fileSize.test.ts`; `.prettierignore` skips the recorded HTML.
- `locationStaysOnDevice.test.ts` (v5.190.69) passes on the new Home files: `useHomeData.ts` reads the saved place and uses no network call. This release was renumbered from v5.190.68 after that guard took v5.190.69.
- Frontend unit tests 158 files, 2681 tests; full e2e 277 passed; lint (2 existing warnings), typecheck, format, i18n and knip clean.

## v5.190.69 - A test that keeps the saved place on the device - 2026-11-27

No app change. CodeQL flags the saved prayer place (latitude and longitude) being kept in `localStorage` as "clear text storage of sensitive data" (open alerts 12 and 13 in `placeClock.ts`, and about a dozen like them elsewhere). That storage is how the app works: the place lives in the browser so prayer times are worked out on the device, and encrypting it in the same page would protect nothing. What matters is that it never leaves. `locationStaysOnDevice.test.ts` now checks that, so the build fails if it ever could.

### What it checks (15 tests)

1. **The server has no place for coordinates:** no file under `backend/src` (models, validation schemas, routes, services) names `latitude`, `longitude`, `lat`, `lng` or `lon`.
2. **Files that read the saved place do not call the network.** Any frontend file that reads `bustandeen_location` or a latitude, longitude or `lat` and also uses `api.*`, `axios`, `fetch(`, `sendBeacon`, `useQuery(`, `useMutation(` and the like must be on a short allow-list with its reason. Today only `utils/geocode.ts` is. A second check keeps the Salat tracker's write calls free of coordinates (its `location` is the prayer venue: home, mosque, jamaat).
3. **Synced settings never carry the place:** neither the browser's `SYNCED_KEYS` nor the server's `SYNCED_PREF_KEYS` names a location, coordinate, zone or mismatch key (the on/off switch for the place-name lookup is the one allowed exception).
4. **The one request that carries coordinates is narrow:** the place-name lookup goes only to `nominatim.openstreetmap.org`, rounds both coordinates to two decimals (about 1 km) before sending, runs only when the person chose OpenStreetMap, and the default is the index inside the app.
5. **Analytics and the data backup never read the saved place** (`analytics.ts`, `analyticsConsent.ts`, `useBackup.ts`, `backupExcel.ts`).

### It can fail

Five deliberate leaks were introduced one at a time and each was caught by the right check: a `latitude` field in a backend schema, a `fetch` added to `placeClock.ts`, the place added to the synced settings, the OpenStreetMap lookup sending unrounded coordinates, and analytics reading the place. Each file was restored.

### What it cannot prove

It cannot see a value derived from the place being passed into a hook or request by name. Review, the Privacy page and this test together cover that; CodeQL's dismissed alerts (to follow once this is merged) point here.

## v5.190.67 - Quran reader page split into parts (audit P4-1, step 7) - 2026-11-27

`pages/QuranReader.tsx` was 1,360 lines in one component with 17 `useState`, 9 `useEffect`, 14 `useCallback` and 10 refs. It is now 100 lines. The logic moved into six hooks and the screen into eight components under `components/quran/` (17 files, largest 241 lines). Nothing changes for readers: same markup, copy, saved places and the same requests. Reading counts, the daily goal and resume positions are untouched.

### What moved (verbatim, only imports, `export`, hook plumbing and prop names added)

- **Hooks:** `useReaderPrefs` (typography, zoom, translations), `useReaderText` (the surah text, the position, the "continue?" offer), `useReaderAudio` (recite one ayah, the word highlight, volume), `useReaderNavigation` (counting what is read, flushing batches of five and the surah completion, saving the place, Next and Previous, finishing), `useReaderFullscreen` (fullscreen, the tafsir split, the divider), `useReaderTafsir`, and `useQuranReader`, which calls them in a fixed order and derives the rest. The resume cache moved to `utils/quranReaderResume.ts`.
- **Shared refs:** `seenRef` and `suppressSaveRef` are created once in `useQuranReader` and passed to the two hooks that use them, so the effects and callbacks still share them.
- **Components:** the top bar and guest note, the info chips, the card controls, the ayah pane with Previous and Next, the split tafsir pane, the bottom controls, the tafsir section and the resume prompt. The page keeps the card shell (it owns the fullscreen ref), the share dialog and the sign-in sheet.
- **One deliberate edit to dependency lists:** the two refs and `setIdx` now arrive as parameters, so the linter could no longer see they are stable. They are, so `seenRef`, `suppressSaveRef` and `setIdx` were added to four `useCallback` dependency arrays (`markRead`, `goToIdx`, `finishAndRedirect`, `goNext`). No callback changes identity. No `eslint-disable` was added; the suppression count (29) is unchanged.

### Proof

- The 84 browser baselines of v5.190.66 pass untouched, and 12 new Quran reader tests (21 snapshots) were recorded on the OLD code first, stable over repeated runs, and pass on the split. They drive:
  - **What is written:** a surah read to its end offline credits the surah and opens the next (the queued request: `count 4, surah 112, completedSurah true`); five ayat flush as one batch (`count 5, surah 2`) and Previous steps back; the khatam journey advances the bookmark (`advanceKhatm true`).
  - **Modes:** a bundle (no goal chip) that returns to the Quran home when finished; a single surah that does the same; a duʿā with its story and evidence.
  - **The reader itself:** continue and start over from the resume prompt; zoom, volume, the jump menu and the arrow keys; bookmark and share; fullscreen with the tafsir beside the ayah, then exit; the tafsir panel.
- The share dialog offers "Share" only where the browser can share files (a Mac's Chrome can, CI's Linux Chromium cannot). Its test pins `navigator.canShare` off so the dump is the same everywhere; that one baseline was re-recorded from the old reader with the pin.
- **Not recorded:** audio playback (a headless browser cannot play the recitation, and the word timer depends on its length), and a signed-out reader (the demo is always signed in; `ReaderGuestNote` is a moved block). The reading-time chip is shown only for a signed-in non-demo user.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords, section comments that moved with their component and prettier re-wrapping.
- `signInSheet.test.ts` (the first save asks to sign in) now reads the page for the gate and the sheet and `ReaderCardControls.tsx` for the bookmark check. `quranRooms.test.ts` also checks the new files for emoji. The `QuranReader.tsx` cap is removed from `fileSize.test.ts`.
- Frontend unit tests 156 files, 2649 tests; full e2e 259 passed; lint (2 existing warnings), typecheck, format, i18n and knip clean.

## v5.190.66 - Rayhanah analytics page split into parts (audit P4-1, step 6) - 2026-11-27

`pages/CycleAnalytics.tsx` was 1,151 lines in one component. It is now 196 lines. The statistics moved into a pure function and the cards into `components/cycle/` (nine files, largest 214 lines). Nothing changes for anyone: same markup, copy, requests and the same CSV file. The numbers are still computed on the device; nothing here goes to an AI or to friends.

### What moved (verbatim, only imports, `export`, prop names and the hook plumbing added)

- `utils/cycleStats.ts`: `computeCycleStats(summary, today)`, the 156-line statistics body of the old `useMemo` (gaps, lengths, regularity, expected and fertile windows, the pre-period pattern, trend, the irregularity alert, excused days), with `shiftStr`, `daysBetween` and `SYMPTOM_LABEL`. The page hook calls it inside the same `useMemo` with the same dependencies (`[summary, today]`).
- `components/cycle/useCycleAnalyticsPage.ts` (queries, dialog state, `stats`), `cycleAnalyticsParts.ts` (the shared styles and date formatters), and the cards: `CycleAnalyticsOverview` (tiles, insight tiles, the irregularity alert), `CycleBmiCard`, `CycleAnalyticsPredictions` (expected and fertile windows, pre-period pattern), `CycleAnalyticsPatterns` (length history, body patterns, fasting makeup), `CycleHistoryCard` (history, edit, delete, "log a past period", the CSV export), `CyclePastPeriodDialog`.
- The page keeps the "for sisters only" screen, the header, the loading card and the modals. Every hook still runs before the page's one early return.

### Proof

- **Commit 1 (before any move):** `cycleAnalyticsRender.test.ts` server-renders the unmodified page from eight fixtures that reach every branch of its statistics (regular cycles with BMI and fasting makeup, irregular with the alert and a "longer" trend and a high BMI, nothing yet, one ongoing cycle with an underweight BMI, a nifas log with pregnancy, not for brothers, signed out, loading) and records the HTML in `cycleAnalyticsRender.baselines/` (156 KB). A one-line change to the trend rule failed exactly the irregular case.
- **Commit 2 (the move):** the same eight files match byte for byte.
- The 79 browser baselines of v5.190.65 pass untouched, and five new Cycle analytics tests (six snapshots, one of them the CSV file) were recorded on the OLD code first and pass on the split: editing an entry, deleting one (the confirmation), a past nifas filled in and added, the settings drawer, the CSV export. Built the way CI builds.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords, the memo wrapper (now a call to `computeCycleStats`), the removed `(() => {` wrapper around the BMI card, and prettier re-wrapping.
- `rayhanahScreen.test.ts` (no emoji or em dash, **no file imports anything that talks to an AI**) now reads the nine new files too (17 in all). `cyclePrivacy.test.ts` now covers `utils/cycle*.ts`. The `CycleAnalytics.tsx` cap is removed from `fileSize.test.ts`; `.prettierignore` skips the recorded HTML.
- Frontend unit tests 156 files, 2626 tests; full e2e 247 passed; lint (2 existing warnings), typecheck, format, i18n and knip clean.

## v5.190.65 - Salat analytics page split into parts (audit P4-1, step 5) - 2026-11-27

`pages/SalatAnalytics.tsx` was 1,416 lines in one component. It is now 206 lines, and the rest lives in `components/salat/` (eight files, largest 315 lines). Nothing changes for anyone: same markup, copy and requests. This page only reads data.

### What moved (verbatim, only imports, `export`, prop names and the `CHART_INFO` to `chartInfo` rename added)

- `useSalatAnalyticsPage.ts`: the screen's state (period, month, picker, view, info topic), the month-to-days derivation that keeps `today` on the Fajr tracking day and never past it, the "how to read this" texts, and the seven queries. The page still has no early returns and no hook after a condition.
- `SalatAnalyticsControls.tsx` (title, view toggle, period tabs, month button, and the month picker panel), `SalatAnalyticsSummary.tsx` (period note, stat tiles, breakdown strip), `SalatPerPrayerCards.tsx`.
- `SalatAnalyticsPatterns.tsx` (weekday, prayer timing with missed reasons, Isha and Fajr, mosque trend), `SalatKazaAnalytics.tsx` (kaza debt chart and kaza insights), `SalatPrayerCalendar.tsx` (with `calendarCellClass`; the week and month-label grouping moved into it), `SalatJourneyView.tsx`.
- The page keeps the header, the loading and error cards, the weekday labels and the composition.

### Proof

- The 74 baselines of v5.190.64 pass untouched, and five new Salat analytics tests (eleven snapshots) were recorded on the OLD code first and pass on the split: a 90-day range; the month picker open, then an earlier month; the five chart info dialogs (weekday, timing, kaza insights, Isha and Fajr, calendar); the journey view and its info dialog; a calendar day, which opens the tracker on that date. Built the way CI builds.
- **Not recorded:** the "All" range. Its 3,650 calendar cells animate in one after another for about fifteen seconds, so the page never settles for a snapshot; the code that builds it is the same as for 90 days, only more cells.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords, the removed `(() => {` wrappers around the month picker, `CHART_INFO` renamed to a `chartInfo` prop, and prettier re-wrapping.
- `salatAnalyticsScreen.test.ts` (no emoji or em dash, faint ink, raw colours, shared classes, the portaled info dialog) now reads the page and the eight new files. `salatAnalyticsToday.test.ts` (today comes from the Fajr tracking day, never past it) now reads them too; the `lastDay > today ? today : lastDay` guard is in the hook. The `SalatAnalytics.tsx` cap is removed from `fileSize.test.ts`.
- Frontend unit tests 155 files, 2594 tests; full e2e 242 passed; lint (2 existing warnings), typecheck, format, i18n and knip clean.

## v5.190.64 - Sadaqah admin page split into parts (audit P4-1, step 4) - 2026-11-27

`pages/AdminSadaqah.tsx` was 989 lines with six components inside it. It is now 58 lines (the page and its three tabs), and each part lives in `components/admin/sadaqah/` (largest 251 lines). Nothing changes for staff: same markup, copy and requests.

### What moved (verbatim, only imports and `export` added)

`PendingCard`, `SubmissionsTab`, `ExpensesTab`, `QuarterlyPublisher`, `DonorEmailAction` and `AnalyticsTab`, plus the small `donorLabel` helper they share. The "is this month", "current quarter" helpers moved into the one file that uses each. The admin panel is a separate bundle (`admin.html`); `npm run build` builds it too and it still builds.

### Proof (different from the other pages, because the admin panel has no demo and no signed-in session in e2e)

- **Commit 1 (before any move):** `adminSadaqahRender.test.ts` server-renders the page and the six inner components, as a servant and as an ansar, from seeded query data with a fixed clock (14 cases: each tab full, empty and loading, the pending card, the donor email button, the quarterly publisher), and records the HTML in `adminSadaqahRender.baselines/` (~68 KB). The six components were exported for that commit only. The harness was checked: a one-class change in the expenses tab failed exactly the three expenses cases.
- **Commit 2 (the move):** the same 14 files match byte for byte; the temporary exports are gone.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths and one `export` on `donorLabel`.
- `adminScreens.test.ts` (source-text checks: no emoji or em dash, faint ink, old styles, and that publish, unpublish and delete each ask first) now also reads the seven new files; the quarterly "asks first" check reads `QuarterlyPublisher.tsx`. The `AdminSadaqah.tsx` cap is removed from `fileSize.test.ts`.
- **Not exercised by a test:** the handlers (verify, reject with the editable email, the two-step reopen and delete, saving a cost, previewing and publishing a quarter, sending a donor email). They are moved verbatim, and the "asks first" source checks still pass. A rendered baseline of them would need a signed-in admin session.
- `.prettierignore` skips the recorded HTML. Frontend unit tests 155 files (2572 tests); lint (2 existing warnings), typecheck, format, i18n and knip clean; the full CI-style build, including the admin bundle, and the full e2e suite pass.

## v5.190.63 - Zikr analytics page split into parts (audit P4-1, step 3) - 2026-11-27

`pages/ZikrAnalytics.tsx` was 1,167 lines. It is now 367 lines, and the rest is in `components/zikr/` and `components/analytics/` (largest new file 271 lines). Nothing changes for anyone: same markup, copy, requests and the same CSV file.

### What moved (verbatim, only imports, `export`, hook plumbing and prop names added)

- `components/analytics/HeatmapCalendar.tsx` and `PerTypeTrendChart.tsx` (with `TYPE_COLORS`): the two charts that were already components inside the page.
- `components/zikr/useZikrAnalyticsPage.ts`: the screen's state, its queries (analytics, the year, time of day, sessions) and the handlers. All hooks stay in one place before the page's loading and error returns, so the queries start when the page opens, as before.
- `components/zikr/ZikrAnalyticsCards.tsx`: the breakdown, trend, per-type trend, time of day and heatmap cards. `ZikrRecordsCard.tsx` (records and the CSV export), `ZikrSessionsCard.tsx`, `ZikrGoalDialog.tsx`.
- The page keeps the header, the streak and goal cards, the stat tiles, the loading and error screens and the derived numbers ("today" blended with the local counts).

### Proof

- The 68 baselines of v5.190.62 pass untouched, and six new Zikr analytics tests (eight snapshots, one of them the CSV file contents) were recorded on the OLD code first and pass on the split: the all-time breakdown, a year range and a chart explained; the journey view; pausing the streak and the settings drawer; another day in the session history with a heatmap cell hovered; a new goal filled in and saved; the CSV export. Built the way CI builds.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths, section divider comments, the `export` keywords, `CHART_INFO` renamed to a `chartInfo` prop, the goal dialog's `setShowGoalModal(false)` calls that became `onClose`, and re-wrapped JSX.
- `zikrAnalyticsScreen.test.ts` reads source text; it now reads the page and the seven new files (same checks: no emoji or em dash, no faint ink or raw colour, shared classes, both dialogs portaled, translated records). The `ZikrAnalytics.tsx` cap is removed from `fileSize.test.ts`.
- Frontend unit tests 154 files, 2545 tests; full e2e 237 passed; lint (2 existing warnings), typecheck, format, i18n and knip clean.

## v5.190.62 - Settings page split into parts (audit P4-1, step 2) - 2026-11-27

`pages/Settings.tsx` was 1,499 lines. It is now 127 lines, and the rest lives in `components/settings/` (17 files, the largest 182 lines). Nothing changes for anyone: same markup, copy, requests and toasts.

### What moved (verbatim, only imports, `export`, hook plumbing and prop names added)

- **Data and styles:** `dangerGroups.ts` (the danger-zone list), `settingsParts.tsx` (`SectionCard`, `Toggle`, option and button styles).
- **Pickers:** `AppearancePickers.tsx` (theme, reduce motion, Home layout), `GroqKeySetting.tsx`.
- **Hooks:** `useAccountDeletion.ts` (delete account, the fresh re-authentication, the purge), `useBackupActions.ts` (JSON backup, Excel report, restore), `useDangerRows.ts` (rows, confirm step, executor).
- **Sections:** `SettingsLanguageSection`, `SettingsMusafirSection`, `SettingsDayStartSection`, `SettingsDisplaySections` (appearance, Home, accessibility), `SettingsNaseehSection`, `SettingsBackupControls`, `SavedLocationRow`, `SettingsDangerZone`, `DeleteAccountPanel`.
- State that only one section used moved into it (the day-start choice and its info dialog). The saved location stays in the page because two sections read it. No hook runs conditionally, and the delete-account, backup and danger-zone logic is the same code in the same order.

### Proof

- The 58 baselines of v5.190.61 pass untouched, and ten new Settings tests (eleven snapshots) were recorded on the OLD code first and pass on the split: theme, motion and Home layout choices; high contrast and vibration; day start at midnight; switching to Bangla; Musafir mode on; Naseeh on (the key box); clearing the saved location; a danger row confirmed and run; delete account, confirm and the re-authentication step; the cycle row for sisters. Built the way CI builds.
- Every non-blank line of the old file is accounted for in the new ones, apart from import paths and `export` keywords, re-wrapped JSX, and two intended edits: the Excel import path (`../../utils/backupExcel.js`) and one prop (`exportPending` for `exportBackupMutation.isPending`).
- `settingsScreen.test.ts` and `toastsTranslated.test.ts` read source text; they now read the files that hold the code (26 files for the screen test; the settings toasts across `useAccountDeletion.ts`, `useDangerRows.ts` and `SavedLocationRow.tsx`). The `Settings.tsx` cap in `fileSize.test.ts` is removed.
- Frontend unit tests 154 files, 2528 tests; full e2e 231 passed; lint (2 existing warnings), typecheck, format, i18n and knip clean.
- **Not reachable in the demo:** the real Firebase re-authentication (the password and Google popup steps) and the account purge itself. They are covered by the line check, `tsc`, eslint and the source-text tests.

## v5.190.61 - Friends page split into parts (audit P4-1, step 1) - 2026-11-26

`pages/Friends.tsx` was 1,309 lines with seven components inside it. It is now 140 lines, and each part lives in `components/friends/`. Nothing changes for anyone: same markup, same copy, same requests.

### What moved (verbatim, only imports, `export` and prop names added)

- `friendsParts.tsx`: `Sheet`, `SheetHeader`, `Avatar`, `Spinner` and the shared row and option styles.
- `PendingRequestsModal`, `PrivacySheet` (with its settings block), `FriendsMenu`, `ManageFriendsModal`, `CircleRow` (with `Chip` and the `Board` type).
- New thin components cut out of the page body: `FriendsInviteSheet`, `FriendsCircleSection`, `NoorHowItWorks`.
- `useFriendsPage.ts`: the page's state (dialogs open, invite link and copy, the board tab, the summary and the all-time query). `NoorHowItWorks` now holds its own open/closed state and the `useIsFemale` call, since nothing else used them.

### Proof

- The 57 page baselines from v5.190.60 pass untouched (the Friends ones: default en and bn, how Noor works, all-time board), and a 58th, the invite dialog (`/friends?invite=1`, reachable in the demo), was recorded on the OLD code first and passes on the split. Built the way CI builds.
- **Not covered by a browser test:** the Friends menu, manage-friends, privacy and pending-requests dialogs only exist for a signed-in user (`!isDemoMode`), and the e2e suite has no signed-in session. They were moved verbatim: every non-blank line of the old file is accounted for in the new ones, apart from import paths, `export` keywords, the two `setInviteOpen`/`setManageOpen` calls that became props, and re-wrapped JSX. `tsc` and eslint are clean.
- `friendsScreen.test.ts` (reads source text, so it still guards the signed-in-only dialogs): now reads the page and all ten files of `components/friends/` and its 42 checks pass (no emoji or em dash, every locale key present in en and bn, overlays portaled, one arch hero, the menu, privacy sheet and "n friends" button wiring). Two checks were re-pointed from "in this file" to "in the file that now holds it".
- `fileSize.test.ts`: the `Friends.tsx` entry is removed (under 600 lines). All new files are under 280 lines.
- Frontend unit tests 154 files, 2484 tests; full e2e 221 passed; lint (2 existing warnings), typecheck, format, i18n and knip clean.

## v5.190.60 - Safety net for splitting the big pages (audit P4-1, step 0) - 2026-11-26

Thirteen pages are over 1,000 lines and will be split into smaller parts, one page per release. Splitting must change nothing a person sees or any data a page writes, so this release adds the tests that prove it before any page is touched. The app itself is unchanged.

### What was added

- **`e2e/characterize.spec.ts` and `characterize-states.spec.ts` (57 Playwright tests):** each of the 12 pages that run in demo mode is dumped as normalized DOM text (English and Bangla, frozen clock, Asia/Dhaka), plus the states a refactor can break: dialogs and tabs, a journey under way (Musafir, Salat, Home), Friday and Ramadan, Hanafi view. Ids that React derives from the tree position, SVG path data and the app version are normalized so only real differences show.
- **Write requests:** with the network off, the Salat (Done, Kaza, Miss), Ramadan (fast, prayer) and Quran reader scripts also save the exact method, URL and body each handler queued in the outboxes, so a moved handler cannot change a request unseen.
- **Baselines in `e2e/__baselines__` (65 files, 3.5 MB).** They run in CI with the other e2e specs and must stay byte-identical across every page split. `AdminSadaqah` is not covered by them (the admin panel is its own bundle with no demo); its PR gets a render test instead.
- **Checked that it can fail:** a one-class change on Home failed its baselines, and wrapping Friends in an extra component did not.
- **`fileSize.test.ts`:** a page may not be over 600 lines unless listed, a listed page may not grow, and a cap more than 30 lines above the real length fails, so each split must lower its cap. New components and hooks stay under 450 lines (eight older files are listed at their size).
- **`cyclePrivacy.test.ts`:** no Rayhanah or cycle file may import the AI or Naseeh hooks, or anything from the social hooks except `useFriendsList` (the opt-in "share my status with one friend" picker).
- `playwright.config.ts` stores baselines without a per-OS suffix.
- **Build the way CI does before comparing:** a local `frontend/.env` that sets `VITE_GA_MEASUREMENT_ID` shows the "Visit counting" banner on every page, which CI never shows (it also makes three older e2e specs fail locally, `references` and `signup-email-first`). The baselines are recorded without it; the header of `e2e/characterize.ts` says how.
- Full e2e suite on that build: 220 passed. Frontend unit suite: 154 files, 2445 tests.

## v5.190.59 - Backend unused code removed, and CI checks both sides (audit P4-5) - 2026-11-26

The backend had 60 unused exports and 54 unused exported types (in 65 files). They are cleared, and CI now fails on a new one in either package, so the knip work of the last three releases is finished.

### What was removed

- **114 exports and types** lose the `export` keyword (nothing imported them).
- **Dead code deleted (14 items):** `STALE_AFTER_MS`, `laterDay`, five unused timezone helpers in `utils/timezone-flexible.ts` (`getLocalDate`, `isNewDay`, `truncateDhakaDate` and the `getTodayDhakaString` / `getDhakaDate` aliases), six unused types in `types/api.types.ts` (`ZikrSummaryResponse`, `AnalyticsResponse`, `UserProfile`, `ZikrTypeItem`, `StreakData`, `GoalData`) and a stray `type { INaseehPlan }` re-export.
- **Dependency:** `@types/mailparser` is removed; `mailparser` 3.15 ships its own types (`types` in its package.json), so `tsc` still passes.
- **Left alone on purpose:** the lists in `models/CycleDay.ts` (`CYCLE_FLOWS`, `CYCLE_SYMPTOMS`, `CYCLE_MOODS`) and `models/SocialProfile.ts` (`SECRET_AREAS`), kept as documentation of the allowed values (the cycle and privacy domains). `backend/knip.json` excuses those two files. The fiqh services (`salat`, `fasting`, `cycle`) only lost `export` keywords; no calculation changed.
- **Nothing in the app changes:** no behaviour, no data, no strings.

### CI and tests

- The knip step now runs `npm run knip:frontend:check && npm run knip:backend:check`. Both fail on any finding.
- `knipConfig.test.ts` (7 cases): each package has a strict script that CI runs, and only the documented files (three in the frontend, two in the backend) are excused. Fails on main, passes here.
- Backend: 110 suites, 960 tests pass; `tsc` and lint are clean; `knip` exits 0 for both packages.

## v5.190.58 - Frontend unused code removed, and CI now checks it (audit P4-5) - 2026-11-26

Code that nothing used is gone from the frontend, and CI fails if a new unused export is added. (The v5.190.57 note said "68 unused exports" and "33 types"; those were counts of files. There were 103 unused exports and 45 unused types in 88 files.)

### What was removed

- **Exports nobody imported (148):** the `export` keyword was removed. Where the name was still used in its own file nothing else changed.
- **Dead code (about 30 items) deleted outright,** found because un-exporting left them unused: hooks never called (`useStreak`, `useAiSuggest`, `useQuranHistory`, `useWelcomeBackfillStatus`, `useSendWelcomeBackfill`, `useUpdateLibraryItemCategory`, `useResetHifzCursor`, `useInvalidateUserProfile`, the whole `useZikrSummary.ts` file), helpers (`getTimezoneInfo`, `getTodayLocal`, `getUserTimezoneName`, `isNewDayLocal`, `unhideZikr`, `getSalatOutboxSize`, `globalIndexOf`, `juzForPage`, `bdDistrictById`, `isYearMonth`, `resetErrorReporting`, `getActiveGender`), constants and types (`BAYAN_ORIGIN`, `MAX_RECORD_SHIFT`, `SHARE_CARD_WIDTH`, `YM`, `ZikrSummaryResponse`, `UserProfile`, `DBUser`, `UserResponse`, `SuggestResult`, `AvatarId`).
- **Left alone on purpose:** unused names in `utils/salatPrefs.ts`, `seo/utils/calc.ts` and `hooks/useSalatLog.ts` (calculation defaults and helpers in fiqh-sensitive files, and one constant used only as a type). `frontend/knip.json` excuses those three files from the unused-exports check.
- **Dependencies:** `workbox-core` is now listed (the service worker imports it; it was only there as a dependency of another package), and the brand-asset script imports `chromium` from `@playwright/test` instead of the unlisted `playwright`.
- **Nothing in the app changes:** no behaviour, no data, no strings. Production, SSR and admin builds all succeed.

### CI and tests

- New step "Unused code (knip, frontend)" runs `npm run knip:frontend:check` (it fails on any finding). The backend still has its own list to clear, so it stays report only.
- `knipConfig.test.ts` (6 cases): the strict script exists and CI runs it, and only the three documented files are excused. Fails on main, passes here.
- Lint 0 errors, typecheck clean, frontend suite 152 files / 2432 tests, `vite build` for the app, SSR and admin all pass, and `knip` exits 0 for the frontend.

## v5.190.57 - knip reports unused code (audit P4-5) - 2026-11-26

`npm run knip` now lists code that nothing uses: unused files, exports, types and dependencies, for the frontend and the backend. It only reports: the scripts never fail (`--no-exit-code`) and it is not part of CI yet, so nothing was deleted and no build can break. The point is a list to work through, then to tighten into a check.

### What was added

- `knip` as a root dev dependency (6.48), with `frontend/knip.json` and `backend/knip.json`. The frontend config names the real entry points the build starts from (`main.tsx`, `admin-entry.tsx`, `static-entry.ts`, `sw.ts`, the SSR entry, the build scripts and the e2e specs); the backend one names `index.ts`, the operator scripts, the migrations and the tests. `@jest/globals` and `mongodb-memory-server-core` (used by tests, supplied by Jest) and `baseline-browser-mapping` (a build-warning silencer) are ignored on purpose.
- Scripts: `npm run knip` (both), `knip:frontend`, `knip:backend`.
- `docs/README.md` lists it with the other gates.

### First report (2026-11-26)

- **Frontend:** 2 unlisted dependencies (`playwright` in `scripts/generate-brand-assets.mjs`, `workbox-core` in `src/sw.ts`), 68 unused exports, 33 unused exported types.
- **Backend:** 1 unused dev dependency (`@types/mailparser`), 36 unused exports, 41 unused exported types.
- No unused files in either. Exports used only by a test are not counted as unused, because tests are entry points. Many "unused" constants and helpers may be kept on purpose (a documented limit, a function a later change will use); each needs a look before it is deleted.

### Tests

- `knipConfig.test.ts` (4 cases): knip is a root dev dependency, the scripts never fail a build, and each config's entry files exist (a typo there would make live code look unused). Fails on main, passes here.
- npm audit at the repo root reports the same 3 findings before and after adding knip (all in other dev tools, none in the production audit CI runs).

## v5.190.56 - Effect dependency suppressions reviewed (audit P4-5) - 2026-11-26

React's `exhaustive-deps` rule warns when an effect uses a value that is not in its dependency list, because that is how stale-value bugs happen. The app had 33 places where the rule was switched off, and 13 of them carried one boilerplate sentence ("deps intentionally narrowed; the omitted values are stable or would retrigger this effect unnecessarily") that said nothing. Every one was read.

### What changed

- **Four suppressions are gone, because the list is now complete and nothing re-runs that did not before:**
  - `Home` adds `hydrate` (a zustand action, which keeps its identity; a new test proves it).
  - `QiblaCompass` adds `startCompass` and `handleOrientation` (both `useCallback` with stable inputs).
  - `FastingTracker` uses `upsert.mutate` through a constant (TanStack Query's `mutate` is stable).
  - `ConnectFriend` adds `connect` and `t`; its `firedRef` already stops a second run, so any re-run is a no-op.
- **Twenty-nine stay, each with a reason that says exactly what is left out and why.** The commonest real reason: an AI card (`FastingCompanion`, `ComebackNudge`, `MuhasabahReport`, `StreakCoaching`) must ask once, and including the request object (new on every render) would make a failed request retry on every render. Others: `t` changes with the language (the auth subscription), a form that must reset only when it opens, and `prayerNow` ticking every minute.
- **Not changed, to flag:** a few of the 29 are really "use the latest value" patterns that a `useEffectEvent`-style ref would express better. Doing that touches behaviour, so it is left for a later, tested change.

### Tests

- `effectDeps.test.ts` (2 cases): no more than 29 suppressions, and none with a reason under 40 characters or the old boilerplate. Fails on main (33 and 13 boilerplate), passes here.
- `store/useZikrStore.stableActions.test.ts`: `hydrate` keeps its identity across store updates.
- Lint 0 errors; no app behaviour intended to change (the Playwright suite runs in CI).

## v5.190.55 - The last hard-coded messages in Bangla (audit P4-3, part 3) - 2026-11-26

The remaining 14 messages typed into the code in English now come from the language files. With this, no screen passes a literal English string to a toast: P4-3 is done (6 in part 1, 17 in part 2, 14 here).

### What changed

- **Settings (7):** delete-account failures ("sign-in too old", "deletion failed", and "this login is also an admin account"), the double-confirmed reset messages (`{{label}}: done.` and `Could not complete "{{label}}".`) and "Saved location cleared".
- **Quran settings (3 messages, 5 keys):** goal unchanged, goal set (singular and plural, with the number in the reader's digits), goal removed, goal could not be saved.
- **Salat (2):** the offline notice (it was in two places) and "Synced your offline prayer updates".
- **Everyone (2):** "Too many requests" (`common.tooManyRequests`) and the disabled-account notice (`common.accountDisabled`, with the support address as a placeholder).
- **Staff only (1), English on purpose:** "Your admin session ended" now lives in a new `adminNotices` namespace, listed as English-only in `scripts/check-i18n.mjs` like the other admin pages.
- **Known gap:** the danger-zone row names ("All salat logs", "Reset khatam journey", ...) are still English in the code, so those two messages show a Bangla sentence around an English name until that screen is translated.
- **Wording:** no em dashes in new copy ("Too many requests — please wait" is now two sentences). The small icons on the offline and synced notices are unchanged.

### Tests

- `toastsTranslated.test.ts` (48 cases): no file passes a literal English string to `toast()` (the ratchet list is now empty and stays enforced); every new key exists in English and in Bangla script (placeholders aside); the code uses every key; the staff notice is English only and listed as such. Fails on main, passes here.
- `toastsInterpolation.test.ts` (3 cases): the label, the goal number (singular and plural) and the support address fill in correctly, in English and in Bangla.
- `i18n:check` complete (3985 English keys, 3807 Bangla, 14 English-only namespaces).

## v5.190.54 - Rayhanah and fasting messages in Bangla (audit P4-3, part 2) - 2026-11-26

The messages shown after saving in the cycle tracker (Rayhanah) and the fasting tracker were typed into the code in English. They now come from the language files, in English and in Bangla script. Part 2 of 3.

### What changed

- **`hooks/useCycle.ts`** (11 messages, under `rayhanah.toast.*`): the offline notice, save, update, setting, pregnancy-status, past-cycle (added and failed), note, edit, delete and body-measurement failures. A reason sent by the server (`errorMessage(err)`) still wins over the fallback, as before.
- **`hooks/useFasting.ts`** (6 messages, under `fasting.toast.*`): the offline notice, save, remove-log, settings, add-vow and delete-vow failures. Vow is "নযর", as elsewhere in the app.
- **Wording:** no em dashes; the past-cycle success lost its flower emoji and reads "Past cycle added. Your predictions will improve." The small signal icon on the two offline notices is unchanged. Bangla for the offline notices matches the zikr one ("আপনি এখন অফলাইনে। ...").
- **The ratchet test got stricter:** it now also catches a literal after `??` or `||` (`toast.error(msg ?? 'Could not save')`), which the first version missed. 14 literals remain in 5 files (`App.tsx`, `QuranSettings`, `useSalatLog`, `lib/api.ts`, `Settings`).
- Nothing about cycle data changed: it is still never sent to AI or friends.

### Tests

- `toastsTranslated.test.ts` (27 cases): the ratchet, and for each of the 23 new keys plus the earlier 6: it exists, no em dash in English, Bangla only in Bangla script, and the hook uses it. Fails on main, passes here.
- `i18n:check` complete (17 new keys in each language).

## v5.190.53 - Friends error messages in Bangla (audit P4-3, part 1) - 2026-11-26

The six error messages the Friends screen shows when something fails (remove a friend, accept or reject a request, block, unblock, change what friends see) were typed into the code in English, so a Bangla reader saw English. They now come from the language files, in English and in Bangla script. This is the first of three parts: the cycle, fasting, salat, Quran-settings and account toasts follow.

### What changed

- `hooks/useSocial.ts` uses `friends.toast.unfriendFail`, `acceptFail`, `rejectFail`, `blockFail`, `unblockFail` and `privacyFail` (`i18n.t`, with the English as the fallback).
- English wording lost its em dashes ("Could not remove friend — try again." is now "Could not remove this friend. Please try again."). Bangla is new: for example "বন্ধুকে সরানো গেল না। আবার চেষ্টা করুন।".
- **A ratchet test:** `toastsTranslated.test.ts` lists the files that still pass a literal string to `toast()` (32 uses in 7 files after this part; the audit counted 24-30) and fails if any file has more than listed or a new file appears. Each following part removes its files from the list.

### Tests

- `toastsTranslated.test.ts` (8 cases): the ratchet, and for each of the six keys: it exists, the English has no em dash, the Bangla is Bangla script only, and `useSocial` uses it. Fails on main, passes here.
- `i18n:check` complete (6 new keys in each language).

## v5.190.52 - Screens no longer call the API themselves (audit P4-4) - 2026-11-26

The project rule is that all server data goes through React Query hooks. Four screens still called the Axios instance directly. Each call now lives in a hook; what is sent, and what the screen shows on success or failure, is unchanged.

### What moved

- **`GenderGate`** (the slim "brother or sister?" bar): `useSetGender` in `hooks/useUserProfile.ts` (`PATCH /api/user/me` with just the gender; the reply's user also refreshes the cached profile).
- **`FeedbackForm`**: `useSendFeedback` in the new `hooks/useFeedback.ts` (`POST /api/feedback`; `ok: false` is an error).
- **Settings:** `useDeleteAccount` (`DELETE /api/user/me`; the screen still reads `staff_account` / `reauth_required` from the refusal) and `useDangerAction` in the new `hooks/useDangerZone.ts` (the double-confirmed reset and delete rows).
- **`QuranSettings`:** the khatam reset uses the existing, until now unused, `useResetKhatam` (it refreshes all `quran` queries, as the screen did).
- **Offline:** each of these mutations uses `networkMode: 'always'`. React Query's default would pause a mutation while the browser says it is offline, leaving "Saving..." on screen; with `always` the request fails at once and each screen shows its own message, exactly as before.
- **Left as they are on purpose:** the `utils/` fetches (Quran data, place lookup, error beacon, prefs sync), the sign-in `fetch` in `App.tsx`, the zikr store's keep-alive sends, `AdminGate`'s pre-auth session check, and `ShareAppSheet`'s static image.

### Tests

- `noDirectApi.test.ts` (3 cases): no screen in `components/` or `pages/` imports the Axios instance or uses `axios.get`/`post`/... or `fetch(` (two documented exceptions). Fails on main (4 files), passes here.
- `hooks/directApiHooks.test.ts` (8 cases): each hook sends the same request as the screen did, fails at once when offline, treats a reply with no user (gender) or `ok: false` (feedback) as an error, passes a refusal through untouched, and the demo-mode reply is accepted.

## v5.190.51 - One broken page no longer blanks the app (audit P4-2) - 2026-11-26

If a page crashes while it draws (a bad server answer, a missing value at day rollover), only that page is replaced by a short message. The navigation bar, banners and the other pages keep working, and going to another page, or tapping the same link again, loads it normally. Before, the app had a single safety net around everything, so one crash showed a full-screen error and hid the navigation too.

### What changed

- **`RouteErrorBoundary`** wraps the route table inside `<main>`, below the navbar. It clears itself when the path, the router's location key or the routes revision changes. Crashes are still logged and reported once through `reportClientError`, as before.
- **Fallback:** the existing error screen, shown inline (`role="alert"`) with "Try again" and a "Go to Home" that navigates inside the app. A page that fails because the app was updated still says "A new version is ready" with the Update button.
- **Strings:** `errorBoundary.routeBody` and `errorBoundary.retry`, English and Bangla.
- The app-wide `ErrorBoundary` stays as the last resort for anything outside the routes.

### Tests

- `routeErrorBoundary.test.ts` (9 cases): the error is kept while the location is the same and cleared when it changes, App wraps the routes inside `<main>` below the navbar, the app-wide boundary remains, and both languages have the strings. Fails on main (no component), passes here.
- `e2e/route-error.spec.ts`: the Salat page's code is replaced with a module that throws; the page shows the message, the navbar and the Demo banner stay, and going to `/zikr` loads it. Fails on main, passes here.

## v5.190.50 - Backend code has no `any` (audit P4-5) - 2026-11-26

The 8 places in the backend that used TypeScript's `any` (each had an `eslint-disable` with a reason) now have real types. No behaviour changed.

### What changed

- **Zikr types:** `getZikrTypes`, `addZikrType` and `removeZikrType` return `IZikrTypeItem[]`; the type checks in them and in the natural-log controller need no cast. Removing a type and the duplicate-name check on save use `set('zikrTypes', ...)` instead of assigning a plain array through `any`.
- **Backup, restore and key re-wrap:** one shared structural type, `RestorableModel` (and `ScannableModel` for the re-wrap script) in `utils/modelShapes.ts`, replaces `Model<any>` / `Model: any`. Every domain model satisfies it as is.
- **Guard:** `noExplicitAny.unit.test.js` fails if `any` or a `no-explicit-any` disable comes back anywhere in `backend/src`.

### Tests

- `noExplicitAny.unit.test.js` (2 cases) fails on main (8 offenders) and passes here.
- `zikrTypesData.e2e.test.js` (4 cases): adding builds a real subdocument, removing is case-insensitive and leaves other types and every lifetime total alone, removing an unknown name changes nothing, and saving duplicate names keeps one. These pass on the old and the new code, which shows the data is unaffected.
- Backend 956/956, lint 0 errors, typecheck clean.

## v5.190.49 - Ramadan print-sheet prototype tracked (audit P3-7) - 2026-11-26

`docs/design/ramadan-print-sheet.html`, a planning prototype of an A4 Ramadan sheet, is now tracked next to the other design prototypes (Prettier-formatted, so the format check passes). Its generated output, `docs/design/ramadan-print-sheet/` (about 9 MB of PDFs and PNGs), is git-ignored and stays on the author's machine. No app code changed.

### Tests

- `docsReadme.test.ts` gained a case: the output folder is ignored and the prototype is present. It fails on main and passes here.

## v5.190.48 - Architecture notes brought up to date (audit P3-7) - 2026-11-26

`docs/README.md`, the architecture reference, said "current as of v5.61.0" and described several things that had since changed. Each claim was checked against the code and rewritten. No app code changed.

### What was wrong, and is now right

- **Request flow:** the catch-all serves `app-shell.html`, not `index.html` (the landing page); added the admin page, the bayan host, the Firebase auth proxy and the redirect for removed SEO URLs.
- **Express order and routes:** the real middleware order, and the route groups that were missing (`adhkar`, `stats`, `calendar`, `cron`, `csp-report`, `client-errors`, `admin/moon-sighting`).
- **Rate limiting:** money- and abuse-sensitive limits use the shared Mongo store, not only the in-memory one.
- **Data model:** `autoIndex` is off outside tests (indexes come from `sync-indexes`); the collection table now lists every model, and the TTLs (`RateLimitHit`, `EmailFailureLog`, `ClientOp` and others) replace "no TTL".
- **Client state and PWA:** `syncOutbox` covers fasting, Quran, Rayhanah, adhkar and zikr; the shell is fetched network-first; the real runtime caches.
- **Build, deployment and CI:** the five build steps, `firebase-admin` v13 (not v12), `npm ci` on Vercel, branch protection, CodeQL and gitleaks, pinned Node and Actions, the write guard and `npm run migrate`, and the Node-patch drift on Vercel.

### Tests

- `docsReadme.test.ts` (10 cases): a "last verified" version, none of the stale claims, the guards, environments and CI written down, and every model named. It fails on the old file and passes now.

### Not changed

- `docs/design/ramadan-print-sheet*` stays untracked: whether to track or ignore it is still your decision.

## v5.190.47 - Licence and public repo basics (audit P3-3) - 2026-11-25

The repository now says what it is licensed under, and its security policy is public.

### What changed

- **Licence:** `LICENSE` (MIT, as the README already said) and a `license` field in the three `package.json` files. The README's License section links it.
- **NOTICE:** what the MIT licence does not cover: the name and logos (all rights reserved), the Tanzil Quran text (verbatim only, with attribution and a link to tanzil.net), the audio files, the fonts (OFL 1.1), dependencies, and content loaded from other services at run time.
- **Security policy:** `SECURITY.md` was git-ignored, so GitHub showed no policy. It is now tracked (`!SECURITY.md` in `.gitignore`) and uses the Bustandeen name.
- **Docs:** `README.md`, `backend/README.md` and `docs/README.md` no longer point readers at local-only files (`CLAUDE.md`). `backend/README.md` no longer says there is no staging database.
- **Left as they are:** about 15 code comments that mention `CLAUDE.md`. They are harmless and not reader-facing.

### Tests

- `licence.test.ts` (10 cases): the MIT text and copyright line, the licence field in all three package files, the README links, the Tanzil terms and reserved name in NOTICE, `SECURITY.md` un-ignored, and the three READMEs free of local-only references. It fails on main and passes here.

## v5.190.46 - Staging database guard (audit P3-1) - 2026-11-25

Previews of pull requests now run on their own staging database, and cannot start on the live one.

### What changed

- **Guard:** on a Vercel preview deploy the backend refuses to connect if `MONGODB_URI` is the production host (`PRODUCTION_MONGO_HOST`), including the same cluster written as shard hosts, with a port, or in another case. It fails closed: a preview without `PRODUCTION_MONGO_HOST` does not start. Production deploys and local development are not affected. Errors name the host, never the credentials.
- **Staging:** a separate Atlas project (`bustandeen-staging`) with its own cluster, a `readWrite` user and the same 63 indexes (created with `sync-indexes`). The Preview scope in Vercel holds the staging `MONGODB_URI`, its own `FIELD_ENCRYPTION_KEY` and `DEV_AUTH_BYPASS=0`; the mailbox, AI, cron, deploy-hook and admin-password variables stay Production-only.
- **Docs:** `docs/README.md` (Environments) and `backend/.env.example`.

### Tests

- `stagingGuard.unit.test.js` (9 cases): refuses the production host on a preview, never prints credentials, allows staging, fails closed without `PRODUCTION_MONGO_HOST`, leaves production and local alone, matches shard hosts, ports and case, accepts a URI or a list, ignores another Atlas project, and `connectDB` stops before `mongoose.connect`.

## v5.190.45 - zustand 5 (audit P3-6) - 2026-11-25

`zustand` 4.5 to 5.1, the state library behind the zikr counter, the signed-in user, UI settings and the admin panel. Nothing visible changes. Dependabot's pull request (377) was green but the upgrade changes how stores behave, so this one was checked by hand first.

### What was checked

- **Imports:** v5 drops the default export. All 6 stores already use the named `create`; the one `persist` and `createJSONStorage` import is unchanged.
- **Selectors:** v5 turns "a selector that returns a new object or array each call" into an infinite re-render. Every one of the 60-odd store hook calls was read: they return a single stored value, a boolean or a function. None builds an object or array.
- **`persist`:** only the zikr store uses it. v5 no longer writes the initial state at creation, so the record appears on the first change instead of at start-up; the store reads a missing record as "defaults" and the unsent taps live in their own per-tab records (v5.190.35), so nothing depends on it.
- **Types:** `tsc` is clean without changes. All store tests pass on v5, including the zikr flush, day-rollover and two-tab suites.

### Tests

- `zustandSelectors.test.ts` (3 cases): no store hook builds an object or array in its selector, no default `create` import, and the detector itself catches the bad shape. It passes now and fails if someone adds such a selector.

## v5.190.44 - i18next 27 and react-i18next 18 (audit P3-6) - 2026-11-25

The two packages that translate the app, moved together (they must be: Dependabot's separate pull requests 376 and 378 both failed). Nothing visible changes.

### Changed

- `i18next` 26.4 to 27.2 and `react-i18next` 17.0 to 18.0.
- **`returnEmptyString: true`** in `i18n.ts`. i18next 27 makes an empty translation fall back like a missing one. The locale files hold 33 deliberate empty strings (a special day's todo with no note, in en and bn), which must stay empty instead of showing English or the key. Other release-note changes were checked against the code: `fallbackLng: 'en'` is already set; `returnObjects` is used in one place and still passes it; language codes are lowercase `en`/`bn`; the escape change (`/` no longer escaped) only fixes text, and our interpolation does not escape anyway.
- Six hand-written `t` parameter types (`(key, opts) => string`) are now i18next's own `TFunction`, which is what the new typings require (`ShareAppSheet`, `StatusBadges`, `salatParts`, `SalatKazaDebtCard`, `Friends`, `backupExcel`). Two tests that pass a plain function as `t` cast it.

### Tests

- `i18nEmptyString.test.ts` (3 cases): the init keeps `returnEmptyString`, and an empty value stays empty with it on and falls back with it off. It fails without the option.
- The prerendered-page snapshot test (`nonBdSsr`) runs in CI on the pinned Node and would catch any change in the SEO pages' text.

## v5.190.43 - Storage-rules test tools: firebase 13 with rules-unit-testing 6 (audit P3-6) - 2026-11-25

Nothing in the app changes. These two packages only run the Storage rules tests (`firebase/`, CI job "Storage rules").

### Changed

- `firebase` 12.19 to 13.4 and `@firebase/rules-unit-testing` 5.0 to 6.0, together. Dependabot opened them as two pull requests (373, 365) and both failed at `npm ci`: rules-unit-testing 6 needs firebase 13, and rules-unit-testing 5 needs firebase 12, so neither could move alone. Superseded here.

### Tests

- No new test: the existing Storage rules suite is the test (the same cases, run on the new libraries by this pull request's CI). It could not be run on this machine, which has Java 17 and firebase-tools 15 needs 21.

## v5.190.42 - GitHub Actions moved to their current majors (audit P3-6) - 2026-11-25

Nothing in the app changes. Dependabot opened five separate pull requests for this (366, 368, 370, 371, 372); they edit the same workflow lines, so they are applied together here and those five are superseded.

### Changed

- `actions/checkout` 4.4.0 to 7.0.1, `actions/setup-node` 4.4.0 to 7.1.0, `actions/cache` 4.3.0 to 6.1.0, `actions/setup-java` 4.9.1 to 6.3.0, `gitleaks/gitleaks-action` 2.3.9 to 3.0.0. Still pinned to full commit SHAs with a version comment; each SHA was checked against its release tag.
- What changed upstream, from their release notes: a move of the actions' own runtime to Node 24 / ESM (GitHub is retiring Node 20 for actions), plus checkout 7 refusing to check out a fork's code under `pull_request_target`, which these workflows do not use. No input or output changes for how we call them.
- `actions/upload-artifact` (4.6.2) and `github/codeql-action` (4.39.5) had no newer version offered and stay.

### Tests

- No new test: `ciHardening.test.ts` already requires every action to be pinned to a 40-character SHA, and passes. The proof is this pull request's own CI run on the new versions.

## v5.190.41 - Dependency review: nodemon removed, decisions recorded (audit P3-6) - 2026-11-25

Nothing in the app changes.

### Changed

- **`nodemon` removed** from the backend dev dependencies (and about 250 lockfile lines of its tree). Nothing used it: `npm run dev` runs `tsx watch`, and there was no nodemon config.

### Reviewed, no change (decisions for the record)

- **`xlsx` from the SheetJS CDN** (0.20.3, the fixed release; npm carries only the old vulnerable 0.18.5). It is used only to WRITE the "Export to Excel" file from the user's own data, never to read an uploaded file, which is where its past advisories applied. The lockfile pins the tarball's SHA-512, so a changed file fails the install. Cost: a build needs cdn.sheetjs.com up, and Dependabot cannot update it. Kept.
- **TypeScript 7 (frontend) vs 5.9 (backend).** The backend stays on 5.x on purpose: `ts-jest` (29.4.15, the latest) accepts TypeScript below 7 only. Move it when ts-jest does.
- **Dependabot's first batch** (14 pull requests): which are safe and which are real migrations is in the pull request description.

### Tests

- `ciHardening.test.ts` gains a case that fails while `nodemon` is in the backend package or lockfile.

## v5.190.40 - Vercel installs exactly what the lockfiles pin (audit P3-5) - 2026-11-25

`vercel.json` ran `npm install` for the backend and frontend, which can pick newer versions than `package-lock.json` and rewrite it during the build. It now runs `npm ci`: the build gets the same packages CI tested, and fails if a lockfile and its `package.json` disagree. Nothing in the app changes.

### Changed

- `installCommand`: `npm ci --prefix backend && npm ci --prefix frontend`. Checked first with `npm ci --dry-run` in both workspaces (lockfiles in sync) and proven by this pull request's Vercel preview build.

### Tests

- `ciHardening.test.ts` gains a case that fails if `installCommand` goes back to `npm install`.

### Not done

- Branch protection on `main` and deleting merged branches: owner decisions.

## v5.190.39 - CI hardening: least privilege, pinned actions, CodeQL, secret scan (audit P3-4) - 2026-11-25

Nothing in the app changes. The workflows around it get safer; this repository is public and its workflows run on every pull request.

### Changed

- **Token permissions** (`permissions: contents: read`) on `ci.yml` and `storage-rules.yml`; the others already had them. The checkout token is no longer left in the workspace (`persist-credentials: false`).
- **Actions pinned to full commit SHAs** (with a `# vX.Y.Z` comment), same majors as before: checkout v4.4.0, setup-node v4.4.0, cache v4.3.0, upload-artifact v4.6.2, setup-java v4.9.1. No upgrade happens in this release.
- **`concurrency`** on CI: a new push to a pull request cancels its old run; runs on `main` are never cancelled. **`timeout-minutes`** on every job (30 min for the main job, which takes about 10).
- **`api/index.ts`** (the Vercel function entry) is now linted and typechecked: `npm run lint` runs `lint:api`, `npm run typecheck` runs `typecheck:api` (new `api/tsconfig.json`). It was in neither before.

### Added

- **CodeQL** (`codeql.yml`): JavaScript/TypeScript and the workflows themselves, on pull requests, on `main` and weekly. Results appear under Security > Code scanning.
- **Secret scan** (`gitleaks.yml`): fails a pull request that adds something that looks like a secret.
- **Dependabot** for `github-actions` (reads the version comment, moves SHA and comment together) and for `/firebase`.

### Tests

- `frontend/src/ciHardening.test.ts` (21 cases): every workflow sets permissions, pins every action to a 40-character SHA, bounds every job, keeps no checkout token; CI cancels only pull-request runs; CodeQL covers code and workflows; Dependabot covers actions and `/firebase`; `api/` is in lint and typecheck. 15 of them fail on the old workflows.

### Not done

- OIDC instead of a service-account file: the deploy workflow is a no-op until a `FIREBASE_SERVICE_ACCOUNT` secret exists, so there is nothing to replace yet.
- Branch protection (requiring these checks) and "Allow Actions only from selected sources": owner decisions, not changed.

## v5.190.38 - Migration runner, one database name, write scripts refuse a hosted database without --production (audit P3-1 code side, P3-2) - 2026-11-25

Nothing in the app changes and no stored data was touched: this is tooling for the operator scripts.

### Added

- **Migration runner** (`npm run migrate`, `src/migrations/`). Dry run by default (counts only); `--apply` writes. Applied ids are kept in a `schemaversions` collection and skipped next time. It stops at the first failure and records nothing for the failed one. Every migration must be idempotent.
- The two old one-off scripts are now migrations `001-cycle-day-encryption` and `002-remove-zikr-audio-links`, and both gained a dry run. The cycle-day one now connects to the `ihsan` database explicitly (it used the database named in the connection string). Their old script files are removed.
- **Write guard.** Every script that can write (`sync-indexes`, `rotate:field-key`, `cleanup:*`, `admin:reset-mfa`, `migrate:social-visibility`, `migrate`) now refuses a hosted database unless `--production` is on the command line. Dry runs and read-only reports are never stopped. The refusal names the host, never the credentials.

### Changed

- `DB_NAME` (`config/database.ts`) is the only place the database is named; the seven hard-coded `'ihsan'` literals and the one in `config/mongo.ts` use it. The value is still `ihsan` (renaming needs a dump and restore, see CLAUDE.md "Deferred Migrations").

### Tests

- `dbGuard.unit.test.js` (17 cases): local vs hosted hosts, the guard, and two source scans (the database is named in one place; every script with `--apply` checks its target). The two scans fail on the old scripts.
- `migrations.e2e.test.js` (6 cases, mongodb-memory-server): a dry run changes and records nothing; apply encrypts legacy cycle days and drops the audio data; a second run changes nothing; data already in the new shape is untouched; a failing migration stops the run.

### Not done

- Nothing was run against the live database. The staging cluster (P3-1) is still to be created.

## v5.190.37 - One exact Node version for the tests and for developers (audit P3-8) - 2026-11-25

The prayer-time pages are prerendered with the timezone rules bundled inside Node, and one test holds a snapshot of them. CI already used an exact version (`24.21.0`); `.nvmrc` and the storage-rules workflow still said "24", so a developer on `nvm use` could run a different Node and see the 32 known frontend failures that CI does not. Nothing in the app changes.

### Changed

- `.nvmrc` and `.github/workflows/storage-rules.yml` now name `24.21.0`, the version `ci.yml` already used.
- `frontend/src/nodePin.test.ts` (3 cases) fails if CI is not exact, or if `.nvmrc` or another workflow drifts from it. Raise all of them together with the `nonBdSsr` snapshot.

### Not covered

Vercel only lets a project choose the major (24.x), so the production build can still run a newer 24.x than CI. Whether to accept that or read zone rules from a pinned tz package is open (P3-8).

## v5.190.36 - Salat day: checked, pinned with tests, civil-date fallbacks removed (audit P1-16 a) - 2026-11-25

The audit asked whether an Isha prayed at 1 AM counts for the day before, in line with the three day-start modes (Fajr, midnight, Maghrib). It already does: since 2026-09-03 every salat read, write and sweep sends the tracking day (`getTrackingDay()`). The audit pointed at a stale comment. Nothing about what the app counts changes in this release.

### Changed

- **Stale comments fixed** (`useSalatLog.ts`, `Home.tsx`): they still said salat is civil-dated.
- **No civil-date fallback in the salat hook.** `useSalatLog(date)`, `UpdatePrayerVars.date` and `UpdateNaflVars.date` are now required, so a caller that forgets the day fails to compile instead of silently using the civil date. Every existing caller already passed one. The debt-history window ends on the tracking day by default (its only caller already passed it).

### Checked on the live database, as a marked test user (rows deleted afterwards)

Changing the day-start mode moves "today" by a day. With the local API and a test uid: a day already counted as missed is not counted again when "today" moves back; logging a prayer on it pays back exactly one unit; moving "today" forward counts the closing day once; going back counts nothing. Debt always equalled the missed prayers in the logs.

### Tests

- `salatDayModeSwitch.e2e.test.js` (backend, 2 cases) pins that behaviour. It passes on the old code too: it records verified behaviour, it does not fix a bug.
- `hooks/salatDay.test.ts` (frontend, 7 cases): 3 fail on the old hook (no civil fallback, `date` required, the log read for a named day).

### Not changed (on purpose)

- The server still uses its own UTC date when a request names no day (only an old cached app does that).
- Salat rows written before 2026-09-03, when salat was briefly midnight-dated, are left as they are: the server does not know a person's location, so it cannot tell which rows are affected. A repair would need your approval.
- Switching from midnight to Fajr just after midnight shows the day that was already counted as missed with its prayers marked missed, until the person logs them. That is the existing rule.

## v5.190.35 - Two tabs no longer share unsent zikr counts (audit P1-16b / P1-15) - 2026-11-25

### Fixed

- **A second tab could send the first tab's unsent taps again.** Unsent zikr taps (the loose taps and the batch being sent) were kept in the one record both tabs share. A tab opened while another still held taps copied them, and each tab then sent them under its own op id, so the server counted them twice. A stale tab could also overwrite the batch the other tab had just staged. Both windows were short (under a second of tapping, or a stuck connection) but real.
- **How it works now.** Each tab keeps its unsent taps in its own record (`bustandeen_zikr_unsent:<tab id>`) and is the only one that writes it. The shared record keeps display state only (counts, the zikr list, meanings). A tab holds a Web Lock for as long as its page lives, so another tab can tell a live record from the leftovers of a tab that closed or crashed, and takes those over once, under a second lock so two tabs cannot take the same one. A batch that was already staged is resent under the same op id, so a batch that had in fact reached the server is not counted again.
- **A closed tab's loose taps from an earlier day** are sent as that day (never today), the oldest the server takes being yesterday: the same rule as a day rollover.
- **Signing out** also drops the leftovers of closed tabs, so they cannot be sent under the next account.
- **First load after this update:** unsent taps an older version left in the shared record are moved into their own record under the same lock, so two tabs opened together cannot both send them.
- Browsers without Web Locks keep one fixed record, which is the old behaviour.

### Tests

- `useZikrStore.twoTabs.test.ts` (11 cases): two copies of the store on one fake browser profile with a fake server that applies each op id once. Covers no double send, a stale tab, a tab closed with a batch and loose taps, a batch delivered just before the tab died, a live tab's record being left alone, a day that has closed, the older version's record, and sign-out. All fail on the old store. `useZikrStore.flush.test.ts` now reads the tab's own record.
- Not done: a Playwright run with two real pages (it needs a signed-in session, which demo mode does not have). The lock behaviour itself was checked in the Browser pane: a lock held in one tab is listed from another, and is gone once that tab closes.

### Things to know

- The other tab's unsent taps are not in this tab's counter until they reach the server (usually under a second).
- A page holding a Web Lock may not be kept in the browser's back/forward cache.
- Rolling back to an older version would not see taps saved in the per-tab records (they normally reach the server within about a second).
- Nothing stored on the server changed.

## v5.190.34 - Admin panel: safer deletes, confirmations, reopen a banner (audit P2-8) - 2026-11-25

Two-step sign-in for admins stays OFF by default (owner decision); nothing here changes that.

### Changed

- **Deleting a mailbox message or a feedback message now needs a recent password entry.** `DELETE /api/admin/feedback/mailbox/:id` and `DELETE /api/admin/feedback/:id` run `requireAdminRecentAuth`, like deleting a user, a donation or a quarter. An admin whose sign-in is older than a few minutes gets `admin_reauth_required`; the panel already answers that with its password prompt and repeats the request. A forgotten open admin tab can no longer wipe the inbox.
- **The panel asks before it acts on three things that reach the public or cannot be undone:** deactivating the broadcast banner, and publishing, unpublishing or deleting a quarterly sadaqah report (delete still also needs the recent password).
- **Reopen as new (broadcast).** Every row in the banner history has a button that copies its title and text into the form. The admin edits it and presses Publish; that creates a new banner and switches the active one off. The old row is not changed.
- **The admin second-factor proof lives in memory only.** `lib/adminMfa.ts` no longer writes it to localStorage (it was never in sessionStorage); an older copy is removed on load and on sign-out. Cost: a refresh or a second tab asks for the code again, which only matters when two-step sign-in is on.

### Tests

- `adminSession.e2e.test.js`: both delete routes added to the stale-sign-in list (failed before, pass now).
- `useAdminStore.mfa.test.ts`: the proof is never written to browser storage; a leftover localStorage copy is cleared. `api.adminReauth.test.ts` follows the new storage. `adminScreens.test.ts`: three new cases for the confirmations and Reopen as new. All failed on the old code.

### Not changed

- Admin MFA default (off). The confirmation dialogs are the browser's own, like the other admin ones. Not driven in a real browser session (the panel needs an admin sign-in).

## v5.190.33 - Consent question: English and Bangla only (audit P2-10 follow-up) - 2026-11-25

### Changed

- **The Arabic text of the analytics question is gone.** It was never read by a native speaker, and Arabic pages no longer exist (old Arabic links open the English page). `utils/consentBanner.ts` now holds English and Bangla only; a page or saved language that is anything else gets English, and the banner is always left-to-right. Nothing else about the banner, the stored answer or the analytics gate changed.

### Tests

- `consentBanner.test.ts`: two new cases (only `en` and `bn` exist; an `ar` page or saved value falls back to English or the saved choice) failed on the old code and pass now.

## v5.190.32 - Hifz: six small bug fixes (no new features) - 2026-11-25

Hifz is a simple feature and is meant to stay one. This only fixes what was wrong; there was no test file for it before.

### Fixed

- **Hifz writes were dated by the server, the screens by the app.** `POST /hifz/next`, `/entries` and `/review` sent no day, so the server used its own UTC date, while the summary and queue use the app's tracking day. In the evening west of UTC, or after midnight east of it, a review was counted on a different day from the one shown: the daily goal looked unmet, the streak could break, and the next-due date was a day off. The app now sends its tracking day with all three (`utils/hifzDay.ts`).
- **The day the app sends was not checked.** The body `date` was only a pattern, so any day (year 2099, a forged one) was accepted and used for the log and the due date, the same hole closed elsewhere in audit P0-3 and missed here. It now uses the shared believable-today rule (`clientToday`).
- **An ayah that does not exist was accepted.** Only 1 to 286 was checked, so 1:8 (al-Fatiha has 7) or 112:5 could be added, reviewed or removed, and showed up in the heatmap beyond the surah's length. The ayah must now exist in that surah.
- **Two taps at once gave an error.** `addEntry` looked, then created; the second of two simultaneous adds hit the unique index and returned a 500. It now answers "already in your list" and counts once.
- **"Add next" could add nothing.** If the next ayah was already in the list (added by hand, or earlier), the tap did nothing and still moved the cursor by one. It now skips ayat already in the list, and when all 6,236 are there it says the list is complete and adds nothing.
- **A backup could put impossible ayat in the list.** Restoring now keeps only entries whose ayah exists and whose due date is a real `YYYY-MM-DD`.

### Tests

- `hifz.e2e.test.js` (7 cases) all failed on the old code; `hifzDay.test.ts` (3). Existing backup suites pass.

### Not changed (on purpose)

- The spaced-repetition rules (SM-2), the "solid ayat leave the daily queue" rule, the 500-item queue limit, the streak rule, and the server's own date when an old app does not send one.
- Anything stored: no data was rewritten. An impossible ayah that is already stored is left alone (I did not count whether any exist).

## v5.190.31 - Google Analytics now starts only after a yes (audit P2-10) - 2026-11-25

### Changed

- **Analytics was on for everyone.** `initAnalytics()` ran at startup on every page and set up Google Analytics (cookies and the gtag.js download) with no question asked, which is not enough under EU rules (and not in the spirit of an open-source, privacy-first app). It is now opt-in: until the visitor says yes, no script is fetched, no cookie is set and nothing is sent. "Not answered" counts as no.
- **A one-time question.** `utils/consentBanner.ts` shows a small, non-blocking note (not a modal) on the first visit: "May we count visits to our public pages?", with **Allow** and **No thanks** styled identically and the same size, nothing pre-chosen, and a link to /privacy. Plain DOM, so the same banner serves the prerendered pages (which never load the app) and the app (`static-entry.ts` and `main.tsx`). en, bn and ar copy (the ar text should get a native reader's look). It is shown only when this build has a measurement id at all, so previews, local development and CI never show it. It is hidden when printing.
- **The answer lives on the device.** `utils/analyticsConsent.ts`: `localStorage` key `bustandeen_analytics_consent` (`granted` or `denied`), never sent to the server; if storage is blocked the answer holds for that visit only and the question comes back next time; another tab's change is followed through the `storage` event.
- **Changing your mind.** A switch in Settings > Accessibility ("Count my visits to public pages", en and bn), shown only where analytics is configured. Turning it off sets Google's own `ga-disable-<id>` switch (so nothing more is sent even though gtag.js may already be loaded), removes the `_ga`, `_ga_*`, `_gid` and `_gat*` cookies for the site, and stops page views; turning it on again resumes without loading gtag.js twice.
- **No advertising features.** The config call now also sets `allow_google_signals: false` and `allow_ad_personalization_signals: false` (page views only; `anonymize_ip` was already on).
- **/privacy says so** (en and bn): opt-in, off by default, one question, Settings to change it, nothing loaded or set until yes; the data-flow entry for Google Analytics starts with "only if you allow it".

### Tests

- `analyticsConsent.test.ts` (5), `analyticsGate.test.ts` (6: unset and denied create nothing and load nothing; a yes starts it with the privacy-first config and loads gtag.js once; a yes given while the page is open starts it and reports the page; a no stops it, sets the switch and clears the cookies but not unrelated ones; yes after no does not load gtag.js twice), `consentBanner.test.ts` (copy complete in en, bn and ar, no em dash, Bangla in Bangla script, language choice). All failed or could not run before the change.
- Driven in the browser (dev server with a test measurement id): before an answer no `googletagmanager` request, script, `gtag`, `dataLayer` or cookie; Allow loads gtag.js and sends the page view; the Settings switch off sets the disable flag and clears `_ga`/`_ga_*` while leaving another cookie; No thanks loads nothing, is remembered, and the question does not come back on another page; the banner follows the saved Bangla language; layout checked at phone width.

### Not changed

- Which pages are reported to analytics, and the redaction of paths, referrers and titles (`analyticsPath`), as before.
- Whether to keep Google Analytics at all. If the project later prefers no analytics, deleting `utils/analytics.ts` and these files is all it takes.
- The first-party error and CSP reports, which carry no account, IP address or device id and are described on /privacy; they are not analytics and are not behind this question.

## v5.190.30 - Request bodies are read after the limits; the 20 MB import only after sign-in (audit P2-6) - 2026-11-25

### Fixed

- **The 20 MB backup import was read and parsed for anyone.** `app.ts` ran the JSON parser first for every request, and gave `/api/user/import` a 20 MB limit, before sign-in, before the hourly import limit and before the revocation check. The default parser now runs after the general limit (one address flooding is stopped before any JSON is parsed), skips the import path, and the import reads its own body in `routes/user.routes.ts` only after `requireAuth`, `importLimiter` and `requireNotRevoked`. The two public report routes (`/api/csp-report`, `/api/client-errors`) already read their own bodies and sit before the general limiter, so they are unchanged. A side effect: CORS headers are now on the answer to a malformed body too.
- **The import has a schema.** `importBackupSchema` (`validate()`): the body must be an object with `app: "ihsan"` and an integer `version`; every other key is kept untouched (loose object), because each section is read leniently by the importer, which skips a damaged row instead of failing. The existing check in the controller stays as the second line.

### Tests

- `parseAfterAuth.e2e.test.js` (9 cases; loads the app as production, since the limiters are off otherwise): nobody signed in gets 401 for a damaged file instead of a parse error; a signed-in person with a damaged file still gets 400; once the hourly limit is used up the answer is 429 and nothing is parsed; the schema accepts a backup file and keeps every section, and refuses an array, no app, another app, no version, a text version. The two ordering cases failed on the old code. The existing backup (round trip and hostile), CSP-report and client-error suites pass unchanged.

### Not changed

- Bodies under 1 MB are still read before sign-in on the other routes (after the general limit now). Reading them after sign-in on each route would mean a parser on all ~140 routes; the 1 MB cap and the general limit bound the cost.
- What the importer accepts inside a file (P1-7).

## v5.190.29 - 8-character new passwords, revoked sign-ins stop at the sensitive actions, limits stay on in Vercel previews (audit P2-9) - 2026-11-25

### Fixed

- **A new password needs 8 characters, not 6.** `signupCompleteSchema` (`min(8)`), the sign-up completion page and the password-reset page (`utils/passwordRules.ts`, one number), and the message in en and bn. Signing in is never length-checked, so nobody with an older 6 or 7 character password is locked out. **Not done here, an owner step:** Firebase itself still accepts 6 characters on its own reset and sign-up endpoints; to make it refuse them too, set the password policy (minimum length 8) in the Firebase console (Authentication > Settings > Password policy).
- **A revoked sign-in kept working for up to an hour.** `verifyIdToken` was called without `checkRevoked`, so after a password reset, "sign out everywhere" or switching an account off, the old token passed until it expired. The check costs an extra call to Firebase, so it is not on every request. New `requireNotRevoked` (401 `session_revoked`; 503 "try again" when Firebase cannot be asked, so an outage signs nobody out) runs on export, import, delete account, link and unlink Google, and the primary-email change. The admin panel's token check always uses `checkRevoked` (admin traffic is small and the access is wide). The app, on `session_revoked`, ends that device's sign-in and goes to `/login`.
- **Rate limits could switch themselves off on a mis-set deployment.** `rateLimiter.ts` treated any `NODE_ENV` other than `production` as "development, no limits". It now also stays on whenever `VERCEL` is set, the same guard the dev sign-in bypass already uses. I could not read the Vercel project settings from here to confirm what `NODE_ENV` a preview gets; this makes the answer not matter.

### Tests

- `passwordAndRevoked.e2e.test.js` (12 cases: 7 refused, 8 and 128 accepted, 129 refused; ordinary requests do not check revocation; each of the six account actions answers 401 `session_revoked` for a revoked sign-in and works for another; Firebase down gives 503; the admin token is checked with `checkRevoked`), `limiterOnVercel.e2e.test.js`, `passwordRules.test.ts`. 10 of the 12 backend cases failed on the old code.

### Not changed

- Existing passwords. Nothing was reset or re-checked.
- Common-password screening and "must contain a number": left out on purpose, to keep sign-up easy (the guidance is length first).
- The interceptor that signs the device out on `session_revoked` (`lib/api.ts`) has no automated test and was not driven in a browser.

## v5.190.28 - Linking Google now uses the Google account Firebase has really linked (audit P2-4) - 2026-11-25

### Fixed

- **`POST /api/user/link-google` stored the `googleUid` and `googleEmail` the app sent.** Nobody could take an account over with it (`linkedProviders` is only shown, never used to sign in or match accounts), but a signed-in person could show any Google address on their own profile, and could claim another person's Google uid so that person later got "already linked to another Bustandeen account" (a 409). The handler now asks Firebase (Admin SDK `getUser`, new `getFirebaseProviderData`) which Google account is really linked to the signed-in user, and stores that uid and email. This needs no token refresh on the app's side: the lookup reads Firebase's own record, so the sign-in token being a few minutes old does not matter. If Firebase has no Google account for that user, the answer is 400 with a "try connecting again" message and nothing is stored. The duplicate check (409) now compares real Google ids.
- The two body fields are now optional and ignored when Firebase is configured, so an app tab opened before the update still works. Only local development without Firebase credentials (`DEV_AUTH_BYPASS`, never on Vercel or in production) still takes them from the request, as before.

### Tests

- `googleLink.e2e.test.js`, 6 cases against the real app with Firebase Admin mocked: the stored uid and email are Firebase's, not the app's; claiming a victim's uid neither works nor blocks the victim; no Google at Firebase gives 400 and stores nothing; a real duplicate gives 409; the app may send nothing; the local-development fallback is unchanged. 5 of 6 failed on the old code (the sixth pins the unchanged fallback).

### Not changed

- Providers already stored. Nothing is re-checked or rewritten; a value saved before this change stays as it is. I did not count how many differ from Firebase (that needs a read of production and of Firebase, not run).
- `POST /api/user/unlink-google`: it only removes an entry from the caller's own list.
- The app (frontend): it still sends the two fields; they are simply ignored.

## v5.190.27 - JSON-LD can no longer end its own script block; the offline caches keep only real 200s (audit P2-11) - 2026-11-24

### Fixed

- **`<JsonLd>` wrote `JSON.stringify(data)` straight into a `<script>`.** A `</script>` or `<!--` in any text in the data (city and place names, translated copy, FAQ answers) would end the block and run what follows as page markup. `jsonLdString()` now writes every `<` as `\u003c`: read back as JSON it is the same data, and the source has no `<` left. Nothing else is changed, so ordinary text stays byte for byte as before. I rendered the prayer-time and Ramadan pages of every city before and after: the per-country hashes in `nonBdSsr.test.ts` are identical (so the known Canada and Morocco drift is unchanged, nothing new moved), and a full build found no page with a `\u003c` in it.
- **Two service-worker caches accepted status 0.** `quran-text` (the alquran.cloud translations) and `fonts-v2` listed `[0, 200]`. Status 0 is how an "opaque" cross-origin response looks: the worker cannot read its real status, so an error page could have been kept as content for 30 days (365 for fonts). The app fetches alquran.cloud with an ordinary CORS `fetch`, so its answers carry a real status; the fonts are same-origin and never opaque. Both now keep `[200]` only, like the other caches.

### Tests

- `jsonLd.test.ts` (4 cases: no `<` or `</script` left, same data read back, ordinary text unchanged, one script element rendered whatever the data says) and `swCache.test.ts` (no cache accepts status 0). Both failed before the change.

### Not changed

- Anything already cached on a device: those entries expire on their own; no cache name was changed.

## v5.190.26 - Zikr source links must be https (audit P2-7) - 2026-11-24

### Fixed

- **A suggestion's source link accepted any scheme.** `z.string().url()` allows `javascript:`, `data:` and `ftp:`, and the admin "edit a library item" schema had no URL check at all, only `min(1)`. All three zikr schemas (suggest, approve, edit) now use one validator, `httpsUrl()` (`validation/httpsUrl.ts`): the value must parse as an `https:` address with a host, no user name or password, and no whitespace or control characters (the URL parser quietly strips tabs and newlines). A suggestion may still leave the link empty; an edit may leave it unchanged but not blank it. The moon-sighting schema already required https and is unchanged.
- **The app only makes a link from an https address.** `utils/safeHttpsUrl.ts` is used where a stored link becomes an `href`: the zikr reference panel, both spots in the library list, and the admin request card (which still shows the raw text, so a reviewer sees what was sent). Anything else renders as plain text, which also covers links already stored before this change.
- **The suggest form says so.** A link that is not https now shows "The link must start with https://" (en + bn) before anything is sent or saved to the person's own list.

### Tests

- `httpsLinks.unit.test.js` (34 cases over the three schemas: `javascript:`, mixed-case `JaVaScRiPt:`, `data:`, `http:`, `ftp:`, protocol-relative, no scheme, credentials, space, newline; accepts https; empty/omitted rules); 29 failed on the old code. `safeHttpsUrl.test.ts` (same set on the frontend helper).

### Not changed

- Links already stored. No migration: a stored non-https link is simply shown as text, and an admin who edits that item must give an https link. I did not count how many exist (that needs a read of production, which I have not run).
- The built-in library links (all `https://sunnah.com/...`, `quran.com`, and so on).

## v5.190.25 - Request logging no longer records URLs, IP addresses, browsers or accounts (audit P2-2) - 2026-11-24

### Fixed

- **Production logged every request with `morgan('combined')`.** Each line carried the full URL (query string included, so receipt signatures and ids), the caller's IP address, the browser string and, behind a proxy, more. It is replaced by `requestLogger()` in `lib/logger.ts`: one JSON line for each request that ends with status 400 or higher, holding only `tag`, `ts`, `method`, the route pattern (`/api/salat/:date`, never the concrete URL), `status` and `ms`. Successful requests, CORS preflights and the health checks are not logged (the host keeps its own request log). The route is read when the headers go out, because Express has unwound its routers by the time the response has finished and the `/api/...` prefix would be lost.
- **`morgan` and `@types/morgan` are removed** from `backend/package.json` and its lockfile (76 lines removed, nothing else changed).
- **`/privacy` says it** (en and bn): the request log keeps only failed requests and only the kind of page, the result code and the time.

### Tests

- `requestLog.unit.test.js`, 3 cases (a failed request through a mounted router logs exactly six fields and none of the signature, email, id, IP, browser or uid; successes, preflights and health checks are silent; `app.ts` no longer mentions morgan). It failed on the old code. `errorLogging.unit.test.js` passes unchanged.

### Not changed

- The 5xx error log (`logServerError`), which already hashed the uid and logged only the route pattern.
- What the host (Vercel) keeps in its own request log. That is described on `/privacy` under the hosting provider and is outside this code.

## v5.190.24 - Naseeh: a cap on saving a Groq key, a deadline on every Groq call, numbers-only weekly stats (audit P2-5) - 2026-11-24

### Fixed

- **`PUT /api/ai/groq-key` had no limit.** Saving a key makes a call to Groq to test it, so the endpoint let any signed-in account check keys at our expense and from our address. New `groqKeyLimiter`: 10 per hour per user (MongoDB-backed), after sign-in and before validation.
- **Groq calls could wait for ever.** `callProvider` and the key test used `fetch` with no deadline; a stalled Groq held the function until Vercel's 30 s limit, twice (two models are tried in turn). Each call now has one 10 s deadline covering the reply body too (`AI_TIMEOUT_MS` overrides it, for tests); a timeout is treated like any provider failure and the static fallback shows.
- **The weekly muhasabah request took any JSON.** `stats` was `Record<string, unknown>`, cut to 800 characters and put into the model's prompt, a free-text channel past `sanitizeForPrompt`. It is now validated as the seven numbers and one date the app actually sends (`validation/muhasabahStats.ts`), unknown keys are dropped, and `getMuhasabahReport` applies the same allowlist again where the prompt is built.

### Tests

- `aiLimits.e2e.test.js`, 5 cases: the eleventh key save in an hour is refused and does not reach Groq (loads the app as production, since limiters are off otherwise); a Groq call that never answers ends with the fallback; a key test that never answers is a refusal; the stats schema accepts what the app sends and refuses text, nesting, huge numbers and long dates; the prompt carries only the allowed numbers. 4 of the 5 failed on the old code. The existing `ai.unit` suite passes unchanged.

### Docs (local only, `docs/ai-guardrail-policy.md` is gitignored)

- Brought in line with the code: the opt-in gate, the user's own key, the timeouts, the new limiters (`aiChatLimiter`, `groqKeyLimiter`, the natural-log route), the muhasabah allowlist, and the section that said no screen sends free text (the Naseeh question box and the natural-log note do; both are sanitized, wrapped, and capped).

### Not changed

- The 10 requests an hour per IP limiter on the whole `/api/ai` mount, and the 20 a day per user cap.

## v5.190.23 - Zikr suggestions are limited to five a day per person (audit P2-1) - 2026-11-20

### Fixed

- **`POST /api/zikr/requests` had no limit of its own.** Each call sends two emails (the review inbox and the requester) and the only cap was the 300-a-minute tapping limiter on the whole `/api/zikr` mount, so one signed-in account could send hundreds of emails a minute. A per-person limiter (`zikrRequestLimiter`, 5 per 24 hours, counted in MongoDB so it is one count across serverless instances) now runs after sign-in and before the body is checked or anything is saved or sent. A refused request creates no record and sends no email.
- Test: `zikrRequestLimit.e2e.test.js` loads the app as production (the limiters switch themselves off otherwise), sends six suggestions as one person (the sixth gets 429, only five are stored) and one as another person (accepted). It failed before the change.

### Not changed

- Whether the duplicate-hint queries in `submitRequest` (two full-collection reads) should be bounded; they are admin-sized collections and not part of this item.

## v5.190.22 - Encrypted fields: key id, owner binding, and a failed read no longer looks like "empty" (audit P2-3) - 2026-11-20

### Fixed

- **A note that could not be decrypted was treated as an empty day and saved over.** `decryptJson` returned `null` on any failure (wrong or rotated key, damaged value), and `cycle.service` then read `null` as "no data yet": the next save of that day (or of the body stats) wrote a fresh value on top of the unreadable one. `decryptJson` now returns `null` only for empty input and throws `FieldDecryptError` otherwise. Read-modify-write paths (`upsertDay`, `updateBodyStats`, backup export, admin authenticator secrets) fail loudly and leave the stored value untouched; screens that only display a value (`getSummary` days, `getBodyStats`, the saved Groq key) use `decryptJsonForDisplay`, which logs without the value and shows nothing.
- **Values are bound to their owner and field.** New values are written as `v2.<keyId>.<iv+tag+ciphertext>` with the owner and field as GCM additional authenticated data (`fieldContexts` in `fieldCrypto.ts`): a ciphertext copied onto another user, day or field does not open. The key id is a short hash, not the key.
- **A key can now be rotated.** `FIELD_ENCRYPTION_KEY` is the current key; `FIELD_ENCRYPTION_KEY_PREVIOUS` (comma separated) keeps retired keys readable. `npm run rotate:field-key` re-seals every field under the current key: a dry run by default, `--apply` writes, each write is conditional on the stored value being unchanged, unreadable values are counted and never touched. It has not been run against any database.

### Not changed

- **Existing stored values.** Values written before this version (no prefix, no binding) are still read, with any configured key, and become v2 the next time they are saved. Nothing was rewritten.
- **Rollback caveat.** Once a value has been saved as v2, code from before this version cannot read it. If this release is rolled back, notes saved in the meantime would show as empty on the old code.
- Receipts and log hashes already have their own domain-separated keys (`RECEIPT_SIGNING_KEY`, `LOG_HASH_KEY`, both optional); the item's request for separate keys is met by setting them in Vercel, which needs no code.

### Tests

- `fieldCrypto.unit.test.js` (round trip, owner/day/field binding, pre-v2 values, empty vs failure, wrong key, rotation), `fieldCryptoCycle.e2e.test.js` (an unreadable day or body stat is not saved over), `fieldCryptoRewrap.e2e.test.js` (dry run, apply, unreadable left alone, second run does nothing). The existing backup, projection and cycle suites pass with the new signature.

## v5.190.21 - A new account west of UTC no longer loses its first day of missed prayers (audit P1-16, one of three items) - 2026-11-17

### Fixed

- **The first day of a new kaza record is the person's own first day.** `ensureCaughtUp` created the debt record with the schema defaults: `since` = the server's UTC date and `lastAccrualDate` = UTC yesterday. For someone west of UTC who first opens the app in the evening, the UTC date is already tomorrow, so their first local day sat at or before the cursor and was marked "already swept": it was never counted as missed, even if nothing was logged on it. East of UTC the default happened to land one day earlier and was fine (a test pins that too). The record now starts from the client's own day: `since` = that day, cursor = the day before. A probe at UTC-5 counted 0 of the 5 prayers of day one before the fix and counts all 5 now.
- Tests: `salatFirstDay.e2e.test.js`, 3 cases; 2 failed on the old code (the third, UTC+6, passed and stays as a guard). The existing salat, sweep, excused-day and stats-reset suites pass unchanged.

### Also fixed: a flaky test

- **`emailHealth.e2e.test.js` failed about once in a thousand runs.** It checks that the public email-health answer never contains "535" (the refused-login code), but the answer includes a `checkedAt` timestamp whose milliseconds can read "535" (it did: `...:06.535Z`, which failed the Dependabot backend PR). The check now leaves the timestamp out and asserts it is a string. The endpoint was never wrong; only the test.

### Investigated, not changed (a decision is needed)

- **Salat is civil-dated while zikr is tracking-day-dated (`useSalatLog.ts` `localTodayStr` vs `TodayTimeline.tsx`).** This is deliberate and documented in the code ("Salat is CIVIL-dated (midnight boundary), NOT the Fajr tracking day"), and the sweep `today` the client sends is the tracking day (as the project notes require). The open question is whether Isha at 1 AM should count toward the day before. That is a fiqh-product decision for you, not something to change by default.
- **Two tabs double-flushing zikr.** Both tabs read and write the same `localStorage` key (`bustandeen_zikr_store`) and zustand's persist does not sync across tabs, so each tab's `pending` can overwrite the other's, and both can send the same persisted unsent batch. The second send is safe (same op id, the server replays it). The overwrite is the real risk: taps in one tab can be lost. The usual fix is to let one tab own the flush (Web Locks API or `BroadcastChannel`) and merge `pending` through `storage` events; it touches the counter and needs a browser test with two tabs, so it is left for its own change.

### Not changed

- Existing debt records: only new ones start differently.

## v5.190.20 - Three reads no longer load everything a person ever wrote (audit P1-14) - 2026-11-17

### Fixed

- **The debt history chart is summed by the database.** `getDebtHistory` loaded every `SalatDebtEvent` in the window (up to 3,650 days) and added them in memory for each bucket. One `$group` per day now returns at most one row per day; the weekly and daily buckets are built from those and are identical to a plain recount (a test recomputes them from the raw events for 7, 30 and 90 days, and asserts no event is loaded).
- **Kaza insights read only what they use.** `getKazaInsights` loaded the whole ledger as full documents, three times, on every call. It now selects `prayer missedDate paidAt`, returns plain objects and reads at most 20,000 units of each kind (the backup import's own limit). A test with 20,050 owed units confirms the bound.
- **Releasing debt for rest days looks only at units inside a rest interval.** `releaseExcusedDebt` runs on every salat read for anyone with a cycle logged and loaded every owed unit to check each one in memory. The query now asks only for units dated inside one of the intervals (one lower bound when there are more than 100), and a test confirms the filter and the result.
- **Fasting analytics read plain objects.** The two all-time reads of completed fasts return only their fields as lean objects.

### Reported findings that need no further change

- **The circle's "All time" tab (~357 queries)** is already done a few people at a time (`ALL_TIME_BATCH`, 8 at once, not all 51), so it no longer floods the database. The total query count is unchanged; a short cache would cut repeats but on serverless most requests land on a cold instance, so none was added.
- **3650-day history** is a valid choice of the chart's range; with the aggregate above its cost no longer grows with the number of events.

### Not changed

- Stored data and every number shown.

## v5.190.19 - A deleted donation is kept as a record, not erased (audit P1-13) - 2026-11-17

### Fixed

- **`deleteDonation` no longer destroys a financial record.** It did `findOneAndDelete`, leaving only an id in the admin log. It now marks the donation deleted (`deletedAt`, `deletedBy` = the admin's email) and keeps every other field. The `Donation` model hides deleted rows from every `find`, `findOne`, `findOneAndUpdate`, `countDocuments`, update, delete and `aggregate` unless a query opts in with `{ withDeleted: true }`, so lists, public totals, donor analytics, the backup export, the quarterly preview and the drift check all behave as if it were gone. A second delete, a verify or a reopen of a deleted donation answers 404.
- **Its transaction id is freed.** The unique index on `transactionId` (for pending and verified rows) would otherwise keep a mistaken entry blocking the donor's real transaction, which the old hard delete avoided. The live field becomes `DELETED-<id>` and the original is kept in `deletedOriginalTransactionId`. No index change.
- **A verified donation still comes off the public total once**, in the same transaction as the mark (P1-9).
- **Deleting the donor's account still unlinks and clears the IP of a soft-deleted donation** (`withDeleted`), so it stays the donor's data under the privacy page's rules.
- Tests: `donationSoftDelete.e2e.test.js`, 5 cases; all 5 failed on the old code. The existing admin sadaqah delete tests pass unchanged.
- **A test that broke with the calendar, fixed here.** `naseehPlan.e2e.test.js` sends "today" pinned to this week's Monday; from Thursday on that is more than two days back, and the live-clock bound on the client day (P0-3) answers 400. It passed on 17 and 18 November and failed on the 20th with no code change. The suite now switches the bound off, as the other suites that replay fixed days do; the bound itself is covered in `auditP0.e2e.test.js`.

### Not changed

- No way to undelete in the admin UI; the record is there for an owner to restore by hand or for an audit.
- Stored data: nothing is migrated; donations written before the field existed have no `deletedAt` and are treated as live.

## v5.190.18 - Lists that could grow without end now have limits (audit P1-12) - 2026-11-17

### Fixed

- **Zikr names.** The dropdown list stops at 200 names and the lifetime-total keys at 1,000 (`utils/limits.ts`). Removing a zikr keeps its total, so adding and removing names grew `zikrTotals` without end; a new name past either limit is refused with 409 and a clear message ("Your zikr list is full (200). Remove one to add another."), and a name already in the list is always fine. A batch of taps that would register a 201st name rolls back as a whole (it runs in a transaction), so counts are never half applied.
- **Friend requests waiting for an answer.** Each direction stops at 100. Anyone holding an invite link could fill someone's `pendingIncoming` without end; the check is part of the write (`pendingIncoming.99` must not exist), so it holds when requests overlap, and both sides of a request are written in one transaction. The message to a sender is honest and kind ("This person has many requests waiting. Try again later.").
- **Blocked people.** The list stops at 500, checked in the same write; blocking someone already on it still works.
- Tests: `growthCaps.e2e.test.js`, 6 cases; 5 failed on the old code. The existing social suites pass unchanged.

### Reported finding that needs no change

- **`SalatDebt.skippedRestDays`** is already bounded: it only holds real rest days at or after `since`, `since` cannot be earlier than 2000 (P1-7), the restore path keeps at most 5,000, and the sweep adds at most the days of one 31-day chunk at a time. No cap added.

### Not changed

- Stored data. An account that is already over a limit keeps what it has; the limit only stops further growth.

## v5.190.17 - Deleting an account clears what the privacy page says it clears (audit P1-11) - 2026-11-17

### Fixed

- **The sign-in record is deleted last.** `purgeAccountData` removed the `User` in the same parallel batch as everything else, so a failure elsewhere could leave the person's data behind with no account to delete again from. Now the user row goes after everything else has succeeded; a failed attempt leaves the account in place and deleting again finishes the job (every step can be repeated).
- **The network address saved with a donation is cleared.** A donation record stays "for accountability, with the details you entered on the form" (the privacy page says so), unlinked from the account. The address was never typed on the form, so it is now set to null along with the unlink.
- **Partner links to the deleted account are removed.** Another person's cycle profile that named this account as partner kept `partnerUid` and `partnerSyncEnabled: true`. Both are cleared on deletion.
- **A sign-up still waiting for its confirmation link for the same email is deleted.** Those rows expire by themselves, but need not wait.
- **The privacy page (en + bn) says so:** the donation address and the partner link are now in the deletion paragraph.
- Tests: `accountDeletion.e2e.test.js`, 4 cases; all 4 failed on the old code.

### Reported, kept as policy and NOT changed here

- **Donor email and phone stay on a donation.** The tracker listed them, but the privacy page already tells people the donation record is kept with the details typed on the form, and P1-13 (financial records) is where retention is decided. Not changed without that decision.
- **The support mailbox mirror (`MailboxMessage`) and free text inside feedback messages** can contain a person's email or words. They are matched by address or text, not by account, and the privacy page promises "anonymous notes" only for feedback records. Left as is; a decision is needed on whether deletion should also remove mailbox copies for that address.
- The deletion is not one database transaction: it spans around thirty collections and runs them in parallel by design. The last-step order above is what makes a retry safe.

### Not changed

- Stored data of existing accounts. Only future deletions behave differently.

## v5.190.16 - A retried write is recognised on every route that can be retried (audit P1-10) - 2026-11-17

### Fixed

- **Every kind of answer is recorded, not just `res.json`.** The op record was only written from a hooked `res.json`. A handler that answered with `res.send`, `res.sendStatus` or `res.end` left the op "in progress": the retry got 409 `op_in_progress` for a minute and then, the claim being treated as abandoned, ran the write a second time. Recording now also happens when the response finishes through `res.end` (which `send` and `sendStatus` use), before it is sent, and a body-less first answer is replayed as just its status.
- **An op id cannot be reused on another route.** The record keeps the route, but a duplicate id only looked at the user and the id, so an id reused on a different route replayed the first route's answer for the second request. It is now refused with 422 `op_id_reused`.
- **Five writes that ignored `X-Client-Op-Id` now honour it:** `PATCH /api/salat/debt/adjust`, `POST /api/hifz/next`, `POST /api/hifz/entries`, `POST /api/hifz/review` and `PUT /api/zikr/day`. Their handlers run in one transaction with the op record (`runIdempotent`, as P0-5 did for zikr and Quran), so a failure leaves nothing behind and the retry runs the whole write once. Without the header they behave as before.
- Tests: `idempotencyGaps.e2e.test.js`, 7 cases; 6 failed on the old code (three non-JSON answers, route reuse, kaza adjust, hifz next); the zikr day case passed once its fixture was valid and stays as a guard.

### Not changed

- Clients: the app still sends the op id only from the offline outbox and the zikr flush. These five routes are ready for it; no frontend change was needed for the fix itself.
- Stored data.

## v5.190.15 - Friend, rename and sadaqah totals change together or not at all (audit P1-9) - 2026-11-17

### Fixed

- **Accepting a friend is one transaction with a real cap.** `acceptRequest` read both friend lists, checked `MAX_FRIENDS`, then ran two separate writes. Two people accepted at once both passed the check and took the 50th place (a probe: two accepts at once left both `ok`), and a failure between the two writes left one side a friend and the other not. Both sides now change in one transaction, and each side takes the new friend only while `friends.49` does not exist yet, so the limit holds under overlap; the person who did not fit stays in `pendingIncoming`, not lost.
- **Renaming a zikr is one transaction.** The name, the lifetime total and every daily bucket moved with separate writes (user save, then `bulkWrite`, then `deleteMany`); a failure part-way left the name changed and the history under the old one. They now move together, and an increment racing the rename conflicts with it and reruns instead of landing on the old name.
- **Sadaqah decisions and the public total change together.** `verifyDonation`, `reopenDonation` and `deleteDonation` claimed the donation and then adjusted `DonationStats` in a second write; a failure between them left a verified donation out of the public total (or a deleted one still in it). Claim and total are now one transaction (the email still goes after commit). `publishQuarterly`, `unpublishQuarterly` and `deleteQuarterly` read the shared stats document, changed it and saved it: in a transaction, two at once conflict and the later one reruns, so neither quarter overwrites the other.
- **New read-only check, `npm run audit:donation-stats`:** compares the cached public totals with the verified donations behind them and prints the difference (amounts and counts only, no donor data). Not run on production. This stands in for the nightly reconcile job the tracker mentioned: it reports, a person decides.
- Tests: `countersAtomic.e2e.test.js`, 8 cases; 4 failed on the old code (friend cap, friend half-write, rename half-write, verify half-write). The two quarter publishes at once and the Quran case passed before and stay as guards.

### Reported finding that no longer holds

- **Quran profile (`addAyatReading`)** was listed as a read-change-save race. Since PR 323 (P0-5) the read-ayat route runs in a transaction, so two overlapping requests conflict on the profile and the later one reruns. Eight read-ayat requests at once now give `currentAyah` 80, `surahCounts` 8 and 80 ayat in the day, which a test pins. No change made.

### Not changed

- Stored data. No nightly job was added; the check above is a script.

## v5.190.14 - Only one cycle can be open at a time, even when two requests arrive together (audit P1-8) - 2026-11-17

### Fixed

- **A partial unique index allows one open cycle per person.** `startCycle` asked "is a cycle open?" and then created one, with nothing stopping two requests at once (a double tap, two devices, an offline replay) from both passing the check and leaving two open cycles (a probe: six starts at once on different days made six). The new index `one_open_cycle_per_user` on `{ userId, endDate }`, restricted to `endDate: null`, makes the database refuse the second. It is keyed on `(userId, endDate)` rather than `userId` alone so it is a distinct index that `npm run sync-indexes` lists (the plain `userId` index already exists and would hide it).
- **The service turns the refusal into an answer.** `startCycle` and the reopen path of `editCycleLog` catch the duplicate key and reply "A cycle is already active" (or "A cycle already starts on that date"), instead of a 500. Starting the same day twice at once used to hit the existing `{userId, startDate}` index and crash the same way.
- **A restore keeps one open cycle.** A backup file (version 2 or 3) with several open cycles keeps the most recent one open and leaves the others out (counted in `counts.skippedRows`), so the restore does not fail on the new index.
- **New read-only count, `npm run audit:open-cycles`** (add `-- --list` for uids only): how many accounts already have two or more open cycles. The index cannot be built while one exists. Not run on production.
- Tests: `cycleOpenOnce.e2e.test.js`, 7 cases; 4 of the first 5 failed on the old code. Full backend suite passes.

### Takes effect when the index is applied

The code answers cleanly either way, but the guarantee comes from the index, which only exists on the live database after `npm run sync-indexes -- --apply`. That changes production and needs Istiak's yes, after `npm run audit:open-cycles` shows no account with two open cycles. Until then the race window is as it was.

### Not changed

- Stored data.

## v5.190.13 - Restoring a backup checks the file first and is all or nothing (audit P1-7) - 2026-11-17

### Fixed

- **A restore is one transaction.** `importBackup` now runs the whole import inside `runInTransaction` (the P0-5 helper), version 2 and 3 alike. Before, the Kaza ledger was replaced with `deleteMany` then `insertMany`, with nothing around it: a file with two units for the same prayer and day passed validation, hit the unique index AFTER the delete, answered 409 and left the account with the new debt counter and part or none of its units (a probe showed `owed.fajr` going from 7 to 1 while the units insert failed). A failure anywhere now puts everything back as it was, day rows included.
- **Dates must be real days.** `2026-02-30`, `2026-13-01`, `not-a-date`, a 2,000-character string, or a day before 2000 or beyond any "today" on earth are left out for salat, fasting, adhkar, Quran, hifz, Naseeh plans, cycle rows, reset history and fresh starts. Only the shape was checked before (and for most areas not even that).
- **The Kaza counter of a file is made safe before it replaces the stored one.** `owed` per prayer must be a whole number from 0 to 1,000,000 (negatives, fractions and 99 billion are reset to 0); `since` and `lastAccrualDate` must be real days from 2000; a cursor ahead of the newest possible yesterday is pulled back to it (otherwise the sweep stops for good, as in P0-3); a cursor more than a day behind `since` is moved to just before it; `skippedRestDays` keeps real days only (at most 5,000). Units and events with an unknown prayer (`witr`), a bad day or a repeat of a prayer/day are dropped. The counters themselves are NOT recomputed from the unit rows: they also hold adjustments no row shows (the setup estimate, "set exact count"), so recomputing would silently lower a real debt.
- **Zikr totals** (`totalCount`, per-type totals) must be whole numbers up to 1e12. `1e999` is valid JSON and parses to Infinity; it was stored.
- **Skipped rows are counted.** The import answer gains an optional `counts.skippedRows` (older clients ignore it).
- Tests: `backupHostile.e2e.test.js`, 9 cases; 7 failed on the old code. The existing backup round-trip suite passes unchanged.

### Not changed

- Stored data. Only what a FUTURE import accepts changes; no account is migrated or recalculated.
- A very large restore is now one longer transaction (Atlas allows 60 s; the file is capped at 20 MB and 20,000 days, 50,000 events).

## v5.190.12 - Signing out no longer throws away what is still waiting to be saved (audit P1-6) - 2026-11-17

### Fixed

- **The sign-out dialog says what would be lost, and offers to save it first.** Signing out wiped the zikr counts, the offline salat queue and the offline sync queue (`App.tsx` `onUser(null)`), and the dialog only said "Any unsynced counts will be lost" whether or not anything was waiting. It now reads what is waiting (zikr taps in `pending` and in an unsent batch, queued prayer updates, other offline changes of the signed-in account; the demo and other accounts' ops are ignored) and, when something is, shows it: "Some of your changes are not saved to your account yet: 12 zikr counts, 2 other changes. If you sign out now, they will be lost."
- **"Save them, then sign out"** sends the zikr taps, replays both outboxes (waiting at most 8 s, and stopping when the network is still out) and signs out only when nothing is left. If something could not be sent it says so and offers "Try saving again", "Sign out anyway" or Cancel. When nothing is waiting the dialog is the same two buttons as before, with a calmer message ("Everything is saved to your account...").
- New `utils/signOutSync.ts` (`summariseUnsynced`, `syncBeforeSignOut`), the sign-out steps moved into `doSignOut` in `Navbar.tsx` unchanged, and 9 new strings (en + bn).
- Tests: `signOutSync.test.ts`, 6 cases (counts per source and per account, a full sync, offline gives up after one try without looping, a hanging request does not wait for ever). The dialog itself has no component test (the project has no DOM test setup) and was not driven in a browser: a signed-in account is needed to reach the unsynced state.

### Not changed

- Stored data. Sessions that end by themselves (expired token, disabled account) still clear the queues: there is no token left to send them with, and no dialog to warn in.
- The 401/403 sign-out in `App.tsx` for a disabled account is untouched.

## v5.190.11 - Offline changes are kept when the server is busy, not dropped (audit P1-5) - 2026-11-17

### Fixed

- **The salat outbox no longer drops a tap on a temporary error.** `replaySalatOutbox` treated every error except "no network" as final: a 401 while the token refreshed, a 429 under load or a 503 during a deploy removed the queued prayer update for good. It now keeps the tap and the ones behind it (order is preserved) on 401, 403, 408, 425, 429 and 5xx, and tries again by itself after 30 s, 60 s, 2 min and so on up to 15 min, respecting `Retry-After`.
- **The shared sync outbox (fasting, Quran, Rayhanah, adhkar, zikr Log counts) keeps 401, 403 and 429 too.** It already held 409 and 5xx; 401, 403 and 429 fell into the "rejected for good" branch and were dropped. Same rule list now, same backoff (it used a fixed 30 s), and a counter on each op (`attempts`) records how many tries it has had.
- **It is no longer silent.** After a second failed try in a row a calm message says some changes are not saved yet and are kept on this device (`common.outboxStuck`, fixed toast id, en + bn); it goes away when the queue drains. A prayer update the server refuses for good, which used to vanish without a word, now says so (`common.salatUpdateDropped`).
- **A write that can never go through cannot block the queue for ever.** An op older than 14 days is dropped (and listeners are told), the same way a 4xx is. Other 4xx answers (400, 404, 422...) still drop at once, so a bad write never holds the rest.
- New `utils/outboxRetry.ts` (retryable statuses, backoff, 14-day limit) and `utils/outboxStatus.ts` (the messages) are shared by both outboxes.
- Tests: `salatOutbox.test.ts` and `syncOutbox.test.ts` gain 36 cases for the retry rules, the backoff timing, Retry-After, the stuck message, the 14-day limit and the drop-for-good path; 24 of them failed on the old code. Two older fixtures that used `queuedAt: 1` as "an old op" now use the current time, since a 1970 op is rightly dropped now.

### Not changed

- Stored data. The server is untouched. The zikr counter's own batch (`useZikrStore.flush`) already kept 401/409/429/5xx and is not part of this change.
- No persistent badge: the "not saved yet" state is a toast, not a permanent indicator in the layout. That would be a design change.

## v5.190.10 - The missed-prayer sweep can no longer lose a window of debt (audit P1-2) - 2026-11-17

### Fixed

- **The day-rollover sweep moves its cursor only together with its work.** `ensureCaughtUp` set `lastAccrualDate` to yesterday FIRST, then read logs, saved them as `missed`, inserted events and kaza units, and added to `owed`. A timeout or error after the claim lost that whole window of debt for good (the next call saw nothing to sweep), and a failure part-way could leave logs saying `missed` with no debt behind them. The sweep now works in chunks of 31 days (`SWEEP_CHUNK_DAYS`), each one a transaction: the cursor compare-and-set, the log saves, the events, the kaza units and the `owed` increment land together or not at all. A failure rolls the chunk back and the next request resumes at the same day; a timeout between chunks keeps every finished chunk. Two concurrent sweeps conflict on the debt document, the later one reruns, finds the cursor moved and counts nothing.
- **A failed kaza-unit write is no longer swallowed.** `KazaUnit.insertMany(...).catch(() => {})` hid every error, not just duplicate keys. Units are now written with upserts (`$setOnInsert`), so a unit that already exists is left alone and a real error fails the chunk.
- **Restoring rest days is one transaction per day.** `restoreUncoveredDays` claimed a day with `$pull`, then saved the log, then counted it; a failure in between lost the day. The claim, the log and the debt now land together.
- **A failed sweep no longer turns the salat screens into errors.** `ensureCaughtUpOrLog` (used by the salat routes and Naseeh insights) logs the failure and carries on with what is stored; the cursor did not move, so the next request retries. `ensureCaughtUp` itself still throws, for tests and callers that want it.
- Shared helper `runInTransactionRetryingDuplicates` (P1-1's duplicate-key rerun) now lives in `utils/transaction.ts`.
- Tests (`salatSweep.e2e.test.js`, 9 cases; 5 failed on the old code, the other 4 are concurrency and data-kept guards): a failure leaves cursor, logs, events, units and debt untouched and a retry counts once; a 100-day gap fails in chunk 2 and resumes without counting a day twice; a failed unit write is not swallowed; a failure on the last step rolls back everything; six parallel sweeps count a window once; a screen request answers 200 when the sweep fails; a failed restore keeps the day remembered.

### Not changed

- Stored data. Nothing is migrated or recalculated. Accounts that already lost a window keep their numbers; finding them is a separate read-only count (not run, not part of this release).

## v5.190.9 - Two taps at once can no longer count a missed prayer twice (audit P1-1) - 2026-11-17

### Fixed

- **A prayer status change is now one transaction.** `updatePrayerStatus` read the day's log, changed it, saved it, then moved the kaza debt by comparing the OLD status with the new one. Two requests at once (a double tap, two devices, an offline replay) both read "not missed", both saved, and both added a unit to the debt: 8 identical "missed" taps left an owed count of 6. The log save, the debt change, the event and the itemised kaza unit now run in one transaction (the P0-5 helper). Two requests on the same log conflict on the write; the later one reruns from the start and sees what the first stored, so the debt moves once, and only when the stored status really changed.
- **Creating the day's log no longer races to a 500.** Two requests creating the same day at once hit the unique index and the loser answered 500. A duplicate key now reruns the transaction (up to 3 times), which finds the log the winner made. `getOrCreateLog` does the same when used outside a transaction. `updateNafl` uses the same guard.
- **A failed debt update no longer leaves the log changed.** Before, the log saved first and a later failure left the status and the debt out of step.
- Tests (`salatRace.e2e.test.js`, 5 cases, all 5 failed on the old code: debt 6 instead of 1, duplicate-key errors, log changed after a failed debt write).

### Not changed

- Stored data: nothing is migrated and existing debts are not recalculated. An account that already double-counted keeps its number; the existing "set exact count" and restore tools still correct it.
- The missed-prayer sweep (`ensureCaughtUp`) is P1-2 and is untouched.

## v5.190.8 - Zikr counts are no longer dropped without a word (audit P1-4) - 2026-11-17

### Fixed

- **A day rollover no longer throws away the taps not yet sent.** `checkAndResetIfNewDay` cleared `pending`, `untimed` and `tapSpan` the moment the tracking day changed (Fajr by default). Taps made in the last 800 ms of the day, or while offline, were gone with no error. The unsent taps are now staged as a batch counted on the day that just closed (midday anchor of that day, `today` set to it) and sent; a gap longer than yesterday files under yesterday, the oldest day the server takes. If an earlier batch is still stuck (only one can wait), the new taps carry into the new day: one day off rather than lost.
- **A wrong device date no longer discards the batch.** The server refuses an impossible day with 400 `client_day_mismatch` (P0-3). The app treated every 400 as delivered, so the taps vanished. They now go back into `pending` (amounts, untimed part and tap times merged with anything tapped meanwhile), the person sees the existing device-date message, and the next tap sends them under the right day. No retry timer runs while the clock may still be wrong.
- **Any other 400 is no longer silent.** The batch cannot be kept (it would block every later count), so a toast now says how many counts could not be saved and points to Log counts. New string `common.zikrBatchDropped` (en + bn).
- Tests (`useZikrStore.rollover.test.ts`, 8 cases, 7 failed on the old code; `useZikrStore.deviceDate.test.ts` updated to the new behaviour).

### Not changed

- Anything already stored. No migration. 401/409/429/5xx still keep the batch and retry as before (outbox retry rules are P1-5).

## v5.190.7 - Closing the tab no longer risks counting zikr twice (audit P1-3) - 2026-11-17

### Fixed

- **A zikr batch is saved to the device, with its op id, before it is sent.** When the tab closed, the app first forced the OLD state to disk (the taps still waiting in `pending`), then moved them into the in-flight batch and sent it with `keepalive`. That second save goes through the 400 ms debounce, so the page was usually gone before it ran. The request still reached the server, but on the next visit the taps were back in `pending` with no op id and were sent again under a new one, so they counted twice. The batch is now written to localStorage in the same step that creates it, before the request leaves; a reload resends it under the SAME op id and the server recognises the repeat (T2.3).
- A test (`saves the batch with its op id to localStorage before the request leaves`) fails on the old code.

### Not changed

- A batch the server rejects with 400 is still dropped (P1-4). No stored data is touched and nothing is migrated.

## v5.190.6 - Buttons now say what they show (WCAG 2.5.3 Label in Name) - 2026-11-16

### Fixed

- **A button's accessible name now contains its visible text.** People who use voice control say the words they see ("click 10"), and screen-reader users hear a name that matches the screen. These controls had an `aria-label` that did not contain what is drawn on them, which axe 4.14 flags as `label-content-name-mismatch` (it failed Dependabot PR 320):
  - Home and Naseeh zikr chips: "Count Astaghfirullah, target 100" is now "Astaghfirullah 100 target, tap to count"; the add action reads "Astaghfirullah +100, tap to add".
  - Salat and Fasting week strips: "Select Tue, Nov 10" is now "Select T 10 (Tue, Nov 10)", with the weekday letter and number the button shows. A real space now sits between the two (invisible, axe joins child elements without one and read "T10").
  - Journey overview cards: the link no longer replaces its text with `aria-label="Open Salat analytics"`; a screen-reader-only lead-in "Open Salat analytics." comes first, then the card's own text.
  - Settings reset and delete rows: the name starts with the visible word, "Delete: All salat logs" (and "Reset", "Remove").
- English and Bangla strings changed for `home.quick.zikrAdd`, `home.quick.zikrOpen`, `salatTracker.selectDay` and `fasting.selectDay`.

### Tests

- The e2e axe helper now enables `label-content-name-mismatch` explicitly. axe 4.13 ships it switched off, so without this nothing on `main` would catch a regression until the axe bump lands. Checked that the rule fires on the old label shape and passes the new one.
- The two e2e locators for the zikr chips use the new names. All 162 e2e tests pass, also with `@axe-core/playwright` 4.14.0 installed locally (not saved), which is what Dependabot PR 320 brings.

### Not changed

- No stored data is touched and nothing is migrated.

## v5.190.5 - Read-only count of accounts pushed into the future (audit P0-3 repair, step 1) - 2026-11-16

### Added

- **`npm run audit:future-accrual`** (backend): a READ-ONLY report of what the unbounded client "today" left behind before v5.190.1. It counts accounts whose `SalatDebt.lastAccrualDate` is after the server's UTC date (with the furthest date and how many days ahead each is), the impossible rows the missed-prayer sweep wrote for those days (debt events and their `delta` sum, kaza units, salat logs), and accounts that have such rows but a normal cursor, which a repair keyed on the cursor alone would miss. `-- --list` also prints the affected uids (uids only).
- It uses only counts, aggregates and finds, so it writes nothing, and it prints the cluster host and database it will read (never the credentials) before reading. `backend/.env` points at the live database: run it there only with the owner's yes. The repair itself is not written yet; it will be designed from this count, dry-run first.
- Tests: `futureAccrual.e2e.test.js` (cursor boundary, real days near the boundary are not counted, rows without a future cursor, uid listing, nothing written).

### Not changed

- No app behaviour changes, no stored data is touched and nothing is migrated.

## v5.190.4 - A wrong device date now tells you so (audit P0-3, app side) - 2026-11-16

### Fixed

- **The app now says so when the date on the device is wrong.** Since v5.190.1 the server refuses a "today" that no place on earth can have right now (a phone clock days off, or a forged date). The app showed nothing for that 400: reads came back empty and saves quietly did not happen. It now shows one calm message, in English or Bangla, asking the person to set the date and time to automatic. It appears once however many requests fail at the same time.
- The 400 for this case carries `code: 'client_day_mismatch'` (the `details` message is unchanged), so the app does not have to match English text. Every other 400 is unchanged and shows nothing new.
- The zikr flush uses `fetch` rather than the shared axios client, so it reads that code itself. It still drops a batch the server rejects (that is P1-4, not changed here); the person now at least sees why.

### Tests

- Backend `clientDayCode.unit.test.js`; frontend `api.deviceDate.test.ts` (shown once, silent for other 400s, en and bn strings exist) and `useZikrStore.deviceDate.test.ts`.

### Not changed

- No stored data is touched and nothing is migrated.

## v5.190.3 - validate() hands controllers only what the schema names (audit P0-10) - 2026-11-16

### Security

- **`validate()` now replaces `req.body` with the parsed body instead of merging into it.** Merging kept every key the schema strips, so a controller that spreads or assigns the body could write fields the schema never allowed. The one real case: `PATCH /api/admin/zikr-requests/library/:id` did `Object.assign(item, req.body)`, so a Servant could also set `addedBy`, `requestId` or `category` on a library entry through this route. It now applies only the eight fields its schema names. Parsed values (trim, coercion, defaults) reach controllers exactly as before. A schema with no `body` leaves the request body untouched.

### Checked

- Before the change, every `validate(schema)` route (142, 115 with a body schema) was compared with the keys its controller reads, and the 18 handlers that pass the body whole to a service were read by hand. No handler reads a key its schema does not name; the email-keyed rate limiters read `body.email`, which both of their schemas name.
- Tests: `tests/validateBody.e2e.test.js` (a dropped key, parsed values, no-body schema, invalid body, and the library edit).

### Not changed

- No stored data is touched and nothing is migrated.

## v5.190.2 - Zikr and Quran saves are all-or-nothing (audit P0-5) - 2026-11-16

### Fixed

- **A retry after a failed zikr or Quran save no longer counts twice.** `POST /api/zikr/increment`, `/api/zikr/increment/batch`, `/api/quran/read` and `/api/quran/read-ayat` wrote several collections one after the other (day bucket, lifetime totals, new type names, the Quran day log and profile) and recorded the `X-Client-Op-Id` result last, outside any transaction. If the request failed with a 5xx part-way, what was already written stayed, the claim was released, and the app's retry added the same taps again. These writes and the `ClientOp` record now run in one MongoDB transaction: a failure rolls everything back and the retry counts once. Requests without an op id are atomic too.
- Concurrent flushes of one user (two tabs) can now conflict inside a transaction; the conflicting one is run again automatically, so all of them still apply.

### Changed

- `utils/transaction.ts`: `runInTransaction` and `afterCommit`. Mongoose is set to `transactionAsyncLocalStorage`, so queries inside the callback join the transaction without passing a session. Analytics events (`ZikrEvent`) and the daily-activity counter run after the commit and can no longer abort it.
- `middleware/idempotency.ts`: `runIdempotent(res, fn)` writes the op record inside the handler's transaction; the response hook skips its own write once that is done. Routes that do not use it behave as before.
- Tests: every suite's `MongoMemoryServer.create()` now starts a one-node replica set through a jest `moduleNameMapper` shim (`tests/support/mongoMemoryReplSetShim.js`); no test file changed. New: `tests/transactions.e2e.test.js`.

### Not changed

- No stored worship data is touched and nothing is migrated. Production runs on Atlas, which is already a replica set. `naturalLog.service` still calls the zikr and Quran services outside a transaction (it is not an idempotent route); to do under P1-9.

## v5.190.1 - Security and data-safety fixes from the 2026-11-16 audit (Phase 0) - 2026-11-16

### Security

- **`validate()` now gives controllers the parsed query values.** Express 5 re-parses `req.query` on every read, so `Object.assign(req.query, ...)` changed a throwaway object and Zod's coercions, defaults and transforms never reached a controller. The parsed values are now defined on the request. Query keys a schema does not name are still passed through unchanged.
- **Naseeh `?phrase=0` no longer reaches the model.** The controller read the raw string `"0"` as truthy while the rate limiter only counted `"1"`, so `GET /api/naseeh/pattern-insights?phrase=0` and `/kaza-plan?phrase=0` could call the model outside the daily AI limit. Both now read the same boolean.
- **A client "today" must be possible right now** (`validation/clientDay.ts`). It has to be within 2 days back and 1 day ahead of the server's UTC date, or the request gets a 400. Applies to every `today` field in the salat, zikr, quran, fasting, hifz, insights, social, stats and naseeh schemas; `GET /api/analytics/streak`, its pause and resume routes, and `GET /api/zikr/summary` are now validated too. Before, `?today=2099-01-01` (or a wrong phone clock) made the missed-prayer sweep write rows for every day until then and left the cursor in the future, and "Correct a day" measured its 30-day window from the client's own `today`.
- **Writes the app replays from an offline queue** (zikr increments, Rayhanah cycle start) are bounded on the future side only, since their `today` was true when the write was made.
- **`ensureCaughtUp` never claims a cursor past the latest possible day**, whatever its caller passes.
- **Open redirect closed.** `/ar//evil.com` produced `Location: //evil.com`; redirect targets built from the request path are now reduced to a single leading slash (`sameSitePath`).
- **Dev auth bypass in `POST /api/auth/verify`** uses the same guard as the middleware (`devAuthBypassAllowed`), so it is off on every Vercel deployment.

### Fixed

- **Zikr: a failed day-bucket write no longer adds to the lifetime totals.** A bare `catch {}` hid every error, and the totals were still incremented. Only the duplicate-key race on a day's first bucket is retried; any other error fails the request, after the totals earned by earlier items in the same batch are written.
- `GET /api/insights/...` treated a `timezoneOffset` of 0 (UTC) as missing once the offset arrived as a number.

### Dependencies

- Backend: `mongoose` 9.11.2 to 9.11.4 (GHSA-gg4r-jv3p-qx3c, GHSA-8332-j7wj-wjw4, GHSA-wr5m-5jph-8m96, GHSA-6972-9mcm-vhwj) and `body-parser` 2.3.0 to 2.4.0 (GHSA-27r3-jxmh-p828). Both were failing the CI audit gate.
- Frontend (lockfile only): `follow-redirects` 1.16.0 to 1.16.3 (via axios; GHSA-q3jh-wrc6-jgq8, GHSA-8r9p-f939-6h3c, GHSA-mrwp-f3q8-3g9p) and `re2js` 2.8.6 to 2.10.0 (via firebase; GHSA-gg6h-894w-4m9c).
- CI runs on Node 24.21.0 exactly: the prerendered prayer-time pages take their timezone rules from Node, and a newer runner version changed the Canadian pages against the `nonBdSsr` snapshot.

### Not changed

- No stored worship data is touched by this release, and nothing is migrated. An account whose missed-prayer cursor is already in the future is not repaired here.
- A retry after a server error part-way through a multi-collection write can still count twice (audit P0-5, needs transactions).

### Tests

- `backend/tests/auditP0.e2e.test.js` (new): parsed query values, the allowed "today" window, a far-future `today` refused before the sweep, the sweep cursor clamp, a forged "Correct a day" window, an old `today` on a replayed zikr write, totals unchanged after a failed bucket write, the redirect, the bypass guard.
- Ten suites that replay fixed calendar dates switch the live-clock bound off with `setClientDayBoundForTests(false)` (throws outside `NODE_ENV=test`).

## v5.190.0 - Journey page, reset tracker, calendar download options, suhoor and iftar on Prayer Times - 2026-10-18

### Added

- **Journey page** (`/journey`, menu between Settings and Naseeh): one overview card per area (Salat, Zikr, Quran, Fasting) since its last fresh start, each linking to its analytics, then the **reset tracker**: how many times each area was started fresh, the Kaza debt resets and the uses of "Reset all stats", with dates (3 shown, "Show all"). Entries made by Reset all carry a "Reset all" tag.
- **Journey tab** on Zikr, Quran and Fasting analytics (Stats / Journey switch): the area's overview card and its own reset tracker. Salat's existing Journey tab gains two trackers: Salat fresh starts and Kaza debt resets.
- **Kaza debt reset in the main Settings** (Fresh start card), as its own row: it is never part of "Reset all stats" (the debt records prayers owed). The button and confirm are one component (`KazaDebtReset.tsx`) shared with Salat settings.
- Backend: `GET /api/stats/resets` now returns `kaza` (a log of Kaza debt resets, `User.statsResets.kaza`, written by `salatDebt.service resetDebt` with `owedBefore`) and an `all` flag on every entry. New Reset-all entries store `all: true`; older ones are recognised by the one `resetAt` instant shared by all four areas. Nothing is migrated; Kaza debt resets before this version were not logged and are not counted. Backup v3 keeps `all` and the kaza log.
- **Suhoor and iftar on the Prayer Times arch**: "For today's fast" until Maghrib, then "For tomorrow's fast", with the same times as the Ramadan page (sehri is its own time, e.g. Fajr - 3 min in Bangladesh; iftar is Maghrib with the country's calibration).
- **Calendar download**: a Weekend section (on by default, the screen's weekend days, editable; off = no shading and no weekend in the guide), a Side column section with "Lines for notes" (on by default, in both Events and Blank layouts) and "Guide" (off by default: which number is which calendar, only with two or more calendars, and the colours on the sheet).
- **Hijri as the main calendar**: its day numbers use the heading font (El Messiri), on screen and in the PDF, so the switch is seen.
- **Next 3 months** on the calendar screen replaces "Next 30 days" (which repeated "This month"): the three months after the one on screen, each under its own heading.

### Changed

- **Library: "Islamic calendar" is now "Bustandeen Calendar"** (it also carries English, Bengali, holidays and national days).
- **The moon line** ("dates that depend on the moon may differ by a day") left the printed sheets and the year at a glance; it is in the "Before you save" notice, shown with the Maghrib and Umm al-Qura lines only when the Hijri calendar or Islamic days are in the download.
- **"This month" on the sheet and screen** is left out when nothing is listed (all includes off), and its empty line says "No special days" or "No holidays" only for what is listed: "holidays" is named only when government holidays are on.
- **Home: every special-day card sits under the arch** in all three layouts (the Friday hour and al-Kahf cards were below Today's goals in Compact and Minimal).
- **Settings sync**: the Appearance mode (`bustandeen_theme_mode`) now syncs across devices, applied on pull. Other unsynced keys are device-only by design (location, reader zoom, volume, caches).

### Fixed

- **Home arch, ʿIshāʾ after Islamic midnight** said "Ends at Fajr, 04:41 AM" under "Current: Isha". It now says "Best time has passed, still valid until 04:41 AM", and the Next line drops its "(in 3h 53m)" when it repeats the countdown above it.
- **Salat Journey info** said a new phase starts at a Kaza debt reset; phases start at a Salat fresh start.

### Tests

- Backend `statsReset.e2e.test.js`: Reset all marks its entries, legacy Reset all found by the shared instant (and not when one area's instant differs), a Kaza debt reset is logged with `owedBefore` and changes no worship document.
- `utils/resetTracker.test.ts` (new), `utils/calendarPrint.test.ts` (empty-month wording, weekend and side-column defaults).
- e2e `calendar-print.spec.ts`: nothing included + English only (no This month, no guide, no moon line, lines, weekend shaded), national days only (no "holiday" wording, weekend off, guide on), Hijri-first heading font, moon line only in the notice; `calendar.spec.ts`: Next 3 months.

## v5.189.0 - Three printable Ramadan sheets, in colour or black and white - 2026-10-18

### Added

- **R2-R4: every Ramadan calendar (527 cities worldwide, the 64 Bangladesh districts and their towns, en + bn) and the app's sheet for any saved place now print one of three A4 sheets**, as approved in the prototype `docs/design/ramadan-print-sheet.html` (2026-10-17):
  1. **Timetable**: fast, date, weekday, suhoor ends, iftar (Maghrib), a star on the fasts after the odd nights of the last ten (21, 23, 25, 27, 29), the dashed "if Ramadan has 30 days" row, and two side blocks: the **Laylat al-Qadr duʿā** (Arabic copied verbatim from the Ibn Majah 3850 / Tirmidhi 3513 matn, transliteration, meaning; Tirmidhi 3513 Sahih (Darussalam), Ibn Majah 3850) and **Zakat al-Fitr** ("before the Eid prayer", Bukhari 1503, the expected Eid dates; Bangladesh: Islamic Foundation's 1447 amounts, Tk 110 to Tk 2,805 per person, announced 25 Feb 2026, with the source, until the 1448 amounts are announced; elsewhere "ask your masjid").
  2. **Timetable + checklist**: the same times with boxes for the five prayers, tarawih, nafl and a column for Quran pages.
  3. **Ramadan checklist**: name, a 30-juz khatm tracker, intentions, and a row per fast for fasted, five prayers, tarawih, Quran pages, tahajjud, duha, morning and evening adhkar, sadaqah, plus "Zakat al-Fitr given before the Eid prayer".
     Each in **colour** (light Bustan sage and gold tints, the default) or **black and white**. Header: city (Bangladesh: district and division), Ramadan Hijri year and Gregorian range, the page's QR code. Footer: the page address only. The paper carries no basis or first-fast box and no explanations: they moved to the live page.
- **Live page**: a "Print this Ramadan" panel (three sheets + ink, the ink remembered on the device), **fasting-length tiles** (shortest fast, longest fast, how much the days grow, and a line with the first and last day), and **"About these dates and times"** (where the dates come from, how the times are found, the 30th fast, the odd nights, your local masjid, and in Bangladesh the fitra amounts). Stars on the screen table too.
- **Worldwide Ramadan pages moved to the Bustan look** (arch hero, theme tokens, light and dark), like the Bangladesh district pages.

### Changed

- The one-day shift (v5.188.0) now moves every table on the page: the screen table and all three sheets, including the stars. The sheet chosen and the ink go on `<html>` (`data-print-variant`, `data-print-ink`) while the print window is open; a plain Ctrl+P prints the timetable in colour.
- `seo/components/RamadanSheetTable.tsx` is gone: the app's sheet card draws the same `RamadanSheets` component as the static pages.

### Tests

- New `seo/ramadanSheets.test.ts`: three sheets, 29 fasts + the possible 30th on each, stars on 21-29 odd, the timetable's two blocks only (verbatim Arabic, Tirmidhi 3513, Bukhari 1503, Eid dates), the checklist's 30 juz and zakat tick, no "ad-free" line, Bangla district sheet with Islamic Foundation amounts and Bangla digits, a settled 30-day month (no possible row, one Eid date), fasting length.
- New e2e `ramadan-print-sheets.spec.ts`: London (en) and Dhaka (bn): every sheet in both inks shows alone on paper, no overflow, **one A4 page**; Ctrl+P = timetable; the ink kept on reload; the About section, tiles and screen stars. `ramadan-sheet.spec.ts` (app): Keighley timetable (first row 06:04 AM / 05:06 PM, 30 rows, 5 stars, two blocks) and the checklist in black and white, one page each. `ramadan-shift.spec.ts`: on paper the stars move with the shift.
- `nonBdSsr` snapshot updated: only the worldwide Ramadan pages changed (new look and sheets); the prayer-times pages use none of the changed files.

## v5.188.1 - A saved place outside the country table no longer borrows the phone's country - 2026-10-17

### Fixed

- **The default calculation method and ʿAṣr school followed the phone's country when the saved place's time zone maps to no country** (found by R12's Ramadan sheet). A phone on Dhaka time with Garissa, Kenya (`Africa/Nairobi`) saved got Bangladesh's Karachi + Ḥanafī, while bustandeen.com shows the worldwide fallback (Moonsighting Committee + standard) for the same place. `regionCountry()` in `utils/salatPrefs.ts` now goes through `countryAt()`, as the national-timetable calibration already did: a known place zone outside `TIMEZONE_COUNTRY` gives no country (the fallback); the phone's zone is the hint only while no place is saved or its zone is not known yet. Decision by Istiak, 2026-10-17. Only people who never chose a method or school see a change; a saved choice always wins. The same country also drives the Automatic Hijri date, so such a place no longer follows the phone's country's moon-sighting records.
- **Zones missing for countries already in the table**: west Kazakhstan (`Asia/Aqtobe`, `Aqtau`, `Atyrau`, `Oral`, `Qyzylorda`, `Qostanay`), more US zones (Indiana, Kentucky, North Dakota, Boise, Menominee, Alaska, Adak), more Canadian zones (Moncton, Glace Bay, Goose Bay, Whitehorse, Dawson, Iqaluit and others) and Spain's `Atlantic/Canary` and `Africa/Ceuta`. Places there got the phone's country; now they get their country's default, as their static pages do. No new country conventions were added: Kenya, Somalia, Ethiopia, Azerbaijan, Bosnia and others with no row keep the worldwide fallback until each is reviewed.
- **"Usual in {country}" in Prayer Time settings and onboarding named the phone's country** even when the defaults came from the saved place (Dhaka phone + London saved said "Usual in Bangladesh" beside the UK default). It now names the same country the defaults come from, and no country where the fallback applies.

### Tests

- `utils/salatPrefs.test.ts`: a Dhaka phone with Garissa saved gets the fallback (same as `prayerDefaultsForCountry('KE')`) and no "your country usually uses" offer; Dhaka phone + London saved = GB; no saved place = the phone; zone map not loaded = the phone; one city per added zone maps to its country (Indianapolis, Louisville, Boise, Juneau, Moncton, Whitehorse, Las Palmas, Ceuta, Aktobe, Atyrau, Oral, Kyzylorda).

## v5.188.0 - Ramadan calendars: move the month by one day for your area - 2026-10-17

### Added

- **R12: "Did Ramadan begin on a different day where you live?"** on every prerendered Ramadan calendar (worldwide cities in English, Bangladesh districts and towns in English and Bangla). The pages are built from Umm al-Qura and the country's moon-sighting records; a visitor whose masjid began a day apart picks "One day earlier", "As shown" or "One day later". Sehri and iftar stay with their Gregorian date (they do not depend on the Hijri date); what moves is which date is fast 1, the fast numbers, and the "if Ramadan has 30 days" row. A settled 29-day month stays 29 days. The choice is remembered per city and year on the device (localStorage, shared by the page's languages, wrapped in try/catch), and the printed A4 sheet uses the shifted numbering with a line naming the first fast ("Adjusted on this device for your area: the first fast is on ...").
- The templates prerender one hidden row before fast 1 and one after the last (`RamadanPlan.before` / `.after`) and the 30th-day label above rows 29, 30 and 31, so a shift never leaves a gap and the script only toggles attributes and text (no nodes move). Every visible row carries `data-fast` (its shifted number) for the printable-sheet work (odd-night stars, last ten) to follow.
- The logic is `src/seo/ramadanShift.ts`, wired by `static-entry.ts` on the prerendered pages (no React, no inline script: no new CSP hash) and by the control's effect when the app's router draws the page. Without JavaScript the control stays hidden and the page is exactly as built.

- The district calendars (`BdRamadanPage`) keep their own table rows, which the shift hides and renumbers in the browser; `seo/components/RamadanSheetTable.tsx` (v5.187.0) now draws only the app's own sheet, in the same look.

### Tests

- New `seo/ramadanShift.test.ts`: the shift of every row (29 + possible 30th, settled 29 and 30), fast 1 a day either way with the 30-day shape kept, the extra rows' times on their own date, Bangla digits, the storage key, and the prerendered markup of both templates (hidden extra rows, label rows, hidden control and notes).
- New e2e `ramadan-shift.spec.ts`: London (en) and Dhaka (en + bn): one day later and earlier, kept on reload, times unchanged, print media with the shifted numbering and the note, still one A4 page, back to "As shown"; the page still loads no app chunk.

## v5.187.0 - A Ramadan timetable for any town, from the app - 2026-10-17

### Added

- **R12: "Download this Ramadan's timetable for {place}" on the app's Ramadan page** (countdown and live mode). The prerendered Ramadan sheets exist only for the need-based cities and the 64 Bangladesh districts; any other town now prints the same one-page A4 sheet from the app. Dates are the app's own Ramadan window (the user's Hijri offset, or the country's moon-sighting records), times the app's own (`calcPrayerTimesForDay`: the user's method, the country calibration, on the place's clock even when the phone is on another zone), so the sheet shows the minute the Ramadan page shows. A 29-day month gets the possible 30th row until a Shawwal record settles it. The footer names the place, its coordinates (two decimals), the method, the calibration when it applies and "follow your local masjid". Computed on the device: works for guests and offline. `utils/ramadanSheet.ts` (data), `components/RamadanSheetCard.tsx` (card + print root, the T4.4 `window.print` pattern), `#rp-print-root` rules in `global.css`. Without a saved location the card links to Prayer times to set one. en + bn.
- **The static Ramadan pages say "Not your town? Use your location in the app"**, linking to `/ramadan` (`OtherTownLink` in `seo/components/PrintSheet.tsx`, en/bn/ar). No geolocation on the static pages.

### Changed

- The Bustan Ramadan table of the district calendars moved to `seo/components/RamadanSheetTable.tsx`, shared by `BdRamadanPage` and the app sheet (the district pages' SSR output is byte-identical before and after the move).

### Tests

- New `utils/ramadanSheet.test.ts`: a calibrated country (a Bangladesh town without a page: the static pages' minute on every row, sehri 3 min before Fajr), an uncalibrated one (Pakistan: sehri at Fajr), a zone with no known country (Kenya: no calibration borrowed), the user's own method dropping the calibration, the far-zone place clock (phone on Dhaka time, a UK town on the UK clock), the user's Hijri offset, BD records for a 30-day and a settled 29-day month.
- New e2e `ramadan-sheet.spec.ts`: a demo user in Keighley prints one A4 page whose first row is 8 Feb 2027, 06:04 AM / 05:06 PM on the UK clock; a guest gets the same sheet; a static Ramadan page links to the app.

## v5.186.0 - Malaysia: Dhuhr, Asr, Isha and sunrise on the safe side of JAKIM - 2026-10-17

### Fixed

- **Malaysia's other prayer times were 0-3 minutes on the unsafe side of JAKIM's official timetable** (finishes R0d after v5.180.0 fixed Subuh and Maghrib). JAKIM adds about 2 minutes of caution (ihtiyat) to every prayer and takes it off syuruk; adhan's Singapore method does not. Measured against JAKIM e-Solat zone WLY01 (Kuala Lumpur / Putrajaya), all 365 days of 2026: Zohor was 1-2 min before JAKIM's, Asar and Isyak 0-3 min before, and sunrise (the end of Subuh) 1-2 min after syuruk. Now, with Malaysia's country default: Dhuhr +2, Asr +3 (Shafi'i and Hanafi alike), Isha +3, sunrise -2, the fewest whole minutes that keep every day of 2026 on the safe side: no prayer begins before JAKIM's time (0-3 min after it) and Fajr never ends after syuruk (0-1 min before it). Same table (`COUNTRY_TIME_ADJUSTMENTS.MY`) for the app and the Malaysian prayer-times, monthly and Ramadan pages; `TimeAdjustments` / `applyTimeAdjustments()` now take minutes for sunrise, Dhuhr, Asr and Isha too (adhan `methodAdjustments`). Someone in Malaysia who picked another method gets that method's own times, as before.
- Because sunrise is 2 minutes earlier in Malaysia, the sunrise forbidden window and Ishraq / Duha (20 and 45 min after sunrise) start 2 minutes earlier there; the Istiwa' window (10 min before Dhuhr) moves 2 minutes later with Dhuhr.

### Tests

- `utils/countryCalibration.test.ts`: a JAKIM WLY01 table for Malaysia's syuruk, Zohor, Asar and Isyak (the first day of every month, the worst days before the fix, days already on JAKIM's minute): every prayer at or after JAKIM's, within 3 min; sunrise at or before syuruk, within 3 min.
- `utils/countryDefaults.test.ts`: the MY row, and the app equals the static page for all seven times, each the method's own time moved by its minutes (Hanafi Asr too).
- `seo/nonBdSsr.test.ts`: snapshot re-recorded; only `MY` changed.

## v5.184.0 - A moon-sighting record rebuilds the website's calendars within minutes - 2026-10-17

### Added

- **R11a: saving or withdrawing a moon-sighting record (Admin, Moon sighting) asks Vercel to rebuild the prerendered pages**, so the Ramadan calendars and district timetables, which read the records at build time, follow within about 15 minutes. Before, only the monthly cron (or `gh workflow run scheduled-rebuild.yml` by hand) did. `requestMoonRebuild()` in `cron.service.ts`: the same `VERCEL_DEPLOY_HOOK_URL` as the monthly job (no new env or secret), recorded in CronRun as `moon-rebuild` (Ops health lists it), rate-limited to one request per 3 minutes (`MOON_REBUILD_MIN_GAP_MS`; a build reads the records near its end, so a second change inside the gap is in the build already requested). It never throws: the record is saved whatever the hook does, and a failed request does not hold back the next one.
- The save and withdraw responses carry `rebuild: { ok, requested, detail }`; the admin page says "The website's calendars are being rebuilt", "A rebuild requested a moment ago includes this change", or that the rebuild failed and the workflow should be run by hand.

### Tests

- New backend `moonRebuild.e2e.test.js`: a new record POSTs the hook and records the run (the hook URL never stored or returned); a second change inside the gap is not requested again; a withdrawal after the gap is; a failed hook still saves the record, says so, and the next change retries; without the hook URL nothing is called.

## v5.183.0 - Ramadan odd nights: each night belongs to the fast that follows it - 2026-10-17

### Fixed

- **Tarawih was saved on the wrong night** (audit R10). A Ramadan night comes before its day: the 21st night begins at Maghrib on the evening of the 20th fast (Bukhārī 2017). The tarawih toggle saved to the current tracking day, so in the default Fajr mode the 21st night's tarawih (after the 20th fast's iftar) landed on the 20th fast, and Ramadan Analytics' "odd nights kept" counted the even nights. Now, in every tracking-day mode, from Maghrib the toggle saves to the next fast (night N lives on fast N's row), and the card names the night ("Night 21 of Ramadan"). An existing row keeps its status, Hijri label and note; a fast with no row yet gets its intention with it (the niyyah is made the night before), as the toggle already did for today. On the evening of the last fast (the next day is Eid) the toggle is not shown. Logs saved before this version keep their dates.
- **The last ten begin at iftar of the 20th fast**: the "last ten nights" card now appears from then (it waited for the 21st fast), with "Tonight is night 21 of Ramadan, an odd night of the last ten." on odd nights, and a line on every day of the last ten: each night begins at Maghrib the evening before its fast; the marked fasts are the ones whose night is odd (decision 2: the star stays on the fast's own day, 21/23/25/27/29). The highlighted night follows the night, not the tracking day. The grid's star tooltip says the night begins the evening before. en + bn.

### Tests

- `utils/ramadan.test.ts`: `nightFastDate()` before and from Maghrib, across a month end, with no Maghrib, and the same night in the Fajr, midnight and Maghrib tracking-day modes while their days differ.
- New e2e `ramadan-odd-nights.spec.ts` (demo, Dhaka, Umm al-Qura): the afternoon of the 20th fast (no last-ten card, "Night 20"), after its iftar ("Tonight is night 21", "Night 21"), the day of the 21st fast (no "tonight" line).

## v5.182.0 - Iftar labelled "Iftar (Maghrib)"; the app says when times are matched to an official timetable - 2026-10-17

### Changed

- **Iftar (Maghrib) everywhere** (audit R0b): the Fasting page's suhoor/iftar strip and the Home "next sunnah fast" line now say "Iftar (Maghrib)" / "ইফতার (মাগরিব)", like the Ramadan tracker and the pages.
- **Prayer time settings**: under the calculation method, where the place's country default is matched to its official timetable (R0a/R0c/R0d), a line says so: "In {country}, these times are matched to the country's published timetable and kept on the safe side: suhoor never ends later, iftar never comes earlier." (UK: iftar only.) en + bn. Nothing is shown where the bare method is used.
- **World Ramadan pages, no "sunset" claims**: "Iftar is at Maghrib (sunset)" is now "Iftar is at Maghrib, which this method puts at sunset with no minutes added". Iran's note was wrong: its method sets Maghrib when the sun is 4.5° below the horizon, some minutes after sunset; the page now says that. The method note reads the angle from adhan (`methodFacts().maghribAngle`).

### Tests

- `seo/ramadanTimesNote.test.ts`: Tehran, and no page says "(sunset)". `ramadanBd.test.ts` Karachi wording.
- New e2e `prayer-settings-matched.spec.ts`: the settings note in Istanbul, the iftar-only note in London, nothing in Paris.
- `seo/nonBdSsr.test.ts` re-recorded on purpose: the Ramadan pages of every uncalibrated country whose method adds no Maghrib minutes, plus Iran, changed (wording only, no time).

## v5.181.0 - Nine more countries: sehri and iftar on the safe side of their official timetables - 2026-10-17

### Fixed

- **Country check (audit R0c)**: each country default compared with an official (or main published) timetable, read 2026-10-17, the whole year where the authority publishes one. Ours was on the unsafe side (sehri later or iftar earlier) in these countries; rows added to `COUNTRY_TIME_ADJUSTMENTS`, each the fewest whole minutes that make every compared day safe (Istiak, 2026-10-17):
  - Turkey (Diyanet, Istanbul, 366 days; ±1 min outside Ramadan): sehri 1 min before Fajr, Maghrib +1.
  - Singapore (MUIS, all of 2026; ±1): sehri -1, Maghrib +1.
  - Indonesia (Kemenag, Jakarta, Ramadan 2026; iftar 1-2 min early every day): Maghrib +2. Suhoor stays at Subuh, not Kemenag's imsak; the page says Kemenag prints imsak 10 min earlier as a caution.
  - Saudi Arabia (Umm al-Qura KACST, Makkah + Riyadh, 1448; Fajr up to 1 late, Maghrib up to 2 early): sehri -1, Maghrib +2.
  - Qatar (Ministry of Awqaf, 2026; sehri 0-2 late, iftar 1-3 early): sehri -2, Maghrib +3.
  - UAE (IACAD Dubai / Awqaf; 1 min): sehri -1, Maghrib +1.
  - Egypt (Cairo, as printed in the press; Fajr 1 late once): sehri -1.
  - **Morocco: its own method** (Ministry of Habous, Rabat, 56 days from January 2025 to November 2026, current month live + archived daily pages): with MWL 18° our Fajr was 5-7 min after Habous and Maghrib 3-4 min before it on every day. Now Morocco's Fajr angle, 19° (then 0-1 min after Habous, never before), sehri 1 min before it, and Maghrib 4 min after sunset (0-1 min after Habous). The Moroccan pages name the Ministry of Habous method.
  - United Kingdom (East London Mosque; Maghrib up to 1 early): Maghrib +1. Suhoor stays at the Moonsighting Committee's Fajr (no national timetable); the page says many UK masjids, for example East London Mosque, end suhoor earlier: follow your local masjid.
- Except Morocco (and Malaysia, v5.180.0), only the end of sehri moves; the Fajr prayer time does not.
- Not checked (no official table reachable or none exists): Kuwait, the rest of the Gulf, the Levant and Iraq, India, Afghanistan, Ireland, North America, Europe on MWL, Central Asia, the rest of Africa; they keep their method's own numbers.

### Tests

- `utils/countryCalibration.test.ts`: every calibrated country against its official days (sehri never later, iftar never earlier, within 3 min; Morocco's Fajr never before Habous); every calibrated country must have a table there.
- `utils/countryDefaults.test.ts`: the calibrated set is exactly these 11; uncalibrated countries keep their numbers; the app equals the pages for Istanbul, Rabat, Doha, Makkah; the Fajr prayer moves only in Malaysia and Morocco; London Maghrib +1.
- `seo/ramadanTimesNote.test.ts`: Rabat, London, Jakarta, Istanbul, Paris notes and columns.
- `seo/nonBdSsr.test.ts` re-recorded on purpose: exactly AE, EG, GB, ID, MA, QA, SA, SG, TR changed. London and Riyadh Maghrib moved in `calc.test.ts`; `ramadanBd.test.ts` London/Istanbul minutes.

## v5.180.0 - Malaysia: Fajr at JAKIM's 18°, never before Subuh; iftar on the safe side - 2026-10-17

### Fixed

- **Malaysia's Fajr prayer was 8-12 minutes before JAKIM's Subuh on every day of 2026** (audit R0d). JAKIM moved Subuh from 20° to 18° (116th MKI Muzakarah, November 2019); the Singapore method we used for Malaysia still uses 20°. Malaysia's default now uses 18° plus 3 minutes of caution: against JAKIM e-Solat zone WLY01 (Kuala Lumpur/Putrajaya), all 365 days of 2026, our Fajr is 0-3 minutes after Subuh, never before.
- **Sehri** ends 3 minutes before that Fajr (= at 18° itself), at or before JAKIM's Subuh on every day (0-3 min before). Suhoor ends at Subuh, not at JAKIM's printed imsak (Istiak, 2026-10-17); the Ramadan page says JAKIM prints imsak 10 minutes earlier as a caution.
- **Iftar**: our Maghrib was 0-3 minutes before JAKIM's on 355 of 365 days; Maghrib +3 (0-3 min after, never before).
- Only for Malaysia's default (the Singapore method at a place in Malaysia). Singapore, Indonesia and Brunei keep the method's numbers. ʿIshāʾ, Dhuhr and ʿAṣr are unchanged (JAKIM also adds a little caution there: up to 3 minutes; not part of this change).

### Changed

- `COUNTRY_TIME_ADJUSTMENTS` rows can now set a country's own Fajr angle and Fajr caution minutes (`fajrAngle`, `fajr`), plus what the pages say about them (`checkedAgainst`, `methodName`, `pageNote`).
- **World Ramadan pages**: for a calibrated country the method note gives the real minutes and names the timetable it was checked against ("kept on the safe side"); "We add no minutes of caution of our own" stays only where nothing was added. The suhoor column reads "Suhoor ends" (not "(Fajr)") where sehri ends before Fajr. Malaysia's pages name the JAKIM method.

### Tests

- New `utils/countryCalibration.test.ts`: JAKIM 2026 days (worst days + one per month): Fajr prayer never before Subuh (within 3 min), sehri never after it, iftar never before Maghrib.
- `utils/countryDefaults.test.ts`: the Malaysia row; Singapore/Indonesia not calibrated; the app equals the pages for Kuala Lumpur (18° + 3, sehri at 18°, ʿIshāʾ unchanged).
- `seo/ramadanTimesNote.test.ts`: the Kuala Lumpur note, column and daily method note; London and Paris unchanged.
- `seo/nonBdSsr.test.ts` re-recorded on purpose: only MY changed. `prayerTimes.farZone.test.ts` ground truth now applies the place country's calibration.

## v5.179.0 - Bangladesh: suhoor 3 min before Fajr, iftar 3 min after sunset, matched to Islamic Foundation - 2026-10-17

### Fixed

- **Bangladesh sehri and iftar on the unsafe side of Islamic Foundation** (audit R0a): against Islamic Foundation Bangladesh's Dhaka Ramadan 2026 timetable (19 Feb to 20 Mar, via dbcnews.tv/ramadan-2026), plain Karachi ended sehri 1 min later on 28 of 30 days and put iftar 1 to 2 min earlier on all 30. Now, for Bangladesh, all year (Istiak, 2026-10-17): **suhoor ends 3 minutes before Fajr; iftar 3 minutes after sunset; matched to Islamic Foundation's timetable.** That is IF's own stated rule (sehri ends 3 min before subh sadiq, iftar 3 min after sunset as a precaution). Reason for flat -3/+3: on IF's 2026 Ramadan table sehri is 2-3 min earlier and iftar 1-2 min later on all 30 days, and on the summer months of IF's permanent Dhaka timetable (where the gap is about a minute wider than in Feb-Mar) neither is on the unsafe side; in winter that is about a minute of extra caution.
- **The Fajr prayer time is not moved**: an earlier Fajr would be the unsafe side for the prayer, so the end of sehri is its own time (`sehri` on `PrayerTimesResult`, app and pages, = Fajr outside Bangladesh). The Ramadan tracker (countdown and card), the Fasting strip, the Home "next sunnah fast" line and the Ramadan pages show it; the Fajr prayer, the tracking day and the monthly Fajr column keep the method's Fajr. Maghrib +3 goes through adhan `methodAdjustments`; sunrise, Dhuhr, Asr, Isha and the sunset forbidden window are unchanged.
- **One table for the app and the pages**: `COUNTRY_TIME_ADJUSTMENTS` (`BD: { sehri: -3, maghrib: 3 }`) + `countryTimeAdjustments()` + `applyTimeAdjustments()` + `sehriEnd()` in `utils/countryDefaults.ts`, read by `utils/prayerTimes.ts` and `seo/utils/calc.ts`, so both show the same minute.
- **Who gets it**: times at a place in Bangladesh (the place's own time zone; the phone's country only while the zone map is loading, `countryAt()` in `utils/salatPrefs.ts`) computed with Bangladesh's default method, Karachi. Onboarding saves the preselected Karachi for everyone, so a saved Karachi is treated as the default. Another method picked in Bangladesh keeps that method's own numbers; Karachi in Pakistan or India is not touched.

### Changed

- **Bangladesh copy, en + bn**: "no minutes of caution are added" is gone from the Ramadan timesNote and the monthly method note. The Islamic Foundation line now reads "Suhoor ends 3 minutes before Fajr; iftar is 3 minutes after sunset; matched to the Islamic Foundation Bangladesh timetable", also on the daily Bangladesh city pages. The Bangladesh Ramadan pages (districts and towns) label the columns "Sehri ends" and "Iftar (Maghrib)" / "ইফতার (মাগরিব)" (not "(Fajr)"); the app's "Suhoor ends (Fajr)" is now "Suhoor ends".

### Tests

- `utils/countryDefaults.test.ts`: all 30 IF days (never later / never earlier, within 3 min); April-August against IF's permanent Dhaka timetable moved onto the 2026 table by the most cautious offset on the shared days (sehri never later, iftar never earlier; 6 May is a one-minute slip in the table, documented and held within 1 min); plain Karachi's unsafe days; Fajr itself unchanged; eight other countries keep their method's numbers and sehri = Fajr; the app equals the pages on every IF day; a different method in Bangladesh and a Karachi place on a Dhaka phone stay uncalibrated.
- `seo/nonBdSsr.test.ts`: one hash per country over every non-Bangladesh city's prayer-times and Ramadan 1448 page, recorded before the change: byte-identical.
- Dhaka Maghrib moved by the calibration in `calc.test.ts`, `monthTable.test.ts` and `cityDay.test.ts`.

## v5.178.1 - Moon-sighting audit entries name the actor's uid - 2026-10-17

### Changed

- **R9a (decision D, 2026-10-17)**: the 'general' Ansar entering and withdrawing moon records was already live since v5.148.0 (U8, `requireDomain('general')` + `GeneralDomainProtected`). What was missing from decision D: the audit entry named the actor by email and role only. `AdminAuditLog` gets an optional `actorUid` (the AdminAccount's Firebase uid), written by `moonSighting.create` and `moonSighting.deactivate`. Older entries and other actions keep email + role. No index change.

### Tests

- Backend: the general Ansar's create + deactivate entries carry `actorUid` and `actorRole: 'ansar'`; signed out and a regular app account get 401 on both and nothing is logged.
- Frontend: `adminGuards.test.ts`: `GeneralDomainProtected` renders for the Servant and the general Ansar, not the sadaqah Ansar or the signed out; `ServantProtected` stays Servant only; the Moon sighting route uses the general-domain guard.

## v5.178.0 - Ramadan calendars: the notice names its basis, a possible 30th fast everywhere - 2026-10-17

### Fixed

- **Wrong reason on the Bangladesh Ramadan calendars** (found 2026-10-17): `/bn/ramadan-calendar/dhaka-bangladesh/2027` said the first fast is 9 Feb "by the Umm al-Qura calendar ... may begin a day later". Umm al-Qura says 8 Feb; 9 Feb comes from Bangladesh's Jumada al-Ula 1448 record (13 Oct 2026) carried forward by `resolveHijriDay`. `ramadanPlan` now returns a `basis` (`announced` / `forecast` / `ummAlQura`, plus the `forecastRecord`), and one `RamadanNotice` component says it: Umm al-Qura with no record, "based on Bangladesh's latest moon sighting (Jumada al-Ula began on 13 October 2026)" for a forecast, the committee's announcement once a Ramadan record exists. (a) and (b) keep the "once the committee announces" wording; "a day later" is gone.
- **No possible 30th fast outside Bangladesh**: Umm al-Qura's Ramadan 1448 has 29 days, so London and every worldwide calendar printed no last day for a country that fasts 30. Every city's page now comes from `ramadanPlan` (the city's own country's records), with the "If Ramadan has 30 days" row on screen and on the A4 sheet.
- **11 smaller Bangladesh towns** (Tongi, Saidpur, Bhairab Bazar, Sonargaon and others, en + bn) used plain Umm al-Qura (first fast 8 Feb) while the district sheets 20 km away said 9 Feb. They now follow the committee's records and wording like the district sheets.
- **In-app navigation** to a Ramadan calendar used no records at all; it now uses the moon-sighting records the app has cached.

### Changed

- **Worldwide Ramadan calendars** get the method note (method name and Fajr angle read from adhan's own parameters, the minutes the method itself adds to Maghrib: 3 for the Moonsighting Committee and Dubai, 7 for Turkey; the Moonsighting Committee's seasonal Fajr; suhoor ends at Fajr, iftar at Maghrib, no caution minutes of our own) and the "follow your local masjid" note. English only (`locales/ramadanWorld.ts`). `methodFacts()` in `seo/utils/calc.ts` is cached per method.
- **Ramadan index note** rewritten without the em dash, en + bn.
- **App**: under "Expected around" the Ramadan countdown now says what the date rests on (announced, latest moon sighting, Umm al-Qura, or your own adjustment). `ramadanStartBasis` in `utils/ramadan.ts`.

### Tests

- `ramadanBd.test.ts`: the three notice states in en and bn (the real 13 Oct record gives the forecast wording, not Umm al-Qura); London: 29 days + possible 30th on 9 Mar; method notes for London, Istanbul and Karachi; Tongi follows the committee; a Shawwal record leaves no possible row.
- `utils/ramadan.test.ts`: `ramadanStartBasis` for all four cases.
- Build: table data of every page diffed against v5.177.1: only the possible-30th rows and the 11 Bangladesh towns' dates changed.

## v5.177.1 - Deep health check: no false "Database down" on a reconnect - 2026-10-17

### Fixed

- **False "Database down" alerts** (Better Stack, overnight 2026-10-16/17): `/api/health/deep` answered 503 whenever `mongoose.connection.readyState` was not 1. Mongoose flips it to disconnected on a single missed heartbeat (a Fluid instance thawing after idle, an Atlas primary step-down) while the driver reconnects within a second, so quiet-hour checks hit that window and opened an incident every 10 to 40 minutes, each resolving on the next check. The probe now only needs a client (`connection.db`) and lets the ping, still capped at 5 s, decide: a real outage still answers 503. `services/health.service.ts`.

### Tests

- `health.e2e.test.js`: readyState flipped to 0 with the client open answers 200 (fails on the old code); an explicit disconnect is still 503.

## v5.177.0 - Calendar print: recurring days as marks, blank mode keeps its marks, forbidden fast days - 2026-10-16

### Changed

- **Recurring days are marks, not labels** (Istiak, 2026-10-16): with every switch on, "Sunnah Fast Day" and "Friday (Jumu'ah)" filled most boxes and the side list. Now one rule: colour says what kind of day it is, a small shape says it repeats, and only days that come once a year are named. Mondays and Thursdays get a ring, the White Days a full moon (shapes, so they also read in black and white), under the top-right number; Jumu'ah is named once under the Friday column header. The side column splits into **This month** (dated days only) and **Every week and month** (one line each: "Mon, Thu: Sunnah Fast Day", "Fri: Jumu'ah", "Oct 25-27: Ayyām al-Bīḍ (13-15)"). `isRecurring`, `dayMarks`, `monthRecurring` in `utils/calendarPrint.ts`; `boxEvents` and `monthListEvents` leave recurring days out.
- **Blank for writing keeps the days**: only the names leave the boxes. Each box keeps its colour mark per kind of named day (Islamic, holiday, national) and its recurring marks, the holiday number stays red, and the side column still lists the month. The include switches stay in the download drawer in this mode, and government holidays keep the three-year window there too.
- **Colour guide**: the small sample box is gone; each calendar is a row with its number at the size it has in a day box (big 1 English, small 2 Hijri, smaller 3 Bengali), using the short calendar names.

### Fixed

- **No Sunnah fast on a day fasting is forbidden**: Monday and Thursday fasts are no longer marked on Eid al-Fitr (1 Shawwal), Eid al-Adha or the days of Tashriq (10 to 13 Dhul Hijjah), and 13 Dhul Hijjah is not a White Day (Sahih al-Bukhari 1991, the two Eids; Sahih Muslim 1141, the days of Tashriq are days of eating and drinking). `isFastForbidden` in `utils/specialDayRules.ts`, so Home's special days follow it too.

### Tests

- Unit: forbidden days in `specialDayRules.test.ts`; marks, the dated list without recurring days, recurring lines (weekdays, White Days runs, a month opening inside them), no fast mark from Eid al-Adha to 13 Dhul Hijjah.
- e2e: Jumu'ah header, ring and moon on 26 Oct, the "Every week and month" list; blank mode keeps the holiday mark and the list.

## v5.176.0 - Calendar: national days for twenty-three more countries - 2026-10-16

### Added

- **National days outside Bangladesh** (Istiak, 2026-10-16): Pakistan, India, Saudi Arabia, UAE, Malaysia, Indonesia, United Kingdom, United States, Egypt, Türkiye, Germany, France, Italy, Netherlands, Belgium, Sweden, Spain, Austria, Switzerland, Norway, Denmark, Canada and Australia (`data/calendar/nationalDays.ts`, registered in `COUNTRY_CALENDARS` with no holiday lists). Fixed-date national commemorations only (independence, national, republic, founding and similar days), also when they are public holidays there; never moon-based or religious days, New Year, May Day or Christmas. Each country lists its government source; dates and sources checked 2026-10-16. A day a country observes on a nearby weekday is listed on its own date. The UK has no national day, so it has Armistice Day only; the Netherlands' King's Day is left out because it moves to the 26th when the 27th is a Sunday; Ireland is left out because its national day, St Patrick's Day, is a saint's feast day. Denmark's Constitution Day is an official flag day, not a day off.
- These countries get the **National days** switch on by default in a download, like Bangladesh (`defaultInclude` already follows `hasNationalDays`); government holidays stay Bangladesh only and keep the three-year window.

### Changed

- Calendar settings hint for National days: "Fixed dates your country marks each year" (was "Days your country marks that are not holidays", which only held where a holiday list exists).

### Fixed

- The calendar legend showed the national-day mark only for a country with holiday lists; it now follows `hasNationalDays`.

### Tests

- Unit: every country has sources, real ordered month-days, Bangla-script names without em dashes, the checked dates; events on the fixed date in any year; defaults and filters for a country with national days only.
- e2e: in Pakistan the National days switch is on and 9 Nov prints Iqbal Day.

## v5.175.0 - Calendar: what a download includes, next-month card, open years, requests in place; dependency sync check - 2026-10-16

### Added

- **What to include in a download** (Istiak, 2026-10-16), separate from the screen's settings: Islamic days, with two nested switches, **Sunnah fasts** (Mondays, Thursdays, the White Days) and **Fridays**; **Government holidays**; **National days**. Defaults: Bangladesh = Islamic days + national days; other countries = Islamic days only. `PrintOptions.include`, `defaultInclude`, `includeFilters` (`utils/calendarPrint.ts`); `EventFilters.monThu / whiteDays / fridays` (`utils/calendarEvents.ts`, the screen still shows the White Days and leaves out Mondays, Thursdays and Fridays). Yearly Islamic days now come before the monthly and weekly ones in a day's list.
- **Open years without government holidays:** a year stepper in the download drawer. With government holidays on (hand-entered lists) a download stays within last year to next year, as decided in v5.174.0; without them any year within 25 years of today (`downloadWindow`, `OPEN_YEARS`). One download is at most 12 months (`MAX_PRINT_MONTHS`, was 24), and a device may start 10 downloads an hour (`bustandeen_calendar_downloads`, on-device only).
- **Other countries:** the government holidays switch (and national days, until a country has them) is off with a message, and **"Request your country's calendar"** opens a form over the page (download drawer and calendar settings): country only, `POST /api/feedback/calendar`, stored in the Feedback inbox under **Calendar request** (`CALENDAR_REQUEST_CATEGORY`), same rate limit and honeypot as the language request.
- **National days note** in the drawer and the print notice: fixed dates from public sources, check the local announcement.

### Changed

- **The arch's "Hijri month: Day 4 of 29 or 30" card is now "Next month"** (Istiak, 2026-10-16: the title already says the day): the next Hijri month's name, the date it begins (its first daytime date) and whether that is announced for the country, expected (may move by a day with the moon sighting) or plain Umm al-Qura. The "Date changes" card stays.
- **Dependencies must match the lockfiles** (Istiak, 2026-10-16, before a long break): this PC still had Vite 7 a week after #287 moved to Vite 8 (the build lost its static entry) and the backend ran older Express, Mongoose and Zod than CI. `scripts/check-deps.mjs` compares every top-level package with each package-lock.json and names the fix, `npm run sync-deps` (`npm ci` in the root, backend and frontend). It runs before `npm run dev` and each workspace's `npm test` (fails), and after a pull or branch switch (`.husky/post-merge`, `.husky/post-checkout`, warns). The repo itself was already on Vite 8; nothing to upgrade.
- **Request a language on bayan.bustandeen.com** opens a form on the page instead of the app's Feedback page: `public/bayan/request.js` (every Bayan page) sends it to this host's `/api/feedback/language`, the only API path vercel.json routes on that host; its CSP `connect-src` is now `'self'` (was `'none'`).

### Fixed

- **Hijri date without a saved location:** the arch said the date changes "at Maghrib", but without coordinates `getIslamicDay` falls back to civil midnight. It now says "at midnight here. Save your location to change it at Maghrib." (With a location the change at Maghrib was checked and is correct.)

### Tests

- Unit: download defaults per country, nested switches, yearly days first, the window with and without holidays, 12-month cap, the hourly limit (bad stored data, waiting time); Bayan rewrite and CSP, the request script's single endpoint.
- Backend: calendar requests (inbox shape, two-letter code, honeypot).
- e2e: drawer defaults and the year stepper, Fridays on the sheet, 12 months, the limit, another country's request form without leaving the page.

## v5.174.0 - Calendar: three years to browse, holiday-year note, moon note, sources - 2026-10-16

### Changed

- **The Islamic calendar covers last year, this year and next year** (Istiak, 2026-10-15; today 2025 to 2027): the month arrows stop at January of last year and December of next year, and downloads (range months, full year) keep only months in that window (a Hijri or Bengali month that overlaps the edge still counts). Further out, Hijri dates would only be Umm al-Qura estimates and no holiday list exists. `calendarWindow` / `monthInWindow` (`utils/calendarMonth.ts`); `printMonths` takes the window.

### Added

- **Missing holiday list note:** a month in a year that has no published list yet for the calendar's country (e.g. 2027 until the Ministry publishes it) says "Government holidays for 2027 are not published yet." under the grid and in the printed "This month" column (`missingHolidayYears`). Countries without any list are unchanged (the settings already say none is available).
- **Moon note** under the grid and on every printed sheet (under the colour guide; under the year at a glance): "Dates that depend on the moon may differ by a day; follow your local announcement."
- **Holiday sources** in the calendar settings, under the switches: links to where each year's list comes from (`holidaySources`; today the Ministry of Public Administration notification report and the Durga Puja gazette report).

### Tests

- Unit: the window (three years, months overlapping the edge, a Hijri month across New Year), downloads stopping at December 2027, missing years for Bangladesh and none for other countries, sources newest first.
- e2e: browsing stops at December 2027 and January 2025, the 2027 note on screen and on the sheet, the moon line on screen and on the sheet, the source link in the drawer.

## v5.173.1 - Calendar follow-ups: the Hijri date after Maghrib, the drawer text, blank-for-writing sheets - 2026-10-15

### Fixed

- **The calendar's arch showed yesterday's Hijri date after Maghrib** (Istiak, 2026-10-15: Settings and Home said 4 Jumādā al-Ūlā, the calendar 3). Home and Settings use the Islamic day (it begins at Maghrib, `getIslamicDay`); the arch used the civil day. The arch now uses the Islamic day too, and after Maghrib its fact reads "Date changed · at Maghrib 5:32 PM" instead of "Date changes". The grid keeps each day's daytime date, as before; the English and Bengali dates in the arch stay on the civil day.
- **The calendar drawer's Hijri section** said "Hijri date / The same setting as in Settings." It now has the same title and subtitle as Settings ("Hijri date adjustment / Match your country's moon sighting. Affects special days and fasting rules everywhere").
- **Backend lint warning** (`security/detect-unsafe-regex`, `routes/seoRedirect.routes.ts`, from #284): `/^\/ar(?:\/.*)?$/` is now `/^\/ar(?:\/|$)/`, which matches the same paths (`/ar` and `/ar/...`, never `/arabic`) with no repeat inside an optional group. Lint is warning-free again.

### Changed

- **Download, "Blank for writing":** the day boxes stay empty (no ruled lines); instead faint, thin lines 26px apart fill the side column under the colour guide, to the bottom of the sheet (a band under the guide in portrait).

### Tests

- e2e: after Maghrib (8 pm Dhaka) Home and the arch both show 4 Jumādā al-Ūlā while the grid keeps 3 for 15 Oct; blank-for-writing in landscape has empty boxes and lines reaching the bottom of the side column, on one page. Backend: `/ar/` redirects to `/`, and `/arabic`, `/ar-sa`, `/area/dhaka` are not treated as Arabic pages.

## v5.173.0 - Islamic calendar, part 3: download as PDF - 2026-10-15

Last of three PRs for the Islamic calendar (prototype `docs/design/hijri-calendar.html`, approved v3, layout "Corners").

### Added

- **Download** button on `/library/calendar` and its drawer (`components/calendar/DownloadSheet.tsx`):
  - **Calendars in order** (1 to 3): the 1st is the big number, the 2nd sits top right, the 3rd under the big number one size smaller.
  - **What:** this month, a full year (12 pages, or 1 page "year at a glance" with the first two calendars), or a range of months (From / To, up to two years).
  - **Inside each day:** the day's events (colour coded, two lines then "+N more") or ruled lines to write on.
  - **Paper** A4 (default) or Letter, **landscape** (default) or portrait, **colour** with three templates (Bustan, Classic in our green, Minimal) or **black and white** (line styles instead of colours, holidays underlined).
  - **Before you save** notice (Hijri dates begin at Maghrib, expected months can move by a day, holidays from the official list, choose "Save as PDF") with Cancel or Open print sheet. The explanation is no longer printed on the sheet.
- **The sheets** (`components/calendar/print/PrintSheets.tsx`, `styles/calendarPrint.css`): header with the month and the other calendars' months (Bustan's arch kept clear of the corner text), the grid with weekend shading and holidays in red, a side column "This month" (every event; White Days as one line) and a colour guide with a diagram of where each calendar's number sits, footer "Made with Bustandeen" / "bustandeen.com/calendar". Paper colours are print tokens in the stylesheet.
- **How it prints:** the sheets are drawn only for the print, with an `@page` rule for the chosen paper and orientation, then the browser's print window opens (the same approach as the Ramadan "Download PDF"; the browser shapes Bangla and Arabic, nothing is uploaded, no PDF library).
- `utils/calendarPrint.ts`: which months a download covers (an English year is January to December, a Hijri year Muharram to Dhul Hijjah, a Bengali year Boishakh to Chaitra), the day box and side column contents, sheet sizes, the `@page` rule.

### Fixed

- Printing a long calendar stopped after the first page: `overflow-x: hidden` on `html`/`body` (global.css) made them scroll boxes, which print one page. While a calendar prints they are `overflow: visible`.

### Tests

- New `calendarPrint.test.ts` (months for month / year in each calendar / range, "+N more", White Days as one list line, sheet sizes, `@page`).
- New e2e `calendar-print.spec.ts` (`window.print` stubbed, real PDFs from `page.pdf`): Cancel prints nothing; this month is one A4 landscape page with all three calendars (1 Jumādā al-Ūlā top right on 13 Oct, its Bengali date ২৮ under the number, holidays in the box and the side column), no day box overflows and no corner label touches the big number; a full year is 12 pages; year at a glance in black and white is 1 page; portrait Letter with Hijri first and blank days is 1 page.

## v5.172.0 - Islamic calendar, part 2: the calendar screen - 2026-10-15

Second of three PRs for the Islamic calendar (prototype `docs/design/hijri-calendar.html`, approved v3). The download (print to PDF) is part 3.

### Added

- **`/library/calendar`** (`pages/IslamicCalendar.tsx`, `components/calendar/*`), on the device only:
  - **Today arch** (the screen's one `LibraryHero`): the Hijri date with its Arabic month, the English date, the Bengali date when on, where the Hijri date comes from ("Announced in Bangladesh", Umm al-Qura, or your adjustment), the day of the Hijri month with a bar, when the date changes (tonight's Maghrib at the saved place) and what is coming up with its kind ("Government holiday · Durga Puja (Mahanabami) · in 5 days").
  - **Today strip**, only on a day with an event.
  - **Month grid** in English or Hijri (switch above it), the other chosen calendars under each day (Hijri gold, Bengali in Bangla digits), the weekend shaded, government holidays in red, and a dot per kind (Islamic sage, holiday red, national day gold); for each Hijri month on screen whether it was announced in the country, is expected, or is Umm al-Qura. Month stepping in either calendar.
  - **Selected day** card: its dates, its events (Islamic days link to their page; holidays say general or executive order and whether they depend on the moon), when its Hijri date began at Maghrib and where it comes from. **This month** and **Next 30 days** lists.
  - **Settings drawer**: calendars and their order (1 to 3, Bengali off by default), Islamic days / government holidays / national days, weekend days and week start (Bangladesh: Friday and Saturday, from Saturday), the Hijri date setting, and the location (the same picker as Prayer Times; the country for moon sighting and holidays follows it). All synced across devices.
- **Ways in:** a full-width Islamic calendar card above the Library cards on Home; the Hijri date in Home's arch and in the Salat date header open the calendar (a 44px tap target inside the line). Navbar title, icon and Home parent.

### Changed

- **The Hijri date setting** is one shared part (`components/settings/HijriDateSetting.tsx`) used by Settings and by the calendar drawer; same text, same profile sync as before.
- **Home without a saved place:** the date line now sits above the "Enable prayer times" link instead of inside it (a link inside a link was invalid HTML and swallowed the new Hijri date link).

### Tests

- New e2e `calendar.spec.ts` (Bangladesh record fixture, clock pinned): today and the month follow the record (12 Oct = 30 Rabīʿ al-Ākhir, 13 Oct = 1 Jumādā al-Ūlā), the holiday strip and colours, White Days on 25 Oct, the next-30-days list without White Days, the Hijri grid of 30 days stepping to Jumādā al-Ākhirah, the drawer (Bengali in Bangla digits, weekend, saved order), and both Home layouts' Hijri date opening the calendar. `/library/calendar` joins the demo routes (render, axe dark and light, 44px targets). `libraryScreen.test.ts` covers the calendar page and its parts; `settingsScreen.test.ts` follows the Hijri setting to its new file.

## v5.171.0 - Islamic calendar, part 1: the calendar logic - 2026-10-15

First of three PRs for the Islamic calendar in the Library (`/library/calendar`; prototype `docs/design/hijri-calendar.html`, approved v3, included here). This one adds the tested logic only; nothing new shows in the app yet.

### Added

- **`utils/bengaliCalendar.ts`**: the Bangladesh national calendar (Bangla Academy 2019: 1 Boishakh = 14 April, Boishakh to Ashwin 31 days, Kartik to Magh 30, Falgun 29 or 30 in a leap year, Chaitra 30), always written in Bangla digits and month names (`formatBengaliDate`: "৩০ আশ্বিন ১৪৩৩ বঙ্গাব্দ").
- **`utils/specialDayRules.ts`**: `specialDayIds(hijri, weekday)`, the special-day rules that `getTodaySpecialDays` used inline, as a pure function the calendar can ask for every day (same results; `getTodaySpecialDays` now calls it).
- **`utils/calendarMonth.ts`**: a day with all three dates (`calendarDays`, one Hijri read per render through the new `readHijriInputs()` in `islamicCalendar.ts`), the days of a Gregorian, Hijri or Bengali month (`monthDays`), `stepMonth`, and the grid's week order and leading blanks. Hijri months follow the country's moon-sighting records exactly like the rest of the app.
- **`utils/calendarEvents.ts`**: a day's events in priority order (Islamic day, government holiday, national day), filters, and the "next 30 days" list without monthly White Days. Fridays and Monday/Thursday fasts are not calendar events (the weekend is shaded instead).
- **`data/calendar/bd.ts`**: Bangladesh's 2026 government holidays (Ministry of Public Administration notification of 9 Nov 2025 as reported by The Daily Star Bangla, plus the 22 Oct Durga Puja gazette), general vs executive order, moon-dependent flagged, short names for day boxes; national days that are not holidays (Armed Forces Day 21 Nov, Martyred Intellectuals' Day 14 Dec). The report says 14 general holidays but lists 12 dates; entered as listed, to check against the gazette PDF before PR 2 shows holidays. The 2027 list is not published yet.
- **`utils/calendarPrefs.ts`**: calendars and their order (default English + Hijri), main grid, week start and weekend (Bangladesh: week from Saturday, Friday and Saturday off; other countries from the browser's locale data), which events to show. Five new keys in both cross-device sync lists.

### Tests

- New: `bengaliCalendar.test.ts` (fixed national dates, leap Falgun, twelve years without a skipped or repeated day), `specialDayRules.test.ts` (each rule, every returned id has content), `calendarMonth.test.ts` (the BD record month by month, Hijri months of 29 or 30 back to back for two years, stepping), `calendarEvents.test.ts`, `data/calendar/bd.test.ts`, `calendarPrefs.test.ts` (defaults, round trip, bad values, and the frontend and backend sync lists match exactly, a guard that did not exist).

## v5.170.3 - Vite 8 (Rolldown) and @vitejs/plugin-react 6 - 2026-10-15

### Changed

- **Build: Vite 7.3.7 -> 8.3.4 and @vitejs/plugin-react 5.2.0 -> 6.1.2** (Dependabot #276, which could not install on Vite 7; closed as included here). Vite 8 bundles with Rolldown.
  - `vite.config.ts`: `build.rollupOptions` -> `build.rolldownOptions`, and the Rollup-style `manualChunks` function -> Rolldown `codeSplitting` groups with priorities (vite-helpers, seo-cities, react-vendor, router, firebase). Under Rolldown the old function put Vite's dynamic-import preload helper into the router chunk, so every static SEO page downloaded the router and React (caught by `e2e/static-pages.spec.ts`, PERF-01). The helpers now have their own small chunk. The `seo-cities` group also matches `seoCities.generated.json` (renamed in v5.169.0), so the city list stays in that chunk and out of the SW precache.
  - `scripts/prerender.mjs`: Vite 8 writes a `<script type="module">` for every chunk an HTML entry imports when the entry holds only imports (ours does now), instead of one `main-*.js` script plus `modulepreload` links. The prerender now swaps that whole run of tags for the static entry, and still fails the build if the run has no `main-*.js`.
  - `package.json` overrides `@babel/plugin-transform-runtime` to `^7.29.0`: an optional peer chain of plugin-react 6 (`@rolldown/plugin-babel`) otherwise picked the Babel 8 line and clashed with Babel 7 from workbox-build. Nothing installs it; the override only lets npm resolve.
  - Sizes: the app's first chunk is 349 KB (926 KB on Vite 7, Rolldown splits better), total JS about the same (3.63 MB vs 3.57 MB), SW precache 3.27 MB vs 3.20 MB. Static pages load only the static entry and its three small chunks, as before.
- `admin` and `ssr` builds keep their configs (still accepted by Vite 8).

## v5.170.2 - Dependency updates (Firebase 13, Express 5.3, Mongoose 9.11) - 2026-10-15

### Changed

- **Dependencies**, one release for four Dependabot PRs (#283, #281, #278, #279; they close as included here). Lockfiles resolve the newest patch in each range, so a few are a patch newer than the PR named.
  - **Frontend:** firebase 12.19.0 -> 13.0.0 (major; its breaking changes are all in `firebase/ai`, which we do not use: we import only `firebase/app` and `firebase/auth`), TanStack Query 5.104.1 -> 5.104.3 (four packages), framer-motion 14.0.0 -> 14.2.0, i18next 26.4.2 -> 26.4.5, react-i18next 17.0.15 -> 17.0.16, vite 7.3.6 -> 7.3.7, postcss 8.5.28 -> 8.5.30, geo-tz 8.1.9 -> 8.1.10, @playwright/test 1.63.0 -> 1.64.1, @types/node 26.6.4 -> 26.6.5, baseline-browser-mapping 2.11.27 -> 2.11.28.
  - **Backend:** express 5.2.1 -> 5.3.0, express-rate-limit 8.7.0 -> 8.7.1, mongoose 9.10.4 -> 9.11.2, imapflow 2.2.5 -> 2.4.3, mailparser 3.9.35 -> 3.9.39 (still on `he` 1.2.0 through the override; `esmOnlyDeps.unit.test.js` passes), nodemailer 10.0.14 -> 10.1.1, zod 4.6.5 -> 4.6.7, dotenv 18.0.5 -> 18.0.8, @types/node -> 26.6.5.
  - **Root:** prettier 3.9.9 -> 3.9.10.
- **Not included:** #276 (`@vitejs/plugin-react` 6) needs Vite 8; it waits for a Vite 7 -> 8 upgrade.

## v5.170.1 - No repeated Hijri day before a late moon sighting - 2026-10-15

### Fixed

- **A Hijri day could repeat before a month that began late** (found while prototyping the Islamic calendar). With Bangladesh's record "Jumādā al-Ūlā 1448 began 13 Oct 2026" and no record for Rabīʿ al-Ākhir, both 11 and 12 Oct read "30 Rabīʿ al-Ākhir" (a 31-day month), on Home and everywhere the Hijri date shows. A month has 29 or 30 days, so when a country begins a month a day after Umm al-Qura, the month before ended a day later too; `resolveHijriDay` (`utils/hijriOffset.ts`) now carries that day back to the nearest month that can take it (`approachRecord`): a 29-day Umm al-Qura month gets its 30th, and the days in between follow Umm al-Qura one day later. Now 12 Sep = 30 Rabīʿ al-Awwal, 13 Sep = 1 Rabīʿ al-Ākhir, 12 Oct = 30 Rabīʿ al-Ākhir, 13 Oct = 1 Jumādā al-Ūlā. The mirror case (a month that began early) drops the 30th of the nearest 30-day month; a shift of two days uses two months. Records that cannot fit any month within a year keep the old rule. The prerendered Ramadan calendars use the same function; with today's records their dates do not change.
- Example from the tests: a Ramadan 1448 record of 9 Feb alone used to show "30 Shaʿbān" on both 7 and 8 Feb; now 7 Feb = 29 and 8 Feb = 30 Shaʿbān, and Jumādā al-Ākhirah gets its 30th on 10 Dec.

### Tests

- `hijriOffset.test.ts`: T12 (the live Bangladesh record, day by day around both month ends), T2 updated, and T13: for every month of 1447 and 1448 a record at each allowed shift (-2 to +2), and pairs of records with two months between them, every day is the day after the one before and every month has 29 or 30 days.

## v5.170.0 - English city pages, no Arabic pages, a globe language menu and "Request a language" - 2026-10-15

### Changed

- **City pages are English only, except Bangladesh** (Istiak, 2026-10-15). Prayer-time and Ramadan-calendar pages exist in English for all 527 cities and also in Bangla for Bangladesh's 75 (`cityLangs` in `seo/data/cities.ts`). The Ramadan index is English and Bangla.
- **No Arabic pages at all**, and the duʿā, adhkār, Hijri converter, Asmāʾ al-Ḥusnā and zakat pages are English and Bangla only (`SEO_LANGS`). The Arabic strings stay in `chrome.ts`, unused.
- **Build:** 1,634 prerendered pages (3,643 in v5.169.0, 13,792 before that), 1,663 HTML files in all: 602 prayer-time pages (527 + 75 Bangla), 602 Ramadan calendars, 384 Bangladesh monthly district timetables, 2 district indexes, 2 Ramadan indexes, 42 duʿā/adhkār/tool pages, plus Help & Updates (24), the landing (2), app shell, admin page and Google's verification file.
- **Old URLs redirect (301):** any `/ar/...` to the same page in English (bare `/ar` to `/`); `/bn/prayer-times/...` and `/bn/ramadan-calendar/...` with no Bangla page to the English page; removed cities and Qibla pages as in v5.169.0. Only paths with no prerendered file reach the redirect (`vercel.json`). Links on Bangla pages to a city without a Bangla page go to its English page (`cityHref`); hreflang and the language menu list only the languages a page has.
- **One globe button for language, no language name in any header** (room for more languages later):
  - **Static pages** (city, duʿā and tool pages): the globe opens a menu of the page's languages (in their own script) and **Request a language**, a small form with "Language request" filled in and an empty Language field, Send or Cancel. It works without JavaScript as far as the menu (`<details>`); `src/seo/langRequest.ts` opens the form and sends it.
  - **The app's navbar** and the **landing page**: the globe switches English and Bangla directly, as before, without the "EN / বা" or "বাংলা" text. A menu will come with a third language.
  - **Help & Updates** (bayan): a globe menu with English, বাংলা and Request a language, which opens the app's Feedback page with that type chosen (that site may not connect anywhere).
- **Feedback:** a new type **Request a language** on /feedback (`?type=language` selects it), and `POST /api/feedback/language` (language name only, 2 to 60 characters, honeypot, the feedback rate limit). It lands in Admin, Feedback with the category "Language request" and no email, so there is no confirmation email or reply; the review inbox is told. `FeedbackMessage.email` is no longer required by the model (the feedback form still requires it).
- **Fixed:** the static pages' footer linked to `/bn/prayer-times` and `/ar/qibla`, which do not exist; it now opens the app's Prayer Times and Qibla pages.

### Tests

- New backend `languageRequest.e2e.test.js` (stored as a Language request without email, 2 to 60 characters, honeypot, the feedback form still needs an email); `seoRedirect.e2e.test.js` covers the Arabic and Bangla redirects. `seoCities.test.ts`: city languages and links. New e2e `language-menu.spec.ts` (globe only, the menu, Cancel sends nothing, Send posts the language and thanks, a failed send keeps the form, London vs Dhaka languages, the app navbar globe, Feedback `?type=language`); `static-pages.spec.ts`, `bayan.spec.ts` and `routes.spec.ts` updated.

## v5.169.0 - City pages chosen by need: about 500 cities, no per-city Qibla pages - 2026-10-15

### Changed

- **City pages are chosen by need, not population** (Istiak, 2026-10-15). The prerendered prayer-time and Ramadan-calendar pages now cover **528 cities** instead of 1,480, picked by `scripts/seoCityPolicy.mjs` (built by `npm run data:seo-cities` into `src/data/seoCities.generated.json`):
  - **Bangladesh:** every city as before (home market; the 64 district timetables and Ramadan calendars hang off these pages).
  - **Muslim-majority countries:** 1 to 3 cities each (e.g. Pakistan: Karachi, Lahore, Islamabad; Saudi Arabia: Riyadh, Mecca, Medina). Local timetables are everywhere there. The old list had 151 Indonesian, 101 Turkish and 100 Nigerian towns.
  - **Muslim-minority countries with real communities**, where a timetable is hard to find: many cities (UK, Germany, France 20 each; US 30; Canada 12; Netherlands 10; Sweden, Belgium 8; Japan 10; South Korea 6; India 15...). Before, Sweden, Belgium and the Netherlands had one city each.
  - **Countries with very few Muslims:** one city, or none.
  - Cities closer than 25 km to a bigger pick (suburbs, boroughs) are skipped; the GeoNames name Nur-Sultan shows as Astana. 281 cities that already had pages keep their URLs.
- **The per-city Qibla pages are gone** (4,437 pages: mostly one bearing per page). The live Qibla compass at `/qibla` does the job for any place; city pages now link to it.
- **Old URLs redirect (301)** instead of dying: a removed `/qibla/{city}` goes to `/qibla`, a removed `/prayer-times/{city}` to the on-device prayer times at `/prayer-times`, a removed `/ramadan-calendar/{city}/{year}` to the Ramadan calendar index in its language. `vercel.json` sends these paths to the API only when no prerendered file matched (files are served before rewrites), so a kept city is always its static page. The service worker still fetches `/qibla/...` from the network so the redirect reaches installed apps.
- **The app's place search is unchanged:** `cities.generated.json` (still ~1,480 cities) keeps feeding the on-device place index; only the page list moved to its own file.
- **Build:** 13,792 → 3,643 HTML files (prerender ~15 s locally); `sitemap-qibla.xml` is no longer written. Landing copy: "500+ cities".

### Tests

- New `seoCities.test.ts` (about 500 unique cities, at most 3 per Muslim-majority country except Bangladesh, at least 5 in Sweden, Belgium, Japan and South Korea, every Bangladesh city and district town kept, the landing's linked cities kept, existing slugs unchanged) and backend `seoRedirect.e2e.test.js` (the 301 targets in every language, bare pages untouched, the rewrite sits before the app-shell catch-all). `bayan.test.ts` checks the bayan rewrite comes before the catch-all and that the new rewrite skips the bayan host. e2e `routes.spec.ts` drops the Qibla city route.
- `zikrDayByDate.e2e.test.js` used fixed dates (2026-10-11/12) while the server uses the real clock, and started failing on 2026-10-15 once the manual count fell outside the recent-days window. Its dates are now relative to today in Dhaka (test only; no zikr code changed).

## v5.168.0 - A calmer first Home: Zikr and goals only - 2026-10-14

### Changed

- **New default Home** (Istiak, 2026-10-14): until the user chooses, Home shows only the **Zikr** quick section and **Today's goals** (every row). The Salat timeline, Quran and Fasting sections start off: with all four on, a first Home looked crowded. Anyone who saved a choice (the welcome setup or Settings write it) keeps it; a device that never saved one now starts from the new default. The arch's prayer row always stays. The adhkār card lives in the timeline, so it shows once the Salat section is turned on.
- **Welcome setup, habits step:** starts from the same default (Zikr on, goals card on), each habit's switch now says what its Home section gives (Zikr: chosen dhikr one tap away and Log counts; Quran: continue, listen, pick a surah; Fasting: today's fast in one tap and the next sunnah fast), a short line explains the starting point, and the goals card says what it holds (Recommended). English and Bangla.
- **Zikr quick section in sage, not gold:** icon, progress bar, chip numbers and hover use the primary sage, so the card no longer reads yellow.
- **Open counter and Log counts are buttons now:** a border, a surface fill on hover and a sage border, on one line each on a phone.
- **Navbar language button:** a 32x32 box like the theme button on phones, with the globe centred (it was 24 px wide with uneven padding).

### Tests

- `homeQuick.test.ts` / `onboarding.test.ts`: the new defaults, a saved choice (incl. all on) wins, turning one on keeps the rest at default, junk falls back to the default. e2e: a fresh demo Home shows only `quick-zikr` + goals, with bordered one-line buttons; the setup starts with only Zikr on; specs that need every section (quick sections, Home customisation, timeline, adhkār routine) turn them on first.

## v5.167.0 - Daily email login check and alert (LT-2) - 2026-10-14

### Added

- **A daily email check** (LT-2). Email-first sign-up and password reset depend on Zoho SMTP alone, and a changed password or plan made them stop silently. A second Vercel Cron, `GET /api/cron/email-check` (daily 01:00 UTC = 07:00 BD, CRON_SECRET only), logs in to SMTP for each sender with nodemailer `verify()` (connect, TLS, AUTH; nothing is sent). The run fails when the account-email sender (`ansar`) is not working or any configured sender is refused; the outcome per sender (e.g. `sadaqah FAILED (Invalid login: 535 ...)`) is kept in `CronRun` and shown in Admin, Ops health.
- **The alert:** `GET /api/health/email` answers 200 only when the last check passed and is under 36 hours old; otherwise 503 with `state` `failed`, `stale` (the cron stopped) or `never-run`. It never says which sender or why. A status-page monitor on it emails through Better Stack, so the alert does not depend on the broken mail server.

### Setup (Better Stack)

- Add a 5th monitor: **Email**, `https://bustandeen.com/api/health/email`, "URL becomes unavailable", check every 30 min is enough, alert after 2 failed checks. Turn it on after the first daily run (or it shows down with `never-run`). Needs `CRON_SECRET` on Vercel (v5.166.0).

### Tests

- New `emailHealth.e2e.test.js` against a tiny fake SMTP server: the cron route needs the secret, never-run is 503, all logins ok gives 200, a refused login fails the run (502), keeps the last success and stores no password, the public endpoint hides the sender and reason, and a check older than 36 h is stale. `cron.e2e.test.js` checks the second cron in `vercel.json`.

## v5.166.2 - Deep health check touches the database (LT-3) - 2026-10-14

### Added

- **`GET /api/health/deep`** (LT-3). The status page's API monitor watches `/api/health`, which never touches MongoDB, so a database outage (Atlas down, a changed password, the M0 cap) raised no alert. The deep check pings MongoDB and reads one collection's metadata (5 s timeout): `200 {ok, database: "up", latencyMs}` or `503 {ok: false, database: "down"}`. The reason is only logged, never returned. Results are cached for 15 s, so the public route cannot be used to load the database; `Cache-Control: no-store`. `/api/health` itself stays a no-database check.

### Setup (Better Stack)

- Add a 4th monitor: **Database**, `https://bustandeen.com/api/health/deep`, "URL becomes unavailable" (a 503 counts as down), same settings as the API monitor (3 min, alert after 2 failed checks, email), and add it to the status page as _Database_.

### Tests

- New `health.e2e.test.js`: `/api/health` unchanged, deep check 200 while MongoDB answers, 503 without details when the ping fails or the connection is gone, and one probe per 15 s.

## v5.166.1 - Weekly encrypted database backups (LT-6) - 2026-10-14

### Added

- **Weekly database backups** (LT-6). Atlas M0 has no backups and local dev writes to the live database, so a weekly GitHub Action in a PRIVATE repo (`isttiiak/bustandeen-backups`, Saturday 03:00 BD) runs `ops/backup/backup.sh`: `mongodump` of `ihsan` (gzip archive), encrypted with gpg (AES-256, symmetric passphrase), then **decrypted again and restored into a throwaway MongoDB** (`ihsan_restorecheck` on the job's service container) to prove it opens: no failed document and every collection back, else the run fails and GitHub emails. The encrypted file and its SHA-256 are committed to the private repo (newest 12 in the tree, older in history). The URI and passphrase reach the tools only through the environment; plaintext is deleted on exit.
- **Why a private repo:** this repo is public (public Action logs and artifacts), and GitHub turns off a public repo's schedules after 60 quiet days. The reviewed copy of the private workflow is `ops/backup/backup-workflow.yml`.
- **Restore note:** `ops/backup/README.md`: setup (read-only Atlas user, passphrase in a password manager, `gh` commands for the repo and secrets), and a restore that goes into `ihsan_restore` first, then one collection or everything with `--drop`; Windows tools (Git for Windows' gpg, MongoDB Database Tools).

### Tests

- New `backup-selftest.yml` (runs when `ops/backup/` changes): seeds a fake database in a `mongo:8` service, runs the script, checks 53 documents and 4 collections restored with 0 failed, no plaintext in the file, a wrong passphrase cannot open it, the checksum, the check database dropped and the source untouched.

## v5.166.0 - Monthly rebuild runs from Vercel Cron (LT-1) - 2026-10-14

### Changed

- **The monthly rebuild no longer depends on a GitHub schedule** (LT-1). The repo is public, and GitHub turns off scheduled workflows after 60 days without a commit, which would freeze the district timetables (this month and the next two) and the Ramadan calendars at their last build. A Vercel Cron (`vercel.json` `crons`) now calls `GET /api/cron/rebuild` on the 1st of every month at 00:30 UTC (06:30 in Bangladesh; Hobby runs it within that hour), and the API POSTs the Vercel Deploy Hook. The GitHub workflow stays for manual runs only (renamed "Manual rebuild").
- **Cron routes are locked:** only a request with `Authorization: Bearer $CRON_SECRET` (which Vercel Cron sends) gets in; without `CRON_SECRET` set every cron route answers 503, so nobody can trigger a deploy. The hook URL is never logged or stored.
- **Ops health shows scheduled jobs:** each job's last run, its outcome and the last success are kept in a new `CronRun` collection (one document per job, keyed by name, no new index), since Vercel Hobby keeps logs for only one hour.

### Setup (Vercel > Project > Settings > Environment Variables, Production)

- `CRON_SECRET`: a long random string.
- `VERCEL_DEPLOY_HOOK_URL`: the same Deploy Hook URL as the GitHub secret.

### Tests

- New `cron.e2e.test.js`: 401 without the secret and 503 when none is set (no deploy called), a run POSTs the hook and is recorded without the URL, a failed hook answers 502 and keeps the last success, and `vercel.json` has the monthly cron while the GitHub workflow has no schedule left.

## v5.165.0 - One on/off switch everywhere, Salat analytics cards - 2026-10-14

### Changed

- **A shared Bustan `Switch`** (`components/Switch.tsx`) replaces all 22 daisyUI `toggle`s: Onboarding, Settings, Home layout, Salat/Zikr/Quran settings, Rayhanah (page + drawer), Share. It is a real checkbox with `role="switch"`, so wrapping labels still toggle it and screen readers announce on/off; the invisible input is a 44x44 tap target around the drawn track; colours come from theme tokens (sage by default, gold/info/pink tones), with a gold focus ring and a dimmed disabled state. Rayhanah's daisyUI `toggle-secondary` was the dark sage, kept as sage.
- **No more daisyUI `card-body`** (T3.2 leftovers): Salat analytics cards use the app's usual `p-5 space-y-3` (a little tighter than card-body's extra flex gap); Kaza debt, Mosque trend and Zikr trend charts keep their exact spacing with `flex flex-col gap-2`.

### Tests

- `components/switch.test.ts`: the Switch is a 44px `role="switch"` checkbox on tokens, and no app `.tsx` uses daisyUI `toggle` or `card-body`. e2e specs find the switches by role `switch`.

## v5.164.2 - What's new on bayan matches the app version - 2026-10-14

### Fixed

- **bayan.bustandeen.com's What's new stopped at v5.162** while the app was on v5.164.1. It now has entries for 5.163.0, 5.164.0, 5.164.1 and this release, and every entry shows the full version, as the app's footer does (5.164.2, not 5.164).

### Added

- **A guard:** `bayan.test.ts` fails if the newest What's new entry is not the app's version in `package.json`, so every version bump must add a plain-words entry in English and Bangla (`src/seo/bayan/releases.ts`). Versions must also be listed newest first.

## v5.164.1 - Unknown pages on bayan.bustandeen.com show "not found" - 2026-10-14

### Fixed

- **A mistyped address on bayan.bustandeen.com showed the app's shell** (for example `/admin` or `/api/health`) instead of "not found". When a bayan page does not exist, Vercel goes on to the next rewrite, and the app's catch-all answered it. The catch-all now skips the bayan host, so those addresses return 404. Nothing could be signed into or saved there (the bayan security policy blocks every connection), and the admin panel was never served on that host.

## v5.164.0 - Help & Updates at bayan.bustandeen.com - 2026-10-14

### Added

- **bayan.bustandeen.com, Help & Updates**, in English and Bangla (approved prototype `docs/design/bayan-help-updates.html`). Eight short guides (Getting started, Salat and kaza, Fasting, Zikr counter, Quran habit, Musafir, Rayhanah, Friends and Noor), What's new (each release in plain words, newest first), How we calculate (prayer times, the day boundary, the Hijri date, qaṣr, kaza: a description of what the app does, never a ruling) and Credits. Every guide says only what the app does today, checked against the code, in the app's own words for buttons and pages.
- **Static and private:** prerendered with the SEO pages into `dist/bayan/` (24 pages), loading only the app's stylesheet and a 1 KB guide filter on the home pages. No app, no sign-in, no service worker, no analytics, no request to any other site. Its own security headers (scripts only from itself, no connections, no frames), canonical URLs and hreflang on the bayan host, and its own sitemap (listed in robots.txt).
- **Addresses:** the home pages are `bayan.bustandeen.com/home` and `/bn/home`, and `bayan.bustandeen.com` opens the right one. (`/` and `/bn` on that host would otherwise serve the app's own landing pages, which Vercel serves as files before any rewrite.) `help.bustandeen.com` and `bustandeen.com/bayan/...` redirect there (301).
- **In the app:** a "Help & updates" link in the footer and a card on About, opening the guides in the app's language.

### Tests

- New `src/seo/bayan/bayan.test.ts` (both languages complete, no em dash, Bangla in Bangla script, releases newest first, every page renders with one h1 and no script, the hosting rules and headers) and Playwright `bayan.spec.ts` on `bayan.localhost` (`vite preview` answers it like the real host): redirects, the filter, no app scripts, axe and 44px targets in English and Bangla. `check-csp.mjs` checks two bayan pages against their policy.

## v5.163.0 - The admin panel moves to admin.bustandeen.com - 2026-10-14

### Changed

- **The admin panel is now its own site, admin.bustandeen.com** (origin isolation). Its sign-in and second-factor proof are stored only there, never next to the app's, and the page loads none of the app: no app Firebase, no service worker, no install manifest, no analytics, and admin data is no longer kept in this device's query cache. `bustandeen.com/admin` and every `/admin/...` link redirect there (301) with the same path; `admin.bustandeen.com/` opens the panel, and any other path on it goes back to bustandeen.com. Every admin signs in once more on the new site (with a code, if the second-factor switch is on). The sign-in, roles, TOTP and backup codes work as before.
- **The admin site has its own, stricter security headers:** scripts only from itself, no frames, no workers, connections only to our API and Firebase sign-in, `noindex`, no location access. The admin Firebase app now uses email and password only (`initializeAuth`, no popup helper), so it never loads Firebase's auth frame.
- **The admin API answers only on the admin site** once `ADMIN_HOST=admin.bustandeen.com` is set on Vercel (plus previews and local dev), and only the admin site may call it from a browser. bustandeen.com can no longer use it at all. Without the variable nothing changes.
- **The old admin sign-in left on bustandeen.com is removed once** (the admin Firebase user and the second-factor proof), only on the production site. The app's own sign-in is untouched.
- Inside the app, "Admin Panel" in the menu and the admin password-reset page open the admin site with a full page load. On previews and in local dev the panel stays at `/admin` on the same host.
- **Build:** the admin page is built in its own Vite pass (`vite.admin.config.ts`, files under `assets/admin/`), so the app's own chunks, the static pages and the service worker's precache are exactly as before. As a second page inside the app's build it had re-split the app (the static pages' lazy import of the app ended up behind a facade) and picked up the app's install manifest.

### Tests

- New `adminSite.test.ts` (the app no longer contains the panel, the admin page has no app Firebase, worker, manifest or saved cache, the redirects, headers and links, the one-time cleanup) and backend `adminHost.unit.test.js` (host guard and admin CORS). New Playwright spec `admin-site.spec.ts` (no worker or manifest, axe, the hand-over from inside the app). `check-csp.mjs` also checks `admin.html` against the admin policy.

## v5.162.0 - Quran habit and Ramadan open for guests, Status link (U10 follow-ups) - 2026-10-14

### Changed

- **Guests can now open the Quran habit, Khatam, Hifz, Bookmarks and Ramadan pages** instead of the "built from your own record" preview. They show what a brand-new account starts with (Hifz targets 3 new and 15 revision, khatam not started, no bookmarks yet), never sample data. The first save (start a khatam, save a dua, start memorising, change Hifz targets, bookmark an ayah in the reader, log a Ramadan fast, tarawih or a prayer in the Ramadan card) opens the same sign-in sheet as Salat and Fasting, with its own reason: "Keep your Quran journey" or "Keep your Ramadan record". Nothing is saved for a guest. Unverified accounts still see the verify-email step. Quran analytics and Ramadan analytics keep the preview gate.
- **The reader's bookmark button now shows for guests too** (it used to be hidden); a tap asks to sign in.
- **The zikr counter no longer shows the browser's "Leave site?" warning to guests.** Their counts have been kept on this device since v5.161.0 (saved on page hide), and the note under Count already offers to save them, so the warning only got in the way.

### Added

- **A "Status" link** in the footer and a "Is Bustandeen up?" card on the About page, both opening status.bustandeen.com (live uptime of the app, website and server). A plain link: nothing loads from it until it is opened.

### Tests

- `signInSheet.test.ts` covers the opened routes, a guard before every write on those pages (including the Ramadan prayer card) and the removed prompt; the Playwright gate spec starts a hifz ayah and a khatam as a guest and checks the sheet. New copy in English and Bangla, no em dashes.

## v5.161.0 - Explore freely, sign in to save (U10) - 2026-10-14

### Changed

- **Guests now see the real app and are asked to sign in only when they save something.** One shared sign-in sheet replaces the separate Salat, Fasting and Zikr prompts. It opens on the first save (Done, Kaza, Miss, a fast, a vow...), says why an account helps ("Keep your prayer record", "Keep your fasting record"), and offers Create free account, Sign in, or Keep exploring (which changes nothing). Both sign-in buttons bring the person back to the same page afterwards. No lock icons, no "required".
- **Zikr counting is never interrupted.** After a guest's first tap, a small note under Count says how many counts are on this device and not in the record yet, with "Save them". The counts stay on this browser through sign-in and are saved to the account then (as before). The note sits below the Count button, so the button never moves.
- **Pages built from your own record show a preview instead of "Sign in required".** Analytics pages show a clearly marked example chart and "See your journey take shape"; Settings, Profile, the Quran habit pages and Ramadan say the page is built from your own record. Each has "See an example", which opens the demo on that same page.
- **Rayhanah and Friends are view only for guests.** Both show what the feature does. Rayhanah's "Log today" opens the sheet with its privacy reason (encrypted, never shared with friends, never sent to any AI); Friends shows one card that says why an account is needed, with no add or invite. Nothing is entered or kept for a guest.
- **Landing page:** the "Explore as Brother / Sister" demo buttons are gone; the second button is now "Explore the app first" (opens Salat). The "Try it" cards open the real pages (Salat, Zikr, Quran reading, Fasting, Friends, Rayhanah) instead of the demo. The demo itself stays (`/demo/brother`, `/demo/sister`, "See an example") and the e2e tests open it directly.
- **The Quran surah list now lives at `/quran/read`** (was `/quran/browse`), the same path as each surah (`/quran/read/7`, or `/quran/read/7?start=10` to open at an ayah), so trimming a surah link back to `/quran/read` opens the list instead of a 404. Old `/quran/browse` links, bookmarks and installed apps still open it (redirect).

### Fixed

- **A guest's zikr counts were wiped before they could be saved.** Firebase reports "no user" on every guest page load and when a sign-in page loads it, and the app treated that like a sign-out and cleared this device's counts. So the old "Sign in to save" promise never held. Now only a session ending (sign-out, or an expired session on a shared device) clears them; a guest's taps survive a reload and the trip to sign-in, and are saved once the account is there. Sign-out still clears them as before.

### Tests

- All new copy in English and Bangla, no em dashes, every button at least 44px. New unit test (`signInSheet.test.ts`) and Playwright spec (`sign-in-gate.spec.ts`, with axe and 44px checks on the sheet, gate and view-only pages).

## v5.160.10 - Node 24 pinned for production builds - 2026-10-13

### Changed

- **The server and build now ask for Node 24 exactly** (`"node": "24.x"`, was `>=22` / `>=18`). With `>=22`, Vercel builds with the newest Node it offers, so the day it adds Node 26 the site would switch to an untested major on its own. Now a Node upgrade happens only on purpose (planned for 2027, before Node 24's end of life on 30 April 2028). Matches `.nvmrc` and CI. Nothing changes for users.

## v5.160.9 - One-line promise on the landing page (BIZ-03) - 2026-10-13

### Added

- **The landing page now says in one line what sets Bustandeen apart**, right under the title, in English and Bangla (on `/`, `/bn` and the in-app landing): "Every verse and hadith shown with its source. Your data, never sold." It repeats only what the app already does (every Quran verse and hadith links to quran.com or sunnah.com with its number; no ads, no data sales), so it stays true. A landing test keeps it in the hero.

## v5.160.8 - Founder mailbox in the Bustan Arch style (admin) - 2026-10-13

### Changed

- **Admin: the founder mailbox on the compose page** now uses the same cards, buttons, status pills, filter chips and reply box as the Feedback inbox, in both themes (it still used the old small buttons and faint text). Its text is readable (no ink below 70%), the filter chips say which one is on, and the reply box has a label. It is now part of the admin screens test.

## v5.160.7 - Salat sign-in prompt in the Bustan Arch style - 2026-10-13

### Changed

- **The Salat "Sign in to track prayers" prompt** now uses the shared Bustan dialog and buttons in both themes (it still used the old buttons and faint text), and opens at the top level of the page like the Fasting and Zikr dialogs, so no page layer can keep it under the navbar. It is announced as a dialog with its title. A new Salat screen test checks every full-screen Salat overlay and the prompt's style.

## v5.160.6 - The "Don't lose your counts" card fits a phone - 2026-10-13

### Fixed

- **The guest "Don't lose your counts" card ran off the side of a phone** (a guest with unsaved zikr counts on any page saw the message and the "Leave without saving" button cut off). It is now a card that fits the screen, in the Bustan style in both themes: Sign in to save and Create account side by side, Leave without saving under them.
- **It no longer covers the Count button on the zikr counter.** The counter has its own sign-in prompt, so the card now shows only on the other pages.

## v5.160.5 - Zikr dialogs in the Bustan Arch style, reset confirm readable in dark - 2026-10-13

### Fixed

- **The "Reset counter?" confirm's note was invisible in the dark theme** (white text on the white confirm card). It is now dark text, like the title.

### Changed

- **Zikr dialogs and controls use the shared Bustan styles in both themes**: the sign-in prompt, "Set starting count", "My zikr list", the auto-play Start/Stop buttons and the reset confirm (they still used the old buttons and inputs). In the sign-in prompt, "Keep counting" now comes before "Leave without saving"; in "Set starting count", Cancel sits on the left like the app's other dialogs. Every button is at least 44 px tall, "My zikr list" has a labelled close button, and the three dialogs are announced as dialogs with their titles. The Zikr screen test checks all of this.

## v5.160.4 - Sign-out confirm in the Bustan Arch style - 2026-10-13

### Changed

- **The "Sign out?" confirm** now uses the shared Bustan card and buttons in both themes (it still used the old card and a small red button). Signing out is not destructive, so the confirm button is the usual sage one, and Cancel sits beside it at full height. The dialog is now announced as a dialog with its title. A navbar test checks it.

## v5.160.3 - The "page not found" screen in the Bustan Arch style - 2026-10-13

### Changed

- **The "page not found" screen** now uses the Bustan Arch style like the rest of the app: one arch card with the shared primary button, in both themes (it still used the old card, the large button and the glass shadow). The page heading is now its only `h1`. A new screen test checks it.

## v5.160.2 - Zikr sign-in prompt opens above the navbar - 2026-10-13

### Fixed

- **The Zikr "sign in to keep your counts" prompt opened under the navbar** (its top edge was hidden on a phone). Like the Fasting dialogs in v5.160.1, it now opens at the top level of the page. A new Zikr screen test checks that every full-screen Zikr overlay does this.

## v5.160.1 - Fasting dialogs open above the navbar - 2026-10-13

### Fixed

- **The Fasting sign-in prompt, the makruh-day note and the fast type sheet opened under the navbar** (their top edge and close button were hidden on a phone). The page sits in a layer below the navbar, so these three now open at the top level of the page, like the app's other dialogs. A screen test checks that every full-screen Fasting overlay does this.

## v5.160.0 - Zikr days matched by date, the saved place's clock everywhere - 2026-10-13

### Fixed

- **A zikr day saved under two time zone offsets was split** (a tab left open across a DST change, a phone that changed zone, or a phone on another zone than the saved place). A day's bucket is stored at "local midnight" for the offset that was sent (12 Oct at UTC+6 = 18:00 UTC, at UTC+1 = 23:00 UTC), and today's total, subtracting a count and the first/last day of the charts looked for that exact instant, so they missed the other bucket (today's count looked too low, a subtraction did nothing). Now the server matches a day by its date, as Correct-a-day, streaks and Noor already did: today's total and the charts count every bucket of the day, an add goes into the day's existing bucket, and a subtraction takes from the day's buckets (largest first, never below zero, lifetime totals move by what was actually taken). Best day groups by date. No stored data is changed or moved.
- **Worship correlation** without a day sent used the UTC date; now the user's day.

### Changed

- **The app sends the saved place's clock offset everywhere** (it was the phone's) and anchors zikr counts at noon on the place's clock, so a far-zone phone's server-side "today", "prayers due" and Isha hour follow the place. For anyone whose phone is in the saved place's zone, or without a saved place, every value sent is exactly what it was (tested across five zones and both DST changes); the server's date matching means no day can split because of it.

### Removed

- Two unused API endpoints, `POST /api/analytics/streak/check` and `GET /api/analytics/compare` (no screen called them; both used a fixed Dhaka offset or the server's own clock for the day).

## v5.159.5 - Automatic Hijri date follows the saved place's country - 2026-10-12

### Fixed

- **A traveller or anyone with a saved place in another country got the phone's country for the Automatic Hijri date** (a guest on London time with Dhaka saved got GB, so the Bangladesh committee's record was ignored and the date was Umm al-Qura's). The country is now the profile country (unchanged, it still comes first), else the saved place's country (from its time zone, on the device), else the phone's zone. Same-zone users are unchanged. It is re-checked after navigation (where a location is saved), on focus and once the zone map has loaded; an unchanged country does nothing. Unit tests and a Playwright test (London phone, Dhaka saved, BD record: 30 Rabīʿ al-Ākhir on 12 Oct).

## v5.159.4 - Time-of-day charts on the saved place's clock - 2026-10-12

### Fixed

- **Zikr and Quran "time of day" charts were shifted for a phone in another time zone** (a phone on London time with Dhaka saved showed Dhaka mornings 5 hours early). These two charts now group by the saved place's clock, like the rest of the app since v5.159.0. Only these charts change: they regroup real moments by hour and write nothing. Day totals keep their stored keys (the phone's offset already agrees with the place's day), so no worship data moves. For anyone whose phone is in the saved place's zone, or without a saved place, the app sends exactly what it sent before (tested across five zones and both DST changes).

## v5.159.3 - A new moon-sighting record shows at once - 2026-10-12

### Fixed

- **A new committee record only showed after a reload**: on 12 Oct the Bangladesh record "Jumādā al-Ūlā 1448 began 13 Oct" was live, but the app kept Umm al-Qura's 1 Jumādā al-Ūlā (instead of 30 Rabīʿ al-Ākhir) until the page was reloaded. The Hijri date is read from the on-device copy of the records while a screen draws; the new copy was saved but nothing redrew. Now a changed record list or country fires a change event and the app redraws every Hijri date (no remount, nothing lost). Unchanged refetches do nothing. Unit tests, and a Playwright test that holds the record back until Home has drawn, then expects 30 Rabīʿ al-Ākhir without a reload (it failed before the fix).

## v5.159.2 - Quieter server logs - 2026-10-12

### Changed

- **No more Mongoose deprecation warning in every function log**: the 29 `findOneAndUpdate`/`findByIdAndUpdate` calls that passed `new: true` now pass `returnDocument: 'after'`, the documented replacement. Same document returned, no behaviour change.

## v5.159.1 - Duha ends at the same time on every screen - 2026-10-12

### Fixed

- **Home and Prayer Times showed different Duha end times** (Dhaka, 12 Oct: Home "Duha (Chasht) 06:40 - 11:32", Prayer Times "Ishraq / Duha 06:15 → 11:37", forbidden Istiwa' 11:37-11:47). Home ended Duha 15 minutes before Dhuhr, a number no cited rule gives, leaving a 5-minute gap before the forbidden window. Duha now ends where the Istiwa' (zenith) window starts (10 minutes before Dhuhr, Sahih Muslim 831, Sahih al-Bukhari 585) on both screens, from one shared helper (`getIstiwaStart`). Home keeps Ishraq (sunrise +20 to +45 min) and Duha (from +45 min) as separate labels. Tests pin both ends.

## v5.159.0 - Prayer times right wherever the phone's clock is set - 2026-10-12

### Fixed

- **A saved location far from the phone's time zone gave the wrong prayer, day and date** (report: a phone on UK time with Dhaka saved showed "Isha, ends in 4h 16m" after Fajr had begun in Dhaka). The prayer maths was right; the DAY around it came from the phone's clock:
  - The **tracking day** (salat, zikr, Quran logs) was the phone's date compared with Dhaka's Fajr, so logs could land a day early or late, and the Salat page then computed that wrong day's times.
  - The **Prayer Times page** only recomputed when the phone's date changed, so it kept yesterday's Dhaka times for hours.
  - The **Hijri date, Friday and the special-day cards**, the **fast's date**, the Salat and Fasting pages' times for a chosen day, Ramadan's tomorrow Fajr and Musafir's "left after which prayer" all read the phone's date.
  - Now **every day the app talks about is the saved place's day**: it starts at that place's Fajr (or Maghrib/midnight, per Settings) and is named by that place's calendar, decided by comparing instants, so it holds for any phone zone. A worldwide test checks 88 phone-zone and city pairs (date line, high latitude, DST, Beijing time in Tibet) every 50 minutes over three seasons against each city's real time zone.
- **Hijri date and Friday jumped two days for an hour on the night clocks spring forward** (everyone in a DST country, e.g. London 28-29 March): the next Islamic day was found by adding 24 hours instead of one calendar day.
- **Far north in summer, ʿIshāʾ after midnight**: with an 18° method ʿIshāʾ can begin after midnight (London in June: ~00:50, Fajr ~01:15). From midnight until then the arch said "ʿIshāʾ"; it is still Maghrib.
- **Samoa, Tonga and Kiribati** (UTC+13/+14 at longitudes west of the date line): prayer times for a date were a day off.

### Added

- **The saved place's own time zone, found on the device**: a small zone map (`@photostructure/tz-lookup`, CC0, 29 KB, loaded in the background; the location never leaves the device). Until it has loaded, the old estimate is used (a place within 3 h of the phone shares its zone).
- **Times on the place's clock**: when the phone is set to another zone, prayer times, the arch clock and dates are shown as people in that city read them, labelled "Dhaka time".
- **"Your phone is on a different time zone" card** under the Home arch (most often a traveller whose location is still home): Update location (opens the location settings) or Keep Dhaka (asked again for another zone). Not shown in demo mode.

### Changed

- **Default calculation method and ʿAṣr school follow the saved place's country** (from its zone), not the phone's. Only for people who never picked them; a saved choice still wins.

## v5.158.7 - firebase-admin 13.10, node-forge gone - 2026-10-12

### Changed

- **Server: firebase-admin 12 -> 13.10** (sign-in token checks, account emails, admin accounts). 13.10 no longer uses node-forge, so the last production audit exception (GHSA-86w9-cpqp-85rv, never reachable: only our own key was parsed with it) is removed from `scripts/audit-gate.mjs`. Production audit: 0 advisories in both workspaces.
- Checked on a Vercel preview with the function logs open before merging (firebase-admin 14 crashed the function at start-up on 2026-09-20; 13.10 is the version without node-forge that keeps CommonJS).
- `tests/esmOnlyDeps.unit.test.js`: google-auth-library 10's gaxios loads node-fetch 3 (ESM-only) with `await import()`, which CommonJS supports. That one edge is allowed, and a test fails if gaxios ever `require()`s it.
- `@firebase/util`'s install script is denied in the backend too (it only fills Firebase App Hosting config), as in the frontend.

## v5.158.6 - City pages show the city's own day - 2026-10-12

### Fixed

- **Prayer times city pages** (`/prayer-times/<city>`): the times are now those of the city's own date at build time. The build runs in UTC, so a city west of UTC built between 00:00 UTC and its own midnight (the Americas, 00:00-08:00 UTC) showed the next day's times under today's date (about a minute off). On the date-line islands (clock UTC+13/+14 west of 180°: Samoa, Tonga, Kiribati Line Islands) the times would have been a whole day off; none of these cities is in the list today, but the rule now holds for them.
- **Ramadan calendars** (`/ramadan-calendar/<city>/<year>`): in cities west of UTC (the Americas) every row's date showed the day before (1 Ramadan 1448 read "Feb 7" in New York instead of "Feb 8"); the times were already right there. On the date-line islands the times now match the row's date too.
- How: as in the app (v5.159.0), a city's day is the calculation day whose Dhuhr falls on that date in the city's time zone (`computePrayerTimes` in `src/seo/utils/calc.ts` now takes the civil date and the zone). Same formatter cache as before, no new per-call formatter. The Bangladesh monthly timetables and Ramadan pages are unchanged (UTC+6).

## v5.158.5 - Day-by-day activity in Admin - 2026-10-12

### Added

- **Admin home, "Day by day (last 90 days)"** (audit T4.6, Servant only): one small chart per measure with today's number, the 7-day average, a hover value per day and a 30-day table.
  - **Opened the app**: each person counted once per day (Bangladesh days), from this version on. A User field remembers only the day of the last count (`activeDay`); no history of who was active is kept.
  - **Logged salat, zikr, Quran, a fast**: how many people logged each, from the worship logs (salat counts Done or Kaza and nafl, not the automatic Miss). Available for the last 90 days straight away; each finished day is computed once and saved (`DailyActivity`, one document per day), so the page does not scan the logs again.
  - `GET /api/admin/stats/daily`. Counts only; no new index.

## v5.158.4 - Easier to read Fasting cards - 2026-10-12

### Changed

- **Fasting page, readability** (Istiak approved the prototype): the Sunnah-fast explanation is 14px instead of 12px, the counters' labels ("This month", "Qada left", "All time", "Manage") are 12px in normal case instead of 10px capitals that wrapped on phones, and small grey texts (hadith grade, the Manage sheet's progress and finish estimate) are larger and no longer below the readable contrast level.
- The hadith source and "Learn more" now share one row, removing an empty gap on phones (each link keeps its 44px tap height).

## v5.158.3 - App errors on devices are reported (no tracker) - 2026-10-12

### Added

- **Errors the app hits on people's devices are now reported to our own server** (audit T1.1 follow-up; before, a crash in someone's browser was invisible to us). Uncaught errors, unhandled promise rejections and screens that crash (the "Something went wrong" page) send one short report each, at most 10 per page load, to `POST /api/client-errors`. No third-party service.
  - The report holds the error message (addresses, emails and long numbers removed again on the server), our code file and line, the page type (private pages as `/private`, the same redaction as analytics) and the app version. No account, IP address, device ID or page address is stored.
  - Daily counts are kept for 30 days and shown in Admin, Ops health, "App errors on devices".
  - Not reported: errors from browser extensions or other sites' scripts, a missing file after an update (already handled), API errors (the server logs those), development builds.
- The privacy page says so (English and Bangla).

### Fixed

- The API's CORS rules now allow the admin two-step header (`X-Admin-MFA`). Production was not affected (the app calls its own origin); local development would have failed admin requests once two-step sign-in is on.

## v5.158.2 - Security policy enforced on the website - 2026-10-12

### Security

- **The website's Content-Security-Policy is now enforced** (audit T1.3b), after running in report-only mode since v5.62.0. Pages may load scripts, styles, fonts, images, audio and connections only from the sources the app actually uses. Anything else is blocked and reported (origins only, daily counts in Admin, Ops health).
- Reviewed before switching, 9-11 Oct: the only report from the live site came from the celebration confetti, which drew in a background worker built from a `blob:` address. It now draws on the page itself, so the policy stays strict (`worker-src 'self'`). The other reports were the Vercel preview toolbar, a browser extension and preview builds.
- Removed the inline-script hash kept for pages cached before v5.87.0.
- The npm audit exception for node-forge (reached only through firebase-admin 12, used only to read our own key) is reviewed again and moved to 15 Jan 2027. firebase-admin 13.10 no longer needs node-forge; trying it on a preview is the next step.

## v5.158.1 - Old API routes removed - 2026-10-11

### Removed

- **Pre-T3.6 friends-privacy aliases:** `leaderboard` and `invisible` in `GET /api/social/summary` (use `circle` and `privacy.visibility`) and `PATCH /api/social/invisible` (use `PATCH /api/social/privacy`). They were kept for app versions cached before v5.125.0.
- **`GET /api/social/noor`**, used by the navbar Noor capsules removed in v5.135.0. Today's Noor is the user's own row in the circle; all-time Noor is in `GET /api/social/alltime`.
- **`GET /api/user/export/all`**, the old "All my data" route. Since the version-3 backup (U6) it returned the same file as `GET /api/user/export`.
- Removed ahead of the planned dates (17 and 24 Oct) with Istiak's go: very few installed copies of the app exist. An installed app from before v5.135.0 should be reopened (or reinstalled) to load the current version.

## v5.158.0 - Two-step sign-in for admins - 2026-10-11

### Security

- **Two-step sign-in for admin accounts** (audit T1.4, SEC-03): after the password, a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, Aegis, 1Password). While it is on, a stolen admin password alone no longer opens the panel or any `/api/admin/*` route; without the second step they answer `403 mfa_required`.
  - **The Servant switches it on or off for every admin** (Manage Ansars, "Two-step sign-in"). It starts **off**, so nothing changes at this update: admins keep signing in with the password until the Servant turns it on. Off is meant for busy development; switching needs a recent password entry and is audit-logged. Authenticators already set up are kept while it is off, so turning it back on asks for a code again without a new setup.
  - **Setting up:** any admin can set it up early ("Set up my authenticator now" for the Servant while it is off); once it is on, anyone without one sets it up at the next sign-in (scan a QR code, type the first code) and gets 8 one-time backup codes to keep away from the phone. Setup needs a password entry from the last few minutes.
  - Codes are checked by our own server (standard TOTP, RFC 6238), not by a new service, and with no new package. Firebase's own option would have capped the whole app at 3,000 daily users on the free plan. The authenticator secret is stored encrypted, backup codes only as hashes, each code works once, and code attempts are limited to 10 per 15 minutes.
  - The second step lasts as long as the admin sign-in (12 hours) and is asked again in a new sign-in. Ending an admin's sessions (deactivation, password change) ends it too.
  - **Lost phone:** sign in with a backup code, or the Servant uses **Reset authenticator** on Manage Ansars (the admin sets up a new one at their next sign-in). For the Servant's own account without any backup code: `npm run admin:reset-mfa --prefix backend -- --email <email>` (dry run by default, `--apply` to reset).
  - Setup, backup-code sign-ins and resets appear in the audit log.
- The server now logs a warning while a `SERVANT_BOOTSTRAP_PASSWORD` / `ANSAR_BOOTSTRAP_PASSWORD` is still set for an admin that already exists. Delete them from Vercel.

## v5.157.0 - Moon sighting by month start (a 30th day of Ramadan can show) - 2026-10-11

### Changed

- **Moon-sighting records now say when a month began** ("Ramadan 1448 began on 9 Feb 2027 in Bangladesh"), as the national committee announces it, instead of shifting the Umm al-Qura date by a day. A Hijri month has 29 or 30 days and starts on the announced sighting. A shift could not show a 30th day when Umm al-Qura's month has only 29. Ramadan 1448 may be exactly that: Umm al-Qura's Eid is 9 Mar 2027; if Bangladesh starts on 9 Feb and fasts 30 days, 10 Mar must read "30 Ramaḍān" (a fasting day). Before, it read "1 Shawwāl" (Eid), whatever the record said. On Automatic, the app now:
  - counts each announced month from its first day: days 1 to 29, and day 30 when the next month's announcement comes later;
  - shows the day before a late start as the last day of the previous month, never an early "1 Ramaḍān" (before, a record entered from the announced first day left Umm al-Qura's 1st showing a day early);
  - between announcements, follows Umm al-Qura shifted like the latest record (a forecast, as before);
  - shows plain Umm al-Qura where no record exists (unchanged). A user's own offset still wins.
- **Admin, Moon sighting:** pick the Hijri month and year, then the date its 1st fell on in that country. The form shows how far that is from Umm al-Qura and previews the resulting Hijri dates. The server refuses a start more than 2 days from Umm al-Qura's 1st, a second record for the same month (deactivate the old one first) and a month that would not have 29 or 30 days next to its neighbours.
- **Settings, Hijri date:** Automatic shows the announced month's start and how far it is from Umm al-Qura (now also "two days after/before").
- **Prerendered Ramadan calendars** (Bangladesh districts) use the same rule: 30 fasts once Shawwāl is announced after a 30-day month. Without records every page is byte-identical to before (all 4,440 Ramadan pages compared).
- App builds from before this version still read the records through derived fields (shift and its first day). They can shift by only one day, so a 30th day after a 29-day Umm al-Qura month stays wrong on them.

## v5.156.1 - Right day after midnight in Europe, special days under the arch - 2026-10-11

### Fixed

- **After midnight in summer time, Europe (and other places whose clock runs ahead of the sun) counted the previous day.** The day at the prayer location was read from its longitude, so in Sweden 00:00 to 01:00 (Spain up to 02:00) was treated as yesterday. That made the Home show the Monday/Thursday fast and the next Hijri date in the small hours of Sunday, and moved the tracking day forward before Fajr, so ʿIshāʾ prayed then could be counted on the wrong day. A location within 3 hours of the device's own time zone now always uses the device's calendar day; a saved city far away still uses its own day. Bangladesh was never affected (its clock matches the sun). Reported by a user in Sweden.

### Changed

- **Today's special days sit directly under the prayer arch** (both the compact strip and the detailed block), above the Musafir banner and the quick sections. Before, they came after the quick sections.

## v5.156.0 - No account until the email is confirmed - 2026-10-11

### Changed

- **Email sign-up now confirms the email first.** The sign-up form asks only for name, gender and email, then emails a link ("Finish sign-up", English or Bangla, works once, expires within 1 hour). The account is created only when that link is opened and a password chosen on bustandeen.com, and it is created already confirmed. Before, the form created the account at once and the confirmation came afterwards, so anyone could make accounts for addresses they did not own. Google sign-up is unchanged (Google emails are already confirmed).
- **The sign-up form never reveals whether an email is registered.** A registered address gets a "you already have an account" email with a sign-in link instead of a sign-up link.
- **Limits:** 5 sign-up requests per hour per network and 3 per address.

### Security

- **The server now refuses unconfirmed email/password accounts** (`email_not_verified`) on every protected route, and creates no database user for them. Only resending the confirmation email and deleting the account stay open to them. Before, only the screen blocked them; a script could still call the API.
- **Confirming an email refreshes the session**, so a confirmed account is let in straight away.
- `npm run cleanup:unverified` (dry run by default) lists older unconfirmed accounts. With `--apply` it deletes only those that never reached the app (no database user), after writing the list to a temp file.

## v5.155.0 - New Bustandeen logo - 2026-10-11

### Changed

- **New logo everywhere.** The crescent and star (the deen) now hold a sprout with two leaves and two small flowers (the bustan), in our own colours instead of the old teal. It replaces the emoji-like crescent in the browser tab, the installed app icon, the app and admin headers, the landing page, the public pages and the shared-link preview image. Small places (the tab icon, headers) use a simpler version with one flower. On the light theme the logo uses darker greens and golds so it stays clear on paper.
- **Shared-link preview image** redrawn to match the new social covers: logo, "Nourish Your Deen" and Salat · Quran · Fasting · Zikr.

### Added

- **`brand/`** holds the master logo files and the social media images (profile photos for Facebook, Instagram, Reddit, X, LinkedIn, YouTube and the email sender photo; covers for Facebook, X, Reddit, LinkedIn and YouTube). Not part of the app build.
- **`npm run brand:assets`** (frontend) redraws every logo image from one source, `src/brand/brandMark.ts`, and fails if the installable icon leaves the safe zone. It replaces `og:image` and `pwa:icons`. A test keeps the in-app logo colours (`--logo-*` in global.css) in step with it.

## v5.154.0 - Our own password reset and email confirmation emails - 2026-10-11

### Changed

- **Forgot password and sign-up email confirmation now send Bustandeen's own email**, in English or Bangla to match the app language. They used to be Firebase's built-in emails, whose link opened a plain page on `ihsan-9e89b.firebaseapp.com`. The new email is calm and clear: who asked, a "Set a new password" (or "Confirm my email") button, a plain link if the button does not work, the time limit (a reset link works once and expires within 1 hour), and what to do if you did not ask. The link opens the branded page on bustandeen.com.
- **The reset screen no longer says whether an account exists** ("If an account uses this email, a password reset link is on its way"), and the server answers the same way for any email.
- **Abuse limits:** 5 reset requests per hour per network, 3 per hour per email address, 3 confirmation emails per hour per account.
- Privacy page: Zoho Mail's row now lists password reset and email confirmation links.

## v5.153.4 - Admin password reset links open on bustandeen.com - 2026-10-11

### Fixed

- **Admin reset links opened Firebase's page on ihsan-9e89b.firebaseapp.com.** The Servant's "Send reset link" now emails a link to the app's own branded reset page (`bustandeen.com/auth/action`, the one users already get), and the page returns admins to the admin sign-in afterwards.
- **A reset link was sent for a login switched off in Firebase**, which could never be used ("expired or already used" on save). The panel now refuses with the reason ("enable it in Firebase Authentication first"), and the reset page explains a switched-off account instead of a generic failure.
- **"Could not send the link."** now shows the server's actual reason.
- **The email states the time limit:** the link works once and expires within 1 hour (Firebase's default).

## v5.153.3 - The app can no longer get stuck on a blank page after a deploy - 2026-10-11

### Fixed

- **Blank app after a deploy (found during the v5.153.1 Production check).** Right after the deploy, a browser's service worker stored the previous build's app shell under the new version's key (the cache never checks the content). Every page load then asked for `main-*.js` files that no longer existed, so the app stayed blank until the next deploy. Online, the service worker now always takes the app shell from the network and keeps the stored copy only for offline use (or when the network takes over 3 seconds), and each new version clears the last version's copy. Anyone stuck like this recovers on their next load once this version is live.
- **A missing script file now returns 404.** The catch-all rewrite in `vercel.json` answered missing `/assets/*` files with the app shell (HTML, status 200), which hid the real error. Missing files now return 404.

## v5.153.2 - Dev dependency patches and steadier local tests - 2026-10-11

### Security

- **Dev tooling patched (lockfiles only, nothing that ships changes).** `npm audit fix` without breaking upgrades: handlebars (critical, Jest coverage reports), brace-expansion and fast-uri. Still open, with no patched version anywhere: braces (Tailwind 3 / nodemon file watchers), sprintf-js (Jest), and node-forge via firebase-admin 12 (already excepted in `scripts/audit-gate.mjs`, review by 2026-11-01). Production dependencies: frontend 0, backend only that node-forge exception.

### Fixed

- **Backend tests ran out of memory on Windows** (about 2 GB heap after ~55 of 61 suites in band). The test script now gives Node a 4 GB heap.
- **A cold-start timeout in the AI disclaimer test** (first dynamic import over 5 s); those two tests now allow 20 s.

## v5.153.1 - Rejecting a zikr request sends no email unless you add one - 2026-10-11

### Fixed

- **Zikr request Reject form (admin, U8 check).** The email box said "leave blank to send nothing" but opened with a suggested email already in it, so every rejection emailed the requester. It now opens empty and the button reads "Reject without email". "Insert suggested email" loads the draft when you want to send one, and the button then reads "Reject and send email". Approve still opens with its suggested email.

## v5.153.0 - Read the Quran without an account - 2026-10-11

### Added

- **Guests can read and listen to the Quran (U9).** Browsing the surahs, reading any surah and the listening room no longer ask for an account. Nothing is saved for a guest: a short line in the reader says so and offers sign-in, and bookmarks, the daily goal and tafsir stay with signed-in readers. The Quran text is bundled with the app, so this sends nothing new anywhere.

## v5.152.0 - Analytics in the demo, and demo changes undone - 2026-10-11

### Added

- **Every analytics screen opens in the demo (U9).** Zikr, Salat, Fasting, Quran, Ramadan, Rayhanah, Hifz and Bookmarks used to show "Your personal analytics await" to a visitor in the demo. They now show the full screens with example numbers, so a visitor can see what tracking gives back before making an account.

### Changed

- **What a visitor changes in the demo is undone.** Settings changed in the demo (theme, language, Home layout, the setup card and so on) are copied when the demo starts and put back when it ends: on "Sign up to save", on a real sign-in, or on the next visit if the tab was closed during the demo. Nothing from the demo is ever saved to an account.
- **No "Connect Google Account" in the demo**, since the demo account is not a real account.

### Fixed

- **Accessibility on the analytics screens** (found once the demo opened them to the automated checks): the zikr heatmap scrolls from the keyboard, the session-history day picker has a label and a full-size tap target, Zikr analytics has a page heading, the Hifz heatmap numbers and the "goal achieved" percentage are readable, and the oldest owed Kaza prayer reads clearly in the light theme.
- The demo's zikr analytics, Kaza history, Salat journey and several other demo answers were missing or used an old shape, which would have crashed those screens once they opened.

## v5.151.0 - "Try it" opens the feature in the demo - 2026-10-11

### Fixed

- **"Try it" on the landing no longer hits a sign-in wall (U9).** The Quran, Friends and Rayhanah cards said "Try it" and opened "Sign in required"; Salat and Fasting opened pages where every tap asked to sign in. Each card now opens that feature inside the demo (Rayhanah in the sister demo), so a visitor can try it before making an account.

## v5.150.0 - The demo stays through a refresh - 2026-10-11

### Fixed

- **The demo no longer vanishes on a refresh (U9).** It lived only in memory, so refreshing, or any full page load, dropped a visitor back on the landing. It is now kept for the browser tab and ends when the tab closes, on "Sign up to save", or on a real sign-in.
- **Signing in from inside the demo works.** Signing in from a demo page (for example its analytics gate) kept showing the demo, because the app ignored a real sign-in while the demo was on.
- **Demo numbers never reach a real account's screen.** Demo answers are no longer saved in the on-device cache, and the cache is emptied when the demo starts or ends.

## v5.149.0 - Broadcast for the Servant and the general Ansar - 2026-10-11

### Changed

- **Broadcast is no longer open to every Ansar (U8, admin audit S4).** The in-app banner, update emails and their audience list (users' names and emails) were open to any admin, including the sadaqah Ansar. They are now for the Servant and the general Ansar only, like moon sighting; the sadaqah Ansar no longer sees the Broadcast tab or card, and the API refuses them.

## v5.148.0 - The general Ansar can post a moon sighting - 2026-10-10

### Changed

- **Moon sighting for the general Ansar (U8, admin audit M3).** Adding or withdrawing a national moon-sighting record was Servant only, so an Eid or Ramadan night depended on one person being available. The general Ansar (zikr requests and feedback) can now do it too, from a Moon sighting tab and a home card; every add and withdrawal is in the audit log with who did it. The sadaqah Ansar still cannot.

## v5.147.0 - Filters on Users, pages on Zikr requests - 2026-10-10

### Added

- **Users: a Show filter (U8.11, admin audit M4)** for disabled accounts, staff logins, or accounts never sent a welcome email.
- **Zikr requests are paged (admin audit B4).** 50 per page with Prev and Next; the list used to stop at the newest 300, so older requests could not be reached.

## v5.146.0 - Undo a decision on a donation or zikr request - 2026-10-10

### Added

- **Reopen (U8.9, admin audit M2).** A verified or rejected donation, and an approved or rejected zikr request, can go back to the queue when the decision was a mistake; before, the only way out was deleting the record. Servant only, with a second click to confirm. Reopening a verified donation takes it off the public sadaqah total; reopening an approved zikr request removes the library entry it created. No email is sent; the next decision sends one as usual, and the requester sees that decision again. Both are in the audit log.

## v5.145.0 - Who uses the app, on the admin home - 2026-10-10

### Added

- **Activity on the Servant's overview (U8.8, admin audit M1).** How many people opened the app today, in the last 7 days and in the last 30 days; what share of those who joined 8 to 35 days ago came back after their first week; and sign-ups for each of the last 8 weeks as a bar list with the numbers beside it. Staff and disabled accounts are not counted. "Opened" comes from the last-seen time the app records on every launch and zikr log.

## v5.144.0 - A readable audit log - 2026-10-10

### Changed

- **Audit log (U8.6, admin audit B3).** Every admin action now has a plain label (update emails, composed emails, the founder mailbox, moon sightings, the welcome backfill, reopened decisions and password changes used to show raw keys). A new Details column shows what was recorded with the action, such as the reason, subject, amount or how many were sent. An area filter (Sadaqah, Zikr, Users, Admin accounts, Messages, Announcements and moon sighting) sits beside the email filter, which now ignores capital letters. Hovering the target shows its full id.

## v5.143.0 - Admin passwords from the panel - 2026-10-10

### Added

- **Change your own admin password (U8.7, admin audit S5).** A Password button beside Log out, for every admin. It asks for the current password, then the new one twice (at least 8 characters). Afterwards every other device signed in to the panel with that account has to sign in again; this one stays.
- **Send a reset link (Servant).** Each active account on Manage Ansars has "Send reset link": the Ansar gets an email from Istiak with a one-time link to set a new password, for a forgotten or still-temporary password. Needs a recent password entry, like the other account actions.
- Reactivating a deactivated admin ends any sign-in from before the reactivation. All three are in the audit log.

## v5.142.0 - Admin sign-ins end after 12 hours, and big deletes ask for the password - 2026-10-10

### Changed

- **Admin sessions end 12 hours after sign-in (U8.4, admin audit S2).** The panel keeps its sign-in on the device, so a left-open or stolen browser stayed in the admin panel until someone pressed Log out. Now the server refuses an admin sign-in that is more than 12 hours old; the panel signs out and says why.
- **Irreversible Servant actions ask for the password again** when the last password entry is more than 5 minutes old: deleting a user, a donation, an expense, a quarter or a library item, adding an admin, and activating or deactivating one. A small prompt asks once and the action then goes through; Cancel leaves everything as it was.

## v5.141.4 - Checked input on the admin user tools - 2026-10-10

### Fixed

- **Admin user tools check what they are sent (U8.5, admin audit B2).** The welcome, re-engagement and custom emails to a user now need a subject (up to 200 characters) and a body (up to 10,000); a missing or non-text value is a clear 400 instead of a server error. A disable reason is capped at 500 characters.
- **The welcome-email backfill sends at most 20 per call.** It used to try 200 one after another inside a request that stops after 30 seconds, so a large batch was cut off half way. Call it again for the next 20.
- **More admin actions in the audit log:** the welcome backfill (how many were sent and how many remain) and "Retry failed" on an update email.

## v5.141.3 - An admin's own login is safe from Users - 2026-10-10

### Fixed

- **Deleting or disabling a staff account locked the admin out (U8.3, admin audit S3).** Staff who also use the app share one login between the app and the admin panel. Users > Delete removed that login entirely, so the Servant or Ansar could no longer sign in to the panel; Disable blocked them in the app. Both are now refused for an active admin's account, with "Deactivate it under Accounts first", and the user page shows that note instead of the Disable and Delete buttons. A deactivated former admin's account is an ordinary user again.
- The same applies to an active admin deleting their own app account from Settings: it explains that the Servant deactivates the admin account first.

## v5.141.2 - One decision per donation, zikr request and email chunk - 2026-10-10

### Fixed

- **Double decisions in the admin panel (U8.2, admin audit B1).** Verify/reject a donation, approve/reject a zikr request and the update-email sender all read the record, acted, then saved. Two clicks, two tabs, or the Servant and the sadaqah Ansar at the same moment could both go through:
  - a donation verified twice raised the public sadaqah total twice and emailed the donor twice; now the decision is taken in one atomic step and the second click gets "already verified";
  - two deletes of a verified donation subtracted it twice; now only the delete that removed it changes the total;
  - a zikr request approved twice added the zikr to the library twice; now once, and if adding it fails the request goes back to the queue;
  - two tabs sending the same update email could send a chunk twice; a short send lease now lets one request send at a time. The other tab waits and carries on, and "Retry failed" says so if a send is running.

## v5.141.1 - Adding an Ansar can no longer hand the panel to a stranger - 2026-10-10

### Fixed

- **Admin takeover through a pre-registered email (U8.1, admin audit S1).** When the Servant added an Ansar whose email already had a Bustandeen account, that account was linked as is and the password typed in the form was silently ignored. The app lets anyone sign up with an address they don't own, so whoever registered the email first got into the admin panel with their own password. Now:
  - an account that never verified its email is reclaimed: its password becomes the one the Servant typed, the email is marked verified and its sessions are ended;
  - an account with a verified email is linked and keeps its own password, and the panel says so;
  - the deploy-time bootstrap follows the same rule;
  - every admin account records when it became an admin, and an admin sign-in from before that moment is refused (`admin_session_expired`), so an older session never carries over.

## v5.141.0 - Correct a past zikr day - 2026-10-10

### Added

- **Correct a day (U7, the open U4 question).** Log counts now has two tabs: "Add counts" (as before) and "Correct a day". Pick a past day and set the right count for each zikr on it, lower (down to 0) or higher; the save button shows the difference. Your totals move by exactly that difference, and the streak, goal days and Noor follow because they are worked out from the days. Counter sessions you timed that day stay in the time-of-day chart. Not in demo mode.
- **How far back:** 3 days by default (Istiak: exact counts are hard to remember), and a new **Analytics** group in Zikr settings offers 7, 14 or 30 days for people who keep careful counts. Synced across devices (`bustandeen_zikr_fix_days`, both whitelists). The server never accepts more than 30 days, today or the future.
- **Zikr settings on Zikr analytics:** a settings button beside "Log counts" opens the same drawer as the counter (correction window and Fresh start live there).

## v5.140.0 - Fresh start for your stats - 2026-10-10

### Added

- **Fresh start (U7).** A new Settings card, just above Your data, restarts the counts of Zikr, Salat, Fasting or Quran from today, or all of them with "Reset all stats". The same row sits in each feature's own settings. Nothing is deleted: each area keeps a start date, totals, streaks (current and best) and averages count from it, and every past day stays in your history. A confirm sheet lists exactly what starts again and what stays, with an optional note, and the latest reset of any area can be undone. Analytics pages show "Since <date>"; Zikr analytics also shows your all-time total and best streak. English and Bangla.
- What never resets: Kaza debt (it has its own reset), qaḍāʾ owed and made up, kaffārah, vows, the khatm count and progress, memorised āyāt, Rayhanah and Noor (Noor always counts every deed). Salat keeps using its existing reset date, so earlier salat resets carry over.
- Reset dates are in the backup file, so a restore brings the same view back.

### Changed

- The old zikr "Start fresh" (it zeroed your lifetime totals and deleted your goal) and Quran "Reset reading" (it cleared surah counts and reader positions) are replaced by Fresh start. Their old routes now do the non-destructive reset too, so no reset in the app loses data any more.
- Home and Zikr analytics decide "new user" from your lifetime total, so a fresh start never shows the first-run screens.

## v5.139.0 - One backup with everything, and a real Excel report - 2026-10-10

### Changed

- **Your data: two exports instead of three (U6).** The audit found the restorable backup missed a lot: every app setting, Kaza debt, hifz, adhkār days, Quran reading sessions, the zikr streak and counter sessions, salat resets, friends privacy choices and Naseeh plans. "All my data" had most of it but could not be restored, and the Excel file was a thin summary with no salat at all. Now:
  - **Backup (.json)**, version 3: everything above, plus a read-only "records" part (messages to us, sadaqah submissions, zikr library requests, friend counts) that import never touches. Restore still merges (days in the file win). The Kaza ledger is restored as a whole, so it never double counts. Rayhanah is written readable for its owner and encrypted again on restore. Restored settings reach every device at once. Old version-2 files still restore.
  - **Excel report (.xlsx)**, built from the same file: an overview of your stats, then sheets for zikr by day and totals, salat, Kaza, fasting, Quran, Quran sessions, hifz, adhkār and settings. Rayhanah is left out of the spreadsheet. English and Bangla sheet names and headers.
  - "Download all my data" is gone; its old route returns the new file until 2026-10-24 for PWAs that have not updated yet.
- **Restore is stricter.** Every record in a file is checked against its schema before it is written: unknown fields are dropped and invalid records skipped. A file can no longer switch on Rayhanah partner sharing, and friend lists are never restored from a file. Large files go up gzipped (import accepts up to 20 MB decoded).

## v5.138.1 - A notice for a zikr log that waited too long - 2026-10-10

### Fixed

- **Queued zikr logs older than 4 days (U4 follow-up).** The server accepts a logged count only within 4 days of its day, so a "Log counts" save that sat offline longer was refused on sync and silently dropped. It is still refused, but now a notice says which count and day could not be saved, so you can log it again from Zikr. English and Bangla.

## v5.138.0 - Pick your Home in the welcome setup - 2026-10-10

### Changed

- **Welcome setup, habits step (U5).** Each habit in your order now has its own "On Home" switch (Salat = the prayer timeline), plus a switch for Today's goals card. Every habit starts on, whichever comes first: the old rule that showed the timeline only when Salat was first is gone. With no habit on Home, the goals card stays on so Home is never empty. Running the setup again sets the goal rows back to your habit order (hidden rows and the badges switch are kept). English and Bangla.

## v5.137.0 - Choose what Home shows - 2026-10-10

### Added

- **Settings → Home (U5).** Turn any of the four quick sections (prayer timeline, Zikr, Quran, Fasting) on or off, in your habit order, including none. **Today's goals** can now be switched off too, its rows have their own order (separate from the habit order), any row can be hidden, and one switch hides the streaks and badges (streaks, zikr goal percent, Ramadan countdown). At least one quick section or the goals card always stays on, so Home is never empty; the last one left cannot be switched off, and if two devices ever sync into "nothing on", Home shows the goals card. "Adhkār on the timeline" is greyed out while the prayer timeline is off. Synced across devices (new `bustandeen_home_goals` key in both whitelists); the prayer row in the arch always stays. English and Bangla.

## v5.136.0 - Log counts from Home - 2026-10-10

### Added

- **"Log counts" on Home (U4).** The quick zikr section's full-width "Open counter" row is now two: "Open counter" and "Log counts". "Log counts" opens the same form as Zikr analytics right on Home (today or up to two days back), and today's number on the card updates as soon as you save. In demo mode it logs today only. English and Bangla.

## v5.135.1 - Zikr "Log counts" fixes - 2026-10-10

### Fixed

Found in the U4 audit of the zikr "Log missed counts" flow (today or up to two tracking days back).

- **Counted twice:** pressing Enter again while a save was on its way, or right after it while the dialog closed, posted the same counts a second time. The Enter key is now guarded like the Save button, and the form accepts no second save once one has succeeded.
- **Lost or doubled offline:** the log was a plain request with no op id, so a save whose answer was lost could be counted twice on a retry, and with no connection it just failed. It now goes through the offline outbox like fasting and Quran: each save carries an `X-Client-Op-Id` (the server applies it once), and offline it is kept on the device and syncs later. A log for today queued offline still shows in today's count meanwhile.
- **Wrong day across the boundary:** a form opened just before Fajr (or Maghrib, or midnight, per your day-start setting) and saved just after put the counts on the new day while it said "Today" for the closing one. The day choices are now fixed when the form opens, so counts land on the day you picked.
- **Too large or not whole:** more than 10,000 at once was refused by the server with a generic "Could not save"; "12.5" was silently saved as 12. Both now get a clear message before saving.
- **Stale screens:** after a log, the day's session list and the Friends/Noor numbers kept the old values for up to two minutes. They now refresh with the analytics.
- Today's count shown in the form no longer includes counts left from an earlier day when the app stayed open overnight.

### Changed

- The form is its own component (`components/zikr/ZikrLogCountsModal.tsx`) with a hook (`hooks/useZikrLog.ts`), ready for Home. In demo mode it offers only Today (there is no history to fill).

Checked and correct (now covered by tests): server day bucketing in every timezone including UTC+5:45, +14 and -12, all three day-start modes, the server's 2-days-back window in Maghrib mode, streak and goal (derived from the day totals, so a backfill reconnects a streak), Noor (computed from the same totals), and time-of-day charts (logged counts never become a timed session).

## v5.135.0 - A calmer Friends page - 2026-10-10

### Added

- **"All time" tab (U3)** beside Today and This week: each person's all-time Noor (the last 365 days), for you and for every friend who shares full detail, the same rule as today's score. Consistency-only and hidden friends show no number, areas a friend keeps secret are left out, and the order stays the circle's order (no ranking). It loads only when you open the tab (`GET /api/social/alltime`).
- **Friends menu** at the top right of the arch: Invite friends, See friends (the list with block and remove, and blocked users) and What friends see, which now has its own sheet instead of sitting inside See friends.
- **"n friends"** beside Today's circle opens the friends list.

### Changed

- The arch is just the title and the Quranic line (2:148); its two buttons moved into the menu.
- Rayhanah: a friend who shares her cycle status shows "on her cycle" only on those days; on other days her row shows nothing about it (never "not on her cycle").

### Removed

- The Noor pills in the navigation bar (today and all-time) and their two Settings switches, together with their synced preferences. Your own Noor stays on your card in the circle, and all-time Noor is in the new tab. `GET /api/social/noor` stays for app versions still cached on phones and goes after 2026-10-24.

## v5.134.0 - Share Bustandeen - 2026-10-10

### Added

- **"Share Bustandeen" in the profile menu (U2)**, right before Sign out. It opens a preview: the Bustandeen card, a warm invitation with a link to bustandeen.com, and an "Add my name" switch (off by default, so the message does not say who sent it unless you want it to). "Share via apps" opens the phone's share sheet with the card image, like the photo cards (text only where the browser cannot share images); "Copy" copies the invitation. Sharing the app makes no friend connection; that stays on the Friends page. The card is the site's own image, so no new third-party request. English and Bangla.

## v5.133.0 - Go to top - 2026-10-10

### Added

- **"Go to top" button (U1)** on every app page that scrolls (analytics, trackers, Quran, Friends, Settings and the rest), bottom right, once you have scrolled down a little. It sits above the Naseeh quick-log button in one stack, so the two never overlap, and it keeps clear of the phone's home indicator. Not shown on the zikr counter (a tap-anywhere surface) or in Naseeh. Respects Reduce motion.

### Fixed

- The Quran surah list had its own scroll-to-top button that never appeared (the page scrolls inside `<body>`, not the window) and would have sat on top of the quick-log button. It is replaced by the shared one.

## v5.132.1 - Monthly site rebuild - 2026-10-10

### Added

- **Scheduled rebuild** (`.github/workflows/scheduled-rebuild.yml`): on the 1st of every month (06:30 in Bangladesh) GitHub asks Vercel for a fresh production build through a deploy hook, so the district timetables roll to the new month without waiting for a code change. It can also be run by hand (Actions > Scheduled rebuild > Run workflow), for example right after a moon-sighting record is entered in Admin, so the Ramadan calendars follow the committee's announcement. Needs the repository secret `VERCEL_DEPLOY_HOOK_URL`; until it exists the workflow does nothing and says so.

## v5.132.0 - Download PDF for Ramadan calendars and monthly timetables - 2026-10-10

### Added

- **"Download PDF" button (T4.4, part 4)** on every Ramadan calendar (all cities, English, Bangla and Arabic) and on every monthly district timetable. It opens the browser's print window on an A4 sheet: choose "Save as PDF", or print it. No PDF files are stored; the sheet is the page itself.
- **The A4 sheet**: black on white, the whole month or Ramadan on one page, a header with the title, the Hijri range and a QR code back to the page ("View online"). The QR is drawn when the site is built, so the sheet makes no network request. Notes about the method, the moon sighting and your local mosque stay on the sheet; navigation, buttons and links do not.
- **Daily prayer-time pages of the 64 districts** link to "Download the monthly timetable (PDF)", which opens the month and its print window.

### Changed

- The QR library (`qrcode-generator`, MIT, no dependencies) is a build-time devDependency only: it never reaches the browser.

## v5.131.1 - Faster site build (Ramadan calendars) - 2026-10-10

### Fixed

- **The production deploy of v5.131.0 timed out** (Vercel's 45-minute build limit) while prerendering the Ramadan calendars, so the live site stayed on v5.130.0. Each Ramadan page built about 200 date formatters (most of them Umm al-Qura ones) and looked up the same month again and again; the build now makes each formatter once and remembers Ramadan's dates per year. Rendering the Ramadan, monthly and daily pages takes 20 seconds instead of 287 locally, with byte-identical output (every page's HTML compared before and after).

## v5.131.0 - Ramadan 2027 sehri and iftar calendar for every district of Bangladesh - 2026-10-10

### Added

- **Ramadan 2027 calendar for each of the 64 districts (T4.4, part 3)**, in Bangla and English, at the existing `/ramadan-calendar/{district}/2027` and `/bn/...` addresses: every fast with its date, weekday, sehri end (start of Fajr) and iftar (Maghrib), in the Bustan look that follows your theme. Today's row is highlighted during Ramadan.
- **A clear notice above the table:** the expected first fast is Umm al-Qura's (Monday 8 February 2027) and, in Bangladesh, Ramadan begins on the National Moon Sighting Committee's announcement, so it may begin a day later. A row for a possible 30th fast is shown while the month's length is unknown.
- **Follows the committee once it announces:** the build reads Bangladesh's moon-sighting records (the ones the admin enters from the committee's announcement, T4.1) and the calendar then shows the announced first fast, with a link to the announcement. If the records cannot be read, the build still succeeds with Umm al-Qura dates and the notice.
- The Ramadan calendar index lists all 64 districts.

### Changed

- The moon-sighting offset rule moved to its own small module (`utils/hijriOffset.ts`) so the prerendered pages can use it; the app's behaviour is unchanged.

### Fixed

- The "Ramadan calendar" link on the monthly district timetables pointed at an address without a year, which opened an empty page. It now opens the district's Ramadan calendar.

## v5.130.0 - Monthly prayer timetables for every district of Bangladesh - 2026-10-10

### Added

- **Monthly timetable for each of the 64 districts (T4.4, part 2)**, in English and Bangla: `/prayer-times/{district}/{yyyy-mm}` and `/bn/prayer-times/...`. Every day of the month with Fajr, sunrise, Dhuhr, Asr, Maghrib and Isha (Karachi method, Hanafi Asr), the weekday, and a thin row where the Hijri month changes. This month and the next two are live; a month that has passed sends you to the current one. Today's row is highlighted.
- **District index** at `/prayer-times/bangladesh` (and `/bn/...`): all 64 districts by division.
- A note under each table: times are astronomical with no extra minutes added, may differ by a few minutes from your local mosque or the Islamic Foundation Bangladesh timetable (linked), and for congregation follow your mosque. Hijri dates follow Umm al-Qura and can differ by a day in Bangladesh.
- These pages use the app's Bustan look and follow your light or dark theme (the app's setting, else your device's). District pages link to their monthly timetable.

### Changed

- Bangla prayer-time pages now write যুহর and ইশা, the app's spelling (was যোহর, এশা).

### Fixed

- On phones, the breadcrumb on every prayer-times, Qibla, Ramadan and du'a page showed its "/" separators a line below the links (the 44px tap height pushed the labels up). They line up again.

## v5.129.0 - Prayer times for all 64 districts of Bangladesh - 2026-10-10

### Added

- **Every district of Bangladesh has a prayer-times page (T4.4, part 1).** 34 district towns that were missing (Gazipur, Brahmanbaria, Chandpur, Noakhali, Rangamati, Moulvibazar, Sunamganj, Thakurgaon and others) now get /prayer-times, /qibla and /ramadan-calendar pages in English, Bangla and Arabic. Coordinates come from GeoNames, names and divisions from the official district list.
- **Bangla pages use Bangla place names** for district towns, with proper Bangla endings, for example "ঢাকার আজকের নামাজের সময়" and "ঢাকা, বাংলাদেশ" in the title, heading and breadcrumb. Country names on every Bangla page read the same way ("বাংলাদেশের বেশিরভাগ মসজিদ", not "বাংলাদেশ-এর").
- **Town and neighbourhood pages link to their district** (Tungi to Gazipur, Paltan and Azimpur to Dhaka, Saidpur to Nilphamari, and so on).

### Changed

- Two district town pages are now titled with the district name: "Par Naogaon" is "Naogaon" and "Nawabganj" is "Chapainawabganj". Their addresses stay the same.

## v5.128.2 - Cleanup tool for accounts deleted earlier - 2026-10-10

### Added

- **Admin script `npm run cleanup:orphans --prefix backend`.** It finds rows left behind by accounts deleted before v5.128.1 (a uid with no User row) and lists them per collection. Dry run by default. `--apply` skips any uid that still exists in Firebase Auth, writes every affected document to a JSON backup in the OS temp folder, then purges each uid exactly as account deletion does today. Not applied yet.
- `deleteAccount` now calls a shared `purgeAccountData(uid)` for the database part, so the cleanup and the delete button can never drift apart.

## v5.128.1 - Account deletion removes everything it should - 2026-10-10

### Fixed

- **Deleting your account left some data behind.** It now also removes your Quran reading and listening sessions, zikr timing events, Naseeh weekly plans and offline-sync records, and takes you out of other people's friend lists, friend requests and block lists.
- **What is kept, and how:** feedback messages and zikr requests stay as anonymous notes (no name, email or IP address); sadaqah donation records stay for accountability with the details typed into the form, but are no longer linked to the account; broadcast-email recipient lists replace the uid, name and email with "Deleted account" (a recipient still waiting in a mid-send campaign is marked failed). Rate-limit records keep the account ID until their 30-day expiry, and the admin audit log keeps the bare ID.
- /privacy ("Your control") and the Delete account note in Settings now say exactly this, in English and Bangla.
- Admin: replying to an anonymised feedback message now answers 400 ("no address to reply to") instead of trying to send.

## v5.128.0 - Guided morning and evening adhkar - 2026-10-10

### Added

- **Morning and evening adhkar, one at a time (T4.3, FEAT-04)**: Library → Adhkar is now a guided routine. Each adhkar shows its Arabic, transliteration, meaning and source; a big tap counter moves on to the next one when the count is reached. Back and Next let you reread or skip; "Show all" keeps the full list.
- **Progress**: your counts stay on this device for the day. Finishing a routine marks it done for the day on all your devices. Home's adhkar card shows "3 of 7 read" or "Done for today". Nothing is added to your zikr count, Noor or streaks.
- **Fuller set, every source checked on sunnah.com**: Ayat al-Kursi and the three Quls (from the bundled Tanzil text), Asbahna / Amsayna in full (Muslim 2723), Allahumma bika asbahna / amsayna (Tirmidhi 3391), Sayyid al-Istighfar in full (Bukhari 6306), Bismillahil-ladhi la yadurru 3x (Abu Dawud 5088), A'udhu bi-kalimatillahit-tammat in the evening (Muslim 2709) and Subhanallahi wa bihamdihi 100x (Muslim 2692). The /adhkar/morning and /adhkar/evening pages show the same list.

### Fixed

- "Raditu billahi Rabba" cited Abu Dawud 5072 as Hasan, but sunnah.com grades that hadith Da'if (al-Albani) and its wording differs. It is removed from the adhkar.
- The Ayat al-Kursi note on the Arabic adhkar page promised protection with no source cited; it now only names the ayah.

### API

- `GET /api/adhkar/day?date=` and `PUT /api/adhkar/day { date, period }` (signed in): which routines are done on a tracking day; marking done is idempotent. New `AdhkarDay` collection (unique `userId + date`, run `sync-indexes`), included in "Download all my data" and removed with the account.

## v5.127.0 - Moon sighting by country - 2026-10-10

### Added

- **Hijri dates follow your country's moon sighting (T4.1, FEAT-03, FIQH-02)**: Settings → Hijri date adjustment has a new **Automatic** choice, the default for anyone who never set an offset. When the national committee announces a month, the admin records it once (country, the date it applies from, and whether the month is a day after or before Umm al-Qura), and every device in that country on Automatic shows the right Hijri date, Ramadan day, Eid and special days. Until a country has a record, Umm al-Qura is used: nothing is guessed.
- **Your own choice still wins**: picking -1, Umm al-Qura or +1 keeps that offset over any country record. Existing accounts with -1 or +1 keep it; accounts at 0 (the old default) move to Automatic.
- Country: your profile country, otherwise your phone's time zone. Worked out on the device; no location is sent.
- **Admin → Tools → Moon sighting** (Servant only): add a record with the committee's note and an optional announcement link, with a preview of the Hijri date it gives; deactivate a mistaken one. Every change is in the audit log.

### API

- `GET /api/calendar/moon-sighting` (public, cached 15 min): active records. `GET/POST /api/admin/moon-sighting`, `PATCH /api/admin/moon-sighting/:id/deactivate` (Servant only, audit-logged).
- `PATCH /api/user/me { hijriOffset: null }` = Automatic; a number = the user's own choice. Clients get `hijriManual`. Pre-T4.1 accounts are read as before (non-zero = chosen) with no data rewrite, so no migration is needed.

### Fixed

- A Home e2e test read the section order before the sections had rendered.

## v5.126.0 - Accessibility pass - 2026-10-10

### Changed

- **Reduce animations (T3.5, UX-04)**: Settings → Accessibility now offers Auto, On or Off. Auto, the default, follows your phone's reduce-motion setting. It now covers every animation (page and card motion, CSS transitions, confetti), not only charts. Earlier "on" stays on.
- **Zikr counter for screen readers**: the count is read out on every tap, and "Daily goal reached" on the tap that reaches it. The Count button shows a focus ring again for keyboard users.
- **44px tap targets everywhere at phone width**: small controls keep their look but get a 44px touch area (week strips, the Salat Done/Kaza/Miss chips, the zikr type picker, the demo "Sign up" button). Settings' Home-section switches and order buttons, Profile fields and the custom-dhikr form are 44px tall.
- **Contrast**: the remaining low-contrast spots pass WCAG AA in both themes (the demo "Sign up" button, Salat Done and info chips, the location option hint).
- **Structure**: one main landmark on every app page with a "Skip to main content" link, named navigation bars, a level-one heading on the sign-in gate, and Escape closes the announcement, goal, past-period and zikr-suggestion dialogs. The Quran page's surah and protection cards no longer put links inside buttons; the dua bookmark is its own button. Hifz review words are buttons.
- Arabic words on About are marked as Arabic for screen readers.

### Developer

- `eslint-plugin-jsx-a11y-x` (the ESLint 10 fork of jsx-a11y), recommended rules as errors.
- `e2e/a11y.spec.ts`: axe (WCAG 2.1 AA + best practice) on 21 demo routes in dark and light, a 44px target guard, Arabic `lang` check, the Home quick sections, reduced motion, the counter live region and the skip link. `hit-44` utility in global.css.

## v5.125.0 - Friends: you choose what they see, and secret deeds - 2026-10-09

### Changed

- **What friends see (T3.6, FIQH-03)**: Friends → See friends now has three choices instead of one "hide me" switch: **Nothing** (hidden from everyone, even current friends), **Consistency only** (your dhikr and Quran streaks and active days this week, no daily numbers) and **Full detail** (today's prayers, dhikr, fasting, Quran and Noor). New accounts start at Consistency only. Existing accounts keep exactly what friends saw before: hidden stays hidden, everyone else stays at Full detail.
- **Secret deeds**: keep Prayers, Dhikr, Quran or Fasting secret. Friends never see that area, and it is left out of the Noor they see. It still counts in your own analytics and your own Noor.
- **No more ranking**: the circle lists you first, then friends by their longest streak, with no 1/2/3 badges. Ordering by Noor would have revealed the score of anyone who shares consistency only.
- **A quiet line under the circle**: "Noor is your consistency, not your worth. Acceptance is with Allah alone." with "The most beloved deeds to Allah are the most consistent, even if small." (Ṣaḥīḥ al-Bukhārī 6464, also Muslim 783b). It replaces the old Noor disclaimer.
- The Privacy page describes the new choices.

### API

- `GET /api/social/summary` returns `circle` (was `leaderboard`) and `privacy: { visibility, secret }` (was `invisible`). Rows a friend shares at consistency only carry no daily numbers or Noor; secret areas are absent. `PATCH /api/social/privacy { visibility?, secret? }` sets them. `leaderboard`, `invisible` and `PATCH /api/social/invisible` stay one release for cached clients.
- `SocialProfile.visibility` + `secret`. Migration `npm run migrate:social-visibility --prefix backend` (dry run by default, `-- --apply`, `-- --revert`): writes `hidden`/`detail` from the old `invisible` flag on profiles created before this release; idempotent; revert only touches values it wrote. Unmigrated profiles already read the same way, so the app is correct before and after it runs.

## v5.124.0 - Quick sections for Quran, Zikr and Fasting - 2026-10-09

### Added

- **Quick sections on Home (T3.4 E)**: next to the Salat timeline, a short section for Quran, Zikr and Fasting, in your habit order. "Today's goals" stays below them.
  - **Quran**: today's āyāt and goal. "Continue" goes on with your khatam when khatam is on, otherwise to the last place you read in any surah. "Listen" and "Pick a surah" below it.
  - **Zikr**: three dhikr chips, by default Astaghfirullah, Lā ilāha illallāh and Durūd Ibrāhīm, 100 each. One tap opens the counter on that dhikr with 100 as the target. In Zikr settings → "Quick dhikr on Home" you can pick the three and their numbers, and switch the tap to add the number at once.
  - **Fasting**: "Fasting today?" with one "Yes" that logs today's fast as the Fasting page would (the day's sunnah kind, otherwise voluntary), with "Change" to pick another type there. A second tap undoes it. While fasting, "Broke" marks it broken. Below it, the next sunnah fast with its suḥūr and ifṭār times. On a lone Friday or Saturday or the day of doubt, "Yes" opens the Fasting page with its guidance. Prohibited days show the ruling; Ramadan points to the Ramadan tracker. Rayhanah days show "Excused".
- **Settings → Home screen → Home sections**: the four sections in your habit order, each with a switch and up/down (the same order the welcome setup sets). Salat's switch is the prayer timeline; the arch's prayer row always stays.

## v5.123.1 - The arch prayer row on one line - 2026-10-09

### Changed

- **Arch prayer row**: one line now runs through all five circles, like the timeline's vertical line, filling in sage between prayers already prayed. The current prayer's name is green (gold stays for Kaza).

## v5.123.0 - Habits in your order, an optional timeline, a livelier prayer row - 2026-10-09

### Changed

- **Your habits, in your order**: the setup's last step now lists all four habits in a set order (1 Salat, 2 Zikr, 3 Quran, 4 Fasting) that you can rearrange with up and down buttons, instead of picking up to three. Home's "Today's goals" follows that order. Older setups keep their picks first, with the rest after them in the default order. The zikr and Quran starting goals are always offered.
- **The prayer timeline is optional**: the setup asks whether to show the Salat timeline on Home (Yes by default when Salat comes first), and Settings → Home screen has a "Prayer timeline" switch. Existing accounts keep it on.
- **The arch's five-prayer row always stays** and now reads as steps: a line joins the circles and fills in sage between prayers already prayed. Done is sage, Kaza gold, Miss red, and the current prayer is ringed. Tapping the row opens the Salat page; the rest of the arch still opens prayer times.

## v5.122.0 - Adhkār on the Salat tracker - 2026-10-09

### Added

- **Adhkār on the Salat tracker**: the same morning/evening adhkār card as on Home now shows on the tracker while its time is open: on Fajr from Fajr until sunrise, on Maghrib from Maghrib until ʿIshāʾ, on today's view only. It can be turned off in Salat settings → "Morning and evening adhkār" (on by default, synced across devices).

## v5.121.0 - Compact prayer cards, adhkār in their time, one-tap Kaza - 2026-10-09

### Changed

- **Home timeline, one compact card per prayer**: name, status and time, with the current prayer keeping Mark Done and Open Salat.
- **Adhkār only while their time is open**: the morning adhkār card shows on Fajr from Fajr until sunrise. The evening card moved to Maghrib and shows from Maghrib until ʿIshāʾ, after Ṣaḥīḥ Muslim 2723 ("when evening came" the Prophet asked for the good of "this night"; the night begins at Maghrib). It no longer starts at ʿAṣr. Outside those windows no adhkār card is shown. Settings → Home screen can turn the cards off.

### Added

- **One-tap Kaza on Home**: when a prayer's own time is over (Fajr at sunrise, Ẓuhr when ʿAṣr begins, ʿAṣr at sunset, Maghrib when ʿIshāʾ begins) and it is still unmarked or Miss, a small softly glowing "Kaza" button on its card marks it Kaza. A same-day Kaza adds no kaza debt, and Miss → Kaza pays that day's unit back, exactly as on the Salat page. Never for ʿIshāʾ: it is the last prayer of the day and an unmarked ʿIshāʾ still becomes Miss at the day boundary. Not offered in Rayhanah days, in Musafir mode (qaṣr and jamʿ stay on the Salat page) or when the day starts at Maghrib; with a midnight day start only from Fajr on.

## v5.120.0 - Home arch polish and a navbar theme switch - 2026-10-09

### Changed

- **Home arch**: today's date (with the Hijri date) now sits at the top of the arch instead of the navbar. The countdown belongs to the prayer on now, so it moved next to it, above the line; the line now separates the current prayer from the next one.
- **ʿIshāʾ countdown**: until the middle of the night it reads "Best until 23:40" and "Best time: 3h 40m left", after Sahih Muslim 612a (the time of ʿIshāʾ is up to the middle of the night). After that it no longer says "best" and counts down to Fajr. Before, the countdown disappeared between Islamic midnight and civil midnight.
- **Navbar**: a small Light/Dark switch next to the language button. It sets the Settings theme mode (System and Follow daylight stay in Settings → Appearance).
- **Settings**: the email is no longer shown in the Settings arch. The Language section now says the whole app is in English and বাংলা (Naseeh replies in English only).
- **99 Names of Allah** in the Library, the landing tools and the zikr categories use a medallion icon instead of the sparkles that mark the AI companion.

## v5.119.0 - Home: today, prayer by prayer - 2026-10-09

### Changed

- **Home is now a "Today" timeline (T3.4)** when a location is saved: the arch shows the current prayer with a row of the five prayers (a check for each one prayed), and below it the day's five prayers in order with their time and Done / Kaza / Miss. The current prayer has "Mark Done" and "Open Salat"; everything else (Kaza, Miss, travel and joined prayers, earlier days) stays on the Salat page. Mark Done is not offered in Rayhanah days, in Musafir mode, or when the day starts at Maghrib.
- **Morning and evening adhkār on the timeline**: the morning card sits under Fajr and is highlighted from Fajr until sunrise, the evening card under ʿAṣr from ʿAṣr until Maghrib, after Quran 50:39 ("before the rising of the sun and before its setting"). Each opens the matching list in the Library.
- **"Today's goals"** replaces the two-by-two worship cards: one row each with a progress bar, in the order of the habits chosen at setup.

## v5.118.0 - A welcome setup for new accounts - 2026-10-09

### Added

- **Welcome setup (T3.3)**: three short steps, each one skippable. (1) Where you pray: GPS or a city search, and the location stays on your device. (2) Your prayer times: the ʿAṣr school and calculation method most mosques in your country use are picked for you. You see today's ʿAṣr time under both schools before you choose. (3) What you want to grow first: pick up to three of salat, zikr, Quran and fasting, with a gentle starting goal for zikr (33, 100 or 300 a day) and Quran (5, 10 or 20 āyāt a day). The habits you choose come first on Home and follow you to your other devices. Reminders are not asked about (they wait for the native apps).
- **Who sees it**: new accounts are taken to it once, from Home. Existing accounts get a small "Make Bustandeen yours" card on Home instead, with Set up and No thanks; nothing changes for them otherwise. It can be run again any time from Settings → Home screen. English and Bangla, dark and light.

## v5.117.0 - Onboarding groundwork (server) - 2026-10-09

### Added

- **Groundwork for the first-run setup (T3.3)**: the server now remembers whether an account is new enough to get the welcome setup (accounts created from this version on), when someone finished, skipped or dismissed it, and syncs the habits chosen there across devices. Existing accounts are not changed; they will be offered a card on Home instead of a full-screen flow. Nothing visible changes yet; the setup screens come in the next version.

## v5.116.6 - Recovering an open app after a deploy - 2026-10-09

### Fixed

- **An app left open across a deploy could end on "Something went wrong"**: when it asked for a page file the new deploy had removed, it reloaded, but the reload was often answered by the old offline worker with the old app again, and a 30-second guard then stopped any further try. Now it first fetches the new version's worker and waits for it (up to 5 seconds), then reloads; the guard is one automatic reload per missing file, so a second missing file later still recovers. If it still fails, the screen says "A new version is ready" with an Update button that loads the new version (as a last resort it removes the old offline worker; offline use returns after one load). English and Bangla, no emoji.

## v5.116.5 - Admin panel: phone layout fixes - 2026-10-09

### Fixed

- **Admin panel (staff only), checked with real data at 375px, dark and light**: the tab row wraps onto two lines instead of scrolling sideways (at phone width only Sadaqah and half of Zikr Requests showed, and on Feedback or Broadcast the active tab was out of view); the Tools menu opens right-aligned so it no longer runs off the screen; on a user's page the action buttons sit under their description instead of squeezing it to a few words per line, and the UID wraps inside its card; Ops Health's storage table shows Docs and Total on phones (Data and Indexes from tablet width up) so sizes no longer break onto two lines.

## v5.116.4 - Admin panel: ops health in the new look - 2026-10-09

### Changed

- **Admin panel (staff only)**: System & ops health uses the Bustan Arch design: the arched heading, check and cross icons for each service, warning icons instead of emoji for storage and email-sender alerts, and easier-to-read text. With this, every screen of the app and the admin panel has the new design.

## v5.116.3 - Admin panel: sadaqah in the new look - 2026-10-09

### Changed

- **Admin panel (staff only)**: the Sadaqah admin (submissions, project costs and analytics) uses the Bustan Arch design: the arched heading, the app's cards, buttons and inputs, labelled fields, and a check icon for app users. The verify and reject email buttons are clearly told apart, and the English text no longer uses em dashes.

## v5.116.2 - Admin panel: messages and zikr requests in the new look - 2026-10-09

### Changed

- **Admin panel (staff only)**: the Feedback inbox, Broadcast (banner and update emails), Compose email and Zikr requests pages use the Bustan Arch design: the arched heading, the app's cards, buttons and inputs, clear filter and tab choices, labelled fields, and drawn icons instead of emoji and arrows. Their English text no longer uses em dashes.

## v5.116.1 - Admin panel: users, accounts and audit log in the new look - 2026-10-09

### Changed

- **Admin panel (staff only)**: User management, a user's detail page, Manage Ansars and the Audit log use the Bustan Arch design: the arched heading, the app's cards, buttons and inputs, clear sort and domain choices, labelled fields and easier-to-read text. Ticks and dashes in the tables are now icons and plain hyphens.
- Every admin page keeps a 16 px margin on phones.

## v5.116.0 - Admin panel: new look for the shell, sign-in and overview - 2026-10-09

### Changed

- **Admin panel (staff only)**: the header, the admin sign-in and the overview page use the Bustan Arch design: the Bustandeen leaf instead of the moon emoji, the arched heading, the app's cards and buttons, labelled sign-in fields with show/hide password, and easier-to-read text in dark and light.

### Fixed

- **Admin panel on phones**: the section tabs (Sadaqah, Zikr Requests, Feedback, Broadcast) no longer overlap each other on narrow screens; they scroll sideways instead.

## v5.115.0 - Why two special-day narrations are graded weak - 2026-10-09

### Added

- **The Monday and Thursday fast** and **15 Sha'bān** pages now end with the "Why some things on this page are marked ḍaʿīf" card, like the Ramadan page. It names the narrator behind each weak grade and who graded it:
  - The du'ā at iftār (Sunan Ibn Mājah 1753): its chain runs through Isḥāq ibn ʿUbaydillāh, whom Ibn Ḥajar calls unknown; Ḍaʿīf per al-Albānī, Ḥasan per Darussalam.
  - 15 Sha'bān (Sunan Ibn Mājah 1390): its chain has Ibn Lahīʿah and al-Ḍaḥḥāk ibn Ayman; al-Būṣīrī and Darussalam grade the chain ḍaʿīf, al-Albānī grades the narration ḥasan through its other routes. The card also notes the authentic nightly descent in the last third of every night (Ṣaḥīḥ al-Bukhārī 1145).
- In English and Bangla.

## v5.114.4 - Corrected hadith references on the special days - 2026-10-09

### Fixed

- **Monday and Thursday fast**: the hadith about deeds being presented now points to its real source, Sunan al-Tirmidhī 747 (Ḥasan per Darussalam, Ṣaḥīḥ per al-Albānī).
- **The du'ā at iftār** (Sunan Ibn Mājah 1753) now shows that scholars differ on its grade: Ḥasan per Darussalam, Ḍaʿīf per al-Albānī.
- **Friday**: the "at least 80 times, especially after Asr" note on ṣalawāt is gone, because that wording is not reliably established. It now says to send as much as you can, as the Prophet ﷺ asked (Sunan Abū Dāwūd 1047).
- **15 Sha'bān**: the narration now links to the right number, Sunan Ibn Mājah 1390, and shows both grades (Ḥasan per al-Albānī, Ḍaʿīf per Darussalam).
- **Eid al-Fiṭr**: the reference about the Eid prayer now points to Ṣaḥīḥ al-Bukhārī 963 (the prayer comes before the khuṭbah).
- **Laylat al-Qadr**: "multiplied infinitely" for ṣadaqah had no source. It now quotes Quran 97:3: this night is better than a thousand months.
- All of the above in English and Bangla.

## v5.114.3 - The welcome page in the Bustan Arch design - 2026-10-09

### Changed

- **The welcome page** (bustandeen.com and /bn) has the new look: the arched welcome card with the Bustandeen leaf, the app's usual cards and buttons, drawn icons instead of emoji, and easier-to-read text. The page you see inside the app and the one you see first now share one layout, so nothing jumps when the app takes over.
- It now also shows the privacy, sadaqah and "Read our story" sections on the first visit, and the closing verse (Quran 2:148) in Bangla on the Bangla page.
- Its English and Bangla texts, and the note about the iOS and Android apps, no longer use em dashes or emoji.

## v5.114.2 - "Signing you in" screen in the Bustan Arch design - 2026-10-09

### Changed

- **The "Signing you in..." screen** shown while a sign-in finishes is now a calm card with the Bustandeen leaf, in dark and light. The ring around the leaf stays still when your device asks for reduced motion.
- **The Terms of Service and Privacy Policy links** under the sign-in and sign-up forms show a clear outline when you reach them with the keyboard.

## v5.114.1 - Sign in, sign up and email links in the Bustan Arch design - 2026-10-09

### Changed

- **Sign in, Sign up and Forgot password** have the new look, in dark and light: the arched welcome card, the app's usual card, inputs and buttons, and easier-to-read text. The tip about Google sign-in shows a drawn light bulb instead of an emoji.
- **The pages you reach from an email link** (verify your email, set a new password) match them, with the Bustandeen leaf instead of an emoji.
- **The show/hide password button** now says what it does to screen readers, and every field has a proper label, in English and Bangla.
- Two of their messages no longer use an em dash, in English and Bangla.

## v5.114.0 - Today's special days at the top of Home, your way - 2026-10-09

### Added

- **Settings → Home screen**: choose how much Home shows about today's special days (Friday, the Monday and Thursday fast, Arafah, Eid and the rest). It follows you to your other devices.
  - **Compact** (new default): one short line per special day right under the prayer times, so you see it without scrolling. When the Friday hour of response is on, it comes first with its countdown. At most two lines, then "N more today".
  - **Detailed**: every special-day card (virtues, the Friday hour, al-Kahf) right under the prayer times.
  - **Minimal**: small tags inside the prayer times card. Takes no extra space.
- Musafir and the location prompt stay directly under the prayer times in every option. A day shown at the top is not repeated further down.

## v5.113.1 - Special day texts without em dashes - 2026-10-09

### Changed

- **Special day texts** (Friday, Arafah, Ashura, Eid and the rest) no longer use em dashes, in English and Bangla. Sources now read "quote · Ṣaḥīḥ Muslim 1162", and the explanations use a colon, comma or full stop instead. Only punctuation changed: every word is the same, and a test now checks that.
- **The Bangla Dhul Ḥijjah āyah** now closes its quote after the āyah, so the commentary after it is no longer shown as part of the Quran.

### Removed

- **Unused emoji icons** in the special day data (they have not been shown since the redesign).

## v5.113.0 - Hifz and Share āyah dialogs in the Bustan Arch design - 2026-10-09

### Changed

- **The Hifz "Read before you memorise" and recall dialogs** have the new look, in dark and light: the app's usual card, buttons and drawn icons, and easier-to-read text. They now open above the top bar instead of under it. The Forgot / Hesitant / Easy buttons are clearer on the light theme.
- **The "Share this āyah" dialog** uses the same card, option chips and buttons as Settings. The custom colour swatch shows a drawn brush instead of a rainbow.
- **"Pick a specific āyah instead"** on the Hifz page shows a drawn arrow instead of a text arrow, in English and Bangla.

## v5.112.4 - Install card in the Bustan Arch design - 2026-10-09

### Changed

- **The "Install Bustandeen" card** on the welcome page has the new look, in dark and light: the app's usual card and buttons, drawn icons for Install and for the iPhone Share step, and easier-to-read text. It now sits above everything else on the page. Its wording has no em dash, in English and Bangla.

## v5.112.3 - Special day page in the Bustan Arch design - 2026-10-09

### Changed

- **Each special day page** (Friday, Arafah, Ashura and the rest) has the new look, in dark and light: one arched card with a drawn star, the app's usual cards and buttons, drawn icons instead of emoji and easier-to-read text. Its labels have no emoji or arrows, in English and Bangla.

### Removed

- **The closing quote credited to Ibn al-Qayyim.** It is a weak report that was not his saying, so it is no longer shown.

## v5.112.2 - Calmer "brother or sister" banner - 2026-10-09

### Changed

- **The banner that asks whether you are a brother or a sister** (shown until you choose) has the new look in dark and light: the app's usual buttons, no emoji, a drawn close icon and easier-to-read text. The question is simpler and has no em dash, in English and Bangla. Choosing, skipping and Settings work as before.

## v5.112.1 - Travel kaza without emoji - 2026-10-09

### Changed

- **The travel kaza card on Salat** shows drawn icons instead of emoji: each prayer's own glyph, a briefcase, scissors on the shortened prayers, a check on "Made up" and a book for the evidence. Its text is easier to read on the light theme. Rakʿah counts, the rule choice and making up a prayer work as before.

## v5.112.0 - Friend invites and streak badges in the Bustan Arch design - 2026-10-09

### Changed

- **The friend invite page has the new look**, in dark and light: one arched card with a drawn icon for each step (invited, connected, could not connect) instead of emoji, the app's usual buttons and easier-to-read text.
- **The streak and goal badges** on Home, Friends and the Zikr counter take their colours from the theme, so they stay clear on the light theme. Their tooltips no longer use em dashes or emoji.
- The invite wording has no em dashes, in English and Bangla. Connecting, streaks and goals work as before.

## v5.111.1 - Calmer sign-in screens and footer - 2026-10-09

### Changed

- **The "Sign in required" and "Verify your email" screens** show a drawn lock and envelope instead of emoji, with easier-to-read text and the app's usual buttons. The sign-in message is simpler, in English and Bangla.
- **The footer is calmer**: the heart no longer pulses, the background is a plain theme surface, and the dots between the links line up with the text.

## v5.111.0 - Zikr analytics in the Bustan Arch design - 2026-10-09

### Changed

- **Zikr analytics has the new look**, in dark and light: the same cards, stat tiles and section titles as Salat analytics, with stronger text that is easy to read on the light theme.
- **Charts follow your theme.** The per-type lines, the trend, the time of day bars and the type breakdown use the theme's colours, so they stay clear on the light theme. The gradient bar is now a solid one.
- **Icons instead of emoji** on the loading error, the backfill note, the CSV export and the demo screen.
- **The daily goal dialog now opens above the navigation bar**, like the other dialogs.
- **Personal records speak your language**: the most active weekday and "active days" were always in English, now they follow the app language.
- **The chart explanations match the charts**: the trend is a line, time of day is shown hour by hour, and the heatmap is coloured against your own active days. No em dashes in the Zikr analytics wording, in English and Bangla. Counts, streaks and the tracking day are unchanged.

## v5.110.0 - Security reports counted for review - 2026-10-09

### Security

- **Security policy reports are now counted per day** so a full week can be reviewed before the policy is enforced (the hosting plan keeps request logs for only one hour). Only website domains are kept, never the page address, IP address or account, and the counts are deleted after 30 days. The privacy page says so, in English and Bangla.
- Staff can see the last 7 days of reports in System health.
- The policy stays report-only for now. Nothing changes for visitors.

## v5.109.1 - Security policy ready for own-domain sign-in - 2026-10-09

### Security

- **The site's Content-Security-Policy now allows Firebase's sign-in frame from bustandeen.com itself.** Since v5.96.0 sign-in runs through our own domain, so the policy has to allow same-site frames before it can be enforced.
- **One unused image source removed**: Firebase Storage (never enabled; avatars are drawn in the app or come from Google).
- The policy stays report-only for now: the week of violation reports needed before enforcing it could not be reviewed, because the hosting plan keeps request logs for one hour. Nothing changes for visitors.

## v5.109.0 - Salat analytics in the Bustan Arch design - 2026-10-09

### Changed

- **Salat analytics has the new look**, in dark and light: the same cards, stat tiles and section titles as the rest of the app, with stronger text that is easy to read on the light theme.
- **The prayer calendar follows your theme.** Its colours (red for none, through gold, to green for all five) now come from the theme, so they are clear on the light theme too. The glow on perfect days is gone.
- **Icons and words instead of emoji**: the "showing fewer days" note and the Journey reset marker use icons, kaza insights show each prayer's icon, and missed reasons are shown as words, like in the tracker.
- **The "how to read this" dialogs** on Salat, Zikr and Quran analytics have the new card style and a larger info button.
- No em dashes in the Salat analytics wording, in English and Bangla. The numbers, periods and tracking day are unchanged.

## v5.108.1 - Zakat jewellery choice explains what to enter - 2026-10-09

### Changed

- **The "Include personal-use gold/silver jewelry?" choice** in the Library's Zakat calculator now tells you what to enter: ticked, add your jewellery's value to the gold and silver fields; unticked, enter only investment or savings gold and silver. The public zakat calculator pages already did this, and both now share the same wording (English, Bangla, Arabic).
- The zakat maths is unchanged: the calculator adds what you enter, and the choice between the Hanafi and majority views on jewellery stays yours.

## v5.108.0 - Library in the Bustan Arch design - 2026-10-08

### Changed

- **The Library has the new look**, in dark and light: Du'a Library, Adhkar, 99 Names of Allah and the Zakat calculator each open with one arch and use the same cards, search field and choice tiles as the rest of the app.
- **Icons instead of emoji** at the top of each Library page, for Morning and Evening adhkar, and for each part of the Zakat calculator. The top bar now shows each Library page's name and icon, and Back goes Home.
- **Easier to read**: transliterations, meanings, notes and sources have stronger text, especially in the light theme. The 99 Names are numbered in Bangla when the app is in Bangla.
- **The adhkar counter** shows a tick when a dhikr is complete and tells screen readers the count.
- No emoji or em dashes in the Library wording, in English and Bangla. The Arabic text, translations of the Quran and du'as, sources and the zakat maths are unchanged.

## v5.107.2 - Ramadan citation link opens its source - 2026-10-08

### Fixed

- **The Bukhārī 1969 link under "Warm up with Shaʿbān fasting"** on the Ramadan countdown now opens the hadith on sunnah.com. Before, it sat inside the row's own link, so a tap could open Fasting instead and the browser logged an invalid nested link. The whole row still opens Fasting as before.

## v5.107.1 - Start fresh uses your tracking day - 2026-10-08

### Fixed

- **Resetting salat tracking between midnight and Fajr** now starts the fresh count from the day you are still in. Before, it used the calendar date, which is already a day ahead before Fajr, so the Salat journey left out the current phase until Fajr came in. The reset now follows your tracking day setting (Fajr, midnight or Maghrib), like the kaza debt reset already did.
- Your prayer logs and kaza debt are not changed by a reset, as before.

## v5.107.0 - Salat settings in the Bustan Arch design - 2026-10-08

### Changed

- **Salat settings has the new look**, in dark and light: the drawer on the Salat tracker matches Prayer time settings, with icons for auto-count, the after-ṣalāh tasbīḥ, Ayatul Kursi, sunnah and nafl guidance, kaza debt and starting fresh.
- **Each switch sits in its own card** with its title and a short explanation, and the tasbīḥ choices use the same selected style as the ʿAṣr choices.
- **The hadith source under each tasbīḥ choice** is now its own link next to the choice instead of sitting inside it, which screen readers and keyboards handle properly.
- No emoji, arrows or em dashes in the Salat settings wording or its messages, in English and Bangla. What each setting does is unchanged.

## v5.106.1 - Hijri date and tracking day save like the rest of your profile - 2026-10-08

### Fixed

- **Changing the Hijri date adjustment or the tracking day boundary in Settings** now updates your saved profile on this device straight away, the same way the Naseeh switch does since v5.104. Before, the server saved it but other screens could keep showing the old value until a reload.

## v5.106.0 - About, Privacy and Feedback in the Bustan Arch design - 2026-10-08

### Changed

- **About, Privacy and Feedback have the new look**, in dark and light. About and Feedback open with one arch; Privacy reads like the Terms page, one calm card per section.
- **Icons instead of emoji** for every feature on About, every Privacy section, every feedback topic and promise, and in the top bar for these pages. Feedback topics now share one selected style, and the glow and the swaying speech bubble are gone.
- **Easier to read**: descriptions, hints and the privacy details have stronger text, especially in the light theme.
- No emoji, arrows or em dashes in the About, Privacy and Feedback wording, in English and Bangla. What the form sends is unchanged.

## v5.105.0 - Prayer time settings in the Bustan Arch design - 2026-10-08

### Changed

- **Prayer time settings has the new look**, in dark and light: a calm drawer with icons for Musafir mode, location, calculation method and ʿAṣr timing, and clearer cards for each choice.
- **Choosing a location** (in the drawer and the first-run prompt on Prayer Times) uses the same cards and buttons: GPS, city search and where place names come from now have drawn icons instead of emoji, and the search box and button line up.
- **The "Times used in your country" card** matches the rest of the screen.
- **Easier to read**: descriptions, hints and the madhab details have stronger text, especially in the light theme.
- No emoji or em dashes in this wording, in English and Bangla. Prayer times are calculated exactly as before.

## v5.104.1 - Settings Naseeh switch saves through the account hook - 2026-10-08

### Changed

- **The Naseeh switch in Settings** now saves through the same account update as the AI privacy panel and Profile, so the saved account copy on this device stays in step. Nothing changes in how it looks or works.

## v5.104.0 - Qibla in the Bustan Arch design - 2026-10-08

### Changed

- **The Qibla compass has the new look**, in dark and light: the title and the dial share one arch, with a gold north, a drawn Kaaba marker and a needle pointing to it. The angle from true North and the refresh link sit in a calm card below.
- **Icons instead of emoji**: the Kaaba marker, the pointer at the top and the navbar icon are drawn, not emoji.
- No em dashes in the Qibla wording, in English and Bangla. The direction is worked out exactly as before.

## v5.103.0 - Prayer Times in the Bustan Arch design - 2026-10-08

### Changed

- **Prayer Times has the new look**, in dark and light: one arch at the top with today's date, the live clock, the current prayer with its countdown and the next prayer, then the day's timeline as calm cards.
- **Icons instead of emoji** for every prayer, the sunset marker, the voluntary prayers and the forbidden windows; the Qibla link, settings button and navbar use icons too. The glow around the current prayer is gone.
- **Forbidden and voluntary windows** open the same way: tap one for the explanation, the hadith and a link to sunnah.com (now translated in Bangla).
- **Easier to read**: end times, notes and past prayers have stronger text, especially in the light theme.
- **Sources** now say the times use the calculation method and Asr setting you chose in Prayer time settings (it used to name one fixed method).
- No em dashes or emoji in the Prayer Times wording, in English and Bangla; the quoted hadith text is unchanged. The prayer times themselves are calculated exactly as before.

## v5.102.0 - Musafir in the Bustan Arch design - 2026-10-08

### Changed

- **Musafir mode has the new look**, in dark and light: one arch at the top with your journey day, where you are heading and what changes for your prayers, then calm cards for today's prayers, the journey du'as, the traveller's concessions, where the madhabs differ and your travel history.
- **Icons instead of emoji** for every concession, du'a, prayer and button. The floating plane and the bus that drove back and forth are gone, and so are the glows and colour sweeps.
- **Easier to read**: hints, references and history lines have stronger text, especially in the light theme.
- The Musafir strip on the Salat and Fasting pages and the navbar icon match the new look.
- No em dashes or emoji in the Musafir wording, in English and Bangla. How qaṣr, jamʿ and travel days are worked out has not changed.

## v5.101.2 - Naseeh switch saves through the account hook - 2026-10-08

### Changed

- **"Turn off Naseeh"** in the AI privacy panel now saves through the same account update as Settings and Profile, so the saved account copy on this device stays in step. Nothing changes in how it looks or works.

## v5.101.1 - Demo console error fix - 2026-10-08

### Fixed

- **Demo mode no longer logs an error on every page.** The announcement check returned nothing in the demo, which React Query reports as an error; it now answers "no announcement" there, and the app treats a missing announcement the same way everywhere.

## v5.101.0 - Sadaqah in the Bustan Arch design - 2026-10-08

### Changed

- **Sadaqah has the new look**, in dark and light: one arch at the top with what your sadaqah supports and the Give Sadaqah button, then the donation count, where it has gone and sadaqah jariyah as calm cards. The pulsing glow behind the old header is gone.
- **The giving form** shows the four bKash steps in its own arch, with fields and choices that match the rest of the app and easier-to-read hints. The thank-you page and the receipt check now show their result in an arch.
- **Icons instead of emoji**: the open-hands mark replaces the seedling and the hands emoji on the buttons.
- Numbers on Sadaqah use Bangla digits in Bangla, and the wording has no em dashes, in English and Bangla.

### Changed (developers)

- `pages/sadaqahScreen.test.ts` guards the four public Sadaqah pages (one arch each, no emoji, em dashes, hex colours, glows or endless animations, every key in both languages). The admin Sadaqah page is unchanged.

## v5.100.2 - Profile account requests through the app's data layer - 2026-10-08

### Changed (developers)

- **Profile no longer calls `fetch()` directly** for your account (loading and saving the profile, the picture, connecting and disconnecting Google, choosing the primary email). These go through React Query hooks in `hooks/useUserProfile.ts` (`useUserProfile({ fresh })`, `useUpdateProfile`, `useLinkGoogle`, `useUnlinkGoogle`, `useSetPrimaryEmail`), which write the returned user into the shared cache; the extra re-fetch after choosing the primary email is gone (the server already returns the user). The edit form still starts from a fresh copy on every visit.
- In the demo, saving the profile no longer depends on a request that could not reach the server. `pages/profileScreen.test.ts` now fails on a raw `fetch` in the Profile files; `hooks/useUserProfile.test.ts` covers the error mapping (409 "already linked", offline).

## v5.100.1 - Navigation bar icons - 2026-10-08

### Changed

- **Icons instead of emoji in the navigation bar**: the "Home" back button has a house icon, and the Noor pills show a sparkles icon (today) and a star (all-time).
- The Noor pill tooltips are now translated (they were English only, also in Bangla) and read the same as in Settings, without em dashes.

## v5.100.0 - Naseeh in the Bustan Arch design - 2026-10-08

### Changed

- **Naseeh has the new look**, in dark and light: one arch at the top with "Quick log with a sentence" as its main button, then the weekly plan, what Naseeh noticed, the make-up prayer plan, the weekly muhāsabah, "Ask about my data" and the privacy panel as calm theme cards. When Naseeh is off, the same arch shows the Open Settings button.
- **Calmer AI marks**: the rainbow badge, the moving rainbow border and the glowing "thinking" dots are gone. AI cards now carry a quiet sage "Naseeh" badge with a sparkles icon, and the loading dots stop under reduced motion.
- **Icons instead of emoji** on Naseeh and in the navigation bar and account menu: what Naseeh noticed (leaf, clock, magnifier), the weekly plan, the privacy panel, the rest-days card and the prayers in the quick log preview.
- Text on Naseeh is easier to read (the AI notes and "What is sent?" links were very faint), and the wording has no em dashes. The streak coaching and fasting companion cards (also on Fasting) lost their gradients.

### Changed (developers)

- `pages/naseehScreen.test.ts` guards the page and every `components/ai/*.tsx` file like `profileScreen.test.ts` (no emoji, em dashes, hex colours, glows, gradients or endless animations; one arch; overlays portaled; every key in English). `AiPanel` is now the shared `CARD`. The `weeklyPlan` and `naseehInsights` strings and two privacy rows were missing from `en/common.json` (the code defaults were shown); they are added and marked English-only in `check-i18n.mjs`.

## v5.99.0 - Friends in the Bustan Arch design - 2026-10-08

### Changed

- **Friends has the new look**, in dark and light: one arch at the top with the verse (Quran 2:148) and the Invite and See friends buttons, then your circle as calm cards. The top three wear gold, silver and bronze number discs instead of medal emoji, and the verse no longer shimmers.
- **Icons instead of emoji** everywhere on Friends: the prayer, streak, zikr, fasting and Quran chips, the "What is Noor?" list, the invite tips, the blocked list and the navigation bar title. "Above their usual" has an arrow icon, and "usually 42" now reads "usually 42 Noor".
- Text on Friends is easier to read (many lines were very faint), and the wording has no em dashes, in English and Bangla. The copied invite message no longer ends in an emoji.
- **The Friends dialogs (invite, your friends, friend requests) open above the navigation bar** on every screen size.

### Changed (developers)

- `pages/friendsScreen.test.ts` guards Friends like `profileScreen.test.ts`. The Friends dialogs share one portaled `Sheet` (`z-[70]`). Friends reuses `CountryFlag` from `components/profile/profileParts.tsx` (its own copy of the country list is gone). Demo mode hides the Invite button, which did nothing there.

## v5.98.0 - Profile in the Bustan Arch design - 2026-10-08

### Changed

- **Profile has the new look**, in dark and light: your picture, name, place and bio sit in one arch at the top, with four calm stat tiles under it (total zikr, best streak, age, member since). The account and edit cards match Settings, and the text is easier to read.
- **Messages about your Google account now appear in the card itself** instead of a pop-up, and disconnecting Google asks in the app's own confirmation window.
- "Make secondary first to disconnect" is now shown under the Google row, so it can be read on a phone (it only appeared on mouse hover).
- **Icons instead of emoji** on Profile, the navigation bar title and the delete confirmation window used across the app.

### Fixed

- **The birth date picker was dark on the light theme.** It now follows the theme.
- **Bangla age read "মাসs"**: the English plural "s" was added to the Bangla word. Age now reads correctly in both languages, with Bangla digits.
- The night-sky card's twinkling dots are gone (they never stopped animating).

### Changed (developers)

- `pages/profileScreen.test.ts` guards the Profile files and `ConfirmDialog`: no emoji or em dash in code or in any locale string they use, every key exists in en and bn (plural keys via `_other`), every `fixed inset-0` overlay is portaled, exactly one `rounded-arch`, and no hex colour (except the Google logo), glow shadow, `repeat: Infinity` or sweetalert2.
- Profile no longer uses sweetalert2 (it was the last user); the dependency is removed. `ConfirmDialog` takes an optional `icon` (SVG trash can by default). Profile dialogs are portaled at `z-[70]`. `profile.ageDisplay` is now `ageDisplay_one` / `ageDisplay_other`; new `profile.ageShort`. `SPARKLE_POSITIONS` removed from `profileParts.tsx`.
- Lint is back to zero warnings: eslint-plugin-security 4.2.0 (#122) flagged `r[key]` in `adminOps.service.ts` (a typed two-key union); the sum now reads the field explicitly.

## v5.97.1 - Backend updates, safely - 2026-10-08

### Fixed

- **The app could not reach the server for about 45 minutes on 8 October** (07:05 to 07:50 UTC): sign-in, prayers, zikr and every other synced feature failed. A routine library update was rolled back right away, and it now comes back with the faulty part held at its earlier version.

### Changed (developers)

- Re-lands #123 (imapflow 2.2.5, mailparser 3.9.35, mongoose 9.10.4, nodemailer 10.0.14, dotenv 18.0.5, eslint, supertest) with `"overrides": { "he": "^1.2.0" }`. mailparser 3.9.35 pulled in he 2.0.0, which is ESM-only; mailparser `require()`s it, and Vercel's Node loader does not support `require()` of an ES module (`ERR_REQUIRE_ESM` on every cold start), although the same code loads fine on Node 20, 22 and 24 locally. The bad merge was reverted on main (`9e44690`).
- `tests/esmOnlyDeps.unit.test.js` fails when any CommonJS production package depends on an ESM-only package (it flags `mailparser -> he` on the #123 lockfile).

## v5.97.0 - Settings in the Bustan Arch design - 2026-10-08

### Changed

- **Settings has the new look**, in dark and light: one arch at the top, calm theme cards with a soft shadow, and easier-to-read text everywhere (descriptions, notes and labels were very faint). Every option tile (language, theme, day start, Hijri adjustment) shows its choice the same way. The danger zone is a clear red panel with one card per feature, each with its own icon.
- **The Zikr library, the Quran and Zikr settings panels, the zikr edit window and the tracking-day explanations** follow the same design. The coloured gradient buttons are now the solid sage button used across the app.
- **Icons instead of emoji** on all these screens (zikr categories, feature cards, notes and messages), and no em dashes in their wording, in English and Bangla.

### Fixed

- **Disabled buttons on the light theme were unreadable** (dark text on the dark-green button, for example "Goal saved" in Quran settings). They now keep white text and fade instead, on every redesigned screen.
- **Some Zikr library text showed in English for Bangla readers**: the "Suggest a zikr or dua" heading and note, the community section, the listen button, the volume label and two messages had no translation at all. They are translated now.
- "Ṣalawāt upon the Prophet ﷺ" no longer shows its count in the wrong place.

### Changed (developers)

- `pages/settingsScreen.test.ts` guards the Settings files: no emoji or em dash in code or in any locale string they use, every key exists in en and bn (catches keys missing from both, which `i18n:check` cannot), and every `fixed inset-0` overlay is portaled. `components/zikr/zikrCategoryIcons.tsx` (SVG per library category). `btn-solid` (in `BTN_PRIMARY` and the Settings danger buttons) keeps white text when disabled (`styles/global.css`). Navbar: SVG gear for Settings. Option labels in `utils/quranData.ts` / `quranPrefs.ts` use a colon instead of an em dash.

## v5.96.4 - Smoother sign-in - 2026-10-08

### Fixed

- **After signing in, the sign-in form no longer shows again while the app gets ready.** A calm "Signing you in..." screen covers it until your home page opens: when you come back from Google in the installed app, and after a Google or email sign-in in the browser.
- **Closing the Google window without signing in left both sign-in buttons spinning** until the page was reloaded (the browser only reports a closed window after up to about 10 seconds). The buttons are ready again about 2 seconds after you are back on the page.

### Changed (developers)

- `utils/useSignInFlow.ts` (shared by AuthSignIn and AuthSignUp): loading state, Google sign-in, the redirect result, a focus-return guard (`POPUP_RETURN_GRACE_MS` 2.5 s) and a `FINISH_TIMEOUT_MS` (20 s) cap. `components/SigningInOverlay.tsx` (portaled, z-[90]). `utils/googleSignIn.ts`: a per-tab `bustandeen_google_redirect` flag set before `signInWithRedirect`; `completeGoogleRedirect` returns `{ error, signedIn }`; `shouldShowSigningIn()` (verified non-demo user, or finishing; never over the verify-email step). Test `utils/signingIn.test.ts`. Locale key `authSignIn.signingIn` (en + bn).

## v5.96.3 - Lighter app install - 2026-10-08

### Fixed

- **The app could reload by itself and land on the browser's "no internet" page.** If the connection dropped while the app was fetching a page in the background, the update check from v5.95.1 mistook that for an outdated version and reloaded. It no longer reloads while offline. A first visit also no longer reloads itself a few seconds after opening the app from the home page; the app now reloads only to replace an older version.

### Changed

- **Faster first install of the offline app: about 0.9 MB less to download** (3.1 MB instead of 4.1 MB). The admin panel, the spreadsheet export and the city list of the public prayer-times pages are no longer downloaded up front; each is saved for offline use the first time it is opened.

### Changed (developers)

- `vite.config.ts`: `globIgnores` adds `assets/Admin*.js`, `assets/xlsx-*.js` and `assets/seo-cities-*.js` (a new named chunk for `data/cities.generated.json` + `seo/data/cities.ts`, which Rollup had named after RamadanCalendarIndexPage); `og-image.jpg` left `includeAssets`. Precache 147 entries / 4.07 MB to 132 / 3.14 MB. `src/sw.ts`: cache-first `assets-runtime` route for same-origin `/assets/*.js|css` (40 entries, 30 days), JS/CSS content types only (a missing chunk gets the app shell with status 200). `utils/staleChunkReload.ts`: no reload when `navigator.onLine` is false (the idle route prefetch failing offline, before the worker controls a first-visit page, fired `vite:preloadError` and reloaded into Chrome's offline page; `smoke.spec.ts` "a prayer logged offline" failed 6 of 8 runs on main). `src/pwaUpdate.ts`: `onNeedReload` reloads only if the page already had a controller (the plugin reloaded on the first install's "external" activation). `smoke.spec.ts` asserts the ignored chunks stay out of `sw.js`.

## v5.96.2 - Staff accounts in Admin Users - 2026-10-08

### Fixed

- **Admin: staff accounts no longer count as users.** The admin accounts (Servant and Ansar) that once signed into the app appeared as ordinary users. They now carry an Admin badge in User Management (list and profile), and the overview's Total users and New this week, plus the welcome-email backfill, leave them out.

### Changed (developers)

- `adminAccount.service.ts`: `getAdminTagsByUid()` (every AdminAccount row, active or not) and `excludeAdminUids()`. `GET /api/admin/users` and `/users/:uid` add `admin: { role, active } | null`. Tests in `adminUsers.e2e.test.js`.

## v5.96.1 - Retire the old www app - 2026-10-08

### Fixed

- **Browsers that once used www.bustandeen.com were stuck on a very old version** that could not sign in (its server calls were blocked) and could never update itself. That old offline copy now removes itself and opens the same page on bustandeen.com. Every other www address still redirects to bustandeen.com as before.

### Changed (developers)

- `vercel.json` redirects host `www.bustandeen.com` to the apex for every path except `/sw.js` (a service-worker script may not redirect). `src/sw.ts` checks its own host: on www it runs `src/swRetire.ts` (skip waiting, claim, delete every cache, unregister, navigate each window to the same path on the apex) and nothing else; elsewhere it starts exactly as before. Needs the Vercel www domain set to serve Production instead of its domain-level redirect. Tests: `src/swRetire.test.ts`.

## v5.96.0 - Terms of Service - 2026-10-07

### Added

- **A Terms of Service page at /terms** (English and Bangla): what Bustandeen is (guidance with sources, not a fatwa; health notes are not medical advice), your account, fair use, your data (export and delete any time), Naseeh, sadaqah, availability and limits, ending your use, and changes. Linked from the sign-in and sign-up pages ("By continuing, you agree to our Terms of Service and Privacy Policy"), the footer, the account menu, the landing page and the sitemap. Its address, https://bustandeen.com/terms, is the "Application terms of service link" for Google's sign-in branding.

### Security

- Three advisories published 2026-10-07 failed the CI audit gate; lockfile-only updates in the frontend: `source-map-js` 1.2.1 → 1.2.2 (GHSA-68fv-2mgg-jv7q, via postcss), `solid-js` 1.9.15 → 1.9.16 and `seroval` → 1.6.8 (critical, via the React Query devtools, which only render in development).

### Changed (developers)

- `components/LegalAgreeLine.tsx` (`<Trans>` with `components`), `pages/termsPage.test.ts` (every section exists in en + bn, no emoji or em dashes, agreement lines link both pages).

## v5.95.2 - Security patch - 2026-10-07

### Security

- **`proxy-addr` 2.0.7 → 2.0.8 (backend, via Express).** Fixes GHSA-jqcg-44mw-7w3h (critical): an IPv4-mapped IPv6 address could match a trusted-proxy subnet and spoof the client IP. CI's audit gate failed on it.

## v5.95.1 - Installed app (PWA) fixes - 2026-10-03

### Fixed

- **The installed app could break after an update.** A phone keeps the app open in the background, so after a deploy it was still running the previous version and asked for page code (for example the sign-in page) that no longer existed; the page then failed to load. The app now reloads once to pick up the new version (at most once every 30 seconds, so it can never loop).

### Changed

- **Google sign-in is ready for a full-page redirect in the installed app.** A Google popup opened from an installed app (iOS especially) opens in a separate browser sheet that cannot hand the sign-in back. `vercel.json` now serves Firebase's sign-in helper pages from our own domain (`/__/auth/*`, proxied to Firebase; the service worker and the site headers leave those paths alone). Once `VITE_FIREBASE_AUTH_DOMAIN` is `bustandeen.com` in Vercel (after `https://bustandeen.com/__/auth/handler` is added as an authorised redirect URI of the Google OAuth client), the installed app signs in with a redirect; a browser tab keeps the popup. Until then nothing changes.

### Changed (developers)

- `utils/staleChunkReload.ts` (`vite:preloadError` → one guarded reload), `utils/googleSignIn.ts` (`signInWithGoogle`, `completeGoogleRedirect`), tests in `utils/pwaSignIn.test.ts`.

## v5.95.0 - Rayhanah in the Bustan Arch design - 2026-10-03

### Fixed

- **The daily excused-day phrase was always in English.** The eight phrases under "Rayhanah days" had no translation keys, so Bangla readers saw English (with emoji). They are now in English and Bangla.
- **The Rayhanah settings drawer hid its own close button.** The page content sits in a `relative z-10` layer, so the drawer and the start, ghusl, qaḍāʾ, edit and "log a past period" dialogs opened under the sticky navbar. They now open above it.
- Rayhanah analytics: "1 day(s)" wrapped onto two lines in the body-patterns list, and the regularity spread read "(±2D)".
- Security: `@fastify/busboy` (pulled in by firebase-admin) updated 3.2.0 → 3.2.2 for two denial-of-service advisories published 2026-10-03 (GHSA-xjh9-v7x6-24jw, GHSA-x8mw-p69m-v3mx). Lockfile only.

### Changed

- **Rayhanah is the seventh screen in the new design** (audit T3.2). The top of /cycle is the screen's one arch with a medallion: in a period, the day number, the date it began, the day's phrase, the gentle note and "My period has ended"; while expecting, the week; otherwise the greeting, the predicted next period, the PMS or fertile-window note and "My period started". Garden of Light, "How are you today?", the adhkār garden, fasting makeup, the calendar, sharing and pregnancy, and the fiqh companion sit on raised theme cards with the premium shadow, and secondary text is brighter, so they read on dark and on sage paper. Rayhanah analytics, the settings drawer and the dialogs use the same cards.
- Emoji are gone from Rayhanah: the Garden of Light items, adhkār, flow (drawn drops), symptoms, moods, calendar (a crescent marks a recommended fast), history (edit and delete icons) and every heading use SVG icons or plain words. The glow, gradients and gradient buttons are removed; the BMI scale is four solid zones instead of a gradient, and the calendar's flow dots use theme colours instead of fixed hex.
- Rayhanah copy in English and Bangla no longer uses emoji or em dashes. Only punctuation changed in rulings and narrations; quoted hadith are unchanged.
- Privacy is unchanged: cycle data still never reaches any AI and is never shown to friends (only the opt-in yes/no status).

### Changed (developers)

- `components/cycle/cycleIcons.tsx`: Garden of Light and adhkār icons, `FlowDrops`.
- `pages/rayhanahScreen.test.ts`: no emoji or em dashes in the Rayhanah pages and cards or their locale strings (en + bn), no import of an AI hook in any of them, and the eight phrases exist in both languages.

## v5.94.0 - Ramadan in the Bustan Arch design - 2026-10-03

### Fixed

- **A Ramadan citation pointed to the wrong hadith.** In "What makes this month unlike any other?", the hadith about the gates of Paradise opening was linked to Ṣaḥīḥ al-Bukhārī 38, which is a different hadith (fasting Ramadan with faith brings forgiveness). It now links to Ṣaḥīḥ al-Bukhārī 1899, where this hadith is narrated. The quoted text is unchanged.
- **The suhoor and iftar narrations were in English for Bangla readers.** They now use the same verified English and Bangla wording as the Fasting screen (Bukhārī 1923 and 1957).
- **Ramadan analytics showed "of {{total}} required days"**, and the fasting rate and excused count had no number in front of them. The real numbers now appear.
- The Hijri year read "Ramadan 1,448"; it is now "Ramadan 1448". The ashra "days 1-10" label is translated, and the "not logged" legend reads as words, not a lone dash.
- **The Analytics tab was missing during Ramadan.** The tab bar showed only before the month began; it now shows on the tracker all year.

### Changed

- **Ramadan is the sixth screen in the new design** (audit T3.2). The day (or, before the month, the countdown) is the screen's one arch: the Hijri year, the day number, a live suhoor or iftar countdown, month progress, suhoor and iftar times, and the main action. A medallion shows when the day is fasted. Today's worship, the inline salat card, the last ten nights, the 30-day month and Ramadan analytics sit on raised theme cards with the premium shadow, and secondary text is brighter, so they read on dark and on sage paper.
- Emoji are gone from Ramadan: prayers, worship tiles, the month grid (check, cross, Rayhanah flower, sunrise, mosque for tarawih, a star on the odd nights of the last ten) and the legends use SVG icons. Done and Kaza in the salat card are labelled buttons instead of ✅ and ⏰. The pulsing glow on the odd nights, the floating orb and the gradients are removed.
- The Rayhanah "You are excused today" card (Salat, Fasting and Ramadan) and the "Why some things are marked ḍaʿīf" card (Ramadan and Quran) use the same raised card and SVG marks.
- Ramadan copy in English and Bangla no longer uses emoji or em dashes. Only punctuation changed in the notes; quoted hadith are unchanged.

### Changed (developers)

- `formatLocaleNumber(n, options?)` takes `Intl.NumberFormatOptions`; pass `{ useGrouping: false }` for years.
- `pages/ramadanScreen.test.ts`: no emoji in the Ramadan pages and the cards they render, and no emoji or em dashes in the Ramadan, Rayhanah-excused and ḍaʿīf locale strings (en + bn).

## v5.93.0 - Fasting in the Bustan Arch design - 2026-10-03

### Fixed

- **The "Completed fasts per month" chart on Fasting analytics drew no bars.** Each bar's height was a percentage of a column that had no height of its own, so every month showed as empty whatever was logged. Bars now show the real counts.

### Changed

- **Fasting is the fifth screen in the new design** (audit T3.2). The selected day is the screen's one arch: date and Hijri date, obligation countdowns, a medallion for the day's state (not logged, intending, fasted, broken, Ramadan, or a day when fasting is not allowed), the main action, and suhur and iftar times. Everything else (week strip, month calendar, sunnah-day cards, progress tiles, vows, Learn) sits on the theme's raised cards with the premium shadow, and secondary text is brighter, so it reads on dark and on sage paper.
- Emoji are gone from the fasting screens: the tracker, analytics, the type picker, the settings sheet, the warning and sign-in dialogs and the navbar use SVG icons (crescent, sunrise, check, scale, raised hand, mountain for ʿArafah, waves for ʿĀshūrāʾ, full moon for the white days and others). The calendar legend is drawn with coloured dots instead of emoji. Floating, glowing and sparkle animations and the coloured gradients are removed; buttons are solid dark sage or raised paper.
- Fasting copy in English and Bangla no longer uses emoji or em dashes (tracker, settings, analytics and the explanations of sunnah, prohibited and disliked days). Only punctuation changed in the rulings; quoted hadith and their attributions are unchanged.
- Category colours on Fasting analytics use the data colours: the same on dark, clearer apart on paper.

### Changed (developers)

- `components/quran/quranStyles.ts` moved to `components/bustanStyles.ts` (shared by Quran and Fasting). `components/fasting/fastingIcons.tsx` maps voluntary kinds, categories and statuses to icons; `utils/fastingRules.ts` keeps its `emoji` data for other screens. New hand-drawn `FullMoonIcon`, `MountainIcon`, `WavesIcon`.
- `pages/fastingScreen.test.ts`: no emoji in the fasting pages and components, and no emoji or em dashes in the fasting locale strings (en + bn).

## v5.92.1 - Log missed zikr counts follows the tracking day - 2026-10-03

### Fixed

- **Logging missed counts for an earlier day works with every day boundary.** In "Log missed counts" on Zikr analytics, the third day button took its date from the calendar instead of your tracking day, so before Fajr (or before Maghrib, with the Maghrib boundary) it showed the wrong date. With the Maghrib boundary, saving to that day between noon and Maghrib was also refused by the server ("could not save"), because the day sat a little more than three calendar days back. The label and the saved day now both come from the tracking day, and the server accepts that day in every mode.

### Changed (developers)

- `getTrackingDayMiddayTsDaysBack()` in `utils/trackingDay.ts` (+ tests); the batch increment `ts` window is now 4 x 24h (`TS_MAX_AGE_MS` in `zikr.schemas.ts`), with an e2e test for the Maghrib-afternoon case.

## v5.92.0 - Quran in the Bustan Arch design - 2026-10-03

### Fixed

- **Two citations pointed to the wrong source.** On the Khatam page, "Recite the Quran, for it will come as an intercessor for its companions on the Day of Resurrection" was cited as Quran 73:4; it is a hadith, Ṣaḥīḥ Muslim 804 (Abū Umāmah). On the Listen page, "When the Quran is recited, listen to it and be silent" was cited as Bukhārī 5049; it is Quran 7:204. Both checked on sunnah.com and quran.com; a test keeps them fixed.

### Changed

- **Quran is the fourth screen in the new design** (audit T3.2). The Quran home has one arch with today's reading ring and two clear actions (continue the khatam, pick a surah); the Khatam journey has its own arch. Every room (Khatam, Read, Listen, Saved, Hifz, Analytics, the reader) uses the theme's raised cards with the same radius and shadow, so text stays readable on dark and on sage paper.
- Room tabs are plain words with SVG icons (book, star, list, speaker, bookmark, cap, chart) on the same switcher as Zikr and Salat, and the navbar shows an SVG icon for Quran.
- Emoji are gone from the Quran rooms: beloved surahs, protection āyāt and duʿās use drawn star, shield and raised-hands marks; save/remove, play/volume, timers, toasts, empty states, the Hifz recall buttons and the sign-in screens use SVG icons. Buttons are solid dark sage or raised paper instead of gradients, and bars use the new data and track colours.
- Quran copy in English and Bangla no longer uses emoji or em dashes (room tabs, settings drawer, reader, listening, Saved, Hifz, analytics help, share-image toasts). Quran text, translations and hadith wording are unchanged.

### Changed (developers)

- `components/quran/quranStyles.ts` (`CARD`, `TILE`, `ITEM`, `SECTION_TITLE`, `BTN_PRIMARY`, `BTN_SECONDARY`, `REF_LINK`) and `SEGMENT` in `TabNav.tsx`, shared by all Quran rooms. `DemoSignInGate` takes an SVG `icon`.
- New `--track` token (Tailwind `track`): the empty part of bars and rings, white 10% on dark and soft sage on paper (black shade was invisible on dark).
- `pages/quranRooms.test.ts`: no emoji in the Quran pages' code, and the two citations above.
- **Not redesigned yet:** the Quran settings drawer's layout (only its emoji and dashes changed) and the reader's fullscreen split; do them with Settings.

## v5.91.1 - Salat analytics day fix, light theme polish - 2026-10-03

### Fixed

- **Opening Salat analytics after midnight no longer marks the day's prayers as missed.** The page sent the calendar date as "today" instead of the Fajr-based tracking day, so between midnight and Fajr the server's daily sweep closed the still-open day: unmarked prayers (usually Isha) became Miss and gained a kaza entry while their time was still running. Marking such a prayer Done or Kaza reverses it. The prayer calendar no longer shows an empty "today" square for the new date before Fajr either. The default month also follows the tracking day, and the page never sends a date later than it.
- **Zikr focus mode button is visible again.** It sat on the arch's curved top corner, which clipped it on wide screens; it is now in the dhikr row, next to the pronunciation button.
- **Light theme:** the day dots under the Salat dates, the prayer leaves and the status marks use brighter colours that stay told apart on paper (green all five, gold three or four, orange one or two, red none). Each dot shows "4 of 5 prayed" on hover.
- **Zikr analytics:** the best-streak number is readable (it was gradient text that vanished on paper). The activity heatmap shows the whole last year as a grid that fills the card, with month labels, visible empty days, levels based on your own typical days rather than your single best day, and a ring on today; on a phone it opens at the latest weeks.

### Changed

- Salat analytics per-prayer cards use the theme card (dark or sage paper) with the prayer's SVG glyph and SVG icons instead of coloured gradients and emoji.
- Streak and goal cards on Zikr analytics follow the Bustan Arch design: no glow orbs, sparkles or gradient text; theme buttons for pause and edit; the grace-day explainer and legend use SVG marks instead of emoji (English and Bangla copy without emoji or em dashes).
- Light theme buttons: the Counter / Analytics (and Tracker / Analytics) switcher is a raised paper pill on a sage track instead of grey tints, and the small buttons in the dhikr row are raised paper buttons.
- Every card on Zikr and Salat analytics has the same raised shadow and radius, with more space between sections. The time-of-day chart no longer draws a second card inside its section.

### Changed (developers)

- New data tokens `--c-data-good/-mid/-low/-none` (Tailwind `data-*`): the brand colours on dark (unchanged), brighter hues on paper, for small marks that must differ by hue. `dayDotClass`, the Salat hero leaves, the streak bars and the zikr heatmap use them.
- `pages/salatAnalyticsToday.test.ts` guards that Salat analytics takes "today" from `getTrackingDay()`.

## v5.91.0 - Zikr in the Bustan Arch design - 2026-10-03

### Changed

- **Zikr is the third screen in the new design** (audit T3.2). The count, the dhikr (Arabic, transliteration, meaning) and today's goal sit under one arch. The number no longer glows or changes colour on every tap; the Count button is solid dark sage (white text at 4.8:1, as in A11Y-01) with a hover lift, and minus and reset are matching square buttons.
- The dhikr picker, the auto-play panel, "Full text & reference" and the dialogs (add a dhikr, set count, manage list, guest sign-in) use the theme's cards, radii and borders. Icons are drawn SVGs instead of emoji (tasbih, book, star, link, flame, target), and toasts use icons too.
- **Focus mode is calmer**: the two breathing light orbs, the number glow and the gradient button are gone.
- Zikr copy (English and Bangla) no longer uses emoji or em dashes: the motivational line, the short meanings, set-count and manage-list notes, toasts and the page title. The hadith and Quran translations are unchanged. Tab labels on Zikr and Zikr analytics are plain text, and the navbar shows an SVG icon on both.

### Changed (developers)

- `GLOW_PALETTE` (per-tap colour cycling) is removed from `zikrCounterData.ts`. The goal bar has `role="progressbar"`, and the pronunciation button has `aria-pressed`.
- **Not redesigned yet on this screen (shared components):** the `ZikrSettings` drawer and `EditZikrModal`. Do them with Settings.

## v5.90.1 - Same Node on every machine - 2026-10-03

### Changed (developers)

- `.nvmrc` (24) and root `devEngines` (Node >= 24, npm >= 11, error otherwise): CI already runs Node 24, and npm 10 on Node 22 rejected the backend lockfile that npm 11 wrote (`npm ci`: missing `gaxios`, `gcp-metadata`). `engines.node` is unchanged because Vercel picks the production runtime from it; `devEngines` lives only in the root package, which Vercel never installs.
- `allowScripts` in `backend/` (`mongodb-memory-server`, `esbuild`) and `frontend/` (`esbuild`), unpinned: npm 11 skips unapproved install scripts, so the test MongoDB binary was no longer pre-downloaded and every backend suite timed out downloading 781 MB in `beforeAll`. The other dependency install scripts (`@parcel/watcher`, `protobufjs`, `unrs-resolver`, `@firebase/util`) are listed as denied: prebuilt binaries or optional setup that build and tests do not need.
- `.worktreeinclude`: Claude Code worktrees get `frontend/.env*` (public Firebase config) so builds and e2e work there. `backend/.env` (live database) is deliberately not copied.
- README: local setup for more than one machine.

## v5.90.0 - Drawn avatars, no photo uploads - 2026-10-02

### Changed

- **Profile pictures are your Google photo or a drawn avatar.** Twelve preset avatars (leaf, palm, crescent, star, lantern, arch, dome, olive, rose, mountain, wave, book) replace the emoji avatars, and photo upload is gone. Firebase Storage was never enabled (it needs the paid Blaze plan), so uploads and the old emoji avatars could not be saved on production.
- Friends see your avatar too. Choosing an avatar clears the photo and choosing the Google photo clears the avatar, so every screen shows the same picture. Existing pictures keep showing as they are.
- Privacy page: Firebase is now listed for sign-in only; photos are never uploaded.

### Changed (developers)

- `User.avatarId` (enum in `backend/src/utils/avatars.ts`), accepted by `PATCH /api/user/me` (`null` clears it), returned by `/api/auth/verify`, the friends, requests, blocked and leaderboard payloads, backups and the data export. `components/icons/AvatarGlyphs.tsx` (`AVATARS`, `AvatarDisc`, `UserAvatar`), used by the navbar, Profile and Friends; a unit test keeps the two id lists equal.
- `firebase/storage` is no longer imported (smaller auth chunk). `ProfilePhotoPreviewModal` and the canvas emoji renderer are removed. `storage.rules` and its workflow stay in the repo, dormant.
- `avatarId` is in the `toClientUser()` whitelist (v5.89.1), so `/api/user/me`, `/api/auth/verify` and the other user routes return it; `tests/userProjection.e2e.test.js` checks it.

## v5.89.1 - Profile responses send only what the app shows - 2026-10-02

### Security

- **Your profile no longer carries server-only data to the browser.** Loading or saving your profile (and signing in, linking Google, or changing the primary email) used to return the whole stored account record, including the encrypted copy of your own Groq key and internal admin notes such as email history and account flags. Nothing could be decrypted from it, but it never needed to leave the server. These responses now include only the profile fields the app actually displays.

### Changed (developers)

- `services/user.service.ts`: new `toClientUser()` whitelist projection (`ClientUser`), used by `GET`/`PATCH /api/user/me`, `link-google`, `unlink-google`, `primary-email` and `POST /api/auth/verify`. A new User field stays server-side until it is added there. The weak ETag on `GET /api/user/me` is unchanged.
- New `tests/userProjection.e2e.test.js`: asserts `groqApiKeyEnc` and other server-only fields are absent from GET, PATCH and verify, and that the ETag still returns 304.

## v5.89.0 - Salat in the Bustan Arch design - 2026-10-02

### Changed

- **Salat is the second screen in the new design** (audit T3.2). The day sits under one arch at the top: previous/next day, the Gregorian and Hijri date, and one leaf per fard prayer as its completion mark (Done = sage, Kaza = gold, Miss = red outline, not logged = faint), with "3 of 5 prayed". The old progress bar is gone.
- **Prayer cards**: a drawn glyph for each prayer instead of emoji, Done / Kaza / Miss buttons with icons (no glow when selected), quiet status tints, theme radii and elevations, hover lift. Mosque, jamāʿah and home tags, tasbīḥ, Ayatul Kursi, qaṣr, jamʿ, Tarawih, Witr, travel and sunnah guidance rows all use SVG icons.
- The week strip, month calendar, Nafl, Kaza debt, Friday hour card, "How it works" and the sign-in dialog follow the same design; day dots use theme colours, and faint text was raised to readable contrast.
- Salat copy (English and Bangla) no longer uses emoji or em dashes. The legend now says Miss (was Missed). The Jumuʿah note under Ẓuhr is translated (it was English-only).
- No floating orbs or glows on the Salat screen. Tab labels on Salat and Salat analytics are plain text.

### Changed (developers)

- `components/salat/SalatHero.tsx`. `IslamicIcons`: `DropIcon`, `ForkPathIcon`, and `PrayerGlyph` covers every nafl type (witr, tarawih, tahiyyat, hajat, istikharah). `salatParts`: `DisclosureLabel`, `RefIcon`, `dayDotClass` (replaces the hex `weekDotColor`); `LOCATION_TAGS` carry an `Icon`, `STATUS_STYLE` lost its `emoji`.

## v5.88.1 - Glass navbar and clearer depth - 2026-10-02

### Changed

- **The top bar is glass**: page content stays faintly visible as it scrolls underneath. The back, language and profile buttons sit on their own small panels, so they are easy to find over any content.
- **Hover lift on the dark theme**: cards on Home and the navbar buttons gain a visible shadow with a faint warm edge on hover (a black shadow alone disappears on a near-black page). The light theme gets a soft green-grey shadow.
- **The current-prayer arch on Home has a fixed shadow** in both themes.

### Changed (developers)

- New shadow tokens `shadow-hover` and `shadow-hero` (`--elev-hover`, `--elev-hero` per theme). The navbar no longer uses a gradient or the sage glow shadow.

## v5.88.0 - Home in the Bustan Arch design - 2026-10-02

### Changed

- **Home is the first screen in the new design** (audit T3.2, direction C "Bustan Arch"). The current prayer window sits under one arch at the top (the only gradient on the screen), then today's worship as four cards: zikr, salat, fasting, Quran. Special days, the Friday cards and sadaqah days follow an ornament divider, then friends and the library.
- **Icons are drawn, not emoji**: prayer-time glyphs (Fajr to ʿIshāʾ, and the nafl windows), tasbīḥ, mosque, crescent, raised hands, an eight-point star, leaf and flower, plus Heroicons. The streak and goal badges (Home, zikr counter, friends) use them too.
- No glows or floating orbs on Home; cards use the new radii and elevations, and every text colour passes AA in both themes.
- Copy on Home, the streak/goal tooltips, special-day names and short descriptions, and the sadaqah-day cards no longer use em dashes (English and Bangla).

### Changed (developers)

- `components/icons/IslamicIcons.tsx` (hand-made 24px line icons, `PrayerGlyph`, `OrnamentDivider`). `rounded-arch` utility and the `hero` colour token. `streakVisual()` now also returns an `Icon`.

## v5.87.0 - Light theme and a theme setting - 2026-10-02

### Added

- **A light theme, "sage paper"** (audit T3.2, design direction C "Bustan Arch" approved 2026-10-02): a pale sage page, darker greens and golds so every text colour passes AA contrast on paper, and stronger card shadows than the dark theme.
- **Settings → Appearance** with four choices: **Match my device** (the default), **Dark**, **Light** and **Follow daylight** (light from sunrise to Maghrib, computed on the device from the saved location; 6 AM to 6 PM without one). In Bangla too. The dark theme looks exactly as before.
- The landing page, `/bn` and the SEO pages stay dark for now: their templates carry their own dark palette.

### Changed (developers)

- Theme tokens: colours are RGB channels per `data-theme` in `styles/global.css` (`--c-*`), and Tailwind's `brand-*`, `white`, `red-300/400` read them. **`white` now means ink** (white on dark, dark ink on paper); use **`on-color`** for text on a solid coloured fill and **`ink-fixed`** for dark text on a literally white surface. `shade` replaces `bg-black/20-30` insets; `reader-*` is the Quran reader card. New tokens for T3.2+: `rounded-card` / `rounded-control`, `shadow-elev-1/2/3`.
- Faint text has a per-theme opacity floor (`--ink-text-floor`, `--accent-text-floor`): 0 on dark (unchanged), lifted on paper to keep 4.5:1.
- A codemod turned `text-white` into `text-on-color` on the ~160 lines that paint a solid fill (per class string, so the other side of a ternary is untouched).
- Proof that dark did not change: computed colour, background, border, shadow, fill and stroke of every element on 22 demo routes, before vs after: identical, apart from the new Settings section.
- `utils/theme.ts` (+ tests): mode → theme, written to `bustandeen_theme` for the first-paint script. `ThemeInit` keeps it current (OS change, daylight boundary, tab focus). `utils/color.ts` `withAlpha()` for token colours that used to get a hex alpha appended.
- The first-paint script in `index.html` skips the theme on pages marked `data-static` (prerender.mjs). New CSP hash in `vercel.json`; the old hash stays until the service-worker-cached pages have rolled over.
- `e2e/theme.spec.ts`. Design proposal: `docs/design/t3-1-design-tokens.html`.

## v5.86.0 - A line of intention on the analytics pages - 2026-10-02

### Added

- **One quiet line under the tabs of every worship analytics page** (FIQH-05): zikr, salat, fasting, Quran and Ramadan. "A private mirror for your own growth. Only Allah knows what each deed is worth." In Bangla: "শুধু নিজের উন্নতির জন্য একটি আয়না। প্রতিটি আমলের প্রকৃত মূল্য শুধু আল্লাহই জানেন।" It is not on Rayhanah analytics: cycle tracking is not a count of deeds.

### Changed (developers)

- `components/analytics/IntentionLine.tsx`, key `common.analyticsIntention` (en + bn). `text-white/60`, so it passes AA contrast (A11Y-01).
- `IntentionLine.test.ts`: each of the five pages renders it once, after the demo sign-in gate (demo mode shows the gate on all analytics pages, so e2e can't reach them), and Rayhanah analytics does not.

## v5.85.0 - Counting on the fingertips - 2026-10-02

### Added

- **A short note on counting dhikr on the fingertips** at the bottom of every dhikr's "Full text & reference" panel on the counter (FIQH-04), in English and Bangla. It is offered as an option, not a rule, with two narrations:
  - The Prophet ﷺ told the women Companions to count tasbīḥ on their fingertips, for the fingers will be questioned and made to speak: Sunan Abī Dāwūd 1501, graded ḥasan by al-Albānī.
  - He ﷺ counted tasbīḥ on his own hand: Sunan Abī Dāwūd 1502, graded ṣaḥīḥ by al-Albānī.
  - Both numbers and grades checked on sunnah.com on 2026-10-02; each links there.

### Changed (developers)

- `ZikrReferencePanel.tsx`; keys `zikr.fingertipNote`, `fingertipCite`, `fingertipHand`, `fingertipHandCite` (en + bn).
- `e2e/references.spec.ts`: the note renders on `/zikr` with both sunnah.com links.

## v5.84.0 - See what Naseeh sends, and a plain note when the AI is away - 2026-10-02

### Added

- **Every Naseeh card now has a "What is sent?" link** (AI-01): quick log, muhāsabah, what I noticed, make-up prayer plan, weekly plan, ask about my data, streak coaching, the fasting companion and the welcome-back note. It opens the "AI usage and privacy" panel on the Naseeh page at that feature's row.
- **Each AI card has a plain, non-AI version** for when the AI request fails or the daily limit is reached, instead of disappearing:
  - Muhāsabah: this week's own numbers (dhikr, prayers logged, streaks, fasts) with the same verified āyah or hadith.
  - Streak coaching, the fasting companion and the welcome-back note: a short fixed note.
  - Quick log: "can't read notes just now", with buttons to log salat, zikr or Quran by hand (it used to say it found nothing in the note).
  - Ask about my data: a failed typed question points to the quick questions, which never use AI.
  - What I noticed and the make-up prayer plan already fall back to computed text; they now say so.
  - Every fallback says "No AI was used" in place of the AI label.

### Changed (developers)

- `AiFlair.tsx`: `AiSendsLink`, `AiFallbackNote`, `AiFeature`; `AiDisclaimer` takes an optional `feature`. `AiPrivacyPanel` rows have `id="ai-sends-<feature>"` and the panel opens and scrolls to the row named in the URL hash.
- Card fallbacks read the mutation's own `isError` (no extra state, nothing cached, so the next visit tries the AI again). `useKazaPlan()` now sets `ai` from whether the headline shown was AI-worded.
- Rayhanah: unchanged. The fallbacks sit inside the cards, which still mount only when the rest-day gate is clear, and they use the same counts as before (`ai.unit.test.js` guard passes).
- English only, like the rest of Naseeh; `comebackNudge.fallback` also has Bangla, because that card's namespace is translated.
- Tests: `src/components/ai/aiFallbacks.test.ts` (links, privacy-panel anchors, each fallback in the error state).

## v5.83.1 - Quarterly major-upgrade checklist - 2026-10-02

### Changed (developers)

- **New issue template "Major bump day (quarterly)"** (SEC-06, `.github/ISSUE_TEMPLATE/major-bump-day.md`): lists the majors Dependabot is told to skip (firebase-admin, React + types, react-router, Vite, Tailwind + daisyUI), why each is skipped, and how to test one on a Vercel preview (function logs open for firebase-admin, the pages to click through, bundle size, version + CHANGELOG). Open it in January, April, July and October.
- `.github/dependabot.yml`: the frontend ignore rule named `react-router-dom`, but the app has imported `react-router` since v5.65.1, so Dependabot would have opened a react-router 8 major PR. It now names `react-router`.
- `.gitignore`: `.github/ISSUE_TEMPLATE/*.md` is tracked (all other `.md` files outside READMEs stay local).

## v5.83.0 - Easier-to-read buttons - 2026-10-02

### Changed

- **Sage buttons with white text are easier to read** (A11Y-01). White on the sage brand colour was 3.02:1, below the 4.5:1 that WCAG AA asks for. These buttons, tabs and badges now use the deeper sage already in the palette (#5a7a50, 4.84:1), and the sage-to-teal gradients (landing page, Quran, feedback) use the deeper shades of both (4.84:1 and 4.53:1). Hover now darkens a button instead of lightening it. Sage used as an accent or on dark text is unchanged.
- Screen readers: the back button in the top bar now says where it goes (it was icon-only on phones); the next-day arrow on the salat tracker, the two Rayhanah switches (share cycle status, pregnancy) and the birth-date field in Profile now have names; the Friday cards on Home are proper second-level headings (they skipped a level).

### Changed (developers)

- Measured with axe-core over 21 demo-mode routes, before → after: white-on-sage contrast failures 9 → 0, `heading-order` 2 → 0, `button-name` 20 → 0, `label` 3 → 0. The remaining `color-contrast` hits (126 → 117) are faint `text-white/30`-style text, left for T3.5.
- New `e2e/a11y.spec.ts`: fails if any visible element paints white text on solid sage (or a sage gradient), checks that Home headings don't skip a level, that the top-bar back button has a name, and that a sage `.btn` stays sage on hover (DaisyUI's `.btn:hover` grey otherwise wins over a plain `bg-*` class, so these buttons carry `hover:bg-brand-emerald-dim hover:brightness-90`).
- New i18n key `salatTracker.nextDay` (en + bn).

## v5.82.0 - Database size on the Ops Health page - 2026-10-02

### Added

- **Admin → System & ops health now shows how much of the free database tier is used** (DB-03): the whole cluster's total against Atlas M0's 512 MB cap, a bar, every app collection's document count, data size and index size (largest first), and the other databases on the cluster, which share the cap. At 70% the section turns red with a warning. On release day the app's database is about 4 MB, but Atlas's `sample_mflix` sample dataset takes about 136 MB, so the cluster is at about 27%.

### Changed (developers)

- `GET /api/admin/ops/storage` (Servant only): `$collStats` storage stats per collection of the app database (views and `system.*` skipped) plus `dbStats` for every other database except `admin`/`local`/`config`, summed as data + index bytes, the uncompressed figure Atlas counts toward the M0 cap (not the compressed `storageSize`). Size metadata only: it never reads documents and never writes.
- `isStorageNearCap()` and `M0_STORAGE_CAP_BYTES` in `adminOps.service.ts`; `useStorageUsage()` in `hooks/useAdminOps.ts`.
- Tests: `backend/tests/adminOpsStorage.e2e.test.js` (sizes and totals including another database, read-only, Servant only, the 70% threshold).

## v5.81.0 - Sign-in loads when it is needed - 2026-10-02

### Changed

- **Visitors who have never signed in no longer download Firebase** (about 41 KB compressed, PERF-01 follow-up). Anyone who has signed in on this device still gets it at once, and it loads as soon as someone opens sign in, sign up or an email link.
- The admin panel's own sign-in now loads only on admin pages.

### Changed (developers)

- New `src/authClient.ts`: `loadFirebase()` (one dynamic import of `firebase.ts`), `whenFirebaseLoaded()`, `loadedFirebase()`, `hasSessionHint()` and the admin auth registry. `firebase.ts` re-exports `onAuthStateChanged`, `signOut` and `sendEmailVerification` and calls `markFirebaseLoaded()` when evaluated, so a static import from a lazy page (sign in, sign up, Profile, Settings) also starts the app's auth listener.
- `bustandeen_has_session` (localStorage) is set while an account is signed in and removed on sign-out; with it, `bustandeen_idToken` or `bustandeen_user`, Firebase loads at startup. Without any of them App treats the visitor as a guest at once (the same path Firebase's first `null` took).
- App.tsx, `lib/api.ts`, Navbar and routeGuards no longer import Firebase statically; `AdminGate` is lazy, and api.ts reads the admin token through `loadedAdminAuth()`.
- Tests: `src/authClient.test.ts`; `e2e/app-lazy.spec.ts` (a guest on `/zikr` gets no Firebase but does get the animation features, a session loads it, `/login` loads it).

## v5.80.0 - Lighter animations - 2026-10-02

### Changed

- **The app downloads about 27 KB less before it can start** (PERF-01 follow-up). The animation engine now loads just after the app appears instead of before it; every animation still plays.
- The Nafl prayer tiles no longer glide into place when a neighbour's rakʿah counter opens; the counter itself still opens smoothly, and the tick and tap animations are unchanged.

### Changed (developers)

- `main.tsx` wraps the app in `<LazyMotion features={…} strict>`; `src/motionFeatures.ts` (domAnimation) is its own chunk. Components import `{ m as motion }` from framer-motion; ESLint (`no-restricted-imports`) blocks the full `motion` import, and `strict` throws if one renders.
- domAnimation has no `layout` animations (domMax, about 10 KB more); the one use (SalatNaflCard tiles) was removed.
- framer-motion no longer has a manual chunk in `vite.config.ts` (it would pull the lazy features back in).

## v5.79.0 - Faster first visits - 2026-10-02

### Changed

- **The landing page and the 13,000 prayer-time, Qibla, Ramadan, duʿā and tool pages no longer load the app** (audit PERF-01). They used to download and start the whole app (about 520 KB of compressed JavaScript, Firebase and the animation library included) just to show a page that was already complete. Now they load a 0.6 KB script; the pages that change with the date or are interactive (today's prayer times, the Hijri converter, the zakat calculator, the Names of Allah, the Ramadan calendar list) render their own template again with React only.
- **For visitors who are not signed in, the landing is now the static page**, with the same hero, features, cities, tools and FAQ, plus the "Explore as Brother / Sister" demo links. Signed-in visitors still get their Home at once.
- **A Bangla landing at `/bn`**, linked from the English one ("বাংলা") and back ("English"). A visitor who chose Bangla is taken to it from `/`.
- Google Analytics' script now loads on the first tap, key or scroll, or once the page is idle, so it no longer competes with the page itself.
- Sign-in no longer loads Google's sign-in frame on every page; it loads when someone signs in with Google.
- The Bangla strings load only when Bangla is used, so English visitors download about 77 KB less.
- Home no longer jumps when it loads: the footer stays below the screen until the page is there (layout shift 0.278).
- Visitors who are not signed in no longer download the Salat, Quran, Fasting and Prayer-times pages in the background.
- English pages no longer download the Bangla font (three weights, 214 KB): an emoji used to make the browser fetch it to check for the glyph.

### Changed (developers)

- New `src/static-entry.ts` (second Vite input; `build.manifest`), `src/seo/entry-client.tsx`, `src/seo/staticPaths.ts` (shared by the app, the static entry and the SW). `prerender.mjs` swaps the app's entry tags for the static entry, embeds `<script type="application/json" id="seo-page">` for the pages that render, and writes `/bn`. `check-csp.mjs` skips JSON data scripts and also checks `/bn`.
- App routes `/demo/:as` (the landing's demo links) and `/bn` (switches to Bangla when the app answers it, e.g. offline).
- Service worker: SEO pages and `/bn` network-first (`static-pages`), falling back to the app shell offline.
- `firebase.ts`: `initializeAuth` with `getAuth()`'s persistences and no popup resolver; `signInWithPopup`, `linkWithPopup` (Profile, link Google) and `reauthenticateWithPopup` (Settings, re-auth before deleting the account) pass `browserPopupRedirectResolver`; `src/firebasePopupResolver.test.ts` fails if a popup or redirect call leaves it out.
- Chunks by module path: `react/jsx-runtime` had landed in the `motion` chunk, so every component needed framer-motion. React Router is its own chunk.
- Fonts: fontsource's subset files have no `unicode-range`; a Vite plugin (`fontsourceUnicodeRanges`) copies it from the per-weight files for Hind Siliguri, Plus Jakarta Sans and El Messiri. Amiri and Scheherazade New are unchanged (a range there would move the spaces in Quran text to another font).
- `index.html`'s inline script also sends a signed-out Bangla visitor of `/` to `/bn` (CSP hash updated). Fixed the landing FAQ JSON-LD escaping (`'<'`).
- e2e: `static-pages.spec.ts` (no app chunks on the landing and SEO pages, the app for a signed-in visitor, the Bangla landing and language memory, an interactive SEO page); the demo helpers click links.

## v5.78.1 - A reviewed audit exception - 2026-10-02

### Changed (developers)

- CI's dependency audit runs `scripts/audit-gate.mjs` instead of `npm audit --audit-level=high`. It still fails on any high or critical advisory in production dependencies, except reviewed exceptions, each limited to one advisory and package path, with a reason and a review date after which it fails again.
- First exception: GHSA-86w9-cpqp-85rv (node-forge, every release, published 2026-10-02) via firebase-admin 12. firebase-admin uses node-forge only to parse our own service-account key, never to verify a signature, so the flaw is not reachable. The fix is firebase-admin 14, which crashed the Vercel function on 2026-09-20. Review by 2026-11-01.

## v5.78.0 - The Quran text is part of the app - 2026-10-02

### Changed

- **The Arabic Quran text now ships with the app** (audit T2.6 / PWA-02): the Tanzil Project's Uthmani text, version 1.1, used exactly as published. A surah opens even when alquran.cloud is down, and once opened it reads offline. Translations and transliteration still come from alquran.cloud; if they can't load, the Arabic still shows and the next open tries again.
- The text is Tanzil's newest release (v1.1, 2021). alquran.cloud served v1.0.2, so a few words now match the Medina Mushaf more closely, e.g. وَبِٱلْـَٔاخِرَةِ (hamza on its seat, 2:4 and elsewhere), إِبْرَٰهِـۧمَ, يَٰصَٰحِبَىِ (12:39, 12:41), نُـۨجِى (21:88), and بَعْدَ مَا as two words (2:181, 8:6, 13:37). Checked in all three Arabic fonts.
- Tanzil is credited, with a link to tanzil.net, on About, in Quran settings under the Arabic font, and in the source line under every āyah. `/privacy` now says the Arabic text is part of the app; alquran.cloud is listed for translations, transliteration and recitation.
- The reader opens a surah even if the surah list can't be loaded (offline before it was ever cached); the header then shows no ayah count.

### Changed (developers)

- `frontend/data/tanzil/quran-uthmani.xml` (Tanzil download options: pause marks, sajdah, rub el hizb, small low meem; SHA-256 pinned) → `npm run quran:text --prefix frontend` → `public/quran/uthmani/{1..114}.json`, each with Tanzil's full notice, the basmala kept separate, and the global number of its first ayah. Kept byte for byte: `.gitattributes` `-text`, `.prettierignore`.
- `loadSurahText` reads the Arabic from the bundle; translations are cached under `bustandeen_surah_extras_*_v1`. Older `bustandeen_surah_text_*_v2` entries give up their translations (no re-download) and their Arabic is dropped.
- Service worker: `/quran/uthmani/*` stale-while-revalidate (`quran-uthmani` cache), not precached.
- Tests: `src/utils/quranText.test.ts` (checksum, 114 files, 6,236 ayat against the backend's count table, every ayah and basmala byte for byte against the XML, the notice in every file, loader behaviour) and `e2e/quran-text.spec.ts` (Arabic without alquran.cloud, credit link, offline reopen through the service worker).

## v5.77.1 - Where the database lives - 2026-10-02

### Changed

- The privacy page's data-flow table now says where the database is: MongoDB Atlas, stored in Singapore (AWS), in English and Bangla (audit T2.11 follow-up).

### Changed (developers)

- Production indexes synced: `clientops` now has the unique `{uid, opId}` index and the 30-day TTL (audit T2.3). A dry run reports all indexes in sync.
- The offline fasting e2e test pins its clock to a Wednesday. On Fridays (and Saturdays) "I fasted today" rightly asks about singling the day out first, so the test failed on those days.

## v5.77.0 - Lighter Zikr counter and Profile pages - 2026-10-01

### Changed (developers)

- **ZikrCounter split** (audit T2.4, part 4): 1,847 → 862 lines. `components/zikr/`: `zikrCounterData.ts` (built-in meanings, hadith references, full texts, palette), `ZikrAutoPlayControls`, `ZikrReferencePanel`, `ZikrFocusOverlay`, `ZikrSetCountModal`, `ZikrAddCustomModal`, `ZikrGuestDialog`, `ZikrManageListSheet`.
- **Profile split**: 1,834 → 665 lines. `components/profile/`: `profileParts.tsx` (country/city data, preset avatars, helpers, types, flag, Google logo), `ProfileSummaryCard`, `ProfileAccountCard`, `ProfileEditForm`, `ProfilePhotoChoiceModal`, `ProfileAvatarPicker`, `ProfilePhotoPreviewModal`.
- Verified as pure moves: the rendered text of `/zikr` (counter, settings, focus mode, auto-play) is identical before and after, and so is `/profile` (summary, account, edit form, photo choice), apart from the app version in the footer.
- With parts 1-3, the five mega-components went from 9,520 to about 4,700 lines (audit T2.4 done).

## v5.76.0 - A lighter Fasting tracker - 2026-10-01

### Changed (developers)

- **FastingTracker split** (audit T2.4, part 3): 2,029 → 979 lines. Moved verbatim into `components/fasting/`: `fastingParts.tsx` (date helpers, `RefLink`, `ManageProgress`, status/category labels), `RamadanQadaWarning`, `FastingMonthCalendar`, `FastingWeekStrip`, `FastingProgressChips`, `FastingLearn`, `FastingTypeSheet`, `FastingSettingsSheet`, `FastingMakruhModal`, `FastingGuestDialog`.
- Verified as a pure move: the full visible text of `/fasting` (frozen clock, calendar, learn panel, manage, type sheet and logging a fast) is identical before and after.

## v5.75.0 - Every reference shows again, and a lighter Salat tracker - 2026-10-01

### Fixed

- **Citations were missing on the Ramadan page.** In the last ten nights it showed "(Quran 97:3, ). Duʿā of the night: ). Duʿā of the night: (Tirmidhī 3513)": the Bukhārī 2017 reference, the duʿā itself and the Tirmidhī link were missing, and the nafl note lost its Bukhārī 1899 reference. All of them show again, each with its sunnah.com / quran.com link, in English and Bangla.
- **The salat help ("How it works") lost its highlighted words**: "Choose (Muslim 597a) or (Muslim 596a)", "Tapping (in ▾ Details)", "Turn off in salat settings". It now reads "33·33·33 + tahlīl", "33·33·34", "Ayatul Kursi" and "Auto-count dhikr" again.
- The Zikr counter hint read "Press to count"; it says "Press Space to count" again.
- Cause: these translated sentences mapped their highlighted parts by position, and spacing in the code shifted the positions. All of them (Ramadan, salat help, ḍaʿīf explainer, zikr) now name their parts explicitly, so formatting can never break them again.

### Changed (developers)

- **SalatTracker split** (audit T2.4, part 2): 2,747 → about 1,760 lines. Moved verbatim into `components/salat/`: `salatParts.tsx` (helpers, status styles, sunnah row, missed-day chips), `FridayHourCard`, `SalatWeekStrip`, `SalatMonthCalendar`, `SalatNaflCard`, `SalatKazaDebtCard`, `SalatLegend`, `SalatGuestDialog`. Props were derived from the compiler's view of each block's free variables.
- Verified as a pure move: the full visible text of `/salat` (frozen clock, every panel opened, calendar open) is identical before and after, except the three help sentences above that were broken before.
- New e2e `references.spec.ts`: the Ramadan last-ten-nights citations render with their links, and the salat help keeps its highlighted words.

## v5.74.0 - Sadaqah in the demo, and a lighter App.tsx - 2026-10-01

### Fixed

- **The Sadaqah page crashed for anyone exploring the demo** ("Something went wrong"). The demo now answers the donation figures and payment settings with empty values (no invented numbers, no payment details), and the page no longer breaks if the figures are missing.

### Changed (developers)

- **The route table moved out of `App.tsx`** (audit T2.4, part 1): `src/routes.tsx` holds the lazy page imports and every route, `src/routeGuards.tsx` holds `RootRoute`, `Protected`, `AdminProtected`, `ServantProtected`, `VerifyEmailGate` and `RouteFallback`. Moved verbatim; `App.tsx` went from 1,063 to about 440 lines and keeps the app shell and session effects.
- **New e2e test: every route renders in demo mode** (50 routes incl. prerendered SEO routes in en/bn/ar). It found the Sadaqah crash on its first run. Playwright now uses 2 workers everywhere (more made the offline tests flaky on a laptop).

## v5.73.1 - One code style everywhere - 2026-10-01

### Notes (developers)

- **The whole repo is formatted with Prettier** (audit T2.9 / BE-03) in one formatting-only commit, listed in `.git-blame-ignore-revs` so `git blame` skips it (GitHub does this automatically; locally run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once).
- CI now runs `npm run format:check`.
- `.gitattributes` checks text files out with LF on every machine, matching Prettier's `endOfLine: lf` (no content change: the repository already stored LF). Before this, a Windows checkout made every file look unformatted.
- `frontend/index.html` is excluded from Prettier: its inline theme script is CSP-hashed, and reformatting it would break the hash.

## v5.73.0 - Who handles your data, in one place - 2026-10-01

### Added

- **The privacy page now has a "Who handles your data" section** (audit T2.11), in English and Bangla: every service that receives anything from you (Vercel, MongoDB Atlas, Firebase, Google Analytics, Groq for Naseeh, Zoho Mail, the Quran text and audio services, flagcdn, OpenStreetMap), what it is for, and exactly what it receives. It reads well on a phone (stacked rows, no sideways scrolling).

### Notes

- Rows live under `privacy.dataFlow` in both locale files; the list is `DATA_FLOW_ROWS` in `Privacy.tsx`. Add a row whenever a new service is added.
- The MongoDB Atlas region is not stated yet: it is not visible from the code and must be confirmed in the Atlas console first.
- The e2e service-worker test gets a 60 s budget (a cold install under parallel load could pass 30 s).

## v5.72.0 - Bangla numbers everywhere, and a check that Bangla is complete - 2026-10-01

### Fixed

- **Numbers inside Bangla sentences now use Bangla digits.** Sentences like "{{count}} সেকেন্ডে নিয়ে যাওয়া হচ্ছে" used to print 5 instead of ৫ wherever the number was not explicitly formatted (about 200 strings). Every number placed into a Bangla sentence is now written in Bangla digits; years and small counts are never split with a comma (১৪৪৭, not ১,৪৪৭). English is unchanged.
- **The "welcome back" nudge was in English for Bangla users.** It is now in Bangla.

### Added (developers)

- `npm run i18n:check` (`frontend/scripts/check-i18n.mjs`), run in CI: fails on a missing Bangla translation, a Bangla key with no English source, or a sentence whose `{{placeholders}}` differ from English. Admin pages and the English-only Naseeh AI namespaces are listed as deliberately English-only in the script. Today: 3,138 English keys, all translated outside those namespaces.
- `src/i18n.ts`: `alwaysFormat` plus a small formatter wrapper for Bangla digits, with tests (`src/i18n.test.ts`).

## v5.71.0 - Storage rules in the repo, previews by config - 2026-10-01

### Security

- **Firebase Storage rules are now version-controlled and tested** (audit SEC-04). `storage.rules`: a signed-in user may write only their own `profile-photos/{uid}.jpg`, a JPEG under 1 MB; signed-in users may read photos; the owner may delete; everything else is closed. Emulator tests (`firebase/storage.rules.test.mjs`, 8 cases) run in CI on every PR.
- **Deploying the rules**: `.github/workflows/storage-rules.yml` deploys `storage.rules` when it changes on main, but only once a `FIREBASE_SERVICE_ACCOUNT` secret exists. Until then it does nothing; compare with the rules in the Firebase console before the first deploy.
- **CORS preview matching moved to config** (audit SEC-05). `utils/corsOrigins.ts` reads `VERCEL_PREVIEW_BASES` and `VERCEL_PREVIEW_OWNER`. The old matcher only knew the pre-rename `ihsan-web-app-main` slug under `-isttiiak` and matched none of today's preview hosts (`bustandeenvercel-…-isttiiak-projects.vercel.app`); the defaults now accept the current slugs and keep the old one during the transition. Previews call their own API same-origin, so nothing was broken for users. 17 unit tests, including look-alike and other-account hosts.

## v5.70.0 - Our own fonts, and a Bangla one - 2026-10-01

### Changed

- **Fonts now come with the app instead of from Google** (audit T2.7). Opening Bustandeen no longer contacts Google Fonts, text keeps its look offline once a page has been seen, and the browser downloads only the scripts a page actually uses (Latin, Arabic or Bangla).
- **Bangla has its own typeface, Hind Siliguri**, instead of whatever font the phone happened to have. English keeps Plus Jakarta Sans and El Messiri; Arabic keeps Amiri and Scheherazade New.
- Privacy page (English and Bangla): fonts are part of the app, so loading them contacts no one.

### Notes

- `src/fonts.ts` imports the Fontsource subsets: Plus Jakarta Sans and El Messiri (Latin + Latin Extended, for transliterations like Ṣaḥīḥ), Amiri and Scheherazade New (Arabic only), Hind Siliguri (Bengali only), same weights as before. 20 woff2 files, 844 KB in all, none precached: the service worker caches them as pages use them (`fonts-v2`) and deletes the old Google Fonts cache.
- Removed the Google Fonts preconnects and stylesheet from `index.html` and `fonts.googleapis.com` / `fonts.gstatic.com` from the CSP (`vercel.json`). `docs/README.md` third-party table updated (and its stale Nominatim row corrected).
- New e2e check: Latin, Arabic and Bangla faces load, all from the site itself.

## v5.69.0 - A proper app install - 2026-10-01

### Changed

- **Installing Bustandeen looks and works like a real app** (audit T2.5).
  - A new home-screen icon made for Android's shaped icons: the crescent and star now sit fully inside any circle, squircle or rounded square, instead of the old icon whose rounded tile got cut off.
  - **Shortcuts**: long-press the icon for Log a prayer, Zikr counter, Prayer times and Read Quran.
  - **Screenshots on the install sheet** (phone and desktop), so Android shows the richer install screen.
  - The app no longer locks itself to portrait: tablets and desktop installs can rotate.
  - A stable app id, so an installed app stays the same app if its start page ever changes.

### Notes

- `scripts/generate-pwa-icons.mjs` (`npm run pwa:icons`) renders the maskable and shortcut icons from the favicon's mark and fails if the mark leaves the 80% safe zone.
- `scripts/capture-pwa-screenshots.mjs` (`npm run pwa:screenshots`, after a build) captures the screenshots from the production build in demo mode, with a sample Dhaka location and third-party requests blocked. They live in `public/screenshots/` and are excluded from the service-worker precache.
- New e2e check: the manifest has the new fields and every icon and screenshot it lists is served.

## v5.68.0 - Every tracker works offline - 2026-10-01

### Added

- **Fasting, Quran and Rayhanah now work offline, like the salat tracker.** A fast you log, the āyāt you read, a period start or end, a past cycle and your daily Rayhanah notes are saved on your device when there is no connection and sync by themselves when you are back online, even if you closed the app in between. You see a short "saved here, will sync" note instead of an error.
- **Nothing is ever counted twice.** Each offline change carries its own id, and the server applies it once, even if the app has to send it again after a lost response. This covers your zikr counts too: a batch of taps keeps its id until the server confirms it.

### Fixed

- **The Rayhanah page crashed in the demo for sisters** ("Something went wrong"): the demo data was missing two fields the page reads. Both are in the demo now, and the page no longer breaks if either is ever missing.
- Ending a period while offline still shows the ghusl steps and, in Ramadan, the qaḍāʾ prompt.
- **An offline change can no longer replay into another account.** Offline changes are tagged with the account that made them (demo included) and only that account syncs them; a change from someone else is discarded.
- Zikr taps waiting to sync are no longer lost or turned into a negative count when the day rolls over before they are sent.

### Notes

- Backend: `middleware/idempotency.ts` + `models/ClientOp.ts`. Requests with `X-Client-Op-Id` (zikr increments, Quran `read`/`read-ayat`, cycle `start`/`end`/`logs`) are applied once per user; a repeat gets the first answer (`Idempotent-Replayed: true`), an in-flight repeat gets 409, a 5xx clears the claim, and a claim stuck for over a minute counts as abandoned. The result is recorded before the response is sent (serverless instances can freeze right after). Cycle responses are never stored in the dedupe record. Requests without the header behave exactly as before.
- **Needs `npm run sync-indexes -- --apply`** for the new `clientops` collection (unique `{uid, opId}` and a 30-day TTL). Dry run against the live database shows only those two creates. Until then, sequential repeats are still deduplicated; the unique index adds the guarantee under concurrency and the TTL the cleanup.
- Frontend: `utils/syncOutbox.ts` (fasting, Quran, Rayhanah) next to the existing `salatOutbox.ts`; writes that carry the full state coalesce per day (`replace`), Rayhanah day notes merge (`merge`). Zikr keeps its own store but now sends a persisted `inflight` batch with a fixed op id. Both outboxes are cleared on sign-out.
- Tests: 41 new unit tests (outbox rules, ownership, zikr batches), 11 backend tests for the dedupe, and Playwright offline tests for fasting, Quran and Rayhanah (salat was added in v5.67.0).

## v5.67.0 - A prayer logged offline is never lost - 2026-10-01

### Fixed

- **A prayer marked while your phone was fully offline could be lost.** The salat tracker has an offline queue that replays your taps when the connection returns, but a tap made while the device reported no connection at all was only held in memory and never reached that queue, so closing the app before reconnecting dropped it. Prayer and nafl taps now always go through the queue when offline and sync on reconnect, even after the app was closed. (Found by the new smoke tests below.)

### Changed

- **The demo behaves like the real app when you go offline**: taps are queued and synced when the connection returns, instead of pretending to save.

### Added (developers)

- **Playwright smoke tests** (audit T2.2), against the production build in demo mode, so they never touch a backend, Firebase or the live database: a prerendered city page renders (HTML and app), the service worker installs and opens an app route offline, zikr taps count and survive leaving the page, and a prayer logged offline is queued and then synced on reconnect. Third-party requests are blocked during the run.
- CI builds with placeholder Firebase values, installs Chromium and runs `npm run test:e2e` on every PR; traces are uploaded when a test fails. Locally the installed Chrome is used (`npm run build`, then `npm run test:e2e`).
- `frontend/tsconfig.e2e.json`; `npm run typecheck` now also checks the e2e specs.

## v5.66.0 - Tests for every fiqh rule - 2026-10-01

### Fixed

- **The Hijri year in Bangla showed a thousands separator** ("১৪ শাওয়াল ১,৪৪৭ হিজরি"). It now reads "১৪ শাওয়াল ১৪৪৭ হিজরি" everywhere the app shows the Hijri date (the top bar, Prayer Times, Salat and Fasting trackers, Settings).

### Added (developers)

- **Table-driven tests for the fiqh rule files** (audit T2.1), 285 frontend tests in all:
  - `trackingDay.test.ts`: the Fajr / midnight / Maghrib day boundary, one minute either side of Fajr and Maghrib in Dhaka, month/year/leap-day rollover, the civil-midnight fallback without a location.
  - `islamicCalendar.test.ts`: Umm al-Qura conversions against the published 1447-1448 AH dates, the ±1 moon-sighting offset, Maghrib-aware "today" (the evening of 30 Ramaḍān is already Eid; Thursday after Maghrib is Jumuʿah), every special day, Laylat al-Qadr on odd nights only, Bangla digits.
  - `fastingRules.test.ts`: the ḥarām days (both Eids, Tashrīq 11-13), Ramaḍān deferral, every recommended day and its order, the day-of-doubt and Friday/Saturday cautions, the moon-sighting offset moving a ruling, and every reference linking to quran.com or sunnah.com.
  - `musafir.test.ts` + `musafir.hooks.test.ts`: qaṣr and jamʿ, which prayers on the first and last day are travel prayers, travel kaza rakʿahs for both views, residency thresholds per school, distances, the journey history, and the travel hint (never asks for location permission).
  - `salatPrefs.toggles.test.ts`: both tasbīḥ forms reach exactly 100, a reversal subtracts exactly what was credited, every setting survives blocked storage.
- **Coverage in CI.** `npm run test:coverage` (Vitest + v8) fails the build if `musafir.ts`, `fastingRules.ts`, `trackingDay.ts`, `islamicCalendar.ts` or `salatPrefs.ts` drops below 90% line coverage (all are now 94-100%), and writes the coverage table to the CI run summary.

### Notes

- Vitest now pins `TZ=Asia/Dhaka` so the suites reason in one wall clock on every machine.
- `src/test/memoryStorage.ts` is the shared in-memory `localStorage` for unit tests.

## v5.65.1 - React Router 7 and a uuid patch - 2026-10-01

### Security

- **React Router 6 → 7** (`react-router-dom@6` replaced by `react-router@7.18.4`). Clears both moderate advisories on v6: the backslash open redirect in `<Link>`/`useNavigate` (GHSA-wrjc-x8rr-h8h6) and the SSR hydration constructor injection (GHSA-337j-9hxr-rhxg). `npm audit --omit=dev` is now clean in the frontend.
- **Backend `uuid` pinned to 11.1.1** through an npm `overrides` entry (GHSA-w5hq-g745-h8pq, missing bounds check in v3/v5/v6 when a buffer is passed). `uuid` only arrives through `firebase-admin@12` (Firestore/Storage/gaxios), which call nothing but `v4()`, so the bug was never reachable; the override keeps `firebase-admin` on 12 as intended and makes `npm audit --omit=dev` clean in the backend too.
- `safeRedirect` (post-sign-in redirect guard) now also refuses control characters: browsers strip tabs and newlines from URLs, so `/\t/evil.com` would otherwise collapse into `//evil.com`.

### Notes

- Every `react-router-dom` import now comes from `react-router`; `BrowserRouter` lost its `v7_relativeSplatPath` future flag (it is the default in v7). No route or behaviour changes.
- `safeRedirect` moved from `App.tsx` to `utils/safeRedirect.ts` (still used only by `App.tsx`) so it has unit tests (`safeRedirect.test.ts`).

## v5.65.0 - A home page search engines can read - 2026-10-01

### Added

- **The home page now has real content before any JavaScript runs.** Until now `bustandeen.com/` sent an empty page to search engines and link previews, and first-time visitors on a slow connection stared at a blank screen for seconds. The landing page (hero, features, Rayhanah, verified references, the Fajr day) is now built into the HTML, then the interactive page takes over. Signed-in visitors never see it: they go straight to their Home as before.
- **Prayer times in your city, free tools, and common questions** on the landing page: links to 21 of the most-searched city prayer-time pages (Dhaka, Chittagong, Sylhet, Karachi, London, New York, Makkah and more), the duʿās, morning/evening adhkār, Ramadan calendars, Zakat calculator, the 99 Names, Hijri converter and Qibla compass, and six short answers (free? prayer-time method? authentic references? privacy? offline? Bangla?). In English and Bangla, and marked up as FAQ for search engines.

### Fixed

- **The Bangla and Arabic pages were missing from every sitemap.** The sitemaps listed only the English version of each prayer-time, Qibla, Ramadan, duʿā, adhkār and tool page (4,367 of 13,071 pages). Every language is now listed, each with its hreflang alternates.
- Sitemap `lastmod` dates now appear only where the content really changes with each build (today's prayer times, the Ramadan calendars), so search engines keep trusting them.

### Notes

- `dist/index.html` is now the prerendered landing (`seo/templates/LandingPage.tsx`, written by `scripts/prerender.mjs`); every other app route is served `dist/app-shell.html`, an untouched copy of the shell emitted by a small Vite plugin (`appShellCopy`). `/vercel.json`'s catch-all rewrite and the service worker's offline navigation fallback both point at `app-shell.html`.
- The cities/tools/FAQ block is one component, `components/LandingSeoSections.tsx`, used by both the static and the React landing (Google indexes the page after JavaScript runs, so it must be in both). The build fails if it links a city page that does not exist.
- The one-line theme script in `index.html` now also adds `has-session` for signed-in visitors (CSP hash updated; `check-csp.mjs` verifies it).
- Depends on v5.63.0 for the FAQ answer about country-aware prayer times.

## v5.64.0 - Your location really stays on your device - 2026-10-01

### Changed

- **Place names are now found on your device by default.** Turning a GPS fix into "Dhaka, Bangladesh" and finding a city you type used to send your exact coordinates (or the search text) to OpenStreetMap, while the app said your location "never leaves your browser". Now a city list inside the app (about 1,450 cities, loaded only when you set a location) does it, and nothing leaves the device. In the Dhaka area it says "Dhaka", not a neighbourhood; up to 200 km from any listed city it says "Near …"; further than that it shows the coordinates.
- **OpenStreetMap is still there, as your choice.** The location picker has a new "Finding place names" switch: **On this device** (private, about 1,450 cities) or **OpenStreetMap** (any town or village). OpenStreetMap only ever receives your location rounded to about 1 km, and the picker says so. The choice syncs across your devices.
- The location wording now matches what happens: "your location is never sent to Bustandeen" (Home, Prayer time settings, Salat settings), and the privacy page explains both ways of finding place names. English and Bangla.

### Notes

- `utils/geocode.ts`: `reverseGeocodeCity` / `searchPlaces` follow the choice (`bustandeen_place_lookup`: `device` | `osm`, synced). New `src/data/placeIndex.generated.json` (46 KB, 21 KB gzipped), built from the SEO city list by `scripts/build-place-index.mjs` (now part of `npm run data:cities`).
- 6 new unit tests: the Dhaka metro is named "Dhaka" (not Paltan or Azimpur); "Near …" and the 200 km cut-off; search ignores accents, commas and case; **device mode makes no network request**; OpenStreetMap mode sends only `lat=23.78&lon=90.42`-style rounded coordinates.

## v5.63.0 - Prayer times that match your local mosque - 2026-10-01

### Added

- **Country-aware prayer-time defaults.** If you have not chosen a calculation method or ʿAṣr school, the app now starts from what most mosques in your country use, judged from your device's time zone (nothing is sent anywhere). Bangladesh, Pakistan, India and Afghanistan: University of Islamic Sciences, Karachi, with Ḥanafī ʿAṣr. Saudi Arabia: Umm al-Qura. The UAE, Kuwait and Qatar: their national methods. Egypt and much of the Levant: Egyptian. Turkey: Diyanet. Malaysia, Singapore, Indonesia, Brunei: 20°/18°. US and Canada: ISNA. Most of Western Europe: Muslim World League. Central Asia: Ḥanafī ʿAṣr. Anywhere else keeps the previous worldwide default. Every method and both ʿAṣr schools are still one tap away.
- **Nobody's timetable moved on its own.** If you were already using prayer times and never picked a method or school, your current settings were kept exactly. If your country usually does it differently, the Prayer Times page shows a one-time card ("Times used in Bangladesh") with **Use the usual times** and **Keep mine**. A method or school you chose yourself is never changed and never second-guessed.
- **"Usual in Bangladesh"** (or your country) now marks the matching method and ʿAṣr school in Prayer time settings.
- **City prayer-time pages show both ʿAṣr times**, standard and Ḥanafī, with the one local mosques follow marked "usual here". Each page uses its country's method and names it ("Calculated with the University of Islamic Sciences, Karachi method, the convention most mosques in Bangladesh follow"). The same method now drives the sehri and iftar times on the Ramadan calendar pages.
- Prayer names on the Bangla and Arabic city pages are now in Bangla and Arabic (they were printed in English).

### Fixed

- Changing the method or ʿAṣr school in Prayer time settings now updates the timetable as soon as the drawer closes, instead of on the next day or a reload.
- The Prayer time settings drawer always shows the current choice (it could show an older one after a change made elsewhere, such as a cross-device sync).

### Notes

- The table lives in `frontend/src/utils/countryDefaults.ts` (pure data, also used at build time by the static pages). Country from time zone: `deviceCountry()`.
- `migratePrayerDefaultsOnce()` (from `main.tsx`, before the first render) writes the old defaults as explicit choices for anyone with a saved location and no choice yet, once per device.
- **Frontend unit tests (Vitest) are new:** `npm test` in `frontend/`, also run in CI. 16 tests: snapshot timetables for Dhaka, Karachi, London, Riyadh and New York, the country conventions, Ḥanafī ʿAṣr always later than standard, and the migration rules above.

## v5.62.2 - Rate limits that actually hold on serverless - 2026-10-01

### Fixed

- **Daily AI limits and form limits are now real.** On Vercel every warm server instance kept its own counters, and a cold start reset them, so "20 Naseeh requests a day" really meant 20 per instance. The limits that protect money or public forms now share one count across all instances: Naseeh/AI (per IP, per user and data chat), sadaqah submissions and receipt checks, feedback, friend-connect, backup import, data export and the admin session check. The high-volume general and zikr flood guards stay in memory, where an approximate per-instance cap is enough.

### Notes

- New `RateLimitCounter` collection, used by `middleware/mongoRateLimitStore.ts` (an `express-rate-limit` `Store`). Each client's window starts at its first hit, as before; the count is one atomic update, so simultaneous hits on two instances are both counted.
- Only a keyed hash of the IP or user id is stored, and a TTL index deletes each counter when its window ends (24 hours at most). The privacy page says so.
- The API's CSP no longer merges helmet's defaults (`useDefaults: false`), so it is exactly `default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`.
- If MongoDB is unreachable, a limiter falls back to an in-memory count for that instance (logged as `rate-limit-store`) instead of blocking everyone or waiting on Mongoose's 10-second buffer.
- **Local dev no longer builds indexes.** `autoIndex` is now on only in the test suite (or with `MONGO_AUTO_INDEX=1` for a local database). `backend/.env` points at the live Atlas database, so a dev server with `autoIndex` on changes production indexes. That happened on 2026-10-01: a local dev server built the new retention and counter indexes in production, which applied the 30/90-day retention immediately (both log collections are now empty).
- Indexes for this release already exist in production (see above). `npm run sync-indexes` in `backend/` still lists three old indexes to drop (`createdAt_-1` on the two log collections, the unused `userId_1` on `salatlogs`); `-- --apply` removes them. Nothing else is pending.

## v5.62.1 - Dependency security patch - 2026-10-01

### Security

- **Backend:** `@grpc/grpc-js` 1.14.4 → 1.14.5 (high: certificate check in `getAuthContext`, error messages leaking to clients; reached through `firebase-admin`) and `ip-address` 10.7.0 → 10.7.2 (moderate; through `express-rate-limit` and `imapflow`). Lockfile only.
- **Frontend:** `@grpc/grpc-js` pinned to `^1.14.5` with an npm `overrides` entry. It is Node-only code inside Firestore, which the app does not use and the browser bundle never includes, but it failed the CI audit. `npm audit fix --force` would have downgraded Firebase 12 to 9, so it was not used.

### Notes

- New advisories published on 2026-09-30 made the CI audit step fail on every branch, including Dependabot's. Both workspaces now pass `npm audit --omit=dev --audit-level=high`.
- Still open, moderate only (CI fails on high): `react-router` 6.x advisories (an open redirect through a backslash in `<Link>`/`useNavigate`, already blocked for the one place that navigates to a stored path: `safeRedirect` in `App.tsx` rejects `//` and `/\` targets; and an SSR-only issue that does not apply here). The fix is React Router 7, a major upgrade, tracked as its own task. `uuid` < 11.1.1 (moderate) in the backend needs a breaking upgrade too.

## v5.62.0 - Privacy and security hardening (audit, phase 1) - 2026-10-01

### Added

- **Play the zikr on every tap.** A new switch under Zikr settings → Zikr audio. When it is on, each count plays the dhikr's recitation. Tapping again while it is still playing lets it finish instead of cutting it off. Off by default; the play button and auto-play work as before. Synced across devices like your other zikr settings.
- **Security headers for the whole site:** HSTS (with subdomains), `nosniff`, `X-Frame-Options: DENY`, a strict referrer policy, a permissions policy (location only for this site; camera, microphone and payments off) and a Content-Security-Policy. The CSP starts in **report-only** mode: it blocks nothing yet, and the browser reports anything it would block to the new `/api/csp-report`. It will be switched on after a clean week.

### Changed

- **Google Analytics now sees much less.** Private areas (Rayhanah, Friends, Settings, Profile, Musafir, Naseeh, the sadaqah forms, invite links, sign-in links and admin) are never reported, and GA's automatic events on those pages carry only "/private". Query strings are always dropped (sign-in links carry one-time codes), surah numbers are collapsed (`/quran/read/:surah`), and the page title sent is the cleaned path, so a previous page's title can never leak. The privacy page now says this.
- **Old logs are deleted automatically.** IP addresses from rate-limit blocks are kept for 30 days, failed-email records for 90 days. The privacy page lists both.
- **"Leaderboard" is now "private circle"** everywhere you read it (Home, Friends, invite page, privacy page, Rayhanah note, site description), in English and Bangla. Noor and how it works are unchanged.
- **"Nourish Your Deen"** is the tagline everywhere, including the Home screen-reader title and the README.

### Fixed

- Signed-out visitors on the zikr counter no longer trigger three failed requests in the background, and demo mode no longer logs an error for the same check.
- Several zikr audio labels (Zikr audio, Play pronunciation, Auto-play) now have Bangla text instead of falling back to English.

### Notes

- **Production errors are now logged** (they used to vanish): one JSON line per server error in the Vercel logs with the route pattern (never the real URL), a keyed hash instead of the user ID, the error and a short stack. Request bodies and query strings are never logged.
- **Indexes are no longer built on cold starts in production** (`autoIndex` is off there). New `npm run sync-indexes` (dry run) and `npm run sync-indexes -- --apply` in `backend/`. **Run it once after this deploy**: it creates the two retention indexes and drops two old `createdAt_-1` indexes plus an unused `userId_1` index on `salatlogs` (the `userId + date` index already covers it). Creating the TTL indexes deletes rate-limit records older than 30 days and email-failure records older than 90.
- The API's own CSP is now `default-src 'none'` (it only serves JSON), and `api.groq.com` is gone from it: the browser never talks to Groq.
- The theme snippet in `index.html` is now on one line so its CSP hash is identical on Windows and Linux; `scripts/check-csp.mjs` runs at the end of the build and fails it if the hash and the snippet drift apart.
- GA is loaded from `src/utils/analytics.ts` instead of an inline script.
- `/login` and `/signup` are no longer in `sitemap-pages.xml`.

## v5.61.0 - Musafir: travel history, clearer joining for Ḥanafī users, small-screen fixes - 2026-09-25

### Added

- **Travel history** at the end of the Musafir page: the current journey (marked "ongoing") and every past one as a timeline, with where you went, the dates and the prayer you set out after / came back after, the number of days, and totals ("3 journeys · 8 days on the road"). A past journey can be removed (with a confirmation); its days then stop counting as travel days, so its missed prayers leave Travel kaza. Your prayer logs are not changed.

### Fixed

- **The joining button seemed to be missing.** Musafir mode takes its fiqh view from your ʿAṣr setting, and in the Ḥanafī view real joining is not allowed, so nothing was shown. Now, during Ẓuhr or Maghrib time on a travel day, Ḥanafī users see why, the Ḥanafī way (pray Ẓuhr near the end of its time and ʿAṣr as soon as it begins), and a one-tap **Follow the majority view** that brings up the "Ẓuhr + ʿAṣr" button for this journey.
- **Small phones.** On the salat tracker the "Travelling: Ẓuhr instead of Jumuʿah" note is now a full-width line under the prayer instead of wrapping to five lines in the narrow name column beside the buttons. On the Musafir page the five prayer tiles fit at 320px without cutting off names like "Maghrib".

## v5.60.0 - Travel kaza: making up prayers missed on a journey - 2026-09-25

### Added

- **Travel kaza card on the salat tracker.** Missed prayers that fell on a journey are listed day by day (newest first) with how many rakʿahs to pray and a **✓ Made up** button that pays back that exact day. They are the same prayers the Kaza Debt counter already holds; nothing is counted twice. The card only appears when you have owed prayers from a journey.
- **How many rakʿahs.** While you are still travelling, a missed Ẓuhr, ʿAṣr or ʿIshāʾ is made up as 2 (scholars agree). Once home, choose your school: **2** (as missed: Ḥanafī, Mālikī, the old Shāfiʿī view) or **4** (in full: the later Shāfiʿī and the Ḥanbalī view). Fajr and Maghrib never change. Prayers missed at home stay in full even when made up on a journey.
- **The evidence, stated honestly.** No hadith names this exact case, and the card says so. It shows the rule every school builds on: pray a missed prayer when you remember it (Ṣaḥīḥ al-Bukhārī 597, Ṣaḥīḥ Muslim 684a, Quran 20:14), made up as it was owed (on a journey, Fajr missed in sleep was prayed "just as he did every day", Ṣaḥīḥ Muslim 681). The same ruling is a new card on the Musafir page.
- **Journeys remember when they ended.** Ending a journey now records the last prayer prayed as a traveller, so prayers after you got home that day are not treated as travel prayers. Older journeys count their whole return day.

### Notes

- New route `GET /api/salat/debt/units` lists the itemized, still-owed missed prayers inside the current counting period, never more per prayer than the counter owes (a counter lowered by hand leaves older units behind; payback is oldest first, so the newest are the ones still due).
- `PATCH /api/salat/debt/adjust` accepts an optional `missedDate` to pay back that exact day; the event is still dated with `date` (the day it was made up).
- Whether a missed prayer was a travel prayer is worked out on the device from the current and past journeys (synced preferences), so a journey whose start is set after the fact is picked up too. The at-home rule is a new synced preference, `bustandeen_musafir_kaza_rule`.
- Demo mode now has a small itemized kaza debt.

## v5.59.0 - Musafir mode: set when the journey began; travel hint on Home - 2026-09-25

### Added

- **Set when your journey began, even after the fact.** A sudden trip is often logged later, so the journey form now asks **when you set out** (up to 60 days back) and **the last prayer you prayed at home that day** (none, Fajr, Ẓuhr, ʿAṣr or Maghrib). Travel rulings apply from the prayer after it: on the start day only the later prayers are shortened, joined or labelled for travel; every later day is fully a travel day. The hero shows "since 24 Sep, after Ẓuhr" with a **change** link.
- **A good first guess.** Starting a journey (from the form, Settings or Home) pre-selects the prayer before the one whose time is running now, using your saved prayer-times location, so the prayer you are about to pray on the road counts as a travel prayer.
- **Travel hint on Home.** If the browser already has location permission (the app never asks for it for this), and you are at least the qaṣr distance (80 km, 77 km for Ḥanafī) from your saved prayer-times location, Home shows "Travelling? You are about 214 km from Dhaka" with **Turn on** and **Not now** (hidden for the rest of the day). Your position is only used on the device for this distance and is never stored or sent.
- **Musafir mode in the Prayer Times settings drawer**, alongside the main Settings section.

### Changed

- The permanent "Travelling?" card on Home is gone; Home shows the travel hint above only when it applies, and the "Musafir · day N" strip while a journey is on. On the start day the strip names only the prayers that are shortened ("Today ʿAṣr, ʿIshāʾ: 2 rakʿahs").
- Joining (jamʿ) is offered only when both prayers of the pair are travel prayers.

## v5.58.1 - Turn Musafir mode on from Home or Settings - 2026-09-25

### Changed

- **Home:** while Musafir mode is off, a small "Travelling?" card with a **Turn on** button starts it in one tap (using the madhab from your ʿAṣr setting). Once it is on, the "Musafir · day N" strip takes its place.
- **Settings:** a new **Musafir mode** section right below Language, with an on/off switch that shows the day of your journey, and a link to the journey details, duʿās and rulings.
- The Musafir entry was removed from Salat settings; the 🧳 button on the salat tracker stays.

### Fixed

- **Make-up prayer counts could come out short when several updates landed at once.** The owed counter was read, changed in memory and written back, so two overlapping updates (for example two tabs, or the automatic day sweep running twice) could each overwrite the other and lose a prayer. It now changes the count in a single atomic database step, still never going below zero. This was caught by an existing test that failed only now and then.

## v5.58.0 - Musafir mode: pray, fast and make du'a the traveller's way - 2026-09-25

### Added

- **Musafir mode (`/musafir`).** Start a journey (destination, how long you will stay, and the fiqh view you follow) and the app adapts to it on every device you use. The page shows the day of your safar, your five prayers with their travel rak'ahs (Ẓuhr, ʿAṣr and ʿIshāʾ become 2; Fajr and Maghrib never change), which prayers may be joined, and an "I'm home" button that ends the trip with the returning sunnah.
- **The traveller's concessions, each with its evidence:** qaṣr (Quran 4:101, Bukhārī 350, Muslim 686a and 689a), when it starts and ends (Bukhārī 1089), how long a stay keeps you a traveller (Bukhārī 1080 and 1081, Abū Dāwūd 1235), jamʿ (Bukhārī 1111, Tirmidhī 553, Muslim 706a), lighter sunnah but Fajr's two and Witr kept (Muslim 689a and 681, Bukhārī 1000), fard in a vehicle (Bukhārī 1099), praying behind a local imam (Muslim 688), Friday on the road (Muslim 1218a), fasting (Quran 2:185, Bukhārī 1943 and 1946), wiping over socks for 3 days (Muslim 276a) and tayammum (Quran 5:6).
- **Both madhab positions, side by side.** Distance, how many days of staying make you a resident (4 for the majority, 15 for the Ḥanafī school) and whether joining is allowed. If your planned stay reaches your school's limit, the app tells you to shorten on the road and pray in full once you arrive. The default school follows your ʿAṣr setting.
- **Du'as of the journey, as a daily checklist:** leaving home (Abū Dāwūd 5095), farewell (Abū Dāwūd 2600), the riding du'a and the return words (Muslim 1342), going up and down (Bukhārī 2993) and arriving at a place (Muslim 2708), each with Arabic, transliteration and meaning.
- **Motivation cards:** your usual deeds are still written for you while travelling (Bukhārī 2996), and the traveller's du'a is answered (Tirmidhī 1905).
- **Salat tracker, on travel days:** a Musafir strip at the top; a rak'ah badge on every prayer ("2 rakʿah · qaṣr"); prayers are saved as qaṣr, with a switch to "4, behind a local imam"; Friday's prayer is Ẓuhr, not Jumu'ah, with a switch for when you did attend Jumu'ah; one-tap joining (majority view): during Ẓuhr or Maghrib time a "Ẓuhr + ʿAṣr" / "Maghrib + ʿIshāʾ" button logs both prayers together (jamʿ taqdīm, Tirmidhī 553: "he brought ʿAṣr forward to Ẓuhr and prayed them together"), and during ʿAṣr or ʿIshāʾ time the same button appears while the earlier prayer is still unprayed (jamʿ taʾkhīr, Bukhārī 1111); a "Joined with…" tag to mark a pair joined afterwards; and a short note in place of the regular sunnah guidance (Fajr's sunnah guidance stays). A 🧳 button next to the settings cog opens Musafir mode.
- **Home and Fasting:** a Musafir strip while a journey is on; on the Fasting page it reminds you that you may break the fast and make it up later.
- Musafir mode entry in Salat settings. English and Bengali throughout.

### Fixed

- Tapping "Where", "Tasbeeh" or "Ayatul Kursi" on a logged prayer no longer erases that prayer's time window (it was used by the "prayed early / mid / late" analytics).

### Notes

- `SalatLog` prayer entries gain optional `qasr` (boolean) and `jam` (`taqdim` | `takhir`). `PATCH /api/salat/prayer` accepts both; if a field is left out, the stored value is kept, `jam: null` clears it, and both are cleared when a prayer goes back to pending or missed. `qasr` is ignored for Fajr and Maghrib. A Friday Dhuhr with `qasr: true` is an ordinary Ẓuhr, so the location you pick is kept instead of being forced to "mosque".
- The journey (`bustandeen_musafir`) and past journeys (`bustandeen_musafir_history`) are synced preferences. The du'a checklist stays on the device.

## v5.57.0 - Your settings now follow you across devices - 2026-09-22

### Fixed

- **Settings changed on one device no longer revert on another.** Most preferences were saved only in the browser they were set in, so a new device showed the defaults. Quran settings synced only when their drawer was opened. Now these follow your account: sounds, vibration, volume, tasbih mode and target, hidden dhikr, Noor display, discreet mode, height/weight units, BMI hiding, motion and contrast, share-card design, language, the prayer calculation method and Asr madhab, salat guide toggles and after-prayer tasbih style, and every Quran reading choice (font, sizes, transliteration, reciter, translations, tafsir).
- **Newest change wins, per setting.** Each setting is stamped when you change it; on sign-in and when you return to the tab, the app keeps the newer side of each one and sends the rest up. Settings you had before this update are kept and uploaded, not reset. Quran choices already saved on your account are picked up automatically.
- **Account isolation.** Signing in with a different account on the same device clears the previous account's synced settings first.

### Notes

- New routes: `GET /api/user/prefs` and `PUT /api/user/prefs` (whitelisted keys only, at most 64 per request, timestamps clamped to 5 minutes ahead). Prefs are never included in `/api/user/me`.
- Device-specific choices stay per device on purpose: saved location, reader zoom and split, caches.
- To sync a new setting, add its key to both `SYNCED_KEYS` (frontend `utils/prefsSync.ts`) and `SYNCED_PREF_KEYS` (backend `userPrefs.service.ts`).

## v5.56.0 - Weekly plan on the Naseeh page; deleted cycles now restore their days - 2026-09-21

### Added

- **"Your plan for this week".** One or two small targets, sized to what you actually did over the last four weeks (not a fixed goal): the dhikr amount for a typical day of yours, the Quran ayat for a typical reading day, and the one prayer you logged least. Each shows why it was chosen, and you can adjust the amount and the number of days with + and - before pressing **Accept**. Accepting sets your daily dhikr and Quran goals to those amounts and starts a progress bar for the week. If you are already steady everywhere, it says so instead of inventing work, and with too little history it waits.
- **No AI is used for the plan.** It is worked out on our server from your own logs, and the privacy panel lists it as "Nothing sent".
- **Rest days pause it.** Rest days are left out of the four-week baseline (they do not shrink your amounts), they lower how many days a target can be met on, and while today is a rest day the plan is paused: nothing is shown, nothing can be accepted, and nothing is lost. It comes back when the rest days end.

### Fixed

- **A cycle that is deleted or shortened later now counts its days after all.** The day sweep skips rest days, so removing or shortening a cycle used to leave those days uncounted for good. The app now remembers which days were skipped or released as rest days and, if they stop being rest days, counts them once (only prayers you had not logged; safe with several requests at once). Accounts that existed before this get a one-time catch-up from the cycles they have now.
- **The last day of a cycle is a rest day on your device too.** The on-device check that keeps Naseeh's AI cards quiet only looked for an open cycle, so on the day a cycle ended the AI cards still ran, while the server already treated that day as a rest day. Both now use the same rule.

### Notes

- New routes: `GET /api/naseeh/plan` and `POST /api/naseeh/plan/accept`. Both return 403 while Naseeh is off. Tests guard that the plan makes no AI request and that the plan card only mounts when the rest-day check is clear.

## v5.55.0 - Rest days no longer add make-up prayers; Naseeh goes quiet on rest days - 2026-09-21

### Fixed

- **Rest days (Rayhanah) never create make-up prayers.** Salat is excused on those days, but the automatic day sweep used to add every unlogged prayer to your owed make-up count anyway. It now skips rest days, and the salat analytics (missed, totals, percentage, per-prayer and weekday counts) leave them out. A rest day also no longer breaks or extends a streak.
- **Make-up prayers already added for rest days are released.** This runs automatically and safely (once per prayer, even with several requests at once, and it also handles a cycle you add later). It only removes still-owed, dated entries on rest days. Paid ones and your manual +/- adjustments are never touched, and entries dated before a manual reset do not lower the counter.
- The test output no longer prints a fake `AUTHENTICATIONFAILED` error. That was one mailbox test deliberately failing a fetch; it is now captured and checked.
- Chat answers no longer say "since you started tracking" when fewer days were counted; they say how many days were used.
- The privacy panel now shows the updated wording (the English text file was overriding it).

### Added

- **Rayhanah-aware tone.** While a cycle is active, the Naseeh page shows one gentle, fixed card ("Take it gently: these are rest days, nothing here is a slip, your streaks and goals are paused, not lost") instead of the streak, fasting, patterns, make-up plan and weekly cards, and the welcome-back note on Home stays quiet. It is decided on your device, makes no AI request at all, and fails closed: if the cycle status is loading or cannot be read, no AI card runs. Tests guard this.

### Notes

- For anyone with recorded cycles, the make-up count will drop the first time salat analytics loads, by the number of prayers that fell on rest days.

## v5.54.2 - Prompt sanitizer closes three evasion routes - 2026-09-21

### Fixed

- **No round limit.** The cleaner used to stop after 5 passes, so deeply nested markers could survive. It now cuts until none are left (each cut shortens the text, so it always ends).
- **Invisible characters.** Zero-width spaces and joiners, bidi controls, soft hyphens and similar can no longer split a marker such as `system:`.
- **Look-alike letters.** Full-width forms are folded to plain letters, and Cyrillic/Greek look-alikes (for example a Cyrillic "е" in `system:`) are matched as their Latin twins. Only the marker is removed; genuine Cyrillic or Greek text is left as written.
- Six new tests cover each case, plus a check that ordinary text passes through unchanged.

### Notes

- This is still a blocklist. The real protection stays the model having no tools or data access, and its output being checked (numbers must match, chat can only pick a fixed lookup, rulings and citations are filtered).

## v5.54.1 - Backend lint at zero warnings, sturdier prompt sanitizer - 2026-09-21

### Fixed

- **Backend lint went from 99 warnings to 0** (frontend was already clean). Real fixes, no blanket silencing:
  - Lookups keyed by data (dates, email sender, tafsir edition, HTML escapes, hifz result, backup fields) now use `Map`s or explicit allow-lists instead of plain-object indexing. A prayer-log reason check now uses `Object.hasOwn`, so odd keys like `constructor` cannot pass.
  - Startup and script messages follow the project's logging rule (`console.warn`, or plain stdout for the one-off script).
  - The CORS check for Vercel preview URLs is now a small explicit function instead of a long regex.
  - The two long safety regexes are split into simple ones, and a secret-named comparison was renamed.
  - The one remaining rule (object-injection) is switched off only for six services whose keys are closed TypeScript unions (the five prayers, weekdays 0-6), with the reason written in `eslint.config.js`. It stays on everywhere else.
- **Prompt sanitizer is stricter.** It now repeats until nothing changes, so a marker split by another marker (for example `syst` + backticks + `em:`) can no longer be rebuilt after cleaning. A new test covers it.

## v5.54.0 - Rayhanah data never reaches AI, English-only Naseeh, one weekly card, lint clean - 2026-09-21

### Changed

- **No cycle data goes to any AI, ever.** The cycle "for you today" cards (mood comfort and cycle-day guidance) no longer call an AI. They now show fixed, hand-written lines picked on your device, so moods, symptoms, phase and day numbers are never sent anywhere. The `/api/ai/comfort` and `/api/ai/cycle-guidance` routes and their code are deleted. A test now fails if the AI service ever imports cycle data, exposes a cycle function, or those routes return. The privacy panel says "Cycle tracker: nothing is sent".
- **One weekly card instead of two.** "Naseeh · your week" is removed; "Muhāsabah · this week" (with its verified reference) is the one that stays. Its old monthly-pattern part is covered by "What I noticed". The weekly-summary and activity-insight AI routes are removed with it.
- **The AI companion is English only.** No Bengali AI replies, fallbacks or screen text, and the language header is gone. This saves free Groq limit and upkeep. The cycle cards above are not AI and stay in English and Bengali.
- **Naseeh is hidden in demo mode:** the page (redirects home), the menu link and the floating quick-log button.

### Fixed

- **Lint is clean.** Lint no longer scans the generated `dist-ssr` build output (2 false errors). All seven hook-dependency warnings are fixed properly: Ayah share card fit loop, fasting vows list, Ramadan tracker, and the Quran reader's resume/read callbacks (which now use stable `mutate` functions so listing them cannot cause repeated flushes).

## v5.53.0 - Naseeh page: what I noticed, make-up prayer plan, ask about my data, privacy panel - 2026-09-21

### Added

- **"What I noticed" card.** Patterns worked out from your own logs with no AI: the time of day you do most dhikr and Quran, a weekday that runs quieter for prayer, your steadiest and most-slipping prayer, the Isha-before-11pm link to Fajr, and the reason you most often pick when a prayer slips. It only shows a pattern when there is enough history behind it. The AI may re-word the top two sentences, and its version is thrown away if any number changed.
- **Make-up prayer plan.** From your owed count: one a day (attached to the prayer you are steadiest at) with a "done by" date, the date at two a day, and the oldest one owed. Hidden when nothing is owed.
- **Ask about my data.** Quick-question buttons (no AI at all) and a typed question box for prayers missed or prayed, prayer rate and streaks, make-up prayers owed, dhikr, Quran, and fasts, for today, 7 days, this month or the last year. The AI only picks which lookup to run; the answer is always written from your logs. Rulings and anything outside your own numbers get a polite redirect to a scholar. The chat is not saved.
- **AI usage and privacy panel.** Plain-words list of what each Naseeh feature sends, whether you are on your own Groq key or the shared one, the daily limits, and a "Turn off Naseeh" button with a confirm step.

### Notes

- New routes under `/api/naseeh`. Only the AI re-word (`phrase=1`) and typed questions count against AI limits; typed questions have their own 30 a day so they do not use up the shared 20. All four routes return 403 while Naseeh is off.
- Bengali and English throughout, chosen from the app language.

## v5.52.0 - Signed sadaqah receipts and "Download all my data" - 2026-09-20

### Added

- **Signed PDF receipt for every verified sadaqah.** When a donation is verified, the confirmation email now carries a colour, vector-drawn receipt (amount, who gave, on behalf of, transaction ID, dates, verified seal) set in the same El Messiri title font as the app, with `sadaqah@bustandeen.com` and "Dhaka, Bangladesh" in the footer. The email text no longer repeats the payment details; it points to the attachment.
- **Tamper-evident signature and QR check.** Each receipt carries a signature over its amount, transaction ID and verification time, and a QR code to a public page (`/sadaqah/verify/...`) that says whether the receipt is genuine. A changed amount or ID no longer verifies. It shows only the receipt number, amount and date, never the name or transaction ID.
- **Admins can download a receipt** from the Sadaqah admin submissions table ("Receipt PDF" on verified rows).
- **Settings > "Download all my data".** One JSON with everything held about you across every feature (profile, zikr, salat and kaza, fasting, Quran, hifz, Rayhanah, friends as counts, messages you sent us, your sadaqah submissions). It is a read-only copy for your own records; the existing "Full backup" is still the one to restore from.

### Notes

- New optional env var `RECEIPT_SIGNING_KEY`. If unset, the key is derived from `FIELD_ENCRYPTION_KEY`, so nothing needs to be set for this to work. Once receipts are sent, do not change it or older receipts stop verifying.
- This is an HMAC signature checked by Bustandeen, not a certificate signature that a PDF reader marks as "signed".

## v5.51.2 - Friends: honest Noor bars and clearer explanation - 2026-09-20

### Fixed

- **Noor bars now show Noor out of 100.** They were scaled to the leader, so the top friend always had a full bar even at 33 Noor (Today and This week).

## v5.51.4 - Friends: Noor explanation - 2026-09-20

### Changed

- **"What is Noor" explains the weekly average and "usually".** The week line says days with nothing count 0 and what "active X of Y days" means. The "usually" line says it is the average of the last 14 active days (shown from 3) and that bars show Noor out of 100.

_v5.51.3 was a version bump only, with no code change._

## v5.51.1 - Friends: the "This week" board now shows week numbers - 2026-09-20

### Fixed

- **"This week" no longer shows today's chips under a weekly Noor.** The score was the Friday-to-now daily average but the row still showed today's prayers, dhikr and fasting, which made the number look random. On "This week" each row now shows the week so far: prayers done, dhikr total, fasts, āyāt read, plus "daily average · active X of Y days" under the bar. The streak chip is unchanged. "Today" is unchanged.
- Sisters whose days were excused by the cycle still look like any other active day in the weekly totals (same substitution as today's chips).

## v5.51.0 - Zikr: own-list consent, audio tracker removed, istighfar sources fixed - 2026-09-20

### Added

- **Two ways to add a zikr in Settings.** The request form now has "Request for the library" (reviewed, shared with everyone) and "Add to my list only". The second opens a consent box: the zikr is added privately, nobody reviews it, and the user takes responsibility for it. The box also offers "Make request for review" instead, and a red-bordered cross to back out.
- **Audio status on approval.** When approving a zikr request the admin sees whether the user asked for audio and can tick "audio has been added". If ticked, the approval email gets one extra line saying so. Approved requests show whether audio was added. The admin notification also says when audio was requested.
- **Custom zikr deletions now sync across devices.** The server's list is the source of truth for non-built-in zikr, so a custom type removed on one device no longer comes back on another.

### Changed

- **The counter's "+" form is now the same form as Settings.** Same fields, same "Request for the library" / "Add to my list only" buttons and the same consent box (one shared component).
- **Counter header row fits small screens.** The name truncates, and the dropdown, "+" and audio buttons stay on one line at 320px. The edit/remove list moved to the top of the counter's settings drawer.
- **"Log missed counts" no longer lets you create a new zikr.** Pick from your existing list only.
- **Two istighfar entries corrected.** "Astaghfirullahal-Azim" used the wording of Tirmidhi 3577 under the Abu Dawud 1517 reference (which has no "al-Azim"). There are now two entries: Abu Dawud 1517 without "al-Azim" (Sahih), and the full "Astaghfirullahal-Azim alladhi la ilaha illa huwal-Hayyul-Qayyum wa atubu ilayh" from Tirmidhi 3577 (Hasan). Anyone who had the old name keeps it and sees the new card.

### Removed

- **Admin "Zikr audio tracker"**, its API routes, model and the `audioUrl` fields. The wrong link stored for Astaghfirullahal-Azim was deleted from the database (`npx tsx src/scripts/removeZikrAudioLinks.ts`, already run once). Audio stays bundled in the app.

## v5.50.1 - Update emails greet everyone, not one name - 2026-09-21

### Changed

- **Update emails no longer use `{name}`.** A bulk update goes to a whole group, so every recipient gets the same message, starting from "Assalamu alaikum, Bustandeen family," followed by the shared closing lines.

## v5.50.0 - Custom recipients for update emails, Broadcast open to Ansars - 2026-09-21

### Added

- **Custom recipients** on the Update emails tab: switch from "Choose a group" to "Custom recipients" and type addresses separated by commas (handy for test sends and one-off mails). Addresses are checked and de-duplicated, an address that belongs to an account borrows its first name for `{name}`, and the send is recorded in the history like any other.

### Changed

- **Broadcast is now open to both Servant and Ansar accounts** (the in-app banner and the update emails, including the nav link and the admin home card).
- **Removed the template dropdown** from Update emails. Every message now starts from the standard greeting and closing lines instead, which is all a one-off update needs.

## v5.49.0 - Update emails from the admin panel, persistent broadcast banner, Noor tweaks - 2026-09-20

### Added

- **Update emails (admin > Broadcast > "Update emails" tab, Servant only).** Send an update from ansar@bustandeen.com to brothers, sisters or all, with a choice for accounts that have no gender set (skip, include all, or pick from a list). Templates fill the audience, subject and a bilingual message (Noor v2 for brothers and for sisters); the shared closing lines and "Nourish Your Deen" are added automatically and `{name}` becomes each person's first name. Sending happens in small chunks with a progress bar, and every send is kept in a history with per-recipient status, the full text and a "Retry failed" button. Disabled accounts are never emailed.

### Changed

- **Broadcast banner no longer disappears forever on one tap.** Crossing it hides it only until the next reload; after three crossings it rests for 24 hours and comes back. It now shows the heading, a couple of fading lines of the message and a "See details" link that opens the full text with **Cancel** and **Close permanently** (the only way to remove it for good, per device). Works on the installed mobile app where only the heading used to fit.
- **Noor:** hifz review is removed from every calculation (extras are now a completed fast, nafl prayer, ṣalawāt/istighfār; on excused days ṣalawāt/istighfār is worth 10). Ties (everyone is 0 at the start of a day) are now broken by usual Noor and then streak, so a 72-day streak no longer sits below someone who has just begun. The prayer chip reads x/5.
- **"What is Noor" and the About page no longer mention Rayhanah to brothers** (the public Privacy page still explains it).

## v5.48.0 - Noor v2, weekly leaderboard, updated Privacy and About - 2026-09-20

### Changed

- **Noor v2** (one formula for today, past days, the weekly view and the all-time total). A day now starts at 0 for everyone and only goes up.
  - Prayers 50 (10 per fard, not pro-rated by the clock, so the score no longer falls as prayer times pass), zikr 15 and Quran 15 (against your own daily goals), steadiness 10, extras 10.
  - Steadiness is 1 per day of your active run up to 10, and only once you have done something today, so a long streak is no longer a free head start. Extras are 5 each, best two of: a completed fast, nafl prayer, hifz review, ṣalawāt/istighfār. 100 is reachable without fasting; an "intended" fast no longer scores.
  - Excused (Rayhanah) days move the prayer weight to zikr 40, Quran 40, steadiness 10, extras 10 (privacy behaviour unchanged).
  - Ties are broken by acts done today, not by streak. All-time Noor is recomputed with the same formula, so numbers shift once.
- **Leaderboard:** new Today / This week toggle (week = average daily Noor since Friday, a day with nothing counts 0), and each row shows "above their usual" (or their usual) so everyone races their own best.
- **Privacy Policy rewritten** (the last version was July 2025): what is stored now (timing data, Rayhanah encryption and body stats, sadaqah details), what friends see (the chips, the opt-in cycle yes/no), the optional Naseeh AI and exactly what it sends, third-party services, retention, and your controls. English and Bengali.
- **About page** lists Hifz, Rayhanah and Naseeh and the current Noor description.

## v5.47.0 - Offline listening timer, Rayhanah cycle page tidy-up, leaderboard chips - 2026-09-20

### Fixed

- **Listening offline no longer runs the session timer.** In the installed app with no connection, pressing Play left the button buffering forever but the session clock kept counting and a session appeared in history. Time now only counts while sound is actually playing (not while buffering, stalled, errored or after a rejected play).
- **"5/0 prayers" on the leaderboard.** Between midnight and Fajr the tracking day is still yesterday, but the clock said no prayer was due yet. All five are now due for that day, and the chip can no longer show fewer prayers due than done.
- **Friends who share their cycle status** no longer show the prayer and fasting chips (they were paused/synthetic for her and only confusing).

### Changed

- **Rayhanah Cycle page**: madhab choice and discreet mode moved into the settings drawer; the cycle history list and the three average/period/cycles KPI cards were removed (Analytics has them); "Your fiqh companion" is now at the bottom of the page.
- **Cycle history on Analytics** gained the edit button (adjust dates, or clear the end date to reopen a cycle) beside delete. The edit dialog is now a shared component.

## v5.46.0 - Audit of the v5.43-5.45 batch: analytics ranges, session history, Rayhanah settings, quick log - 2026-09-20

A second pass over everything added in v5.43.0 to v5.45.0 (whose changelog entries were never written; that work is summarised at the bottom). Logic errors found and fixed:

### Fixed

- **Salat analytics range now behaves like a real window.**
  - Debt chart followed "today" instead of the selected period, so a past month charted the wrong days. It now ends on the period's last day.
  - New accounts were graded on days before they existed (a fresh account looked like hundreds of missed prayers on 1y). Analytics now start at account creation, first log or last reset, whichever is latest.
  - The 90d / 1y views only ever showed their last 12 weeks. Trend charts now use up to 12 buckets that cover the whole window.
  - Added 7d and All time (the server accepted at most 365 days). The reset note showed raw `{{actual}}` placeholders and is now filled in.
- **Quran analytics "All time" returned an error** (the request asked for 3650 days, the API allowed 365). The page now asks for an explicit from/to window, so a past month is that month and all-time is charted per month. The "Time of day" card no longer carries the "Quran sessions" title.
- **Listening session showed 7:06 AM to 10:30 AM for 4 minutes** after falling asleep with audio playing. The end time was the moment the page was left, not the last moment audio actually played. Sessions now end at the last active second.
- **Zikr session history and manual logs.**
  - "Log missed counts" no longer pretends to happen at 12:00 pm. Those counts are stored as untimed manual entries: they count for the day and appear as one "Manual log" row, but never as a clock time and never in the time-of-day chart.
  - Tasbih and Ayatul Kursi added automatically by the salat tracker (and "set count" corrections) count toward totals but are no longer logged as a zikr session, so ticking 303 zikr after salat no longer looks like a burst of counting.
  - Sessions record when tapping really began and ended instead of when the request was sent, and a failed sync retries on its own and when the app returns to the foreground (installed full-screen use could leave taps unsent until the next tap).
- **Quick log accuracy.** Counts land in the tracking day the note is about (Fajr-aware), duplicate dhikr lines merge, names match the user's existing dhikr case-insensitively, and a brand-new name is flagged "new dhikr" in the preview. Re-marking a prayer already done no longer wipes its tasbih / Ayatul Kursi ticks or timing. "Yesterday" / "last night" is understood (with a Today / Yesterday switch in the preview), "1 juz" is about 208 ayat instead of 1 page, and "half a page" is 5 ayat instead of 10. The floating button is hidden on the zikr counter so it can't be hit mid-count.
- **Missing translations.** About 30 strings had no entry in either language and fell back to English (zikr analytics stat cards and headings, Naseeh page, BMI card, salat journey title). Salat chart info text updated for the new bucketing, in Bengali too.

### Added

- **Rayhanah settings drawer** (shared by the Cycle and Analytics pages): height and weight (metric or ft/lbs, remembered), remove-my-data button, madhab, and a switch to hide the BMI card. Height and weight stay AES-256-GCM encrypted; clearing removes the ciphertext. BMI card notes that BMI isn't reliable in pregnancy, and its category wording is gentler.
- **Quran analytics KPIs:** time reading, time listening, sessions (read / listen) and active days for the selected range. The range picker (this month by default, last 30 days, all time, any month) now drives the chart and the KPIs.
- **Zikr session history note** explaining what is and isn't a timed session.
- New regression tests for session/manual rules, salat range floor and all-time window, Quran range totals and quick-log commit/parse.

### Summary of v5.43.0 - v5.45.0 (previously unlogged)

- v5.43.0: Rayhanah back/forward day navigation for "How are you today?" during an active period; encrypted height/weight (BMI) storage; Quran range picker and idle-session note.
- v5.44.0: dedicated Naseeh AI page, floating quick-log button, ⓘ explanations on Salat, Zikr and Quran charts with Bengali translations.
- v5.45.0: right-side drawer for BMI, BMI card in Rayhanah analytics, Naseeh moved to the profile menu and removed from Home.

## v5.42.3 - Reading timer pauses while the share modal is open - 2026-09-19

### Changed

- **Designing an āyah share card no longer counts as reading time.** The Quran Reader's session timer now pauses while the share modal is open and resumes when it closes. The reading-session hook gained a `paused` option for this.

## v5.42.2 - Āyah share card: long āyahs fit the frame - 2026-09-19

### Fixed

- **Long āyahs (e.g. 2:282) no longer end up tiny, cut off and lost in empty space.** The card now measures its own text and fits it to the frame instead of guessing from character counts. The Arabic is always shown in full and as large as fits. If everything can't fit, it keeps the Arabic plus the first translation (dropping transliteration and extra translations), and only then trims the translation with a fade. Translations keep a readable minimum size even when the Arabic has to shrink. Short and medium āyahs are unchanged.

## v5.42.1 - Founder mailbox moved to Email Istiak, sync paused - 2026-09-19

### Changed

- **Founder mailbox moved** from the Feedback page to the Email Istiak (compose) page as a "Founder mailbox" tab. The Feedback page is back to app-form messages only.
- **Mailbox sync is now off by default.** Zoho's free plan has no IMAP, so nothing connects to Zoho unless `MAILBOX_SYNC_ENABLED=1` is set on the server. While off, the tab shows a "paused" notice and lists only what was already synced. To be enabled once a paid Zoho plan is added.

## v5.42.0 - Founder mailbox sync + calmer email copy - 2026-09-19

### Added

- **Founder mailbox sync.** Mail sent to istiak@bustandeen.com from any outside client now shows up in the admin Feedback panel under a new Servant-only "Founder mailbox" tab. New mail is pulled over IMAP when the tab opens or on "Sync now", deduplicated by Message-ID, with quoted reply history trimmed. Replies are sent from istiak@ and thread correctly in the sender's mail client; Archive, Mark replied and Delete (panel copy only) work as on app forms. Mail that replies inside one of our own feedback threads is flagged. Needs IMAP enabled on the Zoho account; uses `ISTIAK_IMAP_USER`/`ISTIAK_IMAP_PASS` (falls back to the `ISTIAK_SMTP_*` pair) and optional `ZOHO_IMAP_HOST`.

### Changed

- **All predefined emails rewritten** in a calmer, warmer, more personal voice (donation received/verified/rejected, donor appreciation, zikr request received/approved/rejected/duplicate, feedback/contact received, welcome, re-engagement). No em dashes, and every one now closes with "Nourish Your Deen". The zikr library link is inserted above the sign-off so the tagline stays last. Subjects lost their dashes too (existing threads are unaffected, they thread by headers).

## v5.41.0 - Āyah share card: design studio - 2026-09-19

### Added

- **Background graphics.** Six tiled/radiating patterns (Star, Lattice, Dots, Waves, Rays, None) and six decorations (Frame, Corners, Arch, Mosque skyline, Crescent and stars, None), each independent, with a Subtle/Medium/Bold strength control. Drawn as inline SVG in the theme accent so image capture stays faithful.
- **More themes and a custom colour.** Four new themes (Ocean, Rose, Forest and a light Ivory) plus a colour picker that builds a dark theme from any accent.
- **Card shapes.** Square (1080×1080), Portrait (1080×1350) and Story (1080×1920). Font sizing and line limits adapt to the frame so long āyahs still fit.
- **"Surprise me"** picks a random theme, pattern, decoration and strength.
- **Remembered design.** The whole combination is saved on the device (the old theme-only setting is carried over).

### Changed

- The āyah reference is now a pill badge in the theme accent.
- Bengali translations use a Bengali-first font stack with slightly larger text and looser line height.
- A translation that gets cut off now fades out on its last line instead of ending in a bare ellipsis.

## v5.40.2 - PWA polish: colours, iOS home-screen support, service-worker file fallback - 2026-09-19

### Fixed

- **Mismatched PWA colours.** The manifest's `theme_color`/`background_color` were leftovers from an older design (dark green / near-black) while the app itself paints `#1a1812`, so installed users saw the wrong colour on the install splash screen and standalone title bar. Both now use `#1a1812`.
- **iOS "Add to Home Screen".** Added the apple-touch-icon, standalone/web-app meta tags, app title and an opaque status bar. Without them iOS used a page screenshot as the icon and opened in a browser-like frame.
- **Service worker returned the app shell for real static files.** For anyone with the worker installed, opening `sitemap.xml`, `robots.txt`, `llms.txt` or the Search Console verification file in a browser showed the app instead of the file. Navigations to any path with a file extension now bypass the SPA fallback. Crawlers don't run service workers, so search indexing was never affected.

### Notes

- A responsive audit of ~45 pages at 320px (public and signed-in) found no horizontal overflow or clipped layouts; no layout changes were needed.

## v5.40.1 - Fix: Home page Zakat Calculator used the wrong UI - 2026-09-18

### Fixed

- The Home page's "Islamic Library" row linked its Zakat Calculator card straight to the public `/zakat-calculator` SEO page, so it rendered with that page's own SEO-tree chrome (different header/footer, different styling) instead of the app's normal UI - inconsistent with the other three cards, which already had proper in-app versions. Added `/library/zakat-calculator`, an app-chrome page (`ZikrLibrary`-style `Navbar`/`Footer`/`AnimatedBackground`, `noindex`) with the exact same calculator logic and the same vetted copy (reused directly from `seo/locales/chrome.ts`'s `zakat` object, not re-translated) - same content, right chrome. Home page card now points there instead.

## v5.40.0 - SEO fixes from real GSC/GA4 query data - 2026-09-18

### Added

- **`/ramadan-calendar` index page** (en/bn/ar) - a proper hub for the broad "ramadan calendar {year}" search term, which Search Console showed getting real impressions (15 in the last 28 days) with nowhere good to land - every existing page was a specific city, none of them a sensible match for a bare "ramadan calendar 2027" query. Search box (client-side, filters the same 1,445-city dataset the per-city pages use) plus a curated popular-cities shortlist. Own sitemap entry, hreflang, JSON-LD.
- **Qibla FAQ entry on "What is a Qibla compass"** (en/bn/ar) - the Performance report showed real impressions for `qibla compass`, `kaaba compass`, `mecca compass`, `kaaba direction`, `direction kaaba compass` etc., all landing around position 70-99 (page 7-10) despite the page already targeting "Qibla direction" reasonably well. Added an explicit FAQ answer using those synonyms so the page has a direct on-page match for that query family, on every `/qibla` and `/qibla/{city}` page.
- **Ramadan Calendar added to the SEO footer nav** (`Layout.tsx`) - it was missing entirely from the cross-link row every other SEO page has (prayer times, qibla, du'as, adhkar, hijri converter, asma ul husna, zakat calculator all linked each other; ramadan-calendar pages linked nowhere). Better internal linking helps Google discover and re-crawl the ~4,300 ramadan-calendar city pages faster.

### Notes

- Full read of the GSC Performance/Coverage exports and the GA4 landing-page cut: see `archive/seo-live-links.md` note and project memory for the complete findings (country/device split, which queries are actually landing clicks, why most of the "not indexed" bulk is just new-domain patience, and what's NOT fixable by a content change - competitive broad terms like "qibla compass" need authority/backlinks over time, not more on-page tweaks).

## v5.39.0 - In-app Du'a/Adhkar/Asma ul Husna library + home page utilities row - 2026-09-18

### Added

- **`/library/duas`, `/library/adhkar`, `/library/asma-ul-husna`** - authenticated-app-chrome versions of the public SEO content (`Navbar`/`Footer`/`AnimatedBackground`, not the SEO tree's standalone `Layout.tsx`), reusing the exact same verified data (`seo/content/duas.ts`, `adhkar.ts`, `asmaUlHusna.ts`) so there's a single source of truth for the content itself. All three are search-friendly-free (`noindex` via `<Seo index={false} />`) - the public `/duas`, `/adhkar/*`, `/asma-ul-husna` pages stay the only ones meant to rank.
  - Du'a Library: search + accordion, expands to Arabic/transliteration/translation/source per situation.
  - Adhkar: morning/evening toggle, plus a tap-to-count badge per item (local session state only, not persisted or wired into the zikr pipeline - that's the separate, bigger "guided adhkar session" item still open in TODO-v3.md).
  - 99 Names of Allah: search + card grid, same content and sourcing note as the public page.
- **Home page "Islamic Library" section** - a new 2x2 card row (Du'a Library, Adhkar, 99 Names of Allah, Zakat Calculator) placed directly after the existing Friends & Leaderboard card, per the user's requested placement. The Zakat Calculator card links straight to the existing public `/zakat-calculator` (already fully interactive - no need for a second in-app copy).

### Notes

- Closes out the "in-app hub" + "one-stop utilities row" work deferred from v5.38.0.

## v5.38.0 - New tagline, Zakat calculator and Asma ul Husna SEO pages - 2026-09-18

### Changed

- **New tagline: "Nourish Your Deen"**, replacing "Grow Your Garden of Good Deeds" across every surface that carried it (page `<title>`, OG/Twitter meta, JSON-LD, the generated OG image, both `en`/`bn` locale files, the SEO tree's own chrome strings in all three languages, About/AuthAction copy, and the `connectPreview` fallback + its test). Bengali/Arabic translations use nurture-oriented verbs (`সমৃদ্ধ করুন` / `نمِّ دينك`) rather than a literal "garden" translation.
- **No more em dashes in new copy** - going forward, user-facing text uses a plain hyphen or no dash at all. Applied across everything touched this session; the ~2,268 pre-existing em dashes elsewhere in the app are a separate, deliberately out-of-scope cleanup (see TODO-v3.md).

### Added

- **`/zakat-calculator`** (en/bn/ar) - nisab by gold or silver standard (reader's choice, with the Hanafi-vs-majority reasoning spelled out), a personal-use-jewelry disclosure toggle, an assets/debts form (cash, gold, silver, business inventory, receivables, liabilities), and a ḥawl tracker that computes the actual Hijri-calendar anniversary of a given start date (reusing `toHijri`/`hijriToGregorian` from the SEO tree's `calc.ts`) rather than a rough 354-day approximation. Metal prices are a static, dated snapshot (not a live feed - no metals-price API exists in this app) with a visible "last checked" date. Explicitly excludes any inheritance/farāʾiḍ (Mirath) calculation - out of scope per the liability concern already logged in TODO-v3.md.
- **`/asma-ul-husna`** (en/bn/ar) - the 99 Names of Allah, Arabic + transliteration + meaning, with live search/filter. Sourcing note distinguishes the authentic core hadith (Sahih al-Bukhari 7392, Sahih Muslim 2677) from the specific enumerated list commonly cited via Jami' at-Tirmidhi 3507, which a number of hadith scholars (Ibn Taymiyyah among them) hold to be a later addition rather than the Prophet's ﷺ own wording.
- Both pages follow the existing programmatic-SEO pattern exactly: static pre-rendered routes via `scripts/prerender.mjs`, their own `sitemap-utilities.xml`, hreflang alternates, breadcrumb + WebPage/FAQPage JSON-LD, and cross-links from every other SEO page's footer.

### Notes

- Bengali/Arabic strings in the new pages (asma ul husna meanings, zakat calculator copy) are working translations, not yet reviewed by a native speaker - same standing caution as the rest of the app's non-English content.
- An in-app (authenticated, interactive) Du'a library/Adhkar/Asma ul Husna hub, plus a "one-stop utilities" home page section, was scoped in this session but deliberately deferred - see TODO-v3.md.

## v5.37.0 - Admin user management: manual welcome email, fixed inactivity tracking, custom email - 2026-09-18

### Changed

- **Welcome email is no longer sent automatically on first sign-in.** It's now fully admin-triggered from the user detail page: click "Send welcome email," review/edit the predefined subject and body (e.g. to call out something specific to that person — a first international user, etc.), then confirm — same draft-then-confirm pattern the re-engagement email already used. The old one-click "resend welcome email" is replaced by this editable flow (`GET/POST /api/admin/users/:uid/welcome-draft|welcome-send`). The existing bulk "welcome backfill" tool (for accounts that predate the welcome-email feature entirely) still exists but is now scoped to accounts created before this change, so it can't sweep up new signups with the generic template.
- **Fixed a real "days inactive" bug**: it was computed from Mongoose's generic `updatedAt`, which several admin actions (resending welcome email, disabling/enabling a user) unintentionally bumped — so doing any of those made an inactive user falsely look active again, resetting the re-engagement counter to 0. Added a dedicated `User.lastActiveAt`, set only by genuine activity (zikr increments, sign-in) and never by admin writes. `getDaysInactive`, the user list's "most inactive first" sort, and the detail page's "Last active" all now read from it.
- **User summary no longer shows "zikr types tracked."** That was a bare count of the user's own custom zikr types — their data, not something the admin needs for a journey overview.
- Re-engagement emails now include the app URL (`bustandeen.com`) in the body.

### Added

- **Re-engagement send tracking**: `User.reengagementEmailSentAt`/`reengagementEmailCount`, shown on the user detail page (last-sent date + total count) so the admin isn't drafting blind — sending one is explicitly noted as not meaning the user came back.
- **Custom email section** on the user detail page — a fully free-form subject/body email to one user, for anything outside the welcome/re-engagement templates (`POST /api/admin/users/:uid/custom-email`).

### Notes

- The founder-email request (seeing/replying to emails sent directly to istiak@bustandeen.com from the admin panel) turned out to need a real Zoho mailbox sync that doesn't exist yet — the current "Feedback & Contact" panel only shows in-app form submissions, never real inbox mail. Deferred to its own session; full scope logged in `TODO-v3.md`.

## v5.36.0 — Quran time-of-day chart; listening now tracked as sessions too — 2026-09-18

### Added

- **Follow-up to v5.35.0**: Quran Analytics gained a "Time of day" chart (reusing the zikr counter's own `TimeOfDayChart` component) — a 24-hour bar chart of when active Quran time (reading + listening combined) actually happens, aggregated from session data over the last 30 days. A session's whole duration is attributed to the local hour it started in.
- **Listening now creates sessions too**, not just reading — the audio player (`QuranAudioPlayer.tsx`) tracks its own session the whole time the Listen page is open, tagged `source: 'listen'` in the same `QuranReadingSession` collection the Reader already writes to (`source: 'read'`), so the "Quran sessions" history list (renamed from "Reading sessions") now shows everything in one place — nothing is left out. A listening session's active/paused state is driven by whether audio is actually PLAYING, not tab visibility or interaction — unlike reading, background/screen-off playback still counts as active listening, and pausing the audio (even with the tab in the foreground) correctly stops the clock. A small ⏱/⏸ badge on the Listen page mirrors the Reader's timer. Ayāt already credited by listening (the existing "count listening as āyāt" feature) now also register on the session, so listened surahs/āyāt show up in that session's history row.
- New `GET /api/quran/time-of-day?days=&timezoneOffset=` endpoint (mirrors `zikr.service.ts`'s `getTimeOfDayDistribution`) and a `source: 'read' | 'listen'` field on `QuranReadingSession` (defaults `'read'` — existing rows unaffected).

## v5.35.0 — Quran reading sessions: live timer + session history — 2026-09-18

### Added

- **A live reading timer on the Quran Reader**, and a session-history list on Quran Analytics — the same "session history" concept the zikr counter already has, applied to Quran reading. A small ⏱/⏸ chip next to the surah/juz/today-count chips shows active reading time for the current visit; it pauses (⏸) the instant the tab is hidden or backgrounded, and after 2 minutes with no scroll/tap/key interaction — so leaving the app open on a screen doesn't inflate the number. That idle grace period widens to 5 minutes while the tafsir panel is open, since reading tafsir often means minutes of stillness while genuinely still reading. Time resumes counting the moment you interact again; nothing is lost, it just stops padding the clock while you're away.
- One continuous visit to the Reader is tracked as a single session (surah navigation within that visit doesn't split it), checkpointed to the backend roughly every 20 seconds and finalized on tab-hide/close (`pagehide`, mirroring the zikr counter's own `keepalive`-flush pattern) or on leaving the page — so a crash or force-close loses at most ~20 seconds, not the whole session. New `QuranReadingSession` collection (backend) upserted idempotently by a client-generated session id, `POST /api/quran/session` + `GET /api/quran/sessions?date=`; `QuranLog` gained a `durationSec` rollup field for daily totals. Sessions under 10s are hidden from the history list (accidental taps into the reader) but still contribute their seconds to the daily total.
- **Quran Analytics** gained a "Reading sessions" section — a date picker plus a list of that day's sessions (time range, duration, surahs touched, āyāt read), directly mirroring the zikr counter's existing session-history UI.

### Notes

- Scoped to the ayah-by-ayah Reader only (not the audio Listen tab) and to the timer/session-history pair — kept intentionally smaller than full parity with the zikr counter's analytics page (no reading-time trend chart or time-of-day chart yet); the existing āyāt/khatm streak is unchanged, reading time is a new, separate metric alongside it.

## v5.34.0 — Sadaqah virtue days on the homepage; Jumu'ah sunnah citation fix; Quran settings sync — 2026-09-18

### Added

- **Sadaqah virtue day card on the homepage.** A persistent card (styled like the existing Islamic special-day widget, not auto-dismissing like the reminder it replaces) surfaces on Friday, Ramadan, the first 10 days of Dhul Ḥijjah, Arafah, and Laylat al-Qadr — each with its own heading, short explanation, and a citation, linking straight to `/sadaqah`. Friday's copy is explicitly attributed to Ibn al-Qayyim's own teaching in _Zād al-Maʿād_ (paired with the authentic "charity does not decrease wealth" ḥadīth, Ṣaḥīḥ Muslim 2588) rather than presented as a standalone Prophetic ḥadīth, since it isn't one. Replaces `SadaqahFridayReminder.tsx`, which only covered Friday and auto-hid after 30 seconds. New `frontend/src/utils/sadaqahVirtueDays.ts`, `frontend/src/components/SadaqahVirtueCard.tsx`.
- **Quran settings now sync across devices.** `arabicFont`, all four text-size sliders, the transliteration toggle, "count listening as āyāt," default reciter, and translation picks were localStorage-only — a genuinely different phone and laptop always looked different. `QuranProfile` (backend) gained these fields plus a `displayPrefsSet` flag; opening Quran settings for the first time after this update either pushes that device's existing local prefs up (if nothing has synced yet) or pulls the already-synced values down (if another device got there first) — never silently overwrites a real prior customization with factory defaults. Every subsequent change (debounced for the sliders) pushes to the server. `PATCH /api/quran/profile` extended accordingly; localStorage stays the fast synchronous read path everywhere else in the reader, now backed by the server instead of being the only copy.

### Fixed

- **Jumu'ah's sunnah prayer guidance cited the wrong ḥadīth entirely.** Friday's Dhuhr slot (Jumu'ah replaces Dhuhr, tracked internally as the same `PrayerId`) was falling back to Ẓuhr's own rawātib guidance — "4 rakʿah before / 2 rakʿah after, Ṣaḥīḥ Muslim 728" — but hadith 728 is Umm Ḥabībah's narration about Ẓuhr's daily rawātib and says nothing about Jumu'ah. Verified against sunnah.com and added a dedicated `JUMUAH_SUNNAH_GUIDE`: the 2-rakʿah-after figure is correctly Ibn ʿUmar's report of the Prophet's ﷺ own practice of praying 2 at home after Jumu'ah (Ṣaḥīḥ Muslim 882 / Ṣaḥīḥ al-Bukhārī 937) — distinct from Abū Hurayrah's 4-rakʿah-anywhere ḥadīth (Ṣaḥīḥ Muslim 881), which the note now mentions as the alternative. The 4-rakʿah-before figure is relabeled from "confirmed" to "recommended," since (unlike Ẓuhr's) no ṣaḥīḥ ḥadīth prescribes a specific rakʿah count before Jumu'ah itself — it's Ḥanafī tradition via a companion's practice and qiyās with Ẓuhr, not a direct Prophetic sunnah.
- **On small screens, Quran settings were buried inside the room-picker dropdown** instead of being reachable in one tap like the desktop pill row's gear icon. `QuranTabNav.tsx` now shows the gear icon beside the menu button at every width.
- **The Quran streak badge showed on the homepage even with no daily goal set,** where a "streak" isn't really meaningful (it would just mean "read at all that day"). Now hidden until `dailyGoalAyat > 0`, matching zikr/salat's badges, which always have an implicit goal.

## v5.33.3 — Fix: silent email failures on donation/zikr review actions; āyah photo-card overflow — 2026-09-18

### Fixed

- **Verifying/rejecting a donation, or approving/rejecting a zikr suggestion, could silently mark it done even when the notification email failed to send** (SMTP misconfigured, etc.) — `sendMail`'s return value was ignored, same underlying gap as the feedback-reply bug fixed in v5.33.1. Unlike feedback (where replying IS the entire action), a verify/reject/approve is a real administrative fact independent of whether the recipient got notified — verifying a donation the admin actually checked, or adding an approved item to the zikr library, shouldn't get rolled back just because an email bounced. So instead of throwing and blocking the action, `verifyDonation`/`rejectDonation`/`approveRequest`/`rejectRequest` now return an `emailSent` flag alongside the record; the admin panel shows a toast warning ("Saved — but the email failed to send") when it's `false`, and it's logged on the audit-log entry (`metadata.emailFailed`), so a real send failure is surfaced instead of silently swallowed, without blocking the real decision. Covered by new assertions in the existing e2e suites.
- **Long āyah share cards could overflow their fixed 1080×1080 frame.** `AyahShareCard.tsx` used hardcoded font sizes with no overflow handling — a long āyah (e.g. 2:282, the Qur'an's longest) combined with a translation could exceed the frame, and `html-to-image` (the capture library) has no scroll/reflow to compensate. Font sizes now scale down based on total content length, and translations get a line-clamp safety cap (the Arabic verse itself is never truncated). Not visually verified in-browser this session — see `TODO-v3.md`'s "Ayat sharing" section for the follow-up note and a list of separate design-improvement ideas (verse-number badge, background pattern, per-language typography, story-ratio variant) queued for a future pass, not built.

## v5.33.2 — Fix: same Gmail-thread-merge bug in sadaqah and zikr-suggestion emails — 2026-09-18

### Fixed

- **Follow-up to v5.33.1**: the identical fixed-subject design existed in `sadaqahEmail.templates.ts` and `zikrRequestEmail.templates.ts` — a donor submitting multiple separate donations, or a user submitting multiple separate zikr/dua suggestions, would have had each new submission's emails silently merge into the previous one's Gmail/Outlook thread, for the same reason feedback did. Every subject (received, the verify/reject reply, approved/rejected, and the admin-notify copies) now embeds a short ref derived from the record's own id (e.g. `[#A1B2C3]`), same convention as feedback's `feedbackRef`. Covered by two new unit test files (`sadaqahEmail.templates.unit.test.js`, `zikrRequestEmail.templates.unit.test.js`) asserting distinct subjects per record id, including the identical-donor/identical-name case that used to collide. All 240 backend tests pass.

## v5.33.1 — Fix: feedback threads merging in Gmail; compose tool can now reply from the inbox — 2026-09-18

### Fixed

- **Multiple feedback/contact submissions from the same person collapsed into one Gmail thread.** Every submission's confirmation email used the exact same subject line per `kind` (e.g. always "We received your feedback — Bustandeen"), and the admin-notify copy used the same fixed pattern per category. Gmail/Outlook group conversations by (normalized subject + participants) whenever there's no `In-Reply-To`/`References` linking them elsewhere, so a second unrelated submission from the same email address silently merged into the first one's thread even though each submission already had its own unique Message-ID under the hood. Every subject (received, reply, and the admin-notify copy) now includes a short ref derived from the submission's own id (e.g. `[#A1B2C3]`), so each submission gets its own thread end to end.
- **A reply from the Feedback inbox (or the compose tool, see below) could mark a message "replied" even when the email silently failed to send** (e.g. SMTP credentials unset) — `sendMail` never throws, it just returns `null` on failure, and that return value was previously ignored. Both reply paths now check it and return a loud `502` instead, leaving the message `open` so it isn't lost.

### Changed

- **"Email Istiak" compose tool now has a "Reply to someone who wrote in" mode** instead of only a free-form "type any address" box. It lists everyone who's submitted feedback/contact (searchable, filterable by status), and picking one opens a reply that's threaded onto that exact submission — same Message-ID chain and ref-tagged subject as the Feedback inbox's own Reply button, just sent under the founder's own name (`istiak@bustandeen.com`) instead of the system `ansar@` mailbox. The original free-form "custom recipient" mode is still available as a separate tab for anyone not already in that list. Sending a threaded reply here also flips that submission's status in the Feedback inbox, same as replying from there directly.

## v5.33.0 — Compose-to-founder tool, external-reply status sync — 2026-09-18

### Added

- **"Email Istiak" compose tool** (Servant-only, under Tools): a free-form send-to-anyone form that always goes out from `istiak@bustandeen.com`, for anything that needs the founder's own name attached instead of a system mailbox (`sadaqah@`/`ansar@`). Unlike the app's other draft-then-confirm emails there's no auto-generated text — the compose form itself is the editable draft — but it still has an explicit "Review & send" step showing exactly the To/Subject/Body before the irreversible send, and every send is written to the Audit Log with the sending admin's tag, which a reply sent directly from the Zoho mail app never is.
- **"Mark replied (sent via Zoho)" on Feedback**: an open feedback/contact message can now be marked `replied` without the app sending anything — for when you've already answered someone directly from the Zoho mail app instead of this panel. Only changes the tracked status (+ `repliedBy`/`repliedAt`, logged to the Audit Log as `feedback.markRepliedExternal`); does not apply to donation verify/reject or zikr-request approve/reject, since those actions change real underlying state (a verified amount, an approved library entry) that only happens by using the panel — there's nothing to "sync" there regardless of which mailbox you replied from.

### Fixed

- Diagnosed the `ansar@bustandeen.com` sender showing "missing" on System & ops health: `ANSAR_SMTP_USER`/`ANSAR_SMTP_PASS` are not set on the production environment (no code defect — `sadaqah` and `istiak` are both configured and working). Needs the two env vars set in Vercel to the mailbox's address and Zoho app password.

## v5.32.1 — Fix: `published` field on quarterly Sadaqah entries was never actually persisted — 2026-09-17

### Fixed

- **The `published` flag on `quarterlyBreakdown` entries was declared on the TypeScript interface but never added to the actual Mongoose schema**, so `strict: true` silently dropped it on every save — publishing or unpublishing a quarter never wrote the field to the database at all (not `false`, entirely absent). v5.32.0's `published !== false` check masked the symptom on read (a missing field correctly read as "published"), but the field genuinely never persisted, which meant `listQuarterly()`'s admin badge and any future explicit `unpublish` would have been unreliable. Added `published: { type: Boolean, default: true }` to the schema's inline `quarterlyBreakdown` subdocument definition. Caught via the backend test suite (`npm test`), which had not been run before the v5.32.0 push — 3 tests for the old quarterly-report endpoint shape were also failing after that release's API redesign (`/preview`, `/publish`, `/unpublish` replacing the old manual-entry `PATCH`); rewrote them to match the new endpoints. All 213 backend tests now pass.

## v5.32.0 — Admin panel: layout/UX fixes, Sadaqah publish workflow, donor & re-engagement email, user inactivity — 2026-09-17

Follow-up batch after a hands-on review of v5.29–v5.31 surfaced several real bugs and requested a Sadaqah workflow redesign.

### Fixed

- **Zikr audio tracker showed 13 already-live recitations as "missing."** It only checked the new admin-managed `ZikrAudioAsset` collection, never cross-referencing the pre-existing bundled-file map (`utils/zikrAudio.ts`) the counter's playback already uses. Now correctly shows those as "bundled in app" and only flags the real gap (8 remaining, matching the known content backlog).
- **Admin "Tools" dropdown menu was invisible (clipped).** `overflow-x: auto` on the tab row implicitly set `overflow-y: auto` too (an unset axis computes to `auto` once the other axis isn't `visible`), silently clipping the dropdown panel's vertical overflow. Moved the dropdown to a sibling of the scrollable tab strip instead of a child of it.
- **Ops Health page could hard-crash** on a stale cached bundle calling into a changed API response shape. Every field read now defaults defensively (`?? []`, `?? {}`) instead of assuming the shape.
- **Every `<select>` dropdown app-wide rendered white-on-white until hovered** (Settings, qari picker, ayat picker, admin domain pickers, etc.) — Chromium/Windows renders a `<select>`'s native option list with OS-light styling regardless of the closed box's Tailwind/DaisyUI theming. Added `color-scheme: dark` globally (this app has only one theme, never light) plus explicit `select option` colors as a fallback.
- **Real regression caught before shipping**: normalizing quarterly-report visibility around a new `published` field initially relied on Mongoose backfilling old documents' missing field via schema defaults — confirmed via direct DB inspection that this does NOT reliably happen for array-subdocuments, which would have hidden the site's only existing public "Where it has gone" entry the moment this deployed. Fixed by checking `published !== false` everywhere (treats "field absent" as published, matching every pre-existing entry's actual prior visibility) instead of a truthy check.

### Changed

- **Sadaqah admin page split into tabs** (All submissions / Expenses / Analytics) — it had grown into one very long scroll.
- **Quarterly public reporting is now compute-then-publish, not manual entry.** "Received" and "spent" are always calculated fresh from verified donations and the itemized expense ledger (`/quarterly/:quarter/preview`, read-only) — nothing is ever typed in by hand, so a published figure can't drift out of sync with the underlying records. Nothing appears on the public `/sadaqah` page until an explicit "Publish" action; "Unpublish" reversibly hides a quarter without discarding its numbers, "Delete" removes it outright.
- **Admin panel is no longer designed mobile-first.** Every `/admin/*` page's container widened (up to `max-w-[1600px]` on the shell) to use real desktop screen space — this surface is explicitly a laptop/desktop tool, not a phone one.
- Donation/zikr-request/feedback admin lists now show a **"Handled by"** actor tag using each record's existing `verifiedBy`/`reviewedBy`/`repliedBy` field.
- Servant dashboard splits **Total users** out as its own tile, next to New users this week (both were already computed server-side).
- About page: removed the GitHub repo link, replaced with a short founder note and `mailto:istiak@bustandeen.com`.

### Added

- **Donor appreciation email** (Servant-only, inside Sadaqah → Analytics): drafts a personalized thank-you for a top donor (name, total given, donation count), editable before sending — same draft-then-confirm pattern as donation verify/reject.
- **User re-engagement email** (Servant-only, on a user's detail page): drafts a gentle, non-guilting "we miss you" email mentioning how many days they've been inactive, editable before sending.
- **User inactivity sort**: `/admin/users` can now sort by "most inactive first" (server-side, across the whole user base, not just the current page) using each user's `updatedAt` as the existing "last active" proxy; the list also shows a "Last active" column.
- **Broadcast admin page** now shows a live preview of the banner plus explicit copy on exactly where it appears (top of every public page, never inside the admin panel).

## v5.31.0 — SMTP env vars standardized to one dedicated pair per sender — 2026-09-17

### Changed

- **Every email sender now has its own dedicated `<SENDER>_SMTP_USER`/`<SENDER>_SMTP_PASS` pair — no more shared/legacy fallback.** `ZOHO_SMTP_USER`/`ZOHO_SMTP_PASS` was originally sadaqah's own credential reused as a generic "shared mailbox" fallback for any sender without its own pair (see v5.30.0's sender-collision fix) — confusing and exactly how `ansar` ended up silently sending as `sadaqah@bustandeen.com`. Renamed to `SADAQAH_SMTP_USER`/`SADAQAH_SMTP_PASS`, matching the convention `ANSAR_SMTP_USER`/`PASS` and `ISTIAK_SMTP_USER`/`PASS` already used. `ZOHO_SMTP_HOST`/`PORT` remain shared (same Zoho server for the whole org). `email.service.ts`'s `getSenderDiagnostics()` and `/admin/ops-health` simplified accordingly — dropped the now-meaningless "dedicated vs. shared fallback" distinction, kept the collision check (now purely a safety net against two pairs pointing at the same address by mistake). All three real mailbox credentials verified via a live (non-destructive) SMTP `.verify()` handshake before this change shipped — no new app passwords needed, `ansar@bustandeen.com` already had one, it just wasn't paired with `ANSAR_SMTP_USER`.

## v5.30.0 — Admin panel: domain-leak fixes, sender-collision detection, navbar redesign, account disable — 2026-09-17

Follow-up to v5.29.0 after a live review surfaced real bugs in the rich-admin-panel batch.

### Fixed

- **Cross-domain nav leak on `/admin` itself.** `AdminHome.tsx`'s card grid (and stat CTAs) rendered a Sadaqah card to a general-domain Ansar and a Zikr Requests/Feedback card to a sadaqah-domain Ansar — the top nav (`AdminLayout.tsx`) was already domain-scoped correctly, but the home page's own card grid never was, going all the way back to the original v5.27.0 domain split. Every card now uses the exact same `canSeeSadaqah`/`canSeeZikrRequests` gate the nav uses.
- **Email sender collision — `ansar`-sent mail was silently going out as `sadaqah@bustandeen.com`.** Root cause: `ansar` has no dedicated `ANSAR_SMTP_USER`/`PASS` set, so it falls back to the shared `ZOHO_SMTP_USER` credential — which turns out to be `sadaqah@bustandeen.com`'s own mailbox. The display name ("Bustandeen Ansar") was correct; the actual "From" address wasn't. `email.service.ts` now exposes `getSenderDiagnostics()` (configured / using-its-own-dedicated-mailbox / resolved address), and `/admin/ops-health` shows an explicit collision warning naming exactly which senders share a mailbox and what env vars to set to fix it — this can't be fixed in code alone, it needs `ANSAR_SMTP_USER`/`ANSAR_SMTP_PASS` set in the deployment.

### Added

- **Manage Ansars: domain reassignment.** `PATCH /api/admin/accounts/:id/domain` (Servant-only) lets a Servant move an existing Ansar between `sadaqah` and `general` after creation — previously this was create-time-only. New "Domain" column with an inline selector in `/admin/accounts`.
- **Account disable/enable (Servant-only).** New `User.disabled` field, checked in `requireAuth` (every authenticated route) and `/api/auth/verify` itself — blocks sign-in immediately without touching any data, fully reversible. New actions on `/admin/users/:uid`; the frontend shows a clear "account disabled" toast and signs the user out if they're already mid-session.
- **Admin navbar redesign.** Identity/logout now sits in its own row, never wrapping into the tab row. Servant-only secondary tools (Users, Manage Ansars, Audit Log, Ops Health, Broadcast) collapsed into a single "Tools" dropdown instead of 5 extra flat tabs — an Ansar's nav now shows only what their domain can access (1–4 tabs), a Servant sees the review tabs plus one Tools menu.
- **About page:** removed the GitHub repo link at the bottom; replaced with a short founder note and a direct `mailto:istiak@bustandeen.com` link.

## v5.29.0 — Rich admin panel: audit log, feedback inbox, donor analytics, ops health, broadcast — 2026-09-17

### Added

- **Admin audit log.** New `AdminAuditLog` collection records every mutating `/api/admin/*` action (actor email/role, action, target, small metadata) — donation verify/reject/delete, expenses, quarterly edits, zikr approve/reject, library edits, account create/activate/deactivate, feedback reply/archive/delete, user resend-welcome/delete, announcement publish/deactivate. Servant-only viewer at `/admin/audit-log`.
- **Feedback/Contact inbox.** `/feedback` and `/contact` now POST to our own `POST /api/feedback` (own rate limiter) instead of Web3Forms — stored in a new `FeedbackMessage` collection and still emails the review inbox. Admin inbox at `/admin/feedback`: general-domain Ansar reads/replies (threaded)/archives; Servant additionally deletes. Web3Forms env var and client plumbing removed entirely.
- **Donor analytics.** New section inside `/admin/sadaqah` (Servant-only): repeat vs. one-off donor counts, month-over-month verified-amount trend, and a top-50 donor table cross-referencing verified donations against app `User` accounts.
- **Real dashboard numbers + role-specific landing.** `GET /api/admin/stats/overview` returns a different shape per caller's role/domain (never computes cross-domain numbers server-side). `/admin` now shows a Servant a stats hub (pending counts, verified total, new users this week); a sadaqah-domain Ansar a pending-donations hero CTA; a general-domain Ansar a pending-zikr + open-feedback hero CTA.
- **Global Zikr library management.** `PATCH /library/:id` (full-field edit) and `DELETE /library/:id`, alongside the existing category-only patch — a "Manage library" section in `/admin/zikr-requests` with inline edit/delete (Servant-only).
- **Zikr audio tracker.** New `/admin/zikr-audio` (general-domain Ansar + Servant): lists every curated and community-library zikr with audio status, and a paste-a-URL action per entry (`ZikrAudioAsset` for the curated static list, a new `audioUrl` field on `GlobalZikrLibraryItem` for community entries). Sourcing/tracking only — playback wiring into the counter is separate, unbuilt work.
- **User detail view.** `/admin/users/:uid` (Servant-only): profile summary, `updatedAt` as a free "last active" proxy, and a resend-welcome-email action.
- **User cleanup endpoint.** `DELETE /api/admin/users/:uid` (Servant-only) delegates to the existing full-purge `deleteAccount()` — single-UID only, two-click confirm in the UI, no bulk variant.
- **System/ops health page.** `/admin/ops-health` (Servant-only): a new `EmailFailureLog` (written from `email.service.ts`'s existing catch block) surfaces recent send failures per sender, plus Mongo/Firebase-Admin connectivity and per-sender SMTP-configured status.
- **Rate-limit / abuse monitoring.** A new `RateLimitHit` collection is written only when a request is actually throttled (event-driven, since Vercel serverless spreads `express-rate-limit`'s in-memory store across instances) — aggregated by limiter+path over the last 24h in `/admin/ops-health`'s second section.
- **Broadcast/announcement tool.** `/admin/broadcast` (Servant-only) publishes a single active announcement; public `GET /api/announcements/active` feeds a new dismissible `AnnouncementBanner` in the main app (per-viewer localStorage dismissal).

## v5.27.0 — Admin domain split, zikr request overhaul, new-user zero-states — 2026-09-17

### Added

- **Admin panel: Servant + 2 domain-scoped Ansars.** `AdminAccount.ansarDomain` (`'sadaqah' | 'general'`) plus a new `requireDomain` middleware scopes each Ansar to exactly one operational area — `sadaqah@bustandeen.com` for donation review, `ansar@bustandeen.com` for everything else (zikr requests, etc.). The Servant bypasses domain checks entirely. The existing `ansar@bustandeen.com` account is auto-backfilled to `ansarDomain: 'general'` on deploy. Manage Ansars UI now has a domain picker when creating a new Ansar. Email sender identity (`sadaqah` vs `ansar` "from" name) is now fixed per route/domain instead of derived from the acting admin's role — fixes a bug where a Servant approving a zikr request sent under the wrong identity. Each sender can optionally read dedicated `SADAQAH_SMTP_USER/PASS` / `ANSAR_SMTP_USER/PASS` env vars if real separate mailboxes are provisioned later, falling back to the shared mailbox otherwise.
- **Zikr: self-add replaced with admin-reviewed requests.** Users can no longer add a zikr straight to their own practice list unreviewed — the ZikrCounter page's "Add Custom Dhikr" now submits to the existing `ZikrRequest` review pipeline (same as Settings), with only the name required. Added a simple "want audio recitation?" yes/no signal (`ZikrRequest.wantsAudio`), non-blocking duplicate detection (normalize + Levenshtein match against the library and other pending requests, surfaced as a warning + "reject as duplicate" quick action on the admin review card), and a `category` field on `GlobalZikrLibraryItem` reusing the curated library's own 6 categories (defaults to "Uncategorized"). Settings' Community-suggested section now groups by category instead of one flat list.
- **Zikr request email threading.** A new submission-confirmation email now goes to the requester immediately (previously only an internal admin-notify email existed). Approve/reject emails thread against it via `In-Reply-To`/`References` (mirrors the existing Donation email threading), and the approval email links directly to the requester's new library entry.
- **New-user zero-states.** Home badges, the zikr StreakCard, the trend chart, and the 365-day heatmap now show encouraging placeholder copy instead of raw zeros/flat charts for a confirmed brand-new user (zero lifetime zikr count) — an existing user's honest "0 done today" is untouched.

### Fixed

- **`DEV_AUTH_BYPASS` hardened** with a second independent guard (`!process.env.VERCEL`) so a misconfigured preview/staging deploy can't silently disable auth via one bad env var alone.
- **ZikrCounter "Add Custom Dhikr" modal no longer clips on mobile** — the card now has a max-height with internal scroll, matching the page's own "Manage my list" modal, so Save/Cancel can no longer be pushed off-screen.
- Removed the Import/Export buttons from the zikr "Manage my list" modal — they only ever served the free-form self-add path that's now gone.

### Changed

- Zikr Settings' non-destructive "Reset counters" relabeled **"Start fresh"** with clearer copy; the hard-delete danger-zone entry in Settings deliberately keeps its sober "All zikr data" label.

## v5.26.0 — Prayer UX polish: Bengali names, dual Isha window, kaza shortcuts, end times — 2026-09-16

### Added

- **Prayer names now follow the UI language.** The LiveClockCard's "current" and "next" prayer labels were hard-coded in English regardless of the selected language. They now use the same translation keys as the rest of the prayer-times page, so Bengali users see বর্তমান: ফজর / পরবর্তী: যোহর instead of English.
- **Dual Isha window display on the Prayer Times timeline.** When viewing before Fajr (e.g. 4 AM), Isha's timeline card now shows two lines: the primary end time is Islamic midnight (best), and a smaller secondary line shows the absolute window close (Fajr) — so users know both the recommended cutoff and the final deadline. The timeline's "active now" badge also lights up for both Isha and Tahajjud simultaneously during that window.
- **Salat Tracker prayer cards show end times.** Each prayer card now shows `start → end` beneath the card header. Isha shows two end times: Islamic midnight (best) and the next Fajr (final window close), matching the Prayer Times page.
- **Kaza quick-mark chips in the debt panel.** The expanded kaza-debt section now shows a row of clickable date chips for recent days that have at least one missed prayer (incomplete count < 5). Each chip navigates directly to that day's tracker, removing the multi-tap calendar drill-down. A "Show more / Show fewer" toggle expands to up to 3 rows. Chips come from the 90-day calendar data already fetched — no extra API calls.
- **"How it works" now explains Ayatul Kursi auto-counting.** The "How it works" legend section in the Salat Tracker settings accordion now includes an explicit paragraph explaining that tapping the Ayatul Kursi toggle (in ▾ Details) auto-counts 1 recitation in the dhikr log, the same way Tasbeeh does, and that un-tapping reverses it.

### Fixed

- **Before-Fajr Tahajjud window not shown as active.** `buildTimeline` computed the Tahajjud window from today's Isha time (which is still in the future at 4 AM), so the `now >= tahajjudStart` check was always false. Fixed by detecting `now < times.fajr` and recalculating the Isha/Tahajjud window from yesterday's prayer times when in the pre-dawn window.

### Changed

- **Privacy page contact email changed to `ansar@bustandeen.com`** (the app's dedicated communication address). The contact paragraph text was also rewritten in both English and Bengali.

## v5.25.1 — Admin account self-heal, single admin entry point, cross-tab session — 2026-09-14

### Fixed

- **Deleting and recreating an admin's Firebase account locked them out entirely.** Firebase never reuses an account's internal ID, even for the same email — recreating `istiak@bustandeen.com` gave it a brand-new ID that no longer matched the `AdminAccount` row created at bootstrap, so a correct password still got rejected as "not a registered admin." `requireAdminAuth` now falls back to a verified-email match and re-links the existing row to the new ID automatically, instead of requiring a manual database fix.
- **The admin panel required signing in separately for every single tab.** The isolated admin Firebase session was deliberately session-only (didn't outlive a tab), which in practice meant re-entering a password every time a Servant/Ansar opened a new tab or reloaded. Switched to persistent (local) sessions — the isolation from a regular app account was never about session length, only about not sharing state with the main app's own login.

### Changed

- **One "Admin Panel" link instead of two separate deep links** in the profile dropdown ("Sadaqah Admin" / "Zikr Requests Admin" → one link to `/admin`). Both looked like shortcuts into the admin panel but neither skipped its separate sign-in, which was confusing rather than convenient.

## v5.25.0 — Admin panel rebuilt around real Servant/Ansar accounts — 2026-09-14

### Fixed

- **Security incident: an Ansar's "Home" click landed on the Servant's dashboard.** The admin panel's login (a shared password + custom session token, shipped v5.23.0) had no connection to Firebase at all, but `/admin/*` pages still rendered under the main app's `<Navbar/>`, whose logo goes to `/` — which shows whichever regular Firebase user happens to be cached in that browser's normal session, unrelated to who's actually signed into the admin panel. Fixed at the root: the admin panel now has its own isolated chrome and its own isolated Firebase identity (see below) — it's structurally impossible for one admin's session to leak into another's view.

### Changed

- **Two real, individually-revocable admin roles: Servant and Ansar** (not "admin/owner" — named per the site's own terminology). Servant (`istiak@bustandeen.com`) has full operational access, including managing other admin accounts. Ansar (`ansar@bustandeen.com`) has routine review access only — verify/reject sadaqah donations, approve/reject zikr requests — no deletes, financial edits, user list, or account management.
- **Admin auth is now real, individual Firebase accounts** (no more one shared password for every admin), verified server-side and checked against a new `AdminAccount` database collection — the actual source of truth for who's an admin and which role they hold. Deactivating an account revokes access immediately.
- **The Servant can add any number of future Ansars from inside the panel itself** (new "Manage Ansars" page) — no env vars or redeploys needed after the very first setup.
- **New Servant-only user directory** (`/admin/users`) — searchable, paginated — with the existing welcome-email backfill tool moved here from the Sadaqah page.
- **Admin sign-in now runs on its own, isolated Firebase app instance on the client**, entirely separate from a regular user's own app session, and the admin panel never again shares a page with the main app's Navbar/Footer.
- **Review emails sent by an Ansar now show as "Bustandeen Ansar"** in the recipient's inbox instead of "Bustandeen," so a donor or requester can tell who actually handled their case.

See `TODO-v3.md`'s "Admin panel rebuild — Servant/Ansar roles" section for the larger researched feature backlog (audit log, feedback inbox, donor analytics, etc.) intentionally left for a future session.

## v5.24.0 — Kaza debt race-condition fix, salat trend chart corrections — 2026-09-14

### Fixed

- **Kaza debt could be silently multiplied.** `ensureCaughtUp` read `lastAccrualDate`, computed which past days needed sweeping, did the work, then wrote `lastAccrualDate` back as two separate non-atomic steps. The frontend fires several GET endpoints in parallel on one page load, so concurrent calls would each read the same stale `lastAccrualDate`, independently recompute the same days to sweep, and each apply its own `$inc` — reported directly: 2 real missed Maghrib showing as 4, 1 missed Isha as 3, and a manual correction reverting because a still-in-flight racing request landed after the edit. The same race could also crash a request outright with a 409 duplicate-key error. Fixed with an atomic compare-and-swap claim so only one of several concurrent callers ever processes a given day; verified with a test that fires 8 concurrent requests and confirms the total is never multiplied (and reproduced the bug by temporarily reverting the fix before confirming it).
- **Salat trend charts appeared to have nothing for "today."** The Mosque Attendance Trend and Kaza Debt charts both bucket by week once the window is 14+ days, labeling each bucket only with its start date — the bucket covering today (whose window ends today) was always labeled several days in the past. Both charts now show the full date range (or single date, in daily mode) on their last bucket.
- **Prayer Calendar heatmap couldn't tell "no data" from "logged, nothing done."** Its "does this day have data" check compared a cell against the very array it came from, so it was always true — every day with no log row at all (including before the account existed) rendered as a bright red "0 completed" cell. The backend now reports `logged: boolean` per calendar day and the frontend uses that instead.

### Added

- **A "how to read this" (ⓘ) button on every trend/chart on the Salat Analytics page** — none previously explained what they measure or how the time window is bucketed.
- **Show/hide toggle on the admin login password field**, matching the regular sign-in page.

## v5.23.0 — Direct admin login with roles, welcome email from Istiak — 2026-09-13

### Fixed

- **Admin panel login/kick-back bug.** `signAdminSessionToken` silently signed with a fallback empty-string secret when `ADMIN_SESSION_SECRET` was unset, so a login could "succeed" and show the dashboard, but the very first API call then correctly failed verification and got kicked back to the login screen. Signing now throws immediately on a missing secret instead of issuing a token nothing can verify.
- **Sadaqah rejection email subject read like a thank-you.** `RECEIVED_SUBJECT` ("We received your sadaqah — JazakAllahu khayran") was reused verbatim for every reply in the thread, including rejections. The subject is now outcome-neutral ("Your sadaqah submission — Bustandeen"); the thank-you wording stays in the received email's body, where it's actually true. Threading (same subject for every reply in a donation's conversation) is otherwise still correct practice and unchanged.

### Changed

- **The admin panel no longer requires signing in as a normal app user first.** Replaced the old "Firebase login on the ADMIN_EMAILS allowlist, then a panel password" flow with a direct email+password login (`POST /api/admin/auth/login`) that has zero dependency on Firebase accounts — `requireAdminAuth` is now the only gate on every `/api/admin/*` route.
- **Two-tier admin roles.** `ADMIN_OWNER_EMAILS` (istiak@bustandeen.com) can delete records, edit financial stats, and trigger bulk operations; every other admin (ansar@bustandeen.com) gets the full day-to-day review workflow (verify/reject a donation, approve/reject a zikr request) but not those — enforced server-side via `requireOwnerAdmin`, with the Sadaqah admin UI hiding owner-only controls for a non-owner session.
- **Welcome email now sends from istiak@bustandeen.com**, not the shared sadaqah@ mailbox, with rewritten content: a short personal intro, links to About/Privacy, and a real sign-off. `email.service.ts` supports multiple named senders (each with its own SMTP credentials, since Zoho requires that) to make this possible.

### Added

- **One-time welcome-email backfill** for accounts that predate the welcome-email feature — owner-triggered only (`GET`/`POST /api/admin/users/welcome-backfill`), tracked via `User.welcomeEmailSentAt` so it never double-sends.

## v5.22.0 — Admin panel gate, zikr request review, kaza-debt fix — 2026-09-13

### Added

- **Second-factor admin panel password.** Being a Firebase account on `ADMIN_EMAILS` used to be the entire admin bar. Every `/api/admin/*` route now also requires a short-lived session token from `POST /api/admin/auth/verify-password` (`ADMIN_PANEL_PASSWORD`/`ADMIN_SESSION_SECRET`), and every admin page is gated behind a password prompt (`AdminGate`) that mints and holds that token in `sessionStorage` for the tab.
- **Zikr/dua suggestions now go through admin review.** The Zikr Library's "add your own zikr" form no longer creates a type directly — it submits a request (`ZikrRequest`), emails the review inbox (`ansar@bustandeen.com` by default), and shows a "we'll review it soon" message. A new `/admin/zikr-requests` panel lets an admin correct the submitted fields, edit a prefilled thank-you/decline email (same draft-then-send pattern as the Sadaqah admin), and approve or reject. Approving writes to a new `GlobalZikrLibraryItem` collection the frontend merges live into the library (`GET /api/zikr/library`) — no redeploy needed for a new entry to show up. The requester gets a one-time dismissible "we added it" card plus the admin's email.
- **Audio preview in the Zikr Library.** Any curated or community-suggested item with a recording now shows a small listen/stop button, so users can hear it before adding it to their counter.
- **Welcome email on first sign-in.** A new account's very first successful `/api/auth/verify` now sends a warm welcome email including a hadith on consistency in good deeds.

### Fixed

- **Kaza (missed-prayer) debt could get permanently stuck.** The day-rollover sweep counted a never-opened past day as owed but only persisted `missed` into the log if a row already existed for that day. Marking that prayer done afterwards then started from a fresh `pending` entry, so the debt counter's decrement never fired. The sweep now creates the log row so a later edit is seen correctly.
- **Zikr analytics streak card was crowded with always-visible text.** The grace-day paragraph and the 4-bullet "How Streaks Work" block are now collapsed behind a single "How streaks & grace days work" toggle.
- **The "Change" label next to the zikr counter's title was replaced with an icon-only caret button** — same underlying picker, less visual clutter next to the title.
- **Several zikr audio files were assigned to the wrong dhikr.** Sayyidul-Istighfar and Durud Ibrahim had swapped recordings; the four-beloved-words dhikr and the long-form "Astaghfirullahal-Azim" both had audio confirmed to be the wrong recitation and had their (incorrect) mapping removed until a correct recording is available.
- **A long list of bookmarked Quran verses forced scrolling past every earlier surah.** Each surah now renders as a collapsed summary card (number, name, saved count) that expands on tap, with the Arabic text fetched only for the surah actually opened.

## v5.21.1 — SEO pages: language switcher, interactive Hijri converter, broken-link fixes — 2026-09-12

### Added

- **Language switcher on every SEO page** (`/prayer-times/{city}`, `/qibla/{city}`, `/ramadan-calendar/{city}/{year}`, `/duas`, `/adhkar/morning|evening`, `/hijri-date-converter`) — v5.21.0 shipped real en/bn/ar content for these but no on-page way to switch between them, so a visitor could only reach the other languages by hand-editing the URL. `Layout.tsx` now renders EN/বাং/عربي pills that carry you to the equivalent page in that language.
- **`/hijri-date-converter` is now an actual converter.** It previously only displayed today's date — no input, nothing to convert. Now: a live Gregorian→Hijri date input, a live Hijri→Gregorian day/month/year picker, and a moon-sighting ±1 day adjustment control shared with the app's own `bustandeen_hijri_offset` setting (`utils/islamicCalendar.ts`) — a choice made here carries over to the app's own Hijri-date display and vice versa. New `hijriToGregorian()` in `src/seo/utils/calc.ts` (same scan-outward-from-an-estimate technique as the existing `ramadanRangeForHijriYear`, since the Umm al-Qura calendar's month lengths aren't reducible to a closed-form formula).

### Fixed

- **Several SEO-page nav links pointed at pages that don't exist.** The site wordmark and "Home" breadcrumb used `langPath(lang, '/')`, which for bn/ar produced `/bn/` or `/ar/` — routes that were never registered (404). The "Prayer Times"/"Qibla Direction" breadcrumb category links had the same problem pointing at the live app's (English-only) `/prayer-times` and `/qibla` pages. The "Ramadan Calendar" breadcrumb pointed at a `/ramadan-calendar` index page that was never built, for any language. All fixed: site-wide links always go to `https://bustandeen.com/`; the two live-app category links stay unprefixed; the Ramadan Calendar breadcrumb is now a plain (non-broken) label since there's no index page for it to link to yet.

## v5.21.0 — Programmatic SEO: prayer times, qibla, Ramadan calendar, du'a library by city — 2026-09-12

### Added

- **Static-site-generation pipeline.** The app has no SSR (client-only SPA), so the new pages below needed real pre-rendered HTML to be crawlable and to produce correct link-preview cards — not just client-side meta tags. A new isolated `frontend/src/seo/` tree (no Zustand/Firebase/React Query — SSR-safe by construction) is rendered via `react-dom/server` in `scripts/prerender.mjs`, chained into `vite build` alongside a dedicated `vite.ssr.config.ts`. React Router takes over client-side navigation on top of the static output once the app bundle loads.
- **~1,450-city dataset** (`scripts/build-cities.mjs`), built from `all-the-cities` (GeoNames) + `geo-tz`, tiered by country so coverage favors real search intent — a low population bar for Muslim-majority countries and India, a higher bar for known diaspora hubs, and only major global cities elsewhere.
- **`/prayer-times/{city}` and `/qibla/{city}`** — 1,445 cities × en/bn/ar, cross-linked to each other, to `/ramadan-calendar` for the same city, and to the live in-app trackers.
- **`/ramadan-calendar/{city}/{year}`** — full day-by-day Imsak/Iftar table for the current Hijri year's Ramadan, computed via `adhan` + the existing Hijri-detection technique from `islamicCalendar.ts`; the Gregorian year in the URL rolls forward automatically on each rebuild.
- **`/duas/{situation}`** — 15 new situational du'as (travel, illness, anxiety & grief, exams, anger, hardship, entering/leaving home, entering the masjid, rain, seeking forgiveness, waking up, before sleep, before/after eating) and **`/adhkar/morning`, `/adhkar/evening`** — new curated content, every Arabic text/hadith citation checked against sunnah.com and quran.com before being added, same verified-reference discipline as `SPECIAL_DAYS` in `islamicCalendar.ts`.
- **`/hijri-date-converter`.**
- Real Arabic content and RTL layout for all of the above (`src/seo/locales/chrome.ts`), scoped to just these new pages — kept separate from the app-wide `i18n.ts`, which stays en/bn until the larger Arabic/RTL rollout (tracked separately in `TODO-v3.md`).
- `hreflang` (en/bn/ar + x-default) and Schema.org JSON-LD (`BreadcrumbList`, `FAQPage`, `WebPage`) on every generated page; a `sitemap-index.xml` plus 6 category sitemaps generated from the same route list that builds the pages, so they can't drift out of sync.

### Fixed

- **`og-image.jpg` still read "Ihsan" in the actual pixels** after the rebrand — the shared-link preview on WhatsApp/Messenger/etc. was showing the old name even though every text-based SEO surface already said Bustandeen. Regenerated from a checked-in SVG template (`scripts/generate-og-image.mjs`) so it's reproducible if the brand line ever changes again.
- **`robots.txt`'s `Disallow: /ramadan` was a prefix match**, so it accidentally also blocked the new `/ramadan-calendar/*` pages. Split into `Disallow: /ramadan$` + `Disallow: /ramadan/` so only the private live tracker stays blocked.
- **Sadaqah public page showed unique-donor count, not total donations.** "People who have given" counted distinct emails, undercounting real generosity since one person can give more than once or on behalf of others. Now shows `totalVerifiedCount` (total verified donations), relabeled "Donations given."

## v5.20.1 — Fix: friendlier fallback on /auth/action — 2026-09-12

### Fixed

- **`/auth/action` showed an alarming "Invalid Link" error when Firebase's own hosted action page intercepted the email link before `mode`/`oobCode` ever reached our branded page** (confirmed via a generated verification/reset link: both route through `firebaseapp.com/__/auth/action` first, whose own "Continue" link drops those params). The action had usually already completed there by the time this showed. The no-code fallback now says the link didn't carry what's needed and suggests signing in, with a Sign In button alongside Go Home, instead of implying something failed. This does not fix the underlying routing — that needs a Firebase Console change (Authentication → Templates → "Customize action URL" set to `https://bustandeen.com/auth/action` for both Email verification and Password reset) — tracked separately.

## v5.20.0 — Sadaqah: contributor count, cleanup tooling, cost ledger — 2026-09-12

### Added

- **Admin: delete a donation entry.** `DELETE /api/admin/sadaqah/:id` permanently removes an erroneous/test entry, reversing its stats impact first if it had been verified — for cleaning up test data or mistaken submissions, not a donor-facing action. Two-click inline confirm in the "All submissions" table (click once to arm, again to actually delete), replacing an earlier `window.confirm()` draft that didn't fit this app's own in-UI confirmation style.
- **Admin: internal cost ledger.** New `SadaqahExpense` model + `GET/POST/DELETE /api/admin/sadaqah/expenses[/:id]` — a simple itemized record (date, amount, description) of what the project actually spends, separate from and feeding into the existing quarterly "spent" aggregate on the public page. Admin-only, never shown publicly.

### Changed

- **Public page shows contributor count, not a money figure.** `/sadaqah`'s "Received so far" (a BDT amount) is now "People who have given" — a count of distinct donors (by email; someone giving twice still counts once), computed via `Donation.distinct('email', {status:'verified'})`. Showing raised amounts wasn't the right framing for sadaqah.

## v5.19.0 — Sadaqah: customizable emails, single-thread replies, visibility — 2026-09-12

### Added

- **Fully editable admin emails.** Clicking Verify or Reject no longer sends immediately — both open the same prefilled, editable textarea (a new `GET /api/admin/sadaqah/:id/email-draft?type=verified|rejected` endpoint generates the draft from the real donation data) so the admin sees and can change the exact wording before anything goes out. The verified draft now includes a plain-text payment-details block (amount, transaction ID, method, date) as a stand-in for the signed PDF receipt planned for later.
- **Single email thread per donation.** Previously each donation produced two or three separate email threads in the donor's inbox (received / verified / rejected). Every donation now gets a deterministic Message-ID at submission time (`Donation.emailMessageId`); the verify/reject emails set `In-Reply-To`/`References` against it and reuse a `Re: ...`-prefixed subject, so Gmail/Outlook group all of a donation's emails into one conversation.
- **Sadaqah visibility, kept low-key.** A "Sadaqah" link now sits in the profile dropdown right above Sign Out (visible to every signed-in user, not just admins) and near the bottom of the Landing page for guests — moved out of the site-wide footer, which was too easy to miss. A once-a-day Friday reminder (`SadaqahFridayReminder.tsx`) appears on Home with an inspiring line linking to `/sadaqah`, auto-dismissing after 30s and never reappearing the same day — never a permanent fixture, never forced.

### Changed

- `PATCH /api/admin/sadaqah/:id/reject` now takes `emailBody` (the full message) instead of a short `reason` fragment embedded in a fixed template; `PATCH .../verify` now requires `emailBody` too, matching the new always-edit-before-sending flow.

## v5.18.0 — Sadaqah (Donation) System — 2026-09-11

### Added

- **Public sadaqah (donation) system, Phase 1 (Bangladesh-only, bKash, manual verification).** A transparency page (`/sadaqah`) explains what contributions support and shows aggregate stats plus a quarterly spend breakdown once there's real data; `/sadaqah/donate` collects the donor's bKash transaction details (name, email, phone, transaction ID, amount, date, optional message, anonymous/public-name toggles); `/sadaqah/thank-you` confirms receipt. Framed throughout as sadaqah jariyah — no tiers, no feature-gating, donor names default to private.
- **Admin verification dashboard** (`/admin/sadaqah`, gated by a new `ADMIN_EMAILS` allowlist checked against the Firebase token — no DB role field needed for a single-admin tool): a pending queue with inline Verify/Reject, a filterable/paginated history table, and a quarterly-breakdown editor (add/edit/delete) that feeds the public transparency page.
- New backend: `Donation` (partial-unique index on `transactionId`, scoped to pending+verified so a rejected submission's real TrxID stays resubmittable) and `DonationStats` models; `/api/sadaqah/*` (submit, stats, config) and `/api/admin/sadaqah/*` routes; the app's first backend-originated email capability (Nodemailer + Zoho SMTP, a generic transport reusable beyond sadaqah) sending received/verified/rejected notifications — awaited before the response returns, and fails silently (logged, not thrown) if unconfigured.
- `isAdmin` now exposed on `/api/auth/verify` and `/api/user/me` (computed live from `ADMIN_EMAILS`, never stored) so the frontend can gate its own UI instead of just reacting to 403s.
- New env vars: `SADAQAH_BKASH_NUMBER`, `SADAQAH_NAGAD_NUMBER`, `ADMIN_EMAILS`, `ZOHO_SMTP_HOST`, `ZOHO_SMTP_PORT`, `ZOHO_SMTP_USER`, `ZOHO_SMTP_PASS`.

## v5.16.0 — Hifz: read-before-you-memorise step — 2026-09-11

### Added

- **A dedicated reading step before an āyah enters the SRS queue.** Memorising an āyah you have never actually read was backwards — both "Start memorising" (the sequential cursor) and the manual surah/āyah picker now open a "Read before you memorise" modal (`HifzLearnModal.tsx`) showing the full, unmasked Arabic, transliteration, and translation (the user's selected edition(s), same as the Quran reader) before the āyah is added as a `HifzEntry`. Only "I've read it — start memorising" actually adds it; "Not yet" closes the modal with no side effects. The existing recall/review modal (`HifzReviewModal.tsx`, masked-text self-testing) is unchanged and deliberately stays translation-free — reading and recall are now two distinct, correctly-ordered steps.

### Changed

- No changes to the analytics/heatmap/totals section of the Hifz tab — left as-is per explicit direction that the current level is sufficient.

## v5.15.0 — Hifz (memorisation) tracker — 2026-09-11

### Added

- **New Hifz tab in the Quran section** (`/quran/hifz`), alongside Khatam/Read/Listen/Saved/Analytics. Lets you track Quran memorisation with real spaced repetition instead of just a reading log.
- **Per-āyah SM-2 spaced repetition.** Starting to memorise an āyah creates a `HifzEntry` (new → learning → consolidating → solid, derived from the SM-2 interval). Each recall attempt is self-assessed as Easy / Hesitant / Forgot, which drives the next review interval and ease factor — a "Forgot" demotes the āyah back into `learning` without discarding that it has been attempted before (it never regresses to `new`, which is reserved for an āyah that has literally never been reviewed).
- **Two independent daily targets** — new memorisation count vs. revision count — each with its own progress bar and a streak that uses the same single-day-grace rule as the Quran/zikr streaks.
- **Sequential "add next āyah" cursor**, mirroring the existing khatam bookmark pattern, plus a manual surah/āyah picker to memorise out of sequence.
- **Due-for-revision queue** — everything due today and not yet `solid`, oldest-due first — opens a recall session per āyah with progressive word-masking (a hint slider from fully hidden to fully revealed, plus tap-to-reveal individual words) before asking for a self-assessment.
- **Weak-spot heatmap** across every surah the user has started, colored by strength (share of `solid` entries), plus a totals row (new/learning/consolidating/solid counts).
- Undo for a mistaken add (per-entry remove with confirmation), and a "Hifz" section in Settings → danger zone (wipe all Hifz data, or just restart the add-next cursor) matching every other feature's data-management pattern.
- New backend: `HifzEntry`, `HifzProfile`, `HifzLog` models; `hifz.service.ts` (SM-2 scheduling); `/api/hifz/*` routes. Wired into account deletion (`user.service.ts`) alongside every other feature's data.

## v5.14.2 — CI fix: timezone-aware social summary fallback — 2026-09-11

### Fixed

- **`/api/social/summary` and `/api/social/noor` computed "today" from the plain server UTC date when the client omitted the `today` query param**, ignoring the `timezoneOffset` the same request already carried — inconsistent with the rest of this service, which is timezone-aware throughout. The real frontend always sends `today` explicitly, so this never affected production traffic, but it made `tests/cyclePartnerSync.e2e.test.js` genuinely flaky: for several hours around the UTC day boundary (e.g. any UTC+6 run between 18:00–23:59 UTC), the fallback's date disagreed with the date used to start the test's cycle, so a friend's `onCycle` flag read `false` when it should have been `true`. Switched both fallbacks to the existing timezone-aware `getTodayString()` helper. Verified: full backend suite (153 tests) passes, including the two that were failing in CI.

## v5.14.1 — UI/layout fixes — 2026-09-11

### Fixed

- **Home showed 0/5 prayers despite the day being fully prayed.** The Home dashboard's salat card queried the plain civil date instead of the user's fajr-to-fajr tracking day (unlike SalatTracker itself, which already gets this right) — so between midnight and the next Fajr, it silently rolled onto a new, empty civil day while the still-open tracking day (with all 5 prayers logged) stayed one date behind. Now matches SalatTracker's own definition of "today."
- **Profile avatar could be clipped off-screen on mobile.** On pages that show more nav content (Friends, which always displays both Noor badges), the navbar's right-hand cluster (language toggle, Noor badges, avatar) could exceed the viewport width — and since the app deliberately hides horizontal overflow site-wide, the profile menu button was silently clipped away with no way to reach it. Raised the all-time-Noor-badge breakpoint from 360px to 640px and trimmed some padding, verified down to 320px-wide devices.
- **Quran settings drawer's close button was hidden behind the navbar.** The drawer was rendered inline inside a page wrapper that creates its own (lower) stacking context, so its z-index could never actually win against the navbar above it. Portaled it to `<body>`, matching every other settings drawer (Salat, Zikr, Prayer Times) in the app, which already did this.
- **Salat tracker's calendar toggle could be squeezed to invisible on mobile.** It sat alongside 7 equal-width day cells with nothing protecting its own width; gave it `shrink-0` so the day cells compress first instead.
- **Āyah share card's Download/Copy/Share buttons could overflow their own box on mobile.** A three-button row with icon+label side by side didn't leave enough width for text at narrow modal sizes, so the label wrapped to a second line that rendered outside the button. Switched to icon-over-label buttons, which can't overflow regardless of column width.
- Incidentally found and fixed the demo-mode banner (`z-90`) sitting above _every_ modal and settings drawer in the app, including the ones above — lowered it to sit correctly between the navbar and modal backdrops.

## v5.14.0 — Āyah Card Copy-to-Clipboard — 2026-09-11

### Added

- **Copy button on the āyah share card.** Alongside Download (and Share, on devices with a native share sheet), a Copy button writes the generated card straight to the OS clipboard via the Clipboard API — paste it directly into WhatsApp, Messenger, or anywhere else without a download round-trip first. Only shown where the browser actually supports writing images to the clipboard (a secure context with the Clipboard API); falls back to Download/Share elsewhere.

### Fixed

- Share and Download previously ran as two independent "busy" actions sharing one loading flag, so clicking one showed a spinner on both buttons. Each action (Copy/Download/Share) now tracks its own busy state.

## v5.13.0 — Shareable Āyah Photo Card — 2026-09-11

### Added

- **Shareable āyah photo card.** A "Share as image" button in the Quran reader's ayah controls and on each saved bookmark opens a preview of a generated 1080×1080 card (Arabic text, surah:āyah reference, a small Ihsan mark) with a translations picker (up to 2 of the app's existing editions, chosen per-share rather than fixed to the reader's current setting), an optional transliteration line, and 4 dark-first card styles (Emerald, Gold, Midnight, Slate — the choice is remembered for next time). Uses the Web Share API on supporting devices (straight to the native share sheet, with a separate explicit Download button alongside it) or a single Download button as the fallback everywhere else — those used to both say "Download" and do the exact same thing when the native share sheet wasn't available; now only one button shows in that case.

## v5.12.1 — 2026-09-11

### Fixed

- **Rayhanah's "🌿 Fertile window" title read clinical in Bengali.** "উর্বর" is dictionary-correct for "fertile" but carries an agricultural/clinical connotation (as in fertile soil), not how this is naturally described. Changed to "গর্ভধারণের উপযুক্ত সময়" (the natural phrasing a Bengali speaker would actually use).

## v5.12.0 — Natural-Language Logging & Weekly Muhāsabah — 2026-09-10

### Added

- **Natural-language logging.** A "Quick log with a sentence" entry on Home ("Prayed fajr in jamaah, read 5 pages, 100 istighfar") lets Naseeh parse a free-text note into a structured salat/dhikr/Qur'an log. Nothing is written until you review an editable preview (remove a wrong entry, adjust a count) and confirm — the parse step never touches your data by itself. Page counts convert to an ayah estimate (flagged "approximate") since the app tracks Qur'an reading in āyāt.
- **Weekly muhāsabah report.** A new, distinct card on Home (separate from the existing Naseeh weekly recap) pairs a short AI-written self-accounting — one thing that went well, one that slipped, one concrete suggestion, always framed as reflection rather than judgement — with a verified āyah or hadith. The reference is never AI-generated: it's picked from a small hand-verified corpus and rotates weekly, with Qur'an text fetched live from the same verified source the Qur'an reader already trusts.
- **Salat correlation insights.** Salat Analytics now shows how your Isha time relates to catching Fajr the next morning ("87% on time when Isha is before 11pm vs. 41% after"), computed entirely from prayer times already logged — no new logging step required. Only appears once there's enough history (5+ days in both buckets) to say something meaningful.

### Fixed

- **The "Enable Naseeh" toggle didn't actually persist.** Settings' AI toggle wrote straight to a local flag and fired a save request that always came back "success" — but the field wasn't in the update endpoint's accepted list, so it was silently dropped before ever reaching the database. The toggle looked "on" indefinitely while every AI feature's real, server-side gate stayed off, so a user who'd switched it on was quietly getting zero AI value from any Naseeh feature. Fixed the endpoint to actually accept and persist the field.
- **Duplicate React key** in the shared "Naseeh is thinking" loader (two dots shared a color-based key) — same bug class as the CycleGuidance one fixed in v5.10.0, spotted live while testing the features above.

## v5.11.0 — Rayhanah Depth & More Translation Fixes — 2026-09-10

### Fixed

- **Rayhanah cycle page and analytics page were substantially untranslated in Bengali.** The Garden of Light checklist, mood/symptom/flow chips, the adhkār-garden du'a descriptions, ghusl steps, and the pre-period symptom-pattern labels all had `t()` calls already wired to the right keys — the Bengali (and in a few cases English) locale entries themselves were simply never added, so every one silently fell back to raw English text. Added ~50 missing keys across both locales.
- **Numbers throughout the cycle and cycle-analytics pages stayed in Latin digits in Bengali mode** ("Day 3" instead of "দিন ৩", stat tiles, calendar day numbers, percentages). Wired in `formatLocaleNumber()` (already used elsewhere in the app) for raw JSX-rendered numbers, and adopted i18next's built-in `{{value, number}}` interpolation format for numbers embedded in translated sentences — both correctly render Bengali-Indic digits now. Also fixed a genuine regression caught while doing this: two Home-page keys (`ramadanDay`/`ramadanIn`) already pre-formatted their values before interpolating, so adding the new format hint there double-processed them into "NaN" — reverted those two specifically.
- **Same missing-key gap on the Fasting Analytics stat tile** ("Mon/Thu streak" showed in English even in Bengali) — added the missing keys while touching this page for the new streak stat below.

### Added

- **Best-ever Mon/Thu fasting streak.** Fasting Analytics only ever showed the _current_ streak; added a "Best Mon/Thu streak" stat computed from the full fast history (longest unbroken run, not just the trailing one from today).
- **Rayhanah: discreet mode.** A new toggle (Settings on the Rayhanah page) that swaps the home-screen banner and nav-menu wording from explicit "🌸 Rayhanah day N" language to a neutral "🍃 Wellness mode" for a shared-device or over-the-shoulder scenario. The Rayhanah page itself is unaffected once opened — this only changes ambient, at-a-glance surfaces.
- **Rayhanah: pregnancy mode.** A status + due-date toggle that suspends period predictions (which would otherwise be actively wrong during pregnancy) and shows a week count instead. Deliberately does **not** touch salat/fasting exemption logic — pregnancy alone doesn't excuse worship, so that stays exactly as it was.
- **"iOS & Android apps coming soon" note** moved from the footer (shown on every page) to the landing page only, where it's actually relevant to a prospective new user.

## v5.10.0 — Naseeh Speaks Bengali — 2026-09-10

Reported by a sister using the app during her period: the Rayhanah cycle page showed untranslated English text in an otherwise-Bengali page. Root cause: Naseeh (the AI companion) never knew which language the UI was in, so every AI reply — cycle guidance, weekly recap, mood comfort, streak coaching, fasting companion — always came back in English regardless of the app's language setting.

### Fixed

- **Naseeh now replies in the app's actual language.** The frontend now tells the backend which language the UI is showing (a new `X-App-Language` header), and every AI feature honors it — cycle-phase guidance, weekly worship recap, mood comfort, streak coaching, the fasting companion, and monthly activity insights. Includes matching Bengali fallback text for when the AI call itself fails, so a Bengali-reading user never sees a stray English sentence from either path.
- **The output guardrail now also catches Bengali-script violations.** The hadith/verse-citation/ruling-language filter was English-only — a reply in Bengali could contain a citation or ruling word (বুখারী, হারাম, সূরা...) and sail straight through unfiltered. Added the equivalent Bengali patterns so the safety guarantee holds regardless of reply language.
- **Bengali translation used "মাফ" (forgiven/pardoned) for the Rayhanah "excused" state** (salat/fasting lifted during a cycle) — a word that reads as if something needed forgiving, rather than a legitimate exemption. Replaced with "অব্যাহতি" (exemption) throughout; left every doctrinally-correct "sins forgiven" (গুনাহ মাফ) usage elsewhere untouched.
- **Duplicate React key** in `CycleGuidance`'s loading-dots animation (two dots shared the same color-based key), spotted live while testing the language fix.

### Improved

- Weekly recap, streak coaching, fasting companion and monthly insight prompts now explicitly ask for specific numbers and varied phrasing instead of generic praise, addressing reports that Naseeh's messages felt repetitive.

## v5.9.1 — 2026-09-10

### Added

- **Full explanation for each tracking-day option.** An 'i' info icon on each of the three Tracking day boundary cards (Settings) opens a detail panel explaining exactly how that mode computes the boundary, what it needs (location or not), a worked example, and which trackers it does/doesn't affect — so the choice isn't just a one-line label.

## v5.9.0 — International Readiness — 2026-09-10

Prompted by a user relocating to Sweden: an audit of every time-boundary assumption in the app, plus removal of a notification feature that could never honestly serve users outside Bangladesh.

### Added

- **Configurable tracking-day boundary.** Settings → Tracking day boundary now offers three options for when your daily zikr/salat/Quran day begins: Fajr-to-Fajr (default, unchanged), plain Midnight, or the Hijri day (starts at Maghrib/sunset). Synced server-side like the Hijri date adjustment, so it follows you across devices. Fasting and the salat kaza-debt history view are deliberately unaffected — both stay civil-midnight regardless, since a fast is dawn-to-sunset of a fixed calendar date. A location-dependency nudge appears in Settings when Fajr-to-Fajr or Hijri-day is selected but no prayer location is saved yet (both need it to compute the boundary; they silently fall back to civil midnight without one).
- Landing page's "day begins at Fajr" section now mentions the new Midnight/Hijri-day alternatives.

### Removed

- **Web push notifications**, entirely. The evening-nudge categories (streak-at-risk, adhkar reminder, weekly summary) were tuned to a single fixed-UTC-time daily cron that could only ever land in "evening" for users near Bangladesh's timezone — everyone else, including the user prompting this pass, effectively never received them. Rather than half-serve international users, the whole feature is gone: subscribe/unsubscribe endpoints, the `PushSubscription` model, the daily Vercel Cron job, the Settings notification panel, and the service worker's push/notificationclick handlers. `User.timezoneOffset`/`location` (populated only for the push scheduler) are removed too.

- **PWA install prompt** on the landing page (Chrome/Edge/Android native "Install" button; manual Add-to-Home-Screen steps for iOS Safari, which has no install-prompt API).
- **Bring-your-own Groq key UX redesign.** Shows when the current key was saved ("Added on ..."), a "Change" button that no longer forces Remove-first, and a note confirming it's tied to the account (works on any device), not just the browser.

### Fixed

- **Global error boundary.** The app had zero error boundaries — any render-time crash blanked the whole page with no recovery path. Now shows a themed "Something went wrong" screen with Reload/Go Home instead.
- **Sign-in grace window too short after a long time away.** A cold/slow Firebase token refresh (new country, unfamiliar network) could take longer than the old 2-second grace window, flashing "Sign in required" at an actually-still-logged-in user. Bumped to 6 seconds with a proper loading spinner instead of a blank screen during the wait.
- **Dashboard stuck on blank data after a device wakes from sleep.** A burst of instant connection failures (OS network stack not yet reconnected) left queries stuck in an error state with nothing retrying them, since `refetchOnWindowFocus` is deliberately off. Now retries error-state queries on `visibilitychange` and `online`, without a blanket refetch that could flood the rate limiter.
- **Desktop tabs not picking up new deploys.** A long-lived desktop tab could sit on a stale build far longer than mobile, since the service worker never claimed control of already-open tabs and only ever registered once on load. Added `clientsClaim()` and an hourly + on-visibility update check.
- **Naseeh AI replies still sent with the toggle off.** `aiEnabled` was only checked per-component client-side — `ComebackNudge` never checked it at all, so opted-out users still got real AI replies from the shared key. Now enforced once, server-side, in the single function every AI feature funnels through.
- **Backup restore rejected valid v2 files.** The import controller had its own hardcoded version check that never picked up `BACKUP_VERSION`'s bump to 2, rejecting every import with a stale error.
- **Sunnah rak'ah guidance stayed open all day.** Gated on "not yet future" instead of "currently active," so Fajr's rawatib card kept showing through Isha. Now closes with the same prayer window it belongs to.

## v5.8.0 — Rayhanah Encryption & Bring-Your-Own AI Key — 2026-09-10

A privacy pass focused on Rayhanah (cycle tracking): the sharing model was already narrow, but the wellness content itself sat in plaintext — this closes that gap, plus gives anyone who wants it full control over their own AI provider.

### Added

- **Field-level encryption for Rayhanah wellness data.** Flow, symptoms, mood and Garden of Light entries are now AES-256-GCM encrypted at rest — unreadable to anyone with raw database access, not just hidden from other users. Cycle dates/type stay as they were (needed for the app's own scheduling logic, never exposed socially either way).
- **Bring-your-own Groq API key.** Settings → Naseeh AI companion now offers an optional field to paste your own free Groq key instead of using Ihsan's shared one — verified against Groq before it's saved, encrypted at rest, and never shown again once set.

### Changed

- Backup file format bumped to v2 to match the encrypted Rayhanah schema — a backup exported before this release will be rejected on import with a clear message asking for a fresh export, rather than silently reintroducing plaintext fields.

## v5.7.0 — Notifications & Manual Counting — 2026-09-08

Phase 2 (new features) begins: sound/haptic feedback for the zikr counter, a full web push notification system, and user control over auto-counting after-ṣalāh dhikr.

### Added

- **Zikr tap sound.** A short synthesized "wooden bead click" per count, toggleable in Zikr settings, off by default respecting each device independently.
- **Whole-screen tap + milestone haptics.** Full-screen focus mode is now tappable anywhere (not just the Count button); haptic pulses escalate at the 33/66/99 tasbih milestones so an eyes-free user can feel their position in the cycle.
- **Web push notifications.** Opt-in only, one master toggle per device (Settings → Notifications) with per-category control: streak-at-risk reminders, a general evening adhkar nudge, and a Friday weekly summary. Scoped to what a once-daily scheduler can honestly deliver — precise per-prayer "adhan" timing is intentionally not included yet (needs a higher-frequency scheduler). Turning notifications off fully deletes the subscription, not just a local flag.
- **Auto-count dhikr toggle (Salat Tracker settings).** Previously, tapping "Tasbeeh" or "Ayatul Kursi" after a prayer always credited the zikr counter automatically. Now optional — turn it off to just mark them as done and count them yourself via Tasbih mode on the Zikr counter.

### Fixed

- **Account deletion left push-subscription data behind.** `deleteAccount` purges every other domain but had missed the new push subscriptions collection — now included.
- **Full data export didn't include push/notification data.** The GDPR-style account export now surfaces saved timezone/location and subscription metadata alongside every other domain.

## v5.6.0 — Hardening & Trust — 2026-09-06

A full audit pass against the codebase (see `ihsan-feature-audit-2026.md`) turned up several real correctness and privacy bugs — this release fixes the ones found so far, plus ships a few small features that came out of the same investigation.

### Fixed

- **Cross-account data leak on sign-out.** The sign-out button reset the wrong zikr-store action (`reset()`, which only zeroed the currently-selected dhikr type) instead of `resetAll()` — on a shared device, a previous account's lifetime totals and custom dhikr types could survive into the next sign-in. Also closed two related gaps: the debounced local-storage write wasn't flushed immediately on sign-out, and the offline salat outbox queue wasn't cleared at all.
- **Zikr counts lost on tab close.** Pending taps sitting in the debounced sync queue could be lost if the tab closed before the next flush. Now flushed immediately via `pagehide`/`visibilitychange` with `fetch(keepalive)`.
- **Salat updates lost offline.** A network failure while marking a prayer done silently rolled back the tap with no way to recover it. Added a local outbox that queues and replays failed writes once back online.
- **Kaffārah chain broken by ḥayḍ/nifās.** The 60-day consecutive-fast requirement was treated as broken by a menstrual/postpartum interruption, contrary to the majority fiqh position that a mandatory Sharīʿah-imposed break doesn't restart the count. Now bridges the gap correctly while still resetting on an ordinary missed day.
- **Location permission required a page reload.** Granting location access from the Home page updated the stored location but not the displayed prayer-time widget until the next reload, due to a stale `useMemo` dependency. Fixed, and the flow was also redesigned: clicking "Enable Prayer Times" now goes to the Prayer Times page where GPS and manual city search are both visible before any permission prompt fires, instead of triggering geolocation directly from a single ambiguous button.
- **Duplicate streak/goal display.** The navbar showed a second streak/goal capsule on the Zikr Counter page, identical to the one already in the counter card. Removed the redundant navbar display and its backing API call.
- **Quran surah cache pressure on `localStorage`.** Cached Quran text (114 surahs × translation combinations) was competing with every other feature for the shared ~5 MB `localStorage` quota. Moved to IndexedDB with a one-time migration for existing cached data.

### Added

- **Configurable streak grace days.** The "how many missed days does a streak forgive" rule was hardcoded to 1 — now configurable (0–3) per user, in Zikr Analytics' goal settings.
- **Friend request approval.** Connecting via invite code now sends a request instead of connecting instantly — the recipient accepts or declines.
- **Invisible leaderboard mode.** A full opt-out: when on, no one — not even existing friends — sees your Noor score or stats.
- **Block/unblock.** Blocking tears down any existing friendship or pending request and silently invalidates the person's invite link (same generic error as a bad code, so they're never told they were blocked specifically).
- **Rayhanah's Garden of Light checklist is now server-synced**, surviving a device switch or cache clear instead of living only in `localStorage`.
- **Version number in the footer**, sourced from `package.json` at build time.

### Removed

- Dead code: the legacy page-based Quran reading hook (superseded by the ayah-engine reader years ago, zero remaining call sites), and unused live-counter methods on the `ZikrStreak` model (the streak has been fully derived from daily buckets for a while; these were never called).

---

## Earlier releases

Only tracked from this point forward. For history before v5.6.0, see `git log --oneline` — recent notable tags: `v5.4.0` (Turāb design refresh, full Bengali support, bigger Salat Tracker), `v5.2.0` "Shahr" (Ramadan tracker), `v5.1.0` "Waṣl" (salat/zikr/Quran cross-linking), `v5.0.0` (first "stable" milestone), `v4.11.0` (Bengali i18n framework), `v4.10.0` (PWA/installable).
