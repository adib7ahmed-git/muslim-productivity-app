"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Button, cx, Dot, Empty, Group, inset, PageHeader, Ring, Section, useToast } from "@/components/ui";
import { canRecord, doneThisWeek, lastWeek, milestones, percent, stage } from "@/lib/circles/progress";
import type { Challenge, CheckIn } from "@/lib/circles/types";
import { amount, rhythm, SEEN } from "@/lib/circles/words";
import { formatDate, longDate, type DateKey } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { act, useFeed } from "@/state/circles";
import { useOwn } from "./challenges";
import { CheckInSheet } from "./check-in";
import type { View } from "./circle-screen";
import { Problem, useAct } from "./parts";

const MANY = 14;

/** Someone's own progress in this Circle. Nobody else can open this page. */
export function You({ circle }: View) {
  const { today, logFor } = useAppState();
  const own = useOwn();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<{ id: string; date?: DateKey }>();
  const mine = circle.challenges.filter((c) => c.mine), going = mine.filter((c) => c.kind === "each" && stage(c, today) === "open"), finished = mine.filter((c) => stage(c, today) === "finished");
  const week = lastWeek(circle.challenges, today, (d) => Boolean(logFor(d).exempt));
  const reached = mine.filter((c) => c.kind === "each").flatMap((c) => milestones(c).slice(-1).map((n) => ({ c, n })));
  const history = mine.flatMap((c) => c.days.map((d) => ({ c, d }))).sort((a, b) => b.d.date.localeCompare(a.d.date) || a.c.title.localeCompare(b.c.title));
  const shown = circle.challenges.find((c) => c.id === open?.id);

  return (
    <>
      <PageHeader title="Your progress"><span className="flex items-center gap-1.5 text-support"><Lock size={13} aria-hidden /> Only you see this page</span></PageHeader>
      <div className="mt-6 grid grid-cols-1 gap-section">
        {mine.length === 0 && <Group><Empty>Join a challenge and your check-ins will add up here.</Empty></Group>}
        {going.length > 0 && (
          <Section id="week" title="Last seven days" aside={`${week.reduce((n, d) => n + d.done, 0)} of ${week.reduce((n, d) => n + d.total, 0)}`}>
            <ol className="grid grid-cols-7 gap-1">
              {week.map((d) => (
                <li key={d.date} className="grid justify-items-center gap-1.5 text-meta text-muted">
                  <Ring percent={percent(d.done, d.total)} className="size-10"><span className="tabular-nums text-ink">{d.total ? d.done : ""}</span></Ring>
                  <span><span aria-hidden>{formatDate(d.date, { weekday: "short" })}</span><span className="sr-only">{longDate(d.date)}: {d.total ? `${d.done} of ${d.total}` : "nothing planned"}</span></span>
                </li>
              ))}
            </ol>
          </Section>
        )}
        {going.length > 0 && (
          <Section id="going" title="Going on now">
            <Group className="divide-y divide-line">
              {going.map((c) => {
                const { done, total } = own(c);
                return (
                  <div key={c.id} className={cx("flex items-center gap-4 py-4", inset)}>
                    <Ring percent={percent(done, total)} className="size-11"><span className="text-meta tabular-nums">{percent(done, total)}%</span></Ring>
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-medium">{c.title}</p>
                      <p className="text-support text-muted">{done} of {total}{c.frequency === "weekly" ? `, ${doneThisWeek(c, today)} of ${c.times} this week` : ""}. {rhythm(c)}</p>
                    </div>
                  </div>
                );
              })}
            </Group>
          </Section>
        )}
        {reached.length > 0 && <Milestones circle={circle.id} me={circle.me.id} reached={reached} />}
        {finished.length > 0 && (
          <Section id="done" title="Finished">
            <Group className="divide-y divide-line">
              {finished.map((c) => { const { done, total } = own(c); return <p key={c.id} className={cx("flex min-h-row items-center justify-between gap-4 py-3", inset)}><span className="flex min-w-0 items-center gap-2.5 break-words">{total > 0 && done >= total && <Dot />}{c.title}</span><span className="shrink-0 text-support tabular-nums text-muted">{total ? `${done} of ${total}` : amount(done, c.unit)}</span></p>; })}
            </Group>
          </Section>
        )}
        {history.length > 0 && (
          <Section id="history" title="Your check-ins">
            <Group className="divide-y divide-line overflow-hidden">
              {(all ? history : history.slice(0, MANY)).map(({ c, d }) => <Entry key={`${c.id} ${d.date}`} challenge={c} day={d} onOpen={canRecord(c, d.date, today) ? () => setOpen({ id: c.id, date: d.date }) : undefined} />)}
            </Group>
            {history.length > MANY && !all && <Button tone="quiet" className="mt-3" onClick={() => setAll(true)}>Show all {history.length}</Button>}
          </Section>
        )}
      </div>
      {shown && <CheckInSheet circle={circle} challenge={shown} date={open?.date} onClose={() => setOpen(undefined)} />}
    </>
  );
}

function Entry({ challenge: c, day: d, onOpen }: { challenge: Challenge; day: CheckIn; onOpen?: () => void }) {
  const inside = (
    <>
      <span className="flex items-baseline justify-between gap-4"><span className="min-w-0 break-words">{c.title}</span><span className="shrink-0 text-support text-muted">{formatDate(d.date, { weekday: "short", day: "numeric", month: "short" })}</span></span>
      <span className="block text-support text-muted">{c.kind === "together" || c.target > 1 ? `${amount(d.amount, c.unit)}. ` : d.met ? "" : "Not this day. "}{SEEN[d.visibility]}</span>
      {d.reflection && <span className="mt-1.5 block whitespace-pre-line break-words">{d.reflection}</span>}
    </>
  );
  return onOpen ? <button type="button" aria-haspopup="dialog" onClick={onOpen} className={cx("block w-full py-3.5 text-left transition-colors hover:bg-fill/50 focus-visible:-outline-offset-2", inset)}>{inside}</button> : <div className={cx("py-3.5", inset)}>{inside}</div>;
}

/** Reached quietly. It is told to the Circle only by pressing Share. */
function Milestones({ circle, me, reached }: { circle: string; me: string; reached: { c: Challenge; n: number }[] }) {
  const { busy, problem, run } = useAct();
  const toast = useToast();
  const told = useFeed(circle, 1, { kinds: ["milestone"] }).data?.posts ?? [];
  return (
    <Section id="milestones" title="Milestones">
      <Group className="divide-y divide-line">
        {reached.map(({ c, n }) => (
          <div key={c.id} className={cx("flex min-h-16 items-center gap-3.5 py-2.5", inset)}>
            <Dot className="ml-1 size-2.5 shrink-0" />
            <p className="min-w-0 flex-1 break-words">{n === 1 ? "The first day" : `${n} days`}<span className="block text-support text-muted">{c.title}</span></p>
            {told.some((p) => p.by === me && p.challenge?.id === c.id && p.milestone === n) ? <span className="text-support text-muted">Shared</span>
              : <Button tone="quiet" disabled={busy} aria-label={`Share with your Circle: ${n} days of ${c.title}`} onClick={() => void run(() => act("share_milestone", { p_challenge: c.id, p_count: n }), () => toast("Your Circle can see it now"))}>Share</Button>}
          </div>
        ))}
      </Group>
      <Problem className="mt-3">{problem}</Problem>
    </Section>
  );
}
