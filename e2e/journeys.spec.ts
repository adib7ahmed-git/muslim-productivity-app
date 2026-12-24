import { add, choose, emailLink, everything, expect, go, newAccount, newEmail, onboard, otherDevice, PASSWORD, prayer, rows, signedIn, signIn, test, unfold } from "./helpers";

test("a new user registers, confirms by email and completes onboarding @phone", async ({ page }) => {
  const email = newEmail();
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toHaveCount(0);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Tick both boxes to go on.")).toBeVisible();
  for (const box of await page.getByRole("checkbox").all()) { await expect(box).not.toBeChecked(); await box.click(); }
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto(await emailLink(email, "email"));
  await onboard(page, "Amina");
  await everything(page);
  await expect(page.getByText("0 of 6 done")).toBeVisible();
});

test("an account from before the privacy policy is asked once, on every device @phone", async ({ page, browser }) => {
  const { email } = await newAccount(false);
  await signIn(page, email);
  await expect(page.getByRole("heading", { name: "Your records, your choice" })).toBeVisible();
  const other = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
  await signIn(other, email);
  await expect(other.getByRole("heading", { name: "Your records, your choice" })).toBeVisible();
  await page.getByRole("button", { name: "Agree and continue" }).click();
  await expect(page.getByText("Tick both boxes to go on.")).toBeVisible();
  for (const box of await page.getByRole("checkbox").all()) await box.click();
  await page.getByRole("button", { name: "Agree and continue" }).click();
  await onboard(page);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: /Maryam/ })).toBeVisible();
  await other.reload();
  await expect(other.getByRole("heading", { level: 1, name: /Maryam/ })).toBeVisible();
});

test.describe("not agreeing", () => {
  // The session of a deleted account, and then signing in to it, are refused.
  test.use({ allowed: /status of 40[03]/ });
  test("someone who does not agree can delete the account instead", async ({ page }) => {
    const { email } = await newAccount(false);
    await signIn(page, email);
    await page.getByRole("button", { name: "Delete my account", exact: true }).click();
    await page.getByRole("button", { name: "Delete my account and data" }).click();
    await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
    await signIn(page, email);
    await expect(page.getByText("That email and password do not match.")).toBeVisible();
  });
});

test("the privacy policy opens without an account @phone", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy policy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
});

test("a user tracks five prayers, undoes one, and signs out and in without losing them @phone", async ({ page }) => {
  const { email, db } = await signedIn(page);
  for (const name of ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]) await prayer(page, name).click();
  await expect(page.getByText("All five prayed")).toBeVisible();
  await prayer(page, "Isha").click();
  await expect(page.getByText("4 of 5 prayed")).toBeVisible();
  await go(page, "Settings");
  await expect(page.getByText("Everything is saved to your account.")).toBeVisible();
  expect((await rows(db, "prayer_logs")).map((r) => r.prayer).sort()).toEqual(["asr", "dhuhr", "fajr", "maghrib"]);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await signIn(page, email);
  await expect(page.getByText("4 of 5 prayed")).toBeVisible();
});

test("a user creates, completes, edits and removes habits @phone", async ({ page }) => {
  const { db } = await signedIn(page);
  await go(page, "Goals");
  await add(page, "Add a habit", "Walk");
  await expect(page.getByRole("checkbox", { name: "Walk", exact: true })).toBeVisible();
  await unfold(page, "Edit habits");
  const boxes = page.getByRole("checkbox", { name: /^Walk,/ });
  await boxes.last().click();
  await expect(page.getByText("1 in a row, best 1")).toBeVisible();
  await choose(page, "Walk", "Edit");
  await page.getByRole("dialog", { name: "Edit habit" }).getByLabel("Name").fill("Evening walk");
  await page.getByRole("button", { name: "Save" }).click();
  await expect.poll(async () => (await rows(db, "habits")).map((r) => r.name)).toEqual(["Evening walk"]);
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Evening walk", exact: true })).toBeChecked();
  await unfold(page, "Edit habits");
  await choose(page, "Evening walk", "Remove");
  await page.getByRole("button", { name: "Undo" }).click();
  await choose(page, "Evening walk", "Remove");
  await expect.poll(async () => (await rows(db, "habits"))[0].until).not.toBeNull();
  await page.reload();
  await expect(page.getByText("Habits repeat, so you only add them once.")).toBeVisible();
});

