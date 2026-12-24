"use client";

import { useState } from "react";
import { Button, cx, Field, Input, Row, Segmented, Select, Sheet, SheetActions, Switch, TextArea } from "@/components/ui";
import { COVERS, PURPOSES } from "@/lib/circles/words";
import type { Circle, CoverName, Purpose } from "@/lib/circles/types";
import { addDays } from "@/lib/dates";
import { useAppState } from "@/state/app-state";
import { act } from "@/state/circles";
import { CoverTile } from "./cover";
import { Problem, useAct } from "./parts";

/** Makes a Circle in two short steps, or changes one. */
export function CircleForm({ circle, onClose, onDone }: { circle?: Circle; onClose: () => void; onDone?: (id: string) => void }) {
  const { today, name: mine } = useAppState();
  const [step, setStep] = useState<"about" | "rules">("about");
  const [name, setName] = useState(circle?.name ?? "");
  const [description, setDescription] = useState(circle?.description ?? "");
  const [purpose, setPurpose] = useState<Purpose>(circle?.purpose ?? "faith");
  const [cover, setCover] = useState<CoverName>();
  const [called, setCalled] = useState(mine.trim());
  const [listed, setListed] = useState(circle?.listed ?? false);
  const [approval, setApproval] = useState(circle?.approval ?? false);
  const [invite, setInvite] = useState(circle?.membersInvite ?? false);
  const [challenge, setChallenge] = useState(circle?.membersChallenge ?? true);
  const [limited, setLimited] = useState(Boolean(circle?.endsOn));
  const [endsOn, setEndsOn] = useState(circle?.endsOn ?? addDays(today, 30));
  const { busy, problem, run } = useAct();
  // Until a colour is chosen it follows the purpose.
  const shown = cover ?? circle?.cover ?? PURPOSES.find((p) => p.value === purpose)!.cover;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || (!circle && !called.trim())) return;
    if (step === "about") return setStep("rules");
    const details = { name, description, purpose, cover: shown, listed, approval, members_invite: invite, members_challenge: challenge, ends_on: limited ? endsOn : null };
    void run(() => act<string>("save_circle", { p_circle: circle?.id ?? null, p_details: details, p_name: called }), (id) => { onClose(); onDone?.(id!); });
  }

  return (
    <Sheet title={circle ? "Edit the Circle" : step === "about" ? "Create a Circle" : "Who can do what"} onClose={onClose}>
      <form key={step} onSubmit={submit} className="grid gap-5">
        {step === "about" ? (
          <>
            <Field label="Name"><Input required autoFocus={!circle} maxLength={60} placeholder="The Fajr four" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Purpose">
              <Select value={purpose} onChange={(e) => setPurpose(e.target.value as Purpose)}>{PURPOSES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</Select>
            </Field>
            <Field label="Description (optional)"><TextArea maxLength={400} placeholder="What you want to keep up, and why" value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
            <fieldset>
              <legend className="mb-1.5 text-support text-muted">Cover</legend>
              <div className="flex flex-wrap gap-1.5">
                {COVERS.map((c) => (
                  <button key={c.value} type="button" aria-label={c.label} aria-pressed={shown === c.value} onClick={() => setCover(c.value)} className={cx("rounded-control p-0.5 ring-2 transition-shadow", shown === c.value ? "ring-accent" : "ring-transparent")}>
                    <CoverTile cover={c.value} className="size-10" />
                  </button>
                ))}
              </div>
            </fieldset>
            {!circle && <Field label="What should this Circle call you?"><Input required maxLength={40} autoComplete="given-name" value={called} onChange={(e) => setCalled(e.target.value)} /></Field>}
          </>
        ) : (
          <>
            <div className="-mx-4 -my-3 divide-y divide-line sm:-mx-5">
              <Row label="Ask before anyone joins" hint="Someone with an invitation link waits until you or a moderator says yes." tight><Switch on={approval} onChange={setApproval}><span className="sr-only">Ask before anyone joins</span></Switch></Row>
              <Row label="Members can invite others" tight><Switch on={invite} onChange={setInvite}><span className="sr-only">Members can invite others</span></Switch></Row>
              <Row label="Members can start challenges" tight><Switch on={challenge} onChange={setChallenge}><span className="sr-only">Members can start challenges</span></Switch></Row>
              <Row label="Let people find this Circle" hint={listed ? "Anyone with an account can see its name, description and size, and ask to join. Members and everything inside stay private." : "Private. Only people you invite know that it exists."} tight><Switch on={listed} onChange={setListed}><span className="sr-only">Let people find this Circle</span></Switch></Row>
            </div>
            <div>
              <p className="mb-1.5 text-support text-muted">How long</p>
              <Segmented label="How long" value={limited ? "limited" : "ongoing"} onChange={(v) => setLimited(v === "limited")} options={[{ value: "ongoing", label: "Ongoing" }, { value: "limited", label: "Until a date" }]} />
              {limited && <Field label="Last day" className="mt-3"><Input type="date" required min={today} max={addDays(today, 730)} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} /></Field>}
            </div>
          </>
        )}
        <Problem>{problem}</Problem>
        <SheetActions>
          <Button tone="quiet" onClick={step === "about" ? onClose : () => setStep("about")}>{step === "about" ? "Cancel" : "Back"}</Button>
          <Button type="submit" disabled={busy || !name.trim() || (!circle && !called.trim())}>{busy ? "One moment…" : step === "about" ? "Continue" : circle ? "Save" : "Create the Circle"}</Button>
        </SheetActions>
      </form>
    </Sheet>
  );
}
