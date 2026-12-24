import "server-only";
import { createClient } from "@/lib/supabase/server";

export const say = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The body of a request from the app's own pages by someone who is signed in, or the answer that turns it away. */
export async function open(request: Request, most: number) {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return { refused: say({ error: "origin" }, 403) };
  const supabase = await createClient();
  const { data } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (!supabase || !data.user) return { refused: say({ error: "signed-out" }, 401) };
  const text = await request.text();
  if (text.length > most) return { refused: say({ error: "too-long" }, 413) };
  try {
    return { supabase, body: JSON.parse(text) as unknown };
  } catch {
    return { refused: say({ error: "body" }, 400) };
  }
}
