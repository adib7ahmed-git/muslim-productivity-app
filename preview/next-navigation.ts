import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  addEventListener("hashchange", cb);
  return () => removeEventListener("hashchange", cb);
};
export const usePathname = () => useSyncExternalStore(subscribe, () => (location.hash === "#ramadan" ? "/ramadan" : "/"));
