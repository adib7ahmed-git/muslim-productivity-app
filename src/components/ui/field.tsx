import type { ComponentProps, ReactNode } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { Button } from "./button";
import { cx } from "./cx";
import { inset } from "./layout";

const field = "min-h-control w-full min-w-0 rounded-control border border-field bg-surface px-3 text-body text-ink transition-colors hover:border-ink aria-[invalid=true]:border-danger";

/** `large` is for forms that fill a page, such as signing in. */
export function Input({ large, className, ...props }: ComponentProps<"input"> & { large?: boolean }) {
  return <input className={cx(field, large && "min-h-12", className)} {...props} />;
}

/** A few lines of writing. */
export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea rows={3} className={cx(field, "block resize-none py-2.5", className)} {...props} />;
}

/** The device's own list, which is what people know on a phone, in the app's clothes. */
export function Select({ large, bare, className, ...props }: ComponentProps<"select"> & { large?: boolean; /** Without a box, where the line it sits on is enough. */ bare?: boolean }) {
  return (
    <span className={cx("relative inline-grid items-center", !bare && "w-full", className)}>
      <select
        className={bare
          ? "min-h-11 appearance-none rounded-cell bg-transparent pl-2 pr-6 text-right text-body font-medium text-ink *:bg-raised *:text-ink"
          : cx(field, "appearance-none truncate pr-9 *:bg-raised *:text-ink", large && "min-h-12")}
        {...props}
      />
      <ChevronDown size={16} aria-hidden className={cx("pointer-events-none absolute text-muted", bare ? "right-0.5" : "right-3")} />
    </span>
  );
}

/** A name above a control. */
export function Field({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return <label className={cx("grid content-start gap-1.5 text-support text-muted", className)}>{label}{children}</label>;
}

type AddProps = {
  id: string; placeholder: string; label?: string; maxLength: number; value: string;
  onChange: (value: string) => void; onSubmit: () => void; disabled?: boolean;
  /** Further choices, shown once something is typed. */
  children?: ReactNode;
};

/** The last line of a list, where the next thing is written. */
export function AddRow({ id, placeholder, label = placeholder, maxLength, value, onChange, onSubmit, disabled, children }: AddProps) {
  const ready = Boolean(value.trim()) && !disabled;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ready) onSubmit(); }}>
      <div className="relative flex min-h-row items-center rounded-group focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-accent">
        <Plus size={18} aria-hidden className="pointer-events-none absolute left-[1.1875rem] text-muted sm:left-[1.4375rem]" />
        <input
          id={id} aria-label={label} placeholder={placeholder} maxLength={maxLength} value={value} onChange={(e) => onChange(e.target.value)} enterKeyHint="done" autoComplete="off"
          className="min-h-row min-w-0 flex-1 bg-transparent pl-[3.25rem] pr-3 text-body outline-none sm:pl-14"
        />
        <Button type="submit" disabled={!ready} className="mr-2.5 disabled:opacity-0!">Add</Button>
      </div>
      {value && children && <div className={cx("animate-enter pb-4 pt-1", inset)}>{children}</div>}
    </form>
  );
}
