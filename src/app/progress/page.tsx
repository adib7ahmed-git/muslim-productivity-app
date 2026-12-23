import type { Metadata } from "next";
import { ProgressScreen } from "@/components/progress/progress-screen";

export const metadata: Metadata = { title: "Progress" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <ProgressScreen />;
}
