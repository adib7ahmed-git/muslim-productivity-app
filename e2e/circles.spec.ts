import { execFileSync } from "node:child_process";
import type { Browser, Page } from "@playwright/test";
import { choose, expect, go, newAccount, onboard, otherDevice, signedIn, test } from "./helpers";

const DATABASE = process.env.DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const sql = (query: string) => execFileSync("psql", [DATABASE, "-qXAt", "-v", "ON_ERROR_STOP=1", "-c", query]).toString().trim();
const press = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true }).click();
const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "This Circle" }).getByRole("link", { name }).click();
const today = () => new Date().toISOString().slice(0, 10);

type Account = Awaited<ReturnType<typeof newAccount>>;
async function rpc<T = unknown>({ db }: Account, name: string, args: object = {}) {
  const { data, error } = await db.rpc(name, args);
  expect(error, name).toBeNull();
  return data as T;
}
/** A person with their own browser. */
async function person(browser: Browser, name: string, options: object = {}) {
  const page = await (await browser.newContext({ serviceWorkers: "block", ...options })).newPage();
  return { page, ...(await signedIn(page, name)) };
}
const circle = (by: Account, change: object = {}) => rpc<string>(by, "save_circle", { p_circle: null, p_name: "Maryam", p_details: { name: "Steady", description: "", purpose: "faith", cover: "forest", ...change } });
const challenge = (by: Account, id: string, change: object = {}) =>
  rpc<string>(by, "save_challenge", { p_circle: id, p_challenge: null, p_today: today(), p_details: { kind: "each", title: "Tahajjud", category: "faith", frequency: "daily", target: 1, starts_on: today(), ends_on: today(), ...change } });
async function join(by: Account, id: string, who: Account, name: string) {
  const code = await rpc<string>(by, "create_circle_link", { p_circle: id, p_days: 7 });
  await rpc(who, "join_circle", { p_code: code, p_name: name });
}

