import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/brand/logo";
import { buttonClass, Message } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Message mark={<Mark className="w-14 text-accent" />} title="This page does not exist" action={<Link href="/" className={buttonClass()}>Go to Today</Link>}>
      The address may have changed. Your entries are where you left them.
    </Message>
  );
}
