import type { Metadata } from "next";
import { PrivacyPolicy } from "@/components/account/privacy-policy";

export const metadata: Metadata = { title: "Privacy policy", description: "What NIYYAH stores, why, who can see it and how to delete it." };

export default function Page() {
  return <PrivacyPolicy />;
}
