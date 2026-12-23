import type { SupabaseClient } from "@supabase/supabase-js";
import type { DateKey } from "@/lib/dates";
import type { AppData } from "@/lib/types";
import { changes, fromRows, TABLES, toRows, type Change, type Row, type Rows, type Table } from "./rows";

/** Supabase returns at most 1,000 rows at a time. */
const PAGE = 1000;
const BATCH = 500;
/** Rows named in one address; more would make it too long. */
const DELETES = 80;

export type Remote = {
  pull: (today: DateKey) => Promise<AppData>;
  push: (before: AppData, after: AppData) => Promise<void>;
};

/** Reads and writes one person's rows. The database itself refuses anyone else's. */
export function createRemote(client: SupabaseClient, userId: string): Remote {
  async function readAll(table: Table): Promise<Row[]> {
    const rows: Row[] = [];
    for (;;) {
      let query = client.from(table).select("*").eq("user_id", userId);
      for (const column of TABLES[table]) query = query.order(column);
      const { data, error } = await query.range(rows.length, rows.length + PAGE - 1);
      if (error) throw error;
      rows.push(...(data as Row[]));
      if (data.length < PAGE) return rows;
    }
  }

  async function write({ table, upsert }: Change) {
    for (let i = 0; i < upsert.length; i += BATCH) {
      const { error } = await client.from(table).upsert(upsert.slice(i, i + BATCH), { onConflict: TABLES[table].join(",") });
      if (error) throw error;
    }
  }

  async function removeRows({ table, remove }: Change) {
    const [last, ...first] = [...TABLES[table]].reverse();
    // Rows that share everything but the last key column go in one request.
    const groups = new Map<string, Row[]>();
    for (const row of remove) {
      const key = first.map((k) => row[k]).join("|");
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    for (const rows of groups.values()) {
      for (let i = 0; i < rows.length; i += DELETES) {
        let query = client.from(table).delete().eq("user_id", userId);
        for (const k of first) query = query.eq(k, rows[0][k]);
        const { error } = await query.in(last, rows.slice(i, i + DELETES).map((r) => r[last]));
        if (error) throw error;
      }
    }
  }

  return {
    async pull(today) {
      const names = Object.keys(TABLES) as Table[];
      const all = await Promise.all(names.map(readAll));
      return fromRows(Object.fromEntries(names.map((name, i) => [name, all[i]])) as Rows, today);
    },
    async push(before, after) {
      const list = changes(toRows(userId, before), toRows(userId, after));
      for (const change of list) await write(change);
      // Children first, the reverse of writing.
      for (const change of list.reverse()) await removeRows(change);
    },
  };
}
