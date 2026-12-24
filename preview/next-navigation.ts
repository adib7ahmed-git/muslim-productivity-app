import { useSyncExternalStore } from "react";

// claude.ai reserves "settings" in an artifact's address, so that screen is "preferences" here.
// It also allows only letters, numbers and hyphens, so a page inside another has two hyphens.
const NAMES: Record<string, string> = { "/": "today", "/settings": "preferences" };
export const toHash = (address: string) => {
  const path = address.split(/[?#]/)[0];
  return `#${NAMES[path] ?? path.slice(1).replace("/", "--")}`;
};
const toPath = (hash: string) => Object.keys(NAMES).find((p) => `#${NAMES[p]}` === hash) ?? (hash.length > 1 ? `/${hash.slice(1).replace("--", "/")}` : "/");

const subscribe = (cb: () => void) => {
  const go = () => { scrollTo(0, 0); cb(); };
  addEventListener("hashchange", go);
  return () => removeEventListener("hashchange", go);
};
export const usePathname = () => useSyncExternalStore(subscribe, () => toPath(location.hash));
const go = (path: string) => { location.hash = toHash(path); };
const router = { replace: go, push: go };
export const useRouter = () => router;
