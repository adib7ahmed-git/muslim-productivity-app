"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, buttonClass, Confirm, cx, Empty, Field, Group, Input, inset, Message, Notice, PageHeader, Row, Section, Segmented, Skeleton, SourceLink, textAction, useToast } from "@/components/ui";
import { citations } from "@/lib/learn/article";
import type { Article, LearnRole, Passage, Pending, Report } from "@/lib/learn/types";
import { createClient } from "@/lib/supabase/client";
import { ArticleScreen } from "./article-screen";
import { Arabic } from "./quote";
import { myRoles } from "./use-assistant";

/** Asks the server to change something. An empty string when it worked, otherwise what went wrong. */
async function act(body: object): Promise<string> {
  try {
    const response = await fetch("/api/learn/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const said = (await response.json()) as { error?: string };
    if (response.ok) return "";
    return said.error === "signed-out" ? "Sign in again to go on." : `Not saved: ${said.error ?? "something went wrong"}`;
  } catch {
    return "Not saved. Check your connection and try again.";
  }
}

type Loaded = { list: Pending[]; reports: Report[] };

/** Where an article goes from draft to live: a reviewer compares its passages and decides, and an editor publishes. */
export function ReviewScreen() {
  const [roles, setRoles] = useState<LearnRole[] | null>();
  const [loaded, setLoaded] = useState<Loaded>();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string>();

  const refresh = useCallback(async () => {
    const client = createClient();
    const [list, reports] = client ? await Promise.all([client.rpc("review_list"), client.rpc("open_reports")]) : [];
    if (!list || !reports || list.error || reports.error) return setFailed(true);
    setFailed(false);
    setLoaded({ list: list.data as Pending[], reports: reports.data as Report[] });
  }, []);
  useEffect(() => {
    let here = true;
    void myRoles().then((mine) => {
      if (!here) return;
      setRoles(mine);
      if (mine?.some((r) => r !== "tester")) void refresh();
    }, () => { if (here) setFailed(true); });
    return () => { here = false; };
  }, [refresh]);

  if (failed) return <Message title="This could not be opened" action={<Button onClick={() => location.reload()}>Try again</Button>}>Check your connection and try again.</Message>;
  if (roles === null) return <Message title="Sign in to review" action={<Link href="/sign-in" className={buttonClass()}>Sign in</Link>}>This page is for the people who review articles.</Message>;
  if (roles && !roles.some((r) => r !== "tester")) return <Message title="For reviewers" action={<Link href="/learn" className={buttonClass()}>Open the library</Link>}>Your account is not on the list of reviewers. The owner of NIYYAH can add it.</Message>;
  if (!roles || !loaded) return <div className="mx-auto grid max-w-2xl gap-6" aria-busy="true"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;

  const pending = loaded.list.find((p) => p.slug === open);
  if (pending) return <ReviewArticle key={`${pending.slug}-${pending.number}`} pending={pending} roles={roles} refresh={refresh} onBack={() => { setOpen(undefined); scrollTo(0, 0); }} />;
  return <ReviewList {...loaded} roles={roles} refresh={refresh} onOpen={(slug) => { setOpen(slug); scrollTo(0, 0); }} />;
}

function stateOf(p: Pending) {
  if (p.published === p.number) return "On the site";
  const before = p.published ? `Version ${p.published} is on the site. ` : "";
  if (p.format === "sources" && !p.decision) return `${before}Sources only, can be published without a review`;
  if (p.decision === "return") return `${before}Returned with a note`;
  if (p.decision === "approve") return `${before}Approved, not published yet`;
  return `${before}Waiting for a review, ${p.checked} of ${p.cited} passages checked`;
}

type Common = { roles: LearnRole[]; refresh: () => Promise<void> };

function ReviewList({ list, reports, roles, refresh, onOpen }: Loaded & Common & { onOpen: (slug: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const toast = useToast();

  async function load() {
    setBusy(true);
    const said = await act({ action: "load" });
    if (!said) { await refresh(); toast("The newest articles are here"); }
    setProblem(said);
    setBusy(false);
  }
  async function close(id: number) {
    const { error } = await createClient()!.rpc("close_report", { id });
    if (error) return setProblem("The report could not be closed. Try again in a moment.");
    await refresh();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Review" aside={roles.includes("editor") && <Button tone="quiet" disabled={busy} onClick={() => void load()}>{busy ? "Loading…" : "Load new articles"}</Button>}>
        Explained articles are public only after a reviewer approves them.
      </PageHeader>
      <div className="mt-6 grid grid-cols-1 gap-section">
        {problem && <Notice tone="warning" role="alert"><span className="whitespace-pre-line break-words">{problem}</span></Notice>}
        <Section id="articles" title="Articles">
          <Group className="divide-y divide-line overflow-hidden">
            {list.length === 0 && <Empty>No article has been loaded yet.</Empty>}
            {list.map((p) => (
              <button key={p.slug} type="button" onClick={() => onOpen(p.slug)} className={cx("flex min-h-row w-full items-center gap-4 py-3 text-left transition-colors hover:bg-fill/60", inset)}>
                <span className="min-w-0 flex-1">
                  <span className="block">{p.title}</span>
                  <span className="block text-support text-muted">{stateOf(p)}</span>
                </span>
                <ChevronRight size={18} aria-hidden className="shrink-0 text-muted" />
              </button>
            ))}
          </Group>
        </Section>
        {reports.length > 0 && (
          <Section id="reports" title="Reports from readers" aside={reports.length}>
            <Group className="divide-y divide-line">
              {reports.map((r) => (
                <div key={r.id} className={cx("py-4", inset)}>
                  <p className="text-support text-muted">{list.find((p) => p.slug === r.topic)?.title ?? r.topic} · {r.on}</p>
                  {r.note && <p className="mt-1 whitespace-pre-line break-words">{r.note}</p>}
                  {r.answer && (
                    <details className="mt-1">
                      <summary className="min-h-11 content-center text-accent">The question and the assistant&apos;s answer</summary>
                      <p className="break-words font-medium">{r.question}</p>
                      <p className="mt-2 whitespace-pre-line break-words text-support">{r.answer}</p>
                    </details>
                  )}
                  <button type="button" onClick={() => void close(r.id)} className={cx(textAction, "mt-0")}>Mark as handled</button>
                </div>
              ))}
            </Group>
          </Section>
        )}
      </div>
    </div>
  );
}

type Step = "read" | "passages" | "decide";

function ReviewArticle({ pending, roles, refresh, onBack }: Common & { pending: Pending; onBack: () => void }) {
  const [article, setArticle] = useState<Article>();
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState<Step>("read");
  const { slug, number } = pending;

  const reload = useCallback(async () => {
    const { data, error } = await createClient()!.rpc("review_article", { topic: slug, number });
    if (error || !data) setFailed(true);
    else setArticle(data as Article);
  }, [slug, number]);
  useEffect(() => { void Promise.resolve().then(reload); }, [reload]);

  return (
    <>
      <div className="mb-6 max-w-[68ch]">
        <button type="button" onClick={onBack} className={cx(textAction, "-ml-1 my-0 gap-1")}><ChevronLeft size={18} aria-hidden /> All articles</button>
        <Segmented
          label="Review" value={step} onChange={(next) => { setStep(next); scrollTo(0, 0); }} className="mt-2 max-w-[30rem]"
          options={[{ value: "read", label: "Read" }, { value: "passages", label: "Passages" }, { value: "decide", label: "Decide" }]}
        />
      </div>
      {failed ? <Notice tone="warning" role="alert">The article could not be opened. Go back and try again.</Notice>
        : !article ? <Skeleton className="h-64" />
        : step === "read" ? <ArticleScreen article={article} reviewing />
        : step === "passages" ? <Passages article={article} mayCheck={roles.includes("reviewer")} onChange={async () => { await Promise.all([reload(), refresh()]); }} />
        : <Decide pending={pending} roles={roles} refresh={async () => { await Promise.all([reload(), refresh()]); }} />}
    </>
  );
}

function Passages({ article, mayCheck, onChange }: { article: Article; mayCheck: boolean; onChange: () => Promise<void> }) {
  const passages = citations(article.topic).flatMap((id) => article.passages[id] ?? []);
  return (
    <div className="grid max-w-[68ch] grid-cols-1 gap-4">
      <div>
        <h1 className="text-title">{article.topic.title}</h1>
        <p className="mt-1 text-muted">{passages.filter((p) => p.checked).length} of {passages.length} passages compared with their source</p>
      </div>
      {passages.map((p) => <Compare key={p.id} passage={p} article={article} mayCheck={mayCheck} onChange={onChange} />)}
    </div>
  );
}

function Compare({ passage, article, mayCheck, onChange }: { passage: Passage; article: Article; mayCheck: boolean; onChange: () => Promise<void> }) {
  const work = article.works[passage.work];
  const [against, setAgainst] = useState(work.edition);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function check(copy: string) {
    setBusy(true);
    const said = await act({ action: "check", passage: passage.id, against: copy, arabic: passage.arabic, translation: passage.translation });
    if (!said) await onChange();
    setProblem(said);
    setBusy(false);
  }

  return (
    <Group className={cx("py-5", inset)}>
      <h2 className="text-heading">{passage.label}</h2>
      <p className="mt-0.5 text-support text-muted">{passage.ref}. <SourceLink label={work.title} url={passage.url} /></p>
      <div className="mt-3"><Arabic>{passage.arabic}</Arabic></div>
      {passage.translation && <p className="mt-3 text-pretty text-body">{passage.translation}</p>}
      {passage.translator && <p className="mt-2 text-support text-muted">English: {passage.translator}</p>}
      {passage.gradings.map((g) => <p key={g.by} className="text-support text-muted">Grading: {g.grade}, {g.by}</p>)}
      {passage.checked ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 text-support">
          <p>Checked by {passage.checked.by} on {passage.checked.on}, against {passage.checked.against}</p>
          {mayCheck && <Button tone="plain" disabled={busy} onClick={() => void check("")} className="-mr-4">Undo</Button>}
        </div>
      ) : mayCheck && (
        <form className="mt-4 grid gap-3" onSubmit={(e) => { e.preventDefault(); void check(against.trim()); }}>
          <Field label="The copy you compared it with"><Input value={against} maxLength={300} onChange={(e) => setAgainst(e.target.value)} /></Field>
          <Button type="submit" tone="quiet" disabled={busy || !against.trim()} className="justify-self-start">The Arabic, the English and the place are right</Button>
        </form>
      )}
      {problem && <Notice tone="warning" role="alert" className="mt-3">{problem}</Notice>}
    </Group>
  );
}

function Decide({ pending: p, roles, refresh }: Common & { pending: Pending }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [removing, setRemoving] = useState(false);
  const toast = useToast();
  const publishable = p.decision === "approve" || (p.format === "sources" && p.decision !== "return");
  const live = p.published === p.number, left = p.cited - p.checked;

  async function run(body: object, done: string) {
    setBusy(true);
    const said = await act({ topic: p.slug, number: p.number, ...body });
    if (!said) { await refresh(); setNote(""); toast(done); }
    setProblem(said);
    setBusy(false);
    return said;
  }

  return (
    <div className="grid max-w-[68ch] grid-cols-1 gap-section">
      <div>
        <h1 className="text-title">{p.title}</h1>
        <p className="mt-1 text-muted">Version {p.number}. {stateOf(p)}.</p>
      </div>
      {problem && <Notice tone="warning" role="alert">{problem}</Notice>}
      {p.note && <Section id="note" title={`Note from ${p.reviewer}`}><p className="whitespace-pre-line break-words">{p.note}</p></Section>}
      {roles.includes("reviewer") && (
        <Section id="decision" title="Your decision">
          <textarea
            aria-label="Note to the editor" placeholder="Note to the editor. Needed when you return the article." rows={5} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)}
            className="w-full resize-none rounded-control border border-field bg-surface px-3 py-2.5 text-body text-ink"
          />
          {p.decision !== "approve" && <p className="mt-2 text-support text-muted">{left > 0 ? `You can approve it once all passages are compared. ${left} left.` : "Your name and qualifications are shown on the article when it is published."}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {p.decision !== "approve" && <Button disabled={busy || left > 0} onClick={() => void run({ action: "decide", decision: "approve", note }, "Approved")}>Approve</Button>}
            <Button tone="quiet" disabled={busy || !note.trim()} onClick={() => void run({ action: "decide", decision: "return", note }, "Returned")}>{live ? "Return and take off the site" : "Return with the note"}</Button>
          </div>
        </Section>
      )}
      {(roles.includes("editor") || p.published !== null) && (
        <Section id="site" title="On the site">
          <Group className="divide-y divide-line">
            {roles.includes("editor") && !live && (
              <Row label="Publish this version" hint={!publishable ? "It has to be approved by a reviewer first." : p.decision !== "approve" ? "Everyone can read it at once. The page says that no scholar has reviewed it." : "Everyone can read it at once."}>
                <Button disabled={busy || !publishable} onClick={() => void run({ action: "publish" }, "It is on the site")}>Publish</Button>
              </Row>
            )}
            {live && <Row label="Everyone can read this version"><Link href={`/learn/${p.slug}`} className={buttonClass("quiet")}>Open it</Link></Row>}
            {p.published !== null && <Row label="Take it off the site" hint="It stays here and can be published again."><Button tone="quiet" className="text-danger" disabled={busy} onClick={() => setRemoving(true)}>Take down</Button></Row>}
          </Group>
        </Section>
      )}
      {removing && (
        <Confirm title="Take this article off the site?" action="Take down" keep="Keep it" onClose={() => setRemoving(false)} onConfirm={async () => { const said = await run({ action: "withdraw" }, "It is off the site"); if (!said) setRemoving(false); return said; }}>
          Readers can no longer open it. You can publish it again at any time.
        </Confirm>
      )}
    </div>
  );
}
