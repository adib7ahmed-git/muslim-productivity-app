"use client";

import { useState } from "react";
import { Ban, Flag, SmilePlus, Trash2 } from "lucide-react";
import { Button, Confirm, cx, Dot, inset, Input, Menu, textAction, useToast, type MenuItem } from "@/components/ui";
import { REACTIONS, type Circle, type Emoji, type Post } from "@/lib/circles/types";
import { ago, deed, REACTION_NAMES } from "@/lib/circles/words";
import { act } from "@/state/circles";
import { Avatar } from "./cover";
import { Problem, useAct } from "./parts";
import { ReportSheet, type Reported } from "./report-sheet";

const together = (names: string[]) => new Intl.ListFormat("en-GB").format(names);

/** One thing in the feed, with what others said to it. `brief` is for the overview, without the comments. */
export function PostRow({ circle, post: p, brief }: { circle: Circle; post: Post; brief?: boolean }) {
  const [choosing, setChoosing] = useState(false);
  const [writing, setWriting] = useState(false);
  const [asking, setAsking] = useState<{ delete: () => Promise<string>; what: string } | Reported>();
  const { busy, problem, run } = useAct();
  const toast = useToast();
  const me = circle.me, lead = me.role !== "member";
  const name = (id: string | null) => circle.members.find((m) => m.id === id)?.name ?? "Someone";
  const mine = (emoji: Emoji) => p.reactions.some((r) => r.by === me.id && r.emoji === emoji);
  const react = (emoji: Emoji) => { setChoosing(false); void run(() => act("react_in_circle", { p_post: p.id, p_emoji: emoji, p_on: !mine(emoji) })); };
  const block = (id: string) => void run(() => act("block_person", { p_person: id, p_on: true }), () => toast(`You and ${name(id)} no longer see each other’s words`, () => void act("block_person", { p_person: id, p_on: false })));
  const erase = (fn: string, args: object) => async () => (await act(fn, args)).problem ? "That did not work. Check your connection and try again." : "";

  /** What can be done with someone's words: their author deletes, moderators too, and others report. */
  const more = (kind: "post" | "comment", id: string, by: string | null): MenuItem[] => [
    ...(by && by !== me.id ? [{ label: "Report", icon: Flag, onSelect: () => setAsking({ kind, target: id, about: kind === "post" ? "this post" : "this comment" }) }, { label: `Block ${name(by)}`, icon: Ban, onSelect: () => block(by) }] : []),
    ...(by === me.id || lead ? [{ label: "Delete", icon: Trash2, danger: true, onSelect: () => setAsking({ what: kind, delete: kind === "post" ? erase("delete_circle_post", { p_post: id }) : erase("delete_circle_comment", { p_comment: id }) }) }] : []),
  ];
  const menu = more("post", p.id, p.by);

  return (
    <article className={cx("py-4", inset)}>
      <div className="flex gap-3">
        {p.by ? <Avatar name={name(p.by)} /> : <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft"><Dot className="size-2.5" /></span>}
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="break-words">
                {p.by ? <><strong className="font-medium">{name(p.by)}</strong> <span className="text-muted">{deed(p, name)}</span></> : <strong className="font-medium">{p.milestone === 100 ? `Your Circle reached its goal: ${p.challenge?.title}. Alhamdulillah.` : `Your Circle is halfway: ${p.challenge?.title}`}</strong>}
              </p>
              <p className="text-support text-muted"><time dateTime={p.at}>{ago(p.at)}</time></p>
            </div>
            {!brief && menu.length > 0 && <Menu label={`More for the post by ${name(p.by)}`} items={menu} className="-mr-2.5 -mt-1.5" />}
          </div>
          {p.body && <p className={cx("mt-2 whitespace-pre-line text-pretty break-words", brief && "line-clamp-3")}>{p.body}</p>}

          <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1">
            {REACTIONS.filter((e) => p.reactions.some((r) => r.emoji === e)).map((e) => {
              const from = p.reactions.filter((r) => r.emoji === e), names = [...(mine(e) ? ["you"] : []), ...from.filter((r) => r.by !== me.id).map((r) => name(r.by))];
              return (
                <button key={e} type="button" disabled={busy} aria-pressed={mine(e)} aria-label={`${REACTION_NAMES[e]}, from ${together(names)}`} onClick={() => react(e)} className={cx("flex min-h-11 max-w-full items-center gap-1.5 rounded-full px-3 text-support transition-colors lg:min-h-8", mine(e) ? "bg-accent-soft" : "bg-fill/70 hover:bg-fill")}>
                  <span aria-hidden>{e}</span><span className="truncate text-muted">{names.length > 2 ? `${names.slice(0, 2).join(", ")} and others` : names.map((n) => (n === "you" ? "You" : n)).join(", ")}</span>
                </button>
              );
            })}
            {choosing ? (
              <span role="group" aria-label="React" className="flex animate-pop rounded-full bg-fill">
                {REACTIONS.map((e) => <button key={e} type="button" autoFocus={e === REACTIONS[0]} aria-label={REACTION_NAMES[e]} disabled={busy} onClick={() => react(e)} className="grid size-11 place-items-center rounded-full text-lead transition-transform hover:scale-115 active:scale-90">{e}</button>)}
              </span>
            ) : p.by !== me.id && <button type="button" onClick={() => setChoosing(true)} className="flex min-h-11 items-center gap-1.5 rounded-full px-2 text-support text-muted transition-colors hover:text-ink lg:min-h-8"><SmilePlus size={16} aria-hidden /> React</button>}
            {!brief && !writing && <button type="button" onClick={() => setWriting(true)} className="min-h-11 rounded-full px-2 text-support text-muted transition-colors hover:text-ink lg:min-h-8">Comment</button>}
            {brief && p.comments.length > 0 && <span className="px-2 text-support text-muted">{p.comments.length === 1 ? "One comment" : `${p.comments.length} comments`}</span>}
          </div>
          <Problem className="mt-2">{problem}</Problem>

          {!brief && p.comments.length > 0 && (
            <ul className="mt-2 grid gap-1 border-l-2 border-line pl-4" aria-label="Comments">
              {p.comments.map((c) => {
                const items = more("comment", c.id, c.by);
                return (
                  <li key={c.id} className="flex items-start gap-2">
                    <div className="min-w-0 flex-1 py-1.5">
                      <p className="text-support text-muted"><strong className="font-medium text-ink">{name(c.by)}</strong>, {ago(c.at)}</p>
                      <p className="whitespace-pre-line break-words">{c.body}</p>
                    </div>
                    {items.length > 0 && <Menu label={`More for the comment by ${name(c.by)}`} items={items} className="-mr-2.5" />}
                  </li>
                );
              })}
            </ul>
          )}
          {writing && <CommentForm post={p.id} onClose={() => setWriting(false)} />}
        </div>
      </div>
      {asking && ("delete" in asking ? (
        <Confirm title={`Delete this ${asking.what}?`} action="Delete" keep="Keep it" onClose={() => setAsking(undefined)} onConfirm={asking.delete}>
          <p>{asking.what === "comment" ? "It is removed for everyone." : p.kind === "checkin" ? (p.by === me.id ? "It is removed for everyone, with its comments. The check-in itself stays with you, as private." : "It is removed for everyone, with its comments. The check-in itself stays with its author, as private.") : "It is removed for everyone, with its comments."}</p>
        </Confirm>
      ) : <ReportSheet circle={circle.id} reported={asking} onClose={() => setAsking(undefined)} />)}
    </article>
  );
}

function CommentForm({ post, onClose }: { post: string; onClose: () => void }) {
  const [body, setBody] = useState("");
  const { busy, problem, run } = useAct();
  return (
    <form className="mt-2" onSubmit={(e) => { e.preventDefault(); if (body.trim()) void run(() => act("comment_in_circle", { p_post: post, p_body: body }), onClose); }}>
      <div className="flex gap-2">
        <Input autoFocus aria-label="Your comment" placeholder="Something kind or useful" maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} enterKeyHint="send" />
        <Button type="submit" disabled={busy || !body.trim()}>Send</Button>
      </div>
      <button type="button" onClick={onClose} className={cx(textAction, "my-0 text-support")}>Cancel</button>
      <Problem>{problem}</Problem>
    </form>
  );
}
