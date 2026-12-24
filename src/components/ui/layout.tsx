import type { ComponentProps, ReactNode } from "react";
import { cx } from "./cx";

/** The name of a screen, one line about it, and what controls the whole screen. */
export function PageHeader({ title, children, aside }: { title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
      <div className="min-w-0 max-w-full">
        <h1 className="break-words text-title">{title}</h1>
        {children && <div className="mt-1 text-body text-muted">{children}</div>}
      </div>
      {aside}
    </header>
  );
}

/** A named part of a screen. */
export function Section({ id, title, aside, children, className }: { id: string; title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={`${id}-title`} className={cx("min-w-0", className)}>
      <div className="mb-3 flex min-h-6 items-baseline justify-between gap-4">
        <h2 id={`${id}-title`} className="min-w-0 break-words text-heading">{title}</h2>
        {aside && <div className="shrink-0 text-support text-muted">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

/** The one container in the app. Holds lines that belong together, or one thing to work with. */
export function Group({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("rounded-group border border-line bg-surface", className)} {...props} />;
}
/** Side padding inside a group, shared by everything that sits in one. */
export const inset = "px-4 sm:px-5";

/** A line in a group: words on the left, a value or a control on the right. */
export function Row({ label, hint, children, tight }: { label: ReactNode; hint?: ReactNode; children?: ReactNode; /** Stays on one line, for a control that is always small. */ tight?: boolean }) {
  return (
    <div className={cx("flex min-h-row items-center justify-between gap-x-6 gap-y-2 py-3", !tight && "flex-wrap", inset)}>
      <div className="min-w-0 flex-1 basis-44">
        <div className="break-words">{label}</div>
        {hint && <div className="mt-0.5 text-support text-muted">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

/** The forest surface. One on a screen at most, for what matters most there. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cx("on-panel rounded-group bg-panel text-on-panel", className)} {...props} />;
}

/** A wide column to work in and a narrow one beside it, where there is room for both. */
export function Columns({ main, side, className }: { main: ReactNode; side: ReactNode; className?: string }) {
  return (
    <div className={cx("grid grid-cols-1 items-start gap-section @4xl:grid-cols-[minmax(0,1fr)_21rem]", className)}>
      <div className="grid min-w-0 grid-cols-1 gap-section">{main}</div>
      <div className="grid min-w-0 grid-cols-1 gap-section">{side}</div>
    </div>
  );
}

/** A few key numbers in a line. */
export function Figures({ items, className }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cx("grid grid-cols-2 gap-x-6 gap-y-6 @2xl:auto-cols-fr @2xl:grid-flow-col @2xl:grid-cols-none", className)}>
      {items.map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse justify-end gap-1">
          <dt className="text-support text-muted">{label}</dt>
          <dd className="text-title">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
