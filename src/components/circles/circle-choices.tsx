"use client";

import { Button, cx, inset, Row, Switch } from "@/components/ui";
import { NEWS } from "@/lib/circles/words";
import type { NewsKind } from "@/lib/circles/types";
import { act, useBlocked, useCircles } from "@/state/circles";
import { Problem, useAct } from "./parts";

/** What someone hears about from all their Circles, and whom they have blocked. In Settings. */
export function CircleChoices() {
  const { data, problem } = useCircles();
  const { data: blocked } = useBlocked();
  const { busy, problem: failed, run } = useAct();
  if (!data) return <p role="status" className={cx(inset, "py-3 text-support text-muted")}>{problem === "missing" ? "Circles are not switched on yet." : problem ? "This could not be loaded. Check your connection." : "Loading…"}</p>;
  const { muted } = data;
  const set = (kind: NewsKind, on: boolean) => void run(() => act("set_circle_news", { p_muted: on ? muted.filter((k) => k !== kind) : [...muted, kind] }));
  return (
    <>
      <p className={cx(inset, "pb-1 text-support text-muted")}>Notifications appear in the app, under the bell on Circles. Each Circle can also be silenced in its own settings.</p>
      {NEWS.map(({ value, label, hint }) => (
        <Row key={value} label={label} hint={hint} tight>
          <Switch on={!muted.includes(value)} onChange={(on) => { if (!busy) set(value, on); }}><span className="sr-only">{label}</span></Switch>
        </Row>
      ))}
      {failed && <div className={cx(inset, "py-2")}><Problem>{failed}</Problem></div>}
      {blocked?.map((p) => (
        <Row key={p.id} label={p.name} hint="Blocked. You do not see each other’s words."><Button tone="quiet" disabled={busy} onClick={() => void run(() => act("block_person", { p_person: p.id, p_on: false }))}>Unblock</Button></Row>
      ))}
    </>
  );
}
