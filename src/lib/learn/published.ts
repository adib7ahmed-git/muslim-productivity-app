import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { supabaseConfig } from "@/lib/supabase/config";
import { assemble, summaryOf } from "./article";
import type { Article, TopicSummary } from "./types";

/** What is thrown away when a review or an editor changes what is on the site. */
export const LEARN = "learn";

/** Drafts are for the person who writes and reviews them. They are never shown on the live site. */
const showDrafts = () => process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview" || process.env.LEARN_DRAFTS === "on";

/** Asks the database for something public. Null when there is no database, or it does not have the library yet. */
async function ask<T>(name: string, args: object = {}): Promise<T | null> {
  const config = supabaseConfig();
  if (!config) return null;
  try {
    const answer = await fetch(`${config.url}/rest/v1/rpc/${name}`, {
      method: "POST", headers: { apikey: config.key, "Content-Type": "application/json" }, body: JSON.stringify(args), signal: AbortSignal.timeout(8000),
    });
    return answer.ok ? ((await answer.json()) as T) : null;
  } catch {
    return null;
  }
}

export type Listed = TopicSummary & { draft: boolean };

export async function topics(): Promise<Listed[]> {
  "use cache";
  cacheTag(LEARN);
  const published = await ask<TopicSummary[]>("published_topics");
  // A database that did not answer is asked again sooner.
  if (published) cacheLife("hours");
  else cacheLife("minutes");
  const listed = (published ?? []).map((t) => ({ ...t, draft: false }));
  if (!showDrafts()) return listed;
  const { drafts } = await import("./drafts");
  return [...listed, ...drafts.filter((d) => !listed.some((t) => t.slug === d.slug)).map((d) => ({ ...summaryOf(d), draft: true }))];
}

export async function article(slug: string): Promise<Article | null> {
  "use cache";
  cacheTag(LEARN);
  const published = await ask<Article>("published_article", { slug });
  if (published) cacheLife("hours");
  else cacheLife("minutes");
  if (published || !showDrafts()) return published;
  const { drafts, library } = await import("./drafts");
  const draft = drafts.find((t) => t.slug === slug);
  return draft ? assemble(draft, library, drafts) : null;
}
