"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Mark, ProgressMark, Wordmark } from "@/components/brand/logo";
import { Button, CheckRow, cx, fieldClass, SourceLink } from "@/components/ui";
import { DHIKR, INTENTION, SUNNAH } from "@/lib/content";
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
      <main className="on-panel grid min-h-dvh bg-panel text-on-panel lg:grid-cols-2">
        <div className="flex flex-col justify-between gap-12 px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] sm:px-12 lg:px-16 lg:py-14">
          <Wordmark className="h-11 w-fit" />
          <Mark className="w-40 animate-enter self-center lg:hidden" />
          <div className="animate-enter">
            <h1 className="text-[clamp(2.75rem,2rem+4vw,5rem)] font-semibold leading-[0.98] tracking-[-0.045em]">Live with intention.</h1>
            <p className="mt-5 max-w-[42ch] text-lg leading-relaxed text-panel-muted">Prayer, Quran, habits and goals in one calm place. A better you, one day at a time.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button tone="panel" onClick={() => next()} className="min-h-13 px-7 text-base">Begin</Button>
              <Button onClick={() => setMode("sample")} className="min-h-13 bg-white/10 px-7 text-base text-on-panel hover:bg-white/15 hover:opacity-100">Look around first</Button>
            </div>
            {client && !user && (
              <p className="mt-5 text-panel-muted">Already have an account? <Link href="/sign-in" className="inline-block py-2.5 font-medium text-on-panel underline decoration-panel-line underline-offset-4">Sign in</Link></p>
            )}
          </div>
          <p className="max-w-[46ch] text-sm leading-relaxed text-panel-muted max-lg:hidden">
            <span lang="ar" dir="rtl" className="mb-1 block w-fit font-arabic text-xl text-on-panel">{INTENTION.arabic}</span>
            “{INTENTION.text}” <SourceLink {...INTENTION.source} />
          </p>
        </div>
        <div className="hidden place-items-center border-l border-panel-line lg:grid"><Mark className="w-[min(60%,26rem)] animate-enter" /></div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-12">
      <div className="flex items-center justify-between text-accent">
        <button type="button" onClick={() => setStep(step - 1)} className="-ml-2 flex min-h-11 items-center gap-2 rounded-lg px-2 text-[15px] text-muted hover:text-ink"><ArrowLeft size={17} aria-hidden /> Back</button>
        <span role="img" aria-label={`Step ${step} of ${STEPS - 1}`}><ProgressMark percent={(step / (STEPS - 1)) * 100} className="w-9" /></span>
      </div>

      <form key={step} onSubmit={next} className="flex flex-1 animate-enter flex-col pt-10 sm:pt-16">
        {step === 1 && (
          <>
            <Title ref={heading} text="What should we call you?">Only used to greet you. You can leave it empty.</Title>
            <input id="your-name" aria-label="Your name" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className={cx(fieldClass, "mt-8 min-h-14 w-full text-lg sm:text-lg")} />
          </>
        )}
        {step === 2 && (
          <>
            <Title ref={heading} text="What would you like to keep up?">Your five prayers are always here. Start small; you can change this any time.</Title>
            <fieldset className="mt-8">
              <legend className="mb-3 font-medium">Quran each day</legend>
              <div className="grid grid-cols-5 gap-1.5">
                {TARGETS.map((n) => (
                  <button key={n} type="button" aria-pressed={pages === n} onClick={() => setPages(n)} aria-label={`${n} ${n === 1 ? "page" : "pages"}`} className="min-h-14 rounded-lg bg-sunken leading-tight transition-colors aria-pressed:bg-accent aria-pressed:text-on-accent">
                    <span className="block text-lg font-semibold">{n}</span><span className="block text-[13px]">{n === 1 ? "page" : "pages"}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-8">
              <legend className="mb-1 font-medium">Sunnah and dhikr</legend>
              {[...SUNNAH, ...DHIKR].map((p) => (
                <CheckRow key={p.id} on={chosen.includes(p.id)} onChange={() => toggle(p.id)}>
                  <span className="block py-1.5"><span className="block text-ink">{"title" in p ? p.title : `${p.label}, ${p.target} times`}</span><span className="block text-sm text-muted">{p.note} · {p.source.label}</span></span>
                </CheckRow>
              ))}
            </fieldset>
          </>
        )}
        {step === 3 && (
          <>
            <Title ref={heading} text="What is your intention for today?">One honest line. You can write a new one each day.</Title>
            <input id="first-intention" aria-label="Today's intention" maxLength={140} value={intention} onChange={(e) => setIntention(e.target.value)} placeholder="Today I want to…" className={cx(fieldClass, "mt-8 min-h-14 w-full text-lg sm:text-lg")} />
            <p className="mt-8 text-[15px] leading-relaxed text-muted">
              <span lang="ar" dir="rtl" className="mb-1 block w-fit font-arabic text-2xl leading-relaxed text-ink">{INTENTION.arabic}</span>
              “{INTENTION.text}” <SourceLink {...INTENTION.source} />
            </p>
          </>
        )}
        <div className="sticky bottom-0 mt-auto bg-canvas pb-2 pt-6">
          <Button type="submit" className="min-h-13 w-full text-base">{step === STEPS - 1 ? "Start my day" : "Continue"}</Button>
          {step === STEPS - 1 && <p className="mt-3 text-center text-sm text-muted">{user ? "Everything you record is saved to your account." : "Everything you record stays in this browser."}</p>}
        </div>
      </form>
    </main>
  );
}

function Title({ ref, text, children }: { ref: React.Ref<HTMLHeadingElement>; text: string; children: React.ReactNode }) {
  return (
    <>
      <h1 ref={ref} tabIndex={-1} className="text-[clamp(1.85rem,1.4rem+2vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.03em] outline-none">{text}</h1>
      <p className="mt-3 text-muted">{children}</p>
    </>
  );
}
