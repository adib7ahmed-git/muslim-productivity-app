import { TodayScreen } from "@/components/today/today-screen";

// Screens wait for the browser because "today" depends on the user's time zone, so
// Next.js cannot check them for instant navigation. Revisit when phase 3 adds real data.
export const instant = false;

export default function TodayPage() {
  return <TodayScreen />;
}
