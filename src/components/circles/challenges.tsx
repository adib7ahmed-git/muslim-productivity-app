"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Button, Confirm, cx, Dot, Empty, Fold, Group, inset, ProgressBar, Ring, Section, Segmented, Sheet, textAction, useToast } from "@/components/ui";
import { canRecord, done, percent, planned, stage } from "@/lib/circles/progress";
import type { Challenge, Circle, Visibility } from "@/lib/circles/types";
import { amount, CATEGORIES, rhythm, span } from "@/lib/circles/words";
import { addDays, formatDate } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { act, actToday } from "@/state/circles";
import { ChallengeForm } from "./challenge-form";
import { CheckInSheet } from "./check-in";
import type { View } from "./circle-screen";
import { Problem, useAct } from "./parts";
import { Avatars } from "./cover";

/** Someone's own progress in a challenge, with exempt days left out. */
export function useOwn() {
  const { logFor } = useAppState();
  return (c: Challenge) => ({ done: done(c), total: c.kind === "together" ? 0 : planned(c, c.endsOn, (d) => Boolean(logFor(d).exempt)) });
}

export function Challenges({ circle }: View) {
  const { today } = useAppState();
  const [open, setOpen] = useState<string>();
  const [making, setMaking] = useState(false);
  const { challenges } = circle, shown = challenges.find((c) => c.id === open);
  const running = challenges.filter((c) => stage(c, today) === "open"), mine = running.filter((c) => c.mine || c.kind === "together"), others = running.filter((c) => !mine.includes(c));
  const coming = challenges.filter((c) => stage(c, today) === "coming"), finished = challenges.filter((c) => stage(c, today) === "finished").toReversed();
  const mayStart = (circle.me.role !== "member" || circle.membersChallenge) && !(circle.endsOn && circle.endsOn < today);
  const list = (items: Challenge[]) => <Group className="divide-y divide-line overflow-hidden">{items.map((c) => <ChallengeRow key={c.id} circle={circle} challenge={c} onOpen={() => setOpen(c.id)} />)}</Group>;

  return (
    <div className="grid grid-cols-1 gap-section">
      {mayStart && <Button large className="justify-self-start" aria-haspopup="dialog" onClick={() => setMaking(true)}>Start a challenge</Button>}
      {challenges.length === 0 && <Group><Empty>No challenge yet. {mayStart ? "Start with something small enough for a difficult day." : "The people who run this Circle can start one."}</Empty></Group>}
      {others.length > 0 && <Section id="open" title="Open to join">{list(others)}</Section>}
      {mine.length > 0 && <Section id="mine" title="Going on now">{list(mine)}</Section>}
      {coming.length > 0 && <Section id="soon" title="Coming up">{list(coming)}</Section>}
      {finished.length > 0 && <Group className="overflow-hidden"><Fold id="finished" title="Finished" note={finished.length}><div className="divide-y divide-line border-t border-line">{finished.map((c) => <ChallengeRow key={c.id} circle={circle} challenge={c} onOpen={() => setOpen(c.id)} />)}</div></Fold></Group>}
      {making && <ChallengeForm circle={circle} onClose={() => setMaking(false)} />}
      {shown && <ChallengeSheet circle={circle} challenge={shown} onClose={() => setOpen(undefined)} />}
    </div>
  );
}

function ChallengeRow({ circle, challenge: c, onOpen }: { circle: Circle; challenge: Challenge; onOpen: () => void }) {
  const own = useOwn()(c), names = c.people.flatMap((p) => circle.members.find((m) => m.id === p.id)?.name ?? []);
  const together = c.kind === "together", value = together ? percent(c.shared, c.target) : percent(own.done, own.total);
  return (
    <button type="button" aria-haspopup="dialog" onClick={onOpen} className={cx("flex min-h-20 w-full items-center gap-4 py-3.5 text-left transition-colors hover:bg-fill/50 focus-visible:-outline-offset-2 active:bg-fill", inset)}>
      {(together || c.mine) && <Ring percent={value} className="size-11"><span className="text-meta tabular-nums">{value >= 100 ? <Dot className="size-2.5" /> : `${value}%`}</span></Ring>}
      <span className="min-w-0 flex-1">
        <span className="block break-words font-medium">{c.title}</span>
        <span className="block text-support text-muted">{rhythm(c)}</span>
        <span className="block text-support text-muted">{span(c)}</span>
      </span>
      {!together && names.length > 0 && <span className="max-[26rem]:hidden"><Avatars names={names} count={names.length} /></span>}
      <ChevronRight size={18} aria-hidden className="-mr-1 shrink-0 text-muted" />
    </button>
  );
}

