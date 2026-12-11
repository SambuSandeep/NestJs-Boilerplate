import type { INestApplication } from '@nestjs/common';
import { VersioningType } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';

import { API_PREFIX } from '@common/constants/app.constants';
import { HttpExceptionFilter } from '@common/filters/http-exception.filter';
import { configureSwagger } from '@config/swagger.config';

/** Shared by main.ts and e2e tests so both run the exact same HTTP pipeline. */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix(API_PREFIX);

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());

  configureSwagger(app);

  app.enableShutdownHooks();

  return app;
}
