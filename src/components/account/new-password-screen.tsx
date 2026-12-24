"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonClass, Field, Input, Notice } from "@/components/ui";
import { useAccount } from "@/state/account";
import { Frame } from "./frame";
import { explain, MIN_PASSWORD, TOO_LONG, tooLong } from "./messages";

export function NewPasswordScreen() {
  const { client, user } = useAccount();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  if (!client || !user) {
    return (
      <Frame title="This link has expired" lead="Ask for a new one and open it in the same browser.">
        <Link href="/sign-in" className={`${buttonClass()} mt-6 w-fit`}>Go to sign in</Link>
      </Frame>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!client || busy) return;
    if (tooLong(password)) return setProblem(TOO_LONG);
    setBusy(true);
    setProblem("");
    const { error } = await client.auth.updateUser({ password });
    setBusy(false);
    if (error) setProblem(explain(error));
    else router.replace("/");
  }

  return (
    <Frame title="Choose a new password" lead={`For ${user.email}`}>
      <form onSubmit={submit} className="mt-8 grid gap-5">
        <Field label={`New password, at least ${MIN_PASSWORD} characters`}><Input large id="new-password" type="password" required minLength={MIN_PASSWORD} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {problem && <Notice tone="danger" role="alert">{problem}</Notice>}
        <Button type="submit" large disabled={busy} className="mt-1 w-full">{busy ? "One moment…" : "Save password"}</Button>
      </form>
    </Frame>
  );
}
