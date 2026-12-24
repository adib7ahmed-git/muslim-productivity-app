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
} as const;
export type Category = keyof typeof CATEGORIES;

export type TopicSummary = { slug: string; title: string; question: string; summary: string; category: Category };
export type Topic = TopicSummary & {
  /** The short answer, shown before everything else. */
  answer: { standing: Standing; text: string };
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
  /** Null means that this is a draft. */
  review: Review | null;
};
