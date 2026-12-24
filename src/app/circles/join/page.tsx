import type { Metadata } from "next";
import { JoinScreen } from "@/components/circles/join-screen";

export const metadata: Metadata = { title: "Join a Circle" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <JoinScreen />;
}
