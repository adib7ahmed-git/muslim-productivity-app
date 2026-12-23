import { useSyncExternalStore } from "react";

// claude.ai reserves "settings" in an artifact's address, so that screen is "preferences" here.
const NAMES: Record<string, string> = { "/": "today", "/settings": "preferences" };
export const toHash = (path: string) => `#${NAMES[path] ?? path.slice(1)}`;
const toPath = (hash: string) => Object.keys(NAMES).find((p) => `#${NAMES[p]}` === hash) ?? (hash.length > 1 ? `/${hash.slice(1)}` : "/");

const subscribe = (cb: () => void) => {
  const go = () => { scrollTo(0, 0); cb(); };
  addEventListener("hashchange", go);
  return () => removeEventListener("hashchange", go);
};
export const usePathname = () => useSyncExternalStore(subscribe, () => toPath(location.hash));
const router = { replace: (path: string) => { location.hash = toHash(path); } };
export const useRouter = () => router;
