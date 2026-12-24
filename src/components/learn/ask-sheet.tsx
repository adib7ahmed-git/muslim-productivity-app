"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, buttonClass, Notice, Sheet, textAction } from "@/components/ui";
import { ASK, asText, FIXED, positionsOf, type Answer } from "@/lib/learn/answer";
import type { Article } from "@/lib/learn/types";
import { createClient } from "@/lib/supabase/client";
import { STANDINGS } from "./names";
import { PassageSheet } from "./passage-sheet";
import { ReportSheet } from "./report-sheet";
import { Reference } from "./words";

const PROBLEMS: Record<string, string> = {
  limit: "No more questions can be asked today. Tomorrow you can ask again.",
  unchecked: "An answer was written but did not pass the checks against the sources, so it is not shown. Asking in another way can help.",
  testers: "The assistant is only open to invited testers for now.",
};
type Exchange = { question: string; answer: Answer };
/** Kept while the page is open, so that closing the sheet to read on loses nothing. */
const talks = new Map<string, Exchange[]>();

/** Questions about one article. Each answer is shown whole, after its checks, with the passages it rests on. */
export function AskSheet({ article, onClose }: { article: Article; onClose: () => void }) {
  const slug = article.topic.slug;
  const [signedIn, setSignedIn] = useState<boolean>();
  const [talk, setTalk] = useState<Exchange[]>(() => talks.get(slug) ?? []);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [problem, setProblem] = useState("");
  const [open, setOpen] = useState<string>();
  const [reporting, setReporting] = useState<Exchange>();
  const last = useRef<HTMLDivElement>(null);
  const positions = positionsOf(article);

  useEffect(() => {
    let here = true;
    const client = createClient();
    void (client ? client.auth.getSession().then(({ data }) => Boolean(data.session)) : Promise.resolve(false)).then((yes) => { if (here) setSignedIn(yes); });
    return () => { here = false; };
  }, []);
  useEffect(() => { if (asked || talk.length) last.current?.scrollIntoView({ block: "start" }); }, [asked, talk.length]);

  async function send() {
    const words = question.trim();
    if (!words || asked) return;
    setAsked(words);
    setProblem("");
    let error = "failed";
    try {
      const earlier = talk.slice(-ASK.turns).map((t) => ({ question: t.question, answer: asText(t.answer, article).slice(0, ASK.answer) }));
      const response = await fetch("/api/learn/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, question: words, earlier }) });
      const said = (await response.json()) as { answer?: Answer; error?: string };
      if (said.answer) {
        const next = [...talk, { question: words, answer: said.answer }];
        talks.set(slug, next);
        setTalk(next);
        setQuestion("");
        error = "";
      } else error = said.error ?? error;
    } catch {}
    setAsked("");
    if (error === "signed-out") setSignedIn(false);
    else if (error) setProblem(PROBLEMS[error] ?? "The assistant could not answer just now. Your question is still here.");
  }

  return (
    <Sheet title="Ask about this article" onClose={onClose}>
      <p className="text-support text-muted">Claude answers from this article and its sources only. It is not a scholar and can be wrong, so open the passages it names.</p>
      <div className="mt-4 grid grid-cols-1 gap-6 [&:empty]:hidden" aria-live="polite">
        {talk.map((t, i) => (
          <div key={i} ref={i === talk.length - 1 && !asked ? last : undefined} className="scroll-mt-4 border-t border-line pt-4">
            <h3 className="break-words text-heading">{t.question}</h3>
            {t.answer.outcome === "answered" ? t.answer.paragraphs.map((p, n) => {
              const view = p.position ? positions[p.position] : null;
              return (
                <div key={n} className="mt-3">
                  {view && <p className="text-support text-muted">{view.holder} · {STANDINGS[view.standing]}</p>}
                  <p className="text-pretty text-body">{p.text} {p.passages.map((id) => <Reference key={id} id={id} article={article} onRefer={setOpen} />)}</p>
                </div>
              );
            }) : <p className="mt-3 text-pretty text-body">{FIXED[t.answer.outcome]}</p>}
            <button type="button" onClick={() => setReporting(t)} className={`${textAction} mt-0 text-support`}>Report this answer</button>
          </div>
        ))}
        {asked && (
          <div ref={last} className="scroll-mt-4 border-t border-line pt-4">
            <h3 className="break-words text-heading">{asked}</h3>
            <p className="mt-3 animate-breathe text-muted">Reading the sources and checking the answer…</p>
          </div>
        )}
      </div>
      {signedIn === false ? (
        <div className="mt-5">
          <p className="text-muted">Asking needs an account, so that each person has a fair number of questions a day.</p>
          <Link href="/sign-in" className={buttonClass("solid", true) + " mt-4"}>Sign in</Link>
        </div>
      ) : (
        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          {problem && <Notice tone="warning" role="alert" className="mb-3">{problem}</Notice>}
          <textarea
            aria-label="Your question" placeholder="What would you like to understand?" rows={3} maxLength={ASK.question} value={question} onChange={(e) => setQuestion(e.target.value)} disabled={Boolean(asked)}
            className="w-full resize-none rounded-control border border-field bg-surface px-3 py-2.5 text-body text-ink"
          />
          <p className="mt-1 text-support text-muted">Leave out names and private details. Your question goes to Anthropic, which makes Claude. NIYYAH does not keep it.</p>
          <Button type="submit" large className="mt-4 w-full" disabled={!question.trim() || Boolean(asked) || !signedIn}>{asked ? "One moment…" : "Ask"}</Button>
        </form>
      )}
      {open && article.passages[open] && <PassageSheet passage={article.passages[open]} article={article} onClose={() => setOpen(undefined)} />}
      {reporting && <ReportSheet slug={slug} exchange={{ question: reporting.question, answer: asText(reporting.answer, article) }} onClose={() => setReporting(undefined)} />}
    </Sheet>
  );
}
