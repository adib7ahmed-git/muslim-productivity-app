"use client";

import { useState } from "react";
import { Ban, Crown, Flag, HandHeart, Shield, ShieldOff, UserMinus, UserX } from "lucide-react";
import { Button, Confirm, cx, Group, inset, Menu, Row, Section, Sheet, SheetActions, TextArea, useToast, type MenuItem } from "@/components/ui";
import type { Circle, Member } from "@/lib/circles/types";
import { ago, ENCOURAGEMENTS, REASONS, ROLES, spell } from "@/lib/circles/words";
import { formatDate, toKey } from "@/lib/dates";
import { act, useDesk } from "@/state/circles";
import { mayInvite, type View } from "./circle-screen";
import { Avatar } from "./cover";
import { copy, InviteSheet, linkFor } from "./invite-sheet";
import { Problem, useAct } from "./parts";
import { ReportSheet } from "./report-sheet";

type Open = { sheet: "invite" } | { sheet: "encourage" | "remove" | "ban" | "report" | "handover"; member: Member };

/** Who is here, by role and then by name. Nothing about anyone's progress, and nobody first. */
export function Members({ circle }: View) {
  const { me } = circle, lead = me.role !== "member";
  const { data: desk } = useDesk(circle.id, lead || mayInvite(circle));
  const [open, setOpen] = useState<Open>();
  const { busy, problem, run } = useAct();
  const toast = useToast();
  const close = () => setOpen(undefined);
  const failed = "That did not work. Check your connection and try again.";
  const role = (m: Member, to: string) => void run(() => act("set_circle_role", { p_circle: circle.id, p_person: m.id, p_role: to }), () => toast(to === "moderator" ? `${m.name} is a moderator now` : `${m.name} is a member again`));
  const block = (m: Member, on: boolean) => void run(() => act("block_person", { p_person: m.id, p_on: on }), () => toast(on ? `You and ${m.name} no longer see each other’s words` : `${m.name} is not blocked any more`));

  const items = (m: Member): MenuItem[] => {
    const outranks = me.role === "creator" || (me.role === "moderator" && m.role === "member");
    return [
      ...(m.blocked ? [] : [{ label: "Encourage", icon: HandHeart, onSelect: () => setOpen({ sheet: "encourage", member: m }) }]),
      ...(me.role === "creator" ? [m.role === "member" ? { label: "Make a moderator", icon: Shield, onSelect: () => role(m, "moderator") } : { label: "Back to member", icon: ShieldOff, onSelect: () => role(m, "member") }, { label: "Hand the Circle over", icon: Crown, onSelect: () => setOpen({ sheet: "handover", member: m }) }] : []),
      { label: "Report", icon: Flag, onSelect: () => setOpen({ sheet: "report", member: m }) },
      { label: m.blocked ? "Unblock" : "Block", icon: Ban, onSelect: () => block(m, !m.blocked) },
      ...(outranks ? [{ label: "Remove", icon: UserMinus, danger: true, onSelect: () => setOpen({ sheet: "remove" as const, member: m }) }, { label: "Remove for good", icon: UserX, danger: true, onSelect: () => setOpen({ sheet: "ban" as const, member: m }) }] : []),
    ];
  };

  return (
    <div className="grid grid-cols-1 gap-section">
      {problem && <Problem>{problem}</Problem>}
      {desk && desk.requests.length > 0 && (
        <Section id="requests" title="Asking to join">
          <Group className="divide-y divide-line">
            {desk.requests.map((r) => (
              <div key={r.id} className={cx("flex flex-wrap items-center gap-x-4 gap-y-3 py-4", inset)}>
                <Avatar name={r.name} />
                <div className="min-w-0 flex-1 basis-44"><p className="break-words font-medium">{r.name}</p><p className="whitespace-pre-line break-words text-support text-muted">{r.note || ago(r.at)}</p></div>
                <div className="flex gap-2">
                  <Button disabled={busy} aria-label={`Let ${r.name} in`} onClick={() => void run(() => act("answer_circle_request", { p_circle: circle.id, p_person: r.id, p_accept: true }), () => toast(`${r.name} is in`))}>Let in</Button>
                  <Button tone="quiet" disabled={busy} aria-label={`Decline ${r.name}`} onClick={() => void run(() => act("answer_circle_request", { p_circle: circle.id, p_person: r.id, p_accept: false }))}>Decline</Button>
                </div>
              </div>
            ))}
          </Group>
          <p className="mt-2 text-support text-muted">Someone you decline is not told.</p>
        </Section>
      )}

      {desk && desk.reports.length > 0 && (
        <Section id="reports" title="Reports">
          <Group className="divide-y divide-line">
            {desk.reports.map((r) => (
              <div key={r.id} className={cx("py-4", inset)}>
                <p className="font-medium">{REASONS.find((x) => x.value === r.reason)!.label}</p>
                <p className="text-support text-muted">About {r.kind === "member" ? r.person ?? "someone who has left" : `a ${r.kind} by ${r.person ?? "someone who has left"}`}, {ago(r.at)}</p>
                {r.kind !== "member" && r.words && <blockquote className="mt-2 whitespace-pre-line break-words border-l-2 border-line pl-4 text-support">{r.words}</blockquote>}
                {r.note && <p className="mt-2 whitespace-pre-line break-words text-support">{r.note}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.kind !== "member" && <Button tone="quiet" disabled={busy} onClick={() => void run(async () => { const said = await act(r.kind === "post" ? "delete_circle_post" : "delete_circle_comment", r.kind === "post" ? { p_post: r.target } : { p_comment: r.target }); return said.problem && said.problem !== "not-a-member" ? said : act("close_circle_report", { p_report: r.id }); }, () => toast("Deleted"))}>Delete the {r.kind}</Button>}
                  <Button tone="quiet" disabled={busy} onClick={() => void run(() => act("close_circle_report", { p_report: r.id }))}>Mark as handled</Button>
                </div>
              </div>
            ))}
          </Group>
        </Section>
      )}

      <Section id="people" title={circle.count === 1 ? "Only you so far" : "Members"} aside={mayInvite(circle) && <Button onClick={() => setOpen({ sheet: "invite" })}>Invite</Button>}>
        <Group className="divide-y divide-line">
          {circle.members.map((m) => (
            <div key={m.id} className={cx("flex min-h-16 items-center gap-3 py-2", inset)}>
              <Avatar name={m.name} />
              <div className="min-w-0 flex-1">
                <p className="break-words">{m.name}{m.id === me.id && <span className="text-muted"> (you)</span>}</p>
                <p className="text-support text-muted">{m.role !== "member" && `${ROLES[m.role]}, `}{m.role === "member" ? "Since" : "since"} {formatDate(m.since, { day: "numeric", month: "long" })}{m.blocked && ". Blocked"}</p>
              </div>
              {m.id !== me.id && <Menu label={`More for ${m.name}`} items={items(m)} className="-mr-2" />}
            </div>
          ))}
        </Group>
      </Section>

      {desk && desk.invites.length > 0 && (
        <Section id="invites" title="Open invitations">
          <Group className="divide-y divide-line">
            {desk.invites.map((i) => (
              <Row key={i.id} label={i.code ? <button type="button" className="-my-2.5 min-h-11 font-medium tabular-nums tracking-wide underline decoration-field/60 underline-offset-4" aria-label={`Copy the link with the code ${spell(i.code)}`} onClick={async () => { if (await copy(linkFor(i.code!))) toast("Link copied"); }}>{spell(i.code)}</button> : <span className="break-all">{i.email}</span>}
                hint={`${i.code ? (i.maxUses ? `${i.uses} of ${i.maxUses} used, until` : i.uses ? `Used by ${i.uses}, until` : "Until") : "Until"} ${formatDate(toKey(new Date(i.expires)), { day: "numeric", month: "long" })}`}>
                <Button tone="plain" className="-mr-4" disabled={busy} aria-label={`Withdraw ${i.code ? spell(i.code) : i.email}`} onClick={() => void run(() => act("withdraw_circle_invite", { p_invite: i.id }), () => toast("Invitation withdrawn"))}>Withdraw</Button>
              </Row>
            ))}
          </Group>
        </Section>
      )}

      {desk && desk.removed.length > 0 && (
        <Section id="removed" title="Removed for good">
          <Group className="divide-y divide-line">
            {desk.removed.map((p) => <Row key={p.id} label={p.name} tight><Button tone="plain" className="-mr-4" disabled={busy} aria-label={`Let ${p.name} back in`} onClick={() => void run(() => act("let_back_into_circle", { p_circle: circle.id, p_person: p.id }), () => toast(`${p.name} can be invited again`))}>Allow again</Button></Row>)}
          </Group>
        </Section>
      )}

      {open?.sheet === "invite" && <InviteSheet circle={circle} onClose={close} />}
      {open?.sheet === "encourage" && <Encourage circle={circle} member={open.member} onClose={close} />}
      {open?.sheet === "report" && <ReportSheet circle={circle.id} reported={{ kind: "member", target: open.member.id, about: open.member.name }} onClose={close} />}
      {open?.sheet === "handover" && (
        <Confirm title={`Hand the Circle to ${open.member.name}?`} action="Hand it over" keep="Keep it" onClose={close} onConfirm={async () => { if ((await act("set_circle_role", { p_circle: circle.id, p_person: open.member.id, p_role: "creator" })).problem) return failed; close(); return ""; }}>
          <p>They can then change and delete the Circle. You become a moderator, and only they can give it back.</p>
        </Confirm>
      )}
      {(open?.sheet === "remove" || open?.sheet === "ban") && (
        <Confirm title={`Remove ${open.member.name}${open.sheet === "ban" ? " for good" : ""}?`} action="Remove" keep="Cancel" onClose={close} onConfirm={async () => { if ((await act("remove_circle_member", { p_circle: circle.id, p_person: open.member.id, p_for_good: open.sheet === "ban" })).problem) return failed; close(); return ""; }}>
          <p>Everything they posted and recorded here is deleted. {open.sheet === "ban" ? "They cannot come back with a link, an invitation or a request, until you allow it." : "They can come back with an invitation."}</p>
        </Confirm>
      )}
    </div>
  );
}

function Encourage({ circle, member, onClose }: { circle: Circle; member: Member; onClose: () => void }) {
  const [body, setBody] = useState("");
  const { busy, problem, run } = useAct();
  const toast = useToast();
  return (
    <Sheet title={`Encourage ${member.name}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (body.trim()) void run(() => act("post_to_circle", { p_circle: circle.id, p_kind: "encouragement", p_body: body, p_person: member.id }), () => { toast(`${member.name} will see it`); onClose(); }); }}>
        <div className="mb-4 grid gap-2">
          {ENCOURAGEMENTS.map((words) => <button key={words} type="button" onClick={() => setBody(words)} className="min-h-11 rounded-control bg-fill px-4 py-2 text-left text-support transition-colors hover:bg-fill-strong">{words}</button>)}
        </div>
        <TextArea aria-label="Your words" placeholder="Or your own words" maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} />
        <p className="mt-2 text-support text-muted">Everyone in the Circle can read this.</p>
        <Problem className="mt-3">{problem}</Problem>
        <SheetActions>
          <Button tone="quiet" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || !body.trim()}>Send</Button>
        </SheetActions>
      </form>
    </Sheet>
  );
}
