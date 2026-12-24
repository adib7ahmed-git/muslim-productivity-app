import { SourceLink } from "@/components/ui";
import { reflectionFor } from "@/lib/content";
import { daysBetween, type DateKey } from "@/lib/dates";

/** One sourced line to close the briefing. It changes with the day. */
export function DailyReflection({ date }: { date: DateKey }) {
  const { text, ask, source } = reflectionFor(daysBetween("2026-01-01", date));
  return (
    <figure aria-label="Reflection for today" className="mt-section rounded-group bg-accent-soft px-5 py-7 sm:px-8 sm:py-9">
      <blockquote className="max-w-[44ch] text-pretty text-[1.375rem] font-medium leading-snug tracking-[-0.02em] text-accent sm:text-[1.625rem]">“{text}”</blockquote>
      <figcaption className="mt-3 text-support text-muted">
        <SourceLink {...source} />
        <p className="mt-5 text-body text-ink">{ask}</p>
      </figcaption>
    </figure>
  );
}
