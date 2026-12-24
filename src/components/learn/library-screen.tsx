import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cx, Fold, Group, inset, Notice, PageHeader, Section } from "@/components/ui";
import { CATEGORIES, type Category, type TopicSummary } from "@/lib/learn/types";

/** Every subject, and the articles there are. Nothing is listed that cannot be read. */
export function LibraryScreen({ topics }: { topics: (TopicSummary & { draft: boolean })[] }) {
  const categories = Object.keys(CATEGORIES) as Category[];
  const written = categories.filter((c) => topics.some((t) => t.category === c));
  const coming = categories.filter((c) => !written.includes(c));
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Deeper Understanding">Important and difficult questions, explained from named sources.</PageHeader>
      <div className="mt-6 grid grid-cols-1 gap-section">
        {topics.length === 0 && (
          <Notice tone="quiet">The first articles are being written and reviewed. Each one is read by a qualified person before it appears here.</Notice>
        )}
        {written.map((c) => (
          <Section key={c} id={c} title={CATEGORIES[c]}>
            <Group className="divide-y divide-line overflow-hidden">
              {topics.filter((t) => t.category === c).map((t) => (
                <Link key={t.slug} href={`/learn/${t.slug}`} className={cx("flex items-center gap-4 py-4 transition-colors hover:bg-fill/60", inset)}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-heading">{t.title}</span>
                    <span className="mt-1 block text-pretty text-support text-muted">{t.summary}</span>
                    {t.draft && <span className="mt-2 inline-block rounded-full bg-info-soft px-2.5 py-1 text-meta text-info">Draft, not public</span>}
                  </span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-muted" />
                </Link>
              ))}
            </Group>
          </Section>
        ))}
        {coming.length > 0 && (
          <Group className="overflow-hidden">
            <Fold id="coming" title={written.length ? "More subjects, in preparation" : "Subjects in preparation"} note={coming.length}>
              <ul className={cx(inset, "grid gap-3 text-muted")}>{coming.map((c) => <li key={c}>{CATEGORIES[c]}</li>)}</ul>
            </Fold>
          </Group>
        )}
      </div>
    </div>
  );
}
