import { join } from 'node:path';

import { Logger } from '@nestjs/common';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { databaseConfig } from '@config/database.config';
import { loadEnvFiles } from '@config/env.loader';

import { createDatabase, createPool } from '../database.factory';

async function runMigrations(): Promise<void> {
  const logger = new Logger('Migrations');

  loadEnvFiles();
  const config = databaseConfig();
  const pool = createPool(config);

  try {
    logger.log('Applying pending migrations...');
    await migrate(createDatabase(pool, config), {
      migrationsFolder: join(__dirname, '..', 'migrations'),
    });
    logger.log('Migrations applied successfully');
  } finally {
    await pool.end();
  }
}

runMigrations().catch((error: unknown) => {
  new Logger('Migrations').error('Migration failed', error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
