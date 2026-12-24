"use client";

import Link from "next/link";
import { useState } from "react";
import { AccountSection } from "@/components/account/account-section";
import { Wordmark } from "@/components/brand/logo";
import { CircleChoices } from "@/components/circles/circle-choices";
import { PRIVACY } from "@/components/shell/nav";
import { PrayerTimesForm } from "@/components/prayer-times/prayer-times-form";
import { QuranTarget } from "@/components/quran/quran-section";
import { Button, Confirm, cx, Fold, Group, Input, inset, PageHeader, Row, Section, Segmented, Select, Switch, textAction } from "@/components/ui";
import { formatDate, hijriDate } from "@/lib/dates";
import { isSolid, savedTheme, setSolid, setTheme, type Theme } from "@/lib/theme";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";
import { usePrayerSettings } from "@/state/prayer-settings";

const LOOKS: { value: Theme; label: string }[] = [{ value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }];
const SHIFTS = [-2, -1, 0, 1, 2];

export function SettingsScreen() {
  const { name, today, startedOn, hijriOffset, mode, update, setMode, eraseAll } = useAppState();
  const [theme, choose] = useState<Theme>(savedTheme);
  const [solid, solidify] = useState(isSolid);
  const { user } = useAccount();
  const city = usePrayerSettings()?.place.name;
  const [erasing, setErasing] = useState(false);
  const shown = name.trim();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Settings" />
      <div className="mt-6 grid grid-cols-1 gap-section">
        <Section id="you" title="You">
          <Group className="divide-y divide-line">
            <div className={cx("flex items-center gap-4 py-4", inset)}>
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-panel text-lead text-on-panel">{(shown || "N").slice(0, 1).toUpperCase()}</span>
              <div className="min-w-0">
                <p className="truncate text-heading">{shown || "Your profile"}</p>
                <p className="text-support text-muted">With NIYYAH since {formatDate(startedOn, { day: "numeric", month: "long", year: "numeric" })}</p>
              </div>
            </div>
            <Row label={<label htmlFor="name">Name</label>}>
              <Input id="name" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => update({ name: e.target.value })} className="sm:w-64" />
            </Row>
          </Group>
        </Section>

        <AccountSection />

        <Section id="app" title="The app">
          <Group className="divide-y divide-line overflow-hidden">
            <Row label="Daily Quran target" tight><QuranTarget bare /></Row>
            <Fold id="prayer-times" title="Prayer times" note={city ?? "No city yet"}><div className={inset}><PrayerTimesForm /></div></Fold>
            <Fold id="look" title="Appearance" note={LOOKS.find((l) => l.value === theme)!.label}>
              <Row label="Theme">
                <Segmented className="w-full sm:w-72" label="Appearance" value={theme} options={LOOKS} onChange={(t) => { choose(t); setTheme(t); }} />
              </Row>
              <Row label="Reduce transparency" hint="Solid bars, menus and sheets instead of glass" tight>
                <Switch on={solid} onChange={(on) => { solidify(on); setSolid(on); }}><span className="sr-only">Reduce transparency</span></Switch>
              </Row>
            </Fold>
            <Fold id="hijri" title="Hijri date" note={hijriDate(today, hijriOffset)}>
              <Row label={<label htmlFor="hijri-offset">Date today</label>} hint="Shift the calculated date to match moon sighting where you are">
                <Select id="hijri-offset" value={hijriOffset} onChange={(e) => update({ hijriOffset: Number(e.target.value) })} className="sm:w-64">
                  {SHIFTS.map((n) => <option key={n} value={n}>{hijriDate(today, n)}{n === 0 ? " (calculated)" : ""}</option>)}
                </Select>
              </Row>
            </Fold>
            {user && mode === "own" && <Fold id="circles" title="Circles" note="Notifications and blocked people"><CircleChoices /></Fold>}
            <Fold id="data" title="Your data" note={mode === "sample" ? "Sample data" : user ? "In your account" : "On this device"}>
              <p className={cx(inset, "pb-1 text-support text-muted")}>{user ? "Everything you record is saved to your account, with a copy on this device so the app opens quickly. Signing out removes the copy." : "Everything you record is saved in this browser on this device only. Clearing your browsing data removes it."}</p>
              {mode === "own" && <Row label="Sample data" hint="See how the app looks after two months. Nothing you do there is saved."><Button tone="quiet" onClick={() => setMode("sample")}>Look at sample data</Button></Row>}
              {mode === "own" && <Row label="Erase everything" hint="Every record, goal and habit"><Button tone="quiet" className="text-danger" onClick={() => setErasing(true)}>Erase my data</Button></Row>}
            </Fold>
          </Group>
          {erasing && (
            <Confirm
              title="Erase your data?" action="Erase everything" keep="Keep my data" onClose={() => setErasing(false)}
              onConfirm={async () => ((await eraseAll()) ? "" : "We could not reach your account, so not everything was erased. Try again when you are connected.")}
            >
              <p>Every record, goal and habit {user ? "in your account, on every device," : "in this browser"} will be erased.{user && " You also leave your Circles, with everything you shared there."} This cannot be undone.</p>
            </Confirm>
          )}
        </Section>

        <footer className="grid justify-items-center gap-2 pt-4 text-center text-accent">
          <Wordmark className="h-8 w-21" />
          <p className="text-support text-muted">Live with intention.</p>
          <Link href={PRIVACY} className={cx(textAction, "my-0 text-support")}>Privacy policy</Link>
        </footer>
      </div>
    </div>
  );
}
