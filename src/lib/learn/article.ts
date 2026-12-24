import type { Article, Block, Level, Library, Topic, TopicSummary } from "./types";

const TOKEN = /\[\[([a-z0-9-]+)\]\]/g;

/** The written text of a block, without what it quotes. */
export function textsOf(block: Block): string[] {
  if (block.type === "text") return [block.text];
  if (block.type === "objection") return [block.objection, block.response];
  if (block.type === "positions") return block.items.map((i) => i.text);
  return [];
}

export const citedIn = (text: string) => [...text.matchAll(TOKEN)].map((m) => m[1]);

/** The passages a topic rests on, in the order they first appear. */
export function citations(topic: Topic): string[] {
  const blocks = topic.sections.flatMap((s) => s.blocks);
  return [...new Set([topic.answer?.text ?? "", ...blocks].flatMap((b) => typeof b === "string" ? citedIn(b) : b.type === "quote" ? [b.passage] : textsOf(b).flatMap(citedIn)))];
}

/** Text cut into words and references, in order. */
export function pieces(text: string): { words?: string; passage?: string }[] {
  return text.split(TOKEN).map((part, i) => (i % 2 ? { passage: part } : { words: part })).filter((p) => p.words !== "");
}

export const summaryOf = ({ slug, title, question, summary, category, terms, format }: Topic): TopicSummary => ({ slug, title, question, summary, category, terms, format });

export const inLevel = (block: Block, level: Level) => !block.levels || block.levels.includes(level);

/** Sections with something to say at this level. The others are left out. */
export const sectionsAt = (topic: Topic, level: Level) =>
  topic.sections.map((s) => ({ ...s, blocks: s.blocks.filter((b) => inLevel(b, level)) })).filter((s) => s.blocks.length > 0);

/** Minutes to read a level, at 200 words a minute. */
export function minutes(topic: Topic, level: Level, passages: Article["passages"]) {
  const words = sectionsAt(topic, level).flatMap((s) => s.blocks).flatMap((b) => b.type === "quote" ? [passages[b.passage]?.translation ?? ""] : textsOf(b)).concat(topic.answer?.text ?? "");
  return Math.max(1, Math.round(words.join(" ").replace(TOKEN, "").split(/\s+/).length / 200));
}

/** Puts a topic together with what it cites. `others` are the topics that can be linked to. */
export function assemble(topic: Topic, { scholars, works, passages }: Library, others: Topic[] = []): Article {
  const cited = citations(topic);
  const used = passages.filter((p) => cited.includes(p.id));
  const from = works.filter((w) => used.some((p) => p.work === w.id));
  const holders = topic.sections.flatMap((s) => s.blocks).flatMap((b) => (b.type === "positions" ? b.items.map((i) => i.scholar) : []));
  const byId = <T extends { id: string }>(items: T[]) => Object.fromEntries(items.map((i) => [i.id, i]));
  return {
    topic, passages: byId(used), works: byId(from),
    scholars: byId(scholars.filter((s) => holders.includes(s.id) || from.some((w) => w.author === s.id))),
    related: others.filter((t) => topic.related.includes(t.slug)).map(summaryOf),
    review: null,
    draft: true,
  };
}
