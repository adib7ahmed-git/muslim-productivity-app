import { CATEGORIES, type TopicSummary } from "./types.ts";

/** One spelling for letters that are written in more than one way, in English and in Arabic. */
export const plain = (text: string) => text
  .normalize("NFKD").replace(/[\u0300-\u036f\u064b-\u0655\u0670\u0640]/g, "")
  .replace(/['’‘`ʿʾ]/g, "").replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Topics in which every word is found, as a word or the start of one. */
export function search<T extends TopicSummary>(topics: T[], query: string): T[] {
  const words = plain(query).split(" ").filter(Boolean);
  if (!words.length) return topics;
  return topics.filter((t) => {
    const all = ` ${plain([t.title, t.question, t.summary, CATEGORIES[t.category], ...(t.terms ?? [])].join(" "))}`;
    return words.every((word) => all.includes(` ${word}`));
  });
}
