import { chromium } from "@playwright/test";
import { expect, signedIn, test } from "./helpers";

const DAY = 24 * 60 * 60;
const SESSION = /-auth-token(\.\d+)?$/;

test("closing the browser and opening it again keeps a person signed in", async ({}, info) => {
  const open = () => chromium.launchPersistentContext(info.outputPath("profile"), { baseURL: "http://localhost:3000", serviceWorkers: "block", executablePath: process.env.CHROME_PATH });
  const before = await open();
  await signedIn(await before.newPage(), "Stays");
  await before.close();

  const after = await open();
  const page = await after.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Stays/ })).toBeVisible();
  await page.goto("/settings");
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await after.close();
});

// Safari keeps a cookie that a script wrote for seven days only.
test("the server sends the session cookies, after signing in and on every opening, and not after signing out", async ({ page, context }) => {
  const kept = page.waitForResponse((r) => r.url().endsWith("/auth/keep"));
  await signedIn(page);
  const sent = (headers: { name: string; value: string }[]) => headers.filter((h) => h.name.toLowerCase() === "set-cookie" && SESSION.test(h.value.split("=")[0]));
  const lasting = expect.stringMatching(new RegExp(`Max-Age=${400 * DAY}`, "i"));

  const first = sent(await (await kept).headersArray());
  expect(first.length).toBeGreaterThan(0);
  for (const { value } of first) expect(value).toEqual(lasting);

  const opened = sent(await (await page.goto("/settings"))!.headersArray());
  expect(opened.length).toBeGreaterThan(0);
  for (const { value } of opened) expect(value).toEqual(lasting);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
  await page.waitForTimeout(500);
  expect((await context.cookies()).filter((c) => SESSION.test(c.name))).toEqual([]);
  expect(sent(await (await page.goto("/"))!.headersArray())).toEqual([]);
});
