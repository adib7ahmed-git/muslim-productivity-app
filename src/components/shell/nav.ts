import { BookOpen, CalendarDays, ChartNoAxesColumn, CircleDotDashed, Diamond, GraduationCap, MoonStar, Settings, SunMedium, Target, UsersRound, type LucideIcon } from "lucide-react";

export type Place = { href: string; label: string; icon: LucideIcon };

const TODAY: Place = { href: "/", label: "Today", icon: SunMedium };
export const WORSHIP: Place[] = [
  { href: "/prayer", label: "Prayer", icon: Diamond },
  { href: "/quran", label: "Quran", icon: BookOpen },
  { href: "/dhikr", label: "Dhikr", icon: CircleDotDashed },
  { href: "/fasting", label: "Fasting", icon: CalendarDays },
  { href: "/ramadan", label: "Ramadan", icon: MoonStar },
];
export const CIRCLES: Place = { href: "/circles", label: "Circles", icon: UsersRound };
const LEARN: Place = { href: "/learn", label: "Learn", icon: GraduationCap };
export const GOALS: Place = { href: "/goals", label: "Goals", icon: Target };
export const PROGRESS: Place = { href: "/progress", label: "Progress", icon: ChartNoAxesColumn };
export const SETTINGS: Place = { href: "/settings", label: "Settings", icon: Settings };

/** The privacy policy, which opens for anyone and stands alone. */
export const PRIVACY = "/privacy";

/** Beside the page on a wider screen: every place, in the same groups that the phone uses. */
export const GROUPS: { label?: string; places: Place[] }[] = [
  { places: [TODAY] },
  { label: "Worship", places: WORSHIP },
  { label: "Knowledge", places: [LEARN] },
  { label: "Accountability", places: [CIRCLES] },
  { label: "Growth", places: [GOALS, PROGRESS] },
];

/** The list of all worship, which a wider screen shows beside the page instead. */
export const ALL_WORSHIP: Place = { href: "/worship", label: "Worship", icon: Diamond };

/** Five tabs on a phone. Settings is at the top of Today, and Progress at the top of Goals. */
export const TABS: Place[] = [TODAY, ALL_WORSHIP, CIRCLES, GOALS, LEARN];

export const inWorship = (path: string) => WORSHIP.some((p) => p.href === path);
/** Learn is open to everyone, without setting up the app first. */
export const inLearn = (path: string) => path === LEARN.href || path.startsWith(`${LEARN.href}/`);
export const inCircles = (path: string) => path === CIRCLES.href || path.startsWith(`${CIRCLES.href}/`);
/** Where an invitation opens, also for someone who has not used the app before. */
export const JOIN = `${CIRCLES.href}/join`;

/** The way back at the top of a page on a phone, for pages that no tab leads to directly. */
export function above(path: string): Place | null {
  if (inWorship(path)) return ALL_WORSHIP;
  if (path === PROGRESS.href) return GOALS;
  if (!inCircles(path) || path === CIRCLES.href) return null;
  // What a person looks up in a Circle leads back to that Circle.
  const [, , circle, view] = path.split("/");
  return view === "you" || view === "settings" ? { ...CIRCLES, href: `${CIRCLES.href}/${circle}`, label: "Circle" } : CIRCLES;
}

/** An article belongs to Learn, and each kind of worship to Worship. Every other place is one page. */
export const isAt = (path: string, href: string) => path === href || (href === LEARN.href && inLearn(path)) || (href === ALL_WORSHIP.href && inWorship(path)) || (href === CIRCLES.href && inCircles(path));
