import Link from "next/link";
import { Mark, Wordmark } from "@/components/brand/logo";

/** The quiet page that account forms sit on, beside the brand where there is room. */
export function Frame({ title, children, lead }: { title: string; lead?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <aside className="on-panel hidden flex-col justify-between bg-panel p-12 text-on-panel lg:flex">
        <Mark className="w-14" />
        <p className="text-display">Live with intention.</p>
      </aside>
      <main className="mx-auto flex w-full max-w-md flex-col px-page pb-10 pt-[max(1.25rem,env(safe-area-inset-top))] lg:justify-center">
        <Link href="/" aria-label="NIYYAH home" className="flex min-h-11 w-fit items-center rounded-control text-accent"><Wordmark className="h-9 w-24" /></Link>
        <h1 className="mt-10 text-title">{title}</h1>
        {lead && <p className="mt-2 text-muted">{lead}</p>}
        {children}
      </main>
    </div>
  );
}
