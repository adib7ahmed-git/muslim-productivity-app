import type { Metadata } from "next";
import { WorshipScreen } from "@/components/worship/worship-screen";

export const metadata: Metadata = { title: "Worship" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <WorshipScreen />;
}
