# Contributing to Bustandeen

Assalamu 'alaikum, and thank you for helping. This page takes you from a fork to a merged pull request. The
detailed project rules are in [AGENTS.md](AGENTS.md). They hold for you and for any AI tool you use.

The phone app has its own repository and guide: [bustandeen-app](https://github.com/isttiiak/bustandeen-app).

## First steps after you fork

1. **Read this page once**, then skim the hard rules at the top of [AGENTS.md](AGENTS.md). About ten minutes.
2. **Set up** as below and open the demo, so you know the app before you change it.
3. **Pick one task**: an open [issue](https://github.com/isttiiak/bustandeen-web-app/issues), or your own idea. See "Before you start".
4. **Make a branch** for it. Never work on your fork's `main`.
5. **Start your AI agent**, if you use one, with the message below.

| Read                                  | What it gives you                              | Who                                  |
| ------------------------------------- | ---------------------------------------------- | ------------------------------------ |
| 1. [AGENTS.md](AGENTS.md)             | the rules, commands and code conventions       | your agent fully, you the hard rules |
| 2. [CONTRIBUTING.md](CONTRIBUTING.md) | setup, branches, tests, commits, pull requests | both                                 |
| 3. [docs/README.md](docs/README.md)   | the architecture                               | both, the parts your task touches    |
| 4. The code and tests of your area    | how it works today                             | both                                 |

Paste this as the first message to your agent, whichever tool it is:

```text
Before you change anything, read these files in this order: AGENTS.md, CONTRIBUTING.md, docs/README.md (the sections about my task).
Then read the code and tests of the area I name. Tell me in a few lines which rules apply to my
task and your plan, and wait for my OK. Do not commit, push or open a pull request unless I ask.

My task: <describe it, or paste the issue link>
```

## Before you start

- **Small fix** (typo, clear bug, missing test): open a pull request directly.
- **Anything larger**, a new feature, a design change, a new dependency: open an issue first and wait for a yes, so
  your work is not wasted.
- **Anything religious** (a rule, a time, a verse, a hadith): always an issue first, with the source.
- **A security problem**: never a public issue. Follow [SECURITY.md](SECURITY.md).

## Set up

You need Git, Node 24 with npm 11, and Google Chrome for the browser tests. Fork the repository on GitHub, then:

```bash
git clone https://github.com/<your-username>/bustandeen-web-app.git
cd bustandeen-web-app
git remote add upstream https://github.com/isttiiak/bustandeen-web-app.git
npm run sync-deps
```

### The website only (enough for most work)

```bash
npm run dev:frontend
```

Open <http://localhost:5173/demo/brother> or <http://localhost:5173/demo/sister>. The demo has sample data and needs
no account, server or `.env` file.

### Backend work

The backend tests start their own temporary database, so most changes need no setup:

```bash
npm test --prefix backend
```

### Everything, with sign-in

Only if your change needs a real sign-in. Use **your own** free Firebase project and a MongoDB on your computer. We
never share our keys or our database, so please do not ask for them.

1. Copy `backend/.env.example` to `backend/.env` and set:
   - `MONGODB_URI=mongodb://localhost:27017` and `MONGO_AUTO_INDEX=1`
   - the three `FIREBASE_*` values, from a service account of your own project
   - `FIELD_ENCRYPTION_KEY` (the file shows the command that makes one)
   - empty `SERVANT_EMAIL` and `ANSAR_EMAIL`
2. Copy `frontend/.env.example` to `frontend/.env`. Set the `VITE_FIREBASE_*` values of your project and
   `VITE_BACKEND_URL=http://localhost:5000`.
3. Run `npm run dev`. On a Mac, AirPlay uses port 5000: set `PORT=5001` and change `VITE_BACKEND_URL` to match.

## Make your change

Never work on your fork's `main`. Start each task on its own branch:

```bash
git fetch upstream
git switch -c fix/short-name upstream/main
```

| Branch      | For                            |
| ----------- | ------------------------------ |
| `feat/...`  | something new                  |
| `fix/...`   | a bug                          |
| `docs/...`  | documentation or README images |
| `test/...`  | tests only                     |
| `chore/...` | tools and maintenance          |

Keep it small: one task, one branch, one pull request.

### Tests

| You changed                     | Add or update                                                         |
| ------------------------------- | --------------------------------------------------------------------- |
| A bug                           | a test that fails without your fix                                    |
| An API route or service         | `backend/tests/<area>.e2e.test.js`: the normal case and a refused one |
| Logic in the frontend           | a `*.test.ts` next to the file                                        |
| Shared rules in `packages/core` | a test in `packages/core/tests` for the exact case, with the source   |
| A whole user journey            | a browser test in `frontend/e2e`                                      |

Never delete, skip or loosen a test to make it pass. If you believe a test is wrong, say why in the pull request.

### Commits

We use [Conventional Commits](https://www.conventionalcommits.org): `type(area): what changed`. Say **why** in the body
when it is not obvious.

```
fix(salat): keep Isha on its evening after midnight

Isha prayed at 00:30 was saved on the new date, so the day before showed a Miss.
```

A pre-commit hook formats and lints your files. Do not bypass it with `--no-verify`.

### Check it

Run what CI runs. The full list is under "Commands" in [AGENTS.md](AGENTS.md); the short version is:

```bash
npm run lint && npm run format:check && npm run typecheck
```

```bash
npm test --prefix backend && npm test --prefix frontend && npm test --prefix packages/core
```

For anything visible, look at it in dark and light, in English and Bangla, and on a phone-sized screen.

## Open the pull request

1. Push your branch to your fork and open a pull request to `main` here.
2. Fill in the template. Add screenshots if something looks different.
3. Do not change version numbers, `CHANGELOG.md` or `releases.ts`. The maintainer does that when shipping.
4. CI must pass. On a first contribution the maintainer has to start it, so it may wait a while. A red
   **Vercel** check on a pull request from a fork only means that no preview was allowed. You can ignore it.
5. If `main` has moved on, update your branch: `git fetch upstream`, then `git merge upstream/main`.
6. The maintainer reviews and merges. Every merge to `main` goes live, so questions are normal and not a "no".

## Using AI tools

You are welcome to use Claude Code, Codex, Cursor, Copilot, Gemini or any other. The same rules apply as for code
written by hand:

- **Your agent should read [AGENTS.md](AGENTS.md) first.** Most tools find it by themselves. Paste the
  message under "First steps after you fork" anyway.
- **You are responsible for every line.** Read the whole diff, and only submit what you can explain.
- **Never let a tool write religious content**: no verses, hadith, translations or rulings. Open the source yourself.
- **Run the tests yourself.** "The agent said it passes" is not a check.
- **Never paste secrets or people's data** into an AI tool.
- **Leave out AI credits**: no `Co-Authored-By` for a tool and no "Generated with" line. Many tools add them by default,
  so check before you push.

## Licence

By contributing, you agree that your contribution is published under the [MIT licence](LICENSE) of this project.
Only add images, audio, fonts or texts that you may share, and name their source and licence.
