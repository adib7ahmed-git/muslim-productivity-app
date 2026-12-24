import type { Metadata } from "next";
import { CirclesScreen } from "@/components/circles/circles-screen";

export const metadata: Metadata = { title: "Circles" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <CirclesScreen />;
}
