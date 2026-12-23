# NIYYAH

**Live with intention.** NIYYAH (نِيَّة, "intention") brings prayer, Quran, dhikr, habits, goals and fasting into one calm place. Built with Next.js 16, TypeScript and Tailwind CSS.

**Status: works in one browser, accounts come next.** What you record is saved in the browser you use. Sign-in and the Supabase database come in phases 2 and 3.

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
| `npm run build` | Builds for production |
| `npm run icons` | Redraws the app icons and logo files (needs Google Chrome) |
| `npm run preview` | Bundles the screens into one HTML file, `preview/dist/index.html` |
| `npm run check` | Uses the preview like a person would, on phone and desktop, light and dark (needs Google Chrome) |

## Install it as an app

The app can be installed from the browser, with its own icon and window.

- **On this computer:** start it, open http://localhost:3000 in Chrome or Edge, and choose the install icon in the address bar. It opens only while the app is running.
- **On a phone:** the app must first be hosted at an `https` address, for example on Vercel. Then use *Install app* in Chrome on Android, or *Share > Add to Home Screen* in Safari on iPhone.

Without a connection it shows an offline page. The offline page never contains personal data.

## Where things are

- `BRAND.md`: logo, colour, type, layout and voice
- `src/app`: pages, fonts, and the design tokens in `globals.css`
- `src/components`: one folder per feature, with the logo in `brand` and shared parts in `ui.tsx`
- `src/lib`: rules for dates, progress, streaks and fasting days, with tests. `content.ts` holds suggested practices and their sources
- `src/state`: `useAppState()`, which every screen reads and writes through, plus browser storage and sample data. Supabase replaces the storage behind the same hook

## Rules for this project

- Islamic content needs a named, linked source. Never invent hadith or rulings.
- Hijri dates are calculated (Umm al-Qura) and can differ from local moon sighting.
- Missed worship is shown neutrally, never with warnings or guilt.
