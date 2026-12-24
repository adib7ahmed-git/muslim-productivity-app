"use client";

import { Sheet, SourceLink } from "@/components/ui";
import type { Article, Passage } from "@/lib/learn/types";
import { Arabic } from "./quote";

/** Where words come from: the passage itself, who wrote, translated and graded it, and the way to the original. */
export function PassageSheet({ passage, article, onClose }: { passage: Passage; article: Article; onClose: () => void }) {
  const work = article.works[passage.work];
  const author = work.author ? article.scholars[work.author] : null;
  const facts: [string, React.ReactNode][] = [
    ["Where", passage.ref],
    ...(author ? [["Author", `${author.name}, died ${author.died_ah} AH / ${author.died_ce} CE`] as [string, string]] : []),
    ...(passage.translator ? [["English", passage.translator] as [string, string]] : []),
    ...passage.gradings.map((g): [string, string] => ["Grading", `${g.grade}, ${g.by}`]),
    ["Copy used", work.edition],
    ["Checked", passage.checked ? `By ${passage.checked.by} on ${passage.checked.on}, against ${passage.checked.against}` : "Not yet compared with the source by a person"],
  ];
  return (
    <Sheet title={work.title} onClose={onClose}>
      <Arabic>{passage.arabic}</Arabic>
      {passage.translation && <p className="mt-3 text-pretty text-body">{passage.translation}</p>}
      <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-4 text-support">
        {facts.map(([name, value]) => (
          <div key={name + value}>
            <dt className="text-meta text-muted">{name}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-support"><SourceLink label="Read it at the source" url={passage.url} /></p>
    </Sheet>
  );
}
