# NIYYAH brand guide

**Name:** NIYYAH in text, `niyyah` in the wordmark. Arabic: نِيَّة, "intention".
**Tagline:** Live with intention.
**Supporting lines:** A better you, one day at a time. · Build habits. Strengthen faith. Find your purpose. · Make every day meaningful.

## Logo

The symbol is the letter noon (ن): a bowl whose right side rises, and a gold diamond above it. The diamond is the *nuqta*, the pen-dot that sets the proportion of letters in Arabic calligraphy, and it stands for intention. Every letter of the wordmark is built from the same curve.

- Defined once, in `src/components/brand/logo.tsx`. `npm run icons` draws the app icons and the files in `public/brand/` from it.
- Bowl and letters: forest on light, ivory on forest, light sage on dark. The nuqta is always gold.
- Leave clear space of one nuqta on every side. Below 24 px use the symbol, not the wordmark.
- Do not type the name in a font as a logo, recolour the nuqta, tilt the symbol, or put it beside a crescent or a mosque.

In the app the **nuqta** (the diamond) marks the five prayers, and a small gold one marks something whole: a fast kept, a target reached. Gold means completion and is never decoration. The bowl is the logo only. Progress is a ring or a bar, because a bowl that is partly filled reads as a broken circle.

## Colour

| Name | Hex | Use |
| --- | --- | --- |
| Forest | `#193D32` | The panel, buttons and checks |
| Charcoal | `#202722` | Text on light |
| Ivory | `#F7F5EF` | Page background, text on forest |
| Sage | `#A8B5A0` | Secondary text on dark |
| Stone | `#E7E4DB` | Base for quiet fills, tracks and lines |
| Gold | `#B69A67` | Completion only. Too light for text on ivory |

The working shades for each theme are tokens in `src/app/globals.css`, named by job: `canvas`, `surface`, `raised`, `fill`, `ink`, `muted`, `line`, `field`, `accent`, `panel`, and `success`, `warning`, `danger`, `info` with a `-soft` background each. Components use tokens, never hex values. A Circle chooses one of six `cover` colours, for its own cover and nothing else. On its pages the cover is the panel. Status colours are for the app itself (a lost connection, a wrong password, erasing data), never for worship that was missed.

## Type

Instrument Sans for everything, Noto Naskh Arabic for Arabic, both open source (SIL OFL) and served from `src/app/fonts`. Tailwind's own sizes are switched off. These roles replace them:

| Role | Size | Use |
| --- | --- | --- |
| `text-display` | 40 to 64 px | The welcome, once |
| `text-title` | 26 to 32 px | The name of a page, and key numbers |
| `text-lead` | 20 px | A sentence that matters, titles of sheets and panels |
| `text-heading` | 17 px | The name of a section |
| `text-body` | 16 px, 15 px with a mouse | Everything else |
| `text-reading` | 18 px, line height 1.65 | Long text in articles, at most 68 characters wide |
| `text-support` | 14 px | What explains the line above it, controls |
| `text-meta` | 13 px | Labels, counts, days. Nothing is smaller |
| `text-arabic`, `text-arabic-large` | 22 px, 32 to 44 px | Arabic, always with `lang="ar" dir="rtl"` |

Two things are set by hand: the person's intention with the day's reflection (22 to 26 px), and the dhikr count.

## Layout

- **Measures** are tokens too: `page` (side margins), `section` (between sections), `control` (the height of every button, field and tab) and `row` (a line in a list). Controls are 44 px under a thumb and 36 px with a mouse.
- **Corners:** `cell` 8 px inside `control` 14 px inside `group` 24 px, and `sheet` 34 px. Buttons, bars and choices are capsules.
- **One container.** Lines that belong together sit in a `Group` with its name above it. Never a group inside a group. A shadow means that something floats: a menu, a sheet, a message.
- **One forest panel** on a screen at most, for what matters most there.
- **Three shells.** A floating tab bar on phones, which draws in to its icons while someone reads down, a rail with labels on tablets (768 px), a sidebar in groups on computers (1024 px). On phones, Settings is at the top of Today and Progress at the top of Goals. A page is one column at every width, as wide as is good to read.
- Design for a phone first. Nothing scrolls sideways at 320 px.

