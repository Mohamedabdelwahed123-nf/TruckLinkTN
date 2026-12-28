import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { expectNoOverflow, signIn } from "./helpers";

const PUBLIC = ["/", "/search", "/about", "/terms", "/auth/login", "/auth/register"];
const AREAS = {
  "youssef@truckgo.tn": ["/client/dashboard", "/client/profile"],
  "driver@truckgo.tn": ["/driver/dashboard", "/driver/trips", "/driver/trips/new", "/driver/truck", "/driver/documents", "/driver/financials"],
  "admin@truckgo.tn": ["/admin", "/admin/drivers", "/admin/users", "/admin/bookings", "/admin/payments"],
} as const;
const WIDTHS = [320, 768, 1024, 1440];

async function check(page: Page, paths: readonly string[]): Promise<void> {
  const problems: string[] = [];
  page.on("console", (message) => message.type() === "error" && problems.push(`${page.url()} ${message.text()}`));
  page.on("pageerror", (error) => problems.push(`${page.url()} ${error.message}`));

  for (const path of paths) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoOverflow(page);
    }
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map(({ id, nodes }) => `${path} ${id}: ${nodes.map(({ target }) => target.join(" ")).join(" | ")}`)).toEqual([]);
  }
  expect(problems).toEqual([]);
}

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("public pages fit every width and pass the accessibility checks", async ({ page }) => {
  await check(page, PUBLIC);
});

for (const [email, paths] of Object.entries(AREAS)) {
  test(`pages of ${email} fit every width and pass the accessibility checks`, async ({ page }) => {
    await signIn(page, email);
    await check(page, paths);
  });
}
