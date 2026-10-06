const { test, expect } = require("@playwright/test");

test.describe("THOOK campaign — stain, never the person", () => {
  test("home is a civic campaign, not a shop", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("not your");
    await expect(page.locator("h1")).toContainText("spittoon");
    await expect(page.getByRole("link", { name: /📸 Report a Thook/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Read Thook Gyaan/ })).toBeVisible();
  });

  test("report form maps a stain and refuses a person", async ({ page }) => {
    await page.goto("/report.html");
    await expect(page.getByText(/The stain, never the person/i)).toBeVisible();
    await expect(page.locator("#city")).toBeVisible();
    await expect(page.locator('input[name="name"]')).toHaveCount(0);
    await expect(page.locator('input[name="face"]')).toHaveCount(0);
  });

  test("why page carries the TB argument", async ({ page }) => {
    await page.goto("/why.html");
    await expect(page.locator("h1")).toContainText("Why it actually matters");
    await expect(page.locator("body")).toContainText("tuberculosis");
  });
});
