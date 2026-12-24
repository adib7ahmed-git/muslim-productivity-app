import { SourceLink } from "@/components/ui";
import { reflectionFor } from "@/lib/content";
import { daysBetween, type DateKey } from "@/lib/dates";

/** One sourced line to close the briefing. It changes with the day. */
export function DailyReflection({ date }: { date: DateKey }) {
  const { text, ask, source } = reflectionFor(daysBetween("2026-01-01", date));
  return (
    <figure aria-label="Reflection for today" className="mt-14 border-t border-line pt-8 sm:pt-10">
      <blockquote className="max-w-[36ch] text-balance text-[clamp(1.45rem,1.2rem+1.1vw,2.1rem)] font-medium leading-[1.25] tracking-[-0.025em] text-accent">“{text}”</blockquote>
      <figcaption className="mt-4 text-[15px] text-muted">
        <SourceLink {...source} />
        <p className="mt-4 text-base text-ink">{ask}</p>
      </figcaption>
    </figure>
  );
}
