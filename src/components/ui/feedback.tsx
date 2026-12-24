import type { ReactNode } from "react";
import { CircleAlert, CloudOff, Info, type LucideIcon } from "lucide-react";
import { cx } from "./cx";

/** What a section says before there is anything in it. */
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-3 px-4 py-5 text-muted sm:px-5">
      <p className="max-w-[52ch] text-pretty">{children}</p>
      {action}
    </div>
  );
}

const TONES: Record<string, [string, LucideIcon]> = {
  quiet: ["bg-accent-soft [&>svg]:text-accent", Info],
  info: ["bg-info-soft [&>svg]:text-info", Info],
  warning: ["bg-warning-soft [&>svg]:text-warning", CloudOff],
  danger: ["bg-danger-soft [&>svg]:text-danger", CircleAlert],
};

/** Something to know about, where it matters. `role` is alert only when it cannot wait. */
export function Notice({ tone = "info", role = "status", children, action, className }: { tone?: "quiet" | "info" | "warning" | "danger"; role?: "status" | "alert"; children: ReactNode; action?: ReactNode; className?: string }) {
  const [style, Icon] = TONES[tone];
  return (
    <div role={role} className={cx("flex items-start gap-3 rounded-control px-4 py-3 text-support text-ink", style, className)}>
      <Icon size={18} aria-hidden className="mt-px shrink-0" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">{children}</div>
        {action}
      </div>
    </div>
  );
}

/** The shape of something that is on its way. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cx("block animate-breathe rounded-control bg-fill", className)} />;
}

export function SourceLink({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="underline decoration-field/60 underline-offset-4 transition-colors hover:decoration-current">
      {label}
    </a>
  );
}

/** A whole screen that has one thing to say. */
export function Message({ title, children, action, mark, role }: { title: string; children: ReactNode; action: ReactNode; mark?: ReactNode; role?: "alert" }) {
  return (
    <div role={role} className="grid min-h-[60dvh] place-content-center justify-items-center gap-2 px-6 text-center">
      {mark && <div className="mb-4">{mark}</div>}
      <h1 className="text-title">{title}</h1>
      <p className="max-w-[38ch] text-muted">{children}</p>
      <div className="mt-4">{action}</div>
    </div>
  );
}
