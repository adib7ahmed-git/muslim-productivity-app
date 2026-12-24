"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button, IconButton } from "./button";

/**
 * The browser's own dialog: it keeps focus inside, and closes with Escape and with Android's
 * back gesture. It floats up from the bottom on a phone and opens in the middle elsewhere.
 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  // Before the paint, and closed before it leaves the page, so that focus goes back to where it was.
  useLayoutEffect(() => {
    const dialog = ref.current!, view = window.visualViewport;
    if (!dialog.open) dialog.showModal();
    // iPhones lay the keyboard over the page, so the sheet moves up by its height.
    const lift = () => dialog.style.setProperty("--keyboard", `${view ? Math.max(0, Math.round(innerHeight - view.height - view.offsetTop)) : 0}px`);
    lift();
    view?.addEventListener("resize", lift);
    view?.addEventListener("scroll", lift);
    return () => {
      view?.removeEventListener("resize", lift);
      view?.removeEventListener("scroll", lift);
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}
      // Closed by the browser itself, as when back is pressed twice.
      onClose={(e) => { if (e.target === e.currentTarget && e.currentTarget.isConnected && !e.currentTarget.open) onClose(); }}
      // A press on the dialog itself, outside its content, is a press on the backdrop.
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="glass-sheet mx-auto mb-[calc(var(--keyboard)+0.5rem)] mt-auto max-h-[calc(92dvh-var(--keyboard))] w-[calc(100%-1rem)] max-w-none animate-rise overflow-y-auto overscroll-contain rounded-sheet p-0 text-ink backdrop:animate-[enter_200ms_ease-out] backdrop:bg-black/25 md:my-auto md:max-h-[85dvh] md:w-[30rem] md:animate-pop"
    >
      <div className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4.5 md:px-7 md:pb-7 md:pt-5">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 id={id} className="min-w-0 break-words text-lead font-semibold">{title}</h2>
          <IconButton tone="quiet" aria-label="Close" onClick={onClose} className="-mr-1.5"><X size={19} aria-hidden /></IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** The end of a form in a sheet: the action, and the way out. */
export function SheetActions({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex flex-col-reverse gap-2 *:min-h-11 sm:flex-row sm:justify-end">{children}</div>;
}

type ConfirmProps = {
  title: string; children: ReactNode; action: string; keep: string; onClose: () => void;
  /** Says what went wrong, or an empty string when it worked. */
  onConfirm: () => Promise<string>;
};

/** Before something that cannot be undone. */
export function Confirm({ title, children, action, keep, onClose, onConfirm }: ConfirmProps) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function run() {
    setBusy(true);
    setProblem("");
    const said = await onConfirm();
    setBusy(false);
    setProblem(said);
  }
  return (
    <Sheet title={title} onClose={busy ? () => {} : onClose}>
      <div className="text-muted">{children}</div>
      {problem && <p role="alert" className="mt-4 rounded-control bg-danger-soft px-4 py-3 text-support">{problem}</p>}
      <SheetActions>
        <Button tone="quiet" disabled={busy} onClick={onClose}>{keep}</Button>
        <Button tone="danger" disabled={busy} onClick={run}>{busy ? "One moment…" : action}</Button>
      </SheetActions>
    </Sheet>
  );
}