test("a user records, corrects and resets Quran reading @phone", async ({ page }) => {
  const { db } = await signedIn(page);
  const pages = page.getByLabel("Pages read", { exact: true });
  await everything(page);
  await page.getByRole("button", { name: "One page more" }).click();
  await expect(pages).toHaveValue("1");
  await pages.fill("20");
  await expect(page.getByText("1 of 6 done")).toBeVisible();
  await expect.poll(async () => (await rows(db, "days"))[0]?.quran_pages).toBe(20);
  await pages.fill("999");
  await pages.blur();
  await expect(pages).toHaveValue("604");
  await pages.fill("");
  await pages.blur();
  await expect(pages).toHaveValue("0");
  await expect(page.getByText("0 of 6 done")).toBeVisible();
  await page.waitForTimeout(1200);
  await page.reload();
  await everything(page);
  await expect(pages).toHaveValue("0");
});

test("a user creates, edits, completes, deletes and restores tasks @phone", async ({ page }) => {
  const { db } = await signedIn(page);
  await everything(page);
  await expect(page.getByRole("button", { name: "Add", exact: true }).first()).toBeDisabled();
  await add(page, "Add a goal", "   ");
  for (const title of ["one", "two", "three"]) await add(page, "Add a goal", title);
  const titles = page.getByLabel("Goal title");
  await expect(titles).toHaveCount(3);
  await titles.first().fill("");
  await titles.first().blur();
  await expect(titles.first()).toHaveValue("one");
  await choose(page, "one", "Edit");
  await page.getByRole("dialog").getByRole("button", { name: "High" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("High priority").locator("visible=true").first()).toBeVisible();
  await page.getByRole("checkbox", { name: "two" }).click();
  await choose(page, "three", "Delete");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("1 of 3 done")).toBeVisible();
  await expect.poll(async () => (await rows(db, "goals")).map((r) => [r.title, r.priority, Boolean(r.completed_at)]).sort())
    .toEqual([["one", "high", false], ["three", "medium", false], ["two", "medium", true]]);
  await choose(page, "two", "Delete");
  await expect.poll(async () => (await rows(db, "goals")).length).toBe(2);
});

test("a user records fasts, and only days that have come @phone", async ({ page }) => {
  const { db } = await signedIn(page);
  await go(page, "Fasting");
  await page.getByRole("button", { name: "I fasted today" }).click();
  await expect(page.getByRole("button", { name: "Undo this fast" })).toBeVisible();
  await unfold(page, "Coming up");
  await page.getByRole("region", { name: "Coming up" }).getByRole("button").nth(1).click();
  await page.getByRole("button", { name: "I intend to fast" }).click();
  await expect.poll(async () => (await rows(db, "fasts")).map((r) => r.status).sort()).toEqual(["intended", "kept"]);
  await page.reload();
  await page.getByRole("button", { name: "Undo this fast" }).click();
  await expect.poll(async () => (await rows(db, "fasts")).map((r) => r.status)).toEqual(["intended"]);
});

test("entries made on a phone show on a computer", async ({ page, browser }) => {
  const { email } = await signedIn(page);
  await prayer(page, "Fajr").click();
  await everything(page);
  await add(page, "Add a goal", "Call home");
  await page.waitForTimeout(1500);
  const phone = await otherDevice(browser, email);
  await phone.setViewportSize({ width: 390, height: 844 });
  await expect(phone.getByText("1 of 5 prayed")).toBeVisible();
  await expect(phone.getByRole("checkbox", { name: "Call home" })).toBeVisible();
  expect(await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test.describe("password reset", () => {
  test.use({ allowed: /status of 400/ });
  test("a user resets a forgotten password from another browser", async ({ page, browser }) => {
    const { email } = await newAccount();
    await signIn(page, email, "wrong password");
    await expect(page.getByText("That email and password do not match.")).toBeVisible();
    await page.getByRole("button", { name: "I forgot my password" }).click();
    await page.getByRole("button", { name: "Send the link" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    const other = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
    const link = await emailLink(email, "recovery");
    await other.goto(link);
    await other.getByLabel(/^New password/).fill("a different one 7");
    await other.getByRole("button", { name: "Save password" }).click();
    await expect(other.getByRole("button", { name: "Begin" })).toBeVisible();
    await signIn(page, email, "a different one 7");
    await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
    // A link works once.
    const third = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
    await third.goto(link);
    await expect(third.getByText("That link has expired")).toBeVisible();
  });
});
