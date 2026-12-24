"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CIRCLES } from "@/components/shell/nav";
import { Button, Confirm, cx, Group, Input, inset, PageHeader, Row, Section, Switch, useToast } from "@/components/ui";
import type { Visibility } from "@/lib/circles/types";
import { formatDate } from "@/lib/dates";
import { purposeName } from "@/lib/circles/words";
import { act } from "@/state/circles";
import { VisibilityChoice } from "./challenges";
import { CircleForm } from "./circle-form";
import type { View } from "./circle-screen";
import { Problem, useAct } from "./parts";
import { ReportSheet } from "./report-sheet";

/** How this person is in the Circle, then the Circle itself for whoever created it, then the ways out. */
export function CircleSettings({ circle }: View) {
  const { me } = circle, creator = me.role === "creator", alone = circle.count === 1;
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [open, setOpen] = useState<"edit" | "leave" | "delete" | "report">();
  const { busy, problem, run } = useAct();
  const save = (change: { name?: string; visibility?: Visibility; muted?: boolean }, said?: string) => {
    const { name: called, visibility, muted } = { ...me, ...change };
    void run(() => act("set_my_circle", { p_circle: circle.id, p_name: called, p_visibility: visibility, p_muted: muted }), () => { if (said) toast(said); });
  };
  const heir = circle.members.filter((m) => m.id !== me.id).toSorted((a, b) => Number(b.role === "moderator") - Number(a.role === "moderator") || a.since.localeCompare(b.since))[0];
  const go = (what: "leave_circle" | "delete_circle") => async () => {
    // Away first, so that the page does not ask for a Circle that is gone.
    const { problem } = await act(what, { p_circle: circle.id });
    if (problem) return "That did not work. Check your connection and try again.";
    router.replace(CIRCLES.href);
    return "";
  };

  return (
    <>
      <PageHeader title="Circle settings" />
      <div className="mt-6 grid grid-cols-1 gap-section">
        <Problem>{problem}</Problem>
        <Section id="me" title="You in this Circle">
          <Group className="divide-y divide-line">
            <form className={cx("grid gap-1.5 py-4", inset)} onSubmit={(e) => { e.preventDefault(); if (name.trim()) save({ name }, "Name changed"); }}>
              <label htmlFor="circle-name" className="text-support text-muted">What the Circle calls you</label>
              <span className="flex gap-2">
                <Input id="circle-name" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
                <Button type="submit" tone="quiet" disabled={busy || !name.trim() || name.trim() === me.name}>Save</Button>
              </span>
            </form>
            <div className={cx("py-4", inset)}>
              <p className="mb-2 text-support text-muted">In new challenges, my check-ins start out as</p>
              <VisibilityChoice value={me.visibility} onChange={(visibility) => save({ visibility })} />
            </div>
            <Row label="Silence this Circle" hint="No notifications from it" tight><Switch on={me.muted} onChange={(muted) => save({ muted })}><span className="sr-only">Silence this Circle</span></Switch></Row>
          </Group>
          <p className="mt-2 text-support text-muted">The Circle never sees your prayers, Quran, fasts, habits or goals from the rest of NIYYAH.</p>
        </Section>

        <Section id="about" title="The Circle">
          <Group className="divide-y divide-line">
            <Row label={purposeName(circle.purpose)} hint={`${circle.listed ? "Can be found by anyone with an account, who then has to ask." : "Private. Only people who are invited know that it exists."} ${circle.approval ? "A moderator lets people in." : "People with an invitation join at once."} ${circle.endsOn ? `Until ${formatDate(circle.endsOn, { day: "numeric", month: "long", year: "numeric" })}.` : "Ongoing."}`}>
              {creator && <Button tone="quiet" aria-haspopup="dialog" onClick={() => setOpen("edit")}>Edit</Button>}
            </Row>
            {!creator && <Row label="Report this Circle" hint="To the people who run NIYYAH"><Button tone="quiet" onClick={() => setOpen("report")}>Report</Button></Row>}
            <Row label="Leave" hint="What you shared and recorded here goes with you"><Button tone="quiet" onClick={() => setOpen("leave")}>Leave the Circle</Button></Row>
            {creator && <Row label="Delete" hint="For everyone in it"><Button tone="quiet" className="text-danger!" onClick={() => setOpen("delete")}>Delete the Circle</Button></Row>}
          </Group>
        </Section>
      </div>
      {open === "edit" && <CircleForm circle={circle} onClose={() => setOpen(undefined)} />}
      {open === "report" && <ReportSheet circle={circle.id} reported={{ kind: "circle", target: circle.id, about: "this Circle" }} onClose={() => setOpen(undefined)} />}
      {open === "leave" && (
        <Confirm title={`Leave ${circle.name}?`} action="Leave" keep="Stay" onClose={() => setOpen(undefined)} onConfirm={go("leave_circle")}>
          <p>Your check-ins, reflections, posts and comments in it are deleted.{creator && (alone ? " You are the only one here, so the Circle is deleted too." : ` The Circle goes to ${heir?.name}. To choose someone else, hand it over under Members first.`)} This cannot be undone.</p>
        </Confirm>
      )}
      {open === "delete" && (
        <Confirm title={`Delete ${circle.name}?`} action="Delete the Circle" keep="Keep it" onClose={() => setOpen(undefined)} onConfirm={go("delete_circle")}>
          <p>The Circle and everything in it is deleted for {alone ? "good" : `all ${circle.count} members`}. This cannot be undone.</p>
        </Confirm>
      )}
    </>
  );
}
