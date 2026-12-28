import { expect, test } from "@playwright/test";

const FIRST = "Premier-mot-2026";
const SECOND = "Second-mot-2027";

test("a client books, pays, cancels, then changes their password without being signed out", async ({ page, browser }) => {
  const email = `cliente.${Date.now()}@example.com`;

  await test.step("signs up", async () => {
    await page.goto("/auth/register");
    await page.getByLabel("Prénom").fill("Nour");
    await page.getByLabel("Nom", { exact: true }).fill("Test");
    await page.getByLabel("Téléphone").fill(`5${String(Date.now()).slice(-7)}`);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill(FIRST);
    await page.getByRole("button", { name: /Créer/ }).click();
    await page.waitForURL("**/client/dashboard");
  });

  await test.step("books at the asked price and pays", async () => {
    await page.goto("/search");
    await page.locator('a[href^="/search/c"]').first().click();
    await page.getByLabel("Marchandise").fill("Livres");
    await page.getByLabel("Poids").fill("50");
    await page.getByLabel("Adresse d'enlèvement").fill("1 rue de Marseille");
    await page.getByLabel("Adresse de livraison").fill("2 avenue de Carthage");
    await page.getByRole("button", { name: /Réserver/ }).click();
    await page.waitForURL("**/checkout/**");
    await page.getByRole("button", { name: "Confirmer" }).click();
    await page.waitForURL("**/tracking/**");
  });

  await test.step("cancels before departure", async () => {
    await page.goto("/client/dashboard");
    await page.getByRole("button", { name: "Annuler", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("paiement annulé en totalité");
    await page.getByRole("dialog").getByRole("button", { name: "Annuler la réservation" }).click();
    await expect(page.getByRole("article").first()).toContainText("Annulée");
  });

  await test.step("changes password: this device stays signed in, the other does not", async () => {
    const other = await (await browser.newContext({ storageState: await page.context().storageState() })).newPage();
    await other.goto("/client/profile");
    await expect(other).toHaveURL(/profile/);

    await page.goto("/client/profile");
    await page.getByLabel("Mot de passe actuel", { exact: true }).fill(FIRST);
    await page.getByLabel("Nouveau mot de passe", { exact: true }).fill(SECOND);
    await page.getByRole("button", { name: "Changer le mot de passe" }).click();
    await expect(page.getByText("Mot de passe changé")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.reload();
    await expect(page).toHaveURL(/client\/profile/);

    await other.reload();
    await expect(other).toHaveURL(/auth\/login/);
  });
});
