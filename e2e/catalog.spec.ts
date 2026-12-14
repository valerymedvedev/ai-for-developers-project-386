import { test, expect } from "@playwright/test";

test("гость открывает каталог с главной и по прямой ссылке", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/")) requests.push(request.url());
  });
  await page.goto("/");
  await expect(page.getByText("Как это работает")).toBeVisible();
  expect(requests).toEqual([]);
  for (const role of ["banner", "main"] as const) {
    await page.getByRole(role).getByRole("link", { name: "Записаться" }).click();
    await expect(page.getByText("Александр Иванов")).toBeVisible();
    await expect(page.getByRole("listitem")).toContainText([
      "Знакомство30 мин",
      "Консультация60 мин",
    ]);
    await page.getByRole("link", { name: "Calendar" }).click();
  }
  await page.setViewportSize({ width: 375, height: 750 });
  await page.goto("/booking");
  await expect(page.getByText("Консультация")).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
});
