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

test("тип владельца доступен гостю без показа id", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 750 });
  await page.goto("/");
  await page.getByRole("link", { name: "Владельцу" }).click();
  await expect(page).toHaveURL(/\/owner$/);
  await page.reload();
  await page.getByRole("button", { name: "Создать тип встречи" }).click();
  const id = await page.getByLabel("Идентификатор").inputValue();
  expect(id).toHaveLength(36);
  await page.getByLabel("Название").fill("Обзор проекта");
  await page.getByLabel("Длительность, мин").fill("37");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "Создать", exact: true }).click();
  await expect(page.getByText("Тип встречи создан")).toBeVisible();
  await expect(page.getByText(id)).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("link", { name: "Записаться" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Обзор проекта" })).toContainText(
    "37 мин",
  );
  await expect(page.getByText(id)).toHaveCount(0);
});