const CHOICES: { value: Visibility; label: string }[] = [{ value: "private", label: "Private" }, { value: "general", label: "Only that I did" }, { value: "circle", label: "Shared" }];
export const CHOICE_HINTS: Record<Visibility, string> = {
  private: "Nobody sees your check-ins, and they are not in the Circle’s numbers.",
  general: "Your Circle reads that you met a goal, never which one. It is not in the numbers.",
  circle: "Your Circle sees each check-in and it counts in the total. A reflection is never shared.",
};
/** How check-ins start out. Each one can still be changed by itself. */
export function VisibilityChoice({ value, onChange }: { value: Visibility; onChange: (value: Visibility) => void }) {
  return (
    <div>
      <Segmented label="Your check-ins start out as" value={value} onChange={onChange} options={CHOICES} />
      <p className="mt-2 text-support text-muted">{CHOICE_HINTS[value]}</p>
    </div>
  );
}

function ChallengeSheet({ circle, challenge: c, onClose }: { circle: Circle; challenge: Challenge; onClose: () => void }) {
  const { today } = useAppState();
  const [view, setView] = useState<"about" | "edit" | "check" | "leave" | "close" | "delete">("about");
  const [visibility, setVisibility] = useState<Visibility>(c.mine ?? circle.me.visibility);
  const { busy, problem, run } = useAct();
  const toast = useToast();
  const own = useOwn()(c), now = stage(c, today), together = c.kind === "together", lead = circle.me.role !== "member", mayChange = (lead || c.by === circle.me.id) && now !== "finished";
  const mayDelete = lead || (c.by === circle.me.id && !c.people.some((p) => p.id !== circle.me.id));
  const mayJoin = !together && !c.mine && now !== "finished" && (c.lateJoin || c.startsOn >= today);
  const name = (id: string) => (id === circle.me.id ? "You" : circle.members.find((m) => m.id === id)?.name);
  const back = () => setView("about");
  const recordable = c.mine && Array.from({ length: 8 }, (_, i) => addDays(today, -i)).some((d) => canRecord(c, d, today));

  if (view === "edit") return <ChallengeForm circle={circle} challenge={c} onClose={back} />;
  if (view === "check") return <CheckInSheet circle={circle} challenge={c} onClose={back} />;
  if (view === "leave") return <Confirm title="Leave this challenge?" action="Leave" keep="Stay" onClose={back} onConfirm={async () => { const ok = await run(() => act("leave_challenge", { p_challenge: c.id }), () => { toast("You left the challenge"); back(); }); return ok ? "" : "That did not work. Check your connection and try again."; }}><p>Your check-ins and reflections in it are deleted. You can join again and start afresh.</p></Confirm>;
  if (view === "close") return <Confirm title="Finish it today?" action="Finish it" keep="Keep it open" onClose={back} onConfirm={async () => { const ok = await run(() => act("close_challenge", { p_challenge: c.id }), back); return ok ? "" : "That did not work. Check your connection and try again."; }}><p>Nobody can check in any more. What was recorded stays.</p></Confirm>;
  if (view === "delete") return <Confirm title="Delete it for everyone?" action="Delete" keep="Keep it" onClose={back} onConfirm={async () => { const ok = await run(() => act("delete_challenge", { p_challenge: c.id }), onClose); return ok ? "" : "That did not work. Check your connection and try again."; }}><p>Everyone’s check-ins and reflections in “{c.title}” are deleted too. This cannot be undone. To keep them, finish it instead.</p></Confirm>;

  return (
    <Sheet title={c.title} onClose={onClose}>
      <p className="text-support text-muted">{CATEGORIES.find((x) => x.value === c.category)!.label}. {rhythm(c)}. {span(c)}{c.closed ? ". Finished" : ""}</p>
      {c.description && <p className="mt-3 whitespace-pre-line break-words">{c.description}</p>}

      {c.mine && !together && (
        <div className="mt-6 flex items-center gap-4">
          <Ring percent={percent(own.done, own.total)} className="size-16"><span className="font-medium tabular-nums">{own.done}</span></Ring>
          <div>
            <p className="font-medium">You have done {own.done} of {own.total}</p>
            <p className="text-support text-muted">Only you see this number.{own.total !== planned(c) && " Exempt days are left out."}</p>
          </div>
        </div>
      )}

      <div className="mt-6">
        <p className="flex justify-between gap-4 text-support"><span>{together ? "Together" : "Shared by your Circle"}</span><span className="tabular-nums text-muted">{amount(Math.min(c.shared, together ? c.shared : c.outOf || c.shared), "")}{c.outOf > 0 && ` of ${amount(c.outOf, c.unit && together ? c.unit : "")}`}</span></p>
        {c.outOf > 0 && <ProgressBar value={c.shared} max={c.outOf} label={`Progress of the Circle: ${c.title}`} className="mt-2" />}
        <p className="mt-2 text-support text-muted">{together ? "Counted from what people shared. Private check-ins stay out of it." : c.outOf > 0 ? "Counted for the people who share their check-ins." : "Nobody shares their check-ins here, which is fine. They are private."}</p>
      </div>

      {c.people.length > 0 && (
        <div className="mt-6">
          {/* By name, never by number: this is not a ranking. */}
          <h3 className="text-heading">{together ? "Added to it" : "Taking part"}</h3>
          <ul className="mt-1">
            {c.people.toSorted((a, b) => Number(b.id === circle.me.id) - Number(a.id === circle.me.id) || (name(a.id) ?? "").localeCompare(name(b.id) ?? "")).map((p) => <li key={p.id} className="flex min-h-10 items-center justify-between gap-4"><span className="min-w-0 truncate">{name(p.id)}</span><span className="shrink-0 text-support tabular-nums text-muted">{p.shared > 0 ? (together ? amount(p.shared, c.unit) : `${p.shared} shared`) : ""}</span></li>)}
          </ul>
        </div>
      )}

      {(mayJoin || (c.mine && now !== "finished")) && (
        <div className="mt-6">
          <h3 className="mb-2 text-heading">{mayJoin ? "Before you join" : "Your check-ins start out as"}</h3>
          <VisibilityChoice value={visibility} onChange={(v) => { setVisibility(v); if (c.mine) void run(() => actToday("join_challenge", { p_challenge: c.id, p_visibility: v })); }} />
          {mayJoin && <p className="mt-2 text-support text-muted">Your Circle sees that you take part.</p>}
        </div>
      )}
      {!mayJoin && !c.mine && !together && now === "open" && <p className="mt-6 text-support text-muted">This one was open to join until it began on {formatDate(c.startsOn, { day: "numeric", month: "long" })}.</p>}
      <Problem className="mt-4">{problem}</Problem>

      <div className="mt-6 grid gap-2">
        {mayJoin && <Button large disabled={busy} onClick={() => void run(() => actToday("join_challenge", { p_challenge: c.id, p_visibility: visibility }), () => toast("You are in. Bismillah."))}>Join</Button>}
        {(recordable || (together && now === "open")) && <Button large onClick={() => setView("check")}>{together ? "Add to it" : "Check in"}</Button>}
        <div className="flex flex-wrap gap-x-6 pt-2 text-support">
          {mayChange && <button type="button" onClick={() => setView("edit")} className={cx(textAction, "my-0")}>Edit</button>}
          {mayChange && now === "open" && <button type="button" onClick={() => setView("close")} className={cx(textAction, "my-0")}>Finish early</button>}
          {c.mine && !together && <button type="button" onClick={() => setView("leave")} className={cx(textAction, "my-0")}>Leave</button>}
          {mayDelete && <button type="button" onClick={() => setView("delete")} className={cx(textAction, "my-0 text-danger")}>Delete</button>}
        </div>
      </div>
    </Sheet>
  );
}
