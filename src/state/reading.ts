"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ahead, merge, readMarks, type Mark, type Marks } from "@/lib/learn/reading";
import { createClient } from "@/lib/supabase/client";
import { waitingToRenew } from "./account";

/**
 * Saved articles and how far each was read. Kept on this device, and in the account when there is
 * one. Learn opens without a person's other entries, so this does not go through app-state.tsx.
 */
const keyFor = (userId: string | null) => (userId ? `niyyah:reading:${userId}` : "niyyah:reading");
const NONE: Marks = {};
/** Reading on sends one change, not one for every section. */
const PAUSE = 1500;

let owner: string | null = null, marks: Marks = NONE, theirs: Marks = NONE, started = false;
/** False when the account cannot keep this yet. The device still does. */
let sync = true;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const stored = (userId: string | null): Marks => {
  try { return readMarks(JSON.parse(localStorage.getItem(keyFor(userId)) ?? "null")); } catch { return NONE; }
};
const store = (userId: string | null, value: Marks | null) => {
  try {
    if (value) localStorage.setItem(keyFor(userId), JSON.stringify(value));
    else localStorage.removeItem(keyFor(userId));
  } catch {}
};
const show = (next: Marks) => { marks = next; listeners.forEach((tell) => tell()); };

/** The table is not there. See supabase/migrations/20261226000000_learn_people.sql. */
const isMissing = (error: { code?: string } | null) => error?.code === "PGRST205" || error?.code === "42P01";

async function send() {
  clearTimeout(timer);
  const client = createClient(), userId = owner, sending = ahead(marks, theirs);
  if (!client || !userId || !sync || !sending.length) return;
  const { error } = await client.from("learn_reading").upsert(sending.map(([topic, mark]) => ({ user_id: userId, topic, ...mark })), { onConflict: "user_id,topic" });
  if (isMissing(error)) sync = false;
  if (!error && owner === userId) theirs = merge(theirs, Object.fromEntries(sending));
}

async function fetchTheirs(userId: string) {
  const { data, error } = await createClient()!.from("learn_reading").select("topic, saved, level, part, finished, at").eq("user_id", userId);
  if (isMissing(error)) sync = false;
  if (error || owner !== userId) return;
  theirs = readMarks(Object.fromEntries(data.map(({ topic, ...mark }) => [topic, mark])));
  show(merge(marks, theirs));
  store(userId, marks);
  await send();
}

function become(userId: string | null) {
  if (userId === owner && started) return;
  started = true;
  owner = userId;
  theirs = NONE;
  sync = true;
  const mine = stored(userId);
  if (!userId) return show(mine);
  // What was read before signing in goes along.
  show(merge(mine, stored(null)));
  store(userId, marks);
  store(null, null);
  // Not inside Supabase's own callback, which waits for this one to end.
  setTimeout(() => void fetchTheirs(userId));
}

function start() {
  if (started) return;
  const client = createClient();
  become(client ? waitingToRenew()?.id ?? null : null);
  client?.auth.onAuthStateChange((event, session) => {
    if (session) become(session.user.id);
    else if (event !== "INITIAL_SESSION" || !waitingToRenew()) become(null);
  });
  addEventListener("storage", (e) => { if (e.key === keyFor(owner) || e.key === null) show(stored(owner)); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") void send(); });
}

export function mark(slug: string, change: Partial<Omit<Mark, "at">>) {
  const before: Mark = marks[slug] ?? { saved: false, level: "simple", part: null, finished: false, at: "" };
  show({ ...marks, [slug]: { ...before, ...change, at: new Date().toISOString() } });
  store(owner, marks);
  clearTimeout(timer);
  timer = setTimeout(() => void send(), PAUSE);
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
/** `used` is false where there is nothing to read yet, so nothing is asked of the account. */
export function useReading(used = true): Marks {
  useEffect(() => { if (used) start(); }, [used]);
  return useSyncExternalStore(subscribe, () => marks, () => NONE);
}

/** Forgets it on this device, when signing out or erasing everything. */
export function forgetReading(userId: string | null) {
  clearTimeout(timer);
  store(null, null);
  if (userId) store(userId, null);
  theirs = NONE;
  show(NONE);
}
/** Deletes it from the account. False when that could not be reached. */
export async function eraseReading(client: NonNullable<ReturnType<typeof createClient>>, userId: string) {
  clearTimeout(timer);
  const { error } = await client.from("learn_reading").delete().eq("user_id", userId);
  return !error || isMissing(error);
}
