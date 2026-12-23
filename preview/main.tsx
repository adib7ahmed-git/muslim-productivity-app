import { createRoot } from "react-dom/client";
import { AppShell } from "@/components/shell/app-shell";
import { RamadanScreen } from "@/components/ramadan/ramadan-screen";
import { TodayScreen } from "@/components/today/today-screen";
import { usePathname } from "./next-navigation";

function Screen() {
  return usePathname() === "/ramadan" ? <RamadanScreen /> : <TodayScreen />;
}

createRoot(document.getElementById("root")!).render(<AppShell><Screen /></AppShell>);
