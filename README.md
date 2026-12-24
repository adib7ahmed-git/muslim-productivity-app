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
| `npm run learn:sql` | Checks the articles in `content/learn` and writes the SQL that loads them (see Deeper Understanding) |
| `npm run learn:ask` | Tries the assistant on test questions. Costs money, and asks first |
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

People stay signed in until they sign out, on each browser and address separately. Safari forgets cookies written by a page after seven days, so `src/proxy.ts` sends the session cookies again from the server.

`supabase/tests/run.sh` proves that accounts cannot see each other's data. Run it on an empty local database, never the real one.

## Privacy

The policy is at `/privacy` (`src/components/account/privacy-policy.tsx`), and opens without an account. It describes what the code does, so **change it in the same pull request as anything that stores, shares or keeps something new**. Then move `POLICY` in `src/lib/consent.ts` to the new date, and `ASK_BEFORE` too when people should be asked again.

- **Consent:** creating an account asks two things, that NIYYAH may store records that can reveal religion, and that the person is 16 or older. Accounts from before that are asked when they next open the app. The policy's date and the time are kept in the account's own details (`user_metadata` in Supabase).
- **Tidying up:** run `supabase/migrations/20261228000000_tidy.sql` in the SQL Editor. Once a day it deletes expired invitations, notifications after 60 days, and reports 12 months after they were closed. To see that it runs: `select * from cron.job_run_details order by start_time desc limit 5;`
- **By hand:** delete backup copies of the database within 30 days. A report about a whole Circle is only closed by you: `update circle_reports set closed_at = now() where id = '...';`
- **Requests:** answer emails to the address in the policy within 30 days.

## The Daily Briefing

Today opens a daily briefing when it is asked for: the day in a few sentences, what the week says, and one realistic step. It is written from entries that are already loaded, so it asks the database for nothing more.

