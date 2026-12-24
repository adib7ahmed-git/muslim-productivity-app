"use client";

import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { IconButton } from "./button";
import { cx } from "./cx";

export type MenuItem = { label: string; icon: LucideIcon; onSelect: () => void; danger?: boolean };

/**
 * What else can be done with a line in a list. A native popover, so a press outside, Escape
 * and Android's back gesture all close it, and nothing around it can cut it off.
 */
export function Menu({ label, items, className, onPanel }: { label: string; items: MenuItem[]; className?: string; onPanel?: boolean }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const menu = list.current!;
    let from = 0;
    // The end of a scroll from before the press can still arrive. Only moving on from there closes it.
    const close = () => { if (Math.abs(scrollY - from) > 2) menu.hidePopover(); };
    const toggled = (e: Event) => {
      const open = (e as ToggleEvent).newState === "open";
      button.current?.setAttribute("aria-expanded", String(open));
      if (open) {
        menu.querySelector("button")?.focus({ preventScroll: true });
        from = scrollY;
        addEventListener("scroll", close, { passive: true });
      } else removeEventListener("scroll", close);
    };
    menu.addEventListener("toggle", toggled);
    return () => { menu.removeEventListener("toggle", toggled); removeEventListener("scroll", close); };
  }, []);

  function open() {
    const menu = list.current!, at = button.current!.getBoundingClientRect();
    menu.showPopover();
    const { offsetHeight: height, offsetWidth: width } = menu;
    const below = at.bottom + 4 + height < innerHeight - 72;
    menu.style.top = `${below ? at.bottom + 4 : Math.max(8, at.top - 4 - height)}px`;
    menu.style.transformOrigin = below ? "top right" : "bottom right";
    menu.style.left = `${Math.max(8, Math.min(at.right - width, document.documentElement.clientWidth - width - 8))}px`;
  }

  function move(e: KeyboardEvent) {
    const all = [...list.current!.querySelectorAll("button")], i = all.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); all[to].focus(); }
    if (e.key === "Tab") list.current!.hidePopover();
  }

  return (
    <>
      <IconButton
        ref={button} tone={onPanel ? "panel" : undefined} aria-label={label} aria-haspopup="menu" aria-expanded={false} aria-controls={id} popoverTarget={id} className={className}
        // The browser's own toggle would open it before it has a place.
        onClick={(e) => { e.preventDefault(); if (list.current!.matches(":popover-open")) list.current!.hidePopover(); else open(); }}
      >
        <Ellipsis size={18} aria-hidden />
      </IconButton>
      <div ref={list} id={id} popover="auto" role="menu" aria-label={label} onKeyDown={move} className="fixed inset-auto m-0 min-w-48 max-w-[calc(100vw-1rem)] glass-sheet rounded-group p-1.5 text-ink open:animate-bloom">
        {items.map(({ label, icon: Icon, onSelect, danger }) => (
          <button
            key={label} type="button" role="menuitem" tabIndex={-1} onClick={() => { list.current!.hidePopover(); button.current?.focus({ preventScroll: true }); onSelect(); }}
            className={cx("flex min-h-control w-full items-center gap-3 rounded-[1.125rem] px-3.5 text-left text-support transition-colors hover:bg-glass-thumb focus-visible:bg-glass-thumb focus-visible:-outline-offset-2", danger && "text-danger")}
          >
            <Icon size={16} aria-hidden /> {label}
          </button>
        ))}
      </div>
    </>
  );
}
