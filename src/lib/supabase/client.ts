import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "./config";

/** For Client Components. Returns the same client each time in the browser. */
export function createClient() {
  const config = supabaseConfig();
  return config && createBrowserClient(config.url, config.key);
}
