import type { INestApplication } from '@nestjs/common';
import type { TestingModuleBuilder } from '@nestjs/testing';
import { Test } from '@nestjs/testing';

import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { databaseConfig } from '../../src/config/database.config';
import { DRIZZLE } from '../../src/database/database.constants';
import type { Database } from '../../src/database/database.types';
import { assertTestDatabase } from './database';

export interface TestApp {
  app: INestApplication;
  db: Database;
}

/** Boots the full application with the production HTTP pipeline against the test database. */
export async function createTestApp(
  customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
): Promise<TestApp> {
  const moduleRef = await customize(Test.createTestingModule({ imports: [AppModule] })).compile();

  assertTestDatabase(moduleRef.get<{ url: string }>(databaseConfig.KEY).url);

  const app = configureApp(moduleRef.createNestApplication({ logger: false }));
  await app.init();

  return { app, db: app.get<Database>(DRIZZLE) };
}
