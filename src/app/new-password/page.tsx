import type { Metadata } from "next";
import { NewPasswordScreen } from "@/components/account/new-password-screen";

export const metadata: Metadata = { title: "New password" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <NewPasswordScreen />;
}
