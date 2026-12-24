import Anthropic from "@anthropic-ai/sdk";
import { readQuestion } from "@/lib/learn/answer";
import { ask } from "@/lib/learn/ask";
import { article, topics } from "@/lib/learn/published";
import { open, say } from "@/lib/learn/server";

export const maxDuration = 60;
const PATIENCE = 55_000;
const MAX_BODY = 25_000;

/** A question about an article in, a checked answer out. Neither is stored. */
export async function POST(request: Request) {
  const mode = process.env.LEARN_ASSISTANT;
  if (!process.env.ANTHROPIC_API_KEY || (mode !== "everyone" && mode !== "testers")) return say({ error: "off" }, 503);
  const { refused, supabase, body } = await open(request, MAX_BODY);
  if (refused) return refused;
  if (mode === "testers" && !((await supabase.rpc("my_learn_roles")).data as string[] | null)?.includes("tester")) return say({ error: "testers" }, 403);

  const asked = readQuestion(body);
  const about = asked && (await article(asked.slug));
  // A page of sources has no explanation to answer from.
  if (!asked || !about || about.topic.format === "sources") return say({ error: "question" }, 400);

  const claim = await supabase.rpc("claim_question");
  if (claim.error) {
    console.error("claim_question failed. Has the learn_people migration been run?", claim.error.code);
    return say({ error: "off" }, 503);
  }
  if (!claim.data) return say({ error: "limit" }, 429);

  try {
    const result = await ask(about, await topics(), asked.question, asked.earlier, PATIENCE);
    if ("answer" in result) return say(result);
    console.error("An answer was not usable:", result.wrong);
    return say({ error: "unchecked" }, 502);
  } catch (error) {
    // The kind of failure only. Questions never go to the log.
    console.error("A question could not be answered:", error instanceof Anthropic.APIError ? error.status ?? error.name : error instanceof Error ? error.name : "unknown");
    return say({ error: "failed" }, 502);
  }
}
