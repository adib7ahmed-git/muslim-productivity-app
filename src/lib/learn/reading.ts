import { LEVELS, SECTIONS, type Level } from "./types.ts";

/** What is remembered about one article: if it was saved, and how far it was read. */
export type Mark = { saved: boolean; level: Level; part: string | null; finished: boolean; /** When it last changed. */ at: string };
export type Marks = Record<string, Mark>;

const newer = (a: Mark, b: Mark | undefined) => !b || Date.parse(a.at) > Date.parse(b.at);

/** Puts two copies together. The later change of each article wins. */
export function merge(a: Marks, b: Marks): Marks {
  const all = { ...a };
  for (const [slug, mark] of Object.entries(b)) if (newer(mark, all[slug])) all[slug] = mark;
  return all;
}
/** What `mine` has that `theirs` does not have yet. */
export const ahead = (mine: Marks, theirs: Marks) => Object.entries(mine).filter(([slug, mark]) => newer(mark, theirs[slug]));

export const partName = (part: string | null) => (part && part in SECTIONS ? SECTIONS[part as keyof typeof SECTIONS] : null);

/** The article that was being read last, unless it was finished. */
export function unfinished<T extends { slug: string }>(topics: T[], marks: Marks): T | undefined {
  return topics.filter((t) => marks[t.slug]?.part && !marks[t.slug].finished).sort((a, b) => Date.parse(marks[b.slug].at) - Date.parse(marks[a.slug].at))[0];
}

/** Takes only what has the right shape, whatever was stored. */
export function readMarks(value: unknown): Marks {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).flatMap(([slug, m]) => {
    if (!m || typeof m !== "object" || Number.isNaN(Date.parse(m.at))) return [];
    return [[slug, { saved: m.saved === true, level: LEVELS.includes(m.level) ? m.level : "simple", part: typeof m.part === "string" ? m.part : null, finished: m.finished === true, at: m.at } satisfies Mark]];
  }));
}
