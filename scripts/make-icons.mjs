// Draws every app icon from one shape. Run `npm run icons` after changing it.
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";

const GREEN = "#14603f";
/** `scale` shrinks the moon; maskable icons need room because phones crop them. */
const svg = (scale, radius) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${radius}" fill="${GREEN}"/>
<g transform="translate(256 256) scale(${scale})">
<circle r="160" fill="#fff" fill-opacity=".16"/>
<path d="M0 -160A160 160 0 0 1 0 160A88 160 0 0 0 0 -160Z" fill="#fff"/>
</g></svg>`;

const files = [
  ["public/icons/icon-192.png", 192, svg(1, 112)],
  ["public/icons/icon-512.png", 512, svg(1, 112)],
  ["public/icons/maskable-512.png", 512, svg(0.85, 0)],
  ["src/app/icon.png", 96, svg(1.15, 112)],
  ["src/app/apple-icon.png", 180, svg(0.95, 0)],
];

const browser = await chromium.launch({ channel: "chrome", args: ["--no-sandbox"] });
for (const [path, size, markup] of files) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${markup}`);
  writeFileSync(path, await page.screenshot({ omitBackground: true }));
  await page.close();
}
await browser.close();
