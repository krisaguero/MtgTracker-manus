import { expect, test } from "@playwright/test";

const ROUTES = [
  { path: "/", heading: "Browse Magic releases" },
  { path: "/blog", heading: "Blog" },
  { path: "/trade-pod", heading: "Trade proposals & approvals" },
] as const;

for (const route of ROUTES) {
  test(`smoke: ${route.path} renders its expected page without runtime errors`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
    expect(response, `No HTTP response for ${route.path}`).not.toBeNull();
    expect(response!.status(), `Unexpected status on ${route.path}`).toBeLessThan(400);

    await expect(page.locator("body")).toBeVisible();
    await expect(page.getByRole("heading", { name: route.heading, exact: true })).toBeVisible();

    const bodyText = (await page.locator("body").innerText()).trim();
    expect(bodyText.length, `Page ${route.path} rendered empty body`).toBeGreaterThan(20);

    expect(pageErrors, `Uncaught JS errors on ${route.path}: ${pageErrors.join("; ")}`).toEqual([]);
  });
}

test("smoke: primary navigation links are visible on home", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const nav = page.getByRole("navigation").first();
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link").first()).toBeVisible();
});
