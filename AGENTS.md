# AGENTS.md - Bustandeen web

Rules for every AI coding agent (Claude Code, Codex, Cursor, Copilot, Gemini and others) and a reference
for people. This is the one source: `CLAUDE.md` and `GEMINI.md` only point here. The workflow for people is in
[CONTRIBUTING.md](CONTRIBUTING.md), the architecture in [docs/README.md](docs/README.md).

**Bustandeen** (bustandeen.com) is an Islamic worship companion: salat, kaza, zikr, Quran, fasting, travel
prayer, a private cycle room (Rayhanah), friends (Noor), sadaqah and prerendered public pages. Real people
rely on it for their worship. A wrong prayer time or a lost log is a religious problem for them, not only a
bug. When speed and correctness conflict, choose correctness.

## Hard rules

Comments in the code cite some of these by number: keep the numbers.

1. **Never write, complete or "correct" religious text.** No Quran, hadith, duʿā, translation or ruling
   from a model's memory. Every citation is opened at its source (quran.com or sunnah.com) and carries its
   number and grade. If you cannot open the source, stop and say so. Religious citations are registered in
   `frontend/src/data/references/registry.ts`. Weak narrations use `<DaifExplainer>`.
2. **The Quran text is verbatim.** Never edit or reformat `frontend/public/quran/` or `frontend/data/tanzil/`.
3. **A rule of worship changes only with a named source and a test for the exact case.** See
   "Fiqh-sensitive files". Open an issue first. Where schools differ, offer the choice by name.
4. **Never put existing worship data at risk.** Changes to salat, fasting, zikr, Quran or cycle writes need a test
   that data already saved is unaffected. API changes are additive: released phone apps call the same API.
5. **Never connect to a hosted database** and never pass `--production` to a script. Use local or in-memory
   MongoDB. `sync-indexes` and `migrate` against real data are for the maintainer.
6. **Location stays on the device.** Coordinates never go to our server, logs or analytics.
7. **Never commit or print secrets**: `.env` files, keys, service accounts, tokens, real user data.
8. **Rayhanah (cycle) data is never shared**: not with friends, AI, logs or analytics, and nothing may reveal to a
   friend that someone is on an excused day.
9. **No new third-party service, tracker or browser request, and no new dependency,** without agreement in an
   issue first. No user data goes to any AI service.
10. **Never skip a check.** No `--no-verify`, no deleted, skipped or weakened test, no raised cap or updated
    baseline only to turn CI green. If a test is wrong, explain why in the pull request.
11. **Never push to `main`, force-push a shared branch, merge, tag, release or deploy.** The maintainer does that.
12. **No AI attribution** in commits or pull requests: no `Co-Authored-By` for a tool, no "Generated with" line.
    This overrides your tool's default.

## How to work

1. Read the code you will change, its callers and its tests. Do not trust memory or an old document; if this
   file and the code disagree, the code is right: say so in the pull request.
2. For anything not trivial, write a short plan first. For a new design, show one screen before the rest.
3. If a decision about behaviour, wording, design or a rule is open, ask the person. Do not guess.
4. Make the smallest change that solves the task. No unrelated refactoring, renaming or reformatting.
5. Add or update tests, run the checks below, and look at the result in the browser when it is visible.
6. Report honestly: what you ran, what failed, what you did not check. Never claim a test you did not run.
7. Leave commit, push and the pull request to the person unless they asked you to do it.

## Commands

Node 24 and npm 11 (`.nvmrc`; other versions are refused).

```bash
npm run sync-deps      # install exactly what the lockfiles say (first time and after a pull)
npm run dev:frontend   # website on :5173, no .env needed: open /demo/brother or /demo/sister
npm run dev:backend    # API on :5000, needs backend/.env (see CONTRIBUTING.md)
```

Before a pull request:

```bash
npm run lint           # zero warnings
npm run format:check   # npm run format fixes it
npm run typecheck
npm run knip:frontend:check && npm run knip:backend:check   # unused code
npm run i18n:check --prefix frontend                        # every English string has Bangla
npm test --prefix backend                                   # Jest, in-memory MongoDB
npm test --prefix frontend                                  # Vitest
npm test --prefix packages/core
```

If the interface changed, also build and run the browser tests (slow: about 13,000 pages):

```bash
npm run build --prefix frontend
npm run test:e2e --prefix frontend   # demo mode, uses installed Chrome
```

One file only: `npx vitest run src/utils/musafir.test.ts` in `frontend/`. For the backend add the file to the npm
script, `npm test --prefix backend -- tests/salat.e2e.test.js`, because Jest needs the flags that script sets.

## Where things are

```
packages/core/   prayer times, days and calendar rules shared with the phone app (no browser, no React)
frontend/        Vite, React 18, TypeScript, Tailwind 3 + DaisyUI 4, Zustand, React Query
  src/pages/       screens, lazy-loaded from routes.tsx
  src/components/  shared parts, grouped by area (salat, fasting, zikr, profile, ...)
  src/hooks/       React Query hooks: the only place that talks to the API
  src/utils/       domain logic, offline outboxes
  src/locales/     en and bn strings
  src/seo/         prerendered public pages and Bayan (help and What's new)
backend/         Express 5, TypeScript, Mongoose, Zod, Firebase Admin
  src/             routes -> controllers -> services -> models, plus validation/ and middleware/
  tests/           all backend tests (.js)
api/             Vercel entry around the Express app
```

