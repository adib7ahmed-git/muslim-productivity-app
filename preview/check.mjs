// Uses NIYYAH the way a person would, at phone and desktop sizes in both themes, and
// saves screenshots. Checks the built preview, or a running app: BASE_URL=http://localhost:3000.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const out = process.argv[2] ?? "preview/dist/shots";
mkdirSync(out, { recursive: true });
const base = process.env.BASE_URL ?? `file://${process.cwd()}/preview/dist/index.html`;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome", args: ["--no-sandbox"] });
const sizes = { desktop: { width: 1360, height: 900 }, phone: { width: 375, height: 812 } };

async function run(size, scheme) {
  const context = await browser.newContext({ viewport: sizes[size], colorScheme: scheme, reducedMotion: "reduce", serviceWorkers: "block", hasTouch: size === "phone" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  const button = (name, exact = true) => page.getByRole("button", { name, exact });
  const box = (name) => page.getByRole("checkbox", { name, exact: true });
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor({ timeout: 5000 });
  const unfold = (name) => page.getByRole("button", { name, exact: true, expanded: false }).click();
  const go = async (name) => {
    if (size === "phone" && ["Prayer", "Quran", "Dhikr", "Fasting", "Ramadan"].includes(name)) await go("Worship");
    if (size === "phone" && name === "Settings") await go("Today");
    if (size === "phone" && name === "Progress") await go("Goals");
    await page.getByRole("link", { name, exact: true }).locator("visible=true").first().click();
    await page.waitForTimeout(150);
  };
  const shot = async (name) => {
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(overflow <= 0, `${name} is ${overflow}px too wide`);
    await page.screenshot({ path: `${out}/${size}-${scheme}-${name}.png`, fullPage: true });
  };

  // First visit.
  await page.goto(base);
  await shot("welcome");
  await button("Begin").click();
  await page.getByLabel("Your name").fill("Maryam");
  await button("Continue").click();
  await button("4 pages").click();
  await page.getByRole("checkbox", { name: /^Witr prayer/ }).click();
  await page.getByRole("checkbox", { name: /^SubhanAllah, 33/ }).click();
  await shot("onboarding");
  await button("Continue").click();
  await page.getByLabel("Today's intention").fill("Be present in every prayer");
  await button("Start my day").click();
  await page.getByRole("heading", { level: 1, name: /Maryam/ }).waitFor();

  // Today: five prayers, 4 pages of Quran, one dhikr and one habit.
  await shot("today-new");
  await page.getByRole("button", { name: /^Show everything/ }).click();
  await see("0 of 8 done");
  await button("Fajr").click();
  await button("Asr").click();
  await see("2 of 5 prayed");
  await button("Asr").click();
  await see("1 of 5 prayed");
  for (let i = 0; i < 4; i++) await button("One page more").click();
  await box("Witr prayer").click();
  await see("3 of 8 done");
  await page.getByPlaceholder("Add a goal").fill("Test goal");
  await page.getByLabel("Priority", { exact: true }).selectOption("high");
  await button("Add").first().click();
  await see("High priority");
  await button("More for Test goal").click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await button("Undo").click();
  await box("Test goal").click();
  await see("4 of 9 done");
  await button("Prayer options").click();
  await page.getByRole("menuitem", { name: "Exempt day" }).click();
  await see("4 of 5 done"); // The prayer already prayed still counts.
  await button("Prayer options").click();
  await page.getByRole("menuitem", { name: "Not an exempt day" }).click();
  await see("4 of 9 done");

  // Prayer times, from a city.
  await button("Set my city for prayer times").click();
  await page.getByLabel("City").fill("toronto");
  await page.getByRole("dialog").getByRole("button", { name: /^Toronto/ }).click();
  await page.getByRole("dialog").getByText("Hanafi, later").click();
  await shot("prayer-times");
  await page.keyboard.press("Escape");
  await page.getByRole("heading", { name: / in (\d+ h )?\d+ min$/ }).waitFor();
  await shot("today-times");

  // Yesterday can be corrected without touching today.
  await page.locator("[aria-controls=days]").click();
  await page.getByRole("group", { name: "Choose a day" }).getByRole("button").nth(5).click();
  await see("0 of 5 prayed");
  await button("Isha").click();
  await see("1 of 5 prayed");
  await button("Back to today").click();
  await see("4 of 9 done");

  // Everything is still there after a reload.
  await page.reload();
  await page.getByRole("button", { name: /^Show everything/ }).click();
  await see("4 of 9 done");
  await button("Daily briefing").click();
  await page.getByRole("region", { name: "Insights" }).waitFor();
  await shot("briefing");
  await button("Close").click();
  assert.equal(await page.getByLabel("My intention").inputValue(), "Be present in every prayer");

  if (size === "phone") { await go("Worship"); await shot("worship"); }
  await go("Prayer");
  await button("Edit sunnah habits").click();
  await button("Add Duha prayer").click();
  await page.getByRole("checkbox", { name: /^Duha prayer/ }).last().click();
  await shot("prayer");

  await go("Quran");
  await button("One page more").click();
  await page.getByText(/ of 604 pages$/).waitFor();
  await shot("quran");

  await go("Dhikr");
  const count = page.getByRole("button", { name: /^Count SubhanAllah/ });
  for (let i = 0; i < 33; i++) await count.click();
  await see("Complete");
  await unfold("Edit dhikr");
  await button("Add Astaghfirullah").click();
  await button("More for Astaghfirullah").click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  await button("Undo").click();
  await page.getByRole("button", { name: /^Count Astaghfirullah/ }).waitFor();
  await shot("dhikr");

  await go("Goals");
  await page.getByPlaceholder("Add a habit").fill("Read before bed");
  await button("Mon").click();
  await page.getByPlaceholder("Add a habit").press("Enter");
  await unfold("Edit habits");
  await button("More for Read before bed").waitFor();
  await page.getByPlaceholder("Add a long-term goal").fill("Read 3 books");
  await page.getByLabel("Number of steps").fill("3");
  await page.getByPlaceholder("Add a long-term goal").press("Enter");
  for (let i = 0; i < 3; i++) await button("One step forward on Read 3 books").click();
  await see("Reached, alhamdulillah");
  await button("Tomorrow").click();
  await page.getByPlaceholder("Add a goal").fill("Plan the week");
  await page.getByPlaceholder("Add a goal").press("Enter");
  await box("Plan the week").waitFor();
  await shot("goals");

  await go("Fasting");
  await button("I fasted today").click();
  await button("Undo this fast").waitFor();
  await unfold("Coming up");
  await page.getByRole("region", { name: "Coming up" }).getByRole("button").nth(1).click();
  await button("I intend to fast").click();
  await button("Remove intention").waitFor();
  await see("Intended");
  await button("Next month").click();
  await button("Previous month").click();
  await shot("fasting");

  await go("Ramadan");
  await unfold("Ramadan dates");
  await page.getByLabel("First day of fasting").fill("2027-02-09");
  await see("Expected to begin Tuesday 9 February, subject to moon sighting");
  await button("29 days").click();
  await unfold("Quran completion");
  await page.getByText(/finishes it by day 29\.$/).waitFor();

  await go("Learn");
  await shot("learn");
  await page.getByRole("searchbox").fill("sabr");
  await page.getByRole("link", { name: /^Patience/ }).click();
  await page.getByText("No scholar has reviewed this page.").waitFor();
  await shot("article-sources");
  await button("Save").click();
  await go("Learn");
  await page.getByLabel("Show").selectOption("saved");
  await page.getByRole("link", { name: /^Patience/ }).waitFor();
  await page.getByLabel("Show").selectOption("");
  await page.getByRole("link", { name: /^Why the four schools differ/ }).click();
  await button("Classical").click();
  await shot("article-schools");
  await go("Learn");
  await page.getByRole("link", { name: /^How scholars judge a hadith/ }).click();
  for (const depth of ["Simple", "Detailed", "Classical"]) {
    await button(depth).click();
    await shot(`article-${depth.toLowerCase()}`);
  }
  await button("al-Bukhari 3461").first().click();
  await page.getByRole("dialog").getByText("Muhammad Muhsin Khan").waitFor();
  await shot("article-source");
  await page.keyboard.press("Escape");

  await go("Progress");
  await button("30 days").click();
  await unfold("Day by day");
  await unfold("Consistency and streaks");
  await shot("progress-new");

  await go("Settings");
  await unfold("Appearance");
  await button("Dark").click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  await button("System").click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), scheme);
  await shot("settings");

  // Sample data never replaces the person's own.
  await unfold("Your data");
  await button("Look at sample data").click();
  await go("Today");
  await page.getByRole("heading", { level: 1, name: /Yusuf/ }).waitFor();
  await shot("today");
  await go("Progress");
  await shot("progress");
  await button("During Ramadan").click();
  await go("Ramadan");
  await page.getByRole("heading", { level: 1, name: "Day 12 of Ramadan" }).waitFor();
  await button("Fasted").click();
  await see("11 fasts kept");
  await button("Prayed Taraweeh").click();
  await shot("ramadan");
  await button("Use my own").click();
  await go("Today");
  await page.getByRole("heading", { level: 1, name: /Maryam/ }).waitFor();

  await go("Settings");
  await unfold("Your data");
  await button("Erase my data").click();
  await button("Erase everything").click();
  await button("Begin").waitFor();
  await page.reload();
  await button("Begin").waitFor();

  assert.deepEqual(errors, []);
  await context.close();
  console.log("Passed:", size, scheme);
}

const results = await Promise.allSettled(Object.keys(sizes).flatMap((size) => ["light", "dark"].map((scheme) =>
  run(size, scheme).catch((e) => { throw new Error(`${size} ${scheme}: ${e.message}\n${e.stack?.split("\n").find((l) => l.includes("check.mjs")) ?? ""}`); }))));
await browser.close();
for (const r of results) if (r.status === "rejected") { console.error("FAILED", r.reason.message); process.exitCode = 1; }
