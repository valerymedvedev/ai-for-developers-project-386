import { test, expect } from "@playwright/test";

test.use({ timezoneId: "America/Los_Angeles", viewport: { width: 375, height: 750 } });
test("гость выбирает московское время на телефоне из другого часового пояса", async ({ page }) => {
  await page.goto("/booking");
  const response = page.waitForResponse((r) =>
    r.url().endsWith("/api/meeting-types/consultation/availability"),
  );
  await page.getByRole("button", { name: /Консультация/ }).click();
  const { days } = await (await response).json();
  const date = new Date(days[0].date).toLocaleDateString("ru", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  await expect(page.getByRole("heading", { name: date })).toBeVisible();
  await page.getByRole("button", { name: "17:00", exact: true }).click();
  await expect(page.getByText(/17:00–18:00/)).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
});
