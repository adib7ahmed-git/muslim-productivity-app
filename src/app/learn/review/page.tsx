import type { Metadata } from "next";
import { ReviewScreen } from "@/components/learn/review-screen";

/** For the people the owner has named. What it shows and does is decided by the database, for each request. */
export const metadata: Metadata = { title: "Review", robots: { index: false, follow: false } };

export default function Page() {
  return <ReviewScreen />;
}
