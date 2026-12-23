import type { Metadata } from "next";
import { SettingsScreen } from "@/components/settings/settings-screen";

export const metadata: Metadata = { title: "Settings" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <SettingsScreen />;
}