## One job for each screen

People open the app many times a day, for a few seconds. A screen answers one question, and everything else is one press away.

- **Today:** what now? The intention, the next prayer with the five to record, and at most three things that are left, one of each kind first. The full lists open with "Show everything", and the words and insights with "Daily briefing".
- **Prayer:** the five prayers of one day and the sunnah beside them.
- **Quran, Dhikr, Fasting, Ramadan:** the count, the fast or the day to record first.
- **Goals:** what to tick today. "Edit" opens the week of each habit.
- **Progress:** one number, the average day. Every chart, streak and total is a line below it that opens (`Fold`), and other pages link to their own line there.
- **Circles:** which one, and is something waiting? Inside a Circle, the overview says what to do today and what the Circle does together. Challenges, activity and members are one press away, and the person's own progress and the settings behind that.
- **Settings:** each line says what is chosen, and opens to change it.
- **Worship:** on a phone, one list of the five kinds with where each stands, instead of tabs in a page.
- Choices that are made rarely (the city, an exempt day, another date) sit behind an options button or the date itself.
- History and totals belong to Progress. Ramadan keeps its own, because they belong to one month.
- Before adding a line to a screen, ask which line it replaces.

## Glass

The app follows Apple's Liquid Glass, with its main rule: glass is for what floats over the page and moves you around or acts on it. The page itself stays solid.

- **Glass:** the tab bar, the way back to Worship, the depth bar of an article, the sidebar (`glass`), menus and sheets (`glass-sheet`, more opaque because there is more to read), messages (`glass-panel`, tinted forest).
- **Not glass:** groups, the forest panel, lists, charts, notices and fields. Never glass inside glass.
- **`Drop`** marks the chosen part of a bar and slides to the next one.
- Words on glass are `ink`, not `muted`, because anything can pass below. They keep at least 4.5:1 over the darkest and lightest parts of the app.
- A very quiet sage light behind the page gives the glass something to pick up.
- Browsers cannot bend what is behind the glass the way iOS does, so the edge is drawn with light and shade.
- Everything turns solid with Reduce transparency in Settings, or when the device asks for less transparency or more contrast and the browser passes that on. Safari on the iPhone does not pass on the first, so the switch matters there.

## Components

All in `src/components/ui`, and screens are built from nothing else.

- **To do:** `Button` (solid, quiet, plain, danger), `IconButton`, `Menu` for what else can be done with a line. One solid button in a group at most.
- **To enter:** `Input`, `TextArea`, `Select`, `Field`, `AddRow` (the last line of a list), `Segmented`, `Drop`, `Switch`.
- **To show:** `PageHeader`, `Section`, `Group`, `Row`, `Fold`, `LinkRow`, `Panel`, `Figures`, `Check`, `CheckRow`, `Nuqta`, `Dot`, `Ring`, `ProgressBar`.
- **To answer:** `useToast` (with Undo, so that small things need no question), `Notice`, `Empty`, `Skeleton`, `Message`, and any element with `data-tip` for a tooltip.
- **To interrupt:** `Sheet` floats up from the bottom on a phone and opens in the middle elsewhere. `Confirm` is only for what cannot be undone.

Motion is short and says what changed. It switches off when the person prefers reduced motion.

## Voice

Calm, direct and encouraging. Sentence case.

- Missed worship is shown neutrally: no red, no warnings, no lost-streak messages. Say "Ready to begin again".
- People in a Circle are never compared: no ranking, no scores, no list of who has not checked in.
- Insights name one thing to focus on, with something practical to try.
- Religious references name and link their source, in `src/lib/content.ts`. Never invent hadith or rulings.
