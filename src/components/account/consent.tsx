"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Check, Confirm, Notice, textAction } from "@/components/ui";
import { agreement, hasAgreed, MIN_AGE } from "@/lib/consent";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";
import { DeleteWarning, NOT_DELETED, SIGN_OUT } from "./account-section";
import { Frame } from "./frame";
import { explain } from "./messages";

export type Answers = { records: boolean; age: boolean };
export const NO_ANSWERS: Answers = { records: false, age: false };
export const UNANSWERED = "Tick both boxes to go on.";

function Tick({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: React.ReactNode }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} onClick={() => onChange(!on)} className="group flex min-h-11 w-full items-start gap-3 rounded-cell py-1.5 text-left text-support">
      <Check on={on} />
      <span className="min-w-0 flex-1 pt-0.5">{children}</span>
    </button>
  );
}

/** Two separate answers, and neither is given in advance. */
export function ConsentFields({ value, onChange }: { value: Answers; onChange: (value: Answers) => void }) {
  return (
    <div className="grid gap-2">
      <Tick on={value.records} onChange={(records) => onChange({ ...value, records })}>I agree that NIYYAH stores what I record, such as prayers and fasts. This can reveal my religion.</Tick>
      <Tick on={value.age} onChange={(age) => onChange({ ...value, age })}>I am {MIN_AGE} or older.</Tick>
      <p className="text-support text-muted">What is stored, and who can see it, is in the <Link href="/privacy" target="_blank" className="font-medium text-accent underline underline-offset-4">privacy policy</Link>. You can delete everything at any time in Settings.</p>
    </div>
  );
}

/** For an account from before NIYYAH asked, or one that agreed to an older policy. */
export function ConsentScreen() {
  const { client, user } = useAccount();
  const { signOut, deleteAccount } = useAppState();
  const [answers, setAnswers] = useState(NO_ANSWERS);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Answered on another device already? This one's session does not know until it is renewed.
  useEffect(() => {
    void client?.auth.getUser().then(({ data }) => { if (hasAgreed(data.user?.user_metadata)) void client.auth.refreshSession(); });
  }, [client]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!client || busy) return;
    if (!answers.records || !answers.age) return setProblem(UNANSWERED);
    setBusy(true);
    setProblem("");
    // The account provider hears of the change, and the app opens.
    const { error } = await client.auth.updateUser({ data: agreement() });
    setBusy(false);
    if (error) setProblem(explain(error));
  }
  async function leave() {
    setBusy(true);
    setProblem(SIGN_OUT[await signOut()]);
    setBusy(false);
  }

  return (
    <Frame title="Your records, your choice" lead="NIYYAH now has a privacy policy. Please read it and choose before you go on. Nothing you recorded has changed.">
      <form onSubmit={submit} className="mt-8 grid gap-5">
        <ConsentFields value={answers} onChange={setAnswers} />
        {problem && <Notice tone="danger" role="alert">{problem}</Notice>}
        <Button type="submit" large disabled={busy} className="w-full">{busy ? "One moment…" : "Agree and continue"}</Button>
      </form>
      <div className="mt-8 text-support text-muted">
        <p>If you do not agree, you can sign out or delete the account for {user?.email} with everything in it.</p>
        <div className="mt-3 flex gap-6">
          <button type="button" disabled={busy} onClick={() => void leave()} className={textAction}>Sign out</button>
          <button type="button" disabled={busy} onClick={() => setDeleting(true)} className={textAction}>Delete my account</button>
        </div>
      </div>
      {deleting && (
        <Confirm title="Delete your account?" action="Delete my account and data" keep="Keep my account" onClose={() => setDeleting(false)} onConfirm={async () => ((await deleteAccount()) ? "" : NOT_DELETED)}>
          <DeleteWarning />
        </Confirm>
      )}
    </Frame>
  );
}
