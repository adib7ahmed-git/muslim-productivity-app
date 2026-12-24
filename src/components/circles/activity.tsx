"use client";

import { useState } from "react";
import { Button, cx, Empty, Group, Segmented, Select, Skeleton, TextArea, inset } from "@/components/ui";
import type { Circle } from "@/lib/circles/types";
import { act, useFeed } from "@/state/circles";
import type { View } from "./circle-screen";
import { Problem, useAct } from "./parts";
import { PostRow } from "./post";

const WORDS = ["announcement", "reflection", "discussion", "encouragement"];

/** Everything the Circle shared, newest first. It is a feed that refreshes, not a chat. */
export function Activity({ circle }: View) {
  const [pages, setPages] = useState(1);
  const [show, setShow] = useState<"all" | "words">("all");
  const { data, problem } = useFeed(circle.id, pages, show === "words" ? { kinds: WORDS } : {});
  return (
    <div className="grid grid-cols-1 gap-5">
      <Composer circle={circle} />
      <Segmented label="Show" value={show} onChange={(v) => { setShow(v); setPages(1); }} options={[{ value: "all", label: "Everything" }, { value: "words", label: "Only messages" }]} className="sm:max-w-80" />
      {problem && !data && <Problem>We could not load this. Check your connection and try again.</Problem>}
      {!data && !problem && <div aria-busy="true" className="grid gap-4"><Skeleton className="h-28 rounded-group" /><Skeleton className="h-28 rounded-group" /></div>}
      {data && (
        <Group className="divide-y divide-line">
          {data.posts.length === 0 && <Empty>{show === "words" ? "Nobody has written yet. A few words are enough." : "Nothing has been shared yet. Check-ins appear here only when someone chooses to share them."}</Empty>}
          {data.posts.map((p) => <PostRow key={p.id} circle={circle} post={p} />)}
        </Group>
      )}
      {data?.more && <Button tone="quiet" className="justify-self-center" onClick={() => setPages(pages + 1)}>Show earlier</Button>}
    </div>
  );
}

function Composer({ circle }: { circle: Circle }) {
  const [body, setBody] = useState("");
  const [kind, setKind] = useState("discussion");
  const [about, setAbout] = useState("");
  const [open, setOpen] = useState(false);
  const { busy, problem, run } = useAct();
  const send = () => void run(() => act("post_to_circle", { p_circle: circle.id, p_kind: kind, p_body: body, p_challenge: about || null }), () => { setBody(""); setAbout(""); setKind("discussion"); setOpen(false); });
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (body.trim()) send(); }}>
      <Group className={cx("py-3 focus-within:border-accent", inset)}>
        <TextArea aria-label="Write to your Circle" placeholder="Write to your Circle" rows={open ? 4 : 1} maxLength={2000} value={body} onFocus={() => setOpen(true)} onChange={(e) => setBody(e.target.value)} className="border-0! bg-transparent px-0! outline-none" />
        {open && (
          <div className="mt-2 flex animate-enter flex-wrap items-center gap-2">
            <Select aria-label="Kind of message" value={kind} onChange={(e) => setKind(e.target.value)} className="w-40!">
              <option value="discussion">Message</option>
              <option value="reflection">Reflection</option>
              {circle.me.role !== "member" && <option value="announcement">Announcement</option>}
            </Select>
            {circle.challenges.length > 0 && kind !== "announcement" && (
              <Select aria-label="About a challenge" value={about} onChange={(e) => setAbout(e.target.value)} className="w-40!">
                <option value="">About anything</option>
                {circle.challenges.filter((c) => !c.closed).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </Select>
            )}
            <span className="ml-auto flex gap-2">
              <Button tone="plain" onClick={() => { setOpen(false); setBody(""); }}>Cancel</Button>
              <Button type="submit" disabled={busy || !body.trim()}>{busy ? "Sending…" : "Share"}</Button>
            </span>
          </div>
        )}
      </Group>
      <Problem className="mt-3">{problem}</Problem>
    </form>
  );
}
