"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Splash } from "@/components/brand/splash";
import { hasAgreed } from "@/lib/consent";
import { createClient } from "@/lib/supabase/client";

export type User = { id: string; email: string; /** Whether they agreed to the privacy policy. Missing when this device does not know. */ agreed?: boolean };
type Account = {
  /** Null when this copy of the app has no Supabase details, so accounts are off. */
  client: ReturnType<typeof createClient>;
  user: User | null;
};
const Context = createContext<Account>({ client: null, user: null });
export const useAccount = () => useContext(Context);

const PERSON = "niyyah:person";
const remember = (user: User | null) => {
  try {
    if (user) localStorage.setItem(PERSON, JSON.stringify(user));
    else localStorage.removeItem(PERSON);
  } catch {}
};
/**
 * Who was signed in last, while their session is still stored. On a poor connection an old
 * session cannot be renewed yet, which must not look like being signed out.
 */
export const waitingToRenew = (): User | null => {
  if (!/-auth-token(\.\d+)?=/.test(document.cookie)) return null;
  try {
    const user = JSON.parse(localStorage.getItem(PERSON) ?? "null") as User | null;
    return user?.id ? user : null;
  } catch {
    return null;
  }
};
/** How long to wait for the session before opening this device's copy. */
const PATIENCE = 3000;

/** Knows who is signed in. The database, not this, decides who may read what. */
export function AccountProvider({ quiet = false, children }: { quiet?: boolean; children: React.ReactNode }) {
  const [client] = useState(createClient);
  const router = useRouter();
  // Undefined until the saved session has been read.
  const [user, setUser] = useState<User | null | undefined>(client ? undefined : null);

  useEffect(() => {
    if (!client) return;
    let kept: string | undefined;
    let keeping: AbortController | undefined;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      const next = session ? { id: session.user.id, email: session.user.email ?? "", agreed: hasAgreed(session.user.user_metadata) } : null;
      // The same person again (a refreshed session) must not restart the app.
      const person = next ?? (event === "INITIAL_SESSION" ? waitingToRenew() : null);
      remember(person);
      setUser((now) => (now && person && now.id === person.id && now.email === person.email && now.agreed === person.agreed ? now : person));
      // Opening the page already did this for the session it started with. See src/proxy.ts.
      if (event === "INITIAL_SESSION") kept = session?.access_token;
      else if (session?.access_token !== kept) {
        kept = session?.access_token;
        keeping?.abort();
        keeping = new AbortController();
        if (kept) fetch("/auth/keep", { method: "POST", signal: keeping.signal }).catch(() => {});
      }
      if (event === "PASSWORD_RECOVERY") router.replace("/new-password");
    });
    const timer = setTimeout(() => setUser((now) => (now === undefined ? waitingToRenew() ?? undefined : now)), PATIENCE);
    return () => {
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, [client, router]);

  const value = useMemo(() => ({ client, user: user ?? null }), [client, user]);
  if (user === undefined) return quiet ? null : <Splash />;
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
