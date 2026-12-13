import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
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
  screen.getByText("Возможность записи скоро появится.");
  for (const name of ["Вернуться на главную", "Calendar"]) {
    expect(screen.getByRole("link", { name }).getAttribute("href")).toBe("/");
  }
});
