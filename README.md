# Muslim Productivity App

Track salah, Quran, daily goals and Ramadan. Built with Next.js 16, TypeScript and Tailwind CSS.

**Status: phase 1, design with sample data.** Nothing is saved yet; a reload resets everything. Accounts and the Supabase database come in phases 2 and 3.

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
| `npm test` | Tests dates, progress and Ramadan totals |
| `npm run lint` | Checks code quality |
| `npm run build` | Builds for production |
| `npm run icons` | Redraws the app icons (needs Google Chrome) |
| `npm run preview` | Bundles the screens into one HTML file, `preview/dist/index.html` |

## Install it as an app

The app can be installed from the browser, with its own icon and window.

- **On this computer:** start it, open http://localhost:3000 in Chrome or Edge, and choose the install icon in the address bar. It opens only while the app is running.
- **On a phone:** the app must first be hosted at an `https` address, for example on Vercel. Then use *Install app* in Chrome on Android, or *Share > Add to Home Screen* in Safari on iPhone.

Without a connection it shows an offline page. It does not store worship data on the device.

## Where things are

- `src/app`: pages, and the colours in `globals.css`
- `src/components`: one folder per feature (salah, quran, goals, ramadan)
- `src/lib`: date and progress rules, with tests
- `src/state`: sample data and app state, to be replaced by Supabase

## Rules for this project

- Islamic content needs a named, linked source. Never invent hadith or rulings.
- Hijri dates are calculated (Umm al-Qura) and can differ from local moon sighting.
- Missed worship is shown neutrally, never with warnings or guilt.
