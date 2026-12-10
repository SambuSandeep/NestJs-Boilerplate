import { Logger } from '@nestjs/common';
import type { Logger as DrizzleLogger } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import type { DatabaseConfig } from '@config/database.config';

import type { Database } from './database.types';
import * as schema from './schema';

class DatabaseQueryLogger implements DrizzleLogger {
  private readonly logger = new Logger('DatabaseQuery');

  logQuery(query: string): void {
    this.logger.debug(query);
  }
}

export function createPool(config: DatabaseConfig): Pool {
  const logger = new Logger('DatabasePool');
  const pool = new Pool({
    connectionString: config.url,
    max: config.pool.max,
    idleTimeoutMillis: config.pool.idleTimeoutMillis,
    connectionTimeoutMillis: config.pool.connectionTimeoutMillis,
    statement_timeout: config.statementTimeoutMillis,
    ssl: config.ssl,
  });

  pool.on('error', (error) => {
    logger.error(`Unexpected error on idle database client: ${error.message}`, error.stack);
  });

  return pool;
}

export function createDatabase(pool: Pool, config: Pick<DatabaseConfig, 'logging'>): Database {
  return drizzle({
    client: pool,
    schema,
    ...(config.logging && { logger: new DatabaseQueryLogger() }),
  });
}
