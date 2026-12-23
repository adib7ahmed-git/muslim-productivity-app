import type { Metadata } from "next";
import { SignInScreen } from "@/components/account/sign-in-screen";

export const metadata: Metadata = { title: "Sign in" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <SignInScreen />;
}
