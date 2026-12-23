import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";

/** The quiet page that account forms sit on. */
export function Frame({ title, children, lead }: { title: string; lead?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-10 pt-[max(1.5rem,env(safe-area-inset-top))] sm:pt-14">
      <Link href="/" aria-label="NIYYAH home" className="flex min-h-11 w-fit items-center rounded text-accent"><Wordmark className="h-9" /></Link>
      <h1 className="mt-14 text-[clamp(1.85rem,1.4rem+2vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.03em]">{title}</h1>
      {lead && <p className="mt-3 text-muted">{lead}</p>}
      {children}
    </main>
  );
}
