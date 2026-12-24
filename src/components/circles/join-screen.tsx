"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CIRCLES } from "@/components/shell/nav";
import { Button, buttonClass, cx, Empty, Field, Group, Input, inset, PageHeader, Section, Select, Sheet, SheetActions, Skeleton, TextArea, textAction, useToast } from "@/components/ui";
import { explain, people, purposeName, PURPOSES, spell } from "@/lib/circles/words";
import type { Card, Invitation } from "@/lib/circles/types";
import { formatDate } from "@/lib/dates";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";
import { act, forgetInvitation, keepInvitation, lookUp, useFound, useKeptInvitation, type Loaded } from "@/state/circles";
import { Cover, CoverTile } from "./cover";
import { Problem, useAct } from "./parts";

const INVALID = "This invitation does not work. It may have expired, or the code has a mistake in it. Ask for a new one.";
const clean = (code: string) => code.toUpperCase().replace(/[^0-9A-Z]/g, "");

/**
 * Where an invitation link opens: /circles/join#CODE. The code stands after the #, which browsers
 * do not send, so it is not in the records of any server on the way.
 */
export function JoinScreen() {
  const { user } = useAccount();
  const code = useKeptInvitation();
  useEffect(() => {
    const read = () => {
      const given = clean(location.hash.slice(1));
      if (given.length !== 10) return;
      keepInvitation(given);
      history.replaceState(null, "", location.pathname);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={code ? "You are invited" : "Join a Circle"} />
      <div className="mt-6 grid grid-cols-1 gap-section">
        {code && !user ? <SignInFirst code={code} /> : code ? <Opened key={code} code={code} /> : <><CodeForm />{user && <Find />}</>}
      </div>
    </div>
  );
}

/** An invitation says who and what only to someone with an account, so a link that leaks tells little. */
function SignInFirst({ code }: { code: string }) {
  return (
    <Cover cover="forest" className="px-6 py-8 sm:px-9">
      <h2 className="max-w-[20ch] text-lead">Someone invited you to their Circle on NIYYAH</h2>
      <p className="mt-2 max-w-[44ch] text-pretty text-panel-muted">A Circle is a small private group that keeps going together. Sign in or create an account to see the invitation.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/sign-up" className={buttonClass("panel")}>Create an account</Link>
        <Link href="/sign-in" className={buttonClass("panel-quiet")}>Sign in</Link>
      </div>
      <p className="mt-6 text-support text-panel-muted">Is NIYYAH on your home screen? Open it there, choose Circles, then Join, and enter <strong className="whitespace-nowrap font-medium text-on-panel">{spell(code)}</strong></p>
    </Cover>
  );
}

function CodeForm() {
  const [typed, setTyped] = useState("");
  const code = clean(typed);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (code.length === 10) keepInvitation(code); }}>
      <Field label="Invitation code"><Input large autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={14} placeholder="ABCDE-12345" value={typed} onChange={(e) => setTyped(e.target.value)} className="font-medium tracking-widest placeholder:font-normal" /></Field>
      <Button type="submit" large disabled={code.length !== 10} className="mt-3 max-sm:w-full">Open the invitation</Button>
      <p className="mt-3 text-support text-muted">A link opens by itself. Nothing is joined before you say yes.</p>
    </form>
  );
}

function Opened({ code }: { code: string }) {
  const { name: mine } = useAppState();
  const [found, setFound] = useState<Loaded<Invitation | null>>();
  const [name, setName] = useState(mine.trim());
  const { busy, problem, setProblem, run } = useAct();
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    let here = true;
    void lookUp<Invitation | null>("open_circle_code", { p_code: code }).then((said) => { if (here) setFound(said); });
    return () => { here = false; };
  }, [code]);

  if (!found) return <Skeleton className="h-56 rounded-group" />;
  if (!found.data) return (
    <div className="grid justify-items-start gap-4">
      <Problem className="w-full">{found.problem === "offline" ? "We could not open the invitation. Check your connection and try again." : found.problem ? explain(found.problem) : INVALID}</Problem>
      {found.problem === "offline" ? <Button onClick={() => { setFound(undefined); void lookUp<Invitation | null>("open_circle_code", { p_code: code }).then(setFound); }}>Try again</Button> : <Button tone="quiet" onClick={forgetInvitation}>Enter another code</Button>}
    </div>
  );
  const { circle, from, asks, member } = found.data;

  const join = () => void run(() => act<{ state: string; circle: string }>("join_circle", { p_code: code, p_name: name }), (said) => {
    if (said?.state === "joined") router.replace(`${CIRCLES.href}/${said.circle}`);
    else if (said?.state === "requested") { toast("Sent. A moderator lets you in."); router.replace(CIRCLES.href); }
    else return setProblem(said?.state === "full" ? explain("full") : said?.state === "ended" ? "This Circle has ended." : INVALID);
    forgetInvitation();
  });

  return (
    <div>
      <About circle={circle} from={from} />
      {member ? <Button large className="mt-5" onClick={() => { forgetInvitation(); router.replace(`${CIRCLES.href}/${circle.id}`); }}>Open your Circle</Button> : (
        <form className="mt-5 grid gap-4" onSubmit={(e) => { e.preventDefault(); if (name.trim()) join(); }}>
          <Field label="What should this Circle call you?"><Input large required maxLength={40} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <p className="text-support text-muted">The Circle sees this name and what you choose to share. It never sees your prayers, your Quran or anything else you keep in NIYYAH.</p>
          <Problem>{problem}</Problem>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" large disabled={busy || !name.trim()}>{busy ? "One moment…" : asks ? "Ask to join" : "Join the Circle"}</Button>
            <Button tone="quiet" large disabled={busy} onClick={() => { forgetInvitation(); router.replace(CIRCLES.href); }}>Not now</Button>
          </div>
        </form>
      )}
    </div>
  );
}

