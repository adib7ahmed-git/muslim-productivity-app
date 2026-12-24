"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ConsentScreen } from "@/components/account/consent";
import { Mark, Wordmark } from "@/components/brand/logo";
import { Onboarding } from "@/components/onboarding/onboarding";
import { cx, Drop, Notice, textAction, ToastProvider, TooltipLayer } from "@/components/ui";
import { followKeyboard } from "@/lib/keyboard";
import { followScroll } from "@/lib/scroll";
import { colourBars, followSystem } from "@/lib/theme";
import { useAccount } from "@/state/account";
import { AppStateProvider, useAppState } from "@/state/app-state";
import { useCircles, useKeptInvitation } from "@/state/circles";
import { above, CIRCLES, GOALS, GROUPS, inLearn, isAt, JOIN, PRIVACY, PROGRESS, SETTINGS, TABS, type Place } from "./nav";

/** Screens that stand alone, without navigation or onboarding. */
const OUTSIDE = ["/sign-in", "/sign-up", "/new-password"];

export function AppShell({ children }: { children: React.ReactNode }) {
  useEffect(followSystem, []);
  useEffect(followKeyboard, []);
  useEffect(followScroll, []);
  const path = usePathname(), learning = inLearn(path), reading = path === PRIVACY;
  return (
    <>
      {/* Learn and the privacy policy do not wait for a person's entries, so they are ready in the page that the server sends. */}
      <AppStateProvider quiet={learning || reading}>{!learning && !reading && <Shell>{children}</Shell>}</AppStateProvider>
      {learning && <LearnShell>{children}</LearnShell>}
      {reading && children}
      <TooltipLayer />
    </>
  );
}

function LearnShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  useEffect(colourBars, [path]);
  return <Frame path={path} className="pt-[max(1.25rem,env(safe-area-inset-top))]">{children}</Frame>;
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { onboarded, mode } = useAppState();
  const { user } = useAccount();
  // Opening another page brings back the colours in layout.tsx.
  useEffect(colourBars, [path, onboarded]);
  if (OUTSIDE.includes(path)) return children;
  if (user?.agreed === false) return <ConsentScreen />;
  if (!onboarded && path !== JOIN) return <Onboarding />;
  const back = above(path);

  return (
    <Frame
      path={path} className={mode === "own" && !back ? "pt-[max(1.25rem,env(safe-area-inset-top))]" : "pt-4"}
      top={
        <>
          {mode !== "own" && <SampleBar />}
          {back && <Back to={back} first={mode === "own"} />}
        </>
      }
    >
      <Notices />
      {children}
    </Frame>
  );
}

/** The navigation around a page. `top` is what stays above the page itself. */
function Frame({ path, top, className, children }: { path: string; top?: React.ReactNode; className: string; children: React.ReactNode }) {
  return (
    <ToastProvider>
      <div className="min-h-dvh md:grid md:grid-cols-[6.5rem_minmax(0,1fr)] lg:grid-cols-[16.25rem_minmax(0,1fr)]">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-30 focus:rounded-control focus:bg-accent focus:px-4 focus:py-3 focus:text-on-accent">
          Skip to content
        </a>
        <Sidebar path={path} />
        <div className="min-w-0">
          {top}
          {/* The parts of one Circle are one page, so only what changes moves. */}
          <main id="main" key={path.split("/").slice(0, 3).join("/")} className={cx("@container mx-auto w-full max-w-[68.5rem] animate-enter px-page pb-[calc(var(--tabbar)+2.5rem)] md:pb-20 md:pt-10", className)}>
            {children}
          </main>
        </div>
        <TabBar path={path} />
      </div>
    </ToastProvider>
  );
}

