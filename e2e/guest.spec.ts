import { test, expect, type Page } from "@playwright/test";

test.use({ timezoneId: "America/Los_Angeles", viewport: { width: 375, height: 750 } });

async function choose(page: Page, type: RegExp, time: string, name: string, email: string) {
  await page.goto("/booking");
  await page.getByRole("button", { name: type }).click();
  await page.getByRole("button", { name: time, exact: true }).click();
  await page.getByRole("button", { name: "Продолжить" }).click();
  await page.getByLabel("Имя", { exact: true }).fill(name);
  await page.getByLabel("Email", { exact: true }).fill(email);
}

test("два гостя выбирают пересекающиеся интервалы и подтверждают соседние встречи", async ({
  page,
  browser,
}) => {
  const other = await browser.newPage();
  try {
    await choose(other, /Консультация/, "10:00", "Аня", "anna@example.org");
    await choose(page, /Знакомство/, "10:30", "Иван", "ivan@example.org");
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
    await other.getByRole("button", { name: "Подтвердить" }).click();
    await expect(other.getByRole("heading", { name: "Вы записаны на встречу" })).toBeVisible();
    await page.getByRole("button", { name: "Подтвердить" }).click();
    await expect(page.getByText(/время уже занято/)).toBeVisible();
    await expect(page.getByText("10:00–11:00")).toBeVisible();
    await expect(page.getByRole("button", { name: "Продолжить" })).toBeDisabled();
    await page.getByRole("button", { name: "11:00", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить" }).click();
    await expect(page.getByLabel("Имя", { exact: true })).toHaveValue("Иван");
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue("ivan@example.org");
    await page.getByRole("button", { name: "Подтвердить" }).click();
    await expect(page.getByRole("heading", { name: "Вы записаны на встречу" })).toBeVisible();
    await expect(page.getByText(/11:00–11:30 по Москве/)).toBeVisible();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
    await page.getByRole("link", { name: "На главную" }).click();
    await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
  } finally {
    await other.close();
  }
});
