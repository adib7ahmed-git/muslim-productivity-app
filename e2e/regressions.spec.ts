import type { Page } from "@playwright/test";
import { add, everything, expect, go, newAccount, onboard, otherDevice, prayer, rows, signedIn, signIn, test, unfold } from "./helpers";

/** Each of these failed before the release audit of December 2026. */

const typeDate = async (page: Page, value: string) => page.getByLabel("First day of fasting").fill(value);

test("adding a browser's earlier entries to an account loses nothing from either", async ({ page, browser }) => {
  const { email, db } = await signedIn(page);
  await page.getByLabel("My intention").fill("From the account");
  await page.waitForTimeout(1500);
  const other = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
  await other.goto("/");
  await onboard(other, "Before");
  for (const name of ["Fajr", "Dhuhr", "Asr"]) await prayer(other, name).click();
  await signIn(other, email);
  await other.getByRole("button", { name: "Not now" }).click();
  await other.reload();
  await expect(other.getByText("0 of 5 prayed")).toBeVisible();
  await expect(other.getByRole("button", { name: "Not now" })).toHaveCount(0);
  await go(other, "Settings");
  await other.getByRole("button", { name: "Add them to my account" }).click();
  await expect.poll(async () => (await rows(db, "prayer_logs")).length).toBe(3);
  expect((await rows(db, "days"))[0].intention).toBe("From the account");
  await expect.poll(() => other.evaluate(() => localStorage.getItem("niyyah:v1"))).toBeNull();
});

test("two devices can each change something about the same day", async ({ page, browser }) => {
  const { email, db } = await signedIn(page);
  const other = await otherDevice(browser, email);
  await everything(page);
  await page.getByLabel("Pages read", { exact: true }).fill("7");
  await page.waitForTimeout(1500);
  await other.getByLabel("My intention").fill("Second device");
  await expect.poll(async () => (await rows(db, "days")).map((r) => [r.quran_pages, r.intention])).toEqual([[7, "Second device"]]);
});

test("a half-typed Ramadan date is never saved, and a corrected one stays corrected", async ({ page }) => {
  const { db } = await signedIn(page);
  await go(page, "Ramadan");
  await unfold(page, "Ramadan dates");
  const start = page.getByLabel("First day of fasting"), first = await start.inputValue();
  await typeDate(page, "0002-02-09");
  await expect(page.getByText("Choose a date within a year of today.")).toBeVisible();
  await start.blur();
  await expect(start).toHaveValue(first);
  const day = (n: number) => { const d = new Date(`${first}T12:00:00`); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-CA"); };
  await typeDate(page, day(3));
  await page.waitForTimeout(1200);
  await typeDate(page, day(1));
  await expect.poll(async () => (await rows(db, "ramadan_seasons")).map((r) => r.start_date)).toEqual([day(1)]);
  await page.reload();
  await unfold(page, "Ramadan dates");
  await expect(start).toHaveValue(day(1));
});

test("goals keep their order on another device", async ({ page, browser }) => {
  const list = ["one", "two", "three", "four", "five"];
  await page.goto("/");
  await onboard(page);
  await everything(page);
  for (const title of list) await add(page, "Add a goal", title);
  // Signing in for the first time moves them all to the account in one go.
  const { email, db } = await newAccount();
  await signIn(page, email);
  await expect.poll(async () => (await rows(db, "goals")).length).toBe(5);
  const other = await otherDevice(browser, email);
  await everything(other);
  await expect.poll(() => other.getByLabel("Goal title").evaluateAll((all) => all.map((x) => (x as HTMLTextAreaElement).value))).toEqual(list);
});

test("erasing on one device wins over an older copy on another", async ({ page, browser }) => {
  const { email, db } = await signedIn(page);
  await go(page, "Goals");
  await add(page, "Add a habit", "Walk");
  await expect.poll(async () => (await rows(db, "habits")).length).toBe(1);
  const other = await otherDevice(browser, email);
  await expect(other.getByRole("checkbox", { name: "Walk" })).toBeVisible();
  await go(page, "Settings");
  await unfold(page, "Your data");
  await page.getByRole("button", { name: "Erase my data" }).click();
  await page.getByRole("button", { name: "Erase everything" }).click();
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
  for (const table of ["days", "prayer_logs", "habits", "habit_logs", "goals", "aims", "fasts", "ramadan_seasons"]) expect(await rows(db, table), table).toEqual([]);
  await other.getByRole("checkbox", { name: "Walk" }).click();
  await expect(other.getByRole("button", { name: "Begin" })).toBeVisible();
  expect(await rows(db, "habit_logs")).toEqual([]);
});

test.describe("poor connections", () => {
  test.use({ allowed: /Failed to load resource|Failed to fetch/ });

  test("changes made while the database is out of reach are kept and sent later", async ({ page }) => {
    const { db } = await signedIn(page);
    await page.route("**/rest/v1/**", (r) => r.abort());
    await prayer(page, "Fajr").click();
    await expect(page.getByText("Not connected.")).toBeVisible();
    await page.reload();
    await expect(page.getByText("1 of 5 prayed")).toBeVisible();
    await page.unroute("**/rest/v1/**");
    await page.evaluate(() => dispatchEvent(new Event("online")));
    await expect.poll(async () => (await rows(db, "prayer_logs")).length).toBe(1);
    await expect(page.getByText("Not connected.")).toHaveCount(0);
  });

  test("an old session that cannot be renewed yet still opens the person's own day", async ({ page, context }) => {
    await signedIn(page, "Kept");
    await page.waitForTimeout(1200);
    const parts = (await context.cookies()).filter((c) => /-auth-token(\.\d+)?$/.test(c.name)).sort((a, b) => a.name.localeCompare(b.name));
    const session = JSON.parse(Buffer.from(decodeURIComponent(parts.map((c) => c.value).join("")).replace(/^base64-/, ""), "base64url").toString());
    const value = `base64-${Buffer.from(JSON.stringify({ ...session, expires_at: 1 })).toString("base64url")}`;
    await context.route("**/auth/v1/**", (r) => r.abort());
    // Without cookies, so that the server does not renew the session on the way.
    await page.route("http://localhost:3000/", async (r) => r.fulfill({ contentType: "text/html", body: await (await fetch("http://localhost:3000/")).text() }));
    await context.clearCookies();
    const chunks = value.match(/.{1,3180}/g)!, name = parts[0].name.replace(/\.\d+$/, "");
    await context.addCookies(chunks.map((v, i) => ({ name: chunks.length > 1 ? `${name}.${i}` : name, value: v, url: "http://localhost:3000" })));
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /Kept/ })).toBeVisible();
  });
});

