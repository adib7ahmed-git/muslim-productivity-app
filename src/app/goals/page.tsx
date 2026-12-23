import type { Metadata } from "next";
import { GoalsScreen } from "@/components/goals/goals-screen";

export const metadata: Metadata = { title: "Goals and habits" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <GoalsScreen />;
}
