"use client";

import { useEffect, useRef } from "react";

/**
 * One tooltip for the whole app. Anything with `data-tip` shows its words when a mouse rests on
 * it or the keyboard reaches it. It only repeats what is said elsewhere, so touch loses nothing.
 */
export function TooltipLayer() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tip = ref.current!;
    let timer: ReturnType<typeof setTimeout> | undefined, on: Element | null = null;
    const hide = () => { clearTimeout(timer); on = null; tip.hidden = true; };
    const show = (target: Element, wait: number) => {
      if (target === on) return;
      hide();
      on = target;
      timer = setTimeout(() => {
        const text = target.getAttribute("data-tip");
        if (!text || !target.isConnected) return;
        tip.textContent = text;
        tip.hidden = false;
        const at = target.getBoundingClientRect(), { offsetWidth: w, offsetHeight: h } = tip;
        tip.style.left = `${Math.max(8, Math.min(at.left + at.width / 2 - w / 2, document.documentElement.clientWidth - w - 8))}px`;
        tip.style.top = `${at.top - h - 6 > 4 ? at.top - h - 6 : at.bottom + 6}px`;
      }, wait);
    };
    const over = (e: PointerEvent) => {
      const target = e.pointerType === "mouse" ? (e.target as Element).closest?.("[data-tip]") : null;
      if (target) show(target, target.tagName === "BUTTON" ? 450 : 80); else hide();
    };
    const focus = (e: FocusEvent) => {
      const target = e.target as Element;
      if (target.matches?.("[data-tip]:focus-visible")) show(target, 450);
    };
    const events: [string, EventListener][] = [["pointerover", over as EventListener], ["focusin", focus as EventListener], ["focusout", hide], ["pointerdown", hide], ["keydown", hide]];
    events.forEach(([name, f]) => document.addEventListener(name, f));
    addEventListener("scroll", hide, { passive: true, capture: true });
    return () => { hide(); events.forEach(([name, f]) => document.removeEventListener(name, f)); removeEventListener("scroll", hide, { capture: true }); };
  }, []);

  return <div ref={ref} hidden aria-hidden className="pointer-events-none fixed z-40 max-w-64 animate-pop rounded-control bg-ink px-2.5 py-1 text-meta font-medium text-canvas" />;
}
