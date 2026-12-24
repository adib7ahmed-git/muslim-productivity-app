"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, LocateFixed, Minus, Plus } from "lucide-react";
import { Button, Field, IconButton, Input, Notice, Segmented, Select, Skeleton } from "@/components/ui";
import { findCities, MAX_ADJUST, METHODS, nearestCity, readCities, suggestedMethod, type City, type CityFile, type Method, type Place } from "@/lib/prayer-times";
import { PRAYERS } from "@/lib/progress";
import { setPrayerSettings, usePrayerSettings } from "@/state/prayer-settings";

let loading: Promise<City[]> | null = null;
/** Fetched the first time someone chooses a city, and kept while the app is open. */
const loadCities = () => (loading ??= fetch("/data/cities.json")
  .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<CityFile>; })
  .then(readCities)
  .catch((e) => { loading = null; throw e; }));

const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const countries = new Intl.DisplayNames(["en"], { type: "region" });
/** The country is left off where it is disputed. */
const whereabouts = (c: City) => [c.region, c.name === "Jerusalem" ? "" : countries.of(c.country)].filter(Boolean).join(", ");

/** Where the person is and how their mosque calculates. Every change is saved at once. */
export function PrayerTimesForm({ startOpen = false }: { startOpen?: boolean }) {
  const settings = usePrayerSettings();
  const [choosing, setChoosing] = useState(startOpen);

  function choose(place: Place) {
    // Someone who has set a method keeps it when they travel.
    setPrayerSettings({ asr: "standard", adjust: {}, method: suggestedMethod(place.country), ...settings, place });
    setChoosing(false);
  }

  if (choosing) return <ChoosePlace onChoose={choose} onCancel={settings || !startOpen ? () => setChoosing(false) : undefined} />;
  if (!settings) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-muted">Choose a city to see today&apos;s prayer times.</p>
        <Button tone="quiet" onClick={() => setChoosing(true)}>Set my city</Button>
      </div>
    );
  }
  const { place, method, asr, adjust } = settings;
  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 break-words text-heading">{place.name}</p>
        <Button tone="quiet" onClick={() => setChoosing(true)}>Change city</Button>
      </div>
      <Field label="Calculation method">
        <Select value={method} onChange={(e) => setPrayerSettings({ ...settings, method: e.target.value as Method })}>
          {Object.entries(METHODS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
      </Field>
      <div className="grid gap-1.5 text-support text-muted">
        Asr
        <Segmented label="Asr" value={asr} onChange={(v) => setPrayerSettings({ ...settings, asr: v })} options={[{ value: "standard", label: "Standard" }, { value: "hanafi", label: "Hanafi, later" }]} />
      </div>
      <details className="group">
        <summary className="flex min-h-11 list-none items-center gap-2 rounded-cell font-medium text-accent [&::-webkit-details-marker]:hidden"><ChevronDown size={16} aria-hidden className="transition-transform group-open:rotate-180" /> Match my mosque to the minute</summary>
        <ul className="mt-1 divide-y divide-line">
          {PRAYERS.map((p) => {
            const n = adjust[p] ?? 0;
            const change = (by: number) => setPrayerSettings({ ...settings, adjust: { ...adjust, [p]: n + by } });
            return (
              <li key={p} className="flex min-h-row items-center justify-between gap-3">
                <span>{p}</span>
                <span className="flex items-center gap-1">
                  <IconButton aria-label={`${p} one minute earlier`} disabled={n <= -MAX_ADJUST} onClick={() => change(-1)}><Minus size={16} aria-hidden /></IconButton>
                  <span aria-live="polite" className="w-16 text-center text-support tabular-nums">{n > 0 ? "+" : ""}{n} min</span>
                  <IconButton aria-label={`${p} one minute later`} disabled={n >= MAX_ADJUST} onClick={() => change(1)}><Plus size={16} aria-hidden /></IconButton>
                </span>
              </li>
            );
          })}
        </ul>
      </details>
      <p className="text-support text-muted">Times are calculated and can differ from your mosque&apos;s by a few minutes. {Math.abs(place.lat) > 48 && "This far from the equator, mosques follow different rules for Fajr and Isha in summer, so those two can differ by much more. "}Your location stays on this device.</p>
    </div>
  );
}

function ChoosePlace({ onChoose, onCancel }: { onChoose: (place: Place) => void; onCancel?: () => void }) {
  const [cities, setCities] = useState<City[] | "loading" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState<"asking" | "failed" | null>(null);

  useEffect(() => {
    let here = true;
    loadCities().then((c) => { if (here) setCities(c); }, () => { if (here) setCities("failed"); });
    return () => { here = false; };
  }, [attempt]);

  const ready = Array.isArray(cities) ? cities : null;
  const found = useMemo(() => (ready ? findCities(ready, query, deviceZone()) : []), [ready, query]);

  function locate() {
    setLocating("asking");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        // About a kilometre is exact enough, so nothing finer is kept.
        const lat = Number(coords.latitude.toFixed(2)), lng = Number(coords.longitude.toFixed(2));
        const near = nearestCity(await loadCities().catch(() => []), lat, lng);
        onChoose({ name: near?.name ?? "My location", country: near?.country, lat, lng, timeZone: deviceZone() });
      },
      () => setLocating("failed"),
      { timeout: 15_000, maximumAge: 600_000 },
    );
  }

  return (
    <div className="grid gap-3">
      <Field label="City">
        <Input type="search" autoComplete="off" spellCheck={false} placeholder="Search for a city" value={query} onChange={(e) => setQuery(e.target.value)} enterKeyHint="search"
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (query.trim() && found[0]) onChoose(found[0]); } }} />
      </Field>
      {cities === "loading" && <div role="status" className="grid gap-3 py-2"><span className="sr-only">Loading cities</span><Skeleton className="h-5 w-40" /><Skeleton className="h-5 w-56" /><Skeleton className="h-5 w-48" /></div>}
      {cities === "failed" && (
        <Notice tone="warning" role="alert" action={<Button tone="quiet" className="bg-raised" onClick={() => { setCities("loading"); setAttempt(attempt + 1); }}>Try again</Button>}>The list of cities did not load.</Notice>
      )}
      {ready && (
        <div>
          <p role="status" className="text-support text-muted">
            {found.length ? (query.trim() ? "Choose your city" : "In your time zone") : query.trim() ? "No city by that name. Try a larger one nearby." : "Type the name of your city."}
          </p>
          <ul className="mt-1">
            {found.map((c) => (
              <li key={`${c.lat},${c.lng},${c.name}`}>
                <button type="button" onClick={() => onChoose({ name: c.name, country: c.country, lat: c.lat, lng: c.lng, timeZone: c.timeZone })}
                  className="-mx-2 flex min-h-row w-[calc(100%+1rem)] flex-wrap items-baseline gap-x-2 rounded-control px-2 py-2.5 text-left transition-colors hover:bg-fill">
                  <span className="font-medium">{c.name}</span><span className="text-support text-muted">{whereabouts(c)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button tone="quiet" disabled={locating === "asking"} onClick={locate}><LocateFixed size={16} aria-hidden /> {locating === "asking" ? "Finding you" : "Use my location"}</Button>
        {onCancel && <Button tone="quiet" onClick={onCancel}>Cancel</Button>}
      </div>
      {locating === "failed" && <p role="alert" className="text-support text-muted">Your device did not share a location. Search for your city instead.</p>}
      <p className="text-support text-muted">Your location stays on this device. City data from <a href="https://www.geonames.org" target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4">GeoNames</a>.</p>
    </div>
  );
}