test("a Circle from the first tap to a shared check-in, on two phones @phone", async ({ page, browser }) => {
  test.slow();
  const maryam = await signedIn(page, "Maryam");
  await go(page, "Circles");
  await press(page, "Create a Circle");
  await page.getByLabel("Name", { exact: true }).fill("The Fajr five");
  await page.getByLabel("Purpose").selectOption("quran");
  await page.getByLabel("Description (optional)").fill("Before work");
  await press(page, "Continue");
  await press(page, "Create the Circle");
  await expect(page.getByRole("heading", { level: 1, name: "The Fajr five" })).toBeVisible();
  await expect(page.getByText("Before work")).toBeVisible();

  // An invitation link, which Yusuf opens before he is signed in.
  await page.getByRole("button", { name: "Invite someone" }).first().click();
  await press(page, "Make a link");
  const link = await page.getByText(/\/circles\/join#/).innerText();
  await press(page, "Close");
  const yusuf = await newAccount();
  const other = await (await browser.newContext({ serviceWorkers: "block", viewport: { width: 375, height: 700 } })).newPage();
  await other.goto(link);
  await expect(other.getByText("Someone invited you to their Circle")).toBeVisible();
  await expect(other.getByText("The Fajr five")).toHaveCount(0);
  await other.getByRole("link", { name: "Sign in" }).click();
  await other.getByLabel("Email").fill(yusuf.email);
  await other.getByLabel("Password").fill("correct horse 9");
  await press(other, "Sign in");
  await expect(other.getByRole("heading", { name: "The Fajr five" })).toBeVisible();
  await other.getByLabel("What should this Circle call you?").fill("Yusuf");
  await press(other, "Join the Circle");
  // The app wants to be set up once, and then goes on where he was: in the Circle.
  await press(other, "Begin");
  await other.getByLabel("Your name").fill("Yusuf");
  await press(other, "Continue");
  await press(other, "Continue");
  await press(other, "Start my day");
  await expect(other.getByRole("heading", { level: 1, name: "The Fajr five" })).toBeVisible();
  await expect(other.getByText("2 members")).toBeVisible();

  // A challenge from an idea.
  await press(page, "Start a challenge");
  await press(page, "Read Quran every day");
  await press(page, "Start");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Check in: Read Quran every day" }).click();
  await expect(page.getByText("Checked in, private to you")).toBeVisible();

  await other.reload();
  await tab(other, "Challenges");
  await other.getByRole("button", { name: /^Read Quran every day/ }).click();
  await expect(other.getByText("Maryam", { exact: true })).toBeVisible();
  await expect(other.getByText(/\d shared/)).toHaveCount(0);
  await press(other, "Shared");
  await press(other, "Join");
  await expect(other.getByText("You have done 0 of 30")).toBeVisible();
  await press(other, "Check in");
  await other.getByLabel("A reflection, always only for you").fill("Only mine");
  await other.getByLabel("A message with it (optional)").fill("Al-Mulk today");
  await expect(other.getByText("Your Circle reads: Yusuf checked in to Read Quran every day.")).toBeVisible();
  await press(other, "Save");
  await expect(other.getByText("You have done 1 of 30")).toBeVisible();
  await press(other, "Close");

  // Maryam sees it, without the reflection, and answers.
  await page.reload();
  await tab(page, "Activity");
  const post = page.getByRole("article").filter({ hasText: "Al-Mulk today" });
  await expect(post).toContainText("Yusuf checked in to Read Quran every day");
  await expect(page.getByText("Only mine")).toHaveCount(0);
  await post.getByRole("button", { name: "React" }).click();
  await post.getByRole("button", { name: "Dua" }).click();
  await expect(post.getByRole("button", { name: "Dua, from you" })).toBeVisible();
  await post.getByRole("button", { name: "Comment" }).click();
  await post.getByLabel("Your comment").fill("May Allah accept it");
  await post.getByRole("button", { name: "Send" }).click();
  await expect(post.getByText("May Allah accept it")).toBeVisible();

  // And Yusuf hears of it: the tab says so.
  await other.reload();
  await other.getByRole("link", { name: /^New: ?Circles$/ }).filter({ visible: true }).first().click();
  await other.getByRole("button", { name: /^Notifications, \d new/ }).click();
  await expect(other.getByRole("link", { name: /Maryam commented on your post/ })).toBeVisible();
  await expect(other.getByRole("link", { name: /Maryam reacted to your post/ })).toBeVisible();
  await press(other, "Close");
  await expect(other.getByRole("button", { name: "Notifications", exact: true })).toBeVisible();

  // It is all there on a new device.
  const again = await otherDevice(browser, maryam.email);
  await go(again, "Circles");
  await again.getByRole("link", { name: /The Fajr five/ }).click();
  await expect(again.getByRole("checkbox", { name: "Check in: Read Quran every day" })).toBeChecked();
});

test("a check-in says no more than its author chose", async ({ browser }) => {
  const maryam = await person(browser, "Maryam"), amina = await newAccount();
  const id = await circle(maryam);
  await join(maryam, id, amina, "Amina");
  await challenge(maryam, id);
  const seen = async () => JSON.stringify([await rpc(amina, "circle_view", { p_circle: id, p_today: today() }), await rpc(amina, "circle_feed", { p_circle: id, p_kinds: ["checkin", "reflection"] })]);
  const { page } = maryam;
  await page.goto(`/circles/${id}`);

  await page.getByRole("button", { name: /^Tahajjud/ }).click();
  await page.getByLabel("A reflection, always only for you").fill("Tired but glad");
  await expect(page.getByText("Only you see this.")).toBeVisible();
  await press(page, "Save");
  await expect(page.getByRole("checkbox", { name: "Check in: Tahajjud" })).toBeChecked();
  expect(await seen()).not.toContain("Tired");
  expect(await rpc(amina, "circle_feed", { p_circle: id, p_kinds: ["checkin"] })).toEqual([]);

  await page.getByRole("button", { name: /^Tahajjud/ }).click();
  await press(page, "My Circle");
  await page.getByRole("switch", { name: "Say only that I met a goal" }).click();
  await expect(page.getByText("Your Circle reads: Maryam met a goal.")).toBeVisible();
  await press(page, "Save");
  await expect(page.getByText("Your Circle knows that you met a goal")).toBeVisible();
  const [general] = await rpc<Record<string, unknown>[]>(amina, "circle_feed", { p_circle: id, p_kinds: ["checkin"] });
  expect(general).toMatchObject({ met: true, challenge: null, amount: null });

  // Taken back altogether.
  await page.getByRole("button", { name: /^Tahajjud/ }).click();
  await press(page, "Remove");
  await expect(page.getByRole("checkbox", { name: "Check in: Tahajjud" })).not.toBeChecked();
  expect(await rpc(amina, "circle_feed", { p_circle: id, p_kinds: ["checkin"] })).toEqual([]);
});

test("a shared goal adds up what people share", async ({ browser }) => {
  const maryam = await person(browser, "Maryam"), amina = await newAccount();
  const id = await circle(maryam);
  await join(maryam, id, amina, "Amina");
  const { page } = maryam;
  await page.goto(`/circles/${id}`);
  await press(page, "Start a challenge");
  await press(page, "Write your own");
  await press(page, "One total together");
  await page.getByLabel("Title").fill("Quran sessions");
  await page.getByLabel("Total to reach").fill("100");
  await page.getByLabel("Of what (optional)").fill("sessions");
  await press(page, "Start");
  await expect(page.getByText(/^Your Circle has done 0 of its 100 sessions/)).toBeVisible();
  const { challenges } = await rpc<{ challenges: { id: string }[] }>(amina, "circle_view", { p_circle: id, p_today: today() });
  await rpc(amina, "check_in", { p_challenge: challenges[0].id, p_date: today(), p_today: today(), p_amount: 50, p_visibility: "circle" });

  await press(page, "Add to Quran sessions");
  await page.getByLabel(/^How much you add/).fill("32");
  await expect(page.getByText(/stays out of the Circle’s total/)).toBeVisible();
  await press(page, "My Circle");
  await press(page, "Save");
  await expect(page.getByText(/^Your Circle has done 82 of its 100 sessions/)).toBeVisible();
  await tab(page, "Activity");
  // The overview shows it too, and stays in the page, hidden, after moving on.
  await expect(page.getByText("Your Circle is halfway: Quran sessions").locator("visible=true")).toBeVisible();
});

test("wrong, expired and used invitations open nothing", async ({ browser }) => {
  const maryam = await newAccount(), amina = await person(browser, "Amina"), { page } = amina;
  const id = await circle(maryam);
  const old = await rpc<string>(maryam, "create_circle_link", { p_circle: id, p_days: 1 }), once = await rpc<string>(maryam, "create_circle_link", { p_circle: id, p_days: 7, p_uses: 1 });
  sql(`update public.circle_invites set expires_at = now() - interval '1 minute' where code = '${old}'`);
  await rpc(await newAccount(), "join_circle", { p_code: once, p_name: "First" });
  await page.goto("/circles/join");
  for (const code of ["ABCDE-12345", old, once]) {
    await page.getByLabel("Invitation code").fill(code);
    await press(page, "Open the invitation");
    await expect(page.getByText("This invitation does not work.")).toBeVisible();
    await press(page, "Enter another code");
  }
  // Nor does the address of the Circle.
  await page.goto(`/circles/${id}`);
  await expect(page.getByText("This Circle is not open to you")).toBeVisible();
  await expect(page.getByText("Steady")).toHaveCount(0);
});

test("asking to join a Circle that can be found, and being let in", async ({ browser }) => {
  const name = `Walkers ${Date.now().toString(36)}`;
  const maryam = await person(browser, "Maryam"), amina = await person(browser, "Amina");
  const id = await circle(maryam, { name, listed: true });
  await amina.page.goto("/circles/join");
  await amina.page.getByLabel("Search by name").fill(name);
  await press(amina.page, `Ask to join ${name}`);
  await amina.page.getByLabel(/^A few words/).fill("Salam, I live nearby");
  await press(amina.page, "Ask to join");
  await expect(amina.page.getByText("Asked", { exact: true })).toBeVisible();
  await go(amina.page, "Circles");
  await expect(amina.page.getByRole("heading", { name: "Waiting for an answer" })).toBeVisible();

  await maryam.page.goto(`/circles/${id}/members`);
  await expect(maryam.page.getByText("Salam, I live nearby")).toBeVisible();
  await press(maryam.page, "Let Amina in");
  await expect(maryam.page.getByRole("button", { name: "More for Amina" })).toBeVisible();
  await amina.page.reload();
  await amina.page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(amina.page.getByRole("heading", { level: 1, name })).toBeVisible();
});

test("an invitation by address, and choosing what to hear about", async ({ browser }) => {
  const maryam = await newAccount(), amina = await person(browser, "Amina"), { page } = amina;
  const id = await circle(maryam);
  await rpc(maryam, "invite_to_circle", { p_circle: id, p_email: amina.email.toUpperCase() });
  await page.reload();
  await page.getByRole("link", { name: /^Circles.*One invitation/ }).click();
  await press(page, "Accept the invitation to Steady");
  await expect(page.getByRole("heading", { level: 1, name: "Steady" })).toBeVisible();

  await page.goto("/settings#circles");
  await page.getByRole("switch", { name: "Announcements" }).click();
  await expect(page.getByRole("switch", { name: "Announcements" })).not.toBeChecked();
  await rpc(maryam, "post_to_circle", { p_circle: id, p_kind: "announcement", p_body: "Hello" });
  expect(await rpc<{ kind: string }[]>(amina, "circle_news")).toEqual([]);
  await page.reload();
  await expect(page.getByRole("switch", { name: "Announcements" })).not.toBeChecked();
});

test("moderators look after a Circle, and members cannot", async ({ browser }) => {
  test.slow();
  const maryam = await person(browser, "Maryam"), amina = await person(browser, "Amina"), yusuf = await newAccount();
  const id = await circle(maryam);
  await join(maryam, id, amina, "Amina");
  await join(maryam, id, yusuf, "Yusuf");
  const post = await rpc<string>(yusuf, "post_to_circle", { p_circle: id, p_kind: "discussion", p_body: "Something unkind" });

  // A member is offered nothing that belongs to others, and can report.
  const a = amina.page, m = maryam.page;
  await a.goto(`/circles/${id}/settings`);
  await expect(a.getByRole("button", { name: "Leave the Circle" })).toBeVisible();
  await expect(a.getByRole("button", { name: /^(Edit|Delete the Circle)$/ })).toHaveCount(0);
  await a.goto(`/circles/${id}/activity`);
  await a.getByRole("button", { name: "More for the post by Yusuf" }).first().click();
  await expect(a.getByRole("menuitem", { name: "Delete" })).toHaveCount(0);
  await a.getByRole("menuitem", { name: "Report" }).click();
  await press(a, "Send the report");
  await expect(a.getByText("Thank you. It has been sent.")).toBeVisible();

  await m.goto(`/circles/${id}/members`);
  await expect(m.getByText("Something unkind")).toBeVisible();
  await press(m, "Delete the post");
  await expect(m.getByRole("heading", { name: "Reports" })).toHaveCount(0);
  expect(sql(`select count(*) from public.circle_posts where id = '${post}'`)).toBe("0");
  await choose(m, "Amina", "Make a moderator");
  await expect(m.getByText(/^Moderator, since/)).toBeVisible();
  await choose(m, "Yusuf", "Remove for good");
  await press(m, "Remove");
  await expect(m.getByRole("heading", { name: "Removed for good" })).toBeVisible();
  const { error } = await yusuf.db.rpc("circle_view", { p_circle: id, p_today: today() });
  expect(error?.message).toBe("not-a-member");

  // The creator leaves, and the moderator goes on.
  await m.goto(`/circles/${id}/settings`);
  await press(m, "Leave the Circle");
  await expect(m.getByText("The Circle goes to Amina.")).toBeVisible();
  await press(m, "Leave");
  await expect(m.getByRole("heading", { name: "Better together. Stronger with intention." })).toBeVisible();
  await a.goto(`/circles/${id}/settings`);
  await expect(a.getByRole("button", { name: "Delete the Circle" })).toBeVisible();
});

test("blocking someone hides each from the other", async ({ browser }) => {
  const maryam = await person(browser, "Maryam"), yusuf = await newAccount(), { page } = maryam;
  const id = await circle(maryam);
  await join(maryam, id, yusuf, "Yusuf");
  await rpc(yusuf, "post_to_circle", { p_circle: id, p_kind: "discussion", p_body: "Words of Yusuf" });
  await page.goto(`/circles/${id}/activity`);
  await expect(page.getByText("Words of Yusuf")).toBeVisible();
  await page.getByRole("button", { name: "More for the post by Yusuf" }).first().click();
  await page.getByRole("menuitem", { name: "Block Yusuf" }).click();
  await expect(page.getByText("Words of Yusuf")).toHaveCount(0);
  await page.goto("/settings#circles");
  await press(page, "Unblock");
  await page.goto(`/circles/${id}/activity`);
  await expect(page.getByText("Words of Yusuf")).toBeVisible();
});

// Signing out of an account that is gone answers 403.
test.describe("leaving the app", () => {
  test.use({ allowed: /status of 403/ });
  test("signing out leaves nothing of a Circle, and deleting the account leaves it", async ({ page }) => {
    const maryam = await signedIn(page, "Maryam"), amina = await newAccount();
    const id = await circle(maryam);
    await join(maryam, id, amina, "Amina");
    await rpc(maryam, "post_to_circle", { p_circle: id, p_kind: "discussion", p_body: "Mine" });
    await page.goto(`/circles/${id}/activity`);
    await expect(page.getByText("Mine", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain("Steady");
    await go(page, "Settings");
    await press(page, "Delete my account");
    await press(page, "Delete my account and data");
    await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
    const view = await rpc<{ me: { role: string }; members: unknown[] }>(amina, "circle_view", { p_circle: id, p_today: today() });
    expect([view.me.role, view.members.length]).toEqual(["creator", 1]);
    expect(sql(`select count(*) from public.circle_posts where circle_id = '${id}' and body = 'Mine'`)).toBe("0");
  });
});

test.describe("without a connection", () => {
  test.use({ allowed: /Failed to load resource|ERR_|fetch/ });
  test("a check-in says that it was not saved", async ({ page, context }) => {
    const maryam = await signedIn(page, "Maryam"), id = await circle(maryam);
    await challenge(maryam, id);
    await page.goto(`/circles/${id}`);
    const check = page.getByRole("checkbox", { name: "Check in: Tahajjud" });
    await expect(check).toBeVisible();
    await context.setOffline(true);
    await check.click();
    await expect(page.getByText("Not saved. Check your connection and try again.")).toBeVisible();
    await expect(check).not.toBeChecked();
    await context.setOffline(false);
    await expect(page.getByText("You are not connected.")).toHaveCount(0);
    await check.click();
    await expect(check).toBeChecked();
  });
});

test("an account is needed, and says so", async ({ page }) => {
  await page.goto("/");
  await onboard(page);
  await go(page, "Circles");
  await expect(page.getByRole("heading", { name: "Better together. Stronger with intention." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create an account" })).toBeVisible();
});

test("every part of a Circle fits a small phone, and can be pressed @phone", async ({ browser }) => {
  test.slow();
  const maryam = await person(browser, "Maryam", { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }), amina = await newAccount(), { page } = maryam;
  const long = "Abdulrahmanabdulrahmanabdulrahmanabdulra";
  const id = await circle(maryam, { name: "A Circle with quite a long name for a very small phone", description: "word ".repeat(40) });
  await join(maryam, id, amina, long);
  const each = await challenge(maryam, id, { title: "Supercalifragilisticexpialidociousness every morning and evening" });
  await challenge(maryam, id, { kind: "together", title: "Together", target: 1000000, unit: "minutes" });
  await rpc(amina, "join_challenge", { p_challenge: each, p_visibility: "circle", p_today: today() });
  await rpc(amina, "check_in", { p_challenge: each, p_date: today(), p_today: today(), p_amount: 1, p_visibility: "circle", p_message: "x".repeat(300) });
  await rpc(maryam, "check_in", { p_challenge: each, p_date: today(), p_today: today(), p_amount: 1, p_visibility: "private", p_reflection: "y".repeat(300) });
  for (const view of ["", "/challenges", "/activity", "/members", "/you", "/settings"]) {
    await page.goto(`/circles/${id}${view}`);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator("main [aria-busy=true]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), view).toBeLessThanOrEqual(0);
    const small = await page.locator("main button:visible, main a[class*=min-h]:visible").evaluateAll((all) => all.map((e) => ({ name: e.getAttribute("aria-label") ?? e.textContent, height: e.getBoundingClientRect().height })).filter((e) => e.height < 40));
    expect(small, view).toEqual([]);
  }
  // Where nothing has happened yet.
  await page.goto("/circles");
  await expect(page.getByRole("link", { name: /A Circle with quite/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
