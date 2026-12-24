import { revalidateTag } from "next/cache";
import { problems } from "@/lib/learn/check";
import { LEARN } from "@/lib/learn/published";
import { open, say } from "@/lib/learn/server";

type Action = { action?: string; topic?: string; number?: number; decision?: string; note?: string; passage?: string; against?: string; arabic?: string; translation?: string | null };

/**
 * What a reviewer or an editor changes. The database decides who may, so this only passes it on,
 * and then has the public pages made again.
 */
export async function POST(request: Request) {
  const { refused, supabase, body } = await open(request, 30_000);
  if (refused) return refused;
  const { action, topic, number, decision, note, passage, against, arabic, translation } = (body ?? {}) as Action;

  const run = async () => {
    if (action === "check") return supabase.rpc("mark_checked", { passage, against, arabic, translation });
    if (action === "decide") return supabase.rpc("review_version", { topic, number, decision, note });
    if (action === "publish") return supabase.rpc("release_article", { topic, number });
    if (action === "withdraw") return supabase.rpc("take_down_article", { topic });
    if (action === "load") {
      const { drafts, library } = await import("@/lib/learn/drafts");
      const wrong = problems(library, drafts);
      return wrong.length ? { data: null, error: { code: "content", message: wrong.join("\n") } } : supabase.rpc("load_articles", { bundle: { ...library, topics: drafts } });
    }
    return null;
  };
  const result = await run();
  if (!result) return say({ error: "action" }, 400);
  if (result.error) {
    // Only the database's own refusals are written for people. See the migration.
    const { code, message } = result.error;
    return say({ error: code === "23514" || code === "42501" || code === "content" ? message : "This could not be saved." }, 400);
  }
  revalidateTag(LEARN, { expire: 0 });
  return say({ done: result.data ?? true });
}
