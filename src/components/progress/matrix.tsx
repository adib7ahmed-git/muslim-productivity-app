import { cx } from "@/components/ui";
import { formatDate, type DateKey } from "@/lib/dates";
import type { Track } from "@/lib/tracking";

/**
 * Practices by day. The darker the cell, the more was done; a small dot means the
 * practice did not apply. Each row ends with its own total, so colour is never needed alone.
 */
export function Matrix({ tracks, days, today, from, caption }: { tracks: Track[]; days: DateKey[]; today: DateKey; from: DateKey; caption: string }) {
  const dense = days.length > 7;
  return (
    <table className="w-full table-fixed border-separate border-spacing-y-1.5">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-[13px] text-muted">
          <th scope="col" className="w-[34%] text-left font-normal sm:w-[30%]"><span className="sr-only">Practice</span></th>
          {days.map((d, i) => (
            <th key={d} scope="col" aria-label={formatDate(d, { weekday: "long", day: "numeric", month: "long" })} className={cx("pb-1 font-normal", d === today && "font-semibold text-ink")}>
              {dense ? (i % 7 === days.length % 7 - 1 || d === today ? formatDate(d, { day: "numeric" }) : "") : formatDate(d, { weekday: "narrow" })}
            </th>
          ))}
          <th scope="col" className="w-9 pb-1 sm:w-14 text-right font-normal">Days</th>
        </tr>
      </thead>
      <tbody>
        {tracks.map((track) => {
          const values = days.map((d) => (d < from || d > today ? null : track.on(d)));
          const complete = values.filter((v) => v === 1).length;
          return (
            <tr key={track.id}>
              <th scope="row" className="break-words pr-2 text-left text-sm font-normal leading-tight sm:pr-3 sm:text-[15px] sm:leading-tight">{track.label}</th>
              {values.map((v, i) => {
                const state = v === null ? "not tracked" : v === 1 ? "complete" : v === 0 ? "open" : `${Math.round(v * 100)}%`;
                return (
                  <td key={days[i]} title={`${track.label}, ${formatDate(days[i], { weekday: "short", day: "numeric", month: "short" })}: ${state}`} className={dense ? "px-px" : "px-0.5 sm:px-1"}>
                    <span className="sr-only">{state}</span>
                    {v === null
                      ? <span aria-hidden className="mx-auto block size-1 rounded-full bg-track" />
                      : <span aria-hidden className={cx("relative block overflow-hidden bg-track", dense ? "h-6 rounded-[3px]" : "h-6 rounded-md")}>
                          <span className="absolute inset-0 bg-accent transition-opacity duration-500" style={{ opacity: v === 1 ? 1 : v * 0.7 }} />
                        </span>}
                  </td>
                );
              })}
              <td className="text-right text-[15px]">{complete}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
