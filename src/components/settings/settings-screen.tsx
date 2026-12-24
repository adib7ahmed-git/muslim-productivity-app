"use client";

import { useState } from "react";
import { Wordmark } from "@/components/brand/logo";
import { PrayerTimesForm } from "@/components/prayer-times/prayer-times-form";
import { QuranTarget } from "@/components/quran/quran-section";
import { Button, cx, fieldClass, PageHeader, Section, Segmented } from "@/components/ui";
import { hijriDate } from "@/lib/dates";
import { savedTheme, setTheme, type Theme } from "@/lib/theme";
import { AccountSection } from "@/components/account/account-section";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";

const SHIFTS = [-2, -1, 0, 1, 2];

export function SettingsScreen() {
  const { name, today, hijriOffset, mode, update, setMode, eraseAll } = useAppState();
  const [theme, choose] = useState<Theme>(savedTheme);
  const { user } = useAccount();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const eraseEverything = async () => {
    setBusy(true);
    setFailed(!(await eraseAll()));
    setBusy(false);
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" />
      <div className="mt-8 grid gap-10">
        <Section id="you" title="You">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm text-muted">Name<input id="name" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => update({ name: e.target.value })} className={cx(fieldClass, "min-h-12")} /></label>
            <label className="grid gap-2 text-sm text-muted">Daily Quran target<QuranTarget className={cx(fieldClass, "min-h-12")} /></label>
          </div>
        </Section>

        <AccountSection />

        <Section id="look" title="Appearance">
          <Segmented label="Appearance" value={theme} options={[{ value: "system", label: "System" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} onChange={(t) => { choose(t); setTheme(t); }} />
        </Section>

        <Section id="prayer-times" title="Prayer times"><PrayerTimesForm /></Section>

        <Section id="hijri" title="Hijri date">
          <label className="grid gap-2 text-sm text-muted">
            Shift the calculated date to match moon sighting where you are
            <select id="hijri-offset" value={hijriOffset} onChange={(e) => update({ hijriOffset: Number(e.target.value) })} className={cx(fieldClass, "min-h-12")}>
              {SHIFTS.map((n) => <option key={n} value={n}>{hijriDate(today, n)}{n === 0 ? " (calculated)" : ""}</option>)}
            </select>
          </label>
        </Section>

        <Section id="data" title="Your data">
          <p className="max-w-[60ch] text-muted">{user ? "Everything you record is saved to your account, with a copy on this device so the app opens quickly. Signing out removes the copy." : "Everything you record is saved in this browser on this device only. Clearing your browsing data removes it."}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {mode === "own" && <Button tone="quiet" onClick={() => setMode("sample")}>Look at sample data</Button>}
            {mode === "own" && !confirming && <Button tone="quiet" onClick={() => setConfirming(true)}>Erase my data</Button>}
          </div>
          {confirming && (
            <div role="alert" className="mt-4 rounded-xl bg-sunken p-5">
              <p>Erase every record, goal and habit {user ? "in your account, on every device" : "in this browser"}? This cannot be undone.</p>
              {failed && <p className="mt-2 text-muted">We could not reach your account, so not everything was erased. Try again when you are connected.</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button disabled={busy} onClick={eraseEverything}>Erase everything</Button>
                <Button tone="quiet" disabled={busy} onClick={() => setConfirming(false)}>Keep my data</Button>
              </div>
            </div>
          )}
        </Section>

        <footer className="border-t border-line pt-6 text-accent">
          <Wordmark className="h-9" />
          <p className="mt-3 text-[15px] text-muted">Live with intention.</p>
        </footer>
      </div>
    </div>
  );
}
