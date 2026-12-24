"use client";

import { Sheet } from "@/components/ui";
import { usePrayerSettings } from "@/state/prayer-settings";
import { PrayerTimesForm } from "./prayer-times-form";

export function PrayerTimesSheet({ onClose }: { onClose: () => void }) {
  const settings = usePrayerSettings();
  return <Sheet title="Prayer times" onClose={onClose}><PrayerTimesForm startOpen={!settings} /></Sheet>;
}
