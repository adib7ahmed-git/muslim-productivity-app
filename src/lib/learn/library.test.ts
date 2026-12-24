import { describe, expect, it } from "vitest";
import { summaryOf } from "./article";
import { drafts } from "./drafts";
import { ahead, merge, readMarks, unfinished, type Mark } from "./reading";
import { search } from "./search";

const topics = drafts.map(summaryOf);
const find = (query: string) => search(topics, query).map((t) => t.slug);

describe("searching articles", () => {
  it("finds an article by its title, other words for it, or its subject", () => {
    expect(find("four schools")).toEqual(["why-schools-differ"]);
    expect(find("Madhhab")).toEqual(["why-schools-differ"]);
    expect(find("JIZYA")).toEqual(["no-compulsion"]);
    expect(find("authenticity")).toContain("judging-hadith");
  });
  it("does not mind apostrophes, accents, or Arabic vowels and forms of letters", () => {
    expect(find("shafi'i")).toEqual(find("shafii"));
    expect(find("shafi’i")).toEqual(["why-schools-differ"]);
    expect(find("إِكْرَاه")).toEqual(["no-compulsion"]);
    expect(find("اكراه")).toEqual(["no-compulsion"]);
  });
  it("needs every word, and shows everything for none", () => {
    expect(find("schools jizya")).toEqual([]);
    expect(find("  ")).toHaveLength(topics.length);
  });
});

describe("what was read", () => {
  const mark = (at: string, change: Partial<Mark> = {}): Mark => ({ saved: false, level: "simple", part: "quran", finished: false, at, ...change });
  const early = mark("2027-01-01T10:00:00Z"), late = mark("2027-01-02T10:00:00+00:00", { saved: true });
  it("keeps the later change of each article", () => {
    expect(merge({ a: early, b: late }, { a: late, b: early, c: early })).toEqual({ a: late, b: late, c: early });
    expect(ahead({ a: late, b: early }, { a: early, b: early })).toEqual([["a", late]]);
  });
  it("offers to go on with the last article that was not finished", () => {
    const list = [{ slug: "a" }, { slug: "b" }, { slug: "c" }];
    expect(unfinished(list, { a: early, b: late, c: mark("2027-01-03T00:00:00Z", { finished: true }) })?.slug).toBe("b");
    expect(unfinished(list, { a: mark("2027-01-03T00:00:00Z", { part: null, saved: true }) })).toBeUndefined();
  });
  it("takes nothing with another shape from storage", () => {
    expect(readMarks("x")).toEqual({});
    expect(readMarks({ a: null, b: { at: "never" }, c: { at: early.at, level: "expert", part: 4 } })).toEqual({ c: mark(early.at, { part: null }) });
  });
});
