import { NestFactory } from "@nestjs/core";
import { AppModule } from "../src/app.module";
import { Configuration, HealthApi } from "../../web/src/generated";

test("the application responds to the generated health client", async () => {
  const app = await NestFactory.create(AppModule, { logger: false });
  try {
    await app.listen(0, "127.0.0.1");
    const api = new HealthApi(new Configuration({ basePath: await app.getUrl() }));
    const response = await api.healthRaw();

    expect(response.raw.status).toBe(200);
    await expect(response.value()).resolves.toEqual({ status: "ok" });
  } finally {
    await app.close();
  }
});
