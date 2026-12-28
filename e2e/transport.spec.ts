import { expect, test, type Browser, type Page } from "@playwright/test";
import { departureIn, signIn } from "./helpers";

async function open(browser: Browser, email: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, email);
  return page;
}

// Unique, so the test can run again on the same database.
const CARGO = `Poteries ${Date.now()}`;
const card = (page: Page) => page.getByRole("article").filter({ hasText: CARGO }).first();

test("a transport goes from publication to settlement", async ({ browser }) => {
  test.setTimeout(150_000);
  const driver = await open(browser, "driver@truckgo.tn");
  const client = await open(browser, "client@truckgo.tn");

  await test.step("the driver publishes a trip", async () => {
    await driver.goto("/driver/trips/new");
    await driver.getByLabel("Camion").selectOption({ label: "Mercedes-Benz Actros 1845, 22 t" });
    await driver.getByLabel("Ville de départ").selectOption("Tataouine");
    await driver.getByLabel("Ville d'arrivée").selectOption("Bizerte");
    await expect(driver.getByText("Prix conseillé, maximum")).toBeVisible();
    await driver.getByLabel("Date et heure de départ").fill(departureIn(2));
    await driver.getByLabel("Place libre").fill("10000");
    await driver.getByLabel("Votre prix").fill("900");
    await driver.getByRole("button", { name: "Publier le trajet" }).click();
    await driver.waitForURL("**/driver/trips");
    await expect(driver.getByRole("article").filter({ hasText: /Tataouine.*Bizerte/ }).first()).toContainText("Ouvert");
  });

  await test.step("the client finds it and offers a price", async () => {
    await client.goto("/search");
    await client.locator('main select[name=from]').selectOption("Tataouine");
    await client.getByRole("button", { name: "Chercher" }).click();
    await client.waitForURL(/Tataouine/);
    await client.locator('a[href^="/search/c"]').first().click();
    await client.getByLabel("Marchandise").fill(CARGO);
    await client.getByLabel("Poids").fill("2500");
    await client.getByLabel("Adresse d'enlèvement").fill("Port de Tataouine");
    await client.getByLabel("Adresse de livraison").fill("Marché central, Bizerte");
    await client.getByText("Proposer un prix").click();
    await client.getByLabel("Votre offre").fill("750");
    await client.getByRole("button", { name: "Envoyer mon offre" }).click();
    await client.waitForURL("**/client/dashboard");
    await expect(card(client)).toContainText("En négociation");
  });

  await test.step("the driver answers with another price", async () => {
    await driver.goto("/driver/dashboard");
    await expect(card(driver)).toContainText("750 TND");
    await card(driver).getByRole("button", { name: "Proposer un autre prix" }).click();
    await card(driver).getByLabel("Votre prix").fill("820");
    await card(driver).getByRole("button", { name: "Envoyer" }).click();
    await expect(card(driver)).toContainText("Votre offre est chez");
  });

  await test.step("the client accepts and pays", async () => {
    await client.reload();
    await card(client).getByRole("button", { name: /Accepter 820/ }).click();
    await card(client).getByRole("link", { name: /Payer 820/ }).click();
    await client.getByRole("button", { name: "Confirmer" }).click();
    await client.waitForURL("**/tracking/**");
    await expect(client.getByText("Départ prévu")).toBeVisible();
  });

  await test.step("the driver drives and delivers", async () => {
    await driver.goto("/driver/trips");
    await card(driver).getByRole("button", { name: "Partir" }).click();
    await driver.getByRole("dialog").getByRole("button", { name: "Partir" }).click();
    await expect(card(driver)).toContainText("En route");
    await client.reload();
    await expect(client.getByText("En route").first()).toBeVisible();
    await card(driver).getByRole("button", { name: "Terminer le trajet" }).click();
    await driver.getByRole("dialog").getByRole("button", { name: "Terminer le trajet" }).click();
    await expect(card(driver)).toContainText("Livrée");
  });

  await test.step("the client leaves a review", async () => {
    await client.reload();
    await client.locator("label").filter({ hasText: "5 sur 5" }).click();
    await client.getByLabel("Commentaire (facultatif)").fill("Livraison impeccable.");
    await client.getByRole("button", { name: "Publier mon avis" }).click();
    await expect(client.getByRole("button", { name: "Publier mon avis" })).toBeHidden();
  });

  await test.step("the admin pays the driver", async () => {
    const admin = await open(browser, "admin@truckgo.tn");
    await admin.goto("/admin/payments");
    const row = admin.getByRole("row").filter({ hasText: "Tataouine → Bizerte" }).first();
    // 820 minus the 5 % commission.
    await row.getByRole("button", { name: "Verser 779 TND" }).click();
    await admin.getByRole("dialog").getByRole("button", { name: "Marquer comme réglé" }).click();
    await expect(row).toContainText("Réglé");
  });
});