- **Prayer times** are calculated on the device with [adhan](https://github.com/batoulapps/adhan-js), from a city, a method, an Asr setting and a few minutes of adjustment per prayer. These settings stay on the device and never reach the account. Between midnight and Fajr, Isha can still be recorded for the evening before.
- **Insights** (`src/lib/briefing.ts`) come from counted facts, and each line shows the facts it rests on. They begin after three full days. Exempt days never count against anyone.

### Notes by Claude (optional, off by default)

Claude can write the insights instead. To switch this on:

1. Run `supabase/migrations/20261224000000_note_claims.sql` in the SQL Editor. It limits each account to three notes a day.
2. Set `ANTHROPIC_API_KEY` where the app is built and hosted, and deploy again. Notes are billed to that key. The model, Claude Opus 5.6, needs an Anthropic organization with 30-day data retention.

Each person then chooses for themselves in the daily briefing. Only the names of their practices and the week's totals are sent. A note that uses a number not found in the facts it cites is refused, and the app's own insights stay in place. Mention this in the privacy policy before switching it on. The facts pass through Vercel, whose data agreement does not allow sensitive data, so settle that first.

## Deeper Understanding

The Learn pages explain important and difficult questions from named sources, at three depths. They open without an account. There are two kinds of page:

- **An article** explains. It is public only after a qualified person has compared its passages with their sources and approved it.
- **A page of sources** (`"format": "sources"`) shows verses and hadith whole, in published translations, and explains nothing. It can be published without a review, and tells its readers that no scholar has reviewed it. The database allows this only for the subject `character`. Creed, marriage, women, the schools and the other subjects always need a review.

How it works:

- **Content** is in `content/learn`: `scholars.json`, `works.json`, `passages.json` and one file per article in `topics`, which is also listed in `src/lib/learn/drafts.ts`. The shape is in `src/lib/learn/types.ts`.
- **References** are written as `[[passage-id]]`. Exact words are only ever shown from a stored passage that names its work, place, copy and translator.
- **Checks** (`src/lib/learn/check.ts`) run with `npm test`. A quotation with a changed word, a view without a citation, a hadith without a grading and a work that may not be copied are all refused. They cannot tell if a passage was copied correctly from its book, or if our own words are fair. A person does that.
- **Drafts** show in `npm run dev`, in Vercel previews, and where `LEARN_DRAFTS=on` is set. Never set it for the live site.
- **Saved articles and reading progress** are kept on the device, and in `learn_reading` for people with an account.

### Set it up once

1. In the SQL Editor, run `supabase/migrations/20261225000000_learn.sql`, then `supabase/migrations/20261226000000_learn_people.sql`.
2. Say who may do what. Each person first creates an account in the app. An `editor` loads and publishes, a `reviewer` compares and approves, a `tester` may use the assistant. A reviewer's name and qualifications are shown on what they approve, so confirm them yourself.

```sql
insert into learn_members (user_id, name, credentials, roles)
select id, 'Full name', 'Qualifications', '{reviewer}' from auth.users where email = 'their address';
```

### Publish

Everything happens on `/learn/review`, which is not linked from the app:

1. An editor presses *Load new articles*. This brings in the content files of the deployed site as drafts. A changed article becomes a new version.
2. A reviewer opens the article, reads it, compares each passage with its source, and approves it or returns it with a note.
3. An editor publishes. The site changes at once. For a page of sources, step 2 is left out.

Taking an article down works on the same page, and a reviewer who returns a live article takes it down too. Reports from readers are listed there. Without the app, `npm run learn:sql` writes SQL that loads the same drafts, and `select publish_article('slug', 1::smallint)` publishes under the same rules.

### The assistant (optional, off by default)

Readers can ask Claude about an article that explains. It is given that article and its passages, and nothing else. Every answer is checked before it is shown (`src/lib/learn/answer.ts`): an unknown source, a changed quotation, a number or name that its sources do not hold, or agreement that no source reports stops it. Questions about someone's own situation get a fixed answer that sends them to a scholar. The checks cannot tell if a sentence is a fair account of its source.

1. Set `ANTHROPIC_API_KEY` and `LEARN_ASSISTANT=testers` where the app is built and hosted, and deploy again. The key also offers the notes above. A question costs about $0.08 by estimate. An account can ask 10 a day, and all accounts together 200.
2. Run `npm run learn:ask -- --yes`. It asks the questions in `content/learn/questions.json`, traps included, and writes the answers for someone who knows the subject to read.
3. When they are good enough, set `LEARN_ASSISTANT=everyone`.

NIYYAH does not store questions or answers, except in a report that someone chooses to send. Anthropic keeps them for 30 days. Say so in the privacy policy before switching it on.

## The Accountability Circle

Small private groups that keep goals together: shared goals, challenges, check-ins, encouragement and a feed. An account is needed.

**Set it up once:** run `supabase/migrations/20261227000000_circles.sql` in the SQL Editor. Until then the Circles page says that they are not switched on, and nothing else changes. The file only adds tables and functions.

What to know:

- **Nothing is shared by itself.** What someone records in the rest of the app never reaches a Circle. Each check-in is private, "met a goal" without saying which, or shared, and a new member starts with private. A reflection is always private. Only shared check-ins count in a total.
- **Nobody is ranked.** Members are listed by name, and the app shows no comparison between them.
- **Access:** no table can be read or written from the app. Everything goes through functions that check who asks and what their role is. A new function has to be listed at the end of the migration, or nobody can call it.
- **Roles:** the creator does everything, a moderator looks after requests, challenges, reports and members, a member takes part. When the creator leaves, a moderator, or else the longest member, takes over. The last one to leave deletes the Circle.
- **Leaving**, being removed or deleting the account deletes what that person wrote and recorded there. Words that someone reported stay in the report.
- **Invitations** are a link or code that expires, or an address. No email is sent: the invitation waits in the app for whoever confirmed that address. It never says if an address has an account.
- **Notifications** are inside the app only. There is no push and no email.
- **The feed** is asked for again after each action, on coming back, and every minute. It is not live.
- **Limits:** 30 members in a Circle, 20 Circles for a person, 20 open challenges in a Circle.

Moderators handle reports in their Circle. Nobody sees a report about themselves. A report about a whole Circle reaches only you, in the SQL Editor, so look there now and then:

```sql
select * from circle_reports order by created_at desc;
```

What members see about each other is in the privacy policy. Change it there too when that changes.

## Tests

`npm test` checks the rules (dates, streaks, Ramadan, joining entries, syncing, Circles). `npm run e2e` runs the main journeys and a regression test for each serious defect found so far, in a real browser against a real but local Supabase. It refuses to run against anything else.

```bash
npx supabase start            # needs Docker; prints the local address and key
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...   # "anon key" or "publishable key"
npx playwright install chromium   # and psql, to give test accounts their roles in Learn
npm run e2e
```

GitHub runs all of this for every pull request, and the Circles in Safari's engine too (`.github/workflows/tests.yml`).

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
- `content/learn`, `src/lib/learn`, `src/components/learn`: Deeper Understanding, its content, its checks and its pages
- `src/lib/circles`, `src/state/circles.ts`, `src/components/circles`: the Circles, their rules, what is loaded and their pages
- `src/lib/supabase`, `src/proxy.ts`: the connection and the session
- `supabase`: the database tables, their privacy rules and tests, and the email templates
- `e2e`: the journeys and regressions that are tested in a browser

## Rules for this project

- Islamic content needs a named, linked source. Never invent hadith or rulings.
- Hijri dates are calculated (Umm al-Qura) and can differ from local moon sighting.
- Missed worship is shown neutrally, never with warnings or guilt.
