import { useId, type ReactNode } from "react";
import { cx } from "@/components/ui";
import type { CoverName } from "@/lib/circles/types";

const COLOURS: Record<CoverName, string> = {
  forest: "bg-cover-forest", olive: "bg-cover-olive", night: "bg-cover-night", clay: "bg-cover-clay", plum: "bg-cover-plum", stone: "bg-cover-stone",
};

/** Two squares, one turned, which is the eight-pointed star. Drawn very quietly, as light on the colour. */
function Pattern({ size }: { size: number }) {
  const id = useId();
  return (
    <svg aria-hidden className="absolute inset-0 size-full text-on-panel opacity-[0.11]">
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <g transform={`scale(${size / 48})`} fill="none" stroke="currentColor" strokeWidth="1.1">
            <rect x="12" y="12" width="24" height="24" />
            <rect x="12" y="12" width="24" height="24" transform="rotate(45 24 24)" />
            <path d="M24 0v7M24 41v7M0 24h7M41 24h7" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** The one strong surface on a Circle's page. */
export function Cover({ cover, children, className }: { cover: CoverName; children: ReactNode; className?: string }) {
  return (
    <div className={cx("on-panel relative overflow-hidden rounded-group text-on-panel", COLOURS[cover], className)}>
      <Pattern size={56} />
      <div className="relative">{children}</div>
    </div>
  );
}

/** The same, small, beside a name in a list. */
export function CoverTile({ cover, className = "size-12" }: { cover: CoverName; className?: string }) {
  return <span aria-hidden className={cx("relative block shrink-0 overflow-hidden rounded-control", COLOURS[cover], className)}><Pattern size={24} /></span>;
}

/** The first letter of a name. NIYYAH keeps no photographs of anyone. */
export function Avatar({ name, onCover, className = "size-9 text-support" }: { name: string; onCover?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-full font-medium", onCover ? "bg-on-panel text-panel" : "bg-accent-soft text-accent dark:text-ink", className)}>
      {[...name.trim()][0]?.toUpperCase() ?? "?"}
    </span>
  );
}

/** A few people, and how many more there are. The names are said elsewhere. */
export function Avatars({ names, count, onCover }: { names: string[]; count: number; onCover?: boolean }) {
  const few = names.slice(0, count > 5 ? 4 : 5), ring = onCover ? "ring-2 ring-black/20" : "ring-2 ring-surface";
  return (
    <span aria-hidden className="flex">
      {few.map((name, i) => <Avatar key={i} name={name} onCover={onCover} className={cx("size-8 text-meta", ring, i > 0 && "-ml-2")} />)}
      {count > few.length && <span className={cx("-ml-2 grid size-8 place-items-center rounded-full text-meta font-medium", ring, onCover ? "bg-on-panel text-panel" : "bg-fill text-ink")}>+{count - few.length}</span>}
    </span>
  );
}
