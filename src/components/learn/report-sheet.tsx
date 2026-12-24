"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Notice, Sheet, SheetActions, textAction, useToast } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

/** Tells the reviewers that something is wrong, in an article or in an answer. */
export function ReportSheet({ slug, exchange, onClose }: { slug: string; exchange?: { question: string; answer: string }; onClose: () => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"signed-out" | "limit" | "failed">();
  const toast = useToast();

  async function send() {
    setBusy(true);
    setProblem(undefined);
    const client = createClient();
    const session = client && (await client.auth.getSession()).data.session;
    if (!client || !session) {
      setBusy(false);
      return setProblem("signed-out");
    }
    const { data, error } = await client.rpc("report_learn", { topic: slug, note: note.trim(), question: exchange?.question ?? null, answer: exchange?.answer.slice(0, 8000) ?? null });
    setBusy(false);
    if (error || !data) return setProblem(error ? "failed" : "limit");
    toast("Thank you. The reviewers will read it.");
    onClose();
  }

  return (
    <Sheet title={exchange ? "Report this answer" : "Report a mistake"} onClose={onClose}>
      <p className="text-muted">{exchange ? "The question and the answer are sent to the reviewers with what you write. They do not see who you are." : "Say what is wrong, and where. A source helps. The reviewers do not see who you are."}</p>
      <textarea
        aria-label="What is wrong" placeholder={exchange ? "What is wrong with it? (optional)" : "What is wrong?"} rows={4} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)}
        className="mt-4 w-full resize-none rounded-control border border-field bg-surface px-3 py-2.5 text-body text-ink"
      />
      {problem && (
        <Notice tone="warning" role="alert" className="mt-3" action={problem === "signed-out" ? <Link href="/sign-in" className={textAction}>Sign in</Link> : undefined}>
          {problem === "signed-out" ? "Sign in to send a report. It keeps unwanted messages out." : problem === "limit" ? "You have sent many reports today. You can send more tomorrow." : "The report could not be sent. Try again in a moment."}
        </Notice>
      )}
      <SheetActions>
        <Button tone="quiet" onClick={onClose}>Cancel</Button>
        <Button disabled={busy || (!exchange && !note.trim())} onClick={() => void send()}>{busy ? "Sending…" : "Send"}</Button>
      </SheetActions>
    </Sheet>
  );
}
