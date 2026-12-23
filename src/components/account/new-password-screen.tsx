"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, cx, fieldClass } from "@/components/ui";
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
        <Link href="/sign-in" className="mt-6 flex min-h-11 w-fit items-center rounded-lg font-medium text-accent">Go to sign in</Link>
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
        <label className="grid gap-2 text-sm text-muted">New password, at least {MIN_PASSWORD} characters
          <input id="new-password" type="password" required minLength={MIN_PASSWORD} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={cx(fieldClass, "min-h-12")} />
        </label>
        {problem && <p role="alert" className="rounded-lg bg-sunken px-4 py-3 text-[15px]">{problem}</p>}
        <Button type="submit" disabled={busy} className="min-h-13 w-full text-base">{busy ? "One moment…" : "Save password"}</Button>
      </form>
    </Frame>
  );
}
