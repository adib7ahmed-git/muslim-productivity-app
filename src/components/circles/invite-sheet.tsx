"use client";

import { useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { JOIN } from "@/components/shell/nav";
import { Button, Field, Input, Segmented, Select, Sheet, useToast } from "@/components/ui";
import { spell } from "@/lib/circles/words";
import type { Circle } from "@/lib/circles/types";
import { act } from "@/state/circles";
import { Problem, useAct } from "./parts";

export const linkFor = (code: string) => `${location.origin}${JOIN}#${code}`;

/** Copying needs a secure page, and can be refused. */
export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function InviteSheet({ circle, onClose }: { circle: Circle; onClose: () => void }) {
  const [way, setWay] = useState<"link" | "email">("link");
  return (
    <Sheet title="Invite someone" onClose={onClose}>
      <Segmented label="How" value={way} onChange={setWay} options={[{ value: "link", label: "Link or code" }, { value: "email", label: "By email address" }]} className="mb-5" />
      {way === "link" ? <ByLink circle={circle} /> : <ByAddress circle={circle} />}
    </Sheet>
  );
}

function ByLink({ circle }: { circle: Circle }) {
  const [days, setDays] = useState("7");
  const [uses, setUses] = useState("");
  const [code, setCode] = useState("");
  const { busy, problem, setProblem, run } = useAct();
  const toast = useToast();
  const make = () => void run(() => act<string>("create_circle_link", { p_circle: circle.id, p_days: Number(days), p_uses: uses ? Number(uses) : null }), (made) => setCode(made!));

  if (!code) return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Works for"><Select value={days} onChange={(e) => setDays(e.target.value)}><option value="1">One day</option><option value="7">A week</option><option value="30">30 days</option></Select></Field>
        <Field label="Lets in"><Select value={uses} onChange={(e) => setUses(e.target.value)}><option value="">Anyone with it</option><option value="1">One person</option><option value="5">Five people</option></Select></Field>
      </div>
      <p className="text-support text-muted">{circle.approval ? "Whoever opens it asks to join, and you or a moderator answers." : "Whoever has it can join, so send it only to people you want here."}</p>
      <Problem>{problem}</Problem>
      <Button large disabled={busy} onClick={make}>{busy ? "One moment…" : "Make a link"}</Button>
    </div>
  );

  const link = linkFor(code);
  return (
    <div className="grid gap-4">
      <div className="rounded-control bg-accent-soft px-4 py-5 text-center">
        <p className="text-support text-muted">Code</p>
        <p className="select-all text-title tracking-wider">{spell(code)}</p>
        <p className="mt-2 select-all break-all text-support text-muted">{link}</p>
      </div>
      <Problem>{problem}</Problem>
      <div className="flex gap-2 *:flex-1">
        <Button large onClick={async () => { if (await copy(link)) toast("Link copied"); else setProblem("Your browser did not allow copying. Press and hold the link instead."); }}><Copy size={17} aria-hidden /> Copy the link</Button>
        {"share" in navigator && <Button large tone="quiet" onClick={() => void navigator.share({ title: circle.name, text: `Join my Circle “${circle.name}” on NIYYAH.`, url: link }).catch(() => {})}><Share2 size={17} aria-hidden /> Share</Button>}
      </div>
      <p className="text-support text-muted">You can withdraw it under Members at any time.</p>
    </div>
  );
}

function ByAddress({ circle }: { circle: Circle }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState("");
  const { busy, problem, run } = useAct();
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); setSent(""); void run(() => act("invite_to_circle", { p_circle: circle.id, p_email: email }), () => { setSent(email.trim()); setEmail(""); }); }}>
      <Field label="The address they use for NIYYAH"><Input type="email" required autoComplete="off" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Problem>{problem}</Problem>
      {sent && <p role="status" className="rounded-control bg-accent-soft px-4 py-3 text-support">Done. If <strong className="break-all font-medium">{sent}</strong> has an account, now or in the next 14 days, the invitation is waiting under Circles.</p>}
      <Button type="submit" large disabled={busy || !email.trim()}>{busy ? "One moment…" : "Invite"}</Button>
      <p className="text-support text-muted">They see it in the app. NIYYAH does not send them an email, so let them know. We cannot tell you who has an account.</p>
    </form>
  );
}
