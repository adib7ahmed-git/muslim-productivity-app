import { pieces } from "@/lib/learn/article";
import type { Article } from "@/lib/learn/types";

export type Refers = { article: Article; onRefer: (passage: string) => void };

/** Our own words, with each reference in its place. */
export function Words({ text, article, onRefer }: Refers & { text: string }) {
  return pieces(text).map((p, i) => p.passage
    ? <Reference key={i} id={p.passage} article={article} onRefer={onRefer} />
    : <span key={i}>{p.words}</span>);
}

export function Reference({ id, article, onRefer }: Refers & { id: string }) {
  const passage = article.passages[id];
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => onRefer(id)} className="relative mx-0.5 inline-block max-w-full rounded-cell bg-ink/7 px-1.5 text-left align-baseline text-support leading-6 transition-colors after:absolute after:-inset-x-0.5 after:-inset-y-2 hover:bg-ink/12 in-[.on-panel]:bg-panel-fill in-[.on-panel]:hover:bg-panel-line">
      {passage?.label ?? id}
    </button>
  );
}
