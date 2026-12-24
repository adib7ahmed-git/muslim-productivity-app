"use client";

import Link from "next/link";
import { useEffect } from "react";
import { cx, Sheet, Skeleton, textAction } from "@/components/ui";
import { ago, headline } from "@/lib/circles/words";
import { act, useNews } from "@/state/circles";
import { Problem } from "./parts";

/** What happened, newest first. Opening it is reading it. */
export function NewsSheet({ onClose }: { onClose: () => void }) {
  const { data, problem } = useNews();
  const loaded = Boolean(data);
  // Marked on the way out, so that what is new stays marked while it is read.
  useEffect(() => { if (loaded) return () => void act("read_circle_news"); }, [loaded]);
  return (
    <Sheet title="Notifications" onClose={onClose}>
      {problem && <Problem>We could not load these. Check your connection and try again.</Problem>}
      {!data && !problem && <div aria-busy="true" className="grid gap-3"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div>}
      {data?.length === 0 && <p className="py-4 text-muted">Nothing new. Invitations, encouragement and new challenges will be here.</p>}
      <ul className="-mx-3">
        {data?.map((n) => {
          const { text, href } = headline(n);
          return (
            <li key={n.id}>
              <Link href={href} onClick={onClose} className="flex min-h-14 items-start gap-3 rounded-control px-3 py-2.5 transition-colors hover:bg-glass-thumb">
                <span aria-hidden className={cx("mt-2 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />
                <span className="min-w-0 flex-1">
                  <span className={cx("block break-words", !n.read && "font-medium")}>{!n.read && <span className="sr-only">New: </span>}{text}</span>
                  <span className="block text-support text-muted">{text.includes(n.circleName) ? "" : `${n.circleName}, `}{ago(n.at)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-support"><Link href="/settings#circles" onClick={onClose} className={textAction}>Choose what you hear about</Link></p>
    </Sheet>
  );
}
