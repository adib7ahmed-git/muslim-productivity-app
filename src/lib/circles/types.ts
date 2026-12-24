import type { DateKey } from "@/lib/dates";

/** What the functions in supabase/migrations/20261227000000_circles.sql return. */
export type Purpose = "faith" | "quran" | "wellbeing" | "growth" | "ramadan" | "general";
export type CoverName = "forest" | "olive" | "night" | "clay" | "plum" | "stone";
export type Role = "creator" | "moderator" | "member";
/** "general" tells the Circle that a goal was met, and not which one. */
export type Visibility = "private" | "general" | "circle";
export type Category = "faith" | "growth" | "fitness" | "ramadan" | "other";

export type Card = { id: string; name: string; description: string; purpose: Purpose; cover: CoverName; endsOn: DateKey | null; count: number };
export type Home = {
  circles: (Card & { role: Role; due: number; waiting: number; names: string[] })[];
  invitations: { invite: string; circle: Card; from: string }[];
  asked: { id: string; name: string; cover: CoverName }[];
  unread: number;
  muted: NewsKind[];
};
export type Invitation = { circle: Card; from: string; asks: boolean; member: boolean };

export type Member = { id: string; name: string; role: Role; since: DateKey; blocked: boolean };
export type CheckIn = { date: DateKey; amount: number; met: boolean; visibility: Visibility; reflection: string; message: string };
export type Challenge = {
  id: string; kind: "each" | "together"; title: string; description: string; category: Category;
  frequency: "daily" | "weekly" | "custom" | null; times: number | null; weekdays: number[] | null; target: number; unit: string;
  startsOn: DateKey; endsOn: DateKey | null; lateJoin: boolean; closed: boolean;
  /** Who made it. Empty when they have left. */
  by: string | null;
  /** What the Circle was told about, and what that could come to. */
  shared: number; outOf: number; people: { id: string; shared: number }[];
  /** How this person's check-ins start out, or null when they do not take part. */
  mine: Visibility | null;
  days: CheckIn[];
};
export type Circle = Card & {
  listed: boolean; approval: boolean; membersInvite: boolean; membersChallenge: boolean;
  me: { id: string; role: Role; name: string; visibility: Visibility; muted: boolean };
  members: Member[]; active: number; waiting: number; challenges: Challenge[];
};

export const REACTIONS = ["❤️", "🤲", "⭐", "💪"] as const;
export type Emoji = (typeof REACTIONS)[number];
export type PostKind = "announcement" | "reflection" | "discussion" | "encouragement" | "checkin" | "milestone" | "joined" | "challenge";
export type Comment = { id: string; by: string; body: string; at: string };
export type Post = {
  id: string; kind: PostKind; by: string | null; body: string; at: string; person: string | null; milestone: number | null;
  challenge: { id: string; title: string; kind: "each" | "together"; target: number; unit: string } | null;
  met: boolean | null; amount: number | null; reactions: { by: string; emoji: Emoji }[]; comments: Comment[];
};

export type Desk = {
  invites: { id: string; code: string | null; email: string | null; by: string; uses: number; maxUses: number | null; expires: string }[];
  requests: { id: string; name: string; note: string; at: string }[];
  removed: { id: string; name: string }[];
  reports: { id: string; kind: "post" | "comment" | "member"; target: string; person: string | null; words: string; reason: Reason; note: string; at: string }[];
};
export type Reason = "unkind" | "harassment" | "inappropriate" | "spam" | "other";
export type NewsKind = "invitations" | "requests" | "challenges" | "reminders" | "deadlines" | "checkins" | "encouragement" | "announcements" | "milestones";
export type News = { id: string; kind: NewsKind; what: string; circle: string; circleName: string; who: string | null; others: number; challenge: string | null; at: string; read: boolean };
