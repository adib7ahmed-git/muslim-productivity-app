import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assemble, citations, minutes, pieces, sectionsAt } from "./article";
import { problems, unready } from "./check";
import { drafts, library } from "./drafts";
import type { Block, Library, SectionKind, Topic } from "./types";

const topicWith = (kind: SectionKind, ...blocks: Block[]): Topic => ({ ...drafts[0], sections: [{ kind, blocks }] });
const said = (topic: Topic, lib: Library = library) => problems(lib, [topic]).join("\n");
const passage = (id: string, change: object): Library => ({ ...library, passages: library.passages.map((p) => (p.id === id ? { ...p, ...change } : p)) });

describe("the content files", () => {
  it("have nothing wrong with them", () => expect(problems(library, drafts)).toEqual([]));
  it("are all listed in drafts.ts", () => expect(drafts.map((t) => `${t.slug}.json`).sort()).toEqual(readdirSync("content/learn/topics").sort()));
  it("have no passage that nothing cites", () => expect(library.passages.map((p) => p.id).filter((id) => !drafts.some((t) => citations(t).includes(id)))).toEqual([]));
});

describe("a quotation", () => {
  it("is refused when a word of it was changed", () => {
    const text = "He said that without it “whoever wished could say what they wanted”. [[ibn-al-mubarak-chains]]";
    expect(said(topicWith("why", { type: "text", text }))).toContain("is not in a passage cited beside it");
    expect(said(topicWith("why", { type: "text", text: text.replace("they", "he") }))).toBe("");
  });
  it("is refused without its reference", () => expect(said(topicWith("why", { type: "text", text: "“whoever wished could say what he wanted”" }))).toContain("is not in a passage"));
  it("is refused in Arabic too", () => {
    expect(said(topicWith("why", { type: "text", text: "الإِسْنَادُ مِنَ الدِّينِ [[ibn-al-mubarak-chains]]" }))).toBe("");
    expect(said(topicWith("why", { type: "text", text: "الإِسْنَادُ مِنَ العِلْمِ [[ibn-al-mubarak-chains]]" }))).toContain("is not in a passage");
  });
  it("can be a part of a passage, but not a changed part", () => {
    const quote = (translation: string): Block => ({ type: "quote", passage: "bukhari-3461", excerpt: { arabic: "بَلِّغُوا عَنِّي وَلَوْ آيَةً", translation } });
    expect(said(topicWith("hadith", quote("Convey (my teachings) to the people even if it were a single sentence")))).toBe("");
    expect(said(topicWith("hadith", quote("Convey my teachings to all people")))).toContain("differs from the passage");
  });
  it("cannot come from a passage that does not exist", () => expect(said(topicWith("quran", { type: "quote", passage: "quran-115-1" }))).toContain("unknown passage"));
});

describe("evidence", () => {
  it("in the hadith section is a hadith", () => expect(said(topicWith("hadith", { type: "quote", passage: "ibn-sirin-chains" }))).toContain("not from the hadith"));
  it("needs a grading when it is a hadith", () => expect(said(drafts[0], passage("bukhari-3461", { gradings: [] }))).toContain("without a grading"));
  it("cannot be stored from a work that may only be linked to", () =>
    expect(said(drafts[0], { ...library, works: library.works.map((w) => (w.id === "bukhari" ? { ...w, rights: "link" } : w)) })).toContain("cannot be stored"));
});

describe("a scholar's position", () => {
  const position = (change: object): Block => ({ type: "positions", items: [{ scholar: "shafii", holder: "al-Shafi'i", school: "shafii", standing: "disputed", text: "A view. [[shafii-support]]", ...change }] });
  it("needs a citation", () => expect(said(topicWith("differences", position({ text: "A view." })))).toContain("needs a citation"));
  it("cannot claim agreement without saying who reported it", () => expect(said(topicWith("differences", position({ standing: "agreed", text: "A view." })))).toContain("without citing who reported it"));
  it("belongs to a scholar in the library", () => expect(said(topicWith("differences", position({ scholar: "someone" })))).toContain("unknown scholar"));
});

describe("an article", () => {
  it("cannot be published until every passage was compared with its source", () => {
    expect(unready(drafts[0], library.passages)).toEqual(citations(drafts[0]));
    expect(unready(drafts[0], library.passages.map((p) => ({ ...p, checked: { by: "A reviewer", on: "2027-01-01", against: "The printed edition" } })))).toEqual([]);
  });
  it("brings along everything it cites", () => {
    const { passages, works, scholars } = assemble(drafts[0], library);
    expect(Object.keys(passages).sort()).toEqual(citations(drafts[0]).sort());
    for (const p of Object.values(passages)) expect(works[p.work]).toBeDefined();
    for (const w of Object.values(works)) if (w.author) expect(scholars[w.author]).toBeDefined();
  });
  it("leaves out sections with nothing for a level, and reads longer in more depth", () => {
    const { topic, passages } = assemble(drafts[0], library);
    expect(sectionsAt(topicWith("why", { type: "text", text: "x", levels: ["classical"] }), "simple")).toEqual([]);
    expect(minutes(topic, "simple", passages)).toBeLessThan(minutes(topic, "classical", passages));
  });
  it("cuts text into words and references", () => expect(pieces("One. [[a-b]] Two [[c]]")).toEqual([{ words: "One. " }, { passage: "a-b" }, { words: " Two " }, { passage: "c" }]));
});

describe("a page of sources, which can be published without a review", () => {
  const page = drafts.find((t) => t.slug === "patience")!;
  const wrong = (change: Partial<typeof page>, passages = library.passages) => problems({ ...library, passages }, [{ ...page, ...change }]).join("\n");
  it("holds verses and hadith and nothing of ours", () => {
    expect(wrong({})).toBe("");
    expect(wrong({ answer: { standing: "agreed", text: "Patience is good. [[quran-2-153]]" } })).toContain("nothing else");
    expect(wrong({ sections: [{ kind: "quran", blocks: [{ type: "text", text: "This verse means a lot." }] }] })).toContain("nothing else");
    expect(wrong({ sections: [{ kind: "scholars", blocks: [{ type: "quote", passage: "tabari-preferred" }] }] })).toContain("not a verse or a hadith");
  });
  it("is not on a subject that needs an explanation", () => {
    for (const category of ["creed", "marriage", "fiqh", "women"] as const) expect(wrong({ category })).toContain("needs an explanation");
  });
  it("uses published translations and hadith graded sahih or hasan", () => {
    const but = (change: object) => library.passages.map((p) => (p.id === "bukhari-1302" ? { ...p, ...change } : p));
    expect(wrong({}, but({ translator: "NIYYAH draft translation" }))).toContain("published translation");
    expect(wrong({}, but({ gradings: [{ grade: "Da'if", by: "someone" }] }))).toContain("not graded");
  });
  it("is the only kind without a short answer", () => {
    expect(wrong({ format: undefined })).toContain("has no short answer");
  });
});
