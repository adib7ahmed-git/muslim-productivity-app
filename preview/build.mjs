// Bundles the real app components into one HTML file, for sharing the design.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

mkdirSync("preview/dist", { recursive: true });
const js = await build({
  entryPoints: ["preview/main.tsx"], bundle: true, minify: true, write: false, format: "iife",
  jsx: "automatic", target: "es2022", define: { "process.env.NODE_ENV": '"production"', "process.env.AI_NOTES": '""', "process.env.LEARN_ASSISTANT": '""', "process.env.NEXT_PUBLIC_SUPABASE_URL": '""', "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": '""' },
  alias: { "@": "./src", "next/link": "./preview/next-link.tsx", "next/navigation": "./preview/next-navigation.ts" },
});
execFileSync("npx", ["tailwindcss", "-i", "src/app/globals.css", "-o", "preview/dist/app.css", "--minify"], { stdio: "inherit" });

const font = (name) => readFileSync(`src/app/fonts/${name}.woff2`).toString("base64");
const face = (family, name) => `@font-face{font-family:${family};src:url(data:font/woff2;base64,${font(name)}) format("woff2");font-weight:400 700}`;
const css = readFileSync("preview/dist/app.css", "utf8");
// One file cannot fetch another from disk, so the list of cities travels inside.
const cities = readFileSync("public/data/cities.json", "utf8").replaceAll("<", "\\u003c");
const script = js.outputFiles[0].text.replaceAll("</script", "<\\/script");
writeFileSync("preview/dist/index.html", `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>NIYYAH preview</title>
<meta name="claude:search" content="A working preview of NIYYAH, a prayer, Quran, habit and goal tracking web app. A person sets a daily intention, ticks five prayers, counts dhikr, plans goals, records fasts on a calendar, sees streaks and progress charts, and reads a draft article on hadith at three depths. Deep forest green and warm ivory, in light and dark. Also known as a Muslim habit tracker or Ramadan tracker.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${face("Instrument", "instrument-sans")}${face("Naskh", "noto-naskh-arabic")}:root{--font-instrument:Instrument;--font-naskh:Naskh}
${css}</style>
<script>if(!document.documentElement.dataset.theme)document.documentElement.dataset.theme=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"</script>
<script type="application/json" id="cities">${cities}</script>
<script>{const f=window.fetch;window.fetch=(u,o)=>u==="/data/cities.json"?Promise.resolve(new Response(document.getElementById("cities").textContent)):f(u,o)}</script>
</head><body class="antialiased"><div id="root"></div><script>${script}</script></body></html>`);
console.log("Wrote preview/dist/index.html");
