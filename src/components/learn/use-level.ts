import { useSyncExternalStore } from "react";
import { LEVELS, type Level } from "@/lib/learn/types";

const listeners = new Set<() => void>();
/** The last choice, so that the next article opens in the same depth. */
let chosen: Level | undefined;

function current(): Level {
  const asked = new URLSearchParams(location.search).get("level") as Level | null;
  return asked && LEVELS.includes(asked) ? asked : chosen ?? "simple";
}
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

function choose(level: Level) {
  chosen = level;
  try {
    // In the address, so that a link opens what was being read.
    const url = new URL(location.href);
    url.searchParams.set("level", level);
    history.replaceState(history.state, "", url);
  } catch {
    // Not allowed inside some frames. The choice still holds.
  }
  listeners.forEach((tell) => tell());
}

/** The depth of the next article that opens, as when going on with one. */
export const prefer = (level: Level) => { chosen = level; };

export const useLevel = () => [useSyncExternalStore(subscribe, current, () => "simple" as Level), choose] as const;
