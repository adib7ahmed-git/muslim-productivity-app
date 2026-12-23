"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarDays, ChartNoAxesColumn, MoonStar, Settings, Sunrise, Target, type LucideIcon } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { Onboarding } from "@/components/onboarding/onboarding";
import { cx, Segmented } from "@/components/ui";
import { followSystem } from "@/lib/theme";
import { AppStateProvider, useAppState } from "@/state/app-state";

type Item = { href: string; label: string; icon: LucideIcon; also?: string };
const NAV: Item[] = [
  { href: "/", label: "Today", icon: Sunrise },
  { href: "/worship", label: "Worship", icon: BookOpen },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/fasting", label: "Fasting", icon: CalendarDays },
  { href: "/ramadan", label: "Ramadan", icon: MoonStar },
  { href: "/progress", label: "Progress", icon: ChartNoAxesColumn },
];
const SETTINGS: Item = { href: "/settings", label: "Settings", icon: Settings };
/** Five tabs fit a phone. Ramadan opens from the Fasting tab and from Today. */
const TABS: Item[] = NAV.filter((n) => n.href !== "/ramadan").map((n) => (n.href === "/fasting" ? { ...n, also: "/ramadan" } : n));

/** Screens that stand alone, without navigation or onboarding. */
const OUTSIDE = ["/sign-in", "/sign-up", "/new-password"];

export function AppShell({ children }: { children: React.ReactNode }) {
  useEffect(followSystem, []);
  return (
    <AppStateProvider>
      <Shell>{children}</Shell>
    </AppStateProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { onboarded, mode, saveFailed, syncStatus, unclaimed, claim } = useAppState();
  if (OUTSIDE.includes(path)) return children;
  if (!onboarded) return <Onboarding />;

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-30 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-3 focus:text-on-accent">
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line px-3 pb-5 pt-7 md:flex">
        <Link href="/" aria-label="NIYYAH, Today" className="mx-3 flex min-h-11 w-fit items-center rounded text-accent"><Wordmark className="h-9" /></Link>
        <nav aria-label="Main" className="mt-8 grid gap-0.5">
          {NAV.map((item) => <SideLink key={item.href} {...item} active={path === item.href} />)}
        </nav>
        <nav aria-label="Account" className="mt-auto"><SideLink {...SETTINGS} active={path === "/settings"} /></nav>
      </aside>

      <div className="min-w-0">
        <header className="flex items-center justify-between pl-4 pr-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:hidden">
          <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded text-accent">
            <Wordmark className="h-8" />
          </Link>
          <Link href="/settings" aria-label="Settings" aria-current={path === "/settings" ? "page" : undefined} className="grid size-11 place-items-center rounded-lg text-muted aria-[current]:text-accent">
            <Settings size={21} strokeWidth={1.75} aria-hidden />
          </Link>
        </header>

        {mode !== "own" && <SampleBar />}
        {saveFailed && (
          <p role="alert" className="bg-sunken px-4 py-3 text-sm sm:px-8">
            This browser is not letting NIYYAH save. Your changes will be lost when you close the page.
          </p>
        )}

        {mode === "own" && syncStatus === "waiting" && (
          <p role="status" className="bg-sunken px-4 py-3 text-sm sm:px-8">
            Not connected. Your changes are kept on this device and will be sent to your account when you are back online.
          </p>
        )}
        {mode === "own" && syncStatus === "refused" && (
          <p role="status" className="bg-sunken px-4 py-3 text-sm sm:px-8">
            Something recorded here could not be saved to your account. It is still on this device.
          </p>
        )}
        {mode === "own" && unclaimed === "ask" && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 bg-sunken px-4 py-2 text-sm sm:px-8">
            <p>This browser has entries from before you signed in.</p>
            <div className="flex gap-5 font-medium text-accent">
              <button type="button" onClick={() => void claim(true)} className="min-h-11 rounded-lg">Add to my account</button>
              <button type="button" onClick={() => void claim(false)} className="min-h-11 rounded-lg">Not now</button>
            </div>
          </div>
        )}

        <main id="main" key={path} className="mx-auto w-full max-w-[68rem] animate-enter px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3 sm:px-8 md:pb-16 md:pt-9">
          {children}
        </main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {TABS.map(({ href, label, icon: Icon, also }) => (
          <Link
            key={href} href={href} aria-current={path === href || path === also ? "page" : undefined}
            className="grid min-h-16 place-content-center justify-items-center gap-1 text-[13px] text-muted transition-colors aria-[current]:font-medium aria-[current]:text-accent"
          >
            <Icon size={21} strokeWidth={1.75} aria-hidden /> {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function SideLink({ href, label, icon: Icon, active }: Item & { active: boolean }) {
  return (
    <Link
      href={href} aria-current={active ? "page" : undefined}
      className={cx(
        "flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors",
        active ? "bg-accent-soft font-medium text-ink" : "text-muted hover:bg-sunken hover:text-ink",
      )}
    >
      <Icon size={18} strokeWidth={1.75} aria-hidden /> {label}
    </Link>
  );
}

/** Shown while looking around with sample data, with the way back out. */
function SampleBar() {
  const { mode, setMode } = useAppState();
  return (
    <aside aria-label="Sample data" className="mt-1 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-y border-line px-4 py-2 text-sm text-muted sm:px-8 md:mt-0 md:border-t-0">
      <p>Sample data. Changes here are not saved.</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Segmented
          label="Sample date" value={mode === "sample-ramadan" ? "during" : "now"}
          options={[{ value: "now", label: "Today" }, { value: "during", label: "During Ramadan" }]}
          onChange={(v) => setMode(v === "during" ? "sample-ramadan" : "sample")}
        />
        <button type="button" onClick={() => setMode("own")} className="min-h-11 rounded-lg font-medium text-accent">Use my own</button>
      </div>
    </aside>
  );
}
