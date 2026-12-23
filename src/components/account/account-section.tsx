"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Section } from "@/components/ui";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";

const STATUS = { saved: "Everything is saved to your account.", saving: "Saving to your account…", waiting: "Waiting for a connection to save your latest changes.", refused: "Something recorded here could not be saved to your account. It is still on this device." };
const SIGN_OUT = {
  done: "",
  unsent: "Some changes have not reached your account yet. Connect to the internet, then sign out.",
  failed: "We could not sign you out. Check your connection and try again.",
};

export function AccountSection() {
  const { client, user } = useAccount();
  const { mode, syncStatus, unclaimed, claim, signOut, deleteAccount } = useAppState();
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    setProblem(await work());
    setBusy(false);
  };
  if (!client || mode !== "own") return null;

  if (!user) {
    return (
      <Section id="account" title="Account">
        <p className="max-w-[60ch] text-muted">Create an account to keep your entries safe and open them on any device. What you have recorded here moves with you.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/sign-up" className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90">Create an account</Link>
          <Link href="/sign-in" className="inline-flex min-h-11 items-center rounded-lg bg-sunken px-4 text-[15px] font-medium hover:bg-track">Sign in</Link>
        </div>
      </Section>
    );
  }

  return (
    <Section id="account" title="Account">
      <p>{user.email}</p>
      <p role="status" className="mt-1 text-sm text-muted">{STATUS[syncStatus]}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button tone="quiet" disabled={busy} onClick={() => run(async () => SIGN_OUT[await signOut()])}>Sign out</Button>
        {!confirming && <Button tone="quiet" onClick={() => setConfirming(true)}>Delete my account</Button>}
      </div>
      {unclaimed && (
        <div className="mt-5">
          <p className="max-w-[60ch] text-muted">This browser has entries from before you signed in. Adding them never replaces what is in your account.</p>
          <Button tone="quiet" className="mt-3" onClick={() => void claim(true)}>Add them to my account</Button>
        </div>
      )}
      {problem && <p role="alert" className="mt-4 text-[15px]">{problem}</p>}
      {confirming && (
        <div role="alert" className="mt-4 rounded-xl bg-sunken p-5">
          <p>Delete your account and everything in it, on every device? This cannot be undone.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => run(async () => ((await deleteAccount()) ? "" : "We could not reach your account, so nothing was deleted. Try again when you are connected."))}>Delete my account and data</Button>
            <Button tone="quiet" disabled={busy} onClick={() => setConfirming(false)}>Keep my account</Button>
          </div>
        </div>
      )}
    </Section>
  );
}
