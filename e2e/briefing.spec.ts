import { add, everything, expect, go, newAccount, onboard, prayer, rows, signedIn, signIn, test } from "./helpers";
import type { Page } from "@playwright/test";

const chooseCity = async (page: Page, search: string, name: RegExp) => {
  await page.getByRole("button", { name: "Set my city for prayer times" }).click();
  await page.getByLabel("City").fill(search);
  await page.getByRole("dialog").getByRole("button", { name }).first().click();
};
const read = (page: Page) => page.getByRole("button", { name: "Daily briefing" }).click();
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("niyyah:prayer-times") ?? "null"));

test.describe("in Toronto", () => {
  test.use({ timezoneId: "America/Toronto", locale: "en-US" });

  test("a user adds a city, adjusts the times, and leaves nothing behind on signing out @phone", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-03-20T15:00:00Z"));
    const { db } = await signedIn(page);
    await page.getByRole("button", { name: "Set my city for prayer times" }).click();
    await expect(page.getByText("In your time zone")).toBeVisible();
    await page.getByLabel("City").fill("zzzz");
    await expect(page.getByText("No city by that name")).toBeVisible();
    await page.getByLabel("City").fill("toronto");
    await page.getByRole("dialog").getByRole("button", { name: /^Toronto/ }).click();
    await expect(page.getByLabel("Calculation method")).toHaveValue("NorthAmerica");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(prayer(page, "Dhuhr")).toHaveAccessibleDescription("Next, 1:26 pm");
    await expect(page.getByRole("heading", { name: /^Dhuhr in / })).toBeVisible();

    await page.getByRole("button", { name: "Prayer options" }).click();
    await page.getByRole("menuitem", { name: "Adjust prayer times" }).click();
    const asr = await prayer(page, "Asr").locator("[id^=time]").textContent();
    await page.getByRole("dialog").getByText("Hanafi, later").click();
    await expect(prayer(page, "Asr").locator("[id^=time]")).not.toHaveText(asr!);
    await page.getByText("Match my mosque to the minute").click();
    await page.getByRole("button", { name: "Dhuhr one minute later" }).click();
    await page.getByRole("button", { name: "Close" }).click();
    await page.reload();
    await expect(prayer(page, "Dhuhr")).toHaveAccessibleDescription("Next, 1:27 pm");
    // The location is this device's alone.
    expect(JSON.stringify(await rows(db, "profiles"))).not.toContain("Toronto");
    await go(page, "Prayer");
    await expect(prayer(page, "Dhuhr")).toHaveAccessibleDescription("Next, 1:27 pm");
    await go(page, "Settings");
    await expect(page.getByText("Everything is saved to your account.")).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  });

  test("Isha after midnight counts for the evening it belongs to", async ({ page }) => {
    // 20 March, 8 pm, then 21 March, 1 am.
    await page.clock.setFixedTime(new Date("2027-03-21T00:00:00Z"));
    await page.goto("/");
    await onboard(page);
    await chooseCity(page, "toronto", /^Toronto/);
    await page.keyboard.press("Escape");
    await expect(page.getByText(/since Maghrib/)).toBeVisible();
    await prayer(page, "Fajr").click();
    await page.waitForTimeout(500);
    await page.clock.setFixedTime(new Date("2027-03-21T05:00:00Z"));
    await page.reload();
    await expect(page.getByText(/Sunday 21 March/).first()).toBeVisible();
    await expect(prayer(page, "Fajr")).toHaveAccessibleDescription(/^Next, /);
    await page.getByRole("button", { name: "Record Isha" }).click();
    await expect(page.getByRole("button", { name: "Record Isha" })).toHaveCount(0);
    await expect(page.getByText("0 of 5 prayed")).toBeVisible();
    await page.getByRole("button", { name: /^Sunday 21 March/ }).click();
    await page.getByRole("group", { name: "Choose a day" }).getByRole("button").nth(5).click();
    await expect(page.getByText("2 of 5 prayed")).toBeVisible();
    await expect(prayer(page, "Isha")).toHaveAttribute("aria-pressed", "true");
  });

  test("times stay those of the chosen city when the device is elsewhere", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-03-20T15:00:00Z"));
    await page.goto("/");
    await onboard(page);
    await chooseCity(page, "makkah", /^Mecca/);
    await page.keyboard.press("Escape");
    await expect(page.getByText(/Your device is in another time zone/)).toBeVisible();
    await expect(prayer(page, "Dhuhr")).toHaveAccessibleDescription(/12:2\d pm/);
  });
});

