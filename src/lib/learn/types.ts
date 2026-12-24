/**
 * The shape of Deeper Understanding. The files in content/learn, the database and the screens all
 * use it, so an article looks the same as a draft and once it is published.
 */
export type School = "hanafi" | "maliki" | "shafii" | "hanbali";

export type Scholar = { id: string; name: string; arabic: string; died_ah: number; died_ce: number; school: School | null };

export type Work = {
  id: string; title: string; arabic: string;
  kind: "quran" | "hadith" | "classical" | "study";
  /** A scholar's id. Null for the Quran. */
  author: string | null;
  /** The copy that the words were taken from. */
  edition: string;
  url: string;
  /** What may be done with the words, and where that is said. */
  licence: string;
  /** `cleared` and `quote` may be stored and shown. `link` and `unknown` may only be linked to. */
  rights: "cleared" | "quote" | "link" | "unknown";
};

export type Passage = {
  id: string; work: string;
  /** Where it is in the work, in full, and the short name shown in the text. */
  ref: string; label: string; url: string;
  arabic: string; translation: string | null; translator: string | null;
  /** Hadith only: what was said about it, and by whom. */
  gradings: { grade: string; by: string }[];
  /** The person who compared these words with the source. Null until someone has. */
  checked: { by: string; on: string; against: string } | null;
};

export const LEVELS = ["simple", "detailed", "classical"] as const;
export type Level = (typeof LEVELS)[number];

/** `agreed` needs a citation of who reported the agreement. */
export type Standing = "agreed" | "majority" | "disputed";

type Shown = { /** Left out when a block belongs to every level. */ levels?: Level[] };
/** `[[passage-id]]` in any text becomes a reference that opens the passage. */
export type Block = Shown & (
  | { type: "text"; text: string }
  | { type: "quote"; passage: string; excerpt?: { arabic: string; translation: string } }
  | { type: "positions"; items: Position[] }
  | { type: "objection"; objection: string; response: string }
);
/** One scholar's or group's view, in our words. Never a quotation. */
export type Position = { scholar: string | null; holder: string; school: School | null; standing: Standing; text: string };

export const SECTIONS = {
  why: "Why it matters",
  quran: "What the Quran says",
  hadith: "What the hadith say",
  context: "History and language",
  scholars: "How scholars explained it",
  differences: "Where scholars differ",
  objections: "Common objections",
  conclusion: "What we can conclude",
  reading: "Further reading",
} as const;
export type SectionKind = keyof typeof SECTIONS;
export type TopicSection = { kind: SectionKind; blocks: Block[] };

export const CATEGORIES = {
  creed: "Islamic theology and creed",
  women: "Women and family in Islam",
  marriage: "Marriage and divorce",
  society: "Islam and modern society",
  hadith: "Hadith authenticity and methodology",
  fiqh: "Fiqh and differences between madhhabs",
  history: "Islamic history",
  religions: "Islam and other religions",
  objections: "Common objections and difficult questions",
  character: "Good character",
} as const;
export type Category = keyof typeof CATEGORIES;

export type TopicSummary = {
  slug: string; title: string; question: string; summary: string; category: Category;
  /** Other words that people search for. */
  terms?: string[];
  /**
   * `sources` is a page of verses and hadith in their own words, with nothing explained. It is the
   * only kind that can be published without a scholar's review, and says so. See check.ts.
   */
  format?: "sources";
};
export type Topic = TopicSummary & {
  /** The short answer, shown before everything else. Null on a page of sources. */
  answer: { standing: Standing; text: string } | null;
  sections: TopicSection[];
  related: string[];
};

export type Library = { scholars: Scholar[]; works: Work[]; passages: Passage[] };
export type Review = { reviewer: string; credentials: string; on: string };

/** A topic with everything it cites. */
export type Article = {
  topic: Topic;
  passages: Record<string, Passage>;
  works: Record<string, Work>;
  scholars: Record<string, Scholar>;
  related: TopicSummary[];
  /** Null on a draft, and on a page of sources. */
  review: Review | null;
  /** Only for the person who writes it. Never on the live site. */
  draft?: boolean;
};

/** What the page for reviewers lists: the newest version of an article, and how far it has come. */
export type Pending = {
  slug: string; title: string; number: number; format: "sources" | null;
  /** The version on the site, if there is one. */
  published: number | null;
  decision: "approve" | "return" | null; note: string | null; reviewer: string | null;
  cited: number; checked: number;
};
export type Report = { id: number; topic: string; note: string; question: string | null; answer: string | null; on: string };
export type LearnRole = "editor" | "reviewer" | "tester";
