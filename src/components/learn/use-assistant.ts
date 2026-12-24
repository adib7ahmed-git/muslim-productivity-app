import { useEffect, useState } from "react";
import type { LearnRole } from "@/lib/learn/types";
import { createClient } from "@/lib/supabase/client";

/** The person's roles in Learn. Undefined while they are being looked up, null when signed out. */
export async function myRoles(): Promise<LearnRole[] | null> {
  const client = createClient();
  const { data } = client ? await client.auth.getSession() : { data: { session: null } };
  if (!client || !data.session) return null;
  return ((await client.rpc("my_learn_roles")).data as LearnRole[] | null) ?? [];
}

const mode = process.env.LEARN_ASSISTANT;
/** Whether to offer the assistant: to everyone, to invited testers, or not at all. The server decides again. */
export function useAssistant() {
  const [invited, setInvited] = useState(false);
  useEffect(() => {
    if (mode !== "testers") return;
    let here = true;
    void myRoles().then((roles) => { if (here) setInvited(Boolean(roles?.includes("tester"))); }, () => {});
    return () => { here = false; };
  }, []);
  return mode === "everyone" || invited;
}
