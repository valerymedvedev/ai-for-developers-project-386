import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { cleanup, render, fireEvent, screen } from "@testing-library/react";
import { afterEach, afterAll, beforeAll, expect, it } from "vitest";
import { App } from "./App";

const owner = { name: "Мария", timeZone: "Europe/Moscow" };
const short = { id: "short", name: "Обсуждение", durationMinutes: 23 };
const long = { id: "long", name: "Консультация", durationMinutes: 60 };
const endpoint = "/api/meeting-types";
function schedule(type = short) {
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(Date.UTC(2026, 11, 30 + i)).toISOString().slice(0, 10);
    const slots = Array.from({ length: 36 }, (_, j) => {
      const startAt = new Date(Date.parse(date + "T06:00Z") + j * 900000).toISOString();
      return j > (type === short ? 34 : 32)
        ? { startAt, status: "INSUFFICIENT_TIME", reason: "END_OF_DAY" }
        : { startAt, status: "AVAILABLE" };
    });
    return {
      date,
      availableCount: type === short ? 35 : 33,
      slots,
      busyIntervals: [] as { startAt: string; endAt: string }[],
    };
  });
  return {
    days,
    timeZone: owner.timeZone,
    meetingTypeId: type.id,
    durationMinutes: type.durationMinutes,
    slotStepMinutes: 15,
  };
}
const server = setupServer(
  http.get(endpoint, () => HttpResponse.json({ owner, meetingTypes: [short] })),
  http.get(endpoint + "/:id/availability", ({ params }) =>
    HttpResponse.json(schedule(params.id === "short" ? short : long)),
  ),
);
beforeAll(() => server.listen());
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.close());
function button(name: string | RegExp) {
  return screen.getByRole("button", { name }) as HTMLButtonElement;
}
async function open() {
  window.history.replaceState(null, "", "/booking");
  render(<App />);
  await screen.findByText(short.name);
}
it("гость сам выбирает единственный тип и видит точный интервал по Москве", async () => {
  await open();
  expect(screen.queryByText("09:00")).toBeNull();
  fireEvent.click(button(/Обсуждение/));
  await screen.findByText("09:00");
  screen.getByText(/Московское время/);
  expect(button(/30 декабря.*35/).getAttribute("aria-pressed")).toBe("true");
  expect(button(/29 декабря/).disabled).toBe(true);
  expect(button(/17:45/).disabled).toBe(true);
  fireEvent.click(button("09:00"));
  expect(button("09:00").getAttribute("aria-pressed")).toBe("true");
  screen.getByText(/09:00–09:23/);
});
it("при смене типа дата сохраняется, интервал обновляется или сбрасывается", async () => {
  server.use(http.get(endpoint, () => HttpResponse.json({ owner, meetingTypes: [short, long] })));
  await open();
  fireEvent.click(button(/Обсуждение/));
  await screen.findByText("09:00");
  fireEvent.click(button("Следующий месяц"));
  fireEvent.click(button(/^1 января/));
  await screen.findByRole("heading", { name: /1 января/ });
  fireEvent.click(button("17:00"));
  fireEvent.click(button(/Консультация/));
  expect(screen.queryByText("17:00")).toBeNull();
  await screen.findByText(/17:00–18:00/);
  expect(button(/^1 января/).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(button(/Обсуждение/));
  await screen.findByText(/17:00–17:23/);
  fireEvent.click(button("17:30"));
  fireEvent.click(button(/Консультация/));
  await screen.findByText(/Выбранное время больше недоступно/);
  expect(button(/17:30/).disabled).toBe(true);
  expect(screen.queryByText(/17:30–/)).toBeNull();
});
function fill(day: ReturnType<typeof schedule>["days"][number]) {
  day.availableCount = 0;
  day.slots = day.slots.map(({ startAt }) => ({ startAt, status: "BUSY" }));
  day.busyIntervals = day.slots
    .filter((_, i) => i % 2 === 0)
    .map(({ startAt }) => ({
      startAt,
      endAt: new Date(Date.parse(startAt) + 1800000).toISOString(),
    }));
}
it("расписание пропускает занятый день, но позволяет его посмотреть", async () => {
  const data = schedule();
  fill(data.days[0]);
  server.use(http.get(endpoint + "/short/availability", () => HttpResponse.json(data)));
  await open();
  fireEvent.click(button(/Обсуждение/));
  await screen.findByRole("heading", { name: /31 декабря/ });
  fireEvent.click(button(/30 декабря.*0$/));
  await screen.findByText(/Выберите другую дату/);
  screen.getByText("09:00–09:30");
  screen.getByText("09:30–10:00");
  expect(screen.queryByText("09:15")).toBeNull();
});
it("если всё окно занято, показывает завтра и предлагает другой тип", async () => {
  const data = schedule();
  data.days.forEach(fill);
  server.use(http.get(endpoint + "/short/availability", () => HttpResponse.json(data)));
  await open();
  fireEvent.click(button(/Обсуждение/));
  await screen.findByText(/Выберите другой тип/);
  screen.getByRole("heading", { name: /30 декабря/ });
});
it("после ошибки обновления даты прежние старты скрыты до повтора", async () => {
  await open();
  fireEvent.click(button(/Обсуждение/));
  await screen.findByText("09:00");
  fireEvent.click(button("09:00"));
  server.use(
    http.get(endpoint + "/short/availability", () => HttpResponse.error(), { once: true }),
  );
  fireEvent.click(button(/31 декабря/));
  screen.getByText(/Загружаем расписание/);
  await screen.findByRole("alert");
  expect(screen.queryByText(/09:00/)).toBeNull();
  fireEvent.click(button("Повторить"));
  await screen.findByRole("heading", { name: /31 декабря/ });
  expect(button("09:00").getAttribute("aria-pressed")).toBe("false");
});
