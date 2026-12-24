import type { Metadata } from "next";
import { CircleScreen } from "@/components/circles/circle-screen";

export const metadata: Metadata = { title: "Circle" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <CircleScreen />;
}
