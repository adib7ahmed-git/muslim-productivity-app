import { citations, citedIn, textsOf } from "./article.ts";
import { CATEGORIES, LEVELS, SECTIONS, type Library, type Passage, type Topic } from "./types.ts";

export const ARABIC = /[\u0621-\u064a\u0671][\u0610-\u061a\u0621-\u065f\u0670-\u06ed\s]*[\u0621-\u06ed]/g;
const QUOTED = /“([^”]+)”/g;
/** Vowel marks can be stored in more than one order and still be the same letters. */
export const has = (all: string | null, part: string) => !!all?.normalize("NFC").includes(part.normalize("NFC"));
const MAY_SHOW = ["cleared", "quote"];

/**
 * Everything wrong with the content, in words. Empty when it may be loaded.
 *
 * The rule behind all of them: whatever looks like a quotation must be found, letter for letter,
 * in a stored passage that names its work, place and copy. It cannot tell if the passage itself
 * was copied correctly, or if our own words are fair. That is what the reviewer is for.
 */
export function problems({ scholars, works, passages }: Library, topics: Topic[]): string[] {
  const found: string[] = [];
  const say = (where: string, what: string) => found.push(`${where}: ${what}`);
  const once = (kind: string, ids: string[]) => ids.forEach((id, i) => {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) say(`${kind} ${id}`, "ids use small letters, numbers and single hyphens");
    if (ids.indexOf(id) !== i) say(`${kind} ${id}`, "is there twice");
  });
  once("scholar", scholars.map((s) => s.id));
  once("work", works.map((w) => w.id));
  once("passage", passages.map((p) => p.id));
  once("topic", topics.map((t) => t.slug));

  const scholar = new Map(scholars.map((s) => [s.id, s])), work = new Map(works.map((w) => [w.id, w])), passage = new Map(passages.map((p) => [p.id, p]));

  for (const w of works) {
    const at = `work ${w.id}`;
    if (w.author ? !scholar.has(w.author) : w.kind !== "quran") say(at, "has no known author");
    if (!w.edition || !w.licence) say(at, "needs its edition and licence");
    if (!w.url.startsWith("https://")) say(at, "needs an https link");
  }

  for (const p of passages) {
    const at = `passage ${p.id}`, from = work.get(p.work);
    if (!from) { say(at, `cites an unknown work, ${p.work}`); continue; }
    if (!p.ref || !p.label || !p.url.startsWith("https://")) say(at, "needs its place, a label and an https link");
    if (!p.arabic) say(at, "needs the original Arabic");
    if (!MAY_SHOW.includes(from.rights)) say(at, `${from.title} may only be linked to, so its words cannot be stored`);
    if (p.translation && !p.translator) say(at, "needs the name of its translator");
    if (from.kind === "hadith" && p.gradings.length === 0) say(at, "is a hadith without a grading");
    if (p.gradings.some((g) => !g.grade || !g.by)) say(at, "has a grading without the scholar who gave it");
  }

  for (const t of topics) {
    const at = `topic ${t.slug}`;
    if (t.slug === "review") say(at, "has the address of the page for reviewers");
    if (!(t.category in CATEGORIES)) say(at, `has an unknown category, ${t.category}`);
    for (const id of citations(t)) if (!passage.has(id)) say(at, `cites an unknown passage, ${id}`);

    // Quoted words, and any Arabic, have to be in a passage that the same text cites.
    const written = (text: string, where: string) => {
      const cited = citedIn(text).flatMap((id) => passage.get(id) ?? []);
      for (const [, words] of text.matchAll(QUOTED))
        if (!cited.some((p) => has(p.translation, words.replace(/[.,;]$/, "")))) say(where, `“${words}” is not in a passage cited beside it`);
      for (const [words] of text.matchAll(ARABIC))
        if (!cited.some((p) => has(p.arabic, words.trim()))) say(where, `${words.trim()} is not in a passage cited beside it`);
    };
    const claims = (standing: string, text: string, where: string) => {
      if (!["agreed", "majority", "disputed"].includes(standing)) say(where, `has an unknown standing, ${standing}`);
      if (citedIn(text).length === 0) say(where, standing === "agreed" ? "says that scholars agree without citing who reported it" : "needs a citation");
    };
    if (t.answer) {
      written(t.answer.text, `${at}, answer`);
      claims(t.answer.standing, t.answer.text, `${at}, answer`);
    } else if (t.format !== "sources") say(at, "has no short answer");
    if (t.format === "sources") notOnlySources(t, passage, work).forEach((what) => say(at, what));

    for (const { kind, blocks } of t.sections) {
      const here = `${at}, ${kind}`;
      if (!(kind in SECTIONS)) say(here, "is not a known section");
      if (t.sections.filter((s) => s.kind === kind).length > 1) say(here, "is there twice");
      for (const b of blocks) {
        if (b.levels && (b.levels.length === 0 || b.levels.some((l) => !LEVELS.includes(l)))) say(here, "has a block with an unknown level");
        textsOf(b).forEach((text) => written(text, here));
        if (b.type === "quote") {
          const p = passage.get(b.passage);
          if (!p) continue;
          const from = work.get(p.work)?.kind;
          if ((kind === "quran" || kind === "hadith") && from !== kind) say(here, `quotes ${p.id}, which is not from the ${kind}`);
          if (b.excerpt && !has(p.arabic, b.excerpt.arabic)) say(here, `the Arabic quoted from ${p.id} differs from the passage`);
          if (b.excerpt && !has(p.translation, b.excerpt.translation)) say(here, `the translation quoted from ${p.id} differs from the passage`);
        }
        if (b.type === "positions") for (const i of b.items) {
          claims(i.standing, i.text, `${here}, ${i.holder}`);
          if (i.scholar && !scholar.has(i.scholar)) say(here, `names an unknown scholar, ${i.scholar}`);
        }
        if (b.type === "objection" && citedIn(b.response).length === 0) say(here, "answers an objection without a citation");
      }
    }
  }
  return found;
}

/** Subjects where verses and hadith can stand without an explanation. The database holds the same list. */
const PLAIN_SUBJECTS = ["character"];

/** Why a page may not be shown as sources only. The database refuses to publish it for the same reasons. */
function notOnlySources(t: Topic, passage: Map<string, Passage>, work: Map<string, Library["works"][number]>): string[] {
  const why: string[] = [];
  if (!PLAIN_SUBJECTS.includes(t.category)) why.push("is on a subject that needs an explanation, and so a review");
  if (t.answer || t.sections.some((s) => s.blocks.some((b) => b.type !== "quote" || b.excerpt))) why.push("is a page of sources, so it holds whole passages and nothing else");
  for (const id of citations(t)) {
    const p = passage.get(id), kind = p && work.get(p.work)?.kind;
    if (kind !== "quran" && kind !== "hadith") why.push(`rests on ${id}, which is not a verse or a hadith`);
    if (!p?.translation || p.translator?.startsWith("NIYYAH")) why.push(`needs a published translation of ${id}`);
    if (p?.gradings.some((g) => !/^(sahih|hasan)\b/i.test(g.grade))) why.push(`rests on ${id}, which is not graded sahih or hasan`);
  }
  return why;
}

/** What still keeps a topic from being published, beside the review itself. */
export function unready(topic: Topic, passages: Passage[]): string[] {
  return citations(topic).filter((id) => !passages.find((p) => p.id === id)?.checked);
}
