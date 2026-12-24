import { randomUUID } from "node:crypto";
import { test as base, expect, type Browser, type Page } from "@playwright/test";
import { agreement } from "../src/lib/consent";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export { expect };
export const PASSWORD = "correct horse 9";
const API = process.env.NEXT_PUBLIC_SUPABASE_URL!, KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const MAIL = process.env.MAIL_URL ?? "http://127.0.0.1:54324";

export const newEmail = () => `t-${randomUUID().slice(0, 12)}@niyyah.test`;

/** Any error on the page fails the test. Name the ones a test expects with `allowed`. */
export const test = base.extend<{ allowed: RegExp }>({
  allowed: [/^$/, { option: true }],
  page: async ({ page, allowed }, run) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await run(page);
    // Safari says that it leaves out a setting for the keyboard, which other browsers use.
    expect(errors.filter((e) => !allowed.test(e) && !/"interactive-widget" not recognized/.test(e))).toEqual([]);
  },
});

/** The link in the newest email of that kind. */
export async function emailLink(to: string, type: "email" | "recovery"): Promise<string> {
  let link = "";
  await expect(async () => {
    const { messages } = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json();
    for (const { ID } of messages) {
      const { HTML } = await (await fetch(`${MAIL}/api/v1/message/${ID}`)).json();
      const found = [...HTML.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replaceAll("&amp;", "&")).find((l) => l.includes(`type=${type}`));
      if (found) { link = found; break; }
    }
    expect(link).not.toBe("");
  }).toPass({ timeout: 15_000 });
  return link;
}

/** A confirmed account, and a signed-in connection to look at what the database really holds. */
export async function newAccount(agreed = true) {
  const email = newEmail();
  const db = createClient(API, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await db.auth.signUp({ email, password: PASSWORD, options: { emailRedirectTo: "http://localhost:3000/auth/callback?next=/", data: agreed ? agreement() : {} } });
  expect(error).toBeNull();
  const token_hash = new URL(await emailLink(email, "email")).searchParams.get("token_hash")!;
  const verified = await db.auth.verifyOtp({ token_hash, type: "email" });
  expect(verified.error).toBeNull();
  return { email, db, userId: verified.data.user!.id };
}

export async function rows(db: SupabaseClient, table: string, columns = "*") {
  const { data, error } = await db.from(table).select(columns);
  expect(error).toBeNull();
  return data as unknown as Record<string, unknown>[];
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function onboard(page: Page, name = "Maryam") {
  await page.getByRole("button", { name: "Begin" }).click();
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Start my day" }).click();
  await expect(page.getByRole("heading", { level: 1, name: new RegExp(name) })).toBeVisible();
}

export async function signedIn(page: Page, name?: string) {
  const account = await newAccount();
  await signIn(page, account.email);
  await onboard(page, name);
  // Until this arrives, a second device would rightly be asked to begin.
  await expect.poll(async () => (await account.db.from("profiles").select("display_name")).data?.[0]?.display_name).toBeTruthy();
  return account;
}

/** A second device: its own browser profile, signed in to the same account. */
export async function otherDevice(browser: Browser, email: string) {
  const page = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
  await signIn(page, email);
  await expect(page.getByRole("heading", { level: 1, name: /^Good/ })).toBeVisible();
  return page;
}

/** Today shows a few things at first. This opens the full lists. */
export const everything = (page: Page) => page.getByRole("button", { name: /^Show everything/ }).click();

/** Opens a line that holds more, by its name. */
export const unfold = (page: Page, name: string) => page.getByRole("button", { name, exact: true, expanded: false }).click();

/** On a phone, the kinds of worship are in the list behind the Worship tab. */
export async function go(page: Page, name: string) {
  const link = (label: string) => page.getByRole("link", { name: label, exact: true }).locator("visible=true").first();
  if (["Prayer", "Quran", "Dhikr", "Fasting", "Ramadan"].includes(name) && !(await link(name).isVisible())) {
    await link("Worship").click();
    await expect(page).toHaveURL(/\/worship$/);
  }
  // And Settings is at the top of Today.
  if (name === "Settings" && !(await link(name).isVisible())) await go(page, "Today");
  // And Progress at the top of Goals.
  if (name === "Progress" && !(await link(name).isVisible())) await go(page, "Goals");
  await link(name).click();
  await expect(page).toHaveURL(new RegExp(name === "Today" ? "/$" : `/${name.toLowerCase()}$`));
}

/** Chooses from the menu at the end of a line. */
export async function choose(page: Page, line: string, action: string) {
  await page.getByRole("button", { name: `More for ${line}`, exact: true }).click();
  await page.getByRole("menuitem", { name: action }).click();
}

export const add = async (page: Page, placeholder: string, text: string) => {
  await page.getByPlaceholder(placeholder).fill(text);
  await page.getByPlaceholder(placeholder).press("Enter");
};
export const prayer = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
