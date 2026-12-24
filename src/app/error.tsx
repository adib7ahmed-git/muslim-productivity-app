"use client";

import { useEffect } from "react";
import { Button, Message } from "@/components/ui";

/** Shown inside the app when one screen fails, so the others stay in reach. */
export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Message role="alert" title="This screen could not open" action={<Button onClick={() => retry()}>Try again</Button>}>
      Your entries are safe. Try again, or open another screen.
    </Message>
  );
}