/** A pane of glass beside the page: names and icons on a computer, a narrow rail on a tablet. */
function Sidebar({ path }: { path: string }) {
  return (
    <aside className="glass sticky top-3 ml-3 hidden h-[calc(100dvh-1.5rem)] flex-col overflow-y-auto rounded-sheet px-2 pb-3 pt-4 md:flex lg:px-3 lg:pt-5">
      <Link href="/" aria-label="NIYYAH home" className="flex min-h-11 items-center rounded-control text-accent max-lg:justify-center lg:px-3">
        <Wordmark className="h-8 w-21 max-lg:hidden" />
        <Mark className="w-8 lg:hidden" />
      </Link>
      <nav aria-label="Main" className="mt-4 grid gap-4 lg:mt-6 lg:gap-5">
        {GROUPS.map(({ label, places }, i) => (
          <div key={i}>
            {label && <p className="mb-1 px-3 text-meta text-muted max-lg:hidden">{label}</p>}
            {places.map((p) => <SideLink key={p.href} {...p} active={isAt(path, p.href)} />)}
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
        "flex items-center rounded-control transition-colors lg:rounded-full max-lg:min-h-13 max-lg:flex-col max-lg:justify-center max-lg:gap-1 max-lg:text-meta lg:min-h-control lg:gap-3 lg:px-3.5 lg:text-support",
        active ? "bg-glass-thumb font-medium text-accent dark:text-ink" : "text-ink/80 hover:bg-glass-thumb/60 hover:text-ink",
      )}
    >
      <span className="relative"><Icon size={18} strokeWidth={1.75} aria-hidden />{href === CIRCLES.href && <Waiting className="-right-1 -top-1" />}</span> {label}
    </Link>
  );
}

/** A dot, not a number: something from a Circle has not been seen yet. */
function Waiting({ className }: { className: string }) {
  const { data } = useCircles();
  if (!data || !(data.unread || data.invitations.length)) return null;
  return <span className={cx("absolute size-2 rounded-full bg-accent ring-2 ring-canvas", className)}><span className="sr-only">New: </span></span>;
}

/** A capsule of glass over the page. Reading down draws it in, and scrolling back opens it. */
function TabBar({ path }: { path: string }) {
  return (
    <div className="tabbar edge-bottom pointer-events-none fixed inset-x-0 bottom-0 z-10 px-4 pb-(--tabbar-gap) md:hidden">
      <nav aria-label="Main" className="tabs glass pointer-events-auto relative mx-auto grid max-w-md grid-cols-5 rounded-full p-1">
        <Drop className="inset-y-1 bg-glass-thumb" />
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isAt(path, href) || (href === GOALS.href && path === PROGRESS.href);
          return (
            <Link
              key={href} href={href} aria-current={active ? "page" : undefined}
              className={cx("tab relative grid h-13 min-w-0 place-content-center justify-items-center rounded-full text-meta tracking-tight transition-[color,transform,height] duration-260 ease-settle active:scale-90", active ? "font-semibold text-accent dark:text-ink" : "font-medium text-ink")}
            >
              <span className="relative"><Icon size={22} strokeWidth={active ? 2.2 : 1.8} aria-hidden />{href === CIRCLES.href && <Waiting className="-right-1.5 -top-0.5" />}</span> <span className="tab-name mt-0.5">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** The way back to the list, on a phone. It stays at the top while the page moves. */
function Back({ to, first }: { to: Place; first: boolean }) {
  return (
    <nav aria-label="Back" className={cx("edge-top pointer-events-none sticky top-0 z-10 px-page pb-3 md:hidden", first ? "pt-[max(0.75rem,env(safe-area-inset-top))]" : "pt-[max(0.5rem,env(safe-area-inset-top))]")}>
      <Link href={to.href} aria-label={`Back to ${to.label}`} className="glass pointer-events-auto -ml-1 inline-flex min-h-11 items-center gap-1 rounded-full pl-2.5 pr-4.5 text-support font-medium text-ink transition-transform active:scale-95">
        <ChevronLeft size={20} aria-hidden /> {to.label}
      </Link>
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
      <Invited />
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

/** An invitation that was opened before there was an account to join with. */
function Invited() {
  const path = usePathname(), code = useKeptInvitation();
  if (!code || path === JOIN) return null;
  return <Notice tone="quiet" action={<Link href={JOIN} className={textAction}>Open it</Link>}>You have an invitation to a Circle.</Notice>;
}

/** Shown while looking around with sample data, with the way back out. */
function SampleBar() {
  const { mode, setMode } = useAppState();
  const during = mode === "sample-ramadan";
  return (
    <aside aria-label="Sample data" className="flex min-h-11 items-center justify-between gap-x-4 px-page text-support text-muted max-md:pt-[env(safe-area-inset-top)]">
      <p>Sample data<span className="max-sm:sr-only">. Changes here are not saved.</span></p>
      <div className="flex gap-x-5">
        <button type="button" onClick={() => setMode(during ? "sample" : "sample-ramadan")} className={cx(textAction, "my-0")}>{during ? "Ordinary day" : "During Ramadan"}</button>
        <button type="button" onClick={() => setMode("own")} className={cx(textAction, "my-0")}>Use my own</button>
      </div>
    </aside>
  );
}
