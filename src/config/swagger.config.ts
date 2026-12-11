import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { API_PREFIX } from '@common/constants/app.constants';
import { type AppConfig, appConfig } from '@config/app.config';

export function configureSwagger(app: INestApplication): void {
  const config = app.get<AppConfig>(appConfig.KEY);

  if (config.env === 'production') {
    return;
  }

  const swaggerConfig = new DocumentBuilder()
    .setTitle('NestJS Boilerplate API')
    .setDescription('API documentation for the NestJS boilerplate.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup(`${API_PREFIX}/docs`, app, document, {
    jsonDocumentUrl: `${API_PREFIX}/docs-json`,
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
}
