"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { toKey } from "@/lib/dates";
import type { Circle, Desk, Home, News, Post } from "@/lib/circles/types";
import { createClient } from "@/lib/supabase/client";
import { useAccount } from "./account";

/**
 * What the Circles show. It is asked for when a page opens, on coming back to the app, after every
 * change, and once a minute while someone looks. It is kept in memory only: other people's words
 * are not stored on a device.
 */
export type Loaded<T> = { data?: T; problem?: string };
type Entry = Loaded<unknown> & { fetch: () => Promise<Loaded<unknown>>; watching: number; asked: number; at: number };
const EVERY = 60_000;
const NOTHING: Loaded<never> = {};

const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
const today = () => toKey(new Date());

async function call<T>(name: string, args: object = {}): Promise<Loaded<T>> {
  const client = createClient();
  if (!client) return { problem: "missing" };
  const { data, error } = await client.rpc(name, args);
  if (!error) return { data: data as T };
  // The database has not been given the Circles yet, or could not be reached at all.
  if (error.code === "PGRST202" || error.code === "42883") return { problem: "missing" };
  return { problem: error.code ? error.message : "offline" };
}

async function ask(key: string) {
  const entry = entries.get(key);
  if (!entry) return;
  const turn = ++entry.asked;
  entry.at = Date.now();
  const found = await entry.fetch();
  // Forgotten meanwhile, or asked again since: the newer answer holds.
  if (entries.get(key) !== entry || entry.asked !== turn) return;
  // A lost connection keeps what was there. A Circle that was left does not.
  entries.set(key, Object.assign(entry, found.problem === "offline" ? { problem: "offline" } : { data: found.data, problem: found.problem }));
  shown.delete(key);
  tell();
}
/** What components see: a new object only when something changed. */
const shown = new Map<string, Loaded<unknown>>();
function look(key: string | null): Loaded<unknown> {
  const entry = key ? entries.get(key) : undefined;
  if (!key || !entry) return NOTHING;
  if (!shown.has(key)) shown.set(key, { data: entry.data, problem: entry.problem });
  return shown.get(key)!;
}

const watched = () => [...entries].filter(([, e]) => e.watching > 0).map(([key]) => key);
export const refreshCircles = () => Promise.all(watched().map(ask)).then(() => {});

let ticking = false;
function tick() {
  if (ticking) return;
  ticking = true;
  // Turning to another tab and back asks nothing. Outside the Circles only the dot on their tab
  // depends on this, which can wait longer.
  const again = () => {
    if (document.visibilityState !== "visible") return;
    const keys = watched(), wait = keys.every((key) => key.endsWith(" home")) ? 5 * EVERY : EVERY;
    for (const key of keys) if (Math.abs(Date.now() - entries.get(key)!.at) >= wait - 1000) void ask(key);
  };
  document.addEventListener("visibilitychange", again);
  addEventListener("online", () => void refreshCircles());
  setInterval(again, EVERY);
}

const subscribe = (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); };

function useAsked<T>(name: string | null, fetch: () => Promise<Loaded<T>>): Loaded<T> {
  const { user } = useAccount();
  const key = user && name ? `${user.id} ${name}` : null;
  useEffect(() => {
    if (!key) return;
    const entry: Entry = entries.get(key) ?? { fetch, watching: 0, asked: 0, at: 0 };
    entry.watching++;
    entries.set(key, entry);
    tick();
    void ask(key);
    return () => { entry.watching--; };
    // The name says everything that the request depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return useSyncExternalStore(subscribe, useCallback(() => look(key), [key]), () => NOTHING) as Loaded<T>;
}

export const useCircles = (on = true) => useAsked(on ? "home" : null, () => call<Home>("circles_home", { p_today: today() }));
export const useCircle = (id: string) => useAsked(`circle ${id}`, () => call<Circle>("circle_view", { p_circle: id, p_today: today() }));
export const useDesk = (id: string, on = true) => useAsked(on ? `desk ${id}` : null, () => call<Desk>("circle_desk", { p_circle: id }));
export const useNews = () => useAsked("news", () => call<News[]>("circle_news"));
export const useBlocked = () => useAsked("blocked", () => call<{ id: string; name: string }[]>("my_blocked_people"));
export const useFound = (search: string, purpose: string) =>
  useAsked(`find ${purpose} ${search}`, () => call<(Home["circles"][number] & { asked: boolean })[]>("find_circles", { p_search: search, p_purpose: purpose || null }));

export const PAGE = 20;
export type Feed = { posts: Post[]; more: boolean };
/** The first pages of what the Circle shared, newest first. `kinds` and `challenge` leave the rest out. */
export const useFeed = (id: string, pages = 1, { kinds, challenge }: { kinds?: string[]; challenge?: string } = {}) =>
  useAsked<Feed>(`feed ${id} ${pages} ${kinds?.join() ?? ""} ${challenge ?? ""}`, async () => {
    const posts: Post[] = [];
    for (let i = 0; i < pages; i++) {
      const { data, problem } = await call<Post[]>("circle_feed", { p_circle: id, p_before: posts.at(-1)?.at ?? null, p_kinds: kinds ?? null, p_challenge: challenge ?? null });
      if (!data) return { problem };
      posts.push(...data);
      if (data.length < PAGE) return { data: { posts, more: false } };
    }
    return { data: { posts, more: true } };
  });

/** Changes something, then brings everything on screen up to date. */
export async function act<T = null>(name: string, args: object = {}): Promise<Loaded<T>> {
  const said = await call<T>(name, args);
  if (!said.problem) await refreshCircles();
  return said;
}
/** The same, for a day. The database checks that it is about today everywhere. */
export const actToday = <T = null>(name: string, args: object) => act<T>(name, { ...args, p_today: today() });
/** Asks without changing anything. */
export const lookUp = call;

export function forgetCircles() {
  entries.clear();
  shown.clear();
  forgetInvitation();
  tell();
}
/** Leaves every Circle and deletes what was written there. False when that could not be reached. */
export async function eraseCircles() {
  const { problem } = await call("erase_my_circles");
  return !problem || problem === "missing";
}

/** An invitation that was opened before signing in, kept so that it is still there after. */
const CODE = "niyyah:invitation";
export const keptInvitation = () => { try { return localStorage.getItem(CODE); } catch { return null; } };
export const keepInvitation = (code: string) => { try { localStorage.setItem(CODE, code); } catch {} tell(); };
export const forgetInvitation = () => { try { localStorage.removeItem(CODE); } catch {} tell(); };
export const useKeptInvitation = () => useSyncExternalStore(subscribe, keptInvitation, () => null);
