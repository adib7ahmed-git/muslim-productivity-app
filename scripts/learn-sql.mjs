// Checks the files in content/learn, and writes the SQL that loads them into the database.
// Paste the result into the Supabase SQL Editor. It adds articles as drafts and never publishes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { problems } from "../src/lib/learn/check.ts";

const read = (name) => JSON.parse(readFileSync(`content/learn/${name}.json`, "utf8"));
const library = { scholars: read("scholars"), works: read("works"), passages: read("passages") };
const topics = readdirSync("content/learn/topics").map((file) => read(`topics/${file.replace(/\.json$/, "")}`));

const wrong = problems(library, topics);
if (wrong.length) {
  console.error(`Nothing was written. ${wrong.length} to put right:\n- ${wrong.join("\n- ")}`);
  process.exit(1);
}

const json = (value) => `'${JSON.stringify(value).replaceAll("'", "''")}'::jsonb`;
/** Adds what is new and updates what changed. `checked` follows the files too. */
const table = (name, rows) => {
  const columns = Object.keys(rows[0]);
  return `insert into public.${name} (${columns.join(", ")}) select ${columns.join(", ")} from jsonb_populate_recordset(null::public.${name}, ${json(rows)})
on conflict (id) do update set (${columns.join(", ")}) = row (${columns.map((c) => `excluded.${c}`).join(", ")});`;
};
const version = (t) => `insert into public.learn_topics (slug) values ('${t.slug}') on conflict do nothing;
insert into public.learn_versions (topic, number, body)
select '${t.slug}', coalesce(max(number), 0) + 1, ${json(t)} from public.learn_versions where topic = '${t.slug}'
having (array_agg(body order by number desc))[1] is distinct from ${json(t)};`;

mkdirSync("content/learn/dist", { recursive: true });
writeFileSync("content/learn/dist/load.sql", [
  "-- Written by npm run learn:sql. Loads Deeper Understanding as drafts. Safe to run again.", "begin;",
  table("learn_scholars", library.scholars), table("learn_works", library.works), table("learn_passages", library.passages),
  ...topics.map(version), "commit;", "",
].join("\n"));
console.log(`Wrote content/learn/dist/load.sql: ${topics.length} article(s), ${library.passages.length} passages.`);
