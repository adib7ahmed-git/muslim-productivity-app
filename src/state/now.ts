"use client";

import { useSyncExternalStore } from "react";

/** One clock for the whole screen. It moves on the minute, and catches up when the app is opened again. */
const MINUTE = 60_000;
const minute = () => Math.floor(Date.now() / MINUTE) * MINUTE;

function subscribe(changed: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const wait = () => { timer = setTimeout(() => { changed(); wait(); }, MINUTE - (Date.now() % MINUTE) + 20); };
  wait();
  document.addEventListener("visibilitychange", changed);
  return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", changed); };
}

/** The start of the current minute. */
export const useNow = () => new Date(useSyncExternalStore(subscribe, minute, minute));
