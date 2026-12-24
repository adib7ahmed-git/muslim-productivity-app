import { Mark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui";

/** The shape of the day, while an account opens for the first time on a device. */
export function ShellSkeleton() {
  return (
    <div role="status" className="mx-auto max-w-5xl px-page pt-[max(1.25rem,env(safe-area-inset-top))]">
      <span className="sr-only">Opening your account</span>
      <Mark className="w-9 text-accent" />
      <Skeleton className="mt-8 h-8 w-56" />
      <Skeleton className="mt-3 h-5 w-40" />
      <Skeleton className="mt-8 h-64 rounded-group" />
      <div className="mt-section grid gap-section md:grid-cols-2">
        <Skeleton className="h-48 rounded-group" />
        <Skeleton className="h-48 rounded-group" />
      </div>
    </div>
  );
}
