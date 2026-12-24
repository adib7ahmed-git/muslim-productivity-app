"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Mark, Wordmark } from "@/components/brand/logo";
import { Button, CheckRow, cx, Group, Input, SourceLink } from "@/components/ui";
import { DHIKR, INTENTION, SUNNAH } from "@/lib/content";
import { colourBars } from "@/lib/theme";
import { useAccount } from "@/state/account";
import { useAppState } from "@/state/app-state";

const STEPS = 4;
const TARGETS = [1, 2, 4, 10, 20];

/** First visit: a welcome, then a name, a few practices and a first intention. */
export function Onboarding() {
  const { today, update, updateLog, setMode } = useAppState();
  const { client, user } = useAccount();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [pages, setPages] = useState(2);
  const [chosen, setChosen] = useState<string[]>([]);
  const [intention, setIntention] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  // The welcome is forest to its edges; the steps after it are not.
  useEffect(colourBars, [step]);

  // Moves focus with the step, so keyboard and screen reader users follow along.
  useEffect(() => { if (step > 0) heading.current?.focus(); }, [step]);

  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  function finish() {
    if (intention.trim()) updateLog(today, { intention: intention.trim() });
    update({
      name: name.trim(),
      quranTarget: pages,
      startedOn: today,
      dhikr: DHIKR.filter((d) => chosen.includes(d.id)).map(({ id, label, arabic, target }) => ({ id, label, arabic, target, since: today })),
      habits: SUNNAH.filter((s) => chosen.includes(s.id)).map(({ id, title }) => ({ id, title, kind: "sunnah", since: today })),
      onboarded: true,
    });
  }

  function next(e?: React.FormEvent) {
    e?.preventDefault();
    if (step === STEPS - 1) finish();
    else setStep(step + 1);
  }

  if (step === 0) {
    return (
      <main data-forest className="on-panel grid min-h-dvh grid-cols-1 bg-panel text-on-panel lg:grid-cols-2">
        <div className="flex flex-col justify-between gap-12 px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] sm:px-12 lg:px-16 lg:py-14">
          <Wordmark className="h-11 w-29" />
          <Mark className="w-40 animate-enter self-center lg:hidden" />
          <div className="animate-enter">
            <h1 className="text-display">Live with intention.</h1>
            <p className="mt-4 max-w-[42ch] text-lead font-normal text-panel-muted">Prayer, Quran, habits and goals in one calm place. A better you, one day at a time.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button tone="panel" large onClick={() => next()} className="px-8">Begin</Button>
              <Button tone="panel-quiet" large onClick={() => setMode("sample")} className="px-8">Look around first</Button>
            </div>
            {client && !user && (
              <p className="mt-5 text-panel-muted">Already have an account? <Link href="/sign-in" className="inline-block py-2.5 font-medium text-on-panel underline decoration-panel-line underline-offset-4">Sign in</Link></p>
            )}
          </div>
          <div className="grid gap-4">
          <Link href="/privacy" className="w-fit py-2.5 text-support text-panel-muted underline decoration-panel-line underline-offset-4">Privacy policy</Link>
          <p className="max-w-[52ch] text-support text-panel-muted max-lg:hidden">
            <span lang="ar" dir="rtl" className="mb-1 block w-fit font-arabic text-arabic text-on-panel">{INTENTION.arabic}</span>
            “{INTENTION.text}” <SourceLink {...INTENTION.source} />
          </p>
          </div>
        </div>
        <div className="hidden place-items-center border-l border-panel-line lg:grid"><Mark className="w-[min(60%,26rem)] animate-enter" /></div>
      </main>
    );
  }

  return (
    <main data-steps className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-12">
      <div className="flex items-center justify-between text-accent">
        <button type="button" onClick={() => setStep(step - 1)} className="-ml-2 flex min-h-11 items-center gap-2 rounded-control px-2 text-support text-muted hover:text-ink"><ArrowLeft size={17} aria-hidden /> Back</button>
        <span role="img" aria-label={`Step ${step} of ${STEPS - 1}`} className="flex gap-1.5">
          {Array.from({ length: STEPS - 1 }, (_, i) => <span key={i} className={cx("h-1 w-7 rounded-full transition-colors duration-300", i < step ? "bg-accent" : "bg-track")} />)}
        </span>
      </div>

      <form key={step} onSubmit={next} className="flex flex-1 animate-enter flex-col pt-10 sm:pt-16">
        {step === 1 && (
          <>
            <Title ref={heading} text="What should we call you?">Only used to greet you. You can leave it empty.</Title>
            <Input large id="your-name" aria-label="Your name" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="mt-8" />
          </>
        )}
        {step === 2 && (
          <>
            <Title ref={heading} text="What would you like to keep up?">Your five prayers are always here. Start small; you can change this any time.</Title>
            <fieldset className="mt-8">
              <legend className="mb-3 font-medium">Quran each day</legend>
              <div className="grid grid-cols-5 gap-1.5">
                {TARGETS.map((n) => (
                  <button key={n} type="button" aria-pressed={pages === n} onClick={() => setPages(n)} aria-label={`${n} ${n === 1 ? "page" : "pages"}`} className="min-h-14 rounded-control bg-fill leading-tight transition-colors hover:bg-fill-strong aria-pressed:bg-accent aria-pressed:text-on-accent">
                    <span className="block text-heading">{n}</span><span className="block text-meta">{n === 1 ? "page" : "pages"}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-8">
              <legend className="mb-3 font-medium">Sunnah and dhikr</legend>
              <Group className="divide-y divide-line overflow-hidden">
              {[...SUNNAH, ...DHIKR].map((p) => (
                <CheckRow key={p.id} on={chosen.includes(p.id)} onChange={() => toggle(p.id)}>
                  <span className="block py-0.5"><span className="block text-ink">{"title" in p ? p.title : `${p.label}, ${p.target} times`}</span><span className="block text-support text-muted">{p.note} · {p.source.label}</span></span>
                </CheckRow>
              ))}
              </Group>
            </fieldset>
          </>
        )}
        {step === 3 && (
          <>
            <Title ref={heading} text="What is your intention for today?">One honest line. You can write a new one each day.</Title>
            <Input large id="first-intention" aria-label="Today's intention" maxLength={140} value={intention} onChange={(e) => setIntention(e.target.value)} placeholder="Today I want to…" className="mt-8" />
            <p className="mt-8 text-support text-muted">
              <span lang="ar" dir="rtl" className="mb-1 block w-fit font-arabic text-arabic text-ink">{INTENTION.arabic}</span>
              “{INTENTION.text}” <SourceLink {...INTENTION.source} />
            </p>
          </>
        )}
        <div className="sticky bottom-0 mt-auto bg-linear-to-t from-canvas from-70% to-transparent pb-2 pt-8">
          <Button type="submit" large className="w-full">{step === STEPS - 1 ? "Start my day" : "Continue"}</Button>
          {step === STEPS - 1 && <p className="mt-3 text-center text-support text-muted">{user ? "Everything you record is saved to your account." : "Everything you record stays in this browser."}</p>}
        </div>
      </form>
    </main>
  );
}

function Title({ ref, text, children }: { ref: React.Ref<HTMLHeadingElement>; text: string; children: React.ReactNode }) {
  return (
    <>
      <h1 ref={ref} tabIndex={-1} className="text-title outline-none">{text}</h1>
      <p className="mt-2 text-muted">{children}</p>
    </>
  );
}
