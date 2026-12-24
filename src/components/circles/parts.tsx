"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Button, buttonClass, cx, Message, Notice, Skeleton, textAction } from "@/components/ui";
import { explain } from "@/lib/circles/words";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";
import { refreshCircles, type Loaded } from "@/state/circles";

/** Runs one change at a time, and keeps what went wrong for the place that shows it. */
export function useAct() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function run<T>(work: () => Promise<Loaded<T>>, then?: (data: T | undefined) => void) {
    if (busy) return false;
    setBusy(true);
    setProblem("");
    const said = await work();
    setBusy(false);
    if (said.problem) { setProblem(explain(said.problem)); return false; }
    then?.(said.data);
    return true;
  }
  return { busy, problem, setProblem, run };
}

export const Problem = ({ children, className }: { children: string; className?: string }) => (children ? <Notice tone="warning" role="alert" className={className}>{children}</Notice> : null);

/** Circles are shared, so they need an account. Says so, and what they are, to everyone else. */
export function NeedsAccount({ children }: { children: ReactNode }) {
  const { client, user } = useAccount();
  const { mode, setMode } = useAppState();
  if (mode !== "own") return <Message title="Circles are for real people" action={<Button onClick={() => setMode("own")}>Use my own</Button>}>There are none in the sample data. Go back to your own entries to open them.</Message>;
  if (client && user) return children;
  return (
    <Message
      title="Better together. Stronger with intention."
      action={client && (
        <div className="grid justify-items-center gap-3">
          <Link href="/sign-up" className={buttonClass()}>Create an account</Link>
          <Link href="/sign-in" className={cx(textAction, "my-0")}>I already have one</Link>
        </div>
      )}
    >
      {client ? "A Circle is a small private group that keeps going together. You need an account to be in one." : "A Circle needs accounts, and this copy of NIYYAH has none set up. See the README."}
    </Message>
  );
}

/** While something is on its way, or when it did not come. */
export function Waiting({ problem, away }: { problem?: string; /** Where to go when there is nothing here for this person. */ away?: ReactNode }) {
  if (!problem) return <div aria-busy="true" className="grid gap-6"><span role="status" className="sr-only">Loading</span><Skeleton className="h-36 rounded-group" /><Skeleton className="h-10 rounded-full" /><Skeleton className="h-48 rounded-group" /></div>;
  if (problem === "missing") return <Message title="Circles are almost here" action={<Link href="/" className={buttonClass("quiet")}>Back to Today</Link>}>They have not been switched on for this copy of NIYYAH yet.</Message>;
  if (problem === "offline") return <Message title="We could not reach your Circles" action={<Button onClick={() => void refreshCircles()}>Try again</Button>}>Check your connection and try again.</Message>;
  return <Message title="This Circle is not open to you" action={away}>It may have been deleted, or you may not be in it any more.</Message>;
}
