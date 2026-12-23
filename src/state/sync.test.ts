import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppData } from "@/lib/types";
import { quranTargetOn } from "@/lib/tracking";
import { isRefused, type Remote } from "./remote";
import { changes, combine, fromRows, hijriYear, rowId, toRows } from "./rows";
import { sampleData } from "./sample-data";
import { emptyData } from "./storage";
import { Sync, type SyncStatus } from "./sync";

const today = "2027-02-19";
const user = "00000000-0000-4000-8000-00000000000a";
const rows = (d: AppData) => toRows(user, d);
const day = (d: AppData, change: object): AppData => ({ ...d, logs: { ...d.logs, [today]: { ...(d.logs[today] ?? { prayers: {}, pages: 0 }), ...change } } });

describe("rows", () => {
  it("brings everything back from the database unchanged", () => {
    const sent = sampleData(today, true);
    sent.logs["2027-02-25"] = { prayers: {}, pages: 0, fastIntended: true, taraweeh: false, exempt: true };
    const back = fromRows(rows(sent), today);
    expect(changes(rows(sent), rows(back))).toEqual([]);
    expect(back).toMatchObject({ name: sent.name, onboarded: true, startedOn: sent.startedOn, quranTarget: 20, ramadan: sent.ramadan });
    expect(back.habits.map((h) => h.title)).toEqual(sent.habits.map((h) => h.title));
    expect(back.logs["2027-02-25"]).toMatchObject({ fastIntended: true, taraweeh: false, exempt: true });
    expect(back.logs[today]).toMatchObject({ intention: sent.logs[today].intention, dhikr: { bihamdihi: 40 }, habits: { duha: true } });
  });
  it("sends only what changed", () => {
    const before = sampleData(today, true);
    const list = changes(rows(before), rows(day(before, { prayers: { Fajr: true, Asr: true } })));
    expect(list).toEqual([{ table: "prayer_logs", upsert: [{ user_id: user, date: today, prayer: "asr" }], remove: [{ user_id: user, date: today, prayer: "dhuhr" }] }]);
  });
  it("keeps odd entries inside the database's limits", () => {
    const d = emptyData(today);
    const goal = { id: "g", title: "  ", date: today, priority: "low" as const, deadline: "", done: false };
    const out = rows({ ...day(d, { pages: 9999, intention: "x".repeat(900) }), goals: [goal] });
    expect(out.goals[0]).toMatchObject({ title: "Untitled", deadline: null });
    expect(out.days[0].quran_pages).toBe(604);
    expect(out.days[0].intention).toHaveLength(500);
  });
  it("gives a practice the same valid id everywhere, and a different one per person", () => {
    expect(rowId(user, "witr")).toBe(rowId(user, "witr"));
    expect(rowId(user, "witr")).not.toBe(rowId(user.replace("a", "b"), "witr"));
    expect(rowId(user, "witr")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/);
  });
  it("knows the Hijri year", () => expect(hijriYear("2027-02-08")).toBe(1448));
  it("keeps the account's entry when both have one", () => {
    const account = day(emptyData(today), { pages: 5 });
    const browser = { ...day(emptyData(today), { pages: 1 }), startedOn: "2027-01-01" };
    browser.logs["2027-01-02"] = { prayers: {}, pages: 3 };
    const joined = combine(account, browser);
    expect([joined.logs[today].pages, joined.logs["2027-01-02"].pages, joined.startedOn]).toEqual([5, 3, "2027-01-01"]);
  });
  it("joins one day from both without losing anything", () => {
    const account = day(emptyData(today), { intention: "Mine", prayers: { Fajr: true, Asr: false }, dhikr: { a: 5 } });
    const browser = day(emptyData(today), { intention: "Other", prayers: { Asr: true, Isha: true }, pages: 9, dhikr: { a: 3, b: 7 }, fast: "kept" });
    expect(combine(account, browser).logs[today]).toMatchObject({ intention: "Mine", prayers: { Fajr: true, Asr: true, Isha: true }, pages: 9, dhikr: { a: 5, b: 7 }, fast: "kept" });
  });
  it("sends only the fields of a day that changed, and never deletes a day", () => {
    const empty = emptyData(today), one = day(empty, { pages: 3 });
    expect(changes(rows(empty), rows(one))).toEqual([{ table: "days", upsert: [{ user_id: user, date: today, quran_pages: 3 }], remove: [] }]);
    expect(changes(rows(one), rows(empty))).toEqual([{ table: "days", upsert: [{ user_id: user, date: today, quran_pages: 0 }], remove: [] }]);
  });
  it("replaces a Ramadan year entered by mistake", () => {
    const at = (start: string) => rows({ ...emptyData(today), ramadan: { start, length: 30 } });
    expect(changes(at("2028-01-29"), at("2027-02-09"))[0]).toMatchObject({ upsert: [{ hijri_year: 1448 }], remove: [{ hijri_year: 1449 }] });
  });
  it("keeps goals in the order they were written", () => {
    const goal = (id: string) => ({ id, title: id, date: today, priority: "medium" as const, done: false });
    const back = fromRows(rows({ ...emptyData(today), goals: ["one", "two", "three"].map(goal) }), today);
    expect(back.goals.map((g) => g.title)).toEqual(["one", "two", "three"]);
  });
  it("removes characters the database cannot hold", () => {
    expect(rows({ ...emptyData(today), name: "A\0b\ud83d" }).profiles[0].display_name).toBe("Ab\ufffd");
  });
  it("uses the target a day had", () => {
    const d = { ...day(emptyData(today), { quranTarget: 4 }), quranTarget: 20 };
    expect([quranTargetOn(d, today), quranTargetOn(d, "2027-02-20")]).toEqual([4, 20]);
  });
});

