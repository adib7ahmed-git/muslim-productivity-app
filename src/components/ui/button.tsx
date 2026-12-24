import type { ComponentProps } from "react";
import { cx } from "./cx";

export type Tone = "solid" | "quiet" | "plain" | "danger" | "panel" | "panel-quiet";

const TONES: Record<Tone, string> = {
  solid: "bg-accent text-on-accent shadow-gleam hover:bg-accent-hover",
  quiet: "bg-fill text-ink shadow-gleam-quiet hover:bg-fill-strong",
  plain: "text-accent hover:bg-fill",
  danger: "bg-danger text-on-danger shadow-gleam hover:opacity-90",
  panel: "bg-on-panel text-panel shadow-gleam hover:opacity-90",
  "panel-quiet": "bg-panel-fill text-on-panel shadow-gleam hover:bg-panel-line",
};

/** How every button looks, for a link that has to look like one. `large` is for the one action that ends a form. */
export const buttonClass = (tone: Tone = "solid", large = false) => cx(
  "inline-flex max-w-full items-center justify-center gap-2 rounded-full px-4.5 font-medium",
  "transition-[background-color,opacity,transform] duration-200 ease-settle active:scale-[0.96] disabled:pointer-events-none disabled:opacity-40",
  large ? "min-h-12 text-body" : "min-h-control text-support",
  TONES[tone],
);

export function Button({ tone, large, className, ...props }: ComponentProps<"button"> & { tone?: Tone; large?: boolean }) {
  return <button type="button" className={cx(buttonClass(tone, large), className)} {...props} />;
}

/** A button that is only an icon. Its label also shows as a tooltip. */
export function IconButton({ tone, className, "aria-label": label, ...props }: ComponentProps<"button"> & { "aria-label": string; tone?: "solid" | "quiet" | "panel" | "panel-solid" }) {
  return (
    <button
      type="button" aria-label={label} data-tip={label}
      className={cx(
        "grid size-control shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-200 ease-settle active:scale-90 disabled:pointer-events-none disabled:opacity-35",
        tone === "solid" ? "bg-accent text-on-accent shadow-gleam hover:bg-accent-hover" : tone === "quiet" ? "bg-fill text-ink shadow-gleam-quiet hover:bg-fill-strong" : tone === "panel-solid" ? "bg-on-panel text-panel shadow-gleam hover:opacity-90" : tone === "panel" ? "text-panel-muted hover:bg-panel-fill hover:text-on-panel" : "text-muted hover:bg-fill hover:text-ink",
        className,
      )}
      {...props}
    />
  );
}

/** Words inside a line of text that act or lead somewhere, with room for a thumb. */
export const textAction = "-my-3 inline-flex min-h-11 items-center rounded-cell font-medium text-accent underline-offset-4 hover:underline";
