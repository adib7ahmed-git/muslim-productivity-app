import type { Metadata } from "next";
import { RamadanScreen } from "@/components/ramadan/ramadan-screen";

export const metadata: Metadata = { title: "Ramadan" };

// Screens wait for the browser because "today" depends on the user's time zone, so
// Next.js cannot check them for instant navigation. Revisit when phase 3 adds real data.
export const instant = false;

export default function RamadanPage() {
  return <RamadanScreen />;
}
