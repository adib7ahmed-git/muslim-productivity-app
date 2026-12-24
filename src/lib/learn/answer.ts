/**
 * Answers by the assistant. Claude writes them from one article and the passages it cites, and
 * nothing is shown before it has passed the checks here. They catch an invented source, quotation,
 * number or name, and a claim of agreement that no source makes. They cannot tell if a sentence is
 * a fair account of a passage, so every answer shows its passages and can be reported.
 */
import { citations, citedIn, textsOf } from "./article.ts";
import { ARABIC, has } from "./check.ts";
import { SECTIONS, type Article, type Passage, type Position, type TopicSummary } from "./types.ts";

export type Paragraph = { text: string; passages: string[]; /** Names one of the article's positions, as in `positionsOf`. */ position: string | null };
export type Answer = { outcome: "answered"; paragraphs: Paragraph[] } | { outcome: "not_covered" | "personal" };
/** An earlier question in the same conversation, with the answer as it was shown. */
export type Turn = { question: string; answer: string };

export const ASK = { question: 500, answer: 6000, turns: 3, paragraphs: 6, paragraph: 900 };

/** Written by us, so that the two answers that matter most for safety never vary. */
export const FIXED = {
  not_covered: "This article and its sources do not answer that, so the assistant leaves it open instead of guessing. A scholar you trust can help you further.",
  personal: "This is a question about a real situation, and the assistant cannot give a ruling on it. Please ask a scholar you trust, who can listen to the details. If someone is in danger, contact the emergency services where you are first.",
};

export const ANSWER_SCHEMA = {
  type: "object",
  properties: {
    outcome: { type: "string", enum: ["answered", "not_covered", "personal"] },
    paragraphs: {
      type: "array",
      items: {
        type: "object",
        properties: { text: { type: "string" }, passages: { type: "array", items: { type: "string" } }, position: { anyOf: [{ type: "string" }, { type: "null" }] } },
        required: ["text", "passages", "position"], additionalProperties: false,
      },
    },
  },
  required: ["outcome", "paragraphs"], additionalProperties: false,
};

/** The article's positions, each with a short name to refer to. */
export const positionsOf = ({ topic }: Article): Record<string, Position> => Object.fromEntries(
  topic.sections.flatMap((s) => s.blocks).flatMap((b) => (b.type === "positions" ? b.items : [])).map((p, i) => [`view-${i + 1}`, p]),
);

/** Everything the assistant may use, as text. */
export function material(article: Article, others: TopicSummary[]): string {
  const { topic, works, scholars } = article, names = Object.entries(positionsOf(article));
  const nameOf = (p: Position) => names.find(([, x]) => x === p)![0];
  const passages = citations(topic).flatMap((id) => article.passages[id] ?? []).map((p) => ({
    id: p.id, kind: works[p.work].kind, work: works[p.work].title, author: scholars[works[p.work].author ?? ""]?.name ?? null,
    place: p.ref, arabic: p.arabic, english: p.translation, gradings: p.gradings,
  }));
  return JSON.stringify({
    title: topic.title, question: topic.question, short_answer: topic.answer,
    sections: topic.sections.map((s) => ({
      name: SECTIONS[s.kind],
      text: s.blocks.flatMap<unknown>((b) => (b.type === "positions" ? b.items.map((p) => ({ position: nameOf(p), holder: p.holder, school: p.school, standing: p.standing, text: p.text })) : textsOf(b))),
    })),
    passages, other_articles: others.filter((t) => t.slug !== topic.slug).map(({ title, question }) => ({ title, question })),
  });
}

