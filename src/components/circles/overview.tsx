"use client";

import Link from "next/link";
import { useState } from "react";
import { Megaphone, Plus } from "lucide-react";
import { Button, cx, Dot, Empty, Group, inset, LinkRow, ProgressBar, Section, textAction } from "@/components/ui";
import { forToday, lastWeek, percent, stage } from "@/lib/circles/progress";
import type { Challenge } from "@/lib/circles/types";
import { ago, amount, isRecent } from "@/lib/circles/words";
import { formatDate } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { useFeed } from "@/state/circles";
import { CheckInRow, CheckInSheet } from "./check-in";
import { ChallengeForm } from "./challenge-form";
import { mayInvite, type View } from "./circle-screen";
import { InviteSheet } from "./invite-sheet";
import { PostRow } from "./post";

/** What to do now, what the Circle does together, and the last few things that were said. */
export function Overview({ circle, at }: View) {
  const { today, logFor } = useAppState();
  const [open, setOpen] = useState<{ sheet: "new" | "invite" } | { sheet: "check"; id: string }>();
  const close = () => setOpen(undefined);
  const news = useFeed(circle.id, 1).data?.posts;
  const announcement = useFeed(circle.id, 1, { kinds: ["announcement"] }).data?.posts[0];
  const { challenges } = circle;
  const now = challenges.filter((c) => forToday(c, today)), goals = challenges.filter((c) => c.kind === "together" && stage(c, today) === "open");
  const coming = challenges.filter((c) => stage(c, today) === "coming"), joinable = challenges.filter((c) => c.kind === "each" && !c.mine && stage(c, today) === "open");
  const checking = open?.sheet === "check" ? challenges.find((c) => c.id === open.id) : undefined;
  const week = lastWeek(challenges, today, (d) => Boolean(logFor(d).exempt)), done = week.reduce((n, d) => n + d.done, 0), total = week.reduce((n, d) => n + d.total, 0);
  const mayStart = circle.me.role !== "member" || circle.membersChallenge, over = circle.endsOn !== null && circle.endsOn < today;
  const recent = news?.filter((p) => p.id !== announcement?.id).slice(0, 3);

  return (
    <div className="grid grid-cols-1 gap-section">
      {circle.description && <p className="-my-2 whitespace-pre-line text-pretty break-words text-muted">{circle.description}</p>}

      {challenges.length === 0 ? (
        <Section id="begin" title={circle.count === 1 ? "Begin your Circle" : "Begin with one thing"}>
          <Group>
            <Empty action={
              <div className="flex flex-wrap gap-2">
                {mayStart && !over && <Button onClick={() => setOpen({ sheet: "new" })}>Start a challenge</Button>}
                {mayInvite(circle) && <Button tone="quiet" onClick={() => setOpen({ sheet: "invite" })}>Invite someone</Button>}
              </div>
            }>
              Choose one small thing to keep up together, such as reading Quran every day. {circle.count === 1 && "Then invite the people you want beside you."}
            </Empty>
          </Group>
        </Section>
      ) : (now.length > 0 || joinable.length > 0 || coming.length > 0) && (
        <Section id="today" title="Today" aside={now.length > 0 && now.every((c) => c.days.some((d) => d.date === today)) ? <span className="flex items-center gap-2"><Dot /> All checked in</span> : undefined}>
          <Group className="divide-y divide-line overflow-hidden">
            {now.map((c) => <CheckInRow key={c.id} circle={circle} challenge={c} onOpen={() => setOpen({ sheet: "check", id: c.id })} />)}
            {joinable.length > 0 && <LinkRow id="joinable" title={joinable.length === 1 ? joinable[0].title : `${joinable.length} more challenges`} note={joinable.length === 1 ? "Open to join" : "Open to join"} href={at("challenges")} />}
            {coming.length > 0 && <LinkRow id="coming" title={coming.length === 1 ? coming[0].title : `${coming.length} challenges`} note={`From ${formatDate(coming[0].startsOn, { day: "numeric", month: "short" })}`} href={at("challenges")} />}
            {total > 0 && <LinkRow id="yours" title="Your progress" note={`${done} of ${total} this week`} href={at("you")} />}
          </Group>
        </Section>
      )}

      {announcement && isRecent(announcement.at) && (
        <article aria-label="Announcement" className="flex gap-4 rounded-group bg-accent-soft px-5 py-4">
          <Megaphone size={18} aria-hidden className="mt-1 shrink-0 text-accent" />
          <div className="min-w-0">
            <p className="whitespace-pre-line break-words">{announcement.body}</p>
            <p className="mt-1 text-support text-muted">{circle.members.find((m) => m.id === announcement.by)?.name}, {ago(announcement.at)}</p>
          </div>
        </article>
      )}

      {goals.length > 0 && (
        <Section id="goals" title={goals.length === 1 ? "Your shared goal" : "Shared goals"}>
          <Group className="divide-y divide-line">
            {goals.map((c) => <SharedGoal key={c.id} goal={c} onAdd={over ? undefined : () => setOpen({ sheet: "check", id: c.id })} />)}
          </Group>
        </Section>
      )}

      {recent && recent.length > 0 && (
        <Section id="latest" title="From your Circle" aside={<Link href={at("activity")} scroll={false} className={textAction}>See all</Link>}>
          <Group className="divide-y divide-line">
            {recent.map((p) => <PostRow key={p.id} circle={circle} post={p} brief />)}
          </Group>
        </Section>
      )}

      {open?.sheet === "new" && <ChallengeForm circle={circle} onClose={close} />}
      {open?.sheet === "invite" && <InviteSheet circle={circle} onClose={close} />}
      {checking && <CheckInSheet circle={circle} challenge={checking} onClose={close} />}
    </div>
  );
}

/** One total that everyone adds to. */
export function SharedGoal({ goal: c, onAdd }: { goal: Challenge; onAdd?: () => void }) {
  const full = c.shared >= c.target;
  return (
    <div className={cx("py-4", inset)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2.5 break-words font-medium">{full && <Dot />}{c.title}</h3>
          <p className="mt-0.5 text-support text-muted">{full ? `Your Circle reached all ${amount(c.target, c.unit)}, alhamdulillah` : `Your Circle has done ${amount(c.shared, "")} of its ${amount(c.target, c.unit)}`}{!full && c.endsOn && `, by ${formatDate(c.endsOn, { day: "numeric", month: "long" })}`}</p>
        </div>
        {onAdd && <Button tone="quiet" aria-haspopup="dialog" aria-label={`Add to ${c.title}`} onClick={onAdd} className="shrink-0"><Plus size={16} aria-hidden /> Add</Button>}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <ProgressBar value={c.shared} max={c.target} label={c.title} className="flex-1" />
        <span className="text-support tabular-nums text-muted">{percent(c.shared, c.target)}%</span>
      </div>
    </div>
  );
}
