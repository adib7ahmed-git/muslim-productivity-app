import type { Metadata } from "next";
import { PrayerScreen } from "@/components/salah/prayer-screen";

export const metadata: Metadata = { title: "Prayer" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <PrayerScreen />;
}
