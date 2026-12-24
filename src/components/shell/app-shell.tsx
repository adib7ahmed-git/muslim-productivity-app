"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Mark, Wordmark } from "@/components/brand/logo";
import { Onboarding } from "@/components/onboarding/onboarding";
import { cx, Notice, segment, segmentOff, segmentOn, segmentTrack, textAction, ToastProvider, TooltipLayer } from "@/components/ui";
import { followKeyboard } from "@/lib/keyboard";
import { followSystem } from "@/lib/theme";
import { AppStateProvider, useAppState } from "@/state/app-state";
import { GROUPS, inWorship, SETTINGS, TABS, WORSHIP, type Place } from "./nav";

/** Screens that stand alone, without navigation or onboarding. */
const OUTSIDE = ["/sign-in", "/sign-up", "/new-password"];

export function AppShell({ children }: { children: React.ReactNode }) {
  useEffect(followSystem, []);
  useEffect(followKeyboard, []);
  return (
    <AppStateProvider>
      <Shell>{children}</Shell>
      <TooltipLayer />
    </AppStateProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { onboarded, mode } = useAppState();
  if (OUTSIDE.includes(path)) return children;
  if (!onboarded) return <Onboarding />;

  return (
    <ToastProvider>
      <div className="min-h-dvh md:grid md:grid-cols-[5.5rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)]">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-30 focus:rounded-control focus:bg-accent focus:px-4 focus:py-3 focus:text-on-accent">
          Skip to content
        </a>
        <Sidebar path={path} />
        <div className="min-w-0">
          {path === "/" && (
            <div className="px-page pt-[max(0.75rem,env(safe-area-inset-top))] md:hidden">
              <Wordmark className="h-8 w-fit text-accent" />
            </div>
          )}
          {mode !== "own" && <SampleBar first={path !== "/"} />}
          {inWorship(path) && <WorshipBar path={path} first={mode === "own"} />}
          <main
            id="main" key={path}
            className={cx("@container mx-auto w-full max-w-[68.5rem] animate-enter px-page pb-[calc(var(--tabbar)+2.5rem)] md:pb-20 md:pt-10", mode === "own" && path !== "/" && !inWorship(path) ? "pt-[max(1.25rem,env(safe-area-inset-top))]" : "pt-4")}
          >
            <Notices />
            {children}
          </main>
        </div>
        <TabBar path={path} />
      </div>
    </ToastProvider>
  );
}

/** Names and icons on a computer; on a tablet, a narrow rail with the names below. */
function Sidebar({ path }: { path: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line px-2 pb-4 pt-5 md:flex lg:px-3 lg:pt-7">
      <Link href="/" aria-label="NIYYAH home" className="flex min-h-11 items-center rounded-control text-accent max-lg:justify-center lg:px-3">
        <Wordmark className="h-8 max-lg:hidden" />
        <Mark className="w-8 lg:hidden" />
      </Link>
      <nav aria-label="Main" className="mt-4 grid gap-4 lg:mt-6 lg:gap-5">
        {GROUPS.map(({ label, places }, i) => (
          <div key={i}>
            {label && <p className="mb-1 px-3 text-meta text-muted max-lg:hidden">{label}</p>}
            {places.map((p) => <SideLink key={p.href} {...p} active={path === p.href} />)}
          </div>
        ))}
      </nav>
      <nav aria-label="You" className="mt-auto pt-4"><SideLink {...SETTINGS} active={path === SETTINGS.href} /></nav>
    </aside>
  );
}

function SideLink({ href, label, icon: Icon, active }: Place & { active: boolean }) {
  return (
    <Link
      href={href} aria-current={active ? "page" : undefined}
      className={cx(
        "flex items-center rounded-control transition-colors max-lg:min-h-13 max-lg:flex-col max-lg:justify-center max-lg:gap-1 max-lg:text-meta lg:min-h-control lg:gap-3 lg:px-3 lg:text-support",
        active ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-fill hover:text-ink",
      )}
    >
      <Icon size={18} strokeWidth={1.75} aria-hidden /> {label}
    </Link>
  );
}

function TabBar({ path }: { path: string }) {
  return (
    <nav aria-label="Main" className="tabbar fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-canvas/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = label === "Worship" ? inWorship(path) : path === href;
        return (
          <Link
            key={href} href={href} aria-current={active ? "page" : undefined}
            className={cx("grid h-14.5 place-content-center justify-items-center gap-0.5 text-meta transition-[color,transform] active:scale-95", active ? "font-medium text-accent" : "text-muted")}
          >
            <Icon size={22} strokeWidth={active ? 2.1 : 1.75} aria-hidden /> {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** The five kinds of worship, on a phone. It stays at the top while the page moves. */
function WorshipBar({ path, first }: { path: string; first: boolean }) {
  return (
    <nav aria-label="Worship" className={cx("sticky top-0 z-10 bg-canvas/92 px-page pb-2 backdrop-blur-lg md:hidden", first ? "pt-[max(0.75rem,env(safe-area-inset-top))]" : "pt-[max(0.5rem,env(safe-area-inset-top))]")}>
      <div className={segmentTrack}>
        {WORSHIP.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cx(segment, "grow px-1 max-[22.5rem]:tracking-tight", path === href ? segmentOn : segmentOff)}>{label}</Link>
        ))}
      </div>
    </nav>
  );
}

/** What is wrong or waiting, above the page it concerns. */
function Notices() {
  const { mode, saveFailed, syncStatus, unclaimed, claim } = useAppState();
  const own = mode === "own";
  return (
    <div className="grid gap-2 [&:not(:empty)]:mb-6">
      {saveFailed && <Notice tone="danger" role="alert">This browser is not letting NIYYAH save. Your changes will be lost when you close the page.</Notice>}
      {own && syncStatus === "waiting" && <Notice tone="warning">Not connected. Your changes are kept on this device and will be sent to your account when you are back online.</Notice>}
      {own && syncStatus === "refused" && <Notice tone="warning">Something recorded here could not be saved to your account. It is still on this device.</Notice>}
      {own && unclaimed === "ask" && (
        <Notice action={
          <div className="flex gap-5">
            <button type="button" onClick={() => void claim(true)} className={textAction}>Add to my account</button>
            <button type="button" onClick={() => void claim(false)} className={textAction}>Not now</button>
          </div>
        }>
          This browser has entries from before you signed in.
        </Notice>
      )}
    </div>
  );
}

/** Shown while looking around with sample data, with the way back out. */
function SampleBar({ first }: { first: boolean }) {
  const { mode, setMode } = useAppState();
  const during = mode === "sample-ramadan";
  return (
    <aside aria-label="Sample data" className={cx("flex min-h-11 items-center justify-between gap-x-4 px-page text-support text-muted md:border-b md:border-line", first && "max-md:pt-[env(safe-area-inset-top)]")}>
      <p>Sample data<span className="max-sm:sr-only">. Changes here are not saved.</span></p>
      <div className="flex gap-x-5">
        <button type="button" onClick={() => setMode(during ? "sample" : "sample-ramadan")} className={cx(textAction, "my-0")}>{during ? "Ordinary day" : "During Ramadan"}</button>
        <button type="button" onClick={() => setMode("own")} className={cx(textAction, "my-0")}>Use my own</button>
      </div>
    </aside>
  );
}
