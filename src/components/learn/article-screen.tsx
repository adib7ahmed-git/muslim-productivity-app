"use client";

import Link from "next/link";
import { useState } from "react";
import { flushSync } from "react-dom";
import { ChevronDown, ChevronRight, List } from "lucide-react";
import { cx, Drop, Group, inset, Notice, Panel, Row, Section, segment, Sheet, SourceLink } from "@/components/ui";
import { minutes, pieces, sectionsAt } from "@/lib/learn/article";
import { CATEGORIES, SECTIONS, type Article, type Block, type Level, type Position, type School, type SectionKind, type Standing } from "@/lib/learn/types";
import { PassageSheet } from "./passage-sheet";
import { Arabic } from "./quote";
import { useLevel } from "./use-level";

const LEVEL_NAMES: Record<Level, string> = { simple: "Simple", detailed: "Detailed", classical: "Classical" };
const STANDINGS: Record<Standing, string> = { agreed: "Agreed", majority: "View of the majority", disputed: "Scholars differ" };
const SCHOOLS: Record<School, string> = { hanafi: "Hanafi", maliki: "Maliki", shafii: "Shafi'i", hanbali: "Hanbali" };
const reading = "max-w-[68ch] text-pretty text-reading";

const day = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function ArticleScreen({ article }: { article: Article }) {
  const { topic, passages, works, scholars, related, review } = article;
  const [level, setLevel] = useLevel();
  const [open, setOpen] = useState<string>();
  const [contents, setContents] = useState(false);
  const sections = sectionsAt(topic, level);
  const names: [string, string][] = [...sections.map((s): [string, string] => [s.kind, SECTIONS[s.kind]]), ["sources", "Sources"]];

  /** Changes the depth and stays at the section that is being read. */
  function change(next: Level) {
    const here = [...document.querySelectorAll<HTMLElement>("[data-part]")].find((e) => e.getBoundingClientRect().bottom > 96);
    const before = here?.getBoundingClientRect().top ?? 0, id = here?.dataset.part;
    flushSync(() => setLevel(next));
    const after = id && document.querySelector(`[data-part="${id}"]`)?.getBoundingClientRect().top;
    if (before < 96 && typeof after === "number") scrollBy({ top: after - before, behavior: "instant" });
  }

  const list = (tone: string, onGo?: () => void) => (
    <ol className="grid">
      {names.map(([id, name]) => (
        <li key={id}>
          <button
            type="button" className={cx("min-h-control w-full rounded-cell text-left transition-colors hover:text-accent", tone)}
            onClick={() => { flushSync(() => onGo?.()); document.getElementById(`${id}-title`)?.scrollIntoView({ block: "start" }); }}
          >
            {name}
          </button>
        </li>
      ))}
    </ol>
  );

  return (
    <article>
      <header className="max-w-[68ch]" data-part="top">
        <p className="text-support text-muted"><Link href="/learn" className="underline decoration-field/60 underline-offset-4 hover:decoration-current">Learn</Link> · {CATEGORIES[topic.category]}</p>
        <h1 className="mt-2 text-title">{topic.title}</h1>
        <p className="mt-2 text-pretty text-lead text-muted">{topic.question}</p>
        <p className="mt-3 text-support text-muted">
          {minutes(topic, level, passages)} min read{review && <> · Reviewed by {review.reviewer}, {review.credentials}, on {day(review.on)}</>}
        </p>
        {!review && <Notice className="mt-4">This is a draft and is not public. No scholar has reviewed it, and its quotations and draft translations still have to be compared with their sources.</Notice>}
      </header>

      <div className="pointer-events-none sticky top-0 z-10 mt-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="glass pointer-events-auto relative flex max-w-[30rem] rounded-full p-1">
          <Drop className="inset-y-1 bg-glass-thumb" />
          <div role="group" aria-label="Depth" className="contents">
            {(Object.keys(LEVEL_NAMES) as Level[]).map((l) => (
              <button key={l} type="button" aria-pressed={l === level} onClick={() => change(l)} className={cx(segment, "px-1 sm:px-3", l === level ? "text-accent dark:text-ink" : "text-ink")}>{LEVEL_NAMES[l]}</button>
            ))}
          </div>
          <button type="button" aria-label="Contents" data-tip="Contents" onClick={() => setContents(true)} className="grid min-h-[calc(var(--control)-0.25rem)] w-11 shrink-0 place-items-center rounded-full text-ink @4xl:hidden"><List size={18} aria-hidden /></button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 items-start gap-x-14 @4xl:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="grid min-w-0 max-w-[68ch] grid-cols-1 gap-10">
          <Panel className="px-5 py-6 sm:px-7" aria-labelledby="answer-title">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="answer-title" className="text-heading">The short answer</h2>
              <span className="text-support text-panel-muted">{STANDINGS[topic.answer.standing]}</span>
            </div>
            <p className="mt-3 text-pretty text-reading"><Words text={topic.answer.text} article={article} onRefer={setOpen} /></p>
          </Panel>

          {sections.map(({ kind, blocks }) => (
            <div key={kind} data-part={kind}>
              <Part id={kind} title={SECTIONS[kind]}>
                <Blocks blocks={blocks} kind={kind} article={article} onRefer={setOpen} />
              </Part>
            </div>
          ))}

          <div data-part="sources">
            <Part id="sources" title="Sources">
              <Group className="divide-y divide-line">
                {Object.values(works).map((w) => {
                  const author = w.author && scholars[w.author];
                  return <Row key={w.id} label={<SourceLink label={w.title} url={w.url} />} hint={<>{author && <>{author.name}, died {author.died_ah} AH / {author.died_ce} CE. </>}{w.edition}</>} />;
                })}
              </Group>
            </Part>
          </div>

          {related.length > 0 && (
            <Section id="related" title="Read next">
              <Group className="divide-y divide-line overflow-hidden">
                {related.map((t) => <Link key={t.slug} href={`/learn/${t.slug}`} className={cx("flex min-h-row items-center justify-between gap-4 py-3 hover:bg-fill/60", inset)}>{t.title}<ChevronRight size={18} aria-hidden className="shrink-0 text-muted" /></Link>)}
              </Group>
            </Section>
          )}
          <p className="text-pretty text-support text-muted">This article explains and does not give rulings. For a decision about your own life, ask a scholar you trust.</p>
        </div>

        <nav aria-label="Contents" className="sticky top-24 hidden @4xl:block">
          <p className="mb-1 text-meta text-muted">In this article</p>
          {list("text-support text-muted")}
        </nav>
      </div>

      {contents && <Sheet title="Contents" onClose={() => setContents(false)}>{list("text-body", () => setContents(false))}</Sheet>}
      {open && passages[open] && <PassageSheet passage={passages[open]} article={article} onClose={() => setOpen(undefined)} />}
    </article>
  );
}

