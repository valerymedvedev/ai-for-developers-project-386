import { Module } from "@nestjs/common";
import { ServeStaticModule } from "@nestjs/serve-static";
import { resolve } from "node:path";
import { ApiModule } from "./generated/api.module";
import { HealthApi } from "./generated/api";
import { Health } from "./generated/models";

class HealthService extends HealthApi {
  health(): Health {
    return { status: "ok" };
  }
}

@Module({
  imports: [
    ApiModule.forRoot({ apiImplementations: { healthApi: HealthService } }),
    ...(process.env.WEB_ROOT
      ? [
          ServeStaticModule.forRoot({
            rootPath: resolve(process.env.WEB_ROOT),
            exclude: ["/api/{*path}"],
          }),
        ]
      : []),
  ],
})
export class AppModule {}