test("coming back to the tab does not fetch the whole account every time", async ({ page }) => {
  await signedIn(page);
  await page.waitForTimeout(1500);
  let requests = 0;
  page.on("request", (r) => { if (r.url().includes("/rest/v1/")) requests++; });
  for (let i = 0; i < 5; i++) await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await page.waitForTimeout(1000);
  expect(requests).toBe(0);
});

test("a person exempt from fasting can still record prayers @phone", async ({ page }) => {
  await page.goto("/");
  await onboard(page);
  await everything(page);
  await page.getByRole("button", { name: "Prayer options" }).click();
  await page.getByRole("menuitem", { name: "Exempt day" }).click();
  await expect(page.getByText("0 of 1 done")).toBeVisible();
  await prayer(page, "Fajr").click();
  await expect(page.getByText("1 of 2 done")).toBeVisible();
});

test.describe("time", () => {
  test.use({ timezoneId: "Asia/Karachi" });
  test("the day changes at midnight where the person is", async ({ page }) => {
    await page.clock.install({ time: new Date("2028-02-28T18:58:30Z") });
    await page.goto("/");
    await onboard(page);
    await expect(page.getByText(/Monday 28 February/).first()).toBeVisible();
    for (const name of ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]) await prayer(page, name).click();
    await page.clock.runFor(125_000);
    await expect(page.getByText(/Tuesday 29 February/).first()).toBeVisible();
    await expect(page.getByText("0 of 5 prayed")).toBeVisible();
    await go(page, "Progress");
    await unfold(page, "Consistency and streaks");
    await expect(page.getByText("1 in a row, best 1").first()).toBeVisible();
  });

  test("progress stays readable after flying west over the date line", async ({ page }) => {
    await page.clock.install({ time: new Date("2027-01-01T20:00:00Z") });
    await page.goto("/");
    await onboard(page);
    await page.clock.setFixedTime(new Date("2026-12-31T10:00:00Z"));
    await page.goto("/progress");
    await expect(page.getByText("Average day")).toBeVisible();
    await expect(page.getByText("NaN")).toHaveCount(0);
  });
});

