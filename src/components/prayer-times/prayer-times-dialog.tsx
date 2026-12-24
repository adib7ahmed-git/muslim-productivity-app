"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { IconButton } from "@/components/ui";
import { usePrayerSettings } from "@/state/prayer-settings";
import { PrayerTimesForm } from "./prayer-times-form";

/** The browser's own dialog, which keeps focus inside and closes with Escape. */
export function PrayerTimesDialog({ onClose }: { onClose: () => void }) {
  const settings = usePrayerSettings();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref} aria-labelledby="prayer-times-title" onCancel={onClose}
      // A press on the dialog itself, outside its content, is a press on the backdrop.
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-auto max-h-[85dvh] w-[min(30rem,calc(100vw-2rem))] animate-enter overflow-y-auto overscroll-contain rounded-2xl bg-canvas p-0 text-ink backdrop:bg-black/45"
    >
      <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id="prayer-times-title" className="text-xl font-semibold tracking-[-0.02em]">Prayer times</h2>
          <IconButton aria-label="Close" onClick={onClose} className="-mr-2.5 -mt-1"><X size={19} aria-hidden /></IconButton>
        </div>
        <PrayerTimesForm startOpen={!settings} />
      </div>
    </dialog>
  );
}
