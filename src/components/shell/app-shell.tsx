"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartNoAxesColumn, ListTodo, Moon, Settings, Sun, SunMoon } from "lucide-react";
import { Segmented } from "@/components/ui";
import { AppStateProvider, useAppState } from "@/state/app-state";

const NAV = [
  { href: "/", label: "Today", icon: Sun },
  { href: "/ramadan", label: "Ramadan", icon: Moon },
];
const LATER = [
  { label: "Goals", icon: ListTodo },
  { label: "Progress", icon: ChartNoAxesColumn },
  { label: "Settings", icon: Settings },
];

function toggleTheme() {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try {
    localStorage.setItem("theme", root.dataset.theme);
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <AppStateProvider>
      <div className="min-h-dvh md:grid md:grid-cols-[13.5rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line px-3 py-6 md:flex">
          <p className="px-3 text-[15px] font-semibold leading-tight tracking-tight">Muslim Productivity</p>
          <nav aria-label="Main" className="mt-7 grid gap-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href} href={href} aria-current={path === href ? "page" : undefined}
                className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-[15px] text-muted transition-colors hover:text-ink aria-[current]:bg-sunken aria-[current]:font-medium aria-[current]:text-ink"
              >
                <Icon size={18} strokeWidth={1.75} aria-hidden /> {label}
              </Link>
            ))}
            {LATER.map(({ label, icon: Icon }) => (
              <span key={label} className="flex min-h-10 items-center gap-3 px-3 text-[15px] text-muted opacity-70">
                <Icon size={18} strokeWidth={1.75} aria-hidden /> {label}
                <span className="ml-auto text-[13px]">Later</span>
              </span>
            ))}
          </nav>
          <button type="button" onClick={toggleTheme} className="mt-auto flex min-h-10 items-center gap-3 rounded-lg px-3 text-[15px] text-muted hover:text-ink">
            <SunMoon size={18} strokeWidth={1.75} aria-hidden /> Light or dark
          </button>
        </aside>

        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 md:pb-12 md:pt-6">
          <PreviewBar />
          {children}
        </main>

        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href} href={href} aria-current={path === href ? "page" : undefined}
              className="grid min-h-16 place-content-center justify-items-center gap-1 text-[13px] text-muted aria-[current]:font-medium aria-[current]:text-accent"
            >
              <Icon size={21} strokeWidth={1.75} aria-hidden /> {label}
            </Link>
          ))}
          <button type="button" onClick={toggleTheme} className="grid min-h-16 place-content-center justify-items-center gap-1 text-[13px] text-muted">
            <SunMoon size={21} strokeWidth={1.75} aria-hidden /> Theme
          </button>
        </nav>
      </div>
    </AppStateProvider>
  );
}

/** Phase 1 only: lets a reviewer see both states of the app. */
function PreviewBar() {
  const { duringRamadan, showRamadan } = useAppState();
  return (
    <div className="mb-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted">
      <p>Design preview with sample data. Changes reset on reload.</p>
      <Segmented
        label="Preview date" value={duringRamadan ? "during" : "now"}
        options={[{ value: "now", label: "Today" }, { value: "during", label: "During Ramadan" }]}
        onChange={(v) => showRamadan(v === "during")}
      />
    </div>
  );
}
