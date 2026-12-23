import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="grid min-h-[60dvh] place-content-center justify-items-center gap-3 px-6 text-center">
      <Mark className="mb-4 w-16 text-accent" />
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">This page does not exist</h1>
      <p className="max-w-[36ch] text-muted">The address may have changed. Your entries are where you left them.</p>
      <Link href="/" className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90">Go to Today</Link>
    </div>
  );
}
