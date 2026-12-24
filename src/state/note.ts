"use client";

import { useCallback, useEffect, useState } from "react";
import type { DateKey } from "@/lib/dates";
import { checkNote, type Fact, type Note } from "@/lib/note";
import { useAccount } from "./account";

/** Whether the person asked for notes by Claude, and the last one, with the facts it was written from. */
type Saved = { userId: string; date?: DateKey; note?: Note; facts?: Fact[]; /** Tried today without success, so opening the page again does not try again. */ failed?: DateKey };
const KEY = "niyyah:note";

function read(userId: string): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    return saved?.userId === userId ? saved : null;
  } catch {
    return null;
  }
}
function write(saved: Saved | null) {
  try {
    if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
    else localStorage.removeItem(KEY);
  } catch {}
}
export const forgetNote = () => write(null);

/** One request at a time, even when React mounts a screen twice or the person moves to another one meanwhile. */
let asking: Promise<"done" | "limit" | "failed"> | null = null;
const ask = (userId: string, date: DateKey, facts: Fact[]) => (asking ??= (async () => {
  let note: Note | null = null, limit = false;
  try {
    const response = await fetch("/api/note", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ facts }) });
    limit = response.status === 429;
    if (response.ok) note = checkNote((await response.json()).note, facts);
  } catch {}
  // Unless it was switched off or the person signed out in the meantime.
  if (read(userId)) write(note ? { userId, date, note, facts } : { userId, failed: date });
  return note ? "done" as const : limit ? "limit" as const : "failed" as const;
})().finally(() => { asking = null; }));

/**
 * "off": not available here. "offer": can be switched on. Otherwise it is on, and `written`
 * holds today's note once there is one. The app's own note is always there underneath.
 */
export type NoteStatus = "off" | "offer" | "writing" | "ready" | "failed" | "limit";

export function useClaudeNote(today: DateKey, facts: Fact[] | null, own: boolean) {
  const { user } = useAccount();
  const userId = process.env.AI_NOTES && own ? user?.id ?? null : null;
  const [saved, setSaved] = useState(() => (userId ? read(userId) : null));
  const [problem, setProblem] = useState<"failed" | "limit" | null>(null);
  const keep = useCallback((next: Saved | null) => { write(next); setSaved(next); }, []);

  const fresh = saved?.date === today && saved.note && saved.facts ? { note: saved.note, facts: saved.facts } : null;
  const wanted = Boolean(userId && saved && facts && !fresh && !problem && saved.failed !== today);
  const words = wanted ? JSON.stringify(facts) : null;

  useEffect(() => {
    if (!words || !userId) return;
    let here = true;
    void ask(userId, today, JSON.parse(words) as Fact[]).then((result) => {
      if (!here) return;
      if (result === "done") setSaved(read(userId));
      else setProblem(result);
    });
    return () => { here = false; };
  }, [words, userId, today]);

  const status: NoteStatus = !userId || !facts ? "off" : !saved ? "offer" : fresh ? "ready" : problem ?? (saved.failed === today ? "failed" : "writing");
  return {
    status,
    written: fresh,
    turnOn: () => { if (userId) { setProblem(null); keep({ userId }); } },
    turnOff: () => { setProblem(null); keep(null); },
    retry: () => { if (userId) { setProblem(null); keep({ userId }); } },
  };
}
