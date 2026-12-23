"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Section } from "@/components/ui";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";

const STATUS = { saved: "Everything is saved to your account.", saving: "Saving to your account…", waiting: "Waiting for a connection to save your latest changes." };

export function AccountSection() {
  const { client, user } = useAccount();
  const { mode, syncStatus, signOut, deleteAccount } = useAppState();
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState("");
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
        <Button tone="quiet" onClick={async () => setProblem((await signOut()) ? "" : "Some changes have not reached your account yet. Connect to the internet, then sign out.")}>Sign out</Button>
        {!confirming && <Button tone="quiet" onClick={() => setConfirming(true)}>Delete my account</Button>}
      </div>
      {problem && <p role="alert" className="mt-4 text-[15px]">{problem}</p>}
      {confirming && (
        <div role="alert" className="mt-4 rounded-xl bg-sunken p-5">
          <p>Delete your account and everything in it, on every device? This cannot be undone.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={async () => { if (!(await deleteAccount())) setProblem("We could not reach your account, so nothing was deleted. Try again when you are connected."); }}>Delete my account and data</Button>
            <Button tone="quiet" onClick={() => setConfirming(false)}>Keep my account</Button>
          </div>
        </div>
      )}
    </Section>
  );
}
