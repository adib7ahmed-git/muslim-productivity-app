"use client";

import { useState } from "react";
import { Button, Field, Select, Sheet, SheetActions, TextArea, useToast } from "@/components/ui";
import { REASONS } from "@/lib/circles/words";
import type { Reason } from "@/lib/circles/types";
import { act } from "@/state/circles";
import { Problem, useAct } from "./parts";

export type Reported = { kind: "post" | "comment" | "member" | "circle"; target: string; about: string };

export function ReportSheet({ circle, reported, onClose }: { circle: string; reported: Reported; onClose: () => void }) {
  const [reason, setReason] = useState<Reason>("unkind");
  const [note, setNote] = useState("");
  const { busy, problem, setProblem, run } = useAct();
  const toast = useToast();
  const send = () => void run(() => act<boolean>("report_in_circle", { p_circle: circle, p_kind: reported.kind, p_target: reported.target, p_reason: reason, p_note: note }), (taken) => {
    if (!taken) return setProblem("You have sent many reports today. You can send more tomorrow.");
    toast("Thank you. It has been sent.");
    onClose();
  });
  return (
    <Sheet title={`Report ${reported.about}`} onClose={onClose}>
      <p className="text-support text-muted">{reported.kind === "circle" ? "This goes to the people who run NIYYAH, not to this Circle." : "This goes to the people who run this Circle and the people who run NIYYAH. The Circle is not told who sent it, and a report about a moderator is not shown to them."}</p>
      <div className="mt-5 grid gap-4">
        <Field label="What is wrong"><Select value={reason} onChange={(e) => setReason(e.target.value as Reason)}>{REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select></Field>
        <Field label="Anything that helps to understand it (optional)"><TextArea maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <Problem>{problem}</Problem>
      </div>
      <SheetActions>
        <Button tone="quiet" onClick={onClose}>Cancel</Button>
        <Button disabled={busy} onClick={send}>Send the report</Button>
      </SheetActions>
    </Sheet>
  );
}
