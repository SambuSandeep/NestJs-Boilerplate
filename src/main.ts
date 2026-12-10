import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { type AppConfig, appConfig } from '@config/app.config';

import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap(): Promise<void> {
  const app = configureApp(await NestFactory.create(AppModule));
  const config = app.get<AppConfig>(appConfig.KEY);

  await app.listen(config.port, config.host);

  Logger.log(
    `${config.name} listening on ${config.host}:${config.port} (${config.env})`,
    'Bootstrap',
  );
}

void bootstrap();
