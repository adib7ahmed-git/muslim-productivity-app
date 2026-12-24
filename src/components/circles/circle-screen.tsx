"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Settings, UserPlus } from "lucide-react";
import { CIRCLES } from "@/components/shell/nav";
import { buttonClass, cx, Drop, IconButton, Message, segment } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { people } from "@/lib/circles/words";
import type { Circle } from "@/lib/circles/types";
import { useAppState } from "@/state/app-state";
import { useCircle } from "@/state/circles";
import { Activity } from "./activity";
import { Challenges } from "./challenges";
import { CircleSettings } from "./circle-settings";
import { Avatars, Cover } from "./cover";
import { InviteSheet } from "./invite-sheet";
import { Members } from "./members";
import { Overview } from "./overview";
import { NeedsAccount, Problem, Waiting } from "./parts";
import { You } from "./you";

export type View = { circle: Circle; /** The address of a part of this Circle. */ at: (view?: string) => string };
const TABS = [{ view: "", label: "Overview" }, { view: "challenges", label: "Challenges" }, { view: "activity", label: "Activity" }, { view: "members", label: "Members" }];
const PARTS: Record<string, (props: View) => React.ReactNode> = { "": Overview, challenges: Challenges, activity: Activity, members: Members, you: You, settings: CircleSettings };
export const mayInvite = (c: Circle) => c.me.role !== "member" || c.membersInvite;

export function CircleScreen() {
  const [, , id, view = ""] = usePathname().split("/");
  return <div className="mx-auto max-w-2xl"><NeedsAccount><OneCircle key={id} id={id} view={view} /></NeedsAccount></div>;
}

function OneCircle({ id, view }: { id: string; view: string }) {
  const { data: circle, problem } = useCircle(id);
  const Part = PARTS[view];
  const away = <Link href={CIRCLES.href} className={buttonClass()}>Your Circles</Link>;
  if (!circle) return <Waiting problem={problem} away={away} />;
  if (!Part) return <Message title="Nothing here" action={away}>This part of the Circle does not exist.</Message>;
  const at = (part = "") => `${CIRCLES.href}/${id}${part && `/${part}`}`;

  return (
    <>
      {TABS.some((t) => t.view === view) ? <><Head circle={circle} at={at} /><Tabs view={view} at={at} waiting={circle.waiting > 0} /></> : (
        <p className="mb-2 text-support text-muted"><Link href={at()} className="underline-offset-4 hover:text-ink hover:underline">{circle.name}</Link></p>
      )}
      {problem === "offline" && <Problem className="mt-5">You are not connected. This is what was here before.</Problem>}
      <div className={TABS.some((t) => t.view === view) ? "mt-7" : ""}><Part circle={circle} at={at} /></div>
    </>
  );
}

function Head({ circle, at }: View) {
  const { today } = useAppState();
  const [inviting, setInviting] = useState(false);
  const { endsOn } = circle;
  return (
    <Cover cover={circle.cover} className="px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
      <div className="-mr-2.5 flex justify-end">
        {mayInvite(circle) && <IconButton tone="panel" aria-label="Invite someone" aria-haspopup="dialog" onClick={() => setInviting(true)} className="text-on-panel!"><UserPlus size={19} aria-hidden /></IconButton>}
        <Link href={at("settings")} aria-label="Circle settings" data-tip="Circle settings" className="grid size-control place-items-center rounded-full transition-colors hover:bg-white/10"><Settings size={19} aria-hidden /></Link>
      </div>
      <h1 className="mt-3 break-words text-title sm:mt-5">{circle.name}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-support text-on-panel/80">
        <Avatars names={circle.members.map((m) => m.name)} count={circle.count} onCover />
        <p>{people(circle.count)}{circle.active > 0 && `, ${circle.active} active this week`}{endsOn && (endsOn < today ? ". Ended" : `. Until ${formatDate(endsOn, { day: "numeric", month: "long" })}`)}</p>
      </div>
      {inviting && <div className="text-ink"><InviteSheet circle={circle} onClose={() => setInviting(false)} /></div>}
    </Cover>
  );
}

function Tabs({ view, at, waiting }: { view: string; at: View["at"]; waiting: boolean }) {
  return (
    <nav aria-label="This Circle" className="relative mt-4 flex rounded-full bg-fill p-0.5">
      <Drop className="inset-y-0.5 bg-thumb shadow-soft" />
      {TABS.map((t) => (
        <Link key={t.view} href={at(t.view)} scroll={false} aria-current={t.view === view ? "page" : undefined} className={cx(segment, "px-1 max-[22rem]:text-meta max-[22rem]:tracking-tight", t.view === view ? "text-ink" : "text-muted hover:text-ink")}>
          <span className="relative">{t.label}{t.view === "members" && waiting && <span className="absolute -right-2 -top-0.5 size-2 rounded-full bg-accent"><span className="sr-only"> (someone is waiting)</span></span>}</span>
        </Link>
      ))}
    </nav>
  );
}
