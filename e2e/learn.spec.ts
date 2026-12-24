import { execFileSync } from "node:child_process";
import type { Page } from "@playwright/test";
import { expect, go, newAccount, otherDevice, rows, signedIn, signIn, test } from "./helpers";

const DATABASE = process.env.DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
/** What the owner does in the SQL Editor: giving someone a role. */
const give = (userId: string, name: string, credentials: string, roles: string) =>
  execFileSync("psql", [DATABASE, "-qX", "-v", "ON_ERROR_STOP=1", "-c", `insert into public.learn_members values ('${userId}', '${name}', '${credentials}', '{${roles}}')`]);

async function open(page: Page, email: string) {
  await signIn(page, email);
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
  await page.goto("/learn/review");
}
const step = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

// One after the other: they share what is on the site.
test.describe.configure({ mode: "serial" });

test("an article goes from draft to live without a developer", async ({ page, browser }) => {
  test.slow();
  const editor = await newAccount(), reviewer = await newAccount();
  await open(page, editor.email);
  await expect(page.getByRole("heading", { name: "For reviewers" })).toBeVisible();

  give(editor.userId, "Editor", "", "editor");
  give(reviewer.userId, "Test Reviewer", "Test qualifications", "reviewer");
  await page.reload();
  await step(page, "Load new articles");

  // A page of sources needs no review, and says so.
  await page.getByRole("button", { name: /^Patience/ }).click();
  await step(page, "Decide");
  await step(page, "Publish");
  await expect(page.getByText("Everyone can read this version")).toBeVisible();

  // An article that explains does.
  await step(page, "All articles");
  await page.getByRole("button", { name: /^No compulsion in religion/ }).click();
  await step(page, "Decide");
  await expect(page.getByRole("button", { name: "Publish" })).toBeDisabled();

  const other = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
  await open(other, reviewer.email);
  await other.getByRole("button", { name: /^No compulsion in religion/ }).click();
  await step(other, "Decide");
  await expect(other.getByRole("button", { name: "Approve" })).toBeDisabled();
  await step(other, "Passages");
  const left = other.getByRole("button", { name: /are right$/ });
  await expect(left.first()).toBeVisible();
  for (let count = await left.count(); count > 0; count--) {
    await left.first().click();
    await expect(left).toHaveCount(count - 1);
  }
  await step(other, "Decide");
  await step(other, "Approve");
  await expect(other.getByText("Approved, not published yet")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: /^No compulsion in religion/ }).click();
  await step(page, "Decide");
  await step(page, "Publish");
  await page.getByRole("link", { name: "Open it" }).click();
  await expect(page.getByText(/Reviewed by Test Reviewer, Test qualifications/)).toBeVisible();
});

test("a visitor finds, saves and goes on with an article, and it follows them into their account", async ({ page, browser }) => {
  await page.goto("/learn/patience");
  await expect(page.getByText("No scholar has reviewed this page.")).toBeVisible();
  await expect(page.getByRole("group", { name: "Depth" })).toHaveCount(0);

  await page.goto("/learn");
  await page.getByRole("searchbox").fill("jizya");
  await expect(page.getByRole("link", { name: /^Patience/ })).toHaveCount(0);
  await page.getByRole("link", { name: /^No compulsion in religion/ }).click();
  await step(page, "Detailed");
  await step(page, "Save");
  await page.locator("#differences-title").evaluate((e) => e.scrollIntoView());
  await expect.poll(() => page.evaluate(() => localStorage.getItem("niyyah:reading"))).toContain("differences");

  const { db, email } = await signedIn(page);
  await go(page, "Learn");
  await page.getByLabel("Show").selectOption("saved");
  await expect(page.getByRole("link", { name: /^No compulsion in religion/ })).toBeVisible();
  await expect.poll(async () => (await rows(db, "learn_reading", "topic, saved, part, level")).at(0)).toEqual({ topic: "no-compulsion", saved: true, part: "differences", level: "detailed" });

  const phone = await otherDevice(browser, email);
  await phone.goto("/learn");
  await phone.getByText("Continue reading").click();
  await expect(phone.getByRole("button", { name: "Detailed", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(phone.getByRole("heading", { name: "Where scholars differ" })).toBeInViewport();

  await go(page, "Settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});