test.describe("location", () => {
  test.use({ geolocation: { latitude: 43.6512345, longitude: -79.3812345 }, permissions: ["geolocation"], timezoneId: "America/Toronto" });
  test("is used when offered, and kept only to about a kilometre", async ({ page }) => {
    await page.goto("/");
    await onboard(page);
    await page.getByRole("button", { name: "Set my city for prayer times" }).click();
    await page.getByRole("button", { name: "Use my location" }).click();
    await expect(page.getByLabel("Calculation method")).toHaveValue("NorthAmerica");
    expect((await saved(page)).place).toMatchObject({ lat: 43.65, lng: -79.38, timeZone: "America/Toronto" });
  });
});

test.describe("when things fail", () => {
  test.use({ allowed: /Failed to load resource|ERR_FAILED/ });
  test("a list of cities that does not load can be tried again, and a refused location explains itself", async ({ page }) => {
    await page.goto("/");
    await onboard(page);
    await page.route("**/data/cities.json", (r) => r.abort());
    await page.getByRole("button", { name: "Set my city for prayer times" }).click();
    await expect(page.getByText("The list of cities did not load.")).toBeVisible();
    await page.getByRole("button", { name: "Use my location" }).click();
    await expect(page.getByText("Your device did not share a location.")).toBeVisible();
    await page.unroute("**/data/cities.json");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByLabel("City")).toBeVisible();
    await page.getByLabel("City").fill("london");
    await expect(page.getByRole("button", { name: /^London.*United Kingdom/ })).toBeVisible();
  });
});

test("insights wait for real days, then rest on them, and a step becomes a goal @phone", async ({ page }) => {
  const { email, db } = await newAccount();
  const back = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  await signIn(page, email);
  await onboard(page);
  await read(page);
  await expect(page.getByText(/begin after three full days\. 3 more days to go/)).toBeVisible();
  await expect.poll(async () => (await rows(db, "profiles"))[0]?.started_on).toBeTruthy();
  // Four earlier days: every prayer but Fajr.
  expect((await db.from("profiles").update({ started_on: back(4) }).not("user_id", "is", null)).error).toBeNull();
  expect((await db.from("prayer_logs").insert([1, 2, 3, 4].flatMap((n) => ["dhuhr", "asr", "maghrib", "isha"].map((p) => ({ date: back(n), prayer: p }))))).error).toBeNull();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await read(page);
  const insights = page.getByRole("region", { name: "Insights" });
  await expect(insights.getByText("Fajr: recorded on 0 of 4 days").first()).toBeVisible();
  await insights.getByRole("button", { name: /^Add “/ }).click();
  await expect(insights.getByText("In today's goals")).toBeVisible();
  await expect.poll(async () => (await rows(db, "goals")).length).toBe(1);
});

test("the briefing reads the account once, and moving between pages reads nothing more", async ({ page }) => {
  await signedIn(page);
  await everything(page);
  await add(page, "Add a goal", "Call home");
  await page.waitForTimeout(1500);
  const reads: string[] = [];
  page.on("request", (r) => { if (r.method() === "GET" && r.url().includes("/rest/v1/")) reads.push(new URL(r.url()).pathname); });
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Call home" })).toBeVisible();
  await page.waitForTimeout(1000);
  expect(reads.length).toBeGreaterThan(0);
  expect(new Set(reads).size, reads.join()).toBe(reads.length);
  const once = reads.length;
  for (const name of ["Progress", "Today", "Prayer", "Today"]) await go(page, name);
  expect(reads.length).toBe(once);
});

test("notes by Claude stay closed without a key", async ({ page, request }) => {
  test.skip(Boolean(process.env.ANTHROPIC_API_KEY), "a key is set");
  expect((await request.post("/api/note", { data: { facts: [] }, headers: { origin: "http://localhost:3000" } })).status()).toBe(503);
  await page.goto("/");
  await page.getByRole("button", { name: "Look around first" }).click();
  await read(page);
  await expect(page.getByRole("region", { name: "Insights" })).toBeVisible();
  await expect(page.getByText("Have Claude write this")).toHaveCount(0);
});
