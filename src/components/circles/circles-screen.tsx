"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, ChevronRight } from "lucide-react";
import { CIRCLES, JOIN } from "@/components/shell/nav";
import { Button, buttonClass, cx, Group, inset, PageHeader, Row, Section, useToast } from "@/components/ui";
import type { Home } from "@/lib/circles/types";
import { formatDate } from "@/lib/dates";
import { explain, people, purposeName } from "@/lib/circles/words";
import { useAppState } from "@/state/app-state";
import { act, useCircles } from "@/state/circles";
import { CircleForm } from "./circle-form";
import { Avatars, Cover, CoverTile } from "./cover";
import { NewsSheet } from "./news-sheet";
import { NeedsAccount, Problem, useAct, Waiting } from "./parts";

/** The Circles someone is in, and the ways into another one. */
export function CirclesScreen() {
  return <div className="mx-auto max-w-2xl"><NeedsAccount><MyCircles /></NeedsAccount></div>;
}

function MyCircles() {
  const { data, problem } = useCircles();
  const router = useRouter();
  const [open, setOpen] = useState<"create" | "news">();
  if (!data) return <Waiting problem={problem} />;
  const { circles, invitations, asked, unread } = data;

  return (
    <>
      <PageHeader
        title="Circles"
        aside={
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen("news")} aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className="relative -mr-2.5 grid size-11 place-items-center rounded-full text-muted transition-colors hover:text-ink">
            <Bell size={22} strokeWidth={1.8} aria-hidden />
            {unread > 0 && <span aria-hidden className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-accent ring-2 ring-canvas" />}
          </button>
        }
      />
      {problem && <Problem className="mt-4">You are not connected. This is what was here before.</Problem>}
      <div className="mt-6 grid grid-cols-1 gap-section">
        {invitations.length > 0 && <Invitations invitations={invitations} />}
        {circles.length === 0 ? <Beginning onCreate={() => setOpen("create")} /> : (
          <>
            <Group className="divide-y divide-line overflow-hidden">
              {circles.map((c) => <CircleRow key={c.id} circle={c} />)}
            </Group>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setOpen("create")}>Create a Circle</Button>
              <Link href={JOIN} className={buttonClass("quiet")}>Join a Circle</Link>
            </div>
          </>
        )}
        {asked.length > 0 && <Asked asked={asked} />}
      </div>
      {open === "news" && <NewsSheet onClose={() => setOpen(undefined)} />}
      {open === "create" && <CircleForm onClose={() => setOpen(undefined)} onDone={(id) => router.push(`${CIRCLES.href}/${id}`)} />}
    </>
  );
}

function CircleRow({ circle: c }: { circle: Home["circles"][number] }) {
  const { today } = useAppState();
  const now = c.waiting ? (c.waiting === 1 ? "One person asks to join" : `${c.waiting} people ask to join`) : c.due ? (c.due === 1 ? "One check-in open" : `${c.due} check-ins open`) : c.endsOn && c.endsOn < today ? "Ended" : people(c.count);
  return (
    <Link href={`${CIRCLES.href}/${c.id}`} className={cx("flex min-h-20 items-center gap-4 py-3.5 transition-colors hover:bg-fill/50 focus-visible:-outline-offset-2 active:bg-fill", inset)}>
      <CoverTile cover={c.cover} className="size-13" />
      <span className="min-w-0 flex-1">
        <span className="block break-words text-heading">{c.name}</span>
        <span className="block text-support text-muted">{now}</span>
      </span>
      <span className="max-[25rem]:hidden"><Avatars names={c.names} count={c.count} /></span>
      <ChevronRight size={18} aria-hidden className="-mr-1 shrink-0 text-muted" />
    </Link>
  );
}

/** Before the first Circle: what it is, in a few words, and the two ways to begin. */
function Beginning({ onCreate }: { onCreate: () => void }) {
  return (
    <Cover cover="forest" className="px-6 py-9 sm:px-9 sm:py-12">
      <h2 className="max-w-[16ch] text-title">Better together. Stronger with intention.</h2>
      <p className="mt-3 max-w-[44ch] text-pretty text-panel-muted">A Circle is a small private group of family or friends. You choose a challenge, check in each day, and encourage one another.</p>
      <p className="mt-3 max-w-[44ch] text-pretty text-panel-muted">Your check-ins stay private until you choose to share one. Nobody is ranked.</p>
      <div className="mt-7 flex flex-wrap gap-2">
        <Button tone="panel" large onClick={onCreate}>Create a Circle</Button>
        <Link href={JOIN} className={buttonClass("panel-quiet", true)}>I have an invitation</Link>
      </div>
    </Cover>
  );
}

function Invitations({ invitations }: { invitations: Home["invitations"] }) {
  const { name } = useAppState();
  const { busy, problem, setProblem, run } = useAct();
  const router = useRouter();
  const toast = useToast();
  const answer = (invite: string, accept: boolean) => void run(() => act<{ state: string; circle: string }>("answer_circle_invitation", { p_invite: invite, p_accept: accept, p_name: name }), (said) => {
    if (said?.state === "joined") router.push(`${CIRCLES.href}/${said.circle}`);
    else if (said?.state === "requested") toast("Accepted. A moderator lets you in.");
    else if (said?.state !== "declined") setProblem(said?.state === "full" ? explain("full") : "This invitation is not open any more.");
  });
  return (
    <Section id="invitations" title={invitations.length === 1 ? "You are invited" : "Your invitations"}>
      <Group className="divide-y divide-line">
        {invitations.map(({ invite, circle, from }) => (
          <div key={invite} className={cx("py-4", inset)}>
            <div className="flex items-start gap-4">
              <CoverTile cover={circle.cover} />
              <div className="min-w-0">
                <h3 className="break-words text-heading">{circle.name}</h3>
                <p className="text-support text-muted">From {from}. {purposeName(circle.purpose)}, {people(circle.count)}{circle.endsOn && `, until ${formatDate(circle.endsOn, { day: "numeric", month: "long" })}`}</p>
                {circle.description && <p className="mt-2 whitespace-pre-line break-words">{circle.description}</p>}
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button disabled={busy} onClick={() => answer(invite, true)} aria-label={`Accept the invitation to ${circle.name}`}>Accept</Button>
              <Button tone="quiet" disabled={busy} onClick={() => answer(invite, false)} aria-label={`Decline the invitation to ${circle.name}`}>Decline</Button>
            </div>
          </div>
        ))}
      </Group>
      <Problem className="mt-3">{problem}</Problem>
    </Section>
  );
}

function Asked({ asked }: { asked: Home["asked"] }) {
  const { busy, problem, run } = useAct();
  return (
    <Section id="asked" title="Waiting for an answer">
      <Group className="divide-y divide-line">
        {asked.map((c) => (
          <Row key={c.id} label={<span className="flex items-center gap-3"><CoverTile cover={c.cover} className="size-8" /><span className="min-w-0 break-words">{c.name}</span></span>} tight>
            <Button tone="plain" className="-mr-4" disabled={busy} onClick={() => void run(() => act("withdraw_circle_request", { p_circle: c.id }))}>Withdraw</Button>
          </Row>
        ))}
      </Group>
      <Problem className="mt-3">{problem}</Problem>
    </Section>
  );
}
