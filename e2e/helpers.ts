import { expect, type Page } from "@playwright/test";
import { ADMIN, LOCAL_PASSWORDS } from "../scripts/seed/data";

const PASSWORDS = {
  admin: process.env.E2E_ADMIN_PASSWORD ?? LOCAL_PASSWORDS.admin,
  demo: process.env.E2E_DEMO_PASSWORD ?? LOCAL_PASSWORDS.demo,
};

export async function signIn(page: Page, email: string): Promise<void> {
  await page.goto("/auth/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(email === ADMIN.email ? PASSWORDS.admin : PASSWORDS.demo);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/auth"));
}

/** `datetime-local` value a number of days from now. */
export function departureIn(days: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  return `${date.toISOString().slice(0, 10)}T08:00`;
}

export async function expectNoOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${page.url()} défile horizontalement`).toBeLessThanOrEqual(0);
}
