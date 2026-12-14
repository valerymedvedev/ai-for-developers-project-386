import { ExpressAdapter } from "@nestjs/platform-express";
import { BaseExceptionFilter, NestFactory } from "@nestjs/core";
import { catchError } from "rxjs";
import {
  type ArgumentsHost,
  BadRequestException,
  Catch,
  HttpException,
  InternalServerErrorException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { SwaggerModule } from "@nestjs/swagger";
import { OpenAPIBackend, type Request } from "openapi-backend";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { AppModule } from "./app.module";
import { initialize, withDatabase } from "./database";
import { ApiError } from "./generated/models";

@Catch(BadRequestException)
class ValidationErrorFilter extends BaseExceptionFilter<BadRequestException> {
  override catch(exception: BadRequestException, host: ArgumentsHost) {
    const response = exception.getResponse();
    if (typeof response === "object" && "code" in response) {
      return super.catch(exception, host);
    }
    return super.catch(
      new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Проверьте данные запроса",
      } satisfies ApiError),
      host,
    );
  }
}

async function loadContract(file: string) {
  try {
    const document = JSON.parse(readFileSync(file, "utf8"));
    const validator = new OpenAPIBackend({
      definition: structuredClone(document),
      strict: true,
      ajvOpts: { coerceTypes: false, removeAdditional: false },
    });
    await validator.init();
    return { document, validator };
  } catch (cause) {
    throw new Error(`Не удалось загрузить документ OpenAPI из ${file}`, { cause });
  }
}

export async function createApplication(
  path = process.env.DATABASE_PATH ?? "calendar.sqlite",
  schema = resolve(__dirname, "../../../contract/generated/openapi.json"),
) {
  const { document, validator } = await loadContract(schema);
  withDatabase(path, initialize);
  const app = await NestFactory.create(AppModule.register(path), new ExpressAdapter());
  app.useGlobalFilters(new ValidationErrorFilter(app.getHttpAdapter()));
  app.useGlobalGuards({
    canActivate(context) {
      const request = context.switchToHttp().getRequest<Request>();
      const operation = validator.matchOperation(request);
      if (operation && !validator.validateRequest(request, operation).valid) {
        throw new BadRequestException();
      }
      return true;
    },
  });
  app.useGlobalInterceptors({
    intercept(_context, next) {
      return next.handle().pipe(
        catchError((error: unknown) => {
          if (error instanceof HttpException) throw error;
          if (error && typeof error === "object" && "errcode" in error && error.errcode === 5) {
            throw new ServiceUnavailableException(
              { code: "SERVICE_UNAVAILABLE", message: "Попробуйте позже" } satisfies ApiError,
              { cause: error },
            );
          }
          throw new InternalServerErrorException(
            { code: "INTERNAL_ERROR", message: "Не удалось выполнить запрос" } satisfies ApiError,
            { cause: error },
          );
        }),
      );
    },
  });
  SwaggerModule.setup("api/docs", app, document, {
    jsonDocumentUrl: "/api/openapi.json",
    raw: ["json"],
    swaggerOptions: { tryItOutEnabled: true },
  });
  return app;
}