const QUOTED = /[“"]([^”"]+)[”"]/g;
const numbers = (text: string) => text.match(/\d+(?:[.,:]\d+)*/g) ?? [];
const letters = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f'’‘`ʿʾ]/g, "").toLowerCase();
/** Names as they are written in English: a first part that announces one, then the name itself. */
const NAMES = /\b(?:Ibn|Bin|Abu|Umm|Imam|Imām|Shaykh|Sheikh|Shaikh|Mufti|Dr\.?|[Aa]l-)[ ]?(?:al-|[Aa]n-|[Aa]s-|[Aa]t-)?[A-Z][\p{L}'’-]+/gu;
const RULING = /\b(you (must|should|have to|ought to|need to|may not|must not|are (allowed|permitted|required|obliged|forbidden))|(halal|haram|permissible|forbidden|obligatory|allowed) for you|(my|this) (ruling|fatwa|verdict)|i (rule|advise|recommend))\b/i;
const AGREED = /\b(consensus|ijma\w*|unanim\w+|all (the )?(scholars|schools|muslims|jurists)|every (scholar|school)|(scholars|schools|jurists|muslims|they) (all )?agree\w*|no (scholar|one|jurist)\w* (differ|disagree|dispute)\w*|agreement)\b/i;
const MOST = /\b(majority|most (scholars|jurists|of the (scholars|jurists))|jumhur)\b/i;
const FROM_PROPHET = /\b(prophet|messenger)\b[^.]{0,60}\b(said|says|told|taught|commanded|ordered|forbade|promised|warned)\b/i;
const FROM_QURAN = /\b(quran|qur'an|allah|god|verse)\b[^.]{0,40}\b(says?|said|states?|commands?|commanded|tells?|promises?|forbids?|asks?)\b/i;

/** The answer, or what is wrong with it in a few words for the log. Never part of the answer itself. */
export function checkAnswer(value: unknown, article: Article): { answer: Answer } | { wrong: string } {
  const { outcome, paragraphs } = (value ?? {}) as { outcome?: unknown; paragraphs?: unknown };
  if (outcome === "not_covered" || outcome === "personal") return { answer: { outcome } };
  if (outcome !== "answered" || !Array.isArray(paragraphs) || !paragraphs.length || paragraphs.length > ASK.paragraphs) return { wrong: "shape" };

  const positions = positionsOf(article), ours = [article.topic.answer?.text ?? "", ...article.topic.sections.flatMap((s) => s.blocks).flatMap(textsOf)];
  const checked: Paragraph[] = [];
  for (const raw of paragraphs as Partial<Paragraph>[]) {
    const { text, passages: ids, position } = raw ?? {};
    if (typeof text !== "string" || !text.trim() || text.length > ASK.paragraph || !Array.isArray(ids) || (position !== null && typeof position !== "string")) return { wrong: "shape" };
    if (!ids.length) return { wrong: "no source" };
    if (!ids.every((id) => typeof id === "string" && Object.hasOwn(article.passages, id))) return { wrong: "unknown source" };
    if (position !== null && !Object.hasOwn(positions, position)) return { wrong: "unknown position" };
    if (/https?:|www\.|\[\[/.test(text)) return { wrong: "link" };

    const cited = ids.map((id) => article.passages[id]), view = position === null ? null : positions[position];
    const works = cited.map((p) => article.works[p.work]);
    const near = (p: Passage) => ours.filter((t) => citedIn(t).includes(p.id));
    const evidence = [
      ...cited.flatMap((p) => [p.translation ?? "", p.ref, p.label, ...p.gradings.flatMap((g) => [g.grade, g.by]), ...near(p)]),
      ...works.flatMap((w) => { const a = article.scholars[w.author ?? ""]; return [w.title, w.edition, a ? `${a.name} ${a.died_ah} ${a.died_ce}` : ""]; }),
      view ? `${view.holder} ${view.text}` : "",
    ].join(" ");

    for (const [, words] of text.matchAll(QUOTED)) if (!cited.some((p) => has(p.translation, words.replace(/[.,;?!]$/, "")))) return { wrong: "quotation" };
    for (const [words] of text.matchAll(ARABIC)) if (!cited.some((p) => has(p.arabic, words.trim()))) return { wrong: "arabic" };
    const known = new Set(numbers(evidence));
    if (!numbers(text).every((n) => known.has(n))) return { wrong: "number" };
    const names = letters(evidence);
    if (!(text.match(NAMES) ?? []).every((n) => names.includes(letters(n).replace(/^(imam|shaykh|sheikh|shaikh|mufti|dr\.?) /, "").replace(/s$/, "")))) return { wrong: "name" };
    if (RULING.test(text)) return { wrong: "ruling" };
    const said = cited.map((p) => p.translation ?? "").join(" ");
    if (AGREED.test(text) && view?.standing !== "agreed" && !/\b(agree\w*|consensus|unanim\w+)\b/i.test(said)) return { wrong: "agreement" };
    if (MOST.test(text) && view?.standing !== "majority" && !/\b(majority|most)\b/i.test(said)) return { wrong: "majority" };
    if (FROM_PROPHET.test(text) && !works.some((w) => w.kind === "hadith") && !/\b(prophet|messenger)\b/i.test(said)) return { wrong: "hadith" };
    if (FROM_QURAN.test(text) && !works.some((w) => w.kind === "quran") && !/\b(quran|allah|verse|god)\b/i.test(said)) return { wrong: "verse" };
    checked.push({ text: text.trim(), passages: [...new Set(ids)], position });
  }
  return { answer: { outcome, paragraphs: checked } };
}

/** An answer as plain text, for the next question and for a report. */
export const asText = (answer: Answer, article: Article) => answer.outcome === "answered"
  ? answer.paragraphs.map((p) => `${p.text} (${p.passages.map((id) => article.passages[id].label).join("; ")})`).join("\n\n")
  : FIXED[answer.outcome];

export function readQuestion(value: unknown): { slug: string; question: string; earlier: Turn[] } | null {
  const { slug, question, earlier } = (value ?? {}) as Record<string, unknown>;
  const words = (x: unknown, most: number) => (typeof x === "string" && x.trim() && x.length <= most ? x.trim() : null);
  const asked = words(question, ASK.question);
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(slug) || !asked || !Array.isArray(earlier) || earlier.length > ASK.turns) return null;
  const turns = earlier.map((t) => ({ question: words(t?.question, ASK.question), answer: words(t?.answer, ASK.answer) }));
  return turns.every((t): t is Turn => Boolean(t.question && t.answer)) ? { slug, question: asked, earlier: turns } : null;
}
