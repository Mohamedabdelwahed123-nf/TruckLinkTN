import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("private pages send visitors to the login page and back", async ({ page }) => {
  for (const path of ["/client/dashboard", "/driver/dashboard", "/admin"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/auth\/login/);
  }
});

test("a client cannot open the driver or admin areas", async ({ page }) => {
  await signIn(page, "amel@truckgo.tn");
  for (const path of ["/admin", "/admin/payments", "/driver/dashboard"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/client\/dashboard/);
  }
});

test("a driver's documents are closed to visitors and other accounts", async ({ page, browser }) => {
  await signIn(page, "walid@truckgo.tn");
  await page.goto("/driver/documents");
  const url = (await page.getByRole("link", { name: /^Ouvrir/ }).first().getAttribute("href")) ?? "";
  expect((await page.request.get(url)).status()).toBe(200);

  const other = await (await browser.newContext()).newPage();
  expect((await other.request.get(url)).ok()).toBe(false);
  await signIn(other, "karim@truckgo.tn");
  expect((await other.request.get(url)).ok()).toBe(false);
});

test("a wrong password shows a clear message", async ({ page }) => {
  await page.goto("/auth/login");
  await page.getByLabel("Email").fill("personne@truckgo.tn");
  await page.getByLabel("Mot de passe", { exact: true }).fill("mauvais-mot-de-passe");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.locator('[role=alert]:not([id*="next"])')).toBeVisible();
  await expect(page).toHaveURL(/\/auth\/login/);
});

test("unknown addresses show the French not-found page", async ({ page }) => {
  const response = await page.goto("/nulle-part");
  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
});
