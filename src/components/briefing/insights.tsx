"use client";

import { useMemo } from "react";
import { Check, Plus } from "lucide-react";
import { Button, cx, Empty, Section } from "@/components/ui";
import { briefing } from "@/lib/briefing";
import type { Fact, Line, Note, Step } from "@/lib/note";
import { useAppState } from "@/state/app-state";
import { useClaudeNote, type NoteStatus } from "@/state/note";

/** What the week says, and one step for today. Every line shows the numbers it rests on. */
export function Insights() {
  const { data, today, mode } = useAppState();
  const found = useMemo(() => briefing(data, today), [data, today]);
  const ready = "note" in found ? found : null;
  const claude = useClaudeNote(today, ready?.facts ?? null, mode === "own");

  return (
    <Section id="insights" title="Insights">
      {!ready ? (
        <Empty>{"waiting" in found && `Insights are written from your own records, so they begin after three full days. ${found.waiting === 1 ? "One more day" : `${found.waiting} more days`} to go.`}</Empty>
      ) : (
        <>
          <NoteView {...(claude.written ?? ready)} />
          <ByClaude {...claude} />
        </>
      )}
    </Section>
  );
}

function NoteView({ note, facts }: { note: Note; facts: Fact[] }) {
  const rest: [string, Line | undefined][] = [["Going well", note.celebrate], ["Needs care", note.attention]];
  const shown = rest.filter((r): r is [string, Line] => Boolean(r[1]));
  return (
    <div className="grid grid-cols-1 gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-7">
        <div>
          <p className="max-w-[34ch] text-pretty text-[clamp(1.3rem,1.15rem+0.7vw,1.65rem)] font-medium leading-snug tracking-[-0.02em]">{note.summary.text}</p>
          <Evidence line={note.summary} facts={facts} />
        </div>
        {note.step && <StepView step={note.step} facts={facts} />}
      </div>
      {shown.length > 0 && (
        <dl className="grid content-start gap-6">
          {shown.map(([label, line]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-1">
                <p className="break-words font-medium leading-snug">{line.text}</p>
                <Evidence line={line} facts={facts} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function Evidence({ line, facts }: { line: Line; facts: Fact[] }) {
  return <p className="mt-1.5 break-words text-[15px] leading-snug text-muted">{facts.filter((f) => line.facts.includes(f.id)).map((f) => f.text).join(". ")}</p>;
}

function StepView({ step, facts }: { step: Step; facts: Fact[] }) {
  const { today, goals, addGoal, setQuranTarget } = useAppState();
  const added = step.goal && goals.some((g) => g.date === today && g.title === step.goal);
  return (
    <div className="rounded-xl bg-accent-soft p-5">
      <p className="text-sm text-muted">One step for today</p>
      <p className="mt-1 break-words font-medium leading-snug">{step.text}</p>
      <Evidence line={step} facts={facts} />
      {step.pages && <Button className="mt-4" onClick={() => setQuranTarget(step.pages!)}>Set target to {step.pages} {step.pages === 1 ? "page" : "pages"}</Button>}
      {step.goal && (added
        ? <p role="status" className="mt-4 flex min-h-11 items-center gap-2 text-[15px] font-medium text-accent"><Check size={17} aria-hidden /> In today&apos;s goals</p>
        : <Button className="mt-4 h-auto max-w-full py-2 text-left" onClick={() => addGoal({ title: step.goal!, date: today, priority: "medium" })}><Plus size={16} aria-hidden className="shrink-0" /> <span className="min-w-0 break-words">Add “{step.goal}”</span></Button>)}
    </div>
  );
}

/** The choice to have Claude write the note, and what is sent when it does. */
function ByClaude({ status, turnOn, turnOff, retry }: { status: NoteStatus; turnOn: () => void; turnOff: () => void; retry: () => void }) {
  if (status === "off") return null;
  const link = "min-h-11 rounded-lg font-medium text-accent";
  if (status === "offer") {
    return (
      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-xl bg-sunken px-5 py-4">
        <p className="max-w-[62ch] text-[15px] text-muted"><span className="font-medium text-ink">Have Claude write this for you each day.</span> It would send the names of your practices and their totals for the week to Anthropic, which makes Claude. Your name, intentions, goals and location are never sent.</p>
        <Button tone="quiet" className="bg-raised" onClick={turnOn}>Turn on</Button>
      </div>
    );
  }
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-5 text-sm text-muted">
      <p role="status" className={cx(status === "writing" && "animate-breathe")}>
        {status === "ready" ? "Written today by Claude, from the numbers shown." : status === "writing" ? "Claude is writing today's note." : status === "limit" ? "Claude has written all of today's notes. This one is NIYYAH's own." : "Claude could not write today's note. This one is NIYYAH's own."}
      </p>
      {status === "failed" && <button type="button" onClick={retry} className={link}>Try again</button>}
      <button type="button" onClick={turnOff} className={link}>Turn off</button>
    </div>
  );
}
