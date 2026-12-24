import { createRoot } from "react-dom/client";
import type { ComponentType } from "react";
import { CirclesScreen } from "@/components/circles/circles-screen";
import { DhikrScreen } from "@/components/dhikr/dhikr-screen";
import { FastingScreen } from "@/components/fasting/fasting-screen";
import { GoalsScreen } from "@/components/goals/goals-screen";
import { ProgressScreen } from "@/components/progress/progress-screen";
import { QuranScreen } from "@/components/quran/quran-screen";
import { RamadanScreen } from "@/components/ramadan/ramadan-screen";
import { ArticleScreen } from "@/components/learn/article-screen";
import { LibraryScreen } from "@/components/learn/library-screen";
import { PrayerScreen } from "@/components/salah/prayer-screen";
import { SettingsScreen } from "@/components/settings/settings-screen";
import { AppShell } from "@/components/shell/app-shell";
import { WorshipScreen } from "@/components/worship/worship-screen";
import { TodayScreen } from "@/components/today/today-screen";
import { assemble, summaryOf } from "@/lib/learn/article";
import { drafts, library } from "@/lib/learn/drafts";
import { usePathname } from "./next-navigation";

const SCREENS: Record<string, ComponentType> = {
  "/": TodayScreen, "/worship": WorshipScreen, "/prayer": PrayerScreen, "/quran": QuranScreen, "/dhikr": DhikrScreen, "/goals": GoalsScreen, "/circles": CirclesScreen, "/fasting": FastingScreen,
  "/ramadan": RamadanScreen, "/progress": ProgressScreen, "/settings": SettingsScreen,
  "/learn": () => <LibraryScreen topics={drafts.map((d) => ({ ...summaryOf(d), draft: true }))} />,
  ...Object.fromEntries(drafts.map((d) => [`/learn/${d.slug}`, () => <ArticleScreen article={assemble(d, library, drafts)} />])),
};

function Screen() {
  const Current = SCREENS[usePathname()] ?? TodayScreen;
  return <Current />;
}

createRoot(document.getElementById("root")!).render(<AppShell><Screen /></AppShell>);