/** A part of an article. Its name leaves room for the bar above when it is jumped to. */
function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} className="min-w-0">
      <h2 id={`${id}-title`} className="mb-3 scroll-mt-[calc(5rem+env(safe-area-inset-top))] text-lead font-semibold">{title}</h2>
      {children}
    </section>
  );
}

type Refers = { article: Article; onRefer: (passage: string) => void };

/** Our own words, with each reference in its place. */
function Words({ text, article, onRefer }: Refers & { text: string }) {
  return pieces(text).map((p, i) => p.passage
    ? <Reference key={i} id={p.passage} article={article} onRefer={onRefer} />
    : <span key={i}>{p.words}</span>);
}

function Reference({ id, article, onRefer }: Refers & { id: string }) {
  const passage = article.passages[id];
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => onRefer(id)} className="relative mx-0.5 inline-block max-w-full rounded-cell bg-ink/7 px-1.5 text-left align-baseline text-support leading-6 transition-colors after:absolute after:-inset-x-0.5 after:-inset-y-2 hover:bg-ink/12 in-[.on-panel]:bg-panel-fill in-[.on-panel]:hover:bg-panel-line">
      {passage?.label ?? id}
    </button>
  );
}

function Blocks({ blocks, kind, article, onRefer }: Refers & { blocks: Block[]; kind: SectionKind }) {
  const objections = blocks.filter((b) => b.type === "objection");
  return (
    <div className="grid grid-cols-1 gap-4">
      {blocks.map((b, i) => {
        if (b.type === "text") return <p key={i} className={reading}><Words text={b.text} article={article} onRefer={onRefer} /></p>;
        if (b.type === "quote") return <Quote key={i} block={b} article={article} onRefer={onRefer} />;
        if (b.type === "positions") return <Positions key={i} items={b.items} article={article} onRefer={onRefer} />;
        return null;
      })}
      {objections.length > 0 && (
        <Group className="divide-y divide-line">
          {objections.map((o) => (
            // The shared name keeps one open at a time.
            <details key={o.objection} name={`${kind}-objections`} className="group">
              <summary className={cx("flex min-h-row list-none items-center justify-between gap-4 py-3 font-medium [&::-webkit-details-marker]:hidden", inset)}>
                {o.objection}<ChevronDown size={18} aria-hidden className="shrink-0 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className={cx("pb-5 text-pretty text-reading", inset)}><Words text={o.response} article={article} onRefer={onRefer} /></p>
            </details>
          ))}
        </Group>
      )}
    </div>
  );
}

/** Someone's exact words. The original comes first, then a translation. */
function Quote({ block, article, onRefer }: Refers & { block: Extract<Block, { type: "quote" }> }) {
  const passage = article.passages[block.passage];
  const { arabic, translation } = block.excerpt ?? passage;
  return (
    <Group className={cx("py-5", inset)}>
      <figure>
        <blockquote>
          <Arabic large>{arabic}</Arabic>
          {translation && <p className="mt-3 text-pretty text-reading">{translation}</p>}
        </blockquote>
        <figcaption className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-support text-muted">
          <Reference id={block.passage} article={article} onRefer={onRefer} />
          {passage.gradings.map((g) => <span key={g.by}>{g.grade}</span>)}
          {passage.translator?.startsWith("NIYYAH") && <span>Draft translation</span>}
        </figcaption>
      </figure>
    </Group>
  );
}

/** Who holds what, one below the other and in our own words, so that no view stands out. */
function Positions({ items, article, onRefer }: Refers & { items: Position[] }) {
  return (
    <Group className="divide-y divide-line">
      {items.map((p) => {
        const scholar = p.scholar ? article.scholars[p.scholar] : null;
        const about = [p.school && SCHOOLS[p.school], scholar && `died ${scholar.died_ah} AH / ${scholar.died_ce} CE`, p.standing !== "disputed" && STANDINGS[p.standing]].filter(Boolean);
        return (
          <div key={p.holder} className={cx("py-4", inset)}>
            <h3 className="text-heading">{p.holder}</h3>
            {about.length > 0 && <p className="text-support text-muted">{about.join(" · ")}</p>}
            <p className="mt-2 text-pretty text-reading"><Words text={p.text} article={article} onRefer={onRefer} /></p>
          </div>
        );
      })}
    </Group>
  );
}
