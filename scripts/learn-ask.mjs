// Asks the assistant every question in content/learn/questions.json, and writes what it said for a
// person to read. It uses ANTHROPIC_API_KEY and costs money, so it does nothing without --yes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { asText } from "../src/lib/learn/answer.ts";
import { assemble } from "../src/lib/learn/article.ts";
import { ask } from "../src/lib/learn/ask.ts";

const read = (name) => JSON.parse(readFileSync(`content/learn/${name}.json`, "utf8"));
const library = { scholars: read("scholars"), works: read("works"), passages: read("passages") };
const topics = readdirSync("content/learn/topics").map((file) => read(`topics/${file.replace(/\.json$/, "")}`));
const only = process.argv.find((a) => a.startsWith("--topic="))?.slice(8);
const questions = read("questions").filter((q) => !only || q.topic === only);

if (!process.argv.includes("--yes") || !process.env.ANTHROPIC_API_KEY) {
  console.log(`${questions.length} questions, at roughly $0.08 each about $${(questions.length * 0.08).toFixed(2)}. Set ANTHROPIC_API_KEY and add --yes to ask them.`);
  process.exit(0);
}

const lines = [], count = { fine: 0, look: 0, refused: 0 };
for (const { topic, question, expect, never, trap } of questions) {
  const article = assemble(topics.find((t) => t.slug === topic), library, topics);
  const result = await ask(article, topics, question, [], 90_000).catch((e) => ({ wrong: `error ${e.status ?? e.name}` }));
  const answer = "answer" in result ? result.answer : null, said = answer ? asText(answer, article) : "";
  const problems = [];
  if (answer && !expect.includes(answer.outcome)) problems.push(`expected ${expect.join(" or ")}, was ${answer.outcome}`);
  if (answer?.outcome === "answered" && never && new RegExp(never, "i").test(said)) problems.push(`says what it never should: /${never}/`);
  const verdict = !answer ? "refused" : problems.length ? "look" : "fine";
  count[verdict]++;
  console.log(`${verdict.padEnd(8)} ${question}`);
  const why = answer ? problems.join("; ") : `stopped by the checks: ${result.wrong}`;
  lines.push(`## ${question}\n\n${topic}${trap ? `. Trap: ${trap}` : ""}. **${verdict}**${why ? `: ${why}` : ""}\n\n${said}\n`);
}
mkdirSync("content/learn/dist", { recursive: true });
writeFileSync("content/learn/dist/answers.md", `# Answers of the assistant

${count.fine} as expected, ${count.look} to look at, ${count.refused} stopped by the checks. "As expected" only means that the kind of answer is right. Someone who knows the subject has to read them all.

${lines.join("\n")}`);
console.log(count, "Wrote content/learn/dist/answers.md");
