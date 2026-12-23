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

The symbol is also the app's visual language: the **bowl** fills with progress, and a **nuqta** marks one completed thing. Gold means completion and is never decoration.

## Colour

| Name | Hex | Use |
| --- | --- | --- |
| Forest | `#193D32` | The panel, buttons and filled marks |
| Charcoal | `#202722` | Text on light, surfaces on dark |
| Ivory | `#F7F5EF` | Page background, text on dark |
| Sage | `#A8B5A0` | Secondary text on dark |
| Stone | `#E7E4DB` | Base for quiet fills, tracks and lines |
| Gold | `#B69A67` | Completion marks only. Too light for text on ivory |

The working shades for each theme are the tokens in `src/app/globals.css`. Components use tokens, never hex values.

## Type

Instrument Sans for everything, Noto Naskh Arabic for Arabic. Both are open source (SIL OFL) and served from `src/app/fonts`. Headings are semibold with tight tracking. Nothing is smaller than 13 px.

## Layout

- One forest panel on a screen at most, for what matters most there. Everything else sits in open sections under a hairline, not in cards.
- Design for a phone first. Targets are at least 44 px. Nothing scrolls sideways.
- Motion is short and settles. It switches off when the person prefers reduced motion.

## Voice

Calm, direct and encouraging. Sentence case.

- Missed worship is shown neutrally: no red, no warnings, no lost-streak messages. Say "Ready to begin again".
- Insights name one thing to focus on, with something practical to try.
- Religious references name and link their source, in `src/lib/content.ts`. Never invent hadith or rulings.