## Code rules

**TypeScript.** New files are `.ts` or `.tsx` (backend tests stay `.js`). Strict mode, no `any`, no `@ts-ignore`.
Every eslint-disable states a specific reason. Relative imports end in `.js`.

**Backend**

- Routes only register middleware. Controllers read the request and pass errors to `next()`. Services hold
  the logic and all queries, and never see `req` or `res`.
- Every write route has a Zod schema (`validate`), `requireAuth` or `requireAdminAuth`, and a rate limit.
- Errors look like `{ ok: false, error, details? }`.
- Change counters with atomic updates (`$inc`, `$set`), never read, change and save.
- A write that adds something and can be replayed offline needs `idempotent()`.
- `toClientUser()` is the only form of a user sent to the browser. Never log request bodies.
- An index change goes in the schema; say in the pull request that the maintainer must run `sync-indexes`.

**Frontend**

- Server data goes through hooks in `src/hooks/`. No `axios` or `fetch` in pages, components or stores.
- A page stays under 600 lines, a new component or hook under 450 (`fileSize.test.ts`).
- Offline writes use `utils/syncOutbox.ts` or `utils/salatOutbox.ts`.
- With `<Trans>`, pass `components={{ 1: <el /> }}`, never positional children.
- Every server-backed page must also work in demo mode (`utils/demoData.ts`).

**Shared rules.** Logic the phone app also needs belongs in `packages/core`, with an entry in its changelog.

## There is no single "today"

One moment can belong to five different days. Never use one in place of another, and never compute a day with
`new Date()` yourself.

| Day                                                 | Function                                                 | Used for                                             |
| --------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------- |
| Prayer date (Isha after midnight keeps its evening) | `salatToday()` in `frontend/src/utils/salatDay.ts`       | five prayers, kaza, Jumu'ah, Musafir, Rayhanah, Noor |
| Fast date                                           | `fastDate()` in `packages/core/src/dayModel.ts`          | fasting, Ramadan                                     |
| Night, named after the day that follows             | `nightDate()`, same file                                 | tarawih, tahajjud, odd nights                        |
| Islamic day, from Maghrib                           | `getIslamicDay()`, same file                             | Hijri date, events                                   |
| Counter day, the person's own setting               | `getTrackingDay()` in `packages/core/src/trackingDay.ts` | zikr, Quran, adhkar, hifz                            |

- Salat reads send `salatDayQuery()` or `salatWindow().query`, never another date.
- Send `timezoneOffset` from `getUserTimezoneOffset()`. The server clock never decides what "today" is.
- A screen that can stay open uses `useLiveDay` or `useDayKeyed`.

## Fiqh-sensitive files

- `packages/core/src/`: all of it, above all `dayModel`, `trackingDay`, `prayerTimes`, `prayerSettings`, `fasting`,
  `hijriOffset`, `hijriCountry`, `countryDefaults`
- `frontend/src/utils/`: `musafir`, `fastingRules`, `ramadan`, `islamicCalendar`, `salatPrefs`, `salatDay`
- `frontend/src/seo/utils/calc.ts`
- `backend/src/services/`: `salat`, `salatDebt`, `fasting`, `cycle`, `tahajjud`, `prayerDateSwitch`

## Interface and wording

- Colours come from the theme tokens (`styles/global.css`, `tailwind.config.js`), never hex values. `white` means
  the ink of the theme (dark on the light theme); `on-color` is always white.
- Reuse `components/bustanStyles.ts`. Icons are SVG (Heroicons or our own), no emoji, no new glows or gradients.
- Check dark and light, English and Bangla, and a 375 px wide screen. Tap targets are at least 44 px.
- Every visible string is translated, `en` and `bn` in the same change. Admin texts are English only. Bangla is
  written in Bangla script, never romanised. If you are not fluent, say so in the pull request.
- Calm and encouraging, never guilt. No em dashes in texts people read.
- Keep the names Rayhanah, Noor, Amanah and Iḥsān, and the salat terms Done, Kaza and Miss.

## Do not "fix" these (deferred migrations and traps)

- The database name `ihsan` (`backend/src/config/database.ts`) and `app: 'ihsan'` in backup files are kept on
  purpose: changing them breaks live data and people's old backups.
- `firebase-admin` stays on v13; v14 crashed production.
- `/` is a prerendered page. The catch-all route serves `app-shell.html`, never `index.html`.
- The inline script in `frontend/index.html` is hashed in `vercel.json`: change both or neither.
- The content security policy blocks new origins and inline scripts by design.

## Commits and pull requests

- Branch from the latest `main`: `feat/...`, `fix/...`, `docs/...`, `test/...` or `chore/...`. One task per branch.
- Conventional Commits, for example `fix(salat): keep Isha on its evening after midnight`. The body says why.
- Fill in the pull request template completely.
- **Contributors do not change versions, `CHANGELOG.md` or `frontend/src/seo/bayan/releases.ts`**: parallel pull
  requests would collide. Suggest a line for What's new in the pull request. The maintainer sets the version when
  shipping (see "Versioning" in `docs/README.md`).
