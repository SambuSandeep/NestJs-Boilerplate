import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { API_PREFIX } from '@common/constants/app.constants';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();

  const port = Number(process.env['PORT'] ?? 3000);
  await app.listen(port);

  Logger.log(`Application listening on port ${port}`, 'Bootstrap');
}

void bootstrap();
