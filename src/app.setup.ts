import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';

import { API_PREFIX } from '@common/constants/app.constants';
import { HttpExceptionFilter } from '@common/filters/http-exception.filter';

/** Shared by main.ts and e2e tests so both run the exact same HTTP pipeline. */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  return app;
}