test("nothing is wider than the screen, from small phones to desktops", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Look around first" }).click();
  await page.getByRole("button", { name: "During Ramadan" }).click();
  for (const name of ["Today", "Worship", "Prayer", "Quran", "Dhikr", "Goals", "Fasting", "Ramadan", "Learn", "Progress", "Settings"]) {
    // The list of worship is only linked on a phone.
    await page.setViewportSize(name === "Worship" ? { width: 390, height: 800 } : { width: 1440, height: 900 });
    await go(page, name);
    if (name === "Today") await everything(page);
    // Everything that can be opened, because that is where the wide things are.
    if (name !== "Today") for (const button of await page.locator("main button[aria-expanded=false]:not([aria-haspopup])").all().then((all) => all.reverse())) await button.click();
    for (const width of [1440, 1280, 1024, 768, 430, 390, 375, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const wide = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => !e.closest(".sr-only") && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className));
      expect(wide, `${name} at ${width}px`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("a menu stays open when the page was still scrolling as it was pressed", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Look around first" }).click();
  await everything(page);
  const more = page.getByRole("button", { name: /^More for/ }).first(), menu = page.locator("[role=menu]:popover-open");
  await more.evaluate((button: HTMLElement) => { scrollBy(0, 200); button.click(); });
  await page.waitForTimeout(200);
  await expect(menu).toHaveCount(1);
  await page.evaluate(() => scrollBy(0, -100));
  await expect(menu).toHaveCount(0);
});

test("Learn opens without setting up, and a draft is not public", async ({ page }) => {
  await page.goto("/learn");
  await expect(page.getByRole("heading", { level: 1, name: "Deeper Understanding" })).toBeVisible();
  await expect(page.getByText("The first articles are being written and reviewed.")).toBeVisible();
  await page.goto("/learn/judging-hadith");
  await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
});

test("other sites cannot frame the app, and a crafted link cannot send people away", async ({ request }) => {
  const home = await request.get("/");
  expect(home.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  for (const next of ["//evil.example", "https://evil.example", "http://["]) {
    const { status, headers } = await request.get(`/auth/callback?next=${encodeURIComponent(next)}`, { maxRedirects: 0 }).then((r) => ({ status: r.status(), headers: r.headers() }));
    expect(status).toBe(307);
    expect(new URL(headers.location).origin).toBe("http://localhost:3000");
  }
});

test("one account can neither read nor change another's rows", async () => {
  const [a, b] = await Promise.all([newAccount(), newAccount()]);
  expect((await a.db.from("goals").insert({ title: "Private", planned_date: "2027-01-01" })).error).toBeNull();
  for (const table of ["profiles", "days", "prayer_logs", "habits", "habit_logs", "goals", "aims", "fasts", "ramadan_seasons"])
    expect((await b.db.from(table).select("*").eq("user_id", a.userId)).data, table).toEqual([]);
  expect((await b.db.from("goals").update({ title: "x" }).eq("user_id", a.userId).select()).data).toEqual([]);
  expect((await b.db.from("goals").delete().eq("user_id", a.userId).select()).data).toEqual([]);
  expect((await b.db.from("goals").insert({ user_id: a.userId, title: "x", planned_date: "2027-01-01" })).error?.code).toBe("42501");
  expect(await rows(a.db, "goals", "title")).toEqual([{ title: "Private" }]);
});

test.describe("deleting an account", () => {
  // Supabase answers 403 to signing out of an account that is already gone.
  test.use({ allowed: /status of 403|status of 400/ });
  test("removes the account and everything on the device", async ({ page }) => {
    const { email } = await signedIn(page);
    await prayer(page, "Fajr").click();
    await go(page, "Settings");
    await page.getByRole("button", { name: "Delete my account" }).click();
    await page.getByRole("button", { name: "Delete my account and data" }).click();
    await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage))).toEqual([]);
    await signIn(page, email);
    await expect(page.getByText("That email and password do not match.")).toBeVisible();
  });
});

test("one very long word stays inside a small phone's screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await onboard(page);
  await go(page, "Goals");
  for (const placeholder of ["Add a goal", "Add a habit", "Add a long-term goal"]) await add(page, placeholder, "W".repeat(80));
  for (const name of ["Goals", "Today", "Progress"]) {
    await go(page, name);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
  }
});

test("glass turns solid when it is asked to, and stays that way", async ({ page }) => {
  const blur = () => page.getByRole("complementary").first().evaluate((e) => getComputedStyle(e).backdropFilter);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Look around first" }).click();
  expect(await blur()).toContain("blur");
  await unfold(page, "Appearance");
  await page.getByRole("switch", { name: "Reduce transparency" }).click();
  expect(await blur()).toBe("none");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-glass", "solid");
});

test("the welcome stays inside a phone's screen, and is forest up to its edges", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const begin = page.getByRole("button", { name: "Begin" });
  await expect(begin).toBeVisible();
  const bars = () => page.locator('meta[name="theme-color"]').first().getAttribute("content");
  const colour = (selector: string) => page.locator(selector).evaluate((e) => getComputedStyle(e).backgroundColor);
  // iOS paints the bar behind the clock from the edge of the page.
  for (const edge of ["body", ".status-edge"]) expect(await colour(edge)).toBe(await colour("main"));
  await expect.poll(bars).toBe("#1a3b30");

  // Safari once made the logo wider than the screen, and the buttons followed it out of sight.
  await page.locator("main svg").first().evaluate((e) => { e.style.width = "395px"; });
  const box = (await begin.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(393 - 24);

  await begin.click();
  await expect.poll(bars).toBe("#131714");
  expect(await colour("body")).toBe("rgb(19, 23, 20)");
});

test("Today asks for a few things at a time, and what is ticked can be taken back @phone", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Look around first" }).click();
  const left = page.getByRole("region", { name: "Still to do" });
  const goal = left.getByRole("checkbox", { name: "Finish the project proposal" });
  expect(await left.getByRole("checkbox").count() + await left.getByRole("link", { name: / of / }).count()).toBe(3);
  await goal.click();
  await expect(goal).toHaveCount(0);
  await expect(left.getByRole("checkbox", { name: "Reply to the scholarship email" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(goal).toBeVisible();
});

test("a link to a part of Progress arrives with it open", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Look around first" }).click();
  await go(page, "Quran");
  await page.getByRole("link", { name: "Your reading so far" }).click();
  await expect(page.getByRole("slider", { name: "Pages by day" })).toBeInViewport();
});
