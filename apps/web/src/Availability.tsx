import type { PendingBooking } from "./pendingBooking";
import { type ReactNode, useEffect, useState } from "react";
import {
  AvailabilityApi,
  Configuration,
  type AvailabilityDay,
  type AvailabilityResponse,
} from "./generated";

const api = new AvailabilityApi(new Configuration({ basePath: "" }));
const fullDate = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", year: "numeric" });
const monthName = new Intl.DateTimeFormat("ru", { month: "long", year: "numeric" });
export const clock = new Intl.DateTimeFormat("ru", {
  timeZone: "Europe/Moscow",
  hour: "2-digit",
  minute: "2-digit",
});

function Month({
  days,
  day,
  onChoose,
}: {
  days: AvailabilityDay[];
  day: AvailabilityDay;
  onChoose: (date: number) => void;
}) {
  const [shown, setShown] = useState(day.date);
  const month = shown.getMonth(),
    year = shown.getFullYear();
  const first = days[0].date,
    last = days[days.length - 1].date;
  const count = new Date(year, month + 1, 0).getDate();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  return (
    <section className="month">
      <div className="month-switch">
        <button
          aria-label="Предыдущий месяц"
          disabled={first.getMonth() === month}
          onClick={() => setShown(first)}
        >
          ‹
        </button>
        <h2>{monthName.format(shown)}</h2>
        <button
          aria-label="Следующий месяц"
          disabled={last.getMonth() === month}
          onClick={() => setShown(last)}
        >
          ›
        </button>
      </div>
      <div className="month-grid">
        {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((label) => (
          <span key={label}>{label}</span>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = new Date(year, month, i + 1);
          const item = days.find((d) => +d.date === +date);
          return (
            <button
              key={i}
              disabled={!item}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              aria-pressed={item === day}
              aria-label={
                fullDate.format(date) + (item ? ", свободных стартов " + item.availableCount : "")
              }
              onClick={() => onChoose(+date)}
            >
              {i + 1}
              {item && <small>{item.availableCount}</small>}
            </button>
          );
        })}
      </div>
      <p>Под датой — число свободных стартов.</p>
    </section>
  );
}

export function Availability({
  id,
  restored,
  children,
}: {
  id: string;
  restored?: PendingBooking;
  children: (start: number, back: (notice?: string, resetDate?: boolean) => void) => ReactNode;
}) {
  const [recovery, setRecovery] = useState(restored);
  const [confirming, setConfirming] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [selection, setSelection] = useState<{ date?: number; start?: number; notice?: string }>(
    {},
  );
  const [response, setResponse] = useState<AvailabilityResponse>();
  useEffect(() => {
    if (recovery?.meetingTypeId === id) return;
    setRecovery(undefined);
    const controller = new AbortController();
    setConfirming(false);
    setFailed(false);
    setResponse(undefined);
    api.getMeetingTypeAvailability({ id }, { signal: controller.signal }).then(
      (data) => {
        if (controller.signal.aborted) return;
        setSelection((previous) => {
          const date = previous.date;
          const day =
            data.days.find((d) => +d.date === date) ??
            data.days.find((d) => d.availableCount > 0) ??
            data.days[0];
          const start = day.slots.find(
            (s) => +s.startAt === previous.start && s.status === "AVAILABLE",
          )?.startAt;
          if (start) return { date: +day.date, start: +start };
          return {
            date: +day.date,
            notice: previous.start
              ? "Выбранное время больше недоступно. Выберите другое."
              : previous.notice,
          };
        });
        setResponse(data);
      },
      () => {
        if (!controller.signal.aborted) setFailed(true);
      },
    );
    return () => controller.abort();
  }, [id, attempt, recovery]);
  function retry() {
    setAttempt((n) => n + 1);
  }
  if (recovery?.meetingTypeId === id)
    return children(recovery.start, (notice, resetDate) => {
      const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" }).format(
        recovery.start,
      );
      setSelection({ date: resetDate ? undefined : +new Date(date + "T00:00:00"), notice });
      setRecovery(undefined);
    });
  if (failed)
    return (
      <div>
        <p role="alert">Не удалось загрузить расписание</p>
        <button className="action" onClick={retry}>
          Повторить
        </button>
      </div>
    );
  if (!response || response.meetingTypeId !== id) return <p role="status">Загружаем расписание…</p>;
  const { date, start, notice } = selection;
  const day = response.days.find((d) => +d.date === date)!;
  if (confirming && start)
    return children(start, (message, resetDate) => {
      setConfirming(false);
      if (message) {
        setSelection({ date: resetDate ? undefined : date, notice: message });
        setResponse(undefined);
        retry();
      }
    });
  function chooseDate(date: number) {
    if (date !== selection.date) setSelection({ date });
    retry();
  }
  return (
    <>
      <Month days={response.days} day={day} onChoose={chooseDate} />
      <section className="schedule">
        <h2>{fullDate.format(day.date)}</h2>
        <p>Московское время</p>
        {notice && <p role="status">{notice}</p>}
        {start && (
          <p role="status">
            Вы выбрали {clock.format(start)}–
            {clock.format(start + response.durationMinutes * 60000)}. Время пока свободно для других
            гостей.
          </p>
        )}
        {!day.availableCount && (
          <p role="status">
            {response.days.some((d) => d.availableCount > 0)
              ? "Нет свободного времени. Выберите другую дату."
              : "На ближайшие 14 дней нет свободного времени. Выберите другой тип встречи."}
          </p>
        )}
        <div className="slot-grid">
          {day.slots.map((slot) => {
            const time = +slot.startAt;
            if (slot.status === "BUSY") {
              const block = day.busyIntervals.find((b) => +b.startAt === time);
              return (
                block && (
                  <span key={time} className="busy">
                    <span className="busy-label">Занято</span>{" "}
                    <span>
                      {clock.format(time)}–{clock.format(block.endAt)}
                    </span>
                  </span>
                )
              );
            }
            if (slot.status === "INSUFFICIENT_TIME") {
              const reason = slot.reason === "NEXT_BOOKING" ? "до следующей записи" : "до 18:00";
              return (
                <button key={time} disabled>
                  {clock.format(time)}
                  <small>Не хватает времени {reason}</small>
                </button>
              );
            }
            return (
              <button
                key={time}
                aria-pressed={time === start}
                onClick={() => setSelection({ date, start: time })}
              >
                {clock.format(time)}
              </button>
            );
          })}
        </div>
        <button className="action" disabled={!start} onClick={() => setConfirming(true)}>
          Продолжить
        </button>
      </section>
    </>
  );
}
