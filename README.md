# NIYYAH

**Live with intention.** NIYYAH (نِيَّة, "intention") brings prayer, Quran, dhikr, habits, goals and fasting into one calm place. Built with Next.js 16, TypeScript and Tailwind CSS.

**Status: accounts work, private beta next.** Entries are saved to the person's account, or in the browser when they have none.

## Run it

Needs Node.js 22 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. On Windows, double-clicking `start-app.cmd` starts the app and opens it for you.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the app locally |
| `npm test` | Tests dates, progress, streaks, insights and fasting days |
| `npm run lint` | Checks code quality |
| `npm run typecheck` | Checks the types |
| `npm run e2e` | Uses the whole app with real accounts, on a local Supabase (see Tests) |
| `npm run build` | Builds for production |
| `node scripts/make-cities.mjs` | Rebuilds the list of cities in `public/data` (see the top of the file) |
| `npm run icons` | Redraws the app icons and logo files (needs Google Chrome) |
| `npm run preview` | Bundles the screens into one HTML file, `preview/dist/index.html` |
| `npm run check` | Uses the preview like a person would, on phone and desktop, light and dark (needs Google Chrome) |

## Accounts

Accounts are off until the app knows your Supabase project.

1. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key. Never use the secret key.
2. In a new project, run the files in `supabase/migrations`, oldest first, in the SQL Editor.
3. In **Authentication > URL Configuration**, add `http://localhost:3000/**` to the redirect URLs, and later the live address.

Supabase's built-in email only reaches members of your Supabase team, a few times an hour. Set up your own email sender (custom SMTP) before inviting anyone.

4. In **Authentication > Emails**, paste `supabase/templates/confirmation.html` into *Confirm sign up* and `recovery.html` into *Reset password*. Without this, the links in those emails open only in the browser that asked for them, so a password cannot be reset from the app on an iPhone's home screen.

`supabase/tests/run.sh` proves that accounts cannot see each other's data. Run it on an empty local database, never the real one.

## The Daily Briefing

The Today page opens with a briefing: the day in a few sentences, prayer times, the week, and one realistic step. It is written from entries that are already loaded, so it asks the database for nothing more.

- **Prayer times** are calculated on the device with [adhan](https://github.com/batoulapps/adhan-js), from a city, a method, an Asr setting and a few minutes of adjustment per prayer. These settings stay on the device and never reach the account. Between midnight and Fajr, Isha can still be recorded for the evening before.
- **Insights** (`src/lib/briefing.ts`) come from counted facts, and each line shows the facts it rests on. They begin after three full days. Exempt days never count against anyone.

### Notes by Claude (optional, off by default)

Claude can write the insights instead. To switch this on:

1. Run `supabase/migrations/20261224000000_note_claims.sql` in the SQL Editor. It limits each account to three notes a day.
2. Set `ANTHROPIC_API_KEY` where the app is built and hosted, and deploy again. Notes are billed to that key. The model, Claude Opus 5.6, needs an Anthropic organization with 30-day data retention.

Each person then chooses for themselves on the Today page. Only the names of their practices and the week's totals are sent. A note that uses a number not found in the facts it cites is refused, and the app's own insights stay in place. Mention this in the privacy policy before switching it on.

## Tests

`npm test` checks the rules (dates, streaks, Ramadan, joining entries, syncing). `npm run e2e` runs the main journeys and a regression test for each serious defect found so far, in a real browser against a real but local Supabase. It refuses to run against anything else.

```bash
npx supabase start            # needs Docker; prints the local address and key
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...   # "anon key" or "publishable key"
npx playwright install chromium
npm run e2e
```

GitHub runs all of this for every pull request (`.github/workflows/tests.yml`).

## Install it as an app

The app can be installed from the browser, with its own icon and window.

- **On this computer:** start it, open http://localhost:3000 in Chrome or Edge, and choose the install icon in the address bar. It opens only while the app is running.
- **On a phone:** the app must first be hosted at an `https` address, for example on Vercel. Then use *Install app* in Chrome on Android, or *Share > Add to Home Screen* in Safari on iPhone.

Without a connection it shows an offline page. The offline page never contains personal data.

## Where things are

- `BRAND.md`: the design system: logo, colour, type, layout, components and voice
- `src/app`: pages, fonts, and the design tokens in `globals.css`
- `src/components`: one folder per feature, with the logo in `brand`, the navigation in `shell/nav.ts` and the component library in `ui`
- `src/lib`: rules for dates, progress, streaks and fasting days, with tests. `content.ts` holds suggested practices, daily reflections and their sources. `briefing.ts` writes the briefing and `prayer-times.ts` the prayer times
- `src/state`: `useAppState()`, which every screen reads and writes through. `sync.ts` keeps the account up to date, `rows.ts` translates to the database tables, `storage.ts` is the copy in the browser
- `src/lib/supabase`, `src/proxy.ts`: the connection and the session
- `supabase`: the database tables, their privacy rules and tests, and the email templates
- `e2e`: the journeys and regressions that are tested in a browser

## Rules for this project

- Islamic content needs a named, linked source. Never invent hadith or rulings.
- Hijri dates are calculated (Umm al-Qura) and can differ from local moon sighting.
- Missed worship is shown neutrally, never with warnings or guilt.
