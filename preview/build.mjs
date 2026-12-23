// Bundles the real app components into one HTML file, for sharing the design.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

mkdirSync("preview/dist", { recursive: true });
const js = await build({
  entryPoints: ["preview/main.tsx"], bundle: true, minify: true, write: false, format: "iife",
  jsx: "automatic", target: "es2022", define: { "process.env.NODE_ENV": '"production"' },
  alias: { "@": "./src", "next/link": "./preview/next-link.tsx", "next/navigation": "./preview/next-navigation.ts" },
});
execFileSync("npx", ["tailwindcss", "-i", "src/app/globals.css", "-o", "preview/dist/app.css", "--minify"], { stdio: "inherit" });

const font = readFileSync("node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2").toString("base64");
const css = readFileSync("preview/dist/app.css", "utf8");
const script = js.outputFiles[0].text.replaceAll("</script", "<\\/script");
writeFileSync("preview/dist/index.html", `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Muslim productivity preview</title>
<meta name="claude:search" content="A clickable design preview of a habit tracking web app with sample data. A person ticks five daily prayers, counts Quran pages, manages daily goals and records Ramadan fasts and Taraweeh on a grid of moon phases. Clean neutral dashboard with a deep green accent, in light and dark. Also known as a prayer tracker, Ramadan tracker or habit tracker mock-up.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>@font-face{font-family:Geist;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900}:root{--font-geist-sans:Geist}
${css}</style>
<script>if(!document.documentElement.dataset.theme)document.documentElement.dataset.theme=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"</script>
</head><body class="antialiased"><div id="root"></div><script>${script}</script></body></html>`);
console.log("Wrote preview/dist/index.html");
