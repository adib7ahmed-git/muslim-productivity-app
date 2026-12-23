// Draws every app icon from the NIYYAH symbol. Run `npm run icons` after changing it.
// Uses Google Chrome, or the browser named in CHROME_PATH.
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const FOREST = "#193d32", IVORY = "#f7f5ef", GOLD = "#b69a67";

// The two shapes are shared with the app, so the symbol is only ever defined once.
const logo = readFileSync("src/components/brand/logo.tsx", "utf8");
const [BOWL, NUQTA] = ["BOWL", "NUQTA"].map((name) => logo.match(new RegExp(`${name} = "([^"]+)"`))[1]);

/**
 * `scale` sizes the symbol; maskable icons need room because phones crop them.
 * `bold` thickens it, so that the smallest sizes stay legible.
 */
const svg = ({ scale, radius, bold = 1 }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${radius}" fill="${FOREST}"/>
<g transform="translate(256 256) scale(${scale * 5.4}) translate(-32 -33)">
<path d="${BOWL}" fill="none" stroke="${IVORY}" stroke-width="${9 * bold}"/>
<path d="${NUQTA}" fill="${GOLD}" transform="translate(31 24) scale(${bold}) translate(-31 -24)"/>
</g></svg>`;

/** Logo files for use outside the app, on light and on dark backgrounds. */
const letters = [...logo.matchAll(/\[(\d+), "(M[^"]+)"\]/g)].map(([, x, d]) => `<path d="${d}" transform="translate(${x} 34)"/>`).join("");
const dot = logo.match(/<path d="(M72[^"]+)"/)[1];
mkdirSync("public/brand", { recursive: true });
for (const [name, color] of [["light", FOREST], ["dark", IVORY]]) {
  writeFileSync(`public/brand/niyyah-symbol-on-${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 8 56 52" fill="none"><path d="${BOWL}" stroke="${color}" stroke-width="9"/><path d="${NUQTA}" fill="${GOLD}"/></svg>\n`);
  writeFileSync(`public/brand/niyyah-wordmark-on-${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 342 130" fill="none"><g stroke="${color}" stroke-width="12">${letters}</g><path d="${dot}" fill="${GOLD}"/></svg>\n`);
}

const small = { scale: 1.3, radius: 100, bold: 1.18 };
const files = [
  ["public/icons/icon-192.png", 192, { scale: 1, radius: 112 }],
  ["public/icons/icon-512.png", 512, { scale: 1, radius: 112 }],
  ["public/icons/maskable-512.png", 512, { scale: 0.86, radius: 0 }],
  ["src/app/icon.png", 96, small],
  ["src/app/apple-icon.png", 180, { scale: 1, radius: 0 }],
];

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome", args: ["--no-sandbox"] });
async function draw(size, options) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${svg(options)}`);
  const png = await page.screenshot({ omitBackground: true });
  await page.close();
  return png;
}
for (const [path, size, options] of files) writeFileSync(path, await draw(size, options));

// The Windows shortcut on people's desktops points at this file name, so it stays.
const sizes = [16, 32, 48, 256];
const images = await Promise.all(sizes.map((size) => draw(size, size < 64 ? small : { scale: 1.05, radius: 100 })));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
images.forEach((png, i) => {
  const at = 6 + 16 * i;
  header.writeUInt8(sizes[i] % 256, at);
  header.writeUInt8(sizes[i] % 256, at + 1);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(png.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += png.length;
});
writeFileSync("muslim-productivity-app.ico", Buffer.concat([header, ...images]));
await browser.close();
