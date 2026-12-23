import type { Metadata } from "next";
import { SignInScreen } from "@/components/account/sign-in-screen";

export const metadata: Metadata = { title: "Create your account" };

// See app/page.tsx.
export const instant = false;

export default function Page() {
  return <SignInScreen start="create" />;
}
