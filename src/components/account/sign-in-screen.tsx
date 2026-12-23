"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, cx, fieldClass } from "@/components/ui";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";
import { Frame } from "./frame";
import { explain, MIN_PASSWORD, TOO_LONG, tooLong } from "./messages";

type View = "sign-in" | "create" | "forgot";
const COPY: Record<View, { title: string; button: string }> = {
  "sign-in": { title: "Welcome back", button: "Sign in" },
  create: { title: "Create your account", button: "Create account" },
  forgot: { title: "Reset your password", button: "Send the link" },
};

const PROBLEMS: Record<string, string> = {
  link: "That link has expired or was opened in a different browser. If you were confirming your email, try signing in.",
  reset: "That link has expired or was opened in a different browser. Ask for a new one below, and open it in this browser.",
};

export function SignInScreen({ start = "sign-in" }: { start?: View }) {
  const { client, user } = useAccount();
  const { onboarded } = useAppState();
  const router = useRouter();
  const [view, setView] = useState<View>(start);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState(() => PROBLEMS[new URLSearchParams(location.search).get("problem") ?? ""] ?? "");

  useEffect(() => { if (user) router.replace("/"); }, [user, router]);

  if (!client) return <Frame title="Accounts are not set up" lead="This copy of NIYYAH has no Supabase details yet. See the README for how to add them."><span /></Frame>;

  function show(next: View) {
    setView(next);
    setProblem("");
    setSent(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!client || busy) return;
    if (view === "create" && tooLong(password)) return setProblem(TOO_LONG);
    setBusy(true);
    setProblem("");
    const link = (next: string) => `${location.origin}/auth/callback?next=${next}`;
    const { error } =
      view === "sign-in" ? await client.auth.signInWithPassword({ email, password })
      : view === "create" ? await client.auth.signUp({ email, password, options: { emailRedirectTo: link("/") } })
      : await client.auth.resetPasswordForEmail(email, { redirectTo: link("/new-password") });
    setBusy(false);
    if (error) setProblem(explain(error));
    else if (view !== "sign-in") setSent(true);
  }

  if (sent) {
    return (
      <Frame title="Check your email" lead={<>If <strong className="font-medium text-ink">{email}</strong> {view === "create" ? "can be used for a new account, a link is on its way. Open it in this browser to finish." : "has an account, a link is on its way. Open it in this browser to choose a new password."}</>}>
        <p className="mt-6 text-muted">Nothing after a few minutes? Look in your spam folder.</p>
        <Button tone="quiet" onClick={() => show("sign-in")} className="mt-8 w-full">Back to sign in</Button>
      </Frame>
    );
  }

  return (
    <Frame
      title={COPY[view].title}
      lead={view === "create" ? (onboarded ? "What you have recorded in this browser will move to your account." : "Keep your days safe, on every device.")
        : view === "forgot" ? "We will email you a link to choose a new one." : undefined}
    >
      <form onSubmit={submit} className="mt-8 grid gap-5">
        <label className="grid gap-2 text-sm text-muted">Email
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={cx(fieldClass, "min-h-12")} />
        </label>
        {view !== "forgot" && (
          <label className="grid gap-2 text-sm text-muted">{view === "create" ? `Password, at least ${MIN_PASSWORD} characters` : "Password"}
            <input
              id="password" type="password" required minLength={view === "create" ? MIN_PASSWORD : undefined}
              autoComplete={view === "create" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={cx(fieldClass, "min-h-12")}
            />
          </label>
        )}
        {problem && <p role="alert" className="rounded-lg bg-sunken px-4 py-3 text-[15px]">{problem}</p>}
        <Button type="submit" disabled={busy} className="min-h-13 w-full text-base">{busy ? "One moment…" : COPY[view].button}</Button>
      </form>
      <div className="mt-5 grid justify-items-start text-[15px] font-medium text-accent">
        {view !== "create" && <button type="button" onClick={() => show("create")} className="min-h-11 rounded-lg">Create an account</button>}
        {view !== "sign-in" && <button type="button" onClick={() => show("sign-in")} className="min-h-11 rounded-lg">I already have an account</button>}
        {view === "sign-in" && <button type="button" onClick={() => show("forgot")} className="min-h-11 rounded-lg">I forgot my password</button>}
      </div>
    </Frame>
  );
}
