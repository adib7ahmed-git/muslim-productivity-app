"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";

/** Shown inside the app when one screen fails, so the others stay in reach. */
export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="grid min-h-[60dvh] place-content-center justify-items-center gap-3 px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">This screen could not open</h1>
      <p className="max-w-[36ch] text-muted">Your entries are safe. Try again, or open another screen.</p>
      <Button onClick={() => retry()} className="mt-3">Try again</Button>
    </div>
  );
}
