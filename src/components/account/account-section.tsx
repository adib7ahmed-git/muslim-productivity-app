"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, buttonClass, Confirm, cx, Group, inset, Notice, Row, Section } from "@/components/ui";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";

const STATUS = { saved: "Everything is saved to your account.", saving: "Saving to your account…", waiting: "Waiting for a connection to save your latest changes.", refused: "Something recorded here could not be saved to your account. It is still on this device." };
export const SIGN_OUT = {
  done: "",
  unsent: "Some changes have not reached your account yet. Connect to the internet, then sign out.",
  failed: "We could not sign you out. Check your connection and try again.",
};

export const NOT_DELETED = "We could not reach your account, so nothing was deleted. Try again when you are connected.";
export const DeleteWarning = () => <p>Your account and everything in it will be deleted, on every device, with what you shared in your Circles. A Circle you created goes to someone else in it. This cannot be undone.</p>;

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
        <Group className={cx(inset, "py-4")}>
          <p className="text-muted">Create an account to keep your entries safe and open them on any device. What you have recorded here moves with you.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/sign-up" className={buttonClass()}>Create an account</Link>
            <Link href="/sign-in" className={buttonClass("quiet")}>Sign in</Link>
          </div>
        </Group>
      </Section>
    );
  }

  return (
    <Section id="account" title="Account">
      <Group className="divide-y divide-line">
        <Row label={user.email} hint={<span role="status">{STATUS[syncStatus]}</span>}>
          <Button tone="quiet" disabled={busy} onClick={() => run(async () => SIGN_OUT[await signOut()])}>Sign out</Button>
        </Row>
        {problem && <div className={cx(inset, "py-3")}><Notice tone="warning" role="alert">{problem}</Notice></div>}
        {unclaimed && (
          <Row label="Entries from before you signed in" hint="Adding them never replaces what is in your account.">
            <Button tone="quiet" onClick={() => void claim(true)}>Add them to my account</Button>
          </Row>
        )}
        <Row label="Delete account" hint="With everything in it"><Button tone="quiet" className="text-danger" onClick={() => setConfirming(true)}>Delete my account</Button></Row>
      </Group>
      {confirming && (
        <Confirm
          title="Delete your account?" action="Delete my account and data" keep="Keep my account" onClose={() => setConfirming(false)}
          onConfirm={async () => ((await deleteAccount()) ? "" : NOT_DELETED)}
        >
          <DeleteWarning />
        </Confirm>
      )}
    </Section>
  );
}
