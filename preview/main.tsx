import { createRoot } from "react-dom/client";
import type { ComponentType } from "react";
import { DhikrScreen } from "@/components/dhikr/dhikr-screen";
import { FastingScreen } from "@/components/fasting/fasting-screen";
import { GoalsScreen } from "@/components/goals/goals-screen";
import { ProgressScreen } from "@/components/progress/progress-screen";
import { QuranScreen } from "@/components/quran/quran-screen";
import { RamadanScreen } from "@/components/ramadan/ramadan-screen";
import { PrayerScreen } from "@/components/salah/prayer-screen";
import { SettingsScreen } from "@/components/settings/settings-screen";
import { AppShell } from "@/components/shell/app-shell";
import { TodayScreen } from "@/components/today/today-screen";
import { usePathname } from "./next-navigation";

const SCREENS: Record<string, ComponentType> = {
  "/": TodayScreen, "/prayer": PrayerScreen, "/quran": QuranScreen, "/dhikr": DhikrScreen, "/goals": GoalsScreen, "/fasting": FastingScreen,
  "/ramadan": RamadanScreen, "/progress": ProgressScreen, "/settings": SettingsScreen,
};

function Screen() {
  const Current = SCREENS[usePathname()] ?? TodayScreen;
  return <Current />;
}

createRoot(document.getElementById("root")!).render(<AppShell><Screen /></AppShell>);
