"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { textAction } from "./button";
import { cx } from "./cx";
import { inset } from "./layout";

const onHash = (changed: () => void) => {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
};
const row = cx("flex min-h-13 w-full items-center gap-4 py-2 text-left transition-colors hover:bg-fill/50 focus-visible:-outline-offset-2 active:bg-fill", inset);
const words = (id: string, title: string, note?: ReactNode) => (
  <>
    <span id={`${id}-title`} className="min-w-0 flex-1 break-words">{title}</span>
    {note && <span id={`${id}-note`} className="max-w-[55%] text-right text-support font-normal tabular-nums text-muted">{note}</span>}
  </>
);

/**
 * A line in a group that opens where it is. For what is looked at now and then, so that a
 * screen can begin with the one thing it is for. A link to `#id` arrives with it open.
 */
export function Fold({ id, title, note, children }: { id: string; title: string; /** What can be known without opening it. */ note?: ReactNode; children: ReactNode }) {
  const [chosen, setOpen] = useState<boolean | null>(null);
  // Followed, not read once: the address changes only after the new page is drawn.
  const linked = useSyncExternalStore(onHash, () => location.hash === `#${id}`, () => false);
  const open = chosen ?? linked;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-16">
      <h2>
        <button type="button" aria-expanded={open} aria-controls={`${id}-body`} aria-labelledby={`${id}-title`} aria-describedby={note ? `${id}-note` : undefined} onClick={() => setOpen(!open)} className={cx(row, open && "font-medium")}>
          {words(id, title, note)}
          <ChevronDown size={18} aria-hidden className={cx("-mr-1 shrink-0 text-muted transition-transform", open && "rotate-180")} />
        </button>
      </h2>
      <div id={`${id}-body`}>{open && <div className="animate-enter pb-3">{children}</div>}</div>
    </section>
  );
}

/** A line in a group that leads to another place. */
export function LinkRow({ id, title, note, href }: { id: string; title: string; note?: ReactNode; href: string }) {
  return (
    <Link href={href} aria-labelledby={`${id}-title`} aria-describedby={note ? `${id}-note` : undefined} className={row}>
      {words(id, title, note)}
      <ChevronRight size={18} aria-hidden className="-mr-1 shrink-0 text-muted" />
    </Link>
  );
}

/** Switches a list between using it and changing what is in it. */
export function EditToggle({ on, onChange, what }: { on: boolean; onChange: (on: boolean) => void; what: string }) {
  return (
    <button type="button" aria-expanded={on} onClick={() => onChange(!on)} className={cx(textAction, "-mr-3 px-3")}>
      {on ? "Done" : "Edit"}<span className="sr-only">{on ? ` editing ${what}` : ` ${what}`}</span>
    </button>
  );
}
