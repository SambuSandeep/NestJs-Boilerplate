import { join } from 'node:path';

import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

import { loadEnvFiles } from '../../src/config/env.loader';
import { validateEnv } from '../../src/config/env.validation';
import { assertTestDatabase } from '../utils/database';

/** Applies migrations to the dedicated test database before integration and e2e suites. */
export default async function globalSetup(): Promise<void> {
  if (process.env['NODE_ENV'] !== 'test') {
    throw new Error(`Refusing to run test setup with NODE_ENV=${process.env['NODE_ENV']}`);
  }

  loadEnvFiles();
  const { DATABASE_URL } = validateEnv(process.env);
  assertTestDatabase(DATABASE_URL);

  const pool = new Pool({ connectionString: DATABASE_URL });
  try {
    await migrate(drizzle({ client: pool }), {
      migrationsFolder: join(__dirname, '..', '..', 'src', 'database', 'migrations'),
    });
  } finally {
    await pool.end();
  }
}
