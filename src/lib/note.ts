/**
 * The day's note: a summary, something to celebrate, something that needs care, and one step.
 * The app writes it from rules. When it is switched on, Claude writes it from the same facts.
 * Either way every line names the facts it rests on, and those facts, counted by the app, are
 * shown beside it.
 */
export type Fact = { id: string; text: string };
export type Line = { text: string; facts: string[] };
export type Step = Line & {
  /** A goal for today, which one tap adds. */
  goal?: string;
  /** A daily Quran target that one tap sets. */
  pages?: number;
};
export type Note = { summary: Line; celebrate?: Line; attention?: Line; step?: Step };

export const LIMITS = { facts: 40, fact: 200, line: 240, goal: 80 };

const line = {
  type: "object",
  properties: { text: { type: "string" }, facts: { type: "array", items: { type: "string" } } },
  required: ["text", "facts"],
  additionalProperties: false,
} as const;
const orNone = <T extends object>(schema: T) => ({ anyOf: [schema, { type: "null" }] });

/** What Claude must answer with. */
export const NOTE_SCHEMA = {
  type: "object",
  properties: {
    summary: line,
    celebrate: orNone(line),
    attention: orNone(line),
    step: orNone({ ...line, properties: { ...line.properties, goal: { type: "string" } }, required: ["text", "facts", "goal"] }),
  },
  required: ["summary", "celebrate", "attention", "step"],
  additionalProperties: false,
};

const numbers = (text: string) => text.match(/\d+(?:[.,]\d+)*/g) ?? [];
/** Religious claims belong to the sourced content of the app, never to a generated text. */
const CLAIMS = /\b(hadiths?|prophet|messenger|allah|verses?|ayahs?|ayat|surahs?|sunnah|rewards?|sins?|sinful|haram|halal|makruh|fard|wajib|obligat\w+|punish\w+|jannah|paradise|hell\w*)\b/gi;

export function readFacts(value: unknown): Fact[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > LIMITS.facts) return null;
  const facts = value.map((f) => ({ id: String(f?.id ?? ""), text: String(f?.text ?? "").replace(/\s+/g, " ").trim() }));
  const fine = facts.every((f) => /^f\d{1,2}$/.test(f.id) && f.text && f.text.length <= LIMITS.fact);
  return fine && new Set(facts.map((f) => f.id)).size === facts.length ? facts : null;
}

/**
 * Checks a generated note against the facts it was given. The whole note is refused when a line
 * rests on no fact, holds a number that its facts do not, or makes a religious claim.
 */
export function checkNote(value: unknown, facts: Fact[]): Note | null {
  const known = new Map(facts.map((f) => [f.id, f.text]));
  const all = facts.map((f) => f.text).join(" ").toLowerCase();
  const claims = (text: string) => (text.match(CLAIMS) ?? []).some((word) => !all.includes(word.toLowerCase()));

  function check(part: unknown): Line | null {
    const { text, facts: ids } = (part ?? {}) as Partial<Line>;
    if (typeof text !== "string" || !text.trim() || text.length > LIMITS.line || !Array.isArray(ids) || !ids.length || !ids.every((id) => known.has(id))) return null;
    const allowed = new Set(numbers(ids.map((id) => known.get(id)).join(" ")));
    return numbers(text).every((n) => allowed.has(n)) && !claims(text) ? { text: text.trim(), facts: ids } : null;
  }

  const raw = (value ?? {}) as Record<keyof Note, unknown>;
  const summary = check(raw.summary);
  if (!summary) return null;
  const note: Note = { summary };
  for (const key of ["celebrate", "attention", "step"] as const) {
    if (raw[key] == null) continue;
    const checked = check(raw[key]);
    if (!checked) return null;
    if (key !== "step") { note[key] = checked; continue; }
    const goal = (raw.step as Partial<Step>).goal;
    if (typeof goal !== "string" || goal.length > LIMITS.goal || claims(goal)) return null;
    note.step = { ...checked, ...(goal.trim() && { goal: goal.trim() }) };
  }
  return note;
}
