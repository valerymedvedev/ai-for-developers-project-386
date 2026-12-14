import { useEffect, useState } from "react";
import type { CreateMeetingTypeRequest, MeetingType } from "./generated";
import { createMeetingType, listMeetingTypes, type CatalogResult } from "./api";
import "./owner.css";

export function OwnerPage() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<CatalogResult>();
  const [created, setCreated] = useState(false);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    listMeetingTypes(controller.signal).then((response) => {
      if (!controller.signal.aborted) setResult(response);
    });
    return () => controller.abort();
  }, [attempt]);

  if (!result)
    return (
      <main>
        <p role="status">Загружаем типы встреч…</p>
      </main>
    );
  if (result.status === "failed")
    return (
      <main>
        <div>
          <p role="alert">Не удалось загрузить типы встреч</p>
          <button
            className="action"
            onClick={() => {
              setResult(undefined);
              setAttempt(attempt + 1);
            }}
          >
            Повторить
          </button>
        </div>
      </main>
    );
  const { owner, meetingTypes } = result.catalog;
  return (
    <main className="owner">
      <div>
        <p className="eyebrow">Владелец</p>
        <h1>{owner.name}</h1>
        <a className="owner-tab" aria-current="page" href="/owner">
          Типы встреч
        </a>
        {created && <p role="status">Тип встречи создан</p>}
        {editing ? (
          <TypeForm
            onCreated={(type) => {
              setResult({
                status: "loaded",
                catalog: { owner, meetingTypes: [...meetingTypes, type] },
              });
              setEditing(false);
              setCreated(true);
            }}
            cancel={() => setEditing(false)}
          />
        ) : (
          <button
            className="action"
            onClick={() => {
              setCreated(false);
              setEditing(true);
            }}
          >
            Создать тип встречи
          </button>
        )}
      </div>
      <section aria-label="Типы встреч">
        {!meetingTypes.length ? (
          <p>Пока нет типов встреч</p>
        ) : (
          <ol>
            {meetingTypes.map((type) => (
              <li key={type.id}>
                <div>
                  <h2>{type.name}</h2>
                  <strong>{type.durationMinutes} мин</strong> · <code>{type.id}</code>
                  {type.description && <p>{type.description}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}

type Errors = Record<string, string>;

function validate({ id, name, description, durationMinutes }: CreateMeetingTypeRequest) {
  const errors: Errors = {};
  if (id.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
    errors.id =
      "Используйте строчные латинские буквы, цифры и одиночные дефисы между ними (1–64 символа)";
  if (!name || [...name].length > 100) errors.name = "Введите от 1 до 100 символов";
  if (description && [...description].length > 1000)
    errors.description = "Введите до 1000 символов";
  if (!Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 120)
    errors.durationMinutes = "Укажите целое число от 15 до 120";
  return errors;
}

function TypeForm({
  cancel,
  onCreated,
}: {
  cancel: () => void;
  onCreated: (type: MeetingType) => void;
}) {
  const [id, setId] = useState<string>(() => crypto.randomUUID());
  const [pending, setPending] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  function field(name: string) {
    return {
      id: name,
      name,
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? name + "-error" : undefined,
    };
  }
  function error(name: string) {
    return (
      errors[name] && (
        <p id={name + "-error"} role="alert">
          {errors[name]}
        </p>
      )
    );
  }

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        const description = String(data.get("description")).trim();
        const input = {
          id: String(data.get("id")).trim(),
          name: String(data.get("name")).trim(),
          durationMinutes: Number(data.get("durationMinutes")),
          ...(description ? { description } : {}),
        };
        const invalid = validate(input);
        setConflict(false);
        setErrors(invalid);
        if (Object.keys(invalid).length) return;
        setPending(true);
        const result = await createMeetingType(input);
        setPending(false);
        if (result.status === "created") onCreated(result.type);
        else if (result.status === "conflict") {
          setConflict(true);
          setErrors({ id: "Этот идентификатор уже занят" });
        } else if (result.status === "invalid") {
          setErrors(
            Object.fromEntries(result.errors.map(({ field, message }) => [field, message])),
          );
        } else setErrors({ form: "Не удалось создать тип встречи. Попробуйте ещё раз." });
      }}
    >
      <fieldset disabled={pending}>
        <label htmlFor="id">Идентификатор</label>
        <input
          {...field("id")}
          value={id}
          onChange={(event) => {
            setId(event.target.value);
            setConflict(false);
            setErrors({ ...errors, id: "" });
          }}
        />
        {error("id")}
        {conflict && (
          <button
            type="button"
            onClick={() => {
              setId(crypto.randomUUID());
              setConflict(false);
              setErrors({});
            }}
          >
            Сгенерировать новый id
          </button>
        )}
        <label htmlFor="name">Название</label>
        <input {...field("name")} />
        {error("name")}
        <label htmlFor="description">Описание</label>
        <textarea {...field("description")} placeholder="Необязательно" />
        {error("description")}
        <label htmlFor="durationMinutes">Длительность, мин</label>
        <input type="number" {...field("durationMinutes")} min={15} max={120} defaultValue="30" />
        {error("durationMinutes")}
        {error("form")}
        <div className="form-actions">
          <button className="action" type="submit">
            Создать
          </button>
          <button type="button" onClick={cancel}>
            Отмена
          </button>
        </div>
      </fieldset>
    </form>
  );
}
