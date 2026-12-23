import { createRoot } from "react-dom/client";
import type { ComponentType } from "react";
import { FastingScreen } from "@/components/fasting/fasting-screen";
import { GoalsScreen } from "@/components/goals/goals-screen";
import { ProgressScreen } from "@/components/progress/progress-screen";
import { RamadanScreen } from "@/components/ramadan/ramadan-screen";
import { SettingsScreen } from "@/components/settings/settings-screen";
import { AppShell } from "@/components/shell/app-shell";
import { TodayScreen } from "@/components/today/today-screen";
import { WorshipScreen } from "@/components/worship/worship-screen";
import { usePathname } from "./next-navigation";

const SCREENS: Record<string, ComponentType> = {
  "/": TodayScreen, "/worship": WorshipScreen, "/goals": GoalsScreen, "/fasting": FastingScreen,
  "/ramadan": RamadanScreen, "/progress": ProgressScreen, "/settings": SettingsScreen,
};

function Screen() {
  const Current = SCREENS[usePathname()] ?? TodayScreen;
  return <Current />;
}

createRoot(document.getElementById("root")!).render(<AppShell><Screen /></AppShell>);
