import type { Metadata } from "next";
import { DhikrScreen } from "@/components/dhikr/dhikr-screen";

export const metadata: Metadata = { title: "Dhikr" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <DhikrScreen />;
}
