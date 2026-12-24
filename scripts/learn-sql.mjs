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

const bundle = `'${JSON.stringify({ ...library, topics }).replaceAll("'", "''")}'`;

mkdirSync("content/learn/dist", { recursive: true });
writeFileSync("content/learn/dist/load.sql", `-- Written by npm run learn:sql. Loads Deeper Understanding as drafts. Safe to run again.
select public.learn_put(${bundle}::jsonb) as "articles added or changed";
`);
console.log(`Wrote content/learn/dist/load.sql: ${topics.length} article(s), ${library.passages.length} passages.`);
