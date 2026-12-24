import { formatDate, type DateKey } from "@/lib/dates";
import type { Category, Challenge, CoverName, Emoji, News, NewsKind, Post, Purpose, Reason, Role, Visibility } from "./types";

/** Everything the Circles say that is not in a component: names of choices, ideas, problems and news. */
export const PURPOSES: { value: Purpose; label: string; cover: CoverName }[] = [
  { value: "faith", label: "Faith and worship", cover: "forest" },
  { value: "quran", label: "Quran consistency", cover: "olive" },
  { value: "wellbeing", label: "Fitness and wellbeing", cover: "clay" },
  { value: "growth", label: "Personal development", cover: "night" },
  { value: "ramadan", label: "Ramadan goals", cover: "plum" },
  { value: "general", label: "General accountability", cover: "stone" },
];
export const purposeName = (purpose: Purpose) => PURPOSES.find((p) => p.value === purpose)!.label;
export const COVERS: { value: CoverName; label: string }[] = [
  { value: "forest", label: "Forest" }, { value: "olive", label: "Olive" }, { value: "night", label: "Night" }, { value: "clay", label: "Clay" }, { value: "plum", label: "Plum" }, { value: "stone", label: "Stone" },
];
export const ROLES: Record<Role, string> = { creator: "Creator", moderator: "Moderator", member: "Member" };
export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "faith", label: "Faith" }, { value: "growth", label: "Personal development" }, { value: "fitness", label: "Fitness" }, { value: "ramadan", label: "Ramadan" }, { value: "other", label: "Something else" },
];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const SEEN: Record<Visibility, string> = { private: "Private to you", general: "Your Circle knows that you met a goal", circle: "Shared with your Circle" };

/** Places to begin from. They hold no rulings and no promises, only things people often set out to do. */
type Idea = Pick<Challenge, "title" | "category"> & Partial<Pick<Challenge, "kind" | "frequency" | "times" | "target" | "unit" | "description">> & { days?: number };
export const IDEAS: Idea[] = [
  { category: "faith", title: "Read Quran every day" },
  { category: "faith", title: "Pray the five daily prayers" },
  { category: "faith", title: "Morning and evening adhkar" },
  { category: "faith", title: "Memorise one new surah", kind: "together", target: 5, unit: "surahs", description: "One for each of us. Add yours when you know it by heart." },
  { category: "growth", title: "Read for 20 minutes", target: 20, unit: "minutes" },
  { category: "growth", title: "Wake up earlier" },
  { category: "growth", title: "Less screen time" },
  { category: "growth", title: "Finish three important tasks", target: 3, unit: "tasks" },
  { category: "fitness", title: "Exercise three times a week", frequency: "weekly", times: 3 },
  { category: "fitness", title: "Walk 8,000 steps", target: 8000, unit: "steps" },
  { category: "fitness", title: "Keep to a bedtime" },
  { category: "ramadan", title: "Fast the days of Ramadan", description: "Where it applies to you. Days you are exempt from are never counted." },
  { category: "ramadan", title: "Read a daily portion of Quran" },
  { category: "ramadan", title: "Attend Taraweeh" },
  { category: "ramadan", title: "A daily act of charity" },
];
export const ENCOURAGEMENTS = ["May Allah make it easy for you.", "Every small step counts. Keep going.", "I am glad that we are doing this together.", "Tomorrow is a new day. I am with you."];
export const REACTION_NAMES: Record<Emoji, string> = { "❤️": "Love", "🤲": "Dua", "⭐": "Well done", "💪": "Strength" };
export const REASONS: { value: Reason; label: string }[] = [
  { value: "unkind", label: "Unkind or judging" }, { value: "harassment", label: "Harassment" }, { value: "inappropriate", label: "Not appropriate" }, { value: "spam", label: "Spam" }, { value: "other", label: "Something else" },
];

export const NEWS: { value: NewsKind; label: string; hint?: string }[] = [
  { value: "invitations", label: "Invitations" },
  { value: "requests", label: "Requests to join" },
  { value: "encouragement", label: "Encouragement", hint: "Messages, comments and reactions to you" },
  { value: "announcements", label: "Announcements" },
  { value: "challenges", label: "New challenges and goals" },
  { value: "reminders", label: "Open check-ins", hint: "A line on Today while one is open" },
  { value: "deadlines", label: "Challenges that end soon" },
  { value: "milestones", label: "What your Circle reached" },
  { value: "checkins", label: "Check-ins of others", hint: "At most one a day for each Circle" },
];

/** What a refusal means. The words come from circle_fail and circle_need in the database. */
const PROBLEMS: Record<string, string> = {
  offline: "Not saved. Check your connection and try again.",
  missing: "Circles are not switched on yet.",
  "signed-out": "Sign in again to go on.",
  "not-a-member": "You are not in this Circle any more.",
  "not-allowed": "Only the people who run this Circle can do that.",
  "wrong-date": "That date is not possible here. Check it and try again.",
  "wrong-email": "That email address does not look right.",
  "slow-down": "That is a lot for one day. Try again tomorrow.",
  "too-many-circles": "You are in 20 Circles, which is the most at one time. Leave one first.",
  "too-many-links": "There are 20 open links already. Withdraw one first.",
  "too-many-challenges": "There are 20 open challenges, which is the most at one time. Finish one first.",
  "too-late": "This challenge was only open to join before it began.",
  "not-taking-part": "Join the challenge first.",
  full: "The Circle is full. It holds 30 people.",
  gone: "This has changed since you opened it. Close it and look again.",
  empty: "Write something first.",
};
export const explain = (problem: string) => PROBLEMS[problem] ?? "Something went wrong. Try again in a moment.";

