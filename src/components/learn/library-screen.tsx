"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { Button, cx, Empty, Fold, Group, Input, inset, Notice, PageHeader, Section, Select } from "@/components/ui";
import { partName, unfinished } from "@/lib/learn/reading";
import { search } from "@/lib/learn/search";
import { CATEGORIES, type Category, type TopicSummary } from "@/lib/learn/types";
import { useReading } from "@/state/reading";
import { prefer } from "./use-level";

const link = cx("flex items-center gap-4 py-4 transition-colors hover:bg-fill/60", inset);

/** Every subject, and the articles there are. Nothing is listed that cannot be read. */
export function LibraryScreen({ topics }: { topics: (TopicSummary & { draft: boolean })[] }) {
  const marks = useReading(topics.length > 0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Category | "saved" | "">("");
  const categories = Object.keys(CATEGORIES) as Category[];
  const written = categories.filter((c) => topics.some((t) => t.category === c));
  const coming = categories.filter((c) => !written.includes(c));

  const looking = Boolean(query.trim() || filter);
  const found = search(topics, query).filter((t) => !filter || (filter === "saved" ? marks[t.slug]?.saved : t.category === filter));
  const next = looking ? undefined : unfinished(topics, marks);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Deeper Understanding">Important and difficult questions, explained from named sources.</PageHeader>
      {topics.length > 0 && (
        <div role="search" className="mt-5 flex flex-wrap gap-2">
          <span className="relative flex-[2_1_14rem]">
            <Search size={17} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input type="search" aria-label="Search articles" placeholder="Search" maxLength={80} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
          </span>
          <Select aria-label="Show" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="flex-[1_1_10rem]">
            <option value="">All subjects</option>
            <option value="saved">Saved</option>
            {written.map((c) => <option key={c} value={c}>{CATEGORIES[c]}</option>)}
          </Select>
        </div>
      )}
      <div className="mt-6 grid grid-cols-1 gap-section">
        {topics.length === 0 && (
          <Notice tone="quiet">The first articles are being written. Every article that explains is read by a qualified person before it appears here.</Notice>
        )}
        {next && (
          <Group className="overflow-hidden">
            <Link href={`/learn/${next.slug}?level=${marks[next.slug].level}#${marks[next.slug].part}-title`} onClick={() => prefer(marks[next.slug].level)} className={link}>
              <span className="min-w-0 flex-1">
                <span className="block text-support text-muted">Continue reading</span>
                <span className="block text-heading">{next.title}</span>
                {partName(marks[next.slug].part) && <span className="block text-support text-muted">{partName(marks[next.slug].part)}</span>}
              </span>
              <ChevronRight size={18} aria-hidden className="shrink-0 text-muted" />
            </Link>
          </Group>
        )}
        {looking && found.length === 0 && (
          <Group>
            <Empty action={<Button tone="quiet" onClick={() => { setQuery(""); setFilter(""); }}>Show all articles</Button>}>
              {filter === "saved" && !query.trim() ? "You have not saved an article yet. Save one from its page to find it here." : "No article matches that yet."}
            </Empty>
          </Group>
        )}
        {written.filter((c) => found.some((t) => t.category === c)).map((c) => (
          <Section key={c} id={c} title={CATEGORIES[c]}>
            <Group className="divide-y divide-line overflow-hidden">
              {found.filter((t) => t.category === c).map((t) => {
                const state = [marks[t.slug]?.saved && "Saved", marks[t.slug]?.finished && "Read"].filter(Boolean);
                return (
                  <Link key={t.slug} href={`/learn/${t.slug}`} className={link}>
                    <span className="min-w-0 flex-1">
                      <span className="block text-heading">{t.title}</span>
                      <span className="mt-1 block text-pretty text-support text-muted">{t.summary}</span>
                      {t.format === "sources" && <span className="mt-1 block text-support text-muted">Sources only, not reviewed by a scholar</span>}
                      {state.length > 0 && <span className="mt-1 block text-support text-accent">{state.join(" · ")}</span>}
                      {t.draft && <span className="mt-2 inline-block rounded-full bg-info-soft px-2.5 py-1 text-meta text-info">Draft, not public</span>}
                    </span>
                    <ChevronRight size={18} aria-hidden className="shrink-0 text-muted" />
                  </Link>
                );
              })}
            </Group>
          </Section>
        ))}
        {!looking && coming.length > 0 && (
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
