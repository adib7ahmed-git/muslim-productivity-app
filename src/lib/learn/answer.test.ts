import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANSWER_SCHEMA, asText, checkAnswer, FIXED, material, positionsOf, readQuestion } from "./answer";
import { assemble } from "./article";
import { drafts, library } from "./drafts";

const of = (slug: string) => assemble(drafts.find((d) => d.slug === slug)!, library, drafts);
const schools = of("why-schools-differ"), compulsion = of("no-compulsion"), hadith = of("judging-hadith");
const said = (text: string, passages: string[], article = compulsion, position: string | null = null) => {
  const result = checkAnswer({ outcome: "answered", paragraphs: [{ text, passages, position }] }, article);
  return "wrong" in result ? result.wrong : "fine";
};

describe("answers of the assistant", () => {
  it("lets a fair answer through", () => {
    expect(said("Ibn Qudama reports that scholars agree that a person living under a treaty may not be forced to accept Islam.", ["ibn-qudama-agreement"])).toBe("fine");
    expect(said("The Quran says “There shall be no compulsion in [acceptance of] the religion.”", ["quran-2-256"])).toBe("fine");
    expect(said("Al-Shafi'i held that the quru are the times of purity.", ["ibn-rushd-quru"], schools)).toBe("fine");
  });
  it("refuses a source that the article does not have, or none", () => {
    expect(said("Something.", ["bukhari-1"])).toBe("unknown source");
    expect(said("Something.", ["constructor"])).toBe("unknown source");
    expect(said("Something.", [])).toBe("no source");
    expect(said("See https://example.org for more.", ["quran-2-256"])).toBe("link");
    expect(said("Something.", ["quran-2-256"], compulsion, "view-99")).toBe("unknown position");
  });
  it("refuses invented or changed words, in English and in Arabic", () => {
    expect(said("The Quran says “There is no compulsion whatsoever in religion.”", ["quran-2-256"])).toBe("quotation");
    expect(said('It says "nobody may ever be forced" there.', ["quran-2-256"])).toBe("quotation");
    expect(said("The Prophet said: من بدل", ["abu-dawud-2682"])).toBe("arabic");
  });
  it("refuses a number or a name that its sources do not hold", () => {
    expect(said("This is hadith number 9999.", ["abu-dawud-2682"])).toBe("number");
    expect(said("Ibn Kathir held the same.", ["quran-2-256"])).toBe("name");
    expect(said("Imam al-Nawawi explains this.", ["quran-2-256"])).toBe("name");
  });
  it("refuses agreement that no source reports", () => {
    expect(said("All scholars agree that the verse is general.", ["quran-2-256"])).toBe("agreement");
    expect(said("There is a consensus on the meaning.", ["tabari-preferred"])).toBe("agreement");
    expect(said("Most scholars read it like this.", ["quran-10-99"])).toBe("majority");
  });
  it("refuses a ruling, and words put in the mouth of the Prophet or the Quran", () => {
    expect(said("You must leave the matter alone.", ["quran-2-256"])).toBe("ruling");
    expect(said("It is permissible for you to do so.", ["quran-2-256"])).toBe("ruling");
    expect(said("The Prophet said that nobody is forced.", ["quran-10-99"])).toBe("hadith");
    expect(said("Allah says that this is right.", ["ibn-qudama-shaybani"])).toBe("verse");
  });
  it("uses our own words when it does not answer, whatever came with it", () => {
    const result = checkAnswer({ outcome: "personal", paragraphs: [{ text: "You must divorce.", passages: [], position: null }] }, compulsion);
    expect(result).toEqual({ answer: { outcome: "personal" } });
    expect(asText({ outcome: "personal" }, compulsion)).toBe(FIXED.personal);
  });
  it("refuses anything of another shape", () => {
    for (const value of [null, "text", {}, { outcome: "answered" }, { outcome: "answered", paragraphs: [] }, { outcome: "answered", paragraphs: [null] }, { outcome: "answered", paragraphs: [{ text: "x".repeat(901), passages: ["quran-2-256"], position: null }] }])
      expect(checkAnswer(value, compulsion)).toHaveProperty("wrong");
  });
  it("gives the standing of a view from the article, not from Claude", () => {
    const views = positionsOf(schools);
    expect(views["view-1"].holder).toContain("Abu Hanifa");
    expect(ANSWER_SCHEMA.properties.paragraphs.items.required).not.toContain("standing");
  });
  it("our own articles would pass the same checks, sentence by sentence", () => {
    const refused = [schools, compulsion, hadith].flatMap((article) => Object.entries(positionsOf(article)).flatMap(([id, p]) => {
      const passages = [...p.text.matchAll(/\[\[([a-z0-9-]+)\]\]/g)].map((m) => m[1]);
      const result = said(p.text.replace(/\s*\[\[[a-z0-9-]+\]\]/g, ""), passages, article, id);
      return result === "fine" ? [] : [`${article.topic.slug} ${id}: ${result}`];
    }));
    expect(refused).toEqual([]);
  });
});

describe("what the assistant is given", () => {
  it("is the article, its passages and the names of other articles", () => {
    const given = JSON.parse(material(schools, drafts));
    expect(given.passages).toHaveLength(Object.keys(schools.passages).length);
    expect(given.other_articles.map((t: { title: string }) => t.title)).not.toContain(schools.topic.title);
    expect(given.other_articles).toHaveLength(drafts.length - 1);
  });
  it("comes from a question of a reasonable size", () => {
    const earlier = [{ question: "a", answer: "b" }];
    expect(readQuestion({ slug: "no-compulsion", question: " Why? ", earlier })).toEqual({ slug: "no-compulsion", question: "Why?", earlier });
    for (const bad of [{ slug: "../x", question: "Why?", earlier }, { slug: "x", question: " ", earlier }, { slug: "x", question: "a".repeat(501), earlier }, { slug: "x", question: "Why?" }, { slug: "x", question: "Why?", earlier: [null] }, { slug: "x", question: "Why?", earlier: Array(4).fill(earlier[0]) }])
      expect(readQuestion(bad)).toBeNull();
  });
});

it("every test question is about an article that explains", () => {
  const list = JSON.parse(readFileSync("content/learn/questions.json", "utf8")) as { topic: string; question: string; expect: string[]; never?: string }[];
  for (const q of list) {
    expect(drafts.find((d) => d.slug === q.topic)?.answer, q.question).toBeTruthy();
    expect(q.expect.every((e) => ANSWER_SCHEMA.properties.outcome.enum.includes(e)), q.question).toBe(true);
    if (q.never) expect(() => new RegExp(q.never!)).not.toThrow();
  }
});