const short = (key: DateKey) => formatDate(key, { day: "numeric", month: "short" });
export const span = (c: Pick<Challenge, "startsOn" | "endsOn">) => (c.endsOn ? `${short(c.startsOn)} to ${short(c.endsOn)}` : `Since ${short(c.startsOn)}`);
export const amount = (n: number, unit: string) => `${n.toLocaleString("en-GB")}${unit ? ` ${unit}` : ""}`;

/** "Every day, 20 minutes". */
export function rhythm(c: Pick<Challenge, "kind" | "frequency" | "times" | "weekdays" | "target" | "unit">): string {
  if (c.kind === "together") return `${amount(c.target, c.unit)} together`;
  const often = c.frequency === "daily" ? "Every day" : c.frequency === "weekly" ? (c.times === 1 ? "Once a week" : `${c.times} times a week`) : (c.weekdays ?? []).toSorted((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => WEEKDAYS[d]).join(", ");
  return c.target > 1 || c.unit ? `${often}, ${amount(c.target, c.unit)}` : often;
}

/** Without the name, which stands before it. `name` finds the people in it. */
export function deed(post: Post, name: (id: string) => string): string {
  const what = post.challenge?.title;
  switch (post.kind) {
    case "joined": return "joined the Circle";
    case "challenge": return post.challenge?.kind === "together" ? `started a shared goal: ${what}` : `started a challenge: ${what}`;
    case "encouragement": return `to ${name(post.person!)}`;
    case "announcement": return "announced";
    case "reflection": return "shared a reflection";
    case "milestone": return post.milestone === 1 ? `made a start with ${what}` : `has done ${post.milestone} days of ${what}`;
    case "checkin":
      if (!post.challenge) return post.met ? "met a goal" : "checked in";
      if (post.challenge.kind === "together") return `added ${amount(post.amount ?? 0, post.challenge.unit)} to ${what}`;
      if (post.challenge.target > 1) return `checked in to ${what}: ${amount(post.amount ?? 0, post.challenge.unit)}`;
      return post.met ? `checked in to ${what}` : `wrote about ${what}`;
    default: return what ? `about ${what}` : "";
  }
}

/** What the Circle will read, shown before it is sent. */
export function preview(name: string, c: Challenge, visibility: Visibility, n: number): string {
  if (visibility === "private") return c.kind === "together" ? "Only you see this. It stays out of the Circle’s total, so that the total cannot give you away." : "Only you see this.";
  const met = c.kind === "together" ? n > 0 : n >= c.target;
  const said = deed({ kind: "checkin", met, amount: n, challenge: visibility === "circle" ? c : null } as Post, String);
  return `Your Circle reads: ${name} ${said}.${visibility === "general" && c.kind === "together" ? " The total does not change." : ""}`;
}

export function headline(n: News): { text: string; href: string } {
  const who = n.who ?? "Someone", crowd = n.others > 0 ? `${who} and ${n.others === 1 ? "one other" : `${n.others} others`}` : who, circle = `/circles/${n.circle}`;
  switch (n.what) {
    case "invited": return { text: `${who} invited you to ${n.circleName}`, href: "/circles" };
    case "asked": return { text: `${crowd} asked to join ${n.circleName}`, href: `${circle}/members` };
    case "accepted": return { text: `You are now in ${n.circleName}`, href: circle };
    case "each": return { text: `${who} started a challenge: ${n.challenge}`, href: `${circle}/challenges` };
    case "together": return { text: `${who} started a shared goal: ${n.challenge}`, href: `${circle}/challenges` };
    case "ends": return { text: `${n.challenge} ends soon`, href: circle };
    case "checkin": return { text: `${crowd} checked in`, href: `${circle}/activity` };
    case "encouraged": return { text: `${who} sent you encouragement`, href: `${circle}/activity` };
    case "comment": return { text: `${crowd} commented on your post`, href: `${circle}/activity` };
    case "reaction": return { text: `${crowd} reacted to your post`, href: `${circle}/activity` };
    case "announcement": return { text: `${who} posted an announcement`, href: `${circle}/activity` };
    case "50": return { text: `Your Circle is halfway: ${n.challenge}`, href: circle };
    case "100": return { text: `Your Circle did it: ${n.challenge}`, href: circle };
    default: return { text: n.circleName, href: circle };
  }
}

/** From the last seven days. */
export const isRecent = (at: string, now = Date.now()) => now - Date.parse(at) < 7 * 24 * 60 * 60_000;

export function ago(at: string, now = Date.now()): string {
  const minutes = Math.floor((now - Date.parse(at)) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  if (minutes < 7 * 24 * 60) return new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(new Date(at));
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(at));
}

/** A code in two halves, which is easier to read out. */
export const spell = (code: string) => `${code.slice(0, 5)}-${code.slice(5)}`;
export const people = (n: number) => `${n} ${n === 1 ? "member" : "members"}`;
