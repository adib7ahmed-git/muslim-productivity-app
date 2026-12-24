"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CIRCLES } from "@/components/shell/nav";
import { useAppState } from "@/state/app-state";
import { useCircles } from "@/state/circles";

/** One line on Today, and only while a Circle has something open. */
export function CircleLine() {
  const { mode } = useAppState();
  const { data } = useCircles(mode === "own");
  if (!data || mode !== "own") return null;
  const due = data.muted.includes("reminders") ? [] : data.circles.filter((c) => c.due > 0), open = due.reduce((sum, c) => sum + c.due, 0), invited = data.invitations.length;
  if (!open && !invited) return null;
  return (
    <Link href={!invited && due.length === 1 ? `${CIRCLES.href}/${due[0].id}` : CIRCLES.href} className="flex min-h-13 items-center justify-between gap-4 border-t border-line font-medium transition-colors hover:text-accent">
      Circles
      <span className="ml-auto text-support font-normal text-muted">{invited ? (invited === 1 ? "One invitation" : `${invited} invitations`) : open === 1 ? "One check-in open" : `${open} check-ins open`}</span>
      <ChevronRight size={18} aria-hidden className="text-muted" />
    </Link>
  );
}
