import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { signIn } from "./helpers";

const DOCUMENTS = ["Carte d'identité, recto", "Carte d'identité, verso", "Permis de conduire", "Carte grise", "Attestation d'assurance"];

test("a new driver signs up, sends a file and is approved", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const image = await sharp({ create: { width: 60, height: 40, channels: 3, background: "#888" } }).png().toBuffer();

  await page.goto("/driver/register");
  await expect(page).toHaveURL(/auth\/register\?role=DRIVER/);
  await page.getByLabel("Prénom").fill("Ines");
  await page.getByLabel("Nom", { exact: true }).fill("Routière");
  await page.getByLabel("Téléphone").fill("22987654");
  await page.getByLabel("Email").fill("ines.e2e@truckgo.tn");
  await page.getByLabel("Mot de passe", { exact: true }).fill("un-mot-de-passe-e2e");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await page.waitForURL("**/driver/dashboard");
  await expect(page.getByText("Avant votre premier trajet")).toBeVisible();

  await page.goto("/driver/trips/new");
  await expect(page.getByText("Votre dossier doit être validé")).toBeVisible();

  await page.goto("/driver/documents");
  for (const [index, label] of DOCUMENTS.entries()) {
    const row = page.getByRole("listitem").filter({ hasText: label });
    await row.locator("input[type=file]").setInputFiles({ name: `doc${index}.png`, mimeType: "image/png", buffer: image });
    await expect(row).toContainText("En vérification");
  }

  await page.goto("/driver/truck/new");
  await page.getByLabel("Marque").fill("Volvo");
  await page.getByLabel("Modèle").fill("FH 500");
  await page.getByLabel("Année").fill("2024");
  await page.getByLabel("Charge utile").fill("20");
  await page.getByLabel("Numéro de série (VIN)").fill("E2EVIN0000000001");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await page.waitForURL("**/driver/truck");
  await expect(page.getByText("Volvo FH 500")).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  await signIn(admin, "admin@truckgo.tn");
  await admin.goto("/admin/drivers");
  const file = admin.getByRole("article").filter({ hasText: "Ines Routière" });
  const document = await admin.request.get((await file.getByRole("link").first().getAttribute("href")) ?? "");
  expect(document.headers()["content-type"]).toBe("image/png");
  await file.getByRole("button", { name: "Valider le dossier" }).click();
  await expect(file).toContainText("Vérifié");

  await page.goto("/driver/trips/new");
  await expect(page.getByRole("button", { name: "Publier le trajet" })).toBeVisible();
});

test("a wrong file is refused with a reason", async ({ page }) => {
  await signIn(page, "rania@truckgo.tn");
  await page.goto("/driver/documents");
  const row = page.getByRole("listitem").filter({ hasText: "Carte grise" });
  await row.locator("input[type=file]").setInputFiles({ name: "faux.png", mimeType: "image/png", buffer: Buffer.from("<html>pas une image</html>") });
  await expect(page.locator("[data-sonner-toast]")).toBeVisible();
  await expect(row).not.toContainText("En vérification");
});
