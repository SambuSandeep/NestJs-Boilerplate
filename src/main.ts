import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { API_PREFIX } from '@common/constants/app.constants';
import { type AppConfig, appConfig } from '@config/app.config';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get<AppConfig>(appConfig.KEY);

  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();

  await app.listen(config.port, config.host);

  Logger.log(
    `${config.name} listening on ${config.host}:${config.port} (${config.env})`,
    'Bootstrap',
  );
}

void bootstrap();
