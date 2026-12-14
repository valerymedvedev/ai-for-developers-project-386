import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { fireEvent, cleanup, render, screen, within } from "@testing-library/react";
import { afterAll, beforeAll, afterEach, expect, it } from "vitest";
import { App } from "./App";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

it("главная страница объясняет гостю, как записаться", () => {
  render(<App />);
  screen.getByRole("heading", { level: 1, name: "Calendar" });
  screen.getByText("Быстрая запись на звонок");
  screen.getByText(/Выберите тип встречи, удобную дату и свободное время/);
  screen.getByRole("heading", { name: "Как это работает" });
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
    "Выберите тип встречи.",
    "Найдите удобную дату и свободное время.",
    "Укажите контактные данные и подтвердите запись.",
  ]);
});

it("ссылка в шапке и основное действие ведут на страницу записи", () => {
  render(<App />);
  for (const role of ["banner", "main"]) {
    const link = within(screen.getByRole(role)).getByRole("link", { name: "Записаться" });
    expect(link.getAttribute("href")).toBe("/booking");
  }
});

it("при прямом открытии страницы записи гость может вернуться на главную", () => {
  window.history.replaceState(null, "", "/booking");
  render(<App />);
  screen.getByRole("heading", { name: "Запись на звонок" });
  for (const name of ["Вернуться на главную", "Calendar"]) {
    expect(screen.getByRole("link", { name }).getAttribute("href")).toBe("/");
  }
});

const endpoint = "/api/meeting-types";
const owner = { name: "Мария Орлова", timeZone: "Europe/Moscow" };
const catalog = {
  owner,
  meetingTypes: [
    { id: "secret", name: "Разбор проекта", durationMinutes: 37, description: "Обсудим дизайн" },
    { id: "a", name: "Интервью", durationMinutes: 22 },
  ],
};
const server = setupServer(http.get(endpoint, () => HttpResponse.json(catalog)));
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
function openCatalog() {
  window.history.replaceState(null, "", "/booking");
  render(<App />);
}
it("гость видит типы в порядке создания, без технических идентификаторов", async () => {
  openCatalog();
  screen.getByRole("status");
  await screen.findByText(owner.name);
  const rows = screen.getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual([
    "Разбор проекта37 минОбсудим дизайн",
    "Интервью22 мин",
  ]);
  expect(screen.queryByText("secret")).toBeNull();
});
it("пустой каталог сохраняет имя владельца", async () => {
  server.use(http.get(endpoint, () => HttpResponse.json({ owner, meetingTypes: [] })));
  openCatalog();
  await screen.findByText(owner.name);
  screen.getByText("Пока нет доступных типов встреч");
});
it.each([
  ["без сети", () => HttpResponse.error()],
  [
    "при ошибке сервера",
    () => HttpResponse.json({ code: "INTERNAL_ERROR", message: "Ошибка" }, { status: 500 }),
  ],
] as const)("можно повторить загрузку %s", async (_, failure) => {
  server.use(http.get(endpoint, failure, { once: true }));
  openCatalog();
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
  await screen.findByText(owner.name);
  expect(screen.queryByRole("alert")).toBeNull();
});
