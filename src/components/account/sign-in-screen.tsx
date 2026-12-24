"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Notice, textAction } from "@/components/ui";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";
import { keptInvitation } from "@/state/circles";
import { JOIN } from "@/components/shell/nav";
import { agreement } from "@/lib/consent";
import { ConsentFields, NO_ANSWERS, UNANSWERED } from "./consent";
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
  const [answers, setAnswers] = useState(NO_ANSWERS);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState(() => PROBLEMS[new URLSearchParams(location.search).get("problem") ?? ""] ?? "");

  useEffect(() => { if (user) router.replace(keptInvitation() ? JOIN : "/"); }, [user, router]);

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
    if (view === "create" && !(answers.records && answers.age)) return setProblem(UNANSWERED);
    setBusy(true);
    setProblem("");
    const link = (next: string) => `${location.origin}/auth/callback?next=${next}`;
    const { error } =
      view === "sign-in" ? await client.auth.signInWithPassword({ email, password })
      : view === "create" ? await client.auth.signUp({ email, password, options: { emailRedirectTo: link("/"), data: agreement() } })
      : await client.auth.resetPasswordForEmail(email, { redirectTo: link("/new-password") });
    setBusy(false);
    if (error) setProblem(explain(error));
    else if (view !== "sign-in") setSent(true);
  }

  if (sent) {
    return (
      <Frame title="Check your email" lead={<>If <strong className="font-medium text-ink">{email}</strong> {view === "create" ? "can be used for a new account, a link is on its way. Open it in this browser to finish." : "has an account, a link is on its way. Open it in this browser to choose a new password."}</>}>
        <p className="mt-6 text-muted">Nothing after a few minutes? Look in your spam folder.</p>
        <Button tone="quiet" large onClick={() => show("sign-in")} className="mt-8 w-full">Back to sign in</Button>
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
        <Field label="Email"><Input large id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        {view !== "forgot" && (
          <Field label={view === "create" ? `Password, at least ${MIN_PASSWORD} characters` : "Password"}>
            <Input
              large
              id="password" type="password" required minLength={view === "create" ? MIN_PASSWORD : undefined}
              autoComplete={view === "create" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
        )}
        {view === "create" && <ConsentFields value={answers} onChange={setAnswers} />}
        {problem && <Notice tone="danger" role="alert">{problem}</Notice>}
        <Button type="submit" large disabled={busy} className="mt-1 w-full">{busy ? "One moment…" : COPY[view].button}</Button>
      </form>
      <div className="mt-6 grid justify-items-start gap-6 pt-1">
        {view !== "create" && <button type="button" onClick={() => show("create")} className={textAction}>Create an account</button>}
        {view !== "sign-in" && <button type="button" onClick={() => show("sign-in")} className={textAction}>I already have an account</button>}
        {view === "sign-in" && <button type="button" onClick={() => show("forgot")} className={textAction}>I forgot my password</button>}
      </div>
    </Frame>
  );
}
