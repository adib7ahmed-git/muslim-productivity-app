import { BookOpen, CalendarDays, ChartNoAxesColumn, CircleDotDashed, Diamond, GraduationCap, MoonStar, Settings, SunMedium, Target, type LucideIcon } from "lucide-react";

export type Place = { href: string; label: string; icon: LucideIcon };

const TODAY: Place = { href: "/", label: "Today", icon: SunMedium };
export const WORSHIP: Place[] = [
  { href: "/prayer", label: "Prayer", icon: Diamond },
  { href: "/quran", label: "Quran", icon: BookOpen },
  { href: "/dhikr", label: "Dhikr", icon: CircleDotDashed },
  { href: "/fasting", label: "Fasting", icon: CalendarDays },
  { href: "/ramadan", label: "Ramadan", icon: MoonStar },
];
const LEARN: Place = { href: "/learn", label: "Learn", icon: GraduationCap };
const GOALS: Place = { href: "/goals", label: "Goals", icon: Target };
const PROGRESS: Place = { href: "/progress", label: "Progress", icon: ChartNoAxesColumn };
export const SETTINGS: Place = { href: "/settings", label: "Settings", icon: Settings };

/** Beside the page on a wider screen: every place, in the same groups that the phone uses. */
export const GROUPS: { label?: string; places: Place[] }[] = [
  { places: [TODAY] },
  { label: "Worship", places: WORSHIP },
  { label: "Knowledge", places: [LEARN] },
  { label: "Growth", places: [GOALS, PROGRESS] },
];

/** Five tabs on a phone. Worship opens on prayer, with its other pages in a bar at the top. Settings is at the top of Today. */
export const TABS: Place[] = [TODAY, { ...WORSHIP[0], label: "Worship" }, LEARN, GOALS, PROGRESS];

export const inWorship = (path: string) => WORSHIP.some((p) => p.href === path);
/** Learn is open to everyone, without setting up the app first. */
export const inLearn = (path: string) => path === LEARN.href || path.startsWith(`${LEARN.href}/`);
/** An article belongs to Learn. Every other place is one page. */
export const isAt = (path: string, href: string) => (href === LEARN.href ? inLearn(path) : path === href);
