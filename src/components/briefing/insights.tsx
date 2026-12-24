"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Check, Plus } from "lucide-react";
import { Button, cx, Empty, Group, inset, Section, textAction } from "@/components/ui";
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
    <Section id="insights" title="Insights" aside={<Link href="/progress" className={textAction}>See progress</Link>}>
      <Group className="divide-y divide-line">
        {!ready ? (
          <Empty>{"waiting" in found && `Insights are written from your own records, so they begin after three full days. ${found.waiting === 1 ? "One more day" : `${found.waiting} more days`} to go.`}</Empty>
        ) : (
          <>
            <NoteView {...(claude.written ?? ready)} />
            <ByClaude {...claude} />
          </>
        )}
      </Group>
    </Section>
  );
}

const block = cx(inset, "py-4");

function NoteView({ note, facts }: { note: Note; facts: Fact[] }) {
  const rest: [string, Line | undefined][] = [["Going well", note.celebrate], ["Needs care", note.attention]];
  return (
    <>
      <div className={block}>
        <p className="text-pretty text-lead">{note.summary.text}</p>
        <Evidence line={note.summary} facts={facts} />
      </div>
      {note.step && <StepView step={note.step} facts={facts} />}
      {rest.map(([label, line]) => line && (
        <div key={label} className={block}>
          <p className="text-meta text-muted">{label}</p>
          <p className="mt-0.5 break-words font-medium leading-snug">{line.text}</p>
          <Evidence line={line} facts={facts} />
        </div>
      ))}
    </>
  );
}

function Evidence({ line, facts }: { line: Line; facts: Fact[] }) {
  return <p className="mt-1 break-words text-support text-muted">{facts.filter((f) => line.facts.includes(f.id)).map((f) => f.text).join(". ")}</p>;
}

function StepView({ step, facts }: { step: Step; facts: Fact[] }) {
  const { today, goals, addGoal, setQuranTarget } = useAppState();
  const added = step.goal && goals.some((g) => g.date === today && g.title === step.goal);
  return (
    <div className={block}>
      <p className="text-meta text-muted">One step for today</p>
      <p className="mt-0.5 break-words font-medium leading-snug">{step.text}</p>
      <Evidence line={step} facts={facts} />
      {step.pages && <Button className="mt-3" onClick={() => setQuranTarget(step.pages!)}>Set target to {step.pages} {step.pages === 1 ? "page" : "pages"}</Button>}
      {step.goal && (added
        ? <p role="status" className="mt-3 flex min-h-control items-center gap-2 text-support font-medium text-success"><Check size={17} aria-hidden /> In today&apos;s goals</p>
        : <Button tone="quiet" className="mt-3 py-2 text-left" onClick={() => addGoal({ title: step.goal!, date: today, priority: "medium" })}><Plus size={16} aria-hidden className="shrink-0" /> <span className="min-w-0 break-words">Add “{step.goal}”</span></Button>)}
    </div>
  );
}

/** The choice to have Claude write the note, and what is sent when it does. */
function ByClaude({ status, turnOn, turnOff, retry }: { status: NoteStatus; turnOn: () => void; turnOff: () => void; retry: () => void }) {
  if (status === "off") return null;
  if (status === "offer") {
    return (
      <div className={cx(block, "text-support text-muted")}>
        <p><span className="font-medium text-ink">Have Claude write this for you each day.</span> It would send the names of your practices and their totals for the week to Anthropic, which makes Claude. Your name, intentions, goals and location are never sent.</p>
        <Button tone="quiet" className="mt-3" onClick={turnOn}>Turn on</Button>
      </div>
    );
  }
  return (
    <div className={cx(block, "text-support text-muted")}>
      <p role="status" className={cx(status === "writing" && "animate-breathe")}>
        {status === "ready" ? "Written today by Claude, from the numbers shown." : status === "writing" ? "Claude is writing today's note." : status === "limit" ? "Claude has written all of today's notes. This one is NIYYAH's own." : "Claude could not write today's note. This one is NIYYAH's own."}
      </p>
      <div className="mt-3 flex gap-x-5">
        {status === "failed" && <button type="button" onClick={retry} className={textAction}>Try again</button>}
        <button type="button" onClick={turnOff} className={textAction}>Turn off</button>
      </div>
    </div>
  );
}
