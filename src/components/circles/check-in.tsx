"use client";

import { useState } from "react";
import { ChevronRight, Eye, Lock } from "lucide-react";
import { Button, Check, cx, Field, Input, inset, Segmented, Select, Sheet, SheetActions, Switch, TextArea, useToast } from "@/components/ui";
import { canRecord, on } from "@/lib/circles/progress";
import type { Challenge, Circle, CheckIn, Visibility } from "@/lib/circles/types";
import { amount, preview, SEEN } from "@/lib/circles/words";
import { addDays, formatDate, type DateKey } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { act, actToday } from "@/state/circles";
import { Problem, useAct } from "./parts";

/** One challenge of today. The round check records it at once, and the rest of the line opens it. */
export function CheckInRow({ circle, challenge: c, onOpen }: { circle: Circle; challenge: Challenge; onOpen: () => void }) {
  const { today } = useAppState();
  const { busy, problem, run } = useAct();
  const toast = useToast();
  const now = on(c, today), seen = now?.visibility ?? c.mine ?? circle.me.visibility;
  // Undone only when it is still the same plain check-in: words in it are not thrown away with one press.
  const tick = () => now ? onOpen() : void run(
    () => actToday("check_in", { p_challenge: c.id, p_date: today, p_amount: c.target, p_visibility: seen }),
    () => toast(seen === "private" ? "Checked in, private to you" : seen === "circle" ? "Checked in and shared" : "Your Circle knows you met a goal", () => void act("undo_check_in", { p_challenge: c.id, p_date: today })),
  );
  const Seen = seen === "private" ? Lock : Eye;
  return (
    <div>
      <div className="group flex min-h-16 items-stretch transition-colors hover:bg-fill/50">
        <button type="button" role="checkbox" aria-checked={Boolean(now?.met)} aria-label={`Check in: ${c.title}`} disabled={busy} onClick={tick} className={cx("grid place-items-center pl-4 pr-3 focus-visible:-outline-offset-2 sm:pl-5", busy && "opacity-50")}>
          <Check on={Boolean(now?.met)} className="size-7" />
        </button>
        <button type="button" aria-haspopup="dialog" onClick={onOpen} className={cx("flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-1! text-left focus-visible:-outline-offset-2", inset)}>
          <span className="min-w-0 flex-1">
            <span className={cx("block break-words", now?.met && "text-muted")}>{c.title}</span>
            <span className="flex items-center gap-1.5 text-support text-muted"><Seen size={13} aria-hidden className="shrink-0" /><span className="min-w-0">{now && !now.met && c.target > 1 ? `${amount(now.amount, "")} of ${amount(c.target, c.unit)}. ` : ""}{SEEN[seen]}</span></span>
          </span>
          <ChevronRight size={18} aria-hidden className="-mr-1 shrink-0 text-muted" />
        </button>
      </div>
      {problem && <Problem className="mx-4 mb-3">{problem}</Problem>}
    </div>
  );
}

/** A day of a challenge in full: how it went, a private thought, and exactly what the Circle will read. */
export function CheckInSheet({ circle, challenge: c, date: first, onClose }: { circle: Circle; challenge: Challenge; date?: DateKey; onClose: () => void }) {
  const { today } = useAppState();
  const days = Array.from({ length: 8 }, (_, i) => addDays(today, -i)).filter((d) => canRecord(c, d, today));
  const [date, setDate] = useState(first ?? days[0] ?? today);
  return (
    <Sheet title={c.title} onClose={onClose}>
      {days.length > 1 && (
        <Field label="Day" className="mb-5">
          <Select value={date} onChange={(e) => setDate(e.target.value)}>
            {days.map((d) => <option key={d} value={d}>{d === today ? "Today" : d === addDays(today, -1) ? "Yesterday" : formatDate(d, { weekday: "long", day: "numeric", month: "long" })}{on(c, d) ? ", recorded" : ""}</option>)}
          </Select>
        </Field>
      )}
      <DayForm key={date} circle={circle} challenge={c} date={date} was={on(c, date)} onClose={onClose} />
    </Sheet>
  );
}

function DayForm({ circle, challenge: c, date, was, onClose }: { circle: Circle; challenge: Challenge; date: DateKey; was?: CheckIn; onClose: () => void }) {
  const counted = c.kind === "together" || c.target > 1;
  const [n, setN] = useState(was ? String(was.amount) : c.kind === "each" ? String(c.target) : "");
  const [seen, setSeen] = useState<Visibility>(was?.visibility ?? c.mine ?? circle.me.visibility);
  const [reflection, setReflection] = useState(was?.reflection ?? "");
  const [message, setMessage] = useState(was?.message ?? "");
  const { busy, problem, run } = useAct();
  const toast = useToast();
  const value = Math.round(Number(n)), valid = n.trim() !== "" && value >= 0 && value <= 1_000_000;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    void run(() => actToday("check_in", { p_challenge: c.id, p_date: date, p_amount: value, p_visibility: seen, p_reflection: reflection, p_message: message }), () => { toast(seen === "private" ? "Saved, private to you" : "Saved and shared"); onClose(); });
  }
  const remove = () => void run(() => act("undo_check_in", { p_challenge: c.id, p_date: date }), () => { toast("Check-in removed"); onClose(); });

  return (
    <form onSubmit={submit} className="grid gap-5">
      {counted ? (
        <Field label={c.kind === "together" ? `How much you add for this day${c.unit ? `, in ${c.unit}` : ""}` : `How much, of ${amount(c.target, c.unit)}`}>
          <Input type="number" inputMode="numeric" required min={0} max={1000000} value={n} onChange={(e) => setN(e.target.value)} />
        </Field>
      ) : (
        <Segmented label="How it went" value={value >= 1 ? "yes" : "no"} onChange={(v) => setN(v === "yes" ? "1" : "0")} options={[{ value: "yes", label: "I did it" }, { value: "no", label: "Not this day" }]} />
      )}
      <Field label={<span className="flex items-center gap-1.5"><Lock size={13} aria-hidden /> A reflection, always only for you</span>}>
        <TextArea maxLength={1000} placeholder="What helped, or what got in the way" value={reflection} onChange={(e) => setReflection(e.target.value)} />
      </Field>
      <div>
        <p className="mb-1.5 text-support text-muted">Who sees this check-in</p>
        <Segmented label="Who sees this check-in" value={seen === "private" ? "private" : "shared"} onChange={(v) => setSeen(v === "private" ? "private" : "circle")} options={[{ value: "private", label: "Private to me" }, { value: "shared", label: "My Circle" }]} />
        {seen !== "private" && (
          <div className="mt-3 grid gap-3">
            <div className="flex items-center justify-between gap-4">
              <p className="text-support">Say only that I met a goal, not which one</p>
              <Switch on={seen === "general"} onChange={(on) => setSeen(on ? "general" : "circle")}><span className="sr-only">Say only that I met a goal</span></Switch>
            </div>
            <Input aria-label="A message with it (optional)" placeholder="A message with it (optional)" maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
        )}
        <p role="status" className="mt-3 rounded-control bg-accent-soft px-4 py-3 text-support">{preview(circle.me.name, c, seen, valid ? value : 0)}</p>
      </div>
      <Problem>{problem}</Problem>
      <SheetActions>
        {was ? <Button tone="quiet" className="text-danger!" disabled={busy} onClick={remove}>Remove</Button> : <Button tone="quiet" onClick={onClose}>Cancel</Button>}
        <Button type="submit" disabled={busy || !valid}>{busy ? "One moment…" : "Save"}</Button>
      </SheetActions>
    </form>
  );
}