function About({ circle, from }: { circle: Card; from?: string }) {
  return (
    <Cover cover={circle.cover} className="px-6 py-8">
      {from && <p className="text-support text-panel-muted">{from} invites you to</p>}
      <h2 className="break-words text-title">{circle.name}</h2>
      <p className="mt-1 text-support text-panel-muted">{purposeName(circle.purpose)}, {people(circle.count)}{circle.endsOn && `, until ${formatDate(circle.endsOn, { day: "numeric", month: "long" })}`}</p>
      {circle.description && <p className="mt-4 whitespace-pre-line break-words">{circle.description}</p>}
    </Cover>
  );
}

/** Circles whose creator chose to be found. Only the name, the description and the size are shown. */
function Find() {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [purpose, setPurpose] = useState("");
  const { data, problem } = useFound(search, purpose);
  const [asking, setAsking] = useState<Card>();
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), 350);
    return () => clearTimeout(timer);
  }, [typed]);

  return (
    <Section id="find" title="Find a Circle">
      <p className="-mt-2 mb-4 text-support text-muted">These are open to requests from anyone. All other Circles are private and never listed.</p>
      <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_15rem]">
        <Input type="search" aria-label="Search by name" placeholder="Search by name" maxLength={60} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <Select aria-label="Purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
          <option value="">Every purpose</option>
          {PURPOSES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </Select>
      </div>
      <Group className="divide-y divide-line overflow-hidden">
        {!data && !problem && <div className={cx("py-4", inset)}><Skeleton className="h-12" /></div>}
        {problem && <Empty>We could not look for Circles. Check your connection.</Empty>}
        {data?.length === 0 && <Empty>{search || purpose ? "No Circle fits that." : "No Circle is open to requests yet. You can create one and choose who joins."}</Empty>}
        {data?.map((c) => (
          <div key={c.id} className={cx("flex items-center gap-4 py-3.5", inset)}>
            <CoverTile cover={c.cover} />
            <div className="min-w-0 flex-1">
              <h3 className="break-words font-medium">{c.name}</h3>
              <p className="text-support text-muted">{purposeName(c.purpose)}, {people(c.count)}</p>
            </div>
            {c.asked ? <span className="shrink-0 text-support text-muted">Asked</span> : <Button tone="quiet" aria-haspopup="dialog" aria-label={`Ask to join ${c.name}`} onClick={() => setAsking(c)}>Ask</Button>}
          </div>
        ))}
      </Group>
      {asking && <AskSheet circle={asking} onClose={() => setAsking(undefined)} />}
    </Section>
  );
}

function AskSheet({ circle, onClose }: { circle: Card; onClose: () => void }) {
  const { name: mine } = useAppState();
  const [name, setName] = useState(mine.trim());
  const [note, setNote] = useState("");
  const { busy, problem, setProblem, run } = useAct();
  const toast = useToast();
  const report = () => void run(() => act<boolean>("report_in_circle", { p_circle: circle.id, p_kind: "circle", p_target: circle.id, p_reason: "inappropriate", p_note: note.trim() }), () => { toast("Thank you. We will look at it."); onClose(); });
  const ask = () => void run(() => act<string>("ask_to_join_circle", { p_circle: circle.id, p_name: name, p_note: note }), (state) => {
    if (state !== "requested") return setProblem("This Circle does not take requests any more.");
    toast("Sent. You will hear when they answer.");
    onClose();
  });
  return (
    <Sheet title={circle.name} onClose={onClose}>
      <p className="text-support text-muted">{purposeName(circle.purpose)}, {people(circle.count)}</p>
      {circle.description && <p className="mt-2 whitespace-pre-line break-words">{circle.description}</p>}
      <form className="mt-5 grid gap-4" onSubmit={(e) => { e.preventDefault(); if (name.trim()) ask(); }}>
        <Field label="Your name"><Input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="A few words to the people who run it (optional)"><TextArea maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <Problem>{problem}</Problem>
        <SheetActions>
          <Button tone="quiet" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || !name.trim()}>Ask to join</Button>
        </SheetActions>
      </form>
      <p className="mt-4 text-support"><button type="button" disabled={busy} onClick={report} className={textAction}>Report this Circle</button></p>
    </Sheet>
  );
}