describe("Sync", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  function setup(account: AppData, mine = account, synced: AppData | null = account) {
    const server = { data: account, down: false, pushes: 0, pulls: 0, error: null as object | null };
    const seen: { status: SyncStatus; data: AppData } = { status: "saved", data: mine };
    const remote: Remote = {
      async pull() { if (server.down) throw new Error("offline"); server.pulls++; return server.data; },
      async push(_, after) { if (server.down) throw new Error("offline"); if (server.error) throw server.error; server.pushes++; server.data = after; },
      async erase() { if (server.down) throw new Error("offline"); server.data = emptyData(today); },
    };
    const sync = new Sync(remote, { receive: (d) => { seen.data = d; }, remember: () => {}, status: (s) => { seen.status = s; } }, mine, synced);
    return { server, seen, sync };
  }
  const start = { ...emptyData(today), onboarded: true };

  it("sends several quick changes once", async () => {
    const { server, sync } = setup(start);
    sync.change(day(start, { pages: 1 }));
    sync.change(day(start, { pages: 2 }));
    await vi.advanceTimersByTimeAsync(1000);
    expect([server.pushes, server.data.logs[today].pages]).toEqual([1, 2]);
  });
  it("keeps changes while offline and sends them later", async () => {
    const { server, seen, sync } = setup(start);
    server.down = true;
    sync.change(day(start, { pages: 3 }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(seen.status).toBe("waiting");
    expect(await sync.erase()).toBe(false);
    server.down = false;
    await vi.advanceTimersByTimeAsync(20_000);
    expect([seen.status, server.data.logs[today].pages]).toEqual(["saved", 3]);
  });
  it("sends changes left from last time before fetching", async () => {
    const { server, seen, sync } = setup(start, day(start, { pages: 7 }), start);
    await sync.refresh();
    expect([server.data.logs[today].pages, seen.data.logs[today].pages]).toEqual([7, 7]);
  });
  it("fetches again when something changed during a fetch", async () => {
    const { server, seen, sync } = setup(day(start, { pages: 5 }), start, start);
    const fetching = sync.refresh();
    sync.change({ ...start, name: "Maryam" });
    await fetching;
    expect(seen.data).toBe(start);
    server.data = { ...server.data, quranTarget: 9 };
    await vi.advanceTimersByTimeAsync(1000);
    expect([server.pushes, seen.status]).toEqual([1, "saved"]);
    expect(seen.data.name).toBe("Maryam");
  });
  it("says so when the account turns a change down, instead of blaming the connection", async () => {
    const { server, seen, sync } = setup(start);
    server.error = { code: "23514" };
    sync.change(day(start, { pages: 1 }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(seen.status).toBe("refused");
    expect([isRefused({ code: "42501" }), isRefused(new TypeError("Failed to fetch"))]).toEqual([false, false]);
  });
  it("takes over an account that was erased elsewhere", async () => {
    const { server, seen, sync } = setup(start);
    server.error = { code: "23503" };
    server.data = emptyData(today);
    sync.change(day(start, { pages: 1 }));
    await vi.advanceTimersByTimeAsync(3000);
    expect([seen.status, seen.data.onboarded]).toEqual(["saved", false]);
  });
  it("does not fetch again straight after a fetch", async () => {
    const { server, sync } = setup(start);
    await sync.refresh();
    await sync.refresh(15_000);
    expect(server.pulls).toBe(1);
    await vi.advanceTimersByTimeAsync(16_000);
    await sync.refresh(15_000);
    expect(server.pulls).toBe(2);
  });
  it("fetches first on a new device, and keeps trying", async () => {
    const { server, seen, sync } = setup(day(start, { pages: 5 }), emptyData(today), null);
    server.down = true;
    sync.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(seen.status).toBe("waiting");
    server.down = false;
    await vi.advanceTimersByTimeAsync(20_000);
    expect([seen.status, seen.data.logs[today].pages, server.pushes]).toEqual(["saved", 5, 0]);
  });
});
