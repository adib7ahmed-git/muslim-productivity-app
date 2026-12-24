"use client";

import { useState } from "react";
import { Button, cx, Field, Input, Row, Segmented, Select, Sheet, SheetActions, Switch, TextArea, useToast } from "@/components/ui";
import type { Category, Challenge, Circle } from "@/lib/circles/types";
import { CATEGORIES, IDEAS, SEEN, WEEKDAYS } from "@/lib/circles/words";
import { addDays, type DateKey } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { actToday } from "@/state/circles";
import { Problem, useAct } from "./parts";

type Draft = Pick<Challenge, "kind" | "title" | "description" | "category" | "unit" | "lateJoin"> & { frequency: "daily" | "weekly" | "custom"; times: number; weekdays: number[]; target: string; startsOn: DateKey; endsOn: DateKey };
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

/** Begins with an idea or an empty page, then asks only what that kind of challenge needs. */
export function ChallengeForm({ circle, challenge, onClose }: { circle: Circle; challenge?: Challenge; onClose: () => void }) {
  const { today } = useAppState();
  const furthest = circle.endsOn ?? addDays(today, 366), monthOn = addDays(today, 29);
  const empty: Draft = { kind: "each", title: "", description: "", category: circle.purpose === "wellbeing" ? "fitness" : circle.purpose === "growth" ? "growth" : circle.purpose === "ramadan" ? "ramadan" : "faith", frequency: "daily", times: 3, weekdays: [1, 4], target: "1", unit: "", startsOn: today, endsOn: monthOn < furthest ? monthOn : furthest, lateJoin: true };
  const [draft, setDraft] = useState<Draft | null>(challenge ? { ...empty, ...challenge, frequency: challenge.frequency ?? "daily", times: challenge.times ?? 3, weekdays: challenge.weekdays ?? [1, 4], target: String(challenge.target), endsOn: challenge.endsOn ?? "" } : null);
  const [category, setCategory] = useState<Category>(empty.category);
  const { busy, problem, run } = useAct();
  const toast = useToast();

  if (!draft) return (
    <Sheet title="Start something together" onClose={onClose}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Kind">
        {CATEGORIES.filter((c) => c.value !== "other").map((c) => <Button key={c.value} tone={category === c.value ? "solid" : "quiet"} aria-pressed={category === c.value} onClick={() => setCategory(c.value)}>{c.label}</Button>)}
      </div>
      <ul className="-mx-3 my-4">
        {IDEAS.filter((i) => i.category === category).map((idea) => (
          <li key={idea.title}>
            <button type="button" onClick={() => setDraft({ ...empty, ...idea, times: idea.times ?? 3, frequency: idea.frequency ?? "daily", target: String(idea.target ?? 1) })} className="flex min-h-12 w-full items-center rounded-control px-3 text-left transition-colors hover:bg-glass-thumb">{idea.title}</button>
          </li>
        ))}
      </ul>
      <Button tone="quiet" large className="w-full" onClick={() => setDraft({ ...empty, category })}>Write your own</Button>
    </Sheet>
  );

  const set = (change: Partial<Draft>) => setDraft({ ...draft, ...change });
  // What people have already checked in to does not change under them.
  const fixed = Boolean(challenge && (challenge.days.length || challenge.people.some((p) => p.shared > 0)));
  const together = draft.kind === "together", target = Math.round(Number(draft.target));
  const valid = Boolean(draft.title.trim()) && target >= 1 && target <= 1_000_000 && (together || (Boolean(draft.endsOn) && (draft.frequency !== "custom" || draft.weekdays.length > 0)));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || !draft) return;
    const details = { kind: draft.kind, title: draft.title, description: draft.description, category: draft.category, frequency: together ? null : draft.frequency, times: draft.times, weekdays: draft.weekdays, target, unit: draft.unit, starts_on: draft.startsOn, ends_on: draft.endsOn || null, late_join: draft.lateJoin };
    void run(() => actToday("save_challenge", { p_circle: circle.id, p_challenge: challenge?.id ?? null, p_details: details }), () => { toast(challenge ? "Saved" : "Started. Your Circle can see it now."); onClose(); });
  }

  return (
    <Sheet title={challenge ? (together ? "Edit the shared goal" : "Edit the challenge") : together ? "New shared goal" : "New challenge"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        {!challenge && (
          <div>
            <Segmented label="How it is counted" value={draft.kind} onChange={(kind) => set({ kind })} options={[{ value: "each", label: "Each of us" }, { value: "together", label: "One total together" }]} />
            <p className="mt-2 text-support text-muted">{together ? "Everyone adds to one number, such as 100 sessions." : "Everyone who joins checks in for themselves."}</p>
          </div>
        )}
        <Field label="Title"><Input required maxLength={100} value={draft.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        {!together && !fixed && (
          <div className="grid gap-3">
            <Segmented label="How often" value={draft.frequency} onChange={(frequency) => set({ frequency })} options={[{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "custom", label: "Chosen days" }]} />
            {draft.frequency === "weekly" && (
              <Field label="Days a week, whichever suit"><Select value={draft.times} onChange={(e) => set({ times: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n === 1 ? "Once a week" : `${n} times a week`}</option>)}</Select></Field>
            )}
            {draft.frequency === "custom" && (
              <div role="group" aria-label="Days" className="grid grid-cols-7 gap-1">
                {MONDAY_FIRST.map((d) => {
                  const on = draft.weekdays.includes(d);
                  return <button key={d} type="button" aria-pressed={on} onClick={() => set({ weekdays: on ? draft.weekdays.filter((x) => x !== d) : [...draft.weekdays, d] })} className={cx("min-h-11 rounded-control text-meta font-medium transition-colors", on ? "bg-accent text-on-accent" : "bg-fill text-muted hover:text-ink")}>{WEEKDAYS[d]}</button>;
                })}
              </div>
            )}
          </div>
        )}
        {(together || !fixed) && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={together ? "Total to reach" : "Amount each time"}><Input type="number" inputMode="numeric" required min={1} max={1000000} value={draft.target} onChange={(e) => set({ target: e.target.value })} /></Field>
            <Field label="Of what (optional)"><Input maxLength={20} placeholder={together ? "sessions" : "minutes"} disabled={fixed} value={draft.unit} onChange={(e) => set({ unit: e.target.value })} /></Field>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="First day"><Input type="date" required disabled={fixed} min={challenge ? challenge.startsOn : today} max={furthest} value={draft.startsOn} onChange={(e) => set({ startsOn: e.target.value })} /></Field>
          <Field label={together ? "Last day (optional)" : "Last day"}><Input type="date" required={!together} min={draft.startsOn > today ? draft.startsOn : today} max={furthest} value={draft.endsOn} onChange={(e) => set({ endsOn: e.target.value })} /></Field>
        </div>
        <Field label="Category"><Select value={draft.category} onChange={(e) => set({ category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></Field>
        <Field label="Description (optional)"><TextArea maxLength={600} value={draft.description} onChange={(e) => set({ description: e.target.value })} /></Field>
        {!together && <div className="-mx-4 -my-3 sm:-mx-5"><Row label="People can join after it has begun" tight><Switch on={draft.lateJoin} onChange={(lateJoin) => set({ lateJoin })}><span className="sr-only">People can join after it has begun</span></Switch></Row></div>}
        {!challenge && <p className="text-support text-muted">You take part from the start. Your check-ins: {SEEN[circle.me.visibility].toLowerCase()}, unless you choose otherwise.</p>}
        <Problem>{problem}</Problem>
        <SheetActions>
          <Button tone="quiet" onClick={challenge ? onClose : () => setDraft(null)}>{challenge ? "Cancel" : "Back"}</Button>
          <Button type="submit" disabled={busy || !valid}>{busy ? "One moment…" : challenge ? "Save" : "Start"}</Button>
        </SheetActions>
      </form>
    </Sheet>
  );
}
