"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Splash } from "@/components/brand/splash";
import { createClient } from "@/lib/supabase/client";

export type User = { id: string; email: string };
type Account = {
  /** Null when this copy of the app has no Supabase details, so accounts are off. */
  client: ReturnType<typeof createClient>;
  user: User | null;
};
const Context = createContext<Account>({ client: null, user: null });
export const useAccount = () => useContext(Context);

/** Knows who is signed in. The database, not this, decides who may read what. */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(createClient);
  const router = useRouter();
  // Undefined until the saved session has been read.
  const [user, setUser] = useState<User | null | undefined>(client ? undefined : null);

  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      const next = session ? { id: session.user.id, email: session.user.email ?? "" } : null;
      // The same person again (a refreshed session) must not restart the app.
      setUser((now) => (now && next && now.id === next.id && now.email === next.email ? now : next));
      if (event === "PASSWORD_RECOVERY") router.replace("/new-password");
    });
    return () => data.subscription.unsubscribe();
  }, [client, router]);

  const value = useMemo(() => ({ client, user: user ?? null }), [client, user]);
  return user === undefined ? <Splash /> : <Context.Provider value={value}>{children}</Context.Provider>;
}
