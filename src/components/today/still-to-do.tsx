"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { pageWord } from "@/components/quran/quran-section";
import { CheckRow, cx, Group, inset, Ring, Section, textAction, useToast } from "@/components/ui";
import { leftToday, type Left } from "@/lib/tracking";
import { useAppState } from "@/state/app-state";

/** At most three things, one of each kind before a second of any. The rest is behind one button. */
const FEW = 3;

export function StillToDo({ showAll }: { showAll: () => void }) {
  const { data, today, updateGoal, updateLog } = useAppState();
  const toast = useToast();
  const left = leftToday(data, today);

  function tick(item: Left) {
    const set = (done: boolean) => item.kind === "goal" ? updateGoal(item.id, { done }) : updateLog(today, (l) => ({ habits: { ...l.habits, [item.id]: done } }));
    set(true);
    toast(`Done: ${item.label}`, () => set(false));
  }

  return (
    <Section id="left" title={left.length ? "Still to do" : "All done for today, alhamdulillah"}>
      {left.length > 0 && (
        <Group className="divide-y divide-line overflow-hidden">
          {left.slice(0, FEW).map((item) => !item.count ? (
            <CheckRow key={item.id} on={false} onChange={() => tick(item)}>{item.label}</CheckRow>
          ) : (
            <Link key={item.id} href={item.kind === "quran" ? "/quran" : "/dhikr"} className={cx("flex min-h-row items-center gap-3 py-2 transition-colors hover:bg-fill/50 focus-visible:-outline-offset-2", inset)}>
              <Ring percent={(item.count.done / item.count.target) * 100} stroke={5} className="size-6" />
              <span className="min-w-0 flex-1 break-words">{item.label}</span>
              <span className="shrink-0 text-support tabular-nums text-muted">{item.count.done} of {item.count.target}{item.kind === "quran" && ` ${pageWord(item.count.target)}`}</span>
              <ChevronRight size={16} aria-hidden className="-mr-1 shrink-0 text-muted" />
            </Link>
          ))}
        </Group>
      )}
      <div className="mt-3 flex justify-between gap-6">
        <button type="button" aria-expanded={false} onClick={showAll} className={cx(textAction, "my-0")}>Show everything{left.length > FEW && ` (${left.length} left)`}</button>
        <Link href="/goals" className={cx(textAction, "my-0")}>Add a goal</Link>
      </div>
    </Section>
  );
}
