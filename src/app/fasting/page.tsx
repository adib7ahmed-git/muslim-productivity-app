import type { Metadata } from "next";
import { FastingScreen } from "@/components/fasting/fasting-screen";

export const metadata: Metadata = { title: "Fasting" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <FastingScreen />;
}
