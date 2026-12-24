import type { Metadata } from "next";
import { QuranScreen } from "@/components/quran/quran-screen";

export const metadata: Metadata = { title: "Quran" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <QuranScreen />;
}
