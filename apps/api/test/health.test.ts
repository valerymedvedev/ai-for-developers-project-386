import { request, type IncomingMessage } from "node:http";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { OpenAPIBackend } from "openapi-backend";
import { createApplication } from "../src/application";
import { Configuration, HealthApi, MeetingTypesApi } from "../../web/src/generated";

const dir = mkdtempSync(join(tmpdir(), "calendar-http-"));
const path = join(dir, "db");
let app: Awaited<ReturnType<typeof createApplication>>;
let basePath: string;
const definition = JSON.parse(readFileSync("../../contract/generated/openapi.json", "utf8"));
const validator = new OpenAPIBackend({ definition: structuredClone(definition), strict: true });
beforeAll(async () => {
  await validator.init();
  app = await createApplication(path);
  await app.listen(0, "127.0.0.1");
  basePath = await app.getUrl();
});
afterAll(async () => {
  await app?.close();
  rmSync(dir, { recursive: true });
});

test("the application responds to the generated health client", async () => {
  const api = new HealthApi(new Configuration({ basePath }));
  const response = await api.healthRaw();
  expect(response.raw.status).toBe(200);
  await expect(response.value()).resolves.toEqual({ status: "ok" });
});

test("catalog matches the contract before and after SDK decoding", async () => {
  const owner = { name: "Александр Иванов", timeZone: "Europe/Moscow" };
  const meetingTypes = [
    { id: "intro", name: "Знакомство", durationMinutes: 30 },
    { id: "consultation", name: "Консультация", durationMinutes: 60 },
  ];
  const api = new MeetingTypesApi(new Configuration({ basePath }));
  async function check(expected: typeof meetingTypes) {
    const res = await fetch(basePath + "/api/meeting-types");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toMatch(/^application\/json/);
    const body = await res.json();
    expect(validator.validateResponse(body, "listMeetingTypes", res.status).valid).toBe(true);
    expect(body).toStrictEqual({ owner, meetingTypes: expected });
    await expect(api.listMeetingTypes()).resolves.toEqual({ owner, meetingTypes: expected });
  }
  await check(meetingTypes);
  const db = new DatabaseSync(path);
  try {
    db.exec("DELETE FROM meeting_types");
  } finally {
    db.close();
  }
  await check([]);
});

test("Swagger serves the generated document and interactive UI", async () => {
  const schema = await fetch(basePath + "/api/openapi.json");
  expect(await schema.json()).toEqual(definition);
  const ui = await fetch(basePath + "/api/docs");
  expect(await ui.text()).toContain("swagger-ui");
  expect(await (await fetch(basePath + "/api/docs/swagger-ui.css")).text()).toContain(
    ".swagger-ui",
  );
});

test("startup fails without a valid generated API document", async () => {
  await expect(createApplication(path, join(dir, "missing.json"))).rejects.toThrow(/OpenAPI/);
  await expect(createApplication(path, path)).rejects.toThrow(/OpenAPI/);
});

test("catalog errors follow ApiError without leaking database details", async () => {
  const db = new DatabaseSync(path);
  try {
    db.exec("ALTER TABLE meeting_types RENAME TO unavailable");
  } finally {
    db.close();
  }
  try {
    const res = await fetch(basePath + "/api/meeting-types");
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(validator.validateResponse(body, "listMeetingTypes", 500).valid).toBe(true);
    expect(body).toEqual({ code: "INTERNAL_ERROR", message: "Не удалось выполнить запрос" });
  } finally {
    const restore = new DatabaseSync(path);
    try {
      restore.exec("ALTER TABLE unavailable RENAME TO meeting_types");
    } finally {
      restore.close();
    }
  }
});

test("malformed JSON on a catalog request returns a validation error", async () => {
  // fetch does not allow a GET request with a body.
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    const req = request(
      basePath + "/api/meeting-types",
      {
        method: "GET",
        headers: { "Content-Type": "application/json", "Content-Length": 1 },
      },
      resolve,
    );
    req.on("error", reject);
    req.end("{");
  });
  expect(response.statusCode).toBe(400);
  expect(response.headers["content-type"]).toMatch(/^application\/json/);
  let data = "";
  for await (const chunk of response.setEncoding("utf8")) data += chunk;
  const body = JSON.parse(data);
  expect(body).toEqual({ code: "VALIDATION_ERROR", message: "Проверьте данные запроса" });
  expect(validator.validateResponse(body, "listMeetingTypes", 400).valid).toBe(true);
});
