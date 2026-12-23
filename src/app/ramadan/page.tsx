import type { Metadata } from "next";
import { RamadanScreen } from "@/components/ramadan/ramadan-screen";

export const metadata: Metadata = { title: "Ramadan" };

export default function RamadanPage() {
  return <RamadanScreen />;
}
